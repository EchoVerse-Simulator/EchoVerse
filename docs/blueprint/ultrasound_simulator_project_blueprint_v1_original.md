# Case-First Ultrasound Simulator — Product Blueprint and AI Build Specification

**Document purpose:** A product requirements document, technical plan, content strategy, and master build prompt for an AI software-development agent. It describes an original medical-education platform with a comparable breadth of interaction to commercial browser-based ultrasound simulators, but with a stronger case-first assessment workflow.

**Working product name:** Choose a new name after a trademark/domain review. Do not use the diSplay U/S name, branding, visual assets, proprietary code, course text, or proprietary case material.

**Primary audience:** Undergraduate medical students, clinical-year students, residents, instructors, and university medical faculties.

**Intended use:** Educational practice and assessment only. It is not a medical device, diagnostic tool, or replacement for supervised clinical scanning. Clinical content, reference values, and scoring must be reviewed by qualified clinicians.

---

## 1. Product vision

Build a high-quality, cross-platform ultrasound-learning environment in which a student receives a clinical case, examines a virtual patient with a simulated ultrasound machine, acquires or is shown the relevant image, performs the required measurements, interprets the findings, and submits a diagnosis. The case—not the 3D model—is the centre of the learning experience.

The platform should teach five linked abilities:

1. **Clinical reasoning:** understand the history, symptoms, examination findings, and clinical question.
2. **Ultrasound acquisition:** select a suitable probe and preset, position and manipulate it, locate the required acoustic window, and optimise the image.
3. **Image recognition:** identify anatomy, pathology, artefacts, landmarks, and the correct examination plane.
4. **Measurement:** place calipers and traces correctly, choose the correct measurement method, and interpret the result against reference ranges.
5. **Clinical interpretation:** integrate the case history and ultrasound findings, select the most likely diagnosis, identify relevant differentials, and explain the next appropriate step.

The experience should support a novice learning mode, an independent practice mode, a timed examination mode, and an instructor-led classroom mode.

## 2. Reference capability baseline and originality boundary

The public diSplay U/S feature catalogue describes ultrasound settings (including depth, focal length, gain, and dynamic range), mouse/pad probe management, smartphone probe control, screenshots, distance and angle measurements, slider-based probe control, breath-hold, anatomy visibility/transparency/highlighting, a 3D beam view, alternate views, palpation, and post-exam analysis. Its public product page also describes healthy and pathological virtual patients, guided exercises, MCQs/curricula, smartphone gesture training, and specialty offerings such as obstetrics/gynecology, kidney, bladder/prostate, lung, FAST, and endoscopic ultrasound.

Use those as a **functional benchmark only**. Build a distinct product with original layouts, interaction design, content, assets, data, and code. Do not scrape, reverse engineer, copy, or redistribute proprietary material. Publicly visible capabilities are not a licence to reproduce proprietary implementation or course content.

### Baseline-to-improvement map

| Capability | Required implementation | Improvement beyond a basic simulator |
|---|---|---|
| Ultrasound machine settings | Depth, gain, TGC, frequency, focus, dynamic range, zoom, presets, harmonics and supported imaging modes | Controls should produce understandable image changes, with beginner explanations and reset-to-preset |
| Probe manipulation | Mouse, touch, keyboard, sliders and optional phone sensor controller | Six-degree-of-freedom manipulation, clear movement coaching, calibration and replay of probe path |
| Probe types | Linear, curvilinear, phased-array, endocavitary and specialist probes as appropriate | Each probe has realistic footprint, field of view, frequency range and recommended use |
| 3D patient/anatomy | Rotatable body model with selectable organs, layers and landmarks | Anatomical labels, transparency, hide/show, pathology overlays, crosshair and synchronized beam plane |
| 3D beam view | Display beam footprint/plane and structures intersected | Live beam geometry, slice preview and explanation of how probe rotation changes the image |
| Ultrasound image | Real-time or near-real-time image update as probe moves | Case-specific image content, cine clips, image optimisation and explicit fidelity labelling |
| Measurements | Distance and angle at minimum | Ellipse, area, circumference, volume, tracing, organ-specific and Doppler measurements |
| Screenshots/cine | Save still images and clips | Annotate, label, compare with reference, add to report and submit evidence for grading |
| Patient interaction | Breath-hold and palpation where clinically relevant | Respiratory/cardiac motion, probe pressure, limited mobility, pain/tenderness and realistic task constraints |
| Guided learning | Tutorials, guided exercises, quizzes and courses | Structured learning objectives, mastery progression and adaptive remediation |
| Post-exam analysis | Feedback after submission | Criterion-level score, measurement overlays, acceptable acquisition windows, diagnostic reasoning feedback and retry plan |
| Assessment | MCQ and case result | Transparent weighted rubric, partial credit, skipped-search penalty, attempt history and faculty analytics |

## 3. Core student workflow: case first

This workflow is the defining product feature. Do not design the platform as a free-roam 3D anatomy toy with cases added later.

### 3.1 Case briefing

The student opens a case card and sees a realistic medical file containing only information that should be available at that stage:

- Patient age and relevant demographic details.
- Presenting complaint and duration.
- Relevant history, risk factors, medications, and previous investigations.
- Vital signs and physical-examination findings when appropriate.
- The clinical question or reason for ultrasound.
- Requested examination/protocol, where appropriate.
- Learning objectives and difficulty level.

Do not reveal the definitive diagnosis, hidden pathology labels, reference measurements, or answer key before submission unless the selected tutorial mode explicitly allows them.

### 3.2 Examination workspace

The student enters a virtual examination room. The screen should include:

- A 3D patient model with body orientation controls.
- A simulated ultrasound console and live B-mode viewport.
- Current probe type, preset, depth, frequency and mode indicators.
- Probe-position and orientation controls.
- An optional anatomy/beam overlay panel.
- A measurement and annotation toolbar.
- Case notes and a checklist that can be collapsed.
- A progress tracker showing required tasks without disclosing answers.

The student can change patient orientation, select a body region, choose a probe and begin scanning.

### 3.3 Find the view (optional but assessed)

The student should normally locate the required acoustic window by manipulating the probe. For example, the task might request a longitudinal renal view, a four-chamber cardiac view, a FAST hepatorenal view, a fetal biometric plane, or a gallbladder long-axis view.

