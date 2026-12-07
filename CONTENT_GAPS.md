# Content gaps, limits and open questions (update at every milestone; last 7 Dec 2026)

## Placeholder content
- `demo-case-001` (v6): a **synthetic phantom**. Its diagnosis, findings, hints and the 100 mm "reference length" come from how the phantom was built, not from clinical evidence. Status: draft, no reviewer. Arabic written by the software team. Hidden from release builds unless `VITE_ALLOW_DEMO_CONTENT=true`. It gives the "reasoning" score domain no weight.

## Missing content
- No clinically reviewed case and **no clinical reviewer**. How to get content: `docs/CONTENT_SOURCING_GUIDE.md`.
- No licensed 3D anatomy meshes (placeholder shapes) and no licensed ultrasound images. **Candidates found 6 Dec** (`docs/SOURCE_REGISTER.md`): TotalSegmentator CT with organ labels (**CC BY 4.0, confirmed 7 Dec on the Zenodo record 10047292**) for CT-derived 3D body and images; TRUSTED for real kidney ultrasound (**licence unverified**). **No redistributable real-clip library was found.**
- Credits: the in-app **Credits and licences** screen exists (7 Dec). The build stops on a disallowed software licence or on any uncredited image/model/data file in `content/`. No third-party asset ships yet; its Arabic wording will need review when one is added.
- No guideline or reference-range sources cited.
- Scoring defaults are engineering choices awaiting educator review (domain weights, hint/reveal penalties, probe/preset 10% each, half credit for a mirrored image, the split inside one measurement, the acquisition fade).
- Teaching notes, presets, probe geometries, image physics and hint wording are written by the software team and not reviewed by a sonographer or educator.

## Language and right-to-left
- English main, Arabic second. The Arabic was written by the software team. The Arabic reviewer (native speaker, medical doctor) approved the notice/Privacy/History list on 2026-12-05 **with two wording changes** (no "profile" or "account"; "saved images"). **Four strings were re-worded to apply them; Arabic reviewer A approved them on 6 Dec ("OK"), recorded in `ARABIC_STRINGS_FOR_REVIEW.md`.** Older Arabic (catalogue, workspace, scoring feedback, debrief) is still unreviewed. A second native speaker should co-review high-stakes content. Western digits are used in both languages (to confirm with users).
- RTL layout is tested for direction, translation and numbers, but **no person has looked at it** on a real screen, and the 3D view in RTL is unchecked.

## Not built yet
Versioned scorers, resume of an unfinished attempt, progress export/import, accessibility audit, reasoning rubric, support-contact text pointing to the Issues page, CT-derived image source, Doppler, M-mode, more probes, Android motion-sensor probe, case-builder command and authoring tool, more languages.

## Verification gaps (honest list)
- **Two blank-screen bugs (Android 3D scene, Windows shell) were found on 7 Dec** by running the real app in Chromium and Electron; both are fixed, covered by new tests, and the owner reports (CI all green) that the Windows installer and the Android APK then ran, showed the 3D model and ran the simulator on a real Android phone and a real older Windows PC (`docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`). The assistant has not seen CI logs or artifacts.
- **Still not confirmed on a device:** use with networking switched off; whether the installed APK holds the INTERNET permission (our manifest declares none; the merged manifest was not inspected); Windows uninstall deleting the data; frame rate and size budgets; Arabic right-to-left layout by a person. **The full device test waits until after the last milestone (owner's decision, 6 Dec).**
- Screenshots the assistant has seen were rendered by software in a virtual display, not by a real GPU.
- The CI run on branch `archive/registration-service` fails one old registration test. The branch is a frozen history snapshot and nothing may be deployed from it; the failure is not being fixed.
- **Windows uninstall:** the installer config now has `deleteAppDataOnUninstall: true` (done, with a test), matching the notice ("Uninstalling removes all data"). From the installer template, a normal uninstall removes `%APPDATA%\EchoVerse` and `%APPDATA%\usim-desktop`, and an upgrade install keeps the data. **Not yet confirmed on a real PC** (delayed device test; `docs/BUILD_AND_RELEASE.md` section 5, step 9). On Android, uninstalling removes app data by the operating system's own rules (also unconfirmed on a device).
- No performance measurement on low-end devices; no install-size budget.
- No legal review of "educational simulator, not a medical device" or the Privacy screen.
- `npm audit`: 0 high or critical findings in all three places after the 6 Dec upgrade (gate G10 passes; `NPM_AUDIT_TRIAGE.md`). **The `tar` overrides and Electron 45 build in CI, but the installer has not been run by a person.**

## Limits of the design (by decision, ADR 0001)
- Scores can be altered by a determined user; the answer key ships in the app. Never present scores as official.
- No registration means no usage statistics and no way to contact users; the support contact is the repository Issues page (text only) once the screen is updated.
- Local data is unencrypted; Android may clear WebView storage in extreme cases (ADR 0005).
- Replay and debrief are only meaningful on the versions recorded with each attempt; only one scorer version exists.
- Pose events are sampled about once per second.
- CT-derived images, when added, are approximations and must say so.

## Decisions still needed from the operator
1. ~~Record the Arabic approval~~ (done 6 Dec).
2. Windows uninstall: implemented; confirm on a PC in the delayed device test (no action now).
3. SignPath: terms read on 6 Dec (summary in `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`); the owner agreed on 7 Dec to stay unsigned + published checksums until the project is released and established. What the application form asks for is still unknown.
4. Create and back up (3-2-1, outside the repository) the Android signing key at the release-candidate milestone.
5. Name a clinical reviewer per specialty before any case ships.
6. Full real-device tests with networking off, including Android without INTERNET: delayed to after the last milestone by his decision. The quick open-and-see-the-3D-scene check was done on 7 Dec (it found and fixed two blank-screen bugs).
7. CT-derived spike: approved by the owner (7 Dec) and the TotalSegmentator licence is now confirmed. Not started. The assistant's sandbox cannot reach zenodo.org (not on its allowed-domain list), and the dataset is 23.6 GB, so the owner must enable that domain or provide a small subset.
8. Release workflow (`release.yml`) and the CI smoke job (`ci.yml`) are written and linted but could not be pushed by the connector; the owner must add them through GitHub's web page (see `docs/BUILD_AND_RELEASE.md` section 7).
9. Upgrade Capacitor 7 to 8 (v7 extended support ended 8 Dec 2026); agreed in principle, not scheduled.
