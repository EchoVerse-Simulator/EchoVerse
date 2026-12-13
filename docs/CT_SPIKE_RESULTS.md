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

## Not done, not known
- No ultrasound physics yet: no image has been rendered from this volume, so **frame time on a low-end phone and whether a person finds the image plausible are still unmeasured**.
- A table pad lying against the back is not removed (see the tool's limits); the spleen is outside the box.
- Acoustic constants (impedance, attenuation, scattering per class) must be taken from a cited open source and read there; none is chosen yet.
- A named clinical reviewer would be needed before this is presented as anything but an educational approximation.

## Next
Render B-mode-like images from the class volume (educational approximation, labelled as such), time the renderer in headless Chromium relative to the existing synthetic phantom, and show the owner the images for a plausibility judgement.
