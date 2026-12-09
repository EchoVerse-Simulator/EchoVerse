# Blueprint v2.3 amendments (6 December 2026; extended 7 and 9 December 2026)

Read with `ultrasound_simulator_project_blueprint_v2.2_offline.md`. Where this file and v2.2 disagree, **this file wins**. v2.2 is not rewritten here (it is 76 kB); the next full consolidation will merge these changes into a v2.3 document.

## What changed since v2.2
1. **Repository.** Public repository `EchoVerse-Simulator/EchoVerse` on GitHub (branches `main`, and `archive/registration-service` kept for history only; nothing may ever be deployed from it). The owner stays anonymous: no personal name or contact detail may appear in the repository, its history, commits or release notes.
2. **Application id** is `io.github.echoverse_simulator.ultrasound` (was `...echoverse_project...`). Locked at the release candidate.
3. **Licences (replaces open items in section 13 and 21).** Code: Apache-2.0 (`LICENSE`, `NOTICE`). Content authored by the project: CC BY 4.0 (`content/LICENSE`), the demo case stays as its own `LICENSES.md` says. Copyright holder: "EchoVerse contributors". Third-party assets keep their licence and are credited.
4. **Distribution (section 16, Phase 5).** Public repo makes Windows signing through SignPath Foundation possible. SignPath's terms were read on 6 Dec (no identity-document requirement on the terms page; the application form could not be read); the owner agreed on 7 Dec to stay unsigned with published SHA-256 checksums until the project is released and established. Builds come from GitHub Actions: the owner reports every job green (unsigned Windows installer with Electron 45, debug APK); the assistant has not seen the logs or artifacts.
5. **Arabic review.** Recorded as "Arabic reviewer A: native speaker, medical doctor (MBBCh), 2026-12-05, approved with two wording changes" (no "profile", no "account"; "saved images" instead of "captured images"). The four re-worded strings were approved by Arabic reviewer A on 6 Dec ("OK"); recorded in `ARABIC_STRINGS_FOR_REVIEW.md`.
6. **Support contact (section 10.2).** Plan: the repository's Issues page, shown as text only (no link, no network). The Privacy string stays "to be announced" until the screen is changed and the Arabic is reviewed.

## Section 11.4 (fidelity): amended
Stage A is unchanged but **not currently feasible at scale**: no redistributable real-clip library was found. A new tier is inserted between Stage A and Stage B:

- **Stage B0 — derived from CT (educational approximation).** A live tissue-class ray-traced B-mode image computed on the device from a compact, offline-built volume made from labelled CT (source: TotalSegmentator, CC BY 4.0, confirmed on its Zenodo record on 7 Dec). One pose drives both the 3D view and the image. Always labelled; scoring regions come from the segmentation labels, never from the picture. Decision record: ADR 0009.

Stage C (offline acoustic simulation) stays a developer-machine activity; only generated frames ship. The prohibition on "random speckle over a CT slice described as realistic" stays: B0 must be a physical tissue model and labelled as an approximation.

## Section 11.5 (data pipeline): amended
Add a CT-to-tissue-class step (crop, smooth organ masks, classify voxels, mesh) that records dataset id, case id, checksums, licence and date in the case bundle. Raw CT is not shipped.

## Section 2 and 21 (references and originality boundary): amended
Open-source projects examined are listed with verified licences in `docs/SOURCE_REGISTER.md`. Reuse follows ADR 0008: permissive code may be adapted with notices; GPL, unlicensed, non-commercial/no-derivatives material is never used; network/camera/pairing code is never taken. Clinical content is never adopted from a repository.

## Section 18.1 (release gate): add G10
**G10 — dependency security:** `npm audit --audit-level=high` reports 0 high and 0 critical findings. **Passes since the 6 Dec upgrade** (root 0, Android 0, desktop 0 high/critical; see `NPM_AUDIT_TRIAGE.md`) and is enforced in CI. The audit covers the root workspaces **and** both shells (the desktop shell had never been audited before).

## Section 22 (build status): replaced
See `HANDOFF_REPORT.md` v5 sections 4, 8 and 11.

## Decisions of 6 Dec (owner)
- Windows uninstall deletes app data (`deleteAppDataOnUninstall: true`): **implemented** (a test keeps it true); confirmation on a real PC waits for the device test.
- Real-device tests with networking off are delayed until after the last milestone, to be done together.
- The four re-worded Arabic strings are approved (recorded).

## Windows uninstall (inconsistency found 6 Dec; fixed)
The notice and Privacy screen say "Uninstalling removes all data". The Windows installer configuration used to set `deleteAppDataOnUninstall: false`; it now sets `true`. Reading the electron-builder 26 installer template: a normal uninstall removes `%APPDATA%\EchoVerse` and `%APPDATA%\usim-desktop`; installing a newer version over an older one keeps the data. The claim is **unverified until the installer is run on a real PC** (delayed device test).

## 7 December additions (session 4)
These sit on top of everything above; where they conflict with v2.2, they win.