The assessment engine must support more than one clinically acceptable probe pose. Grade the resulting anatomical plane, landmarks and visible structures—not only an exact transform coordinate.

Provide a **Reveal target view / Skip acquisition** action. When used:

- Move the simulator to an instructor-defined acceptable target view, or reveal the correct stored view if live volume simulation is not available for that case.
- Keep the measurement, interpretation and diagnosis tasks active.
- Deduct only the acquisition/search component or apply a clearly disclosed fixed penalty. Do not erase the student's measurement or diagnostic score.
- Record that the view was revealed, the point in the session when it was used, and whether hints were used.
- Allow the student to hide the target overlay and practise manipulating the probe after viewing it.

Recommended default scoring: acquisition/search is **10–15%** of the case score, so skipping has a meaningful but proportionate consequence. Faculty must be able to configure the weight and penalty by course and case.

### 3.4 Freeze, capture and measure

Once the student believes the correct image is acquired, they can freeze the image, browse a cine loop if one exists, save one or more screenshots, and add measurements. Each measurement task must identify:

- The required structure and anatomical plane.
- The correct method (linear distance, ellipse, trace, volume, Doppler velocity, angle, ratio, etc.).
- Units and orientation.
- Whether one value or multiple values are expected.
- The accepted reference interval or target range, when appropriate.
- A clinically justified tolerance or grading curve.

The student enters or places measurements using on-image calipers. Support both automatic calculation from caliper placement and manual numeric entry where appropriate. Manual entry must not bypass the need to place calipers in tasks specifically assessing caliper technique.

### 3.5 Submit interpretation and diagnosis

The final case form should include:

- Main ultrasound finding(s), selected from a structured list and/or short free text.
- Most likely diagnosis.
- One or more differential diagnoses when the case requires it.
- Severity or grading when relevant.
- Confidence rating (optional, for reflection rather than correctness points unless a course explicitly assesses calibration).
- Suggested next step or management action when covered by the learning objective.

The platform should distinguish image finding, diagnosis, and management. A student can identify a finding correctly but choose an incorrect diagnosis; these should be scored separately.

### 3.6 Debrief and comparison

After final submission—or immediately in learning mode—show:

- Overall score and score by domain.
- The expected view and one or more acceptable alternative views.
- Student screenshot next to the reference image or overlay.
- Correct anatomical landmarks and pathology annotations.
- Student measurements versus reference values, absolute error, percentage error, accepted range, and placement feedback.
- Correct finding, diagnosis, relevant differential(s), and reasoning.
- Why tempting incorrect answers are incorrect.
- A concise explanation of the underlying pathology and common pitfalls.
- A recommended tutorial or practice case based on missed skills.

Do not mark an answer wrong merely because it differs from one exact numeric value when clinically valid tolerances or accepted methods apply.

## 4. Learning modes

1. **Guided tutorial:** step-by-step instructions, highlighted controls, animated probe demonstrations, optional anatomy labels, hints, and immediate feedback.
2. **Guided case:** case briefing with prompts and a structured scanning checklist; hints permitted and scored transparently.
3. **Independent practice:** no step-by-step prompts; student controls the scan and gets a debrief at the end.
4. **Clinical challenge:** timed case, limited hints, optional acquisition skip with penalty, and hidden answer key until submission.
5. **Healthy anatomy lab:** normal anatomy only; learn standard planes, normal variants, organ dimensions, landmarks, and normal Doppler patterns.
6. **Measurement lab:** focused tasks on caliper placement, tracing, biometric calculations, ratios, and measurement interpretation.
7. **Image interpretation lab:** static and cine image sets without 3D scanning, useful for rapid case volume and exams.
8. **OSCE / practical exam:** instructor-assigned cases, fixed time, controlled resources, locked attempts and cohort reporting.
9. **Free exploration sandbox:** no score; explore anatomy and machine controls without a case objective.

## 5. Simulator feature specification

### 5.1 Probe and patient manipulation

The probe should be an interactive 3D object with a visible footprint and orientation marker. Support:

- Translation across the skin surface in two dimensions.
- Lift/lower and contact control where relevant.
- Rotation around the probe's long axis (rotation).
- Rock/tilt around the short axis and long axis.
- Heel-toe manoeuvre.
- Sweep/fan through a volume.
- Slide along an anatomical axis.
- Compression/release with a constrained range.
- Optional respiration and patient repositioning controls.

**Input methods:** mouse drag, right-drag or modifier keys, scroll wheel, keyboard nudges, touch gestures, accessible on-screen sliders, and optional phone-as-probe controller. Provide a control legend, sensitivity settings, reset/re-centre, invert-axis options, calibration and a visible probe-orientation indicator.

The input system should be configurable rather than hardcoding one mouse gesture. Avoid conflicts between rotating the 3D patient and manipulating the probe; provide explicit interaction modes and a clear active-object highlight.

### 5.2 Probe library

Create a probe catalogue with configurable properties:

- Linear array: superficial structures, vascular, MSK, breast, thyroid, lung/pleura.
- Curvilinear/convex array: abdomen, obstetrics, pelvis, FAST.
- Phased array: cardiac and intercostal windows.
- Endocavitary/transvaginal: pelvic and early obstetric studies.
- Endorectal: prostate and selected pelvic applications.
- Endoscopic ultrasound probe: advanced/future module.
- Small-footprint/hockey-stick probe: superficial and paediatric/specialist use.

Each probe needs footprint, orientation markers, frequency range, field-of-view geometry, depth capability, array type, recommended presets, and supported imaging modes. Availability should depend on the curriculum and case rather than showing every probe for every exam.

### 5.3 Ultrasound system and image controls

Implement controls that affect the displayed image or clearly indicate when a control is a teaching-only simulation:

- B-mode: depth, overall gain, time-gain compensation (TGC), frequency, focus/focal zones, dynamic range, zoom, sector width, harmonics, persistence, speckle reduction/compound imaging where supported, freeze and cine playback.
- Presets: abdomen, renal, obstetric, gynaecology, cardiac, lung, vascular, MSK, breast, thyroid and paediatric.
- M-mode for motion over time.
- Colour Doppler: colour box, scale/PRF, gain, wall filter, baseline, steering and colour map.
- Power Doppler: sensitivity and display settings.
- Pulsed-wave spectral Doppler: sample gate, gate position, angle correction, scale/PRF, baseline, wall filter, sweep speed and waveform trace.
- Continuous-wave Doppler for appropriate cardiac/vascular cases.
- Tissue Doppler only in a dedicated advanced cardiac module.
- Optional MI/TI educational indicators and explanation; avoid suggesting that this simulator provides real patient exposure readings.

