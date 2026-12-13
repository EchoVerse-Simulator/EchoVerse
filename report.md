# CT spike report

Run (UTC): 2026-12-13T02:59:48Z · tool 0.1.0 · Python 3.12.16 · numpy 2.5.4 · scipy 1.18.1 · nibabel 5.5.0

Subject chosen: **s0011** (1 examined). Kidney right 156 mL, left 155 mL (software filter, not a clinical range).
Box [160.0, 160.0, 200.0] mm around the right kidney; coverage of the box by the scan: 1.00.

## Rejected before it


## Size of the class volume (gzip level 9; raw = voxel count in bytes)

| voxel (mm) | shape x,y,z | raw bytes | gzip bytes |
|---|---|---|---|
| 1.0 | (160, 160, 200) | 5120000 | 253272 |
| 1.5 | (107, 107, 133) | 1522717 | 103884 |
| 2.0 | (80, 80, 100) | 640000 | 55527 |
| 3.0 | (53, 53, 67) | 188203 | 21421 |

## Class voxel counts at the saved resolution

outside_body 7002, lung 12116, fat 188535, soft_tissue 125414, muscle 58103, liver 127222, spleen 0, kidney 19651, renal_sinus 1, vessel 17210, bowel 35717, gas 580, bone 40027, other_organ 7230, fluid 1192

## Time (seconds since start, cumulative)

index_zip_s 0.1, select_s 0.4, load_ct_s 0.7, load_labels_s 5.7, build_s 6.4, sizes_s 16.0

Total 16.0 s.

## Notes

Subjects found in the zip: 102
note: spleen is not inside the box

## Known limits (read before judging the picture)

- Classes come from the dataset organ labels plus simple CT-value rules (fat, gas, bone, renal sinus). They are an approximation, not a tissue model with measured acoustic properties.
- A scanner-table pad lying flat against the back is NOT removed (an opening only cuts thin bridges); it appears as soft tissue behind the body. A real build must crop or treat the posterior surface.
- The subject is chosen by a software filter (both kidneys complete, plausible size). Nothing is claimed about normality; the dataset contains pathologies and no clinician has looked at this subject.
- Resampling to coarse voxels (nearest neighbour for labels) smooths thin structures such as vessel walls.
- No ultrasound physics is applied here; this step only prepares the volume. Frame time and plausibility of rendered images are measured in the next step.

