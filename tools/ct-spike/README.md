# CT spike (ADR 0009, step E): one organ, one volume

`ct_spike.py` turns **one** subject of the open TotalSegmentator **small subset** (102 subjects, version 2.0.1, CC BY 4.0, University Hospital Basel, DOI 10.5281/zenodo.10047263) into a compact class volume around one kidney. It is an offline developer tool: it is not part of the app, adds no dependency to the repository, and the app still contains no network code.

**What it writes** (about 15 KB to a few hundred KB, never the CT): `volume.u8.gz` (one byte per voxel, class id; flat index `x + nx*(y + ny*z)`; x to the patient's right, y anterior, z superior), `volume.json` (shape, voxel size, class table, counts), `landmarks.json` (kidney centroid, principal axes, extents and pole points **measured on the segmentation**, never on the picture), `provenance.json` (dataset record, subject, tool versions, SHA-256 of the outputs, licence; no field of the dataset's `meta.csv` and no NIfTI header text is copied), `CREDIT.md`, `preview.png` (class colours, three planes), `report.md` (sizes at four voxel sizes, timing, selection, known limits).

**Selection** is a software filter only: both kidneys present, complete in the scan, 70 to 300 mL each, left/right volume ratio between 0.7 and 1.43; the first subject in id order that passes is used. It claims nothing about normality.

## Tests (synthetic CT, no patient data)
```
pip install numpy scipy nibabel
python -m unittest -v test_ct_spike
```
12 tests: selection and rejection, flipped scan axes (the fake CT is built with mirrored axes, so a wrong orientation fails), classes present, a slab joined only by a thin rod is not body, the renal sinus found inside the outline of a bean-shaped kidney whose mask excludes the hilum, repeatable long-axis sign, landmarks from the mask, no dataset metadata copied (a canary string in the fake `meta.csv`), provenance hashes, a real PNG, a clear failure when nothing passes or the zip layout is unexpected. Each deliberate breakage tried on 12 and 13 Dec 2026 was caught.

## Running it on the real data without any local download
Use the workflow `ct-spike.yml` (added by the owner on github.com, manual run only): it downloads the zip on a GitHub runner, checks its md5 (`6b5524af4b15e6ba06ef2d700c0c73e0`), runs the tests and the script, and pushes **only the small outputs and the run log** to the throw-away branch `spike/ct-output` (never to `main`). It refuses to push any file over 20 MB. First real run and its findings: `docs/CT_SPIKE_RESULTS.md`.

## Renderer prototype (part 2)
`render_prototype.mjs` renders B-mode-like pictures from the class volume (`node render_prototype.mjs --dir <volume folder> --out <folder>` writes four PNG views and `timing.json`); `acoustic_params.json` holds the per-class constants with their sources and says which numbers have none. Tests: `node --test test_render_prototype.mjs` (12 tests on synthetic volumes). Results: `docs/CT_SPIKE_RESULTS.md`.

## Limits
See the "Known limits" list in every `report.md`. In short: classes are an approximation (CT values plus labels), a table pad pressed against the back is not removed, no ultrasound physics is applied yet, and no person has judged plausibility.