A control must not be a decorative slider. It should update a relevant visual, numerical, or explanatory property. If a physical effect is not modelled, explain the simplification in the UI and in the case's fidelity notes.

### 5.4 3D anatomy and beam visualisation

Provide:

- Rotatable 3D patient with zoom, pan, front/back/left/right presets and reset.
- Skin, muscle, ribs, organs, vessels, bones and selected pathology models as separate layers where data permits.
- Hide/show, isolate, opacity/transparency, colour highlight and label controls.
- Select an organ to focus the camera and reveal a short anatomy card.
- Probe footprint and beam volume/cone/sector shown in 3D.
- Live beam plane or slice intersection through the model.
- Linked crosshair between 3D model, anatomy planes and ultrasound viewport.
- Ability to show the structures crossed by the beam and structures outside the beam.
- Toggle between teaching overlay and assessment view. Hide labels and overlays in challenge mode.

For each view, show probe marker, orientation (e.g. marker direction), patient orientation and image orientation. Include a short explanation of how probe movement changes the displayed plane.

### 5.5 Anatomy windows, views and patient interaction

Offer predefined anatomical windows and protocol checkpoints, but do not make these the only route to a valid view. Support patient position variants such as supine, left lateral decubitus, right lateral decubitus, sitting/semi-recumbent and other positions only when the case supports them.

Breath-hold should pause or modify respiratory motion for a defined short interval. Palpation should be modelled only where there is a relevant educational objective; do not make it an unexplained magic visibility button. Where a clinical manoeuvre changes the acoustic window, explain the reason.

### 5.6 Image capture, cine and reporting

- Save still screenshots with case/session metadata.
- Save a cine loop when the case has a dynamic sequence.
- Place labels, arrows, calipers and freehand annotations.
- Add captures to a structured examination report.
- Compare captures side-by-side or with a semi-transparent overlay.
- Export a PDF report for personal study or instructor review.
- Record timestamps, selected probe, settings and relevant probe pose with each capture.
- Do not expose a student's answer key in report metadata before the assessment closes.

### 5.7 Measurement toolkit

General tools: point-to-point distance, multi-segment distance, angle, ellipse/area, circumference, freehand trace, volume from supported dimensions, ratio, Doppler velocity and waveform tracing.

Organ/system-specific measurement templates should be defined by expert-reviewed case content. Examples include:

- Obstetrics: crown-rump length, biparietal diameter, head circumference, abdominal circumference, femur length, estimated fetal weight inputs, amniotic-fluid assessment, and gestational-age context.
- Gynaecology: uterine and ovarian dimensions, endometrial thickness and follicle/cyst dimensions.
- Cardiology: chamber dimensions, LV systolic function tasks, selected M-mode measures, TAPSE where taught, valve Doppler velocities/gradients and ejection-fraction estimation by the method taught.
- Vascular: vessel diameter, compression/diameter tasks, spectral Doppler peak systolic and end-diastolic velocity, resistive and pulsatility indices where appropriate.
- Abdomen: organ dimensions, common bile duct, aorta, lesion dimensions, fluid depth and gallbladder wall/stone measurements where indicated.
- Renal/urinary: renal length, cortical thickness where appropriate, collecting-system dimensions, bladder pre/post-void volume and prostate volume.
- Lung/pleura: pleural-fluid depth or selected protocol metrics; lung ultrasound is often pattern-based rather than a single numeric measurement.
- MSK: tendon/muscle/effusion dimensions and selected dynamic assessment.

Every measurement template must include units, landmarks, acquisition-plane requirements, formula/version where applicable, normal range source, allowed tolerance and whether the measurement is clinically meaningful for that specific case. Reference intervals can vary by gestational age, patient characteristics, technique and guideline version; do not hardcode a universal range without context.

## 6. Curriculum and case library

Create courses as structured learning paths, not just folders of unrelated case files. Each course should have prerequisites, learning objectives, lessons, normal-anatomy content, scanning protocols, guided cases, independent cases, quizzes, a final practical assessment and completion criteria.

### 6.1 Foundational curriculum

- Ultrasound physics and image formation: frequency, wavelength, attenuation, reflection, refraction, scattering, resolution, artefacts, gain, depth and focus.
- Machine orientation and probe markers.
- Probe selection and preset choice.
- Standard planes and acoustic windows.
- Systematic scanning and image documentation.
- Normal anatomy and common variants.
- Measurement principles, units and sources of error.
- Doppler fundamentals, angle dependence and common artefacts.
- Clinical limitations, safety, infection control, consent and escalation.

### 6.2 Dedicated healthy course — mandatory core

This course should be extensive and usable independently of pathology modules. It should teach:

- Normal appearance of each organ and tissue in multiple planes.
- Standard views and landmarks.
- Normal organ dimensions and how they vary with age, sex, body size, pregnancy and technique.
- Normal vascular anatomy and Doppler patterns.
- Normal cardiac anatomy, chamber views and basic function.
- Normal lung/pleural appearance and common artefacts.
- Normal obstetric development and standard biometric planes by gestational stage.
- Common normal variants that must not be overcalled as disease.
- Side-by-side normal versus abnormal image libraries.

### 6.3 Specialty courses

Build a broad curriculum with staged releases. Each module should contain normal anatomy, protocol, common findings, measurements, differential diagnosis and cases at beginner/intermediate/advanced levels.

