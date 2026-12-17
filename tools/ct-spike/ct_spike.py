#!/usr/bin/env python3
"""
EchoVerse CT spike (ADR 0009): turn ONE subject of the TotalSegmentator small subset into a compact tissue-class volume.

Input : Totalsegmentator_dataset_small_v201.zip (CC BY 4.0, University Hospital Basel, Zenodo 10.5281/zenodo.10047263).
Output: out/volume.u8.gz, volume.json, landmarks.json, provenance.json, CREDIT.md, preview.png, report.md.
The raw CT and the zip never leave the machine that runs this; only these small derived files are kept.
Selection is only a software filter (both kidneys complete and of plausible size); it claims nothing about normality.
Usage: python ct_spike.py --zip PATH --out DIR [--region kidney_right|liver_gallbladder] [--subject sXXXX] [--voxel-mm 1.5] [--box-mm 240,240,200]
"""
import argparse, datetime, gzip, hashlib, json, platform, re, sys, time, traceback, zipfile, zlib
import numpy as np
import nibabel as nib
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull, Delaunay

TOOL_VERSION = '0.1.0'
RECORD = {'name': 'TotalSegmentator dataset, small subset (102 subjects)', 'version': '2.0.1', 'doi': '10.5281/zenodo.10047263',
          'url': 'https://zenodo.org/records/10047263', 'file': 'Totalsegmentator_dataset_small_v201.zip', 'md5': '6b5524af4b15e6ba06ef2d700c0c73e0',
          'licence': 'CC-BY-4.0', 'creator': 'University Hospital Basel'}

# Class ids of the output volume (uint8). Order of the table is the id.
CLASSES = [('outside_body', 'Air outside the body', (0, 0, 0)), ('lung', 'Lung', (40, 40, 140)), ('fat', 'Fat', (230, 200, 90)),
           ('soft_tissue', 'Other soft tissue', (150, 110, 110)), ('muscle', 'Muscle', (190, 70, 70)), ('liver', 'Liver', (120, 60, 20)),
           ('spleen', 'Spleen', (150, 40, 110)), ('kidney', 'Kidney tissue', (60, 190, 90)), ('renal_sinus', 'Renal sinus region (inside the kidney outline, not kidney tissue)', (210, 240, 130)),
           ('vessel', 'Blood vessel', (230, 30, 30)), ('bowel', 'Bowel wall and content', (180, 140, 60)), ('gas', 'Gas', (110, 220, 255)),
           ('bone', 'Bone', (245, 245, 245)), ('other_organ', 'Other organ', (200, 120, 200)), ('fluid', 'Fluid-filled organ', (60, 90, 230))]
CID = {c[0]: i for i, c in enumerate(CLASSES)}

# TotalSegmentator v2 label names grouped by the class they become.
GROUPS = {
    'vessel': ['aorta', 'inferior_vena_cava', 'portal_vein_and_splenic_vein', 'iliac_artery_left', 'iliac_artery_right', 'iliac_vena_left', 'iliac_vena_right'],
    'bowel': ['colon', 'small_bowel', 'stomach', 'duodenum', 'esophagus'],
    'other_organ': ['pancreas', 'adrenal_gland_left', 'adrenal_gland_right'],
    'fluid': ['gallbladder', 'urinary_bladder'],
    'muscle': ['iliopsoas_left', 'iliopsoas_right', 'autochthon_left', 'autochthon_right', 'gluteus_maximus_left', 'gluteus_maximus_right',
               'gluteus_medius_left', 'gluteus_medius_right', 'gluteus_minimus_left', 'gluteus_minimus_right'],
}
BONE_PATTERN = re.compile(r'^(vertebrae_.*|rib_.*|sacrum|hip_.*|femur_.*|scapula_.*|humerus_.*|clavicula_.*|sternum|costal_cartilages)$')
LUNG_PATTERN = re.compile(r'^lung_.*$')
KIDNEY_ML = (70.0, 300.0)       # software sanity filters on volume (not clinical ranges)
KIDNEY_RATIO = (0.7, 1 / 0.7)   # left/right volume ratio

