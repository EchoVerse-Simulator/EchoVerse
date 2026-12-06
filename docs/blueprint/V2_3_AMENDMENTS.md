# Blueprint v2.3 amendments (6 December 2026)

Read with `ultrasound_simulator_project_blueprint_v2.2_offline.md`. Where this file and v2.2 disagree, **this file wins**. v2.2 is not rewritten here (it is 76 kB); the next full consolidation will merge these changes into a v2.3 document.

## What changed since v2.2
1. **Repository.** Public repository `EchoVerse-Simulator/EchoVerse` on GitHub (branches `main`, and `archive/registration-service` kept for history only; nothing may ever be deployed from it). The owner stays anonymous: no personal name or contact detail may appear in the repository, its history, commits or release notes.
2. **Application id** is `io.github.echoverse_simulator.ultrasound` (was `...echoverse_project...`). Locked at the release candidate.
3. **Licences (replaces open items in section 13 and 21).** Code: Apache-2.0 (`LICENSE`, `NOTICE`). Content authored by the project: CC BY 4.0 (`content/LICENSE`), the demo case stays as its own `LICENSES.md` says. Copyright holder: "EchoVerse contributors". Third-party assets keep their licence and are credited.
4. **Distribution (section 16, Phase 5).** Public repo makes Windows signing through SignPath Foundation possible. SignPath's requirements for maintainer identity have **not** been confirmed from their own terms; until confirmed, the plan is unsigned builds with published SHA-256 checksums. Builds come from GitHub Actions: the owner reports every job green on commit `7426d32` (unsigned Windows installer with Electron 45, debug APK); the assistant has not seen the logs or artifacts.
5. **Arabic review.** Recorded as "Arabic reviewer A: native speaker, medical doctor (MBBCh), 2026-12-05, approved with two wording changes" (no "profile", no "account"; "saved images" instead of "captured images"). The four re-worded strings were approved by Arabic reviewer A on 6 Dec ("OK"); recorded in `ARABIC_STRINGS_FOR_REVIEW.md`.
6. **Support contact (section 10.2).** Plan: the repository's Issues page, shown as text only (no link, no network). The Privacy string stays "to be announced" until the screen is changed and the Arabic is reviewed.

## Section 11.4 (fidelity): amended
Stage A is unchanged but **not currently feasible at scale**: no redistributable real-clip library was found. A new tier is inserted between Stage A and Stage B:

- **Stage B0 — derived from CT (educational approximation).** A live tissue-class ray-traced B-mode image computed on the device from a compact, offline-built volume made from labelled CT (candidate source: TotalSegmentator, CC BY 4.0, to be confirmed). One pose drives both the 3D view and the image. Always labelled; scoring regions come from the segmentation labels, never from the picture. Decision record: ADR 0009.

Stage C (offline acoustic simulation) stays a developer-machine activity; only generated frames ship. The prohibition on "random speckle over a CT slice described as realistic" stays: B0 must be a physical tissue model and labelled as an approximation.

## Section 11.5 (data pipeline): amended
Add a CT-to-tissue-class step (crop, smooth organ masks, classify voxels, mesh) that records dataset id, case id, checksums, licence and date in the case bundle. Raw CT is not shipped.

## Section 2 and 21 (references and originality boundary): amended
Open-source projects examined are listed with verified licences in `docs/SOURCE_REGISTER.md`. Reuse follows ADR 0008: permissive code may be adapted with notices; GPL, unlicensed, non-commercial/no-derivatives material is never used; network/camera/pairing code is never taken. Clinical content is never adopted from a repository.

## Section 18.1 (release gate): add G10
**G10 — dependency security:** `npm audit --audit-level=high` reports 0 high and 0 critical findings. **Passes since the 6 Dec upgrade** (root 0, Android 0, desktop 0 high/critical; see `NPM_AUDIT_TRIAGE.md`) and is enforced in CI. The audit covers the root workspaces **and** both shells (the desktop shell had never been audited before).

## Section 22 (build status): replaced
See `HANDOFF_REPORT.md` v3 sections 4, 8 and 11.

## Decisions of 6 Dec (owner)
- Windows uninstall deletes app data (`deleteAppDataOnUninstall: true`): **implemented** (a test keeps it true); confirmation on a real PC waits for the device test.
- Real-device tests with networking off are delayed until after the last milestone, to be done together.
- The four re-worded Arabic strings are approved (recorded).

## Windows uninstall (inconsistency found 6 Dec; fixed)
The notice and Privacy screen say "Uninstalling removes all data". The Windows installer configuration used to set `deleteAppDataOnUninstall: false`; it now sets `true`. Reading the electron-builder 26 installer template: a normal uninstall removes `%APPDATA%\EchoVerse` and `%APPDATA%\usim-desktop`; installing a newer version over an older one keeps the data. The claim is **unverified until the installer is run on a real PC** (delayed device test).