1. **POCUS and general clinical ultrasound:** basic survey, focused questions, machine operation and image acquisition.
2. **Abdominal ultrasound:** liver, biliary tree, gallbladder, pancreas, spleen, aorta, bowel where relevant, ascites and abdominal masses.
3. **Renal and urinary:** kidneys, hydronephrosis, renal cysts/masses, stones where visible, bladder, retention, prostate and post-void residual.
4. **Obstetrics:** early pregnancy, intrauterine pregnancy, viability, dating, first-trimester findings, second/third trimester overview, fetal position, placenta, fluid and standard biometry. Advanced fetal anomaly assessment should be a separately governed specialist course.
5. **Gynaecology:** uterus, endometrium, ovaries, follicles, cysts, fibroids, pelvic fluid, ectopic-pregnancy learning cases and transvaginal technique.
6. **Cardiology / echocardiography:** parasternal, apical, subcostal and suprasternal windows; chambers, valves, pericardium, LV/RV function, haemodynamics and Doppler. Build in levels; do not imply that basic POCUS equals a full diagnostic echocardiogram.
7. **Lung and pleural ultrasound:** A-lines, B-lines, pleural line, lung sliding, consolidation, pleural effusion and pneumothorax patterns.
8. **FAST / eFAST and emergency POCUS:** RUQ, LUQ, pelvis, pericardial window, pleural windows, free fluid and appropriate protocol limitations.
9. **Vascular ultrasound:** venous compression/DVT protocol, basic arterial assessment, carotid fundamentals and Doppler principles.
10. **Breast ultrasound:** normal anatomy, cystic/solid lesion patterns, orientation and measurement; include a carefully reviewed classification lesson where taught.
11. **Thyroid and neck:** thyroid anatomy, nodules, cervical lymph nodes, salivary glands and vascular landmarks.
12. **Musculoskeletal:** shoulder, knee, ankle, tendons, muscles, joint effusions, bursae and selected dynamic manoeuvres.
13. **Paediatric ultrasound:** age-appropriate anatomy and protocols, with specialist-reviewed normal ranges.
14. **Advanced / future modules:** endoscopic ultrasound, transcranial Doppler, neonatal cranial, scrotal/testicular, procedural guidance and other university-requested specialties.

### 6.4 Case coverage strategy

The goal should be broad coverage of common clinical presentations, not a marketing claim that the first release includes every condition. Prioritise cases by frequency, educational value, urgency, and whether ultrasound is a suitable modality. For each organ system include:

- Normal/healthy reference cases.
- Common benign conditions.
- Common inflammatory/infective conditions.
- Obstructive and fluid-related conditions.
- Vascular conditions where ultrasound is appropriate.
- Masses and suspicious findings with appropriate caveats.
- Emergency presentations.
- Normal variants and mimics.
- Technically difficult or limited studies.
- Negative studies where the correct answer is the absence of the suspected pathology.

Illustrative case bank (not exhaustive):

- Gallstones, acute cholecystitis, biliary dilatation, fatty liver, cirrhotic morphology, ascites and focal liver lesion patterns.
- Hydronephrosis, renal cysts, renal mass patterns, bladder retention, post-void residual and prostate enlargement.
- Early intrauterine pregnancy, ectopic-pregnancy teaching scenario, miscarriage patterns, dating, fetal biometry, placenta location and abnormal amniotic-fluid volume.
- Ovarian cysts, fibroids, endometrial thickening and pelvic free fluid.
- Pericardial effusion, reduced LV function, RV strain teaching scenario, aortic stenosis Doppler, selected valve regurgitation patterns and normal echo views.
- Pleural effusion, pulmonary oedema pattern, consolidation, pneumothorax pattern and normal lung scan.
- FAST-positive free fluid, FAST-negative trauma case and eFAST pleural findings.
- DVT protocol positive/negative cases, selected arterial stenosis and normal vascular studies.
- Breast cyst versus solid lesion patterns; thyroid nodules and cervical lymph-node cases.
- Rotator-cuff pathology, tendon abnormalities, joint effusions and normal dynamic tendon views.

Every final diagnosis and reference measurement must be reviewed by a clinician with relevant expertise. Where guidelines differ, identify the guideline/source and version in the content metadata.

## 7. Case design and content model

Create a reusable case-authoring format. A case must be data-driven so new cases can be added without writing new simulator code.

### 7.1 Required case fields

- Unique case ID, version, title, specialty, organ system and tags.
- Difficulty, prerequisites, learning objectives and estimated learner level.
- Patient demographics and de-identified case narrative.
- Presentation, history, examination, vitals and available tests.
- Clinical question and required protocol.
- Patient model / volume / mesh / dataset references.
- Probe types and presets permitted or recommended.
- Required target views and acceptable alternative views.
- Annotated landmarks, structures and pathology regions.
- Expected image(s), cine loops and reference screenshots.
- Measurement tasks with method, units, reference value/range, formula, tolerance and scoring curve.
- Expected findings, diagnosis, acceptable synonyms and differentials.
- Explanation, rationale, pitfalls and learning resources.
- Scoring rubric and hint/reveal penalties.
- Source references, licensing, de-identification status, reviewer names/roles, approval date and review date.
- Content fidelity status: real clinical ultrasound, derived/reconstructed data, synthetic training data, or hybrid.

### 7.2 Case difficulty design

- **Beginner:** clear pathology, common probe, standard window, obvious landmarks, broad measurement tolerance, guided hints.
- **Intermediate:** less obvious pathology, multiple views, modest image optimisation, distractor findings, tighter measurement tolerance.
- **Advanced:** subtle findings, limited windows, multiple pathologies, differential diagnosis, Doppler, dynamic assessment, time constraints and more stringent technique.

### 7.3 Data-driven case example

A case could ask the learner to investigate right upper quadrant pain. The case file gives symptoms, relevant history and examination findings. The learner selects a curvilinear probe and abdominal preset, locates a gallbladder long-axis view, identifies the gallbladder and surrounding landmarks, measures a specified structure or finding, records whether secondary features are present, and submits the likely diagnosis. The debrief compares the acquired plane and caliper placement with expert annotations, explains the evidence for and against the diagnosis, and suggests a related normal and abnormal case.

## 8. Assessment and scoring engine

The grading model must be configurable by instructor, course and case. A reasonable initial default is:

| Domain | Starting weight | What is assessed |
|---|---:|---|
| Probe technique and view acquisition | 15% | Appropriate probe/preset, correct window, acceptable orientation and landmarks, optimisation |
| Image interpretation / finding identification | 20% | Recognises structures, pathology, artefacts and key signs |
| Measurements | 30% | Correct measurement selection, caliper placement, method, units and numeric accuracy |
| Diagnosis and differential | 25% | Correct main diagnosis, acceptable synonyms, relevant differential(s) |
| Clinical reasoning / next step | 10% | Connects history and imaging, explains key evidence, identifies appropriate next step where taught |

This is a configurable starting point, not a universal educational standard. A measurement-focused module may raise the measurement weight; a diagnostic interpretation module may raise diagnosis and reasoning weights.