# A region says what to centre the box on, which structures must be present and complete, which structures get landmarks, and from which side to scan.
# 'required' maps a label to (min mL, max mL, must lie 5 voxels inside the scan). The filter is software only and claims nothing about normality.
REGIONS = {
    'kidney_right': {'centre': ['kidney_right'], 'targets': ['kidney_right', 'kidney_left'], 'approach': 'posterior', 'box_mm': (240.0, 240.0, 200.0), 'voxel_mm': 1.5,
                     'required': {'kidney_right': (70.0, 300.0, True), 'kidney_left': (70.0, 300.0, True)}, 'ratio': ('kidney_left', 'kidney_right')},
    'liver_gallbladder': {'centre': ['gallbladder'], 'targets': ['gallbladder', 'liver'], 'approach': 'anterior', 'box_mm': (240.0, 240.0, 200.0), 'voxel_mm': 1.5,
                          'required': {'liver': (900.0, 2600.0, False), 'gallbladder': (10.0, 150.0, True)}, 'ratio': None},
}


LIMITS = ['', '## Known limits (read before judging the picture)', '',
          '- Classes come from the dataset organ labels plus simple CT-value rules (fat, gas, bone, renal sinus = low-density voxels inside the kidney outline). They are an approximation, not a tissue model with measured acoustic properties.',
          '- A scanner-table pad lying flat against the back is NOT removed (an opening only cuts thin bridges); it appears as soft tissue behind the body. A real build must crop or treat the posterior surface.',
          '- The subject is chosen by a software filter (both kidneys complete, plausible size). Nothing is claimed about normality; the dataset contains pathologies and no clinician has looked at this subject.',
          '- Resampling to coarse voxels (nearest neighbour for labels) smooths thin structures such as vessel walls.',
          '- No ultrasound physics is applied here; this step only prepares the volume. Frame time and plausibility of rendered images are measured in the next step.', '']

def wfile(path, data, mode='w'):
    with open(path, mode) as f: f.write(data)


def wjson(path, obj):
    with open(path, 'w') as f: json.dump(obj, f, indent=1)


def now_utc(): return datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def index_zip(zf):
    """subject id -> {'ct': member, '<label>': member}. Works with or without a top-level folder."""
    pat = re.compile(r'(?:^|/)(s\d{4})/(?:(ct)\.nii\.gz|segmentations/([A-Za-z0-9_]+)\.nii\.gz)$')
    subj = {}
    for info in zf.infolist():
        m = pat.search(info.filename)
        if m: subj.setdefault(m.group(1), {})[m.group(2) or m.group(3)] = info.filename
    return subj


def load_canonical(zf, member):
    img = nib.Nifti1Image.from_bytes(gzip.decompress(zf.read(member)))
    return nib.as_closest_canonical(img)          # RAS+: x to the right, y anterior, z superior


def voxel_ml(img): return float(np.prod(img.header.get_zooms()[:3])) / 1000.0


def mask_stats(img):
    a = np.asanyarray(img.dataobj) > 0
    n = int(a.sum())
    if n == 0: return {'ml': 0.0, 'voxels': 0, 'touches_edge': False}
    idx = np.argwhere(a); lo, hi = idx.min(0), idx.max(0)
    edge = bool((lo < 5).any() or (hi > np.array(a.shape) - 6).any())
    return {'ml': n * voxel_ml(img), 'voxels': n, 'touches_edge': edge}