**Platform and debugging.** The first real-device check found two blank-screen bugs that no test could see (a read-only three.js property in the 3D scene; the Windows shell's own network filter cancelling its file loads). Both are fixed. New rules: (a) code whose runtime behaviour matters is never mocked away in every test: the real scene graph runs in a test with only the GPU faked; (b) a screen that fails to render shows an on-screen message with the technical details in English or Arabic (no logging, nothing sent anywhere) and never a blank page; (c) the Windows shell serves app files with Node and has a smoke test (`apps/desktop/smoke.cjs`, also a CI job) that fails on a blank window. Requirements, debugging steps and how to reproduce in the sandbox: `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md` (Windows 10 or newer; WebGL 2 needed; Android 6 or newer with a current WebView; Capacitor 7 support ends 8 Dec 2026, upgrade to 8 planned in Milestone 8).

**Section 18.1 (release gate): add G11, credits and licences.** `npm run build -w apps/app` stops if (a) any runtime dependency has a licence outside MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause or 0BSD, or no licence file; (b) `content/` holds any file other than `player.json`, `grading.json`, `credits.json`, notes and LICENSE files that is not listed in `content/credits.json`; or (c) a credit entry is malformed (needs English and Arabic text, a creator, a source, a licence from CC0-1.0, CC-BY-4.0, MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, and existing files). NonCommercial, NoDerivatives, ShareAlike and copyleft licences are never accepted. The in-app screen (Settings, Credits and licences) shows the project licences, the credited assets and the open-source components with their full licence texts, generated at build time.

**Section 16, Phase 5 (distribution): release workflow.** `.github/workflows/release.yml` (added by the owner on 7 Dec) builds on a `v*` tag: it checks that the tag matches the app versions, runs every gate, builds the unsigned Windows installer and the debug-signed Android APK, writes SHA-256 checksums and opens a **draft** release. A tag containing `-demo` includes the synthetic demo case (pre-release); other tags build without it. Nothing is published automatically. Windows stays unsigned with published checksums until the project is released and established (owner, 7 Dec); the SignPath terms (read 6 Dec) are summarised in the platform document.

**Section 11.4 (Stage B0) and size.** The raw CT dataset (TotalSegmentator v2.0.1, 23.6 GB, CC BY 4.0 confirmed on its Zenodo record on 7 Dec) is **never shipped and never enters the repository**. CT processing runs on a developer machine; only a compact derived volume for the organ and view in question enters `content/`, credited in `content/credits.json` and labelled as an educational approximation. Insonate reports roughly 3.8 and 6.4 MB gzipped per patient (read on 6 Dec); our own size and frame-time budget is set from the spike's measurements, not assumed. The owner delegated the spike's configuration (7 Dec): the sandbox allows only `zenodo.org` in addition to its present list; start with the 102-subject subset (`10.5281/zenodo.8367169`, **its licence to be read first**); check free disk space before downloading; if the sandbox cannot hold the data, give the owner exact steps to run locally and share only the derived output.

## 8 and 9 December additions (session 5)
These sit on top of everything above; where they conflict with v2.2, they win.

**Section 9 and 12 (scoring and attempts): versioned scorers.** Scoring rules are versioned in a registry (`SCORERS` in `packages/scoring/src/registry.ts`). A released version is never edited: to change the rules, first copy the current ones into a frozen module and register the copy under the old number, then bump `SCORING_RULES_VERSION`. A test pins what 1.0.0 returns for fixed inputs (worked out by hand), so a silent change fails the build. Each submitted attempt stores the scorer's full output (`result.snapshot`); the debrief shows it and never scores again, so a debrief cannot change after submission and cannot disagree with History. An older attempt without a snapshot is scored again only with the scorer of its own rules version and only if the totals match the saved ones; otherwise the saved totals are shown with a message (Arabic approved 9 Dec). Limits: saved images are redrawn by the current simulator; an attempt whose case version is no longer bundled cannot be opened.

**Resume of an unfinished attempt.** History offers "Continue this attempt" for an in-progress attempt only if its case version is bundled, its simulator version equals the app's and a scorer exists for its rules version; otherwise History says why. The workspace is rebuilt by replaying the recorded session (probe and preset, machine settings, probe pose, saved images, measurements, help used); a frozen image that was never saved is not restored. The log carries on with the next `seq` and from the last recorded pose. Findings, diagnosis and the chosen image are kept as a draft (`AttemptRecord.draft`, written only while the attempt is in progress). A submission that was logged but never written is finished from the log and the draft. Both new fields are optional, so no storage migration was needed (`docs/LOCAL_STORAGE.md`).

**Smoke test rule.** The Electron smoke test waits up to 25 seconds for the app to draw (the app shows a placeholder while it reads its settings) and fails on a blank page, a stuck placeholder or the crash screen. CI results are read from the public run pages; the connector cannot read logs.

**Section 10 (progress export/import): requirements for the next step (design intent, not built).** One file the learner saves and loads themselves; no network; no new permissions. It holds finished and unfinished attempts (saved score, draft) and their session events, and nothing that identifies a person. Import validates every record against the event schema and the saved-score shape, **adds** attempts and never overwrites an existing attempt id (duplicates are skipped and counted), rejects a damaged or newer-format file as a whole and says so in both languages. **Platform check first:** the Windows shell allows `blob:` and `data:` requests and has no download handler; the Android shell has only `@capacitor/core` and `@capacitor/android`, no file plugin and no permissions; whether a file can be saved and picked on each is **unverified** and must be tested (in the real shell for Windows; Android cannot be run in the sandbox) before the design is fixed.

**Section 10.2 and accessibility pass (next).** Support contact: the repository Issues page as text only, no link; the Privacy string changes from "to be announced" and its Arabic goes to the review list. Accessibility pass: keyboard use, focus order, labels, contrast, the large-text setting, right-to-left, narrow screens (known: on a 390 px screen the debrief's domain table wraps "15.0 / 15" onto two lines).
