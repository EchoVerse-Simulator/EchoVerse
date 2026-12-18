# CT spike results (step E, part 1: the data pipeline), 13 December 2026

What the first real run showed. Method and limits of the tool: `tools/ct-spike/README.md`. Decision record: ADR 0009.

## The run
- GitHub Actions workflow `ct-spike` (manual), run 1. Output on the throw-away branch `spike/ct-output` (commit `5bc1e88`, small files only; the branch is not part of `main`).
- Data: TotalSegmentator small subset, version 2.0.1, DOI 10.5281/zenodo.10047263, **CC BY 4.0**; the downloaded zip (3,244,617,817 bytes) passed its md5 check (`6b5524af4b15e6ba06ef2d700c0c73e0`). 102 subjects were found, so the layout `sNNNN/ct.nii.gz` plus `sNNNN/segmentations/<name>.nii.gz` is confirmed.
- The first subject examined, **s0011**, passed the software filter (right kidney 156 mL, left 155 mL; a size filter only, nothing is claimed about normality). Box 160 x 160 x 200 mm around the right kidney, fully inside the scan. The whole job took **16 seconds**.
- Output size of the class volume (one byte per voxel, gzip): 1.0 mm 253 KB; 1.5 mm 104 KB; **2.0 mm 55 KB** (80 x 80 x 100); 3.0 mm 21 KB. Insonate reports roughly 3.8 to 6.4 MB per patient, so this is far smaller; the size budget is not the problem.
- Landmarks measured on the segmentation of this subject's right kidney: long axis 111 mm, tilted (unit vector -0.14, -0.52, 0.84 in x right, y anterior, z superior). These are properties of this model, not reference values.

## What the picture showed (preview of three planes)
Bean-shaped kidney, liver, lung, vessels, spine and muscle in plausible places. **One defect was found:** only 1 voxel was classified as renal sinus. In TotalSegmentator the kidney mask excludes the sinus, so the hilum showed as ordinary fat. The synthetic test missed it because the fake kidney had its sinus inside the mask. **Fix:** the sinus is now the low-density voxels inside the convex outline of the kidney but outside its mask (plus the old rule for datasets whose mask contains the sinus); the fake kidney is now a bean with a carved hilum and a test fails if the rule is removed. Applied offline to the real class volume the new rule marks 36 mL, 18 percent of the kidney outline. The corrected pipeline has **not** been re-run through the workflow yet.

## Part 2: a B-mode-like renderer on this volume (13 Dec 2026)
`tools/ct-spike/render_prototype.mjs` (pure JavaScript, no dependency) ray-marches the class volume: per class it uses an acoustic impedance and attenuation (`acoustic_params.json`, each value with the open sources it was read from and the range they give), reflection at class interfaces, loss by attenuation on the way in and out, a speckle texture fixed to the tissue, and a simple log display with depth compensation. 12 tests on synthetic volumes check attenuation slope, interface reflection (and none without an impedance step), bone shadow, a fluid-filled sphere being echo-free, position and left-right orientation of a small reflector, determinism, planning of the probe pose (perpendicular to the kidney's long axis, from the skin side, around a rib), PNG output, and that the constants table lists exactly the pipeline's classes in the same order. Six deliberate breakages were caught.

**Timing, same one-CPU sandbox, pure JavaScript, median of 40 frames:** CT-derived renderer 13 ms at 429 x 292 pixels (128 scanlines, 0.4 mm steps) and 4.5 ms at 286 x 195 (64 scanlines, 0.8 mm); the app's existing synthetic-phantom renderer 7.6 ms at 330 x 192 and 29 ms at 661 x 384. So the CT-derived image is in the same range or cheaper than what the app already draws. **This is not a phone measurement.**

**What the pictures show:** long-axis and short-axis views planned from the kidney's measured axis show a darker oval ring with a brighter central echo complex, layered bright lines at the body wall, and dark vertical bands behind ribs. Rocked views lose the kidney, as expected. Visible faults: staircase edges from 2 mm voxels, and ragged edges where the crop box ends. The renderer was run on the real class volume after applying the corrected sinus rule offline (the corrected pipeline has not been re-run through the workflow).

**What is not established:** whether a doctor finds the pictures plausible (the owner was asked to judge); the brightness of each tissue (`scatter`) has **no source** and is a visual setting; the impedance and attenuation values come from secondary tables (Duck and Szabo through open articles and course notes) and were not checked against the primary references or the IT'IS database; no phone has run it; nothing here is clinical.

## Part 3: renderer fixes, a second region, and a look at a real ultrasound dataset (14 Dec 2026)
- **Renderer:** finer anisotropic speckle with the right statistics, smoothed interface normals, rays stop at the edge of the stored box (the white ragged wedge is gone), 55 degree sector. Side by side with the owner's real picture the texture is closer; the kidney is still deep (this subject, a 160 mm crop) and still has no pyramids, capsule or calyx detail, which the CT labels cannot give.
- **Pipeline:** now generalised to regions (`kidney_right`, `liver_gallbladder`), each with its own centre, selection filter, landmarks and approach side; the default crop is 240 x 240 x 200 mm at 1.5 mm so the skin is inside the box. Tested on synthetic CT only; **not yet run on the real data** (needs the `data-spikes.yml` workflow).
- **Dataset check:** `tools/dataset-check` looks inside the Dhaka abdominal ultrasound set (CC BY 4.0, read on its own page: 5,468 images from 563 patients, ten organ categories, radiologist-labelled normal and abnormal folders, patient-level diagnoses, and JSON files that locate burned-in text) and makes thumbnails at most 128 px high; not yet run on the real data.

## Not done, not known
- A table pad lying against the back is not removed (see the tool's limits); the spleen is outside the box.
- A named clinical reviewer would be needed before this is presented as anything but an educational approximation.

## Next
Owner's plausibility judgement of the pictures; decide whether CT-derived images become a case type (a clinical reviewer would then be needed before anything is presented as clinical); if yes, re-run the corrected pipeline, replace the secondary constants by values read from the primary source or the IT'IS database, crop the posterior surface, and test on the real phone and PC.