def check_candidate(zf, files, region='kidney_right'):
    """Return (ok, reasons, stats). Reads only the masks the region requires."""
    spec = REGIONS[region]; why = []
    for need in spec['required']:
        if need not in files: why.append(f'missing label {need}')
    if why: return False, why, {}
    st = {k: mask_stats(load_canonical(zf, files[k])) for k in spec['required']}
    for k, (lo, hi, inside) in spec['required'].items():
        if not (lo <= st[k]['ml'] <= hi): why.append(f"{k} volume {st[k]['ml']:.0f} mL outside {lo:.0f} to {hi:.0f}")
        if inside and st[k]['touches_edge']: why.append(f'{k} within 5 voxels of the scan edge')
    if not why and spec.get('ratio'):
        num, den = spec['ratio']; r = st[num]['ml'] / st[den]['ml']
        if not (KIDNEY_RATIO[0] <= r <= KIDNEY_RATIO[1]): why.append(f'{num}/{den} volume ratio {r:.2f} outside {KIDNEY_RATIO[0]:.2f} to {KIDNEY_RATIO[1]:.2f}')
    return (not why), why, st


def box_index_bounds(img, lo_mm, hi_mm):
    inv = np.linalg.inv(img.affine)
    corners = np.array([[x, y, z, 1.0] for x in (lo_mm[0], hi_mm[0]) for y in (lo_mm[1], hi_mm[1]) for z in (lo_mm[2], hi_mm[2])]).T
    idx = (inv @ corners)[:3]
    lo = np.floor(idx.min(1)).astype(int) - 2; hi = np.ceil(idx.max(1)).astype(int) + 3
    lo = np.maximum(lo, 0); hi = np.minimum(hi, np.array(img.shape[:3]))
    return lo, hi


def native_crop(img, lo_mm, hi_mm, as_float=False):
    lo, hi = box_index_bounds(img, lo_mm, hi_mm)
    if (hi <= lo).any(): return None
    sub = img.dataobj[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]
    sub = np.asarray(sub, dtype=np.float32) if as_float else (np.asarray(sub) > 0)
    return sub, lo


def sample(crop, img, coords_mm, order, cval):
    sub, off = crop
    inv = np.linalg.inv(img.affine)
    idx = inv[:3, :3] @ coords_mm + inv[:3, 3:4] - off[:, None]
    return ndi.map_coordinates(sub.astype(np.float32 if order else np.uint8), idx, order=order, mode='constant', cval=cval)


def grid_mm(centre, box_mm, vox):
    n = np.maximum(1, np.round(np.array(box_mm) / vox).astype(int))
    axes = [centre[i] + (np.arange(n[i]) - (n[i] - 1) / 2.0) * vox for i in range(3)]
    X, Y, Z = np.meshgrid(*axes, indexing='ij')
    return n, np.stack([X.ravel(), Y.ravel(), Z.ravel()])


OPEN_MM = 4.0   # structures thinner than about twice this (8 mm) and attached to the body, such as a scanner-table pad, are not body


def body_mask(hu, vox):
    b = ndi.binary_opening(hu > -300, iterations=max(1, int(round(OPEN_MM / vox))))   # an opening already restores the shape of what survives
    lab, n = ndi.label(b)
    if n == 0: return np.zeros(hu.shape, bool)
    sizes = ndi.sum(b, lab, range(1, n + 1)); body = lab == (int(np.argmax(sizes)) + 1)
    for z in range(body.shape[2]): body[:, :, z] = ndi.binary_fill_holes(body[:, :, z])
    return body


def hull_region(mask):
    """All voxels inside the convex hull of a mask (the kidney outline, which closes the hilum of a bean-shaped kidney)."""
    pts = np.argwhere(mask)
    if len(pts) < 50: return np.zeros(mask.shape, bool)
    try: tri = Delaunay(pts[ConvexHull(pts).vertices])
    except Exception: return np.zeros(mask.shape, bool)
    lo, hi = pts.min(0), pts.max(0)
    grid = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i] + 1) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    g = grid[tri.find_simplex(grid) >= 0]; out = np.zeros(mask.shape, bool); out[g[:, 0], g[:, 1], g[:, 2]] = True
    return out


