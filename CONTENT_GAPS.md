# Content gaps, limits and open questions (update at every milestone)

## Placeholder content
- `demo-case-001` (v6): a **synthetic phantom**. Its diagnosis, findings, hints and the 100 mm "reference length" come from how the phantom was built, not from clinical evidence. The explanation text says so. Status: draft, no reviewer. It has an Arabic translation written by the software team. Hidden from release builds unless `VITE_ALLOW_DEMO_CONTENT=true`. The demo gives the "reasoning" score domain no weight (no rubric engine exists).

## Missing content
- No clinically reviewed case and no clinical reviewer. **How to get content: `docs/CONTENT_SOURCING_GUIDE.md`.**
- No licensed 3D anatomy meshes (placeholder shapes) and no licensed ultrasound images. Every asset needs a licence that allows redistribution inside a free app; credits must be shown in the app (a credits screen is not built).
- No guideline or reference-range sources cited.
- Scoring defaults are engineering choices awaiting educator review: domain weights, hint/reveal penalties (5% / 10% / 15% per landmark / 100% for the target view), 10% each for probe and preset, half credit when the image is mirrored, the split inside one measurement (method 20 / unit 10 / placement 30 / number 40), and the acquisition fade (full inside the tolerance, zero at twice it).
- Teaching notes (focus, TGC, harmonics), presets, probe geometries, image physics and hint wording are written by the software team and are not reviewed by a sonographer or educator.

## Language and right-to-left
- English is the main language, Arabic the second. **The Arabic text was written by the software team and must be reviewed by a native speaker** (the first-launch notice, the Privacy screen, the History screen, scoring feedback and the clinical terms especially; the full list is in `ARABIC_STRINGS_FOR_REVIEW.md`; the Arabic reviewer is "Arabic reviewer A" (native speaker, medical doctor; his name is deliberately not recorded in this repository); the role and date go in each case's metadata; a second native speaker co-reviews high-stakes content). Case content has Arabic only for the demo. Western digits (0–9) are used in both languages (a choice to confirm with Arabic-speaking users).
- The right-to-left layout is tested for direction, translation and number handling, but **no person has looked at it** on a real screen, and the 3D view in RTL is unchecked.

## Not built yet
Resuming an unfinished attempt, versioned scorers (only one version exists), progress export/import, a credits screen, an accessibility audit, a reasoning rubric, Doppler, M-mode, more probes, Android motion-sensor probe, phone-as-controller, the case-builder command and the offline authoring tool, instructor features (removed from scope), more languages.

## Verification gaps (honest list)
- **The 3D scene has never been opened in a real browser or on a device.** Verified instead: typecheck, production build, and tests proving the fan drawn in 3D lands on the simulated image plane.
- **The Windows installer and the Android APK have never been built or run.** The shells' security logic and the Android manifest are tested; the CI `windows-installer` and `android-apk` jobs have never executed.
- **The offline conversion has never been checked on a real device.** Tests prove the policy, the scans and the notice, but nobody has confirmed that the Windows and Android builds open directly with networking disabled, and **the Android app has never been run without the INTERNET permission** (removed on 5 Dec 2026).
- No performance measurement on low-end laptops or phones; no install-size budget set (the web bundle is about 300 kB + a ~500 kB 3D chunk, before the Electron/WebView runtime).
- No legal review has been done of the wording "educational simulator, not a medical device" or of the Privacy screen. There is no registration data, so no data-protection operation exists.
- `npm audit` reported 7 vulnerabilities (2 critical); triage is in `NPM_AUDIT_TRIAGE.md`.

## Limits of the design (by decision, see docs/adr/0001-offline-first.md)
- Scores can be altered by a determined user; the answer key ships inside the app. Never present scores as official.
- There is no registration, so there are no usage statistics and no way to contact users; the support contact is TBD.
- Local data is not encrypted by the app, and Android may clear WebView storage in extreme cases (exit plan in ADR 0005).
- Replay and debrief are only meaningful on the simulator and scoring versions recorded with each attempt; versioned scorers do not exist yet (only one version so far).
- Pose events are sampled about once per second.

## Decisions still needed from the operator
1. Support contact: the project's GitHub Issues page, once the public repository exists (the Privacy screen says "to be announced" until then; no personal mailbox).
2. Arabic strings: reviewer A approved the 45 new and changed strings on 2026-12-05 with two wording changes (applied). The 4 strings re-worded because of those changes still need a final read-through (marked in `ARABIC_STRINGS_FOR_REVIEW.md`).
3. Open source: decided (public at release, code under Apache-2.0, own content under CC BY 4.0). Windows builds stay unsigned with published checksums until the repository is public and SignPath Foundation accepts it (check its terms first; the signing policy page names maintainer roles).
4. Create and back up (3-2-1, outside the repository) the Android signing key at the release-candidate milestone.
5. Name a clinical reviewer per specialty before any case ships (until then only labelled demo content): `docs/CONTENT_SOURCING_GUIDE.md`.
6. Test on real devices with networking off, including Android without the INTERNET permission.
7. Review the staged file list and `.gitignore`, then approve the first push to `echoverse-project/echoverse`.
