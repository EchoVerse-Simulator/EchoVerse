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
| Abdominal Ultrasound Image Dataset (Karim, Mississippi State University, 2025; Sci Data 2026) | 5,468 real images in ten categories including kidneys; patient-wise subset of 170 patients; hospital in Dhaka; burned-in text overlays; classification labels only | **CC BY 4.0** (repository record) | Yes by licence, but static pictures with no segmentation; files and kidney-view quality not examined |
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

## 5. Not verified
The Dhaka dataset files were not downloaded (kidney long-axis quality, normal or abnormal labels, patient consent wording unread); TRUSTED terms not read; Wikimedia licences not surveyed; the three supplied images' sources and copyright not established; no clinical reviewer has judged anything.