def classify(hu, masks, vox):
    """hu: float volume (x,y,z); masks: label name -> bool volume. Later assignments override earlier ones."""
    cls = np.zeros(hu.shape, np.uint8); body = body_mask(hu, vox)
    cls[body] = CID['soft_tissue']
    cls[body & (hu > -190) & (hu < -30)] = CID['fat']
    cls[body & (hu <= -300)] = CID['gas']
    cls[body & (hu > 250)] = CID['bone']
    g = lambda names: np.any([masks[n] for n in names if n in masks], axis=0) if any(n in masks for n in names) else np.zeros(hu.shape, bool)
    cls[g(GROUPS['muscle'])] = CID['muscle']
    cls[g(GROUPS['other_organ'])] = CID['other_organ']
    if 'liver' in masks: cls[masks['liver']] = CID['liver']
    if 'spleen' in masks: cls[masks['spleen']] = CID['spleen']
    kid = g(['kidney_right', 'kidney_left']); cls[kid] = CID['kidney']
    inner = ndi.binary_erosion(kid, iterations=1)                       # not the 1-voxel rim, where partial volume lowers the HU
    cls[inner & (hu < 5)] = CID['renal_sinus']                          # in case a dataset's kidney mask contains the sinus
    for name in ('kidney_right', 'kidney_left'):                       # in TotalSegmentator the mask EXCLUDES the sinus: it is the fat, vessels and pelvis inside the outline
        if name in masks:
            zone = hull_region(masks[name]) & ~kid & (hu < 30) & np.isin(cls, [CID['soft_tissue'], CID['fat']])
            cls[zone] = CID['renal_sinus']
    cls[g(GROUPS['vessel'])] = CID['vessel']
    bowel = g(GROUPS['bowel']); cls[bowel] = CID['bowel']; cls[bowel & (hu <= -300)] = CID['gas']
    cls[g(GROUPS['fluid'])] = CID['fluid']
    cls[g([n for n in masks if BONE_PATTERN.match(n)])] = CID['bone']
    cls[g([n for n in masks if LUNG_PATTERN.match(n)])] = CID['lung']
    return cls


def build_volume(ct_crop, ct_img, label_crops, label_imgs, centre, box_mm, vox):
    n, coords = grid_mm(centre, box_mm, vox)
    hu = sample(ct_crop, ct_img, coords, 1, -1000.0).reshape(n)
    masks = {k: (sample(c, label_imgs[k], coords, 0, 0).reshape(n) > 0) for k, c in label_crops.items()}
    return classify(hu, masks, vox), n


def structure_landmarks(img, box_origin):
    """Geometry from the SEGMENTATION of one structure (never from the picture): centroid, principal axes, extents, pole points, volume."""
    a = np.asanyarray(img.dataobj) > 0
    idx = np.argwhere(a).astype(float); mm = (img.affine[:3, :3] @ idx.T + img.affine[:3, 3:4]).T
    c = mm.mean(0); w, v = np.linalg.eigh(np.cov((mm - c).T)); order = np.argsort(w)[::-1]; v = v[:, order]
    for i in range(3):
        if v[2, i] < 0 or (abs(v[2, i]) < 1e-9 and v[1, i] < 0): v[:, i] = -v[:, i]   # long axis points superior (up), a repeatable sign
    proj = (mm - c) @ v; ext = proj.max(0) - proj.min(0)
    lo_pt = mm[np.argmin(proj[:, 0])]; hi_pt = mm[np.argmax(proj[:, 0])]
    r = lambda p: [round(float(x), 2) for x in p]
    return {'volume_ml': round(float(a.sum() * voxel_ml(img)), 1), 'centroid_mm': r(c - box_origin), 'axes_unit': [r(v[:, i]) for i in range(3)],
            'extent_mm_along_axes': r(ext), 'long_axis_pole_inferior_mm': r(lo_pt - box_origin), 'long_axis_pole_superior_mm': r(hi_pt - box_origin),
            'note': 'Measured on the segmentation mask of this CT model, in box coordinates (mm). Not a clinical reference value.'}


