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
- English is the main language, Arabic the second. **The Arabic text was written by the software team and must be reviewed by a native speaker** (privacy notice, scoring feedback and the clinical terms especially). Case content has Arabic only for the demo. Western digits (0–9) are used in both languages (a choice to confirm with Arabic-speaking users).
- The right-to-left layout is tested for direction, translation and number handling, but **no person has looked at it** on a real screen, and the 3D view in RTL is unchecked.

## Not built yet
Attempt history screen and resuming an unfinished attempt, progress export/import, "delete everything including my registration", a credits screen, an accessibility audit, a reasoning rubric, Doppler, M-mode, more probes, Android motion-sensor probe, phone-as-controller, the case-builder command and the offline authoring tool, instructor features (removed from scope), more languages.

## Verification gaps (honest list)
- **The 3D scene has never been opened in a real browser or on a device.** Verified instead: typecheck, production build, and tests proving the fan drawn in 3D lands on the simulated image plane.
- **The Windows installer and the Android APK have never been built or run.** The shells' security logic and the Android manifest are tested; the CI `windows-installer` and `android-apk` jobs have never executed.
- **The registration Worker has never been deployed.** Its code is tested against a real SQLite engine; Cloudflare-specific behaviour (D1 limits, cron, `wrangler` commands, the exact free-plan terms today) is unverified. No load test, no penetration test.
- No performance measurement on low-end laptops or phones; no install-size budget set (the web bundle is about 300 kB + a ~500 kB 3D chunk, before the Electron/WebView runtime).
- No privacy or legal review has been done (`docs/OPERATOR_GUIDE.md`, `docs/PRIVACY_NOTICE_TEMPLATE.md`).

## Limits of the design (by decision, see docs/adr/0001-offline-first.md)
- Scores can be altered by a determined user; the answer key ships inside the app. Never present scores as official.
- The registration gate can be bypassed by a determined technical user; a reinstall creates a second record (de-duplicate by university number); if the registration service is down, new users cannot start.
- Local data is not encrypted by the app, and Android may clear WebView storage in extreme cases (exit plan in ADR 0005).
- Replay and debrief are only meaningful on the simulator and scoring versions recorded with each attempt; versioned scorers do not exist yet (only one version so far).
- Pose events are sampled about once per second.

## Decisions still needed from the operator
1. Deploy the registration Worker (`docs/registration-worker.md`) and put its address in `apps/app/.env.production.local`.
2. Decide whether to keep your personal email as the public privacy contact or switch to a project-only mailbox (`docs/OPERATOR_GUIDE.md`).
3. Confirm the application id `io.github.echoverse_project.ultrasound` (needs a GitHub account/organisation named `echoverse`, or choose another with `npm run set-app-id`).
4. Create the Android signing key; choose the Windows route (unsigned, Microsoft Store, SignPath): `docs/SIGNING_AND_DISTRIBUTION.md`.
5. Find a clinical reviewer and choose first content sources: `docs/CONTENT_SOURCING_GUIDE.md`.
6. Have the Arabic reviewed by a native speaker.
