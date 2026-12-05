# ADR 0009: CT-derived images behind the ImageSource seam

Status: accepted as a direction (6 Dec 2026); to be proven by a one-organ spike before any wider work.

## Context
The owner needs a real 3D body and images that respond to the probe. No redistributable library of real ultrasound clips was found (`docs/SOURCE_REGISTER.md`). Open CT with organ labels exists (TotalSegmentator, CC BY 4.0, to be confirmed on the record). The blueprint's Stage B and Stage C describe this route (section 11.4 of v2.2, amended by v2.3).

## Decision
1. Add a new fidelity label, **"derived from CT (educational approximation)"**, shown wherever such an image appears, in English and Arabic (Arabic goes to `ARABIC_STRINGS_FOR_REVIEW.md` when written).
2. Implement it as a new implementation of the existing `ImageSource` interface in `sim-core`. One pose still drives both the 3D view and the image. The synthetic phantom stays as the default and as the test fixture.
3. Ship a **compact tissue-class volume plus meshes** produced by an offline build step (developer machine), not raw CT and not the full dataset. The build step records source ids, checksums, licence and the date.
4. **Scoring regions and landmarks are computed from the segmentation labels** of the same model, never from the rendered picture.
5. CT-derived images must not be described as real ultrasound, and no diagnosis or pathology is invented. Findings and normal ranges need a named clinical reviewer.
6. First proof: **one organ, one view** (normal kidney, long axis). Budget to confirm in the spike: frame time on a low-end phone, install size per case, and that a person judges the image plausible.

## Consequences
Fills the 3D-body gap and gives pose-responsive images without licensing clinical clips. Does not fill the need for real ultrasound. Adds an offline data pipeline to maintain and a performance budget to hold.
