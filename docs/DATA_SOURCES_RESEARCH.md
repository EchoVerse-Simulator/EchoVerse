# Where the app's images can come from: research and a first comparison (13 December 2026)

Question from the owner: is CT-derived imaging the ideal way to fill the app, is it the best open source, are there other options? Every licence below was read on the source's own page on 13 Dec 2026 unless it says otherwise. Our credits gate accepts only CC0, CC BY, MIT, Apache, BSD content; never NC, ND, SA, GPL.

## 1. Comparison with real images the owner supplied (comparison only; the images are not in the repository)
Three different pictures of normal kidneys from teaching web pages (one longitudinal view with calipers, two labelled teaching figures). Their copyright status is unknown, so nothing from them is stored or used in the app. Against our long-axis render:
- **Matches in broad strokes:** a rounded dark kidney with a brighter central echo complex, layered bright lines of the abdominal wall, dark rib shadows.
- **Differences (visible):** (1) in the real picture the kidney lies shallow; in ours it lies 114 mm from the skin and is cut by the bottom of the picture (our planner takes the nearest clean skin path inside the crop box, there is no probe pressure and no choice of acoustic window); (2) the real kidney shows separate medullary pyramids, a thin bright capsule, and a branching sinus with dark calyces; ours is one dark ring around one bright blob, because the CT labels give a single kidney class and 2 mm voxels cannot hold a sub-millimetre capsule; (3) texture: ours is coarse, uniform and slightly blocky with dashed layer lines, the real one has fine speckle and smooth depth-dependent brightness; (4) missing effects: enhancement behind fluid, reverberation, perirenal fat echoes, harmonic imaging; (5) ragged edges where our crop box ends.
- **Reading:** CT-derived data can teach gross anatomy, probe handling, orientation, organ size and shadows. It cannot, with this labelling, show the fine parenchymal pattern (pyramids, cortex, calyces) that the labelled teaching figures are about.

