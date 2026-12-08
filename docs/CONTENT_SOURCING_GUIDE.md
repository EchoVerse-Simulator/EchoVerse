# How to get legitimate ultrasound content: anatomy, images and cases

This is the hardest part of the project, and the honest answer has three parts: **where the raw material can come from legally**, **what has to be added by a human expert** (software cannot do this part), and **how the simulation can be made in stages** without ever claiming more realism than it has.

## 1. The rule that decides everything: licences
The app is free and installed on users' devices, so every picture and model inside it is **redistributed** and can be extracted. Every asset needs a licence that allows redistribution inside a free app, with attribution. Avoid "non-commercial" and "research use only" licences for anything inside the app (they also block stores such as F-Droid). Record for each asset: source link, licence, author, date checked, and any change you made. Keep it in `content/<case>/LICENSES.md` and show credits inside the app: the in-app Credits and licences screen exists, and every third-party asset must be listed in `content/credits.json` (the build stops otherwise). Licences such as CC BY-SA require derived content to be shared under the same terms; keep content in its own folder with its own licence so that your code licence stays separate.

## 2. Sources I found (verify each licence on its own page before use)
**3D anatomy (for the 3D patient):**
- **BodyParts3D** (Japan's Database Center for Life Science): the licensor's licence page lists it under Creative Commons Attribution 4.0 (page updated February 2025): https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html. Older files carry older CC BY-SA notices; follow the licensor's current page and keep attribution.
- **Z-Anatomy** (open 3D atlas, Blender-based): published under CC BY-SA 4.0, but some component models carry non-commercial licences; use only parts whose own licence permits redistribution. https://github.com/Z-Anatomy
**Real ultrasound images (for the image shown to the learner):**
- A 2026 curated abdominal ultrasound dataset (thousands of images in ten categories including gallbladder, kidney and liver) published in *Scientific Data*: https://www.nature.com/articles/s41597-026-08897-3. **Check its licence statement and its de-identification statement yourself**; it is a classification dataset, not a set of teaching cases.
- Other public ultrasound datasets exist, but many are "research use only" or non-commercial: they are not suitable inside the app. Always read the licence, not the summary.
- Never use images from the internet, textbooks, other simulators or hospital systems without written permission.

## 3. What a dataset is NOT: it is not a case
A teaching case needs a human expert to decide and write: which views are acceptable (and which are not), where the landmarks are, what the correct measurements and tolerances are, the findings, the diagnosis and its differentials, the explanation, and a review record (author, reviewer, date, next review). Software, and I, must not invent these. **You need a clinician: a sonographer, radiologist, or an ultrasound or anatomy teacher.**

**How to find one:** your university's radiology, anatomy or clinical-skills departments; the teachers who run ultrasound sessions; student ultrasound or medical-education societies; and clinicians who like open educational resources. Offer clear credit (authorship on the case and in the app), a small first task (review ONE case), and explain that it is free and open-source. Ask your university whether the project can be supervised as a thesis, a research project or a teaching-innovation project.

## 4. Making the simulation legitimate, in stages
- **Stage A (start here): reference images.** Real, licensed ultrasound images, each with an expert-defined set of acceptable probe positions and landmarks. The learner moves the probe; the app shows the nearest registered image only where one exists, and says "no image here" elsewhere. This is honest and reliable. The app already supports this design (the image source is swappable).
- **Stage B: images derived from open CT/MRI.** Use open, licensed volumes with organ segmentations to slice a 3D body along the probe plane and apply a simple ultrasound-look effect. It gives free movement but looks less real; it must be labelled "derived".
- **Stage C: physics-based simulation.** Research-grade; only after A and B work, with expert validation.
The case file already records which stage a case uses (`fidelity`), and the interface shows it.

## 5. A realistic first target (one case, done properly)
"Normal kidney, long axis": 3D kidney and body from BodyParts3D or Z-Anatomy (licence-checked), a small set of licensed normal-kidney images, a clinician who defines two acceptable windows, the landmarks and one length measurement with a tolerance, and writes the findings and explanation. That is about one clinician-day of review once the material is collected. Then add cases one at a time.

## 6. What I can build next to make this easy
A command-line "case builder" that takes an image, an annotation file and a licence record, runs the validator, and produces the case files; and a review checklist generated for the clinician. Tell me when you want them.