### 8.1 Acquisition scoring

Grade the acquired image against expert-defined acceptable regions in pose/plane space and image content. Use a combination of:

- Landmark presence and visibility.
- Required structures visible in the correct relationship.
- Plane orientation and anatomical coverage.
- Image optimisation when explicitly assessed.
- Probe choice and preset appropriateness.

Do not rely only on Euclidean distance from a single target probe coordinate. There can be several clinically acceptable acquisition paths.

### 8.2 Measurement scoring

Use both technique and numeric accuracy. Score:

- Correct structure and measurement method.
- Correct anatomical landmarks/caliper placement.
- Correct plane.
- Correct units.
- Numeric closeness to the approved answer or accepted interval.

Use a case-specific tolerance curve rather than one global threshold. Give partial credit where method and placement are mostly correct but the value is slightly outside tolerance. For some measurements, the accepted reference may be an interval, not a single target number.

### 8.3 Skip, hints and reveal penalties

- Reveal target view: lose the acquisition/search points that would otherwise be earned, or apply a faculty-configured penalty within the acquisition domain.
- Hint: small configurable deduction, with hint level tracked.
- Reveal a landmark: more deduction than a subtle hint.
- Reveal the answer: disable diagnostic credit for that item, but allow continued learning and measurement practice.
- Retry: allow practice retries; exam retries follow instructor rules.

The UI must disclose the penalty before the student confirms the action. Never silently change the score.

### 8.4 Feedback rubric

Feedback should be specific and teach the underlying skill. Examples:

- “The kidney is visible, but the long axis is oblique; rotate the probe slightly to include both poles.”
- “The measurement endpoints include adjacent parenchyma; place the calipers at the specified capsule margins.”
- “The image shows the target finding, but the diagnosis does not account for the associated secondary sign.”

Feedback text and annotated overlays must be authored or approved by clinical educators. AI may draft explanations for review, but must not publish clinical answer keys without expert approval.

## 9. Tutorials, quizzes and examinations

### 9.1 Simulator onboarding

A mandatory interactive tutorial should teach:

1. Patient orientation and transducer marker.
2. Selecting a probe and preset.
3. Sliding, rotating, rocking, tilting, sweeping and heel-toe manipulation.
4. Understanding the 3D beam and live imaging plane.
5. Optimising depth, gain, frequency and focus.
6. Freeze, cine and screenshot capture.
7. Distance, ellipse, trace and Doppler measurements.
8. Anatomy transparency/highlight and overlay toggles.
9. Submitting a case and reading the debrief.

The tutorial should be skippable after a short skills check, repeatable at any time, keyboard accessible, and available on desktop/tablet/mobile layouts.

### 9.2 Assessment types

- Single-best-answer MCQ and multiple-select.
- Matching anatomy labels to structures.
- Image-based diagnosis.
- Artefact identification.
- Correct-plane selection.
- Measurement tasks with calipers.
- Short clinical interpretation.
- Timed practical case.
- OSCE-style station with a rubric.
- Longitudinal progress tests and course examinations.

Question banks should support randomised case variants, difficulty, topic tags, explanations, attempt limits and item statistics. Avoid reusing the exact same question sequence for every student in a high-stakes exam.

## 10. Student, instructor and university features

### 10.1 Student portal

- Dashboard with enrolled courses, progress and next recommended task.
- Case library with filters by specialty, difficulty, normal/pathological, organ, learning objective and estimated time.
- Bookmarks and personal notes.
- Saved screenshots and reports.
- Attempt history and skills radar/competency map.
- Weak-area recommendations based on demonstrated performance.
- Certificates or course completion records where configured by the institution.

### 10.2 Instructor portal

- Create courses, modules, lessons and learning paths.
- Assign cases, quizzes and practical exams to groups.
- Set deadlines, attempts, timers, hint policies and score weights.
- Build case collections and OSCE circuits.
- View individual and cohort performance.
- Inspect measurement errors, acquisition failures and common misconceptions.
- Review submitted screenshots/reports and add feedback.
- Export grades and reports.
- Create institution-specific cases using an approval workflow.

### 10.3 Case-authoring studio

Provide a non-programmer authoring tool for approved clinical educators. It should allow upload/import of datasets, anatomy segmentation review, selection of acceptable views, annotation of landmarks/pathology, definition of measurement tasks, rubric configuration, answer-key writing, preview, peer review and publication. Version every change so prior student attempts retain the exact case version they used.

### 10.4 University administration

- Multi-tenant institution and department structure.
- Role-based access: student, instructor, course director, content reviewer, institutional admin and platform admin.
- Bulk student enrolment and cohort management.
- Optional SSO and LMS integration (LTI 1.3 or another institution-approved method).
- Grade export, audit logs, retention settings and institution-level analytics.

## 11. Technical architecture

### 11.1 Recommended delivery model

Build one responsive web application first, installable as a Progressive Web App (PWA). Reuse the same core interface and simulator engine for:

- Modern desktop browsers on Windows and macOS.
- Browser-based tablets.
- Android phones/tablets via a packaged Android shell once the web experience is stable.
- Optional Windows desktop package once performance and offline needs justify it.

Do not build four separate products. Keep the simulator logic and content model shared.

### 11.2 Proposed technology stack

A practical starting stack (the implementation team may substitute equivalent tools with written justification):

- Frontend: React + TypeScript, with a component system and responsive design.
- Application shell: Next.js or a comparable React app framework; keep the heavy simulator route isolated from ordinary LMS pages.
- 3D: Three.js or Babylon.js, with WebGL2 as the dependable baseline. Add WebGPU as progressive enhancement only after capability detection and device testing; MDN currently marks WebGPU as not universally available.
- Image/volume processing: Web Workers and WebAssembly where beneficial; keep expensive processing off the UI thread.
- Backend: FastAPI/Python for medical-image ingestion/processing and a typed REST API; alternatively a modular TypeScript backend if the team has a strong reason. Avoid premature microservices.
- Database: PostgreSQL for users, courses, cases, assessments, attempts, scores and metadata.
- Object storage: S3-compatible storage for image volumes, meshes, segmentation masks, reference images and exports.
- Cache/queue: Redis and a background worker for image conversion, segmentation tasks, report generation and offline simulation preprocessing.
- Authentication: secure standards-based authentication with institution-friendly SSO support.
- Deployment: containerised services, CI/CD, automated database migrations, staging and production environments, backups and observability.