## 2. Candidate sources
| Source | What it is | Licence as read | Usable here? |
|---|---|---|---|
| TotalSegmentator CT (small subset 10.5281/zenodo.10047263) | CT plus organ labels | CC BY 4.0 (record) | Yes: gives a movable 3D probe; limits above |
| Open Kidney Ultrasound Data Set (Singla et al. 2022) | 514 real B-mode kidney images, cortex, medulla, capsule annotated by two sonographers | The paper is CC BY 4.0, but the **data and code are CC BY-NC-SA, registration required** (project README) | **No** (NC and SA) |
| Abdominal Ultrasound Image Dataset (Karim, Mississippi State University, 2025; Sci Data 2026) | 5,468 real images from 563 patients in ten categories including kidneys; two radiologists; normal and abnormal folders; patient-level diagnoses for 170 patients; hospital in Dhaka; burned-in text overlays (located by JSON files); no segmentation | **CC BY 4.0** (read on the dataset's own page on 14 Dec; the page also says it was curated solely for research in deep learning) | Yes by licence, but static pictures with no segmentation; files and kidney-view quality not examined (the `dhaka` job of `data-spikes.yml` will look); ask the authors whether use in a free teaching app is fine |
| TRUSTED (paired 3D transabdominal ultrasound and CT, 59 kidney ultrasound volumes) | The ideal data for this project | A user agreement must be completed by whoever requests it (data descriptor); terms not read | **Not without permission** |
| Wikimedia Commons ultrasound images | Single pictures | Licence differs per file: some CC BY 4.0, many CC BY-SA (for example a widely used series); SA is not accepted by our gate | Only file by file, static |
| TUS-REC (forearm), leg 3D ultrasound (GPL) | Open tracked 3D ultrasound | forearm: not read; leg: GPL | Not kidney / not usable |

## 3. What the literature says (read, not tested)
A 2025 scoping review of 80 studies (Applied Sciences 15(23):12535) sorts B-mode simulation into interpolative (reslicing real data), wave-based, ray-based, convolution-based and AI-driven methods; interpolative methods look real but lose realism when beam direction or attenuation change. Ray-based volume rendering from CT is an established line (for example UltraScatter, UltraRay, DiffUS, 2025, which map CT values to acoustic impedance and report realistic speckle on phantoms), so our approach is mainstream, not exotic.

## 4. Options, with my assessment
1. **Keep CT-derived for the probe-handling core** (open, movable in 3D) and say plainly what it teaches. Improve it cheaply: pose and depth, finer voxels (1 mm is 253 KB), better speckle, surface-based capsule echo.
2. **Add a second case type: real-image interpretation** from CC BY pictures (the Dhaka set, or volunteer scans), with a named clinical reviewer to label structures and decide what is normal. This is the only way to teach echotexture and pathology.
3. **Ask the TRUSTED authors for permission** (or other groups with tracked 3D kidney ultrasound) to use or redistribute a few volumes: the best possible data, a question to send, not an assumption.
4. **Volunteer contribution**: sonographers or doctors scanning consenting volunteers and releasing the clips under CC BY with a clinical reviewer. Best quality and clinically owned; needs consent and ethics.
5. **Use real images only as quality targets** (comparison by the owner), never copied; calibration of brightness from permissively licensed images is possible later.
6. **Not recommended now:** a neural network that makes CT look like ultrasound (risk of invented anatomy, model licences, size).

## 5. Not verified (sections 1 to 4)
The Dhaka dataset files were not downloaded (kidney long-axis quality, normal or abnormal labels, patient consent wording unread); TRUSTED terms not read; Wikimedia licences not surveyed; the three supplied images' sources and copyright not established; no clinical reviewer has judged anything.

## 6. Whole-body view (added the same day, after the owner pointed out that sections 1 to 4 looked only at the kidney)
Sections 1 to 4 concern the kidney because the spike was a kidney. This section covers the rest of the body. **Licences of the ultrasound datasets below are as reported in the supplementary licence table of an open 2026 paper that audited 53 public datasets on 14 Sep 2026 (arXiv 2609.19230, Tables S1 and S1b).** I read that table, not each source's own page, and the part I could read ended at CAMUS, so HC18, ACOUSLIC and others are unread. **Every licence must be re-read at its source before any use.**

### 6.1 CT side (a probe that can be moved in 3D)
TotalSegmentator v2 labels 117 structures on CT: organs (liver, spleen, kidneys, pancreas, gallbladder, stomach, bowel, bladder, adrenals, thyroid gland, prostate and more), lungs by lobe, vessels (aorta, venae cavae, portal and splenic vein, iliac vessels), bones (vertebrae, ribs, pelvis, long bones), muscles, and parts of the head. In the free `total` task the heart is **one** class; the heart chambers were moved to a subtask (`heartchambers_highres`) that the project places under an academic licence, together with `appendicular_bones`, `tissue_types` and `face`, so those are **not** assumed free for us. The dataset record itself is CC BY 4.0 (read on 7 and 11 Dec); whether the record's labels include the chamber classes was not checked.

### 6.2 Region by region
| Region | CT-derived 3D probe | Real ultrasound sources (licence as reported) | What I suggest |
|---|---|---|---|
| Abdomen: liver, gallbladder, spleen, pancreas, kidneys, aorta, IVC, bladder | Yes, all labelled | Dhaka abdominal set CC BY 4.0 (read on its record); AUL liver CC BY 4.0; Open Kidney set NC-SA (no) | CT for probe handling and anatomy; real images for texture and pathology |
| Heart | Weak: one heart class, no motion, chambers in a restricted subtask | CardiacNet CC BY 4.0; CAMUS CC BY-NC-SA (no); EchoNet-Dynamic, EchoNet-Pediatric, RVENet research-use non-commercial (no); EchoCP and CardiacUDC CC BY-NC (no) | Real-image and clip interpretation; CardiacNet is the only candidate, unverified |
| Lungs and pleura (point-of-care) | Lungs are labelled, but lung ultrasound is about artefacts (A-lines, B-lines, sliding) that a CT volume does not produce this way | LUSS (lung artefacts) CC BY 4.0; PPL (pulmonary lesions) CC BY 4.0 | Real-image interpretation |
| Vessels | Aorta, IVC, iliacs labelled | Common carotid artery set CC BY 4.0 | CT plus real |
| Thyroid and neck | Thyroid gland labelled | TN3K MIT; SegThy CC BY (tracked 3D thyroid volumes) | Both; tracked real 3D (reslicing real data) is the most realistic route and needs a licence check |
| Muscle and musculoskeletal | Muscles and bones labelled | STMUS-NDA CC BY 4.0 | Both |
| Obstetrics (fetal) | None (a CT is not done in pregnancy) | JNU-IFM CC BY 4.0; FASS (fetal abdominal structures) CC BY 4.0; HC18 unread | Real images only, with a clinical reviewer; ethically sensitive |
| Breast | None | BrEaST, BUS-UC, BUSI-WHU CC BY 4.0; BUSI unclear (paper CC BY 4.0, data licence not stated there) | Real images only |
| Pelvis, prostate, bladder | Bladder and prostate labelled | A prostate set listed as CC BY 4.0 (identity not verified) | CT plus real |
| Trauma (free fluid) and nerve blocks | No | Nothing usable found (brachial plexus set non-commercial; nerve set under Kaggle rules) | Later |

### 6.3 What this means for the design
- **Three kinds of case, not one.** (A) a 3D scan from CT for any region the labels cover (probe handling, orientation, anatomy, size, shadows); (B) interpretation of real images or clips (echotexture, pathology, heart, lung, obstetrics, breast); (C) later, reslicing of real tracked 3D ultrasound where a permissive set exists.
- **The CT pipeline is kidney-only today** (`ct_spike.py` boxes the right kidney). Generalising it to any structure or region is mostly parameters (target label, box, pose planner per region). Each region would be its own small volume (the kidney box is 55 KB at 2 mm). A whole torso at 3 mm is on the order of a megabyte by voxel count and the observed compression; that is an estimate, not a measurement. One CT scan does not cover every region, so subjects are picked per region.
- **A named clinical reviewer** is needed for every case type before anything is shown as clinical, and especially for (B).

## 7. Owner's answers, 13 Dec 2026
(1) He will approach the TRUSTED authors himself and tell me the outcome. (2) He asked me to take the quality judgement of the real-versus-ours comparison (section 1): that judgement is mine and stands, but it is an engineering judgement, not a clinical sign-off. (3) The first release tag: not yet. (4) After the research he agreed to continue with the plan in section 8.

## 8. Decision and what was built (14 Dec 2026)
Conclusion reached with the owner: **continue, do not change the approach, do not wait for TRUSTED.** Two case types, not one: 3D scans from CT where the labels cover the region, and interpretation of real images with a clinical reviewer. Order agreed: (1) renderer fixes, (2) the pipeline generalised to regions (kidney, liver with gallbladder), (3) a look inside the Dhaka dataset before building anything on it, then back to Milestone 8. Built and tested on synthetic data: `tools/ct-spike` (regions, 17 and 14 tests), `tools/dataset-check` (5 tests), and the workflow `data-spikes.yml` for the owner to add; none of it has run on the real data yet.

### 8.1 What the Dhaka dataset's own page says (read on 14 Dec)
- Ten organ categories (aorta, gallbladder, hepatic vein, kidneys, liver, ovaries, pancreas, portal vein, spleen, and a pelvic urinary and reproductive group); 563 patients at MH Samorita Medical College and Hospital, Dhaka; folders `organ_classification_1` (2,775 images), `anomaly_detection_1` (2,012 normal, 796 abnormal), a combined organ-and-anomaly master folder with an ascites class, `anomaly_detection_2` (656 normal, 269 abnormal), `organ_classification_2` (1,334), `Patient_Wise` (170 patients, 2,326 images, diagnoses in an Excel file and a text file). Two radiologists examined the patients.
- JSON files give CRAFT-detected coordinates of text and annotation overlays for four of the folders; the page says they are automatic and not clinical annotations. The page also advises double-checking the labels of the experimental combined folder.
- Ethics statement: approval of the hospital's ethical review board, written institutional permission to share, images anonymised and de-identified. Licence statement: CC BY 4.0, "openly available for research and academic purposes".
- **Reading:** the licence permits our use; the stated purpose is research in deep learning, so a courtesy request to the authors is wise. The labels are radiologists' but nobody named is responsible for them in our app: a named clinical reviewer would still have to own any case built from these pictures.