kidney_landmarks = structure_landmarks   # the name used by the first version and by its tests


def write_png(path, rgb):
    h, w, _ = rgb.shape; raw = b''.join(b'\x00' + rgb[y].tobytes() for y in range(h))
    def chunk(t, d): c = struct_pack(len(d)) + t + d; return c + struct_pack(zlib.crc32(t + d) & 0xffffffff)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct_pack(w) + struct_pack(h) + bytes([8, 2, 0, 0, 0])) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
def struct_pack(n): return int(n).to_bytes(4, 'big')


def preview(cls, centre_idx, path, scale=3):
    pal = np.array([c[2] for c in CLASSES], np.uint8); x, y, z = centre_idx
    tiles = [pal[cls[:, :, z].T[::-1]], pal[cls[:, y, :].T[::-1]], pal[cls[x, :, :].T[::-1]]]   # axial, coronal, sagittal (up = anterior or superior)
    hmax = max(t.shape[0] for t in tiles)
    pad = [np.pad(t, ((0, hmax - t.shape[0]), (0, 4), (0, 0))) for t in tiles]
    img = np.concatenate(pad, axis=1); write_png(path, np.repeat(np.repeat(img, scale, 0), scale, 1))


def gz_size(arr): return len(gzip.compress(np.ascontiguousarray(arr).tobytes(), 9, mtime=0))


