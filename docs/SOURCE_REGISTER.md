# Source Register: open-source projects and datasets (checked 5 December 2026; TotalSegmentator licence re-verified 7 December 2026)

**How this was made.** Each repository below was cloned (shallow) and its licence file, last commit date, language mix and README were read directly. Dataset licences were checked on the web. Claims copied from chat answers (`opensource.txt`) are marked **unverified** unless re-checked. **A licence found here is not legal advice;** before any asset or code ships, re-read the licence text and record it in the case's `LICENSES.md` and in `NOTICE`.

Reuse policy: `docs/adr/0008-reuse-policy-for-open-source.md`. Image-source decision: `docs/adr/0009-ct-derived-images-behind-imagesource.md`.

## A. Projects

| Project | Licence found | Language / last commit | What it is | What EchoVerse may take | Status |
|---|---|---|---|---|---|
| **Insonate** (`kenshln47/insonate`) | MIT (`LICENSE`, "Copyright (c) 2026 kenshln47") | TypeScript (102 `.ts`, 16 `.tsx`); 2026-10-03 | Browser abdominal simulator. Ray-traced B-mode from segmented CT; 6.4k-line engine package (`sono-engine`); probe kinematics, view coach, findings, Doppler, breathing, calipers, English + Arabic, offline PWA. Two patients from TotalSegmentator (about 3.8 MB and 6.4 MB gzipped per case). | **Best candidate.** Same language and licence class as EchoVerse. Candidate for adaptation (not copying whole): tissue-class model, ray-traced renderer, probe-to-skin fitting, anatomy-mode answer key. Its two derived patient files are CC BY 4.0 (per its `docs/data.md`) and need attribution. | **Study, then spike.** Not clinically validated as far as I could find (no validation claim read). Parts we must NOT take: Probe Cam (camera), service worker/PWA, `fetch()` case loader (our CSP is `connect-src 'none'`), share links. |
| abdominal-ultrasound-simulator (`kariagepompadour/...`) | MIT (c) 2026 | Python; 2026-12-03 | CT-derived abdominal simulator, 22 views. Anatomy from the **SPL Abdominal Atlas** under the **3D Slicer licence** (BSD-style with extensions; its full text must accompany use). | Ideas (view list). | Ideas only. Atlas data **needs licence review** before any use. |
| EchoSim (`peterdoubell/Echosim`) | MIT (c) 2026 | JavaScript; 2026-11-22 | Echocardiography teaching model (TTE/TEE, Doppler, measurements graded against the model). Has a feedback API (`api/feedback.js`). | Ideas for a later cardiac module (measurements read from the model). | Later. Network feedback code is excluded by our invariants. |
| SCAHN (`robbie-med/scahn`) | `package.json` says MIT; no `LICENSE` file at root; models separately licensed (BodyParts3D, stated CC BY 4.0 in its README, **unverified at source**) | JavaScript; 2026-10-01 | Phone as virtual probe paired to a screen through a relay server with six-digit room codes. | Ideas only. | Incompatible: needs a server and pairing (zero-network rule). On-device motion sensor stays a later option. |
| SonoSpadePP (`tohnperfect/SonoSpadePP`) | Apache-2.0 | Python; 2026-11-27 | Research code: CT-derived physics render translated to realistic ultrasound by a trained network; tests on paired kidney data. Paper "under review". | Reading only. | Not for the app (training, weights, GPU). Useful to understand limits of CT-derived images. |
| SnappySonic (`SciKit-Surgery/snappysonic`) | BSD (UCL) | Python; 2023-05 | Replays recorded frames from a tracked probe. | None. | Skip: replay approach, needs tracking hardware. |
| USC simulator (`hoodlm/affordable-medical-ultrasound-training-simulator`) | MIT (c) 2013-2019 | Unity/C#; 2023-12; 142 MB | Unity AR simulator. | None. | Skip (engine, size). |
| EDUS2 (`asclepius/edus2`) | **GPL-3.0** (`COPYING`) | shell/SVG; 2017 | RFID-triggered video clips on a mannequin. | **No code.** | Skip. |
| ingle/ultrasound-simulation | `LICENSE` carries a third-party copyright (Zagzebski); terms not fully read | C++/MATLAB; 2017 | Scatterer phantoms and image formation. | Concepts only. | Skip code. |
| DeepUSsimulation (`CesareMagnetti/...`) | **No licence file** (all rights reserved) | Python; 2021 | Deep-learning synthesis. | **Nothing.** | Skip. |
| TEESimulator (`osamamalik/TEESimulator`) | **No licence file** | Arduino/C++; 2020 | TEE hardware trainer. | **Nothing.** | Skip. |
| SonoSK, SIMUS/PyMUST, k-Wave, RDG-USIS, i4h-sensor-simulation, OSUT | **Not checked** (SonoSK said GPL-3.0+ in a chat answer, unverified) | n/a | Physics simulators and papers. | Algorithms from published papers may be reimplemented cleanly. | Check before use. Physics runs offline on a developer machine only (blueprint Stage C). |

## B. Datasets and anatomy

| Asset | Licence | Use | Status |
|---|---|---|---|
| **TotalSegmentator CT dataset v2** (Zenodo `10047292`; 1,228 CTs, 117 structures, 23.6 GB; University Hospital Basel) | **CC BY 4.0, verified 7 Dec 2026 on the Zenodo record itself** (record 10047292, Rights → License: "Creative Commons Attribution 4.0 International"). The page says a newer version exists; its licence was not read. Real clinical CT from routine care: attribution is required (credits screen) and derived images must carry the ADR 0009 label. | CT plus organ labels for CT-derived 3D body and images. Attribution required (Wasserthal et al., *Radiology: AI* 2023). | **Licence confirmed 7 Dec. Usable with a credits entry (`content/credits.json`) and the ADR 0009 label.** |
| **TRUSTED** (*Scientific Data* 2025; paired 3D transabdominal ultrasound + CT of 96 kidneys, 48 patients; de-identified; about 16 GB) | **Not found** in what I read | The only real-ultrasound source found that matches "normal kidney, long axis". | **Licence unverified.** Do not use until read and recorded. |
| BodyParts3D | Stated CC BY 4.0 by SCAHN | 3D organ meshes. | Unverified at source; share-alike risk to check. |
| SPL Abdominal Atlas | 3D Slicer licence | CT atlas with labels. | Needs review. |

## C. What this does and does not fill
- **3D body:** yes, from TotalSegmentator-class CT with labels (licence confirmed 7 Dec 2026; see the TotalSegmentator row).
- **Ultrasound image tied to the same pose:** yes, as a **CT-derived approximation** (never real ultrasound; labelled as such).
- **Real clinical ultrasound clips:** **not filled.** No redistributable clip library was found. TRUSTED (kidney, 3D volumes) is a lead, licence unverified.
- **Clinical cases:** not filled. Case text in other projects is not clinically reviewed and is not adopted. A named clinical reviewer is still needed.

## D. Licence traps
GPL/AGPL code or assets cannot be merged into an Apache-2.0 app. Share-alike data (CC BY-SA) and non-commercial or no-derivatives terms need review and are normally refused (F-Droid requires free licences for assets too). No licence file means all rights reserved.
