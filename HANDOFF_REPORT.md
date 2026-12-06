# EchoVerse: handoff report v3 (state at 6 December 2026, end of session 3)

**Purpose.** It lets a fresh AI session continue exactly where this one stopped. Read it completely before doing anything. It replaces the 5 Dec report (session 2); that version is in git history (commit `391137f`) and holds the detailed 15-item results table.

---

## 1. The project in one paragraph
**EchoVerse** is a free, open-source, **fully offline** ultrasound-education simulator for **Windows and Android** (no web version). A learner reads a clinical case, picks a probe and preset, moves a virtual probe over a 3D body, sees a simulated ultrasound image, freezes it, measures with calipers, may use costly hints, submits findings and a diagnosis, and gets a scored, explained debrief. Everything runs and is stored on the device. **The app makes ZERO network requests:** no registration, no server, no profile, no data collected. First launch shows a one-time informational notice; a Privacy screen lives in Settings. Languages: **English (main) and Arabic (second, real right-to-left)**. **Not a medical device.** No clinically reviewed content exists (only a synthetic demo case).

## 2. The owner and the working agreement
- **The owner is anonymous and must stay so.** His name, contact details and any identifying detail must **never** appear in the repository, commits, releases, documents or chat summaries you write. He is native Arabic speaker and medical doctor, recorded only as **Arabic reviewer A**. Old chat exports and old tarballs may contain his name: do not reuse or quote them.
- Everything free, no credit card. When he is unsure, **choose the best option and say which.** Short messages ("Proceed").
- Explain plainly; **end each reply with a short numbered list of what he must decide or do.** Small tested steps; real test numbers; say plainly what could not be verified; if a test fails, decide whether code or test is wrong, never weaken a test; **report each requested item as succeeded / failed / not possible, with evidence**; never invent clinical content, ranges, diagnoses, images or legal conclusions.
- Anything user-visible in Arabic that you write goes into `ARABIC_STRINGS_FOR_REVIEW.md` (format shown there).
- **Commits go straight to `main`** (his decision, 6 Dec), through the GitHub connector as the project account. Check the author of your first commit each session: it must be the project account with its GitHub no-reply address.

## 3. Decision log
1-5 (earlier): case-first simulator; modular monorepo; offline, free, installable apps, no accounts; name EchoVerse; English then Arabic; registration service designed (never deployed) and then cancelled.
6. (5 Dec) **Registration cancelled; zero network** (ADR 0007). One-time notice + Privacy screen; release gate G1-G9.
7. (5 Dec) Identity cleanup: both branches rebuilt without his name; authors "EchoVerse contributors"; licences added: **Apache-2.0 code, CC BY 4.0 own content**, copyright "EchoVerse contributors".
8. (5 Dec) Arabic review approved with two wording changes (no "profile"/"account"; "saved images"). Four strings re-worded; final read pending.
9. (5 Dec) Published: GitHub account `EchoVerse-Simulator`, repo `EchoVerse` (now **public**). `main` and `archive/registration-service` pushed; hashes verified.
10. (6 Dec) **Application id changed to `io.github.echoverse_simulator.ultrasound`** (all config, Java package moved, 294 tests pass). Locked at the release candidate. Name "EchoVerse" kept despite other projects using it.
11. (6 Dec) **Open-source research** done by cloning and reading 11 repositories and checking datasets: `docs/SOURCE_REGISTER.md`. Policy: **ADR 0008** (permissive code may be adapted with notices; GPL/unlicensed never; network/camera/pairing code never; clinical content never adopted). Direction: **ADR 0009** (CT-derived image source behind `ImageSource`, proven on one organ first).
12. Windows signing: unsigned builds with published SHA-256 checksums until SignPath's identity requirements are confirmed from their own terms.

## 4. What is built (repo `main`)
Monorepo (npm workspaces), TypeScript, **Node 22**.

