#!/usr/bin/env python3
"""
Look inside the Abdominal Ultrasound Image Dataset (Mississippi State University, CC BY 4.0) without keeping it:
reports its folder layout, file counts, image sizes and label files, and makes SMALL contact sheets (thumbnails at most 128 px high, too small to read
burned-in text) of selected organ folders so a person can judge the pictures. The zip and the original images are never written anywhere.
Usage: python dataset_check.py --zip PATH --out DIR [--per-sheet 40] [--keywords kidney,liver,gallbladder,spleen,pancreas,aorta,normal,ascites]
"""
import argparse, collections, hashlib, io, json, os, random, re, statistics, sys, zipfile
import numpy as np
from PIL import Image

IMG_EXT = {'.png', '.jpg', '.jpeg', '.bmp', '.tif', '.tiff', '.webp'}
LABEL_EXT = {'.csv', '.json', '.txt', '.xlsx', '.xml', '.yaml', '.yml'}
THUMB_H = 128


def ext(name): return os.path.splitext(name)[1].lower()
def wfile(path, data, mode='w'):
    with open(path, mode) as f: f.write(data)


def layout(names, depth=4):
    """directory (to `depth` levels) -> Counter of extensions"""
    tree = collections.defaultdict(collections.Counter)
    for n in names:
        if n.endswith('/'): continue
        parts = n.split('/'); d = '/'.join(parts[:-1][:depth]) or '.'; tree[d][ext(n) or '(none)'] += 1
    return tree


def sample_stats(zf, names, k=300, seed=1):
    rnd = random.Random(seed); pick = rnd.sample(names, min(k, len(names))); w, h, gray, mean, bad = [], [], 0, [], 0
    for n in pick:
        try:
            im = Image.open(io.BytesIO(zf.read(n))); w.append(im.width); h.append(im.height); a = np.asarray(im.convert('RGB'), dtype=np.float32)
            if np.abs(a[..., 0] - a[..., 1]).mean() < 2 and np.abs(a[..., 1] - a[..., 2]).mean() < 2: gray += 1
            mean.append(float(a.mean()))
        except Exception: bad += 1
    if not w: return {'sampled': 0, 'unreadable': bad}
    return {'sampled': len(w), 'unreadable': bad, 'width': [min(w), int(statistics.median(w)), max(w)], 'height': [min(h), int(statistics.median(h)), max(h)],
            'greyscale_fraction': round(gray / len(w), 3), 'mean_brightness_0_255': round(statistics.mean(mean), 1)}


def contact_sheet(zf, names, path, per_sheet, seed=1, cols=8):
    rnd = random.Random(seed); pick = rnd.sample(names, min(per_sheet, len(names))); tiles = []
    for n in pick:
        try:
            im = Image.open(io.BytesIO(zf.read(n))).convert('L'); tiles.append(im.resize((max(1, round(im.width * THUMB_H / im.height)), THUMB_H), Image.LANCZOS))
        except Exception: continue
    if not tiles: return 0
    cell_w = max(t.width for t in tiles); rows = -(-len(tiles) // cols); sheet = Image.new('L', (cols * (cell_w + 4), rows * (THUMB_H + 4)), 0)
    for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * (cell_w + 4), (i // cols) * (THUMB_H + 4)))
    sheet.save(path, optimize=True); return len(tiles)


def run(args):
    os.makedirs(os.path.join(args.out, 'sheets'), exist_ok=True)
    zf = zipfile.ZipFile(args.zip); infos = [i for i in zf.infolist() if not i.is_dir()]; names = [i.filename for i in infos]
    images = [n for n in names if ext(n) in IMG_EXT]; labels = [n for n in names if ext(n) in LABEL_EXT]
    by_parent = collections.defaultdict(list)
    for n in images: by_parent[os.path.dirname(n)].append(n)
    kw = [k.strip().lower() for k in args.keywords.split(',') if k.strip()]
    sheets = {}
    for parent, files in sorted(by_parent.items()):
        low = parent.lower().replace(' ', '').replace('_', '')
        hit = next((k for k in kw if k in low), None)
        if hit:
            fn = re.sub(r'[^A-Za-z0-9]+', '_', parent).strip('_')[-60:] + '.png'; n = contact_sheet(zf, files, os.path.join(args.out, 'sheets', fn), args.per_sheet); sheets[parent] = (fn, n, len(files))
    tree = layout(names)
    rep = ['# Dataset check report', '', f'Files: {len(names)} ({len(images)} images, {len(labels)} label-like files). Total size in the zip: {sum(i.file_size for i in infos) / 1e6:.0f} MB.', '',
           '## Folders (first four levels) and file types', '', '| folder | files by type |', '|---|---|']
    for d, c in sorted(tree.items())[:200]: rep.append(f'| {d} | ' + ', '.join(f'{k} {v}' for k, v in sorted(c.items())) + ' |')
    rep += ['', '## Image folders with their image counts', '', '| folder | images |', '|---|---|'] + [f'| {p} | {len(f)} |' for p, f in sorted(by_parent.items())][:200]
    rep += ['', '## Label-like files (names only)', ''] + [f'- {n}' for n in labels[:60]]
    for n in labels[:6]:
        if ext(n) == '.csv':
            try:
                lines = zf.read(n).decode('utf8', 'replace').splitlines()
                if len(lines) >= 2 and len(lines[0]) <= 300: rep += ['', f'Header of `{n}` (first line only, no rows): `{lines[0]}`']      # a file with one line is not header plus rows: print nothing of it
                else: rep += ['', f'`{n}`: not printed (fewer than two lines or an overlong first line)']
            except Exception: pass
    rep += ['', '## Image statistics (random sample of up to 300 images)', '', '```', json.dumps(sample_stats(zf, images), indent=1), '```', '', '## Contact sheets (thumbnails at most 128 px high)', '']
    rep += [f'- `{p}`: {n} of {tot} images -> `sheets/{fn}`' for p, (fn, n, tot) in sheets.items()] or ['- none: no image folder name contained any of ' + ', '.join(kw)]
    rep += ['', '## Credit', '', 'Abdominal Ultrasound Image Dataset for Organ Classification and Disease Detection, Mississippi State University (Scholars Junction, research-data/5), licence CC BY 4.0 as stated on its page. Thumbnails here are small derived pictures made for a quality check; the original images are not stored.']
    wfile(os.path.join(args.out, 'report.md'), '\n'.join(rep) + '\n')
    print(f'OK: {len(images)} images, {len(sheets)} contact sheets'); return 0


def main():
    p = argparse.ArgumentParser(); p.add_argument('--zip', required=True); p.add_argument('--out', required=True); p.add_argument('--per-sheet', type=int, default=40)
    p.add_argument('--keywords', default='kidney,renal,liver,gallbladder,spleen,pancreas,aorta,normal,ascites')   # 'normal' also matches 'abnormal'
    return run(p.parse_args())

if __name__ == '__main__': sys.exit(main())