### 11.3 Simulator engine boundaries

Keep these concerns in separate modules:

1. **Patient scene engine:** 3D body, anatomy mesh, organ layers, camera and patient pose.
2. **Probe engine:** probe model, six-degree-of-freedom pose, contact/pressure and interaction mapping.
3. **Beam engine:** transducer geometry, beam footprint, field-of-view and image-plane transforms.
4. **Ultrasound image engine:** B-mode/M-mode/Doppler display generation and machine-control effects.
5. **Measurement engine:** calipers, geometry, formula evaluation, validation and units.
6. **Case runtime:** loads the case definition, task sequence, hidden target data and rules.
7. **Assessment engine:** evaluates acquisition, measurements, findings and diagnosis.
8. **Session recorder:** records actions, probe pose, settings, screenshots, hints, timestamps and submitted answers.

The engine must expose typed interfaces so case content, rendering and grading can evolve independently.

### 11.4 Important truth about image generation and fidelity

A CT or MRI volume is useful for reconstructing 3D anatomy, but it does not, by itself, contain all the acoustic properties required to create physically faithful ultrasound images. Ultrasound appearance depends on acoustic impedance boundaries, scattering, attenuation, sound speed, transducer characteristics, beamforming and acquisition settings.

Therefore implement fidelity in stages:

- **Stage A — curated reference data:** use appropriately licensed and de-identified real ultrasound images/cine loops for the relevant case, with expert annotations. Link them to a 3D anatomy model for teaching. This is the reliable first release path.
- **Stage B — pose-responsive volume sampling:** use a registered 3D volume or collection of expert-selected planes to generate a plausible image as the probe changes pose. Interpolate only where valid data supports it; clearly mark approximation and avoid inventing unseen pathology.
- **Stage C — acoustic simulation:** create offline precomputed B-mode/Doppler datasets using validated acoustic models and tissue-property maps, potentially using tools such as k-Wave or another appropriately licensed simulator. Validate against real ultrasound data and expert review before using for scoring.
- **Stage D — advanced dynamic simulation:** model respiratory/cardiac movement, tissue deformation, probe pressure and selected Doppler haemodynamics where supported by validated data.

Do not ask an AI coding agent to create “realistic ultrasound physics” as a single frontend effect. Do not use random speckle/noise over a CT slice and describe it as clinically realistic ultrasound. Every case must declare its fidelity/data source.

### 11.5 Medical imaging data pipeline

- Ingest licensed DICOM data and relevant ultrasound cine/still images.
- De-identify all patient data before it enters the teaching content environment.
- Validate metadata, orientation, spacing, units and image geometry.
- Convert and cache data into browser-efficient formats/tiles where appropriate.
- Segment organs, vessels and pathology; retain versioned source-to-segmentation links.
- Register modalities only when registration is clinically reviewed and technically acceptable.
- Create meshes, masks, annotated planes and reference measurements.
- Package a case bundle with manifest, checksums, licence/provenance, version and fidelity label.
- Run a case validation suite before publication.

Support DICOM/DICOMweb-compatible workflows where useful. DICOMweb includes web services for searching, retrieving and storing imaging studies (commonly referred to as QIDO-RS, WADO-RS and STOW-RS). Do not expose a public DICOM import endpoint without authentication, file validation, de-identification and storage controls.

### 11.6 Data model (minimum entities)

- User, role, institution, department, cohort and enrolment.
- Course, module, lesson, learning objective and prerequisite.
- Case, case version, case asset, case source, clinical reviewer and approval.
- Patient model, anatomy structure, segmentation, annotated view and acceptable acquisition region.
- Probe type, preset, simulator setting and supported imaging mode.
- Measurement task, measurement reference, formula, unit and tolerance rule.
- Question, answer option, rubric, hint and explanation.
- Session, action event, probe pose, setting change, screenshot, cine and report.
- Submission, student answer, measured value, score component, feedback and attempt.
- Audit event, data-retention policy and consent/licence metadata.

Store measurements with unit and method metadata, not as untyped numeric values. Store clinical content separately from UI strings so it can be reviewed and translated.

### 11.7 API and event design

Define versioned APIs for authentication, course/case catalogue, case launch, asset manifest, session state, probe input events, image/volume requests, screenshot upload, measurement submission, diagnosis submission, assessment result, instructor analytics and case authoring.

Session event types should include at least: `case_started`, `probe_selected`, `preset_selected`, `probe_pose_changed`, `machine_setting_changed`, `target_view_revealed`, `hint_used`, `image_frozen`, `screenshot_saved`, `measurement_added`, `measurement_edited`, `finding_selected`, `diagnosis_submitted`, `case_submitted` and `debrief_opened`.

Record enough information to reproduce and review an assessment session without capturing unnecessary sensitive data.

## 12. Mobile probe companion

An optional phone companion should turn the phone into a motion controller for a desktop/tablet session:

1. The student opens the simulator on a computer/tablet.
2. The simulator displays a one-time QR code/session code.
3. The student opens the companion web app or Android app and joins the session.
4. The phone requests motion-sensor permission and displays a calibration step.
5. Tilting/rotating the phone changes the virtual probe orientation; touch controls can move the probe and trigger buttons.
6. The controller displays connection state, calibration, sensitivity and emergency disconnect.

Use a secure pairing flow and short-lived session tokens. Synchronise input events with low latency and provide a mouse/keyboard fallback. Do not assume phone orientation directly equals physical probe position without calibration and a clear coordinate mapping. Support device permissions, sensor absence and network interruption gracefully.

For the first release, a browser-based companion can be sufficient; package a native Android app only after validating the sensor workflow and university demand.

## 13. Quality, security, privacy and governance

- Treat real patient images and clinical histories as sensitive health data. Use properly licensed data and robust de-identification; verify re-identification risk, including burned-in annotations and metadata.
- Apply GDPR principles and obtain legal/privacy review for the countries and institutions served. Health data is a special category under GDPR Article 9; the lawful basis and safeguards must be established by the institution/platform operator.
- Use TLS in transit, encryption at rest, role-based access, least privilege, secure secrets, backups, audit trails and retention/deletion policies.
- Separate development, staging and production data. Never use real identifiable patient data in a developer demo.
- Use secure upload validation, malware scanning, file-size limits and signed asset URLs.
- Define consent, copyright, dataset licence and permitted educational use for every case asset.
- Establish a clinical content committee. Every case must have an author, reviewer, approval date, guideline/source references and next review date.
- Version clinical guidance and measurement formulas. If a guideline changes, do not silently rewrite old assessment results.
- Label the platform as an educational simulator, not a clinical diagnostic product. Get regulatory counsel before adding any intended clinical decision-support or patient-care function.
- Provide accessibility support: keyboard navigation, adequate contrast, scalable UI, captions/transcripts, screen-reader labels for non-3D tasks, and alternative interactions where fine motor control is a barrier.

