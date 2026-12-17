"""Tests for ct_spike.py on a SYNTHETIC CT (ellipsoids), never on patient data. Run: python -m unittest -v test_ct_spike (needs numpy, scipy, nibabel)."""
import gzip, io, json, os, subprocess, sys, tempfile, unittest, zipfile
import numpy as np, nibabel as nib

def rd(path, mode='rb'):
    with open(path, mode) as f: return f.read()


HERE = os.path.dirname(os.path.abspath(__file__)); SCRIPT = os.path.join(HERE, 'ct_spike.py')
CANARY = 'CANARY-PII-9f3a'


def ellipsoid(X, Y, Z, c, r): return (((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2) <= 1.0


def make_subject(kidney_r, gallbladder=True):
    """World (RAS, mm): right kidney at x=+55, left at x=-55, both y=-40; liver +x; spleen -x; spine posterior; lungs superior. The affine FLIPS x and y."""
    shape = (160, 160, 100); sp = (1.5, 1.5, 3.0)
    aff = np.diag([-sp[0], -sp[1], sp[2], 1.0]); aff[:3, 3] = [120.0, 120.0, -150.0]      # array axes run towards the patient's left and posterior
    i, j, k = np.meshgrid(*[np.arange(n) for n in shape], indexing='ij'); X, Y, Z = (aff @ np.stack([i.ravel(), j.ravel(), k.ravel(), np.ones(i.size)]))[:3]
    X, Y, Z = X.reshape(shape), Y.reshape(shape), Z.reshape(shape)
    hu = np.full(shape, -1000.0); body = ellipsoid(X, Y, Z, (0, 0, 0), (105, 75, 145)); hu[body] = -100.0
    hu[ellipsoid(X, Y, Z, (0, 10, 0), (80, 50, 120))] = 40.0
    # a separate slab behind the body, joined to it only by a thin rod (like a strap or cable): it must not be taken as body
    hu[(Y > -100) & (Y < -92) & (np.abs(X) < 60) & (np.abs(Z) < 100)] = 100.0; hu[(np.abs(X) < 3) & (np.abs(Z + 60) < 3) & (Y > -95) & (Y < -70) & ~body] = 100.0
    labels = {}
    def put(name, c, r, value=None):
        m = ellipsoid(X, Y, Z, c, r); labels[name] = m
        if value is not None: hu[m] = value
    put('kidney_right', (55, -40, 0), kidney_r, 35.0); put('kidney_left', (-55, -40, 0), kidney_r, 35.0)
    notch = ellipsoid(X, Y, Z, (30, -40, 0), (12, 12, 12)); labels['kidney_right'] = labels['kidney_right'] & ~notch; hu[notch & (X > 29)] = -80.0   # a bean: the hilum is carved out of the mask (as in TotalSegmentator) and holds fat
    sinus = ellipsoid(X, Y, Z, (55, -40, 0), (kidney_r[0] * 0.4, kidney_r[1] * 0.4, kidney_r[2] * 0.4)); hu[sinus] = -80.0
    put('liver', (80, 10, 10), (30, 40, 50), 60.0); put('spleen', (-85, 0, 10), (12, 30, 40), 50.0)
    put('vertebrae_L1', (0, -62, 0), (18, 12, 120), 500.0); put('lung_upper_lobe_right', (45, 0, 110), (30, 40, 30), -800.0); put('lung_upper_lobe_left', (-45, 0, 110), (30, 40, 30), -800.0)
    put('colon', (0, 40, -20), (25, 15, 40), 10.0); hu[ellipsoid(X, Y, Z, (0, 40, -20), (10, 8, 20))] = -600.0
    put('autochthon_right', (30, -58, 0), (15, 10, 100), 50.0)
    if gallbladder: put('gallbladder', (75, 25, -42), (10, 12, 20), 5.0)      # at the inferior edge of the liver
    return aff, hu, labels


def nifti_gz(arr, aff, dtype):
    img = nib.Nifti1Image(arr.astype(dtype), aff); img.header['descrip'] = CANARY.encode()
    return gzip.compress(nib.Nifti1Image.to_bytes(img), 1)


def make_zip(path, subjects, gallbladder=True):
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_STORED) as z:
        z.writestr('Totalsegmentator_dataset_small_v201/meta.csv', f'image_id;age;gender;institute\ns0001;60;m;{CANARY}\n')
        for sid, kr in subjects:
            aff, hu, labels = make_subject(kr, gallbladder); base = f'Totalsegmentator_dataset_small_v201/{sid}/'
            z.writestr(base + 'ct.nii.gz', nifti_gz(hu, aff, np.int16))
            for name, m in labels.items(): z.writestr(base + f'segmentations/{name}.nii.gz', nifti_gz(m, aff, np.uint8))


def run_script(zip_path, out, *extra):
    return subprocess.run([sys.executable, SCRIPT, '--zip', zip_path, '--out', out, *(extra or ('--box-mm', '160,160,200', '--voxel-mm', '2.0'))], capture_output=True, text=True)   # the first tests pin the small 2 mm box


class CtSpike(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(); d = cls.tmp.name
        cls.zip = os.path.join(d, 'good.zip'); make_zip(cls.zip, [('s0001', (10, 8, 20)), ('s0002', (25, 20, 55)), ('s0003', (25, 20, 55))])
        cls.out = os.path.join(d, 'out'); cls.res = run_script(cls.zip, cls.out)
        cls.meta = json.loads(rd(os.path.join(cls.out, 'volume.json'))) if os.path.exists(os.path.join(cls.out, 'volume.json')) else None

    @classmethod
    def tearDownClass(cls): cls.tmp.cleanup()

    def volume(self):
        raw = np.frombuffer(gzip.decompress(rd(os.path.join(self.out, 'volume.u8.gz'))), np.uint8)
        nx, ny, nz = self.meta['shape_xyz']; return raw.reshape(nz, ny, nx)

    def test_runs_and_picks_the_first_subject_that_passes_the_filter(self):
        self.assertEqual(self.res.returncode, 0, self.res.stderr + self.res.stdout)
        rep = rd(os.path.join(self.out, 'report.md'), 'r')
        self.assertIn('Subject chosen: **s0002** (2 examined)', rep); self.assertIn('s0001:', rep); self.assertIn('volume', rep.split('## Rejected before it')[1].split('##')[0])

    def test_shape_and_classes(self):
        v = self.volume(); self.assertEqual(v.shape, (100, 80, 80)); present = set(np.unique(v).tolist())
        names = {c['id']: c['name'] for c in self.meta['classes']}
        for want in ('kidney', 'renal_sinus', 'liver', 'bone', 'muscle', 'fat', 'gas', 'lung', 'soft_tissue', 'outside_body'): self.assertIn(next(i for i, n in names.items() if n == want), present, want)

    def test_the_renal_sinus_is_found_inside_the_kidney_outline_even_when_the_mask_excludes_it(self):
        v = self.volume(); sinus = next(c['id'] for c in self.meta['classes'] if c['name'] == 'renal_sinus')
        ix, iy, iz = int((36 + 25) / 2 - 0.5), int((-40 + 120) / 2 - 0.5), int((0 + 100) / 2 - 0.5)      # world (36, -40, 0): inside the notch, 6 mm from its centre
        self.assertGreaterEqual(int((v[iz - 1:iz + 2, iy - 1:iy + 2, ix - 1:ix + 2] == sinus).sum()), 14, 'the carved hilum must be classified as renal sinus')

    def test_orientation_is_correct_even_though_the_scan_axes_were_flipped(self):
        v = self.volume(); names = {c['name']: c['id'] for c in self.meta['classes']}; zz, yy, xx = np.indices(v.shape)
        mean = lambda n: np.array([xx[v == names[n]].mean(), yy[v == names[n]].mean(), zz[v == names[n]].mean()])
        k, liver, spine = mean('kidney'), mean('liver'), mean('bone')
        self.assertGreater(liver[0], k[0] + 5, 'the liver is on the patient right (higher x) of the right kidney')
        self.assertLess(spine[1], k[1] - 5, 'the spine is posterior (lower y) to the kidney')
        self.assertLess(abs(k[0] - 39.5), 4); self.assertLess(abs(k[1] - 39.5), 4); self.assertLess(abs(k[2] - 49.5), 4)      # kidney centred in the box

    def test_a_slab_joined_to_the_body_only_by_a_thin_rod_is_not_body(self):
        v = self.volume(); soft = next(c['id'] for c in self.meta['classes'] if c['name'] == 'soft_tissue')
        zz, yy, xx = np.indices(v.shape); X, Y, Z = (xx + 0.5) * 2.0 - 25.0, (yy + 0.5) * 2.0 - 120.0, (zz + 0.5) * 2.0 - 100.0    # box origin = kidney centre minus half the box
        core = (Y > -99) & (Y < -93) & (np.abs(X) < 55) & (np.abs(Z) < 90)
        self.assertGreater(int(core.sum()), 100, 'the slab must be inside the box for this test to mean anything'); self.assertEqual(int(((v == soft) & core).sum()), 0)

    def test_the_long_axis_sign_is_repeatable_whatever_the_scan_orientation(self):
        sys.path.insert(0, HERE); import ct_spike
        n = 41; i, j, k = np.indices((n, n, n)); mask = (((i - 20) / 6.0) ** 2 + ((j - 20) / 8.0) ** 2 + ((k - 20) / 16.0) ** 2) <= 1
        for sx, sy, sz in [(1, 1, 1), (-1, 1, 1), (1, -1, 1), (1, 1, -1), (-1, -1, -1)]:
            img = nib.Nifti1Image(mask.astype(np.uint8), np.diag([sx, sy, sz, 1.0])); lm = ct_spike.kidney_landmarks(nib.as_closest_canonical(img), np.zeros(3))
            self.assertGreater(lm['axes_unit'][0][2], 0.95, (sx, sy, sz)); self.assertAlmostEqual(lm['extent_mm_along_axes'][0], 32, delta=2)
        real = np.linalg.eigh                                    # the sign eigh returns is arbitrary: force both signs and require the same answer
        try:
            for sign in (1.0, -1.0):
                np.linalg.eigh = lambda m, s=sign: (lambda w, v: (w, v * s))(*real(m))
                lm = ct_spike.kidney_landmarks(nib.as_closest_canonical(nib.Nifti1Image(mask.astype(np.uint8), np.eye(4))), np.zeros(3)); self.assertGreater(lm['axes_unit'][0][2], 0.95, sign)
        finally: np.linalg.eigh = real

    def test_landmarks_come_from_the_mask_and_find_the_long_axis(self):
        lm = json.loads(rd(os.path.join(self.out, 'landmarks.json')))['kidney_right']
        self.assertAlmostEqual(lm['volume_ml'], 4 / 3 * np.pi * 25 * 20 * 55 / 1000, delta=8); ax = lm['axes_unit'][0]
        self.assertGreater(abs(ax[2]), 0.95, 'the long axis is superior-inferior'); self.assertGreater(ax[2], 0, 'axis sign is repeatable: superior')
        self.assertAlmostEqual(lm['extent_mm_along_axes'][0], 110, delta=8)
        sup, inf = lm['long_axis_pole_superior_mm'], lm['long_axis_pole_inferior_mm']; self.assertGreater(sup[2], inf[2] + 90)

    def test_nothing_from_the_dataset_metadata_is_copied(self):
        for f in os.listdir(self.out):
            p = os.path.join(self.out, f)
            data = rd(p); data = gzip.decompress(data) if f.endswith('.gz') else data
            self.assertNotIn(CANARY.encode(), data, f)
        prov = json.loads(rd(os.path.join(self.out, 'provenance.json'))); self.assertIn('none', prov['metadata_copied_from_dataset'])

    def test_provenance_hashes_match_and_the_licence_is_recorded(self):
        import hashlib
        prov = json.loads(rd(os.path.join(self.out, 'provenance.json')))
        for f, h in prov['outputs_sha256'].items(): self.assertEqual(hashlib.sha256(rd(os.path.join(self.out, f))).hexdigest(), h, f)
        self.assertEqual(prov['dataset']['licence'], 'CC-BY-4.0'); self.assertEqual(prov['subject'], 's0002')
        self.assertIn('CC BY 4.0', rd(os.path.join(self.out, 'CREDIT.md'), 'r')); self.assertIn('not an ultrasound image', rd(os.path.join(self.out, 'CREDIT.md'), 'r'))

    def test_preview_png_is_a_real_png(self):
        self.assertEqual(rd(os.path.join(self.out, 'preview.png'))[:8], b'\x89PNG\r\n\x1a\n')

    def test_when_no_subject_passes_it_stops_with_a_report_and_a_failure_code(self):
        z = os.path.join(self.tmp.name, 'bad.zip'); make_zip(z, [('s0001', (10, 8, 20))]); o = os.path.join(self.tmp.name, 'badout'); r = run_script(z, o)
        self.assertEqual(r.returncode, 2); self.assertIn('No subject passed', rd(os.path.join(o, 'report.md'), 'r')); self.assertFalse(os.path.exists(os.path.join(o, 'volume.u8.gz')))

    def test_an_unexpected_zip_layout_fails_loudly_not_silently(self):
        z = os.path.join(self.tmp.name, 'empty.zip')
        with zipfile.ZipFile(z, 'w') as f: f.writestr('readme.txt', 'x')
        r = run_script(z, os.path.join(self.tmp.name, 'emptyout')); self.assertNotEqual(r.returncode, 0)


class Regions(unittest.TestCase):
    """The pipeline is not kidney-only: a region says what to centre on, what must be present, which structures get landmarks and from which side to scan."""
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(); d = cls.tmp.name; sys.path.insert(0, HERE); import ct_spike; cls.cs = ct_spike
        cls.zip = os.path.join(d, 'r.zip'); make_zip(cls.zip, [('s0002', (25, 20, 55))])
        cls.saved = dict(ct_spike.REGIONS['liver_gallbladder']['required'])
        ct_spike.REGIONS['liver_gallbladder']['required'] = {'liver': (100.0, 3000.0, False), 'gallbladder': (5.0, 200.0, True)}     # the fake liver is smaller than a real one
        import argparse
        cls.out = os.path.join(d, 'lg'); cls.rc = ct_spike.run(argparse.Namespace(zip=cls.zip, out=cls.out, subject=None, voxel_mm=None, box_mm=None, zip_md5_verified='n/a', region='liver_gallbladder'))
        cls.meta = json.loads(rd(os.path.join(cls.out, 'volume.json')))

    @classmethod
    def tearDownClass(cls): cls.cs.REGIONS['liver_gallbladder']['required'] = cls.saved; cls.tmp.cleanup()

    def test_the_liver_and_gallbladder_region_runs_with_its_own_defaults(self):
        self.assertEqual(self.rc, 0); self.assertEqual(self.meta['region']['name'], 'liver_gallbladder'); self.assertEqual(self.meta['region']['approach'], 'anterior')
        self.assertEqual(self.meta['shape_xyz'], [160, 160, 133]); self.assertEqual(self.meta['voxel_mm'], 1.5); self.assertEqual(self.meta['box_mm'], [240.0, 240.0, 200.0])

    def test_the_gallbladder_is_found_at_the_centre_as_fluid_inside_the_liver(self):
        raw = np.frombuffer(gzip.decompress(rd(os.path.join(self.out, 'volume.u8.gz'))), np.uint8); nx, ny, nz = self.meta['shape_xyz']; v = raw.reshape(nz, ny, nx)
        names = {c['name']: c['id'] for c in self.meta['classes']}; zz, yy, xx = np.indices(v.shape)
        fl = v == names['fluid']; self.assertGreater(int(fl.sum()), 500); c = np.array([xx[fl].mean(), yy[fl].mean(), zz[fl].mean()])
        self.assertLess(abs(c[0] - 79.5), 6); self.assertLess(abs(c[1] - 79.5), 6); self.assertLess(abs(c[2] - 66), 6)         # the box is centred on the gallbladder
        self.assertGreater(int((v == names['liver']).sum()), int(fl.sum()))

    def test_landmarks_belong_to_the_regions_targets_only(self):
        lm = json.loads(rd(os.path.join(self.out, 'landmarks.json'))); self.assertIn('gallbladder', lm); self.assertIn('liver', lm); self.assertNotIn('kidney_right', lm)
        self.assertGreater(lm['liver']['volume_ml'], 100); self.assertLess(lm['gallbladder']['volume_ml'], 20)

    def test_a_scan_without_a_gallbladder_is_refused_with_the_reason(self):
        z = os.path.join(self.tmp.name, 'nogb.zip'); make_zip(z, [('s0002', (25, 20, 55))], gallbladder=False); o = os.path.join(self.tmp.name, 'nogbout')
        r = subprocess.run([sys.executable, SCRIPT, '--zip', z, '--out', o, '--region', 'liver_gallbladder'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 2); self.assertIn('missing label gallbladder', rd(os.path.join(o, 'report.md'), 'r'))

    def test_the_kidney_region_keeps_its_own_filter_and_defaults(self):
        self.assertEqual(self.cs.REGIONS['kidney_right']['voxel_mm'], 1.5); self.assertEqual(self.cs.REGIONS['kidney_right']['approach'], 'posterior')
        self.assertIn('kidney_left', self.cs.REGIONS['kidney_right']['required'])


if __name__ == '__main__': unittest.main()