| Path | Role |
|---|---|
| `apps/app` | Learner app (React + three.js + Vite): notice, Privacy, settings, i18n, catalogue, briefing, history, workspace, debrief. IndexedDB store v2. |
| `apps/desktop` | Windows shell (Electron). `security.cjs` cancels every non-app request. |
| `apps/android` | Capacitor project, **no permissions**, no backup, no cleartext. |
| `packages/sim-core`, `scoring`, `case-schema` | Pure TS: geometry, image, machine, measurement, session events; scoring; Zod schemas. |
| `tools/validate-case`, `scripts/set-app-id.mjs`, `content/demo-case-001` | Content gate; id changer; synthetic **non-clinical** demo case. |
| `docs/` | `blueprint/` (v1, v2.2, **V2_3_AMENDMENTS.md**), `ARCHITECTURE_PROPOSAL.md` (v2.3), `SOURCE_REGISTER.md`, `adr/0001-0009`, build/release, storage, signing, content guides. |

The registration code is only on branch `archive/registration-service`.

## 5. Test counts (verified 6 Dec on a fresh clone, `npm ci`)
scoring 36, sim-core 69, validate-case 11, app **156**, desktop 9, android 10, scripts 3 = **294**. Typecheck 0 errors; content gate OK; release gate OK; `check-dist` OK (`connect-src 'none'`, 3 built scripts, no network API). (The 5 Dec report said 293: one "no account wording" test was added after it was written.)

## 6. Invariants (do not break; each has tests or a gate)
1. **Zero network.** `connect-src 'none'`; Windows filter cancels non-app requests; Android declares no permissions; source-scan test over the app and bundled packages with a self-test; `check-dist` scans built scripts; no server/telemetry dependency may be declared. **No code may be adapted from elsewhere if it uses fetch, WebSocket, a camera, sensors needing permissions, service workers, analytics or update checks.**
2. No data collected; nothing identifies the user. Delete-all is local.
3. Answer data is separated, not secret (it ships in the app). Scores are personal feedback, never official; attempts pin case, scoring-rules and simulator versions.
4. Acquisition scoring: full credit inside an accepted region, fading to zero at twice the tolerance; mirrored image half credit; probe/preset 10% each; hint/reveal costs equal what was disclosed.
5. The debrief is rebuilt from storage. One pose drives both the 3D view and the image; square calibrated pixels.
6. Every accepted view reproducible with landmarks visible; every machine control modelled or honestly "not modelled".
7. RTL: interface mirrors, scanner never mirrors, numbers LTR, Arabic plurals, every message in both languages.
8. **Storage migrations are append-only.**
9. Release gate G1-G9 plus **G10** (`npm audit --audit-level=high` clean in root, `apps/android` and `apps/desktop`; enforced in CI).
10. First-launch notice is versioned (`FIRST_LAUNCH_NOTICE_VERSION`).
11. **Anonymity:** no personal name or contact detail anywhere in the repository.
12. **Reuse policy** (ADR 0008) and **CT-derived label rule** (ADR 0009): derived images are always labelled as an educational approximation; scoring regions come from segmentation labels.

## 7. Lessons (bugs and traps found)
- Earlier: unreachable accepted view; mirror not detected; square-pixel distortion; acquisition credit decayed inside tolerance; help-loading effect cancelled itself; lockfile deleted, rollup pinned via root `overrides`.
- Session 2: a test failed because the **test helper** did not wait; `npm install --package-lock-only` left stale workspace entries; Vite's modulePreload polyfill contains `fetch()` (disabled); `cut -c` breaks Arabic output (print with Python); `freshStore()` pre-seeds the notice flag.
- Session 3: **the desktop shell had no lockfile and had never been audited** (24 findings, one critical, found only when audited separately). The lockfile (130 kB) is too large to push through the connector, so dependency changes are delivered as a git patch the owner applies and pushes. **shell-test files (`apps/android/manifest.test.mjs`, `scripts/set-app-id.test.mjs`) run under Vitest, not `node --test`**; run them with `npm test`. The sandbox needs network access enabled in chat settings to run `npm ci` and to `git clone` the public repo (the GitHub API is rate-limited from shared IPs; the authenticated connector is not). Pasted AI answers about "similar projects" were partly wrong; **re-verify any licence by reading the repository.** The connector can read any public repo file by file but cannot create tags/releases, change repo settings or read Actions logs.