## 14. Performance and compatibility requirements

Set measurable targets and test on real devices, not just a developer workstation:

- Usable on a typical university laptop with integrated graphics for core learning activities.
- Aim for smooth interactive 3D on supported hardware; degrade gracefully on lower-end devices.
- Load the case shell quickly, then stream large assets progressively.
- Avoid blocking the UI during volume decode, mesh load or report generation.
- Use level-of-detail meshes, texture compression, chunked volume loading and caching.
- Preserve session progress across refreshes and recover gracefully from network interruption.
- Provide a low-performance mode that reduces anatomy detail and rendering quality without changing assessment content.
- Browser compatibility must be feature-detected. WebGL2 should be the baseline renderer; WebGPU must not be required for core access.
- Test desktop mouse, touch tablet, phone companion, keyboard and screen sizes.
- Support offline access to selected downloaded course bundles only where licensing and security permit.

## 15. Testing and validation

### 15.1 Software testing

- Unit tests for coordinate transforms, probe movement, measurement geometry, unit conversion, scoring, tolerances and case validation.
- Integration tests for case launch, asset loading, screenshot capture, assessment submission, retry and debrief.
- End-to-end tests for a complete student journey in desktop and tablet layouts.
- Visual regression tests for core UI and reference cases.
- Performance tests for large volumes, concurrent cohorts and slow networks.
- Security tests for access control, asset URLs, upload paths, session tokens and institution separation.

### 15.2 Clinical and educational validation

For each case, at least one subject-matter expert should verify the image, anatomy, acquisition target, measurements, expected finding, answer key and feedback. High-stakes assessment content should receive independent review.

Validate:

- Face/content validity: does the case represent the intended clinical learning objective?
- Acquisition validity: are the acceptable planes and landmarks clinically defensible?
- Measurement validity: do the method, value, units and tolerance match expert practice and the referenced guideline?
- Diagnostic validity: are the expected diagnoses and differentials defensible?
- Educational usability: can students understand the interface and feedback?
- Fairness: do mouse, touch, low-performance and accessibility modes permit equivalent assessment of the intended skill?

Run pilot studies with students and instructors. Compare simulator scoring with expert ratings where appropriate, and revise before using results for formal grades.

## 16. Delivery roadmap

### Phase 0 — Discovery and content governance

Deliverables:
- Stakeholder interviews with students, ultrasound faculty, clinicians and university IT.
- Final course map and priority use cases.
- Data/licensing plan and clinical review workflow.
- UX wireframes and tested case storyboard.
- Technical proof of concept for probe pose, beam plane and one validated ultrasound view.
- Definition of measurable MVP acceptance criteria.

**Do not begin with dozens of incomplete cases. Prove one end-to-end case properly.**

### Phase 1 — Core learning platform

Deliver:
- Authentication, roles, student dashboard and basic course catalogue.
- Course/module/lesson system.
- Healthy anatomy learning module.
- Tutorial for probe and machine controls.
- Case briefing, simulator shell, screenshot, basic measurements and debrief.
- Instructor ability to assign a case and inspect a result.

### Phase 2 — First complete simulator vertical slice

Deliver one complete, clinically reviewed case end to end:
- 3D patient and at least one organ model.
- Probe selection and manipulation.
- Correct beam/plane visualisation.
- One or more reference ultrasound images or a validated pose-responsive representation.
- Machine controls relevant to the case.
- Required measurement tasks and tolerances.
- Diagnosis submission and case-first scoring.
- Skip/reveal target view with penalty.
- Full expert-annotated debrief.

Acceptance requirement: a student can complete the case from history to diagnosis without developer intervention.

### Phase 3 — MVP course and assessment release

Deliver:
- A small but coherent set of cases across healthy anatomy, abdominal, renal/urinary, lung/POCUS and introductory obstetric content.
- Measurement library and quiz engine.
- Student progression and attempt history.
- Instructor assignment, grading and cohort reporting.
- Case-authoring tool for approved educators.
- Responsive browser/PWA support.

### Phase 4 — Advanced simulator

Deliver:
- Cardiology/echocardiography and Doppler.
- Advanced probe types and M-mode.
- More dynamic patient motion.
- Cine loops and report export.
- More specialties and a growing case library.
- Better acquisition assessment and multi-view case grading.

### Phase 5 — Companion and institutional rollout

Deliver:
- Phone-as-probe companion with calibration and QR pairing.
- Android package if needed.
- Windows desktop package if needed.
- SSO/LMS integration, institution analytics, cohort management and offline case bundles.
- Load testing and university pilot rollout.

### Phase 6 — Research-grade fidelity expansion

Deliver only after the core teaching workflow is stable:
- Validated acoustic simulation/precomputed datasets.
- Pressure/deformation and respiratory/cardiac motion models.
- More advanced Doppler haemodynamics.
- Improved modality registration and authoring automation.
- Research and validation programme for fidelity and educational outcomes.

## 17. MVP must-have versus later enhancements

### MVP must-have

- Secure user accounts and student/instructor roles.
- Course catalogue and healthy anatomy course.
- Onboarding tutorial.
- Case-first workflow from patient history through scan, measurement, diagnosis and debrief.
- Browser-based 3D patient and one working probe type per first cases.
- Mouse/touch probe manipulation.
- One clearly labelled image-generation strategy based on approved data.
- Basic B-mode controls with meaningful effects.
- Screenshot and distance/ellipse measurement.
- Target-view reveal/skip with disclosed score deduction.
- Measurement comparison and diagnosis scoring.
- Small expert-reviewed case set.
- Instructor assignment and basic analytics.
- Session persistence, accessibility basics, privacy/security controls and automated tests.

### After MVP