def run(args):
    T = {}; t0 = time.time(); lines = []
    out = args.out; import os; os.makedirs(out, exist_ok=True)
    region = getattr(args, 'region', 'kidney_right'); spec = REGIONS[region]
    box = [float(v) for v in args.box_mm.split(',')] if args.box_mm else list(spec['box_mm']); vox = args.voxel_mm or spec['voxel_mm']
    zf = zipfile.ZipFile(args.zip); subj = index_zip(zf); T['index_zip_s'] = time.time() - t0
    lines.append(f'Subjects found in the zip: {len(subj)}')
    if not subj: raise SystemExit('no subjects found in the zip (unexpected layout)')
    chosen, tried = None, []
    for sid in ([args.subject] if args.subject else sorted(subj)):
        ok, why, st = check_candidate(zf, subj[sid], region); tried.append((sid, ok, why, st))
        if ok:
            chosen = sid; break
    T['select_s'] = time.time() - t0
    if not chosen:
        rows = '\n'.join(f'- {s}: ' + ('; '.join(w) or 'ok') for s, _, w, _ in tried[:200])
        wfile(os.path.join(out, 'report.md'), f'# CT spike report ({region})\n\nNo subject passed the selection filter ({len(tried)} examined).\n\n{rows}\n')
        print('no subject passed'); return 2
    files = subj[chosen]; req_st = tried[-1][3]
    ct = load_canonical(zf, files['ct']); T['load_ct_s'] = time.time() - t0
    loaded = {}
    def get(name):
        if name not in loaded: loaded[name] = load_canonical(zf, files[name])
        return loaded[name]
    pts = []
    for cname in spec['centre']:
        im = get(cname); aa = np.asanyarray(im.dataobj) > 0; ii = np.argwhere(aa).astype(float); pts.append((im.affine[:3, :3] @ ii.T + im.affine[:3, 3:4]).T)
    centre = np.concatenate(pts).mean(0)
    half = np.array(box) / 2; lo_mm, hi_mm = centre - half, centre + half; box_origin = lo_mm.copy()
    ct_crop = native_crop(ct, lo_mm, hi_mm, as_float=True)
    if ct_crop is None: raise SystemExit('the box is outside the CT')
    inv = np.linalg.inv(ct.affine); fov_lo = np.zeros(3); fov_hi = np.array(ct.shape[:3], float)
    cs = np.array([[x, y, z, 1.0] for x in (lo_mm[0], hi_mm[0]) for y in (lo_mm[1], hi_mm[1]) for z in (lo_mm[2], hi_mm[2])]).T; ci = (inv @ cs)[:3]
    ov = np.clip(np.minimum(ci.max(1), fov_hi) - np.maximum(ci.min(1), fov_lo), 0, None) / np.maximum(ci.max(1) - ci.min(1), 1e-9)
    coverage = float(np.prod(ov))
    label_imgs, label_crops = {}, {}
    keep = set(spec['required']) | set(spec['targets']) | set(spec['centre'])
    wanted = [n for n in files if n != 'ct' and (n in sum(GROUPS.values(), []) or n in keep or n in ('kidney_right', 'kidney_left', 'liver', 'spleen') or BONE_PATTERN.match(n) or LUNG_PATTERN.match(n))]
    for n in wanted:
        im = get(n); crop = native_crop(im, lo_mm, hi_mm)
        if crop is not None and crop[0].any(): label_imgs[n] = im; label_crops[n] = crop
        if n not in keep: loaded.pop(n, None)                                  # keep memory small: only the region's own structures stay loaded
    T['load_labels_s'] = time.time() - t0
    for need in sorted(keep):
        if need not in label_crops: lines.append(f'note: {need} is not inside the box')
    cls, n = build_volume(ct_crop, ct, label_crops, label_imgs, centre, box, vox); T['build_s'] = time.time() - t0
    arr = np.ascontiguousarray(cls.transpose(2, 1, 0))            # shape (nz, ny, nx); flat index = x + nx*(y + ny*z)
    vol_path = os.path.join(out, 'volume.u8.gz'); wfile(vol_path, gzip.compress(arr.tobytes(), 9, mtime=0), 'wb')
    lm = {'box_origin_mm_note': 'All points are in mm from the corner of the volume box (x to the right, y anterior, z superior).'}
    for tname in spec['targets']:
        if tname in label_imgs: lm[tname] = structure_landmarks(label_imgs[tname], box_origin)
    lm_path = os.path.join(out, 'landmarks.json'); wjson(lm_path, lm)
    centre_vox = np.clip(np.round((centre - box_origin) / vox - 0.5).astype(int), 0, n - 1)
    preview(cls, centre_vox, os.path.join(out, 'preview.png'))
    sizes = []
    for v in sorted({1.0, 1.5, 2.0, 3.0, vox}):
        c2, n2 = build_volume(ct_crop, ct, label_crops, label_imgs, centre, box, v); sizes.append((v, tuple(int(x) for x in n2), int(c2.size), gz_size(c2.transpose(2, 1, 0))))   # same byte order as the saved file
    T['sizes_s'] = time.time() - t0
    counts = {CLASSES[i][0]: int((cls == i).sum()) for i in range(len(CLASSES))}
    meta = {'format': 'echoverse-ct-volume', 'formatVersion': 1, 'encoding': 'gzip(uint8), flat index = x + nx*(y + ny*z)', 'shape_xyz': [int(v) for v in n], 'voxel_mm': vox, 'region': {'name': region, 'targets': spec['targets'], 'centre': spec['centre'], 'approach': spec['approach']},
            'box_mm': box, 'axes': 'x to the patient right, y anterior, z superior (RAS+)', 'classes': [{'id': i, 'name': c[0], 'label': c[1]} for i, c in enumerate(CLASSES)],
            'class_voxel_counts': counts, 'educational_label': 'Derived from CT (educational approximation). Not a real ultrasound image. No diagnosis is claimed.'}
    wjson(os.path.join(out, 'volume.json'), meta)
    prov = {'dataset': RECORD, 'subject': chosen, 'created_utc': now_utc(), 'tool': {'name': 'ct_spike.py', 'version': TOOL_VERSION, 'python': platform.python_version(),
            'numpy': np.__version__, 'nibabel': nib.__version__, 'scipy': __import__('scipy').__version__},
            'zip_md5_verified_by_workflow': args.zip_md5_verified, 'selection_filter': {'region': region, 'required_ml_and_inside_scan': spec['required'], 'ratio': spec.get('ratio'), 'note': 'software sanity filter only; no claim of normality'},
            'parameters': {'region': region, 'box_mm': box, 'voxel_mm': vox, 'box_coverage_of_scan': round(coverage, 3)},
            'outputs_sha256': {f: sha256(os.path.join(out, f)) for f in ('volume.u8.gz', 'landmarks.json', 'volume.json')}, 'metadata_copied_from_dataset': 'none (no meta.csv field, no NIfTI header text)'}
    wjson(os.path.join(out, 'provenance.json'), prov)
    wfile(os.path.join(out, 'CREDIT.md'), 
        f"# Credit\n\nDerived from the {RECORD['name']}, version {RECORD['version']}, University Hospital Basel, DOI {RECORD['doi']} ({RECORD['url']}), licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).\n"
        f"Subject {chosen}. Changes made by EchoVerse: cropped to a box around the chosen region ({region}), resampled to {vox} mm voxels, converted to tissue classes from the dataset's own organ labels and CT values. "
        "The dataset asks users to cite its paper (TotalSegmentator, Wasserthal et al., 2023); the exact citation is to be written from the record when the credit entry for `content/credits.json` is made.\n"
        "This is an educational approximation made from a CT scan. It is not an ultrasound image and nothing here is a diagnosis.\n")
    rep = [f'# CT spike report ({region})', '', f'Run (UTC): {now_utc()} · tool {TOOL_VERSION} · Python {platform.python_version()} · numpy {np.__version__} · scipy {__import__("scipy").__version__} · nibabel {nib.__version__}', '',
           f'Subject chosen: **{chosen}** ({len(tried)} examined). Required structures: ' + ', '.join(f'{k} {v["ml"]:.0f} mL' for k, v in req_st.items()) + ' (software filter, not a clinical range).',
           f'Box {box} mm around {" and ".join(spec["centre"])} (approach: {spec["approach"]}); coverage of the box by the scan: {coverage:.2f}.', '', '## Rejected before it', ''] + \
          [f'- {s}: ' + '; '.join(w) for s, ok, w, _ in tried if not ok][:50] + ['', '## Size of the class volume (gzip level 9; raw = voxel count in bytes)', '', '| voxel (mm) | shape x,y,z | raw bytes | gzip bytes |', '|---|---|---|---|'] + \
          [f'| {v} | {s} | {r} | {g} |' for v, s, r, g in sizes] + ['', '## Class voxel counts at the saved resolution', '', ', '.join(f'{k} {v}' for k, v in counts.items()), '',
           '## Time (seconds since start, cumulative)', '', ', '.join(f'{k} {v:.1f}' for k, v in T.items()), '', f'Total {time.time() - t0:.1f} s.', '', '## Notes', ''] + lines + LIMITS
    wfile(os.path.join(out, 'report.md'), '\n'.join(rep) + '\n')
    print(f'OK subject {chosen}: shape {tuple(int(x) for x in n)}, saved {os.path.getsize(vol_path)} bytes gz at {vox} mm, total {time.time() - t0:.1f} s'); return 0


def main():
    p = argparse.ArgumentParser(); p.add_argument('--zip', required=True); p.add_argument('--out', required=True); p.add_argument('--subject')
    p.add_argument('--region', default='kidney_right', choices=sorted(REGIONS)); p.add_argument('--voxel-mm', type=float, default=None); p.add_argument('--box-mm', default=None); p.add_argument('--zip-md5-verified', default='not stated')
    a = p.parse_args()
    try: return run(a)
    except SystemExit: raise
    except Exception:
        import os; os.makedirs(a.out, exist_ok=True); wfile(os.path.join(a.out, 'report.md'), '# CT spike report\n\nFAILED\n\n```\n' + traceback.format_exc() + '\n```\n'); traceback.print_exc(); return 1

if __name__ == '__main__': sys.exit(main())
