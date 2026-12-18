# Dataset check (manual): a look inside an open ultrasound dataset without keeping it

`dataset_check.py` opens the **Abdominal Ultrasound Image Dataset for Organ Classification and Disease Detection** (Mississippi State University, Scholars Junction `research-data/5`, **CC BY 4.0** as stated on its page, 1.4 GB zip) and writes only a short report and small contact sheets:
- folder layout, file counts by type, label-like files (names, and the first line of a table only when the file has at least two lines), image size and brightness statistics from a sample;
- contact sheets for folders whose name contains kidney, renal, liver, gallbladder, spleen, pancreas, aorta, normal (which also matches abnormal) or ascites (the dataset has radiologist-labelled normal and abnormal folders): up to 40 random thumbnails per folder, **at most 128 px high** (too small to read any burned-in text), greyscale, fixed random seed.

Neither the zip nor any original image is written to the output. The tests (`python -m unittest -v test_dataset_check`, needs numpy and pillow, synthetic pictures only) check this, including that no original is copied, that no table row is printed, that a broken image is not fatal, and that the sheets are repeatable. Three deliberate breakages were caught.

Run on GitHub with the `data-spikes.yml` workflow (the owner adds it on github.com; manual run). Output goes to the throw-away branch `spike/dataset-check`, never to `main`.

**Why:** to see whether this dataset is good enough to base a "real image interpretation" case type on, before building anything. It says nothing about the pictures being normal or abnormal and no clinician has looked at them.