- Full probe library and all Doppler modes.
- Full specialty breadth and hundreds of cases.
- Phone sensor companion and native Android app.
- Windows package.
- Advanced case authoring and 3D segmentation editing.
- Advanced dynamic/acoustic simulation.
- Institution SSO/LMS integration and advanced analytics.
- Multiplayer demonstrations, classroom live mode and collaborative review.
- Adaptive AI tutor and case recommendation, always grounded in reviewed content.

## 18. Definition of done / acceptance checklist

The MVP is not complete just because the landing page and 3D model look attractive. It is complete only when:

- A student can enrol, open a course and complete a tutorial.
- A student can read a case without seeing its hidden answer.
- The student can choose an appropriate probe/preset and manipulate the probe with the supported input method.
- The probe position produces a corresponding beam/plane visualisation and a valid case image representation.
- The student can locate the required view or choose the reveal option and see the disclosed penalty.
- The student can freeze/capture an image and perform the required measurements.
- The system evaluates measurement method, placement, units and numeric tolerance.
- The student can submit findings and a diagnosis.
- The system computes a transparent score by domain, including the correct skip/hint deductions.
- The student receives a useful visual and written debrief comparing their work with the expert reference.
- An instructor can assign the case and review student performance.
- Case content is versioned, attributed, licensed and clinically approved.
- Sessions survive refresh/reconnect and data access respects user/institution permissions.
- Automated tests cover the main learning workflow and scoring logic.
- The simulator runs in supported browsers with a graceful lower-performance mode.

## 19. Product success metrics

Track educational outcomes rather than only registrations and time-on-site:

- Case completion rate and drop-off stage.
- Improvement in measurement accuracy across attempts.
- Improvement in correct-view acquisition across attempts.
- Improvement in diagnosis and finding recognition.
- Hint/reveal rate by case and learner level.
- Time to complete a case, interpreted alongside accuracy.
- Transfer from guided cases to independent/timed cases.
- Student and instructor usability ratings.
- Inter-rater agreement between simulator score and expert assessment for pilot cases.
- Case content coverage, review status and time since last clinical review.

## 20. Instructions to the AI software-development agent

You are building a production-minded educational ultrasound simulator, not a static mock-up. Treat this document as the product requirements source of truth.

### Mandatory engineering behaviour

1. Start by proposing a modular architecture, repository structure, database schema, API contracts and implementation plan. Then implement in small, testable milestones.
2. Build the complete end-to-end student journey before adding many decorative features or a huge placeholder catalogue.
3. Keep the case engine, simulator engine, assessment engine and content model modular and typed.
4. Use original branding, UI, code, wording and assets. Do not copy any commercial product's proprietary content or appearance.
5. Do not fabricate clinical cases, normal ranges, diagnoses, images or measurement answer keys. Use clearly labelled demo data until reviewed source material is supplied.
6. Do not label a simplified image effect as physically realistic ultrasound. Declare the fidelity of every case and visualisation.
7. Do not award clinical correctness from a superficial text match alone. Support reviewed synonyms and structured findings.
8. Make score weights, tolerances, hints and skip penalties configurable and visible to instructors.
9. Write tests for transformations, measurements, units, tolerances, session recovery and scoring before relying on them.
10. Use feature detection and graceful fallback for graphics APIs. Do not require WebGPU for the core experience.
11. Keep secrets out of the repository. Include secure configuration, migrations, structured logs and a documented deployment setup.
12. Provide an accessible responsive interface and test at desktop and tablet sizes.
13. Maintain a `CONTENT_GAPS.md` file listing every placeholder case, missing dataset, unreviewed clinical statement and unsupported simulator feature.
14. Do not claim a case or module is complete until its assets, annotations, answer key and clinical review metadata are complete.
15. At the end of each milestone, report implemented features, tests run, known limitations, data still needed and the next milestone.

### Required initial repository deliverables

- `README.md` with setup and run instructions.
- `ARCHITECTURE.md` with module boundaries and data flow.
- `CONTENT_GAPS.md` with known missing/unreviewed content.
- Database migrations and seed data for demo users/course/case.
- Typed API documentation.
- Automated test suite and CI configuration.
- Docker-based local development setup.
- Example case manifest demonstrating the full case schema.
- One complete demo case using only labelled, licensed or synthetic demo assets.
- A deployment and backup guide.

### Suggested implementation order for the coding agent

1. Define schema, seed case and scoring rules.
2. Build login, roles and student/course navigation.
3. Build the case briefing and case runtime state machine.
4. Build the 3D patient, camera and probe manipulation.
5. Build beam plane and image viewport using the chosen, explicitly labelled data strategy.
6. Build measurements and case-specific reference/tolerance evaluation.
7. Build findings/diagnosis submission and score calculation.
8. Build visual debrief and comparison overlays.
9. Build instructor assignment and results view.
10. Add tutorials, quizzes, more cases and platform packaging incrementally.

**First milestone demonstration:** A student opens one reviewed demo case, reads its history, manipulates a probe to find the required view, measures a target structure, submits a finding and diagnosis, and receives a side-by-side, criterion-based debrief. The same case must also be completable by revealing the target view with a disclosed acquisition-score deduction.

---

## 21. Reference links and implementation notes

These sources establish the publicly described feature baseline and inform technical choices. They are references, not permission to copy proprietary material.

1. InSimo, *diSplay U/S features*: https://www.insimo.com/display-us-features/
2. InSimo, *diSplay U/S product and course overview*: https://www.insimo.com/display-ultrasound/
3. k-Wave, *Diagnostic Ultrasound Simulation* and toolbox documentation: https://www.k-wave.org/documentation/k-wave_ultrasound_simulation.php and https://www.k-wave.org/documentation.php
4. MDN, *WebGPU API* (compatibility note): https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API
5. DICOM Standard, DICOMweb service documentation and supplements: https://www.dicomstandard.org/
6. Regulation (EU) 2016/679 (GDPR), including Article 9 on special categories of personal data: https://eur-lex.europa.eu/eli/reg/2016/679/oj/

**Technical note:** k-Wave is an acoustic wave simulation toolbox and can support an offline research/simulation pipeline; it is not a ready-made browser ultrasound simulator. Its use would require engineering, validation, compute planning and licence review.

**Final product principle:** Build a clinically reviewed case-learning system with a credible simulator—not merely a visually impressive 3D body. The case workflow, measurement quality, diagnostic feedback and educational validation are the product's most important differentiators.
