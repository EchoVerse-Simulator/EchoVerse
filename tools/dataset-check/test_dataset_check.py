"""Tests for dataset_check.py on a SYNTHETIC zip (generated pictures, never patient data). Run: python -m unittest -v test_dataset_check (needs numpy, pillow)."""
import argparse, hashlib, io, os, sys, tempfile, unittest, zipfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dataset_check as dc

CANARY = 'PATIENT-CANARY-77'


def rd(path, mode='rb'):
    with open(path, mode) as f: return f.read()


def png(seed, w=640, h=480):
    rnd = np.random.RandomState(seed); a = (rnd.rand(h, w) * 255).astype(np.uint8); a[:20, :] = 255        # noise with a bright band standing in for a burned-in text strip
    b = io.BytesIO(); Image.fromarray(a).save(b, 'PNG'); return b.getvalue()


def make_zip(path, kidneys=12, livers=5, with_kidney_folder=True):
    originals = {}
    with zipfile.ZipFile(path, 'w') as z:
        z.writestr('Dataset/readme.txt', 'x'); z.writestr('Dataset/patients.csv', f'patient_id,age,label\n{CANARY},61,normal\n')
        for i in range(kidneys if with_kidney_folder else 0):
            d = png(i); originals[f'k{i}'] = d; z.writestr(f'Dataset/organ_classification_1/3_Kidneys/k{i}.png', d)
        for i in range(livers): d = png(100 + i, 500, 300); originals[f'l{i}'] = d; z.writestr(f'Dataset/organ_classification_1/1_Liver/l{i}.png', d)
        z.writestr('Dataset/oneline.csv', f'{CANARY},61,normal')                          # a file with a single line must never be printed
        z.writestr('Dataset/organ_classification_1/1_Liver/broken.png', b'not an image'); z.writestr('Dataset/organ_classification_1/9_Pelvis/p0.png', png(999))
    return originals


def run(zip_path, out, **kw):
    a = dict(zip=zip_path, out=out, per_sheet=40, keywords='kidney,liver,gallbladder'); a.update(kw); return dc.run(argparse.Namespace(**a))


class DatasetCheck(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(); d = cls.tmp.name; cls.zip = os.path.join(d, 'd.zip'); cls.orig = make_zip(cls.zip)
        cls.out = os.path.join(d, 'out'); cls.rc = run(cls.zip, cls.out); cls.report = rd(os.path.join(cls.out, 'report.md'), 'r')

    @classmethod
    def tearDownClass(cls): cls.tmp.cleanup()

    def test_it_reports_counts_per_folder_and_the_label_files(self):
        self.assertEqual(self.rc, 0); self.assertIn('3_Kidneys | 12', self.report); self.assertIn('1_Liver | 6', self.report)       # 5 good + 1 broken file is still an image file by name
        self.assertIn('patients.csv', self.report); self.assertIn('9_Pelvis | 1', self.report)

    def test_contact_sheets_exist_only_for_the_requested_organs_and_hold_small_thumbnails(self):
        sheets = sorted(os.listdir(os.path.join(self.out, 'sheets'))); self.assertEqual(len(sheets), 2); self.assertTrue(all('Pelvis' not in s for s in sheets))
        for s in sheets:
            im = Image.open(os.path.join(self.out, 'sheets', s)); rows = -(-(12 if 'Kidney' in s else 5) // 8)
            self.assertEqual(im.height, rows * (dc.THUMB_H + 4), s)                      # every tile is 128 px high: text on the originals cannot be read
        self.assertLessEqual(dc.THUMB_H, 128)

    def test_no_original_picture_and_no_csv_row_is_written(self):
        outs = []
        for root, _, files in os.walk(self.out): outs += [os.path.join(root, f) for f in files]
        hashes = {hashlib.sha256(v).hexdigest() for v in self.orig.values()}
        for p in outs:
            self.assertNotIn(hashlib.sha256(rd(p)).hexdigest(), hashes, p); self.assertNotIn(CANARY.encode(), rd(p), p)
        self.assertIn('patient_id,age,label', self.report)                                  # the header line only, to learn the column names
        self.assertIn('oneline.csv`: not printed', self.report)
        self.assertLess(sum(os.path.getsize(p) for p in outs), 0.1 * os.path.getsize(self.zip))      # the output is a small fraction of the input, so no picture is being copied through

    def test_a_broken_image_is_counted_not_fatal_and_the_result_is_repeatable(self):
        self.assertIn('"sampled"', self.report); out2 = os.path.join(self.tmp.name, 'out2'); run(self.zip, out2)
        for s in os.listdir(os.path.join(self.out, 'sheets')): self.assertEqual(rd(os.path.join(self.out, 'sheets', s)), rd(os.path.join(out2, 'sheets', s)), s)

    def test_when_no_folder_matches_it_says_so(self):
        z = os.path.join(self.tmp.name, 'n.zip'); make_zip(z, with_kidney_folder=False); o = os.path.join(self.tmp.name, 'nout'); run(z, o, keywords='spleen')
        self.assertIn('none: no image folder name contained any of spleen', rd(os.path.join(o, 'report.md'), 'r')); self.assertEqual(os.listdir(os.path.join(o, 'sheets')), [])


if __name__ == '__main__': unittest.main()
