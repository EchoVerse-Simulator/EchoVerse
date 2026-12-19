# CT spike report (kidney_right)

Run (UTC): 2026-12-19T10:13:04Z · tool 0.1.0 · Python 3.12.16 · numpy 2.5.4 · scipy 1.18.1 · nibabel 5.5.0

Subject chosen: **s0011** (1 examined). Required structures: kidney_right 156 mL, kidney_left 155 mL (software filter, not a clinical range).
Box [240.0, 240.0, 200.0] mm around kidney_right (approach: posterior); coverage of the box by the scan: 1.00.

## Rejected before it


## Size of the class volume (gzip level 9; raw = voxel count in bytes)

| voxel (mm) | shape x,y,z | raw bytes | gzip bytes |
|---|---|---|---|
| 1.0 | (240, 240, 200) | 11520000 | 606791 |
| 1.5 | (160, 160, 133) | 3404800 | 234224 |
| 2.0 | (120, 120, 100) | 1440000 | 111025 |
| 3.0 | (80, 80, 67) | 428800 | 43693 |

## Class voxel counts at the saved resolution

outside_body 670905, lung 33585, fat 993632, soft_tissue 468799, muscle 273189, liver 383993, spleen 716, kidney 54504, renal_sinus 9288, vessel 43749, bowel 293474, gas 20938, bone 123531, other_organ 26591, fluid 7906

## Time (seconds since start, cumulative)

index_zip_s 0.1, select_s 0.6, load_ct_s 1.1, load_labels_s 7.5, build_s 18.3, sizes_s 67.1

Total 67.1 s.

## Notes

Subjects found in the zip: 102

## Known limits (read before judging the picture)

- Classes come from the dataset organ labels plus simple CT-value rules (fat, gas, bone, renal sinus = low-density voxels inside the kidney outline). They are an approximation, not a tissue model with measured acoustic properties.
- A scanner-table pad lying flat against the back is NOT removed (an opening only cuts thin bridges); it appears as soft tissue behind the body. A real build must crop or treat the posterior surface.
- The subject is chosen by a software filter (both kidneys complete, plausible size). Nothing is claimed about normality; the dataset contains pathologies and no clinician has looked at this subject.
- Resampling to coarse voxels (nearest neighbour for labels) smooths thin structures such as vessel walls.
- No ultrasound physics is applied here; this step only prepares the volume. Frame time and plausibility of rendered images are measured in the next step.