## 8. NOT verified (say so in every report)
- The 3D scene has never been seen by a person.
- The Windows installer and Android APK were built by CI (owner reports the first `main` run succeeded) but **nobody has run them**; the Android app has never run without INTERNET; the app has never been confirmed to open with networking off on a real device. The assistant has not inspected CI artifacts or logs.
- **Known inconsistency:** the notice says uninstalling removes all data, but the Windows installer has `deleteAppDataOnUninstall: false`.
- Performance on low-end devices; install size budget; the Arabic wording (four re-worded strings need his read; older Arabic unreviewed); RTL screens by a person; legal wording.
- Licences in `SOURCE_REGISTER.md` marked unverified (TotalSegmentator on its Zenodo record, TRUSTED, BodyParts3D, SPL atlas).
- No clinical content beyond the synthetic demo.

## 9. Repository and CI state (6 Dec)
- `main` has the clean offline edition plus: id rename (`d0cabc6`, `1c25a41`) and the documentation commits of this session. `archive/registration-service` at `0b0706a`.
- The owner reports two CI runs from the first push: the one on `main` passed, including the Windows installer and Android APK jobs (artifacts exist); the one on `archive/registration-service` failed one old registration-client test (`not_configured` expected, `other` received). **Left as is** (frozen history). New runs from this session's commits have not been checked.
- The connector's commits are authored by the project account with its GitHub no-reply address (verified on `d0cabc6`).

## 10. What the research found (details: `docs/SOURCE_REGISTER.md`)
Insonate (MIT, TypeScript, CT-derived abdominal simulator, English + Arabic, offline) is the closest project and shows the approach works in our stack; it cannot be dropped in (camera, service worker, `fetch()` loader). TotalSegmentator CT (CC BY 4.0, confirm on Zenodo) can supply 3D body and a CT-derived image. **Real ultrasound clips: no redistributable library found;** TRUSTED (kidney) is a lead, licence unverified. EDUS2 is GPL-3.0 and two repositories have no licence: not usable.

## 11. Next steps, in order
1. **Dependency security (gate G10): DONE** (vite 8.4.1, vitest 5.1.2, plugin-react 6.3.1, zod 4.6.7, Electron 45.6.1, electron-builder 26.18, desktop lockfile, `tar` override; 294 tests pass; audits 0 high/critical). **Check the CI run of that commit**, especially the Windows installer job (Electron 45 and the `tar` override are untested) and the new audit steps; then have the owner run the installer.
2. **Milestone 7:** credits screen first (needed before any outside asset), then versioned scorers, resume, export/import, accessibility; support-contact text (repository Issues page, text only) with Arabic to the review list.
3. **Release workflow:** tag-triggered build of the unsigned installer and APK with SHA-256 checksums and a draft release. The owner creates the tag and pastes logs.
4. **Real-device tests with networking off** by the owner using the CI artifacts (including Android without INTERNET); resolve the Windows uninstall inconsistency.
5. **CT-derived spike:** confirm the TotalSegmentator licence on its Zenodo record; study Insonate's engine; build one organ, one view (normal kidney, long axis); measure frame time and size; ask the owner whether a person finds it plausible.
6. **Milestone 8:** performance and size budgets, release candidate (lock id, create and back up the Android key).
7. Content needs a named clinical reviewer (`docs/CONTENT_SOURCING_GUIDE.md`).

## 12. Questions the owner still has to answer (ask them, numbered, at the end of your reply)
1. Final read of the four REWORDED Arabic strings.
2. Windows uninstall: delete data (set `deleteAppDataOnUninstall: true`) or reword the notice?
3. Run the CI-built installer and APK with networking off and report what happens.
4. Clinical reviewer named for any specialty?
5. Approve the CT-derived spike direction (ADR 0009) after the licence check?

## 13. Restore and verify
```
git clone https://github.com/EchoVerse-Simulator/EchoVerse.git && cd EchoVerse
npm ci
npm run typecheck && npm test         # expect 294 passing, 0 type errors
npm run validate:content
npm run build -w apps/app             # release gate OK, built, check-dist OK
```
If the numbers differ, say so before changing anything. Tooling quirks: keep `package-lock.json` (root `overrides` pins `rollup` 4.59.0); app tests resolve paths from `process.cwd()`; jsdom lacks `PointerEvent`/canvas (polyfilled in `apps/app/src/test/setup.ts`); Electron and the Android SDK are not installed in the sandbox; `apps/android/android` was generated with `npx cap add android` and hardened by hand (`npm run set-app-id` keeps it consistent).
