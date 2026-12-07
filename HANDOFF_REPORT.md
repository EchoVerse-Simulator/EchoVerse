# EchoVerse: handoff report v4 (state at 7 December 2026, end of session 4)

**Purpose.** It lets a fresh AI session continue exactly where this one stopped. Read it completely before doing anything. It replaces the 6 Dec report (v3). The 5 Dec report (session 2) is in git history (commit `391137f`) and holds the detailed 15-item results table. **Also read `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`** (how to reproduce and debug in the sandbox, requirements, SignPath findings).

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
8. (5 Dec) Arabic review approved with two wording changes (no "profile"/"account"; "saved images"). Four strings re-worded (approved by him on 6 Dec, see 14).
9. (5 Dec) Published: GitHub account `EchoVerse-Simulator`, repo `EchoVerse` (now **public**). `main` and `archive/registration-service` pushed; hashes verified.
10. (6 Dec) **Application id changed to `io.github.echoverse_simulator.ultrasound`** (all config, Java package moved, 294 tests pass). Locked at the release candidate. Name "EchoVerse" kept despite other projects using it.
11. (6 Dec) **Open-source research** done by cloning and reading 11 repositories and checking datasets: `docs/SOURCE_REGISTER.md`. Policy: **ADR 0008** (permissive code may be adapted with notices; GPL/unlicensed never; network/camera/pairing code never; clinical content never adopted). Direction: **ADR 0009** (CT-derived image source behind `ImageSource`, proven on one organ first).
12. Windows signing: unsigned builds with published SHA-256 checksums. SignPath's terms were read on 6 Dec (`docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md` section 7): no identity-document requirement on the terms page, but team roles and members must be published, every member needs MFA, and the application form (unreadable) may ask for details. **The owner agreed (7 Dec) to stay unsigned until the project is released and established.**
13. (6 Dec) **Dependency security (gate G10) done.** The owner applied the patch as commit `7426d32` (author and committer anonymous). vite 8.4.1, vitest 5.1.2, plugin-react 6.3.1, zod 4.6.7; Electron 45.6.1 and electron-builder 26.18 with a new `apps/desktop/package-lock.json`; `tar ^8.1.3` overrides in both shells' build tools; CI audit steps. He reports **every CI job green**.
14. (6 Dec) **Owner's answers:** (a) Windows uninstall **deletes the app's data** (agreed; **implemented in session 4**, with a test; not run on a PC); (b) the four re-worded Arabic strings are **approved, "OK"** (**recorded in session 4**); (c) **full real-device tests with networking off are delayed until after the last milestone** and done all together (a first quick check was done on 7 Dec, see 15); (d) the work continues in a **new chat connected to GitHub**.
15. (7 Dec) **First real-device check found two blank-screen bugs** (see section 7): fixed (commits `d329612`, `212322b`, `f080290`). After CI went green the owner reports the Windows installer and the Android APK opened and the 3D model and simulator worked, on a real Android phone and a real older Windows PC (Intel integrated graphics, 8 GB RAM). The Windows uninstall change was not exercised.
16. (7 Dec) **Owner's answers:** error-screen Arabic approved; agreed to upgrade Capacitor 7 to 8 later (not scheduled); **no debug switch** for test APKs; stay unsigned (12); a clinical reviewer is not yet named and that is not urgent (it blocks only presenting content as clinical); **the CT-derived spike is approved** ("whatever you find best"), now that the TotalSegmentator licence is confirmed.
17. (7 Dec) **Credits screen built** (Settings, Credits and licences): software list generated at build time; the build stops on a disallowed licence or an uncredited content asset. **Release workflow written** but not yet in the repository (see 11 D).

## 4. What is built (repo `main`)
Monorepo (npm workspaces), TypeScript, **Node 22**.

| Path | Role |
|---|---|
| `apps/app` | Learner app (React + three.js + Vite): notice, Privacy, **credits**, settings, i18n, catalogue, briefing, history, workspace, debrief, **error screen** (`ErrorBoundary.tsx`, own bilingual text). IndexedDB store v2. `scripts/credits-gate.mjs` is the build-time credits gate. |
| `apps/desktop` | Windows shell (Electron). `security.cjs` cancels every non-app request and serves app files with Node (`readAppResponse`); `smoke.cjs` starts the real shell and fails on a blank page. |
| `apps/android` | Capacitor project, **no permissions**, no backup, no cleartext. |
| `packages/sim-core`, `scoring`, `case-schema` | Pure TS: geometry, image, machine, measurement, session events; scoring; Zod schemas. |
| `tools/validate-case`, `scripts/set-app-id.mjs`, `content/demo-case-001` | Content gate; id changer; synthetic **non-clinical** demo case. |
| `docs/` | `blueprint/` (v1, v2.2, **V2_3_AMENDMENTS.md**), `ARCHITECTURE_PROPOSAL.md` (v2.3), `SOURCE_REGISTER.md`, `adr/0001-0009`, build/release, storage, signing, content guides. |

The registration code is only on branch `archive/registration-service`.

## 5. Test counts (verified 7 Dec on a fresh clone of `main` at `53c1b36`, `npm ci`)
scoring 36, sim-core 69, validate-case 11, app **184**, desktop **19** (security 9, installer-config 2, serve 8), android 10, scripts 3 = **332**. Typecheck 0 errors; content gate OK; release gate OK; `check-dist` OK (`connect-src 'none'`, 3 built scripts, no network API). History: 293 (5 Dec), 294 (6 Dec), 296 (uninstall guard test), 312 (blank-screen fixes), 332 (credits).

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
13. **Credits gate:** the build stops if a runtime dependency has a licence outside MIT/ISC/Apache-2.0/BSD-2/BSD-3/0BSD or no licence file, or if `content/` holds any file other than `player.json`, `grading.json`, `credits.json`, notes and LICENSE files that is not listed in `content/credits.json` (allowed content licences: CC0-1.0, CC-BY-4.0, MIT, Apache-2.0, BSD-2/3; never NC, ND, SA, GPL).
14. **Run the real thing:** the real 3D scene code is tested with only the GPU faked (`scenePanelReal.test.tsx`); a screen crash shows an on-screen message, never a blank page; the Electron shell has a smoke test. Do not mock away code whose runtime behaviour matters.

## 7. Lessons (bugs and traps found)
- Earlier: unreachable accepted view; mirror not detected; square-pixel distortion; acquisition credit decayed inside tolerance; help-loading effect cancelled itself; lockfile deleted, rollup pinned via root `overrides` (that pin was removed on 6 Dec when vite 8 replaced rollup).
- Session 2: a test failed because the **test helper** did not wait; `npm install --package-lock-only` left stale workspace entries; Vite's modulePreload polyfill contains `fetch()` (disabled); `cut -c` breaks Arabic output (print with Python); `freshStore()` pre-seeds the notice flag.
- Session 4 (7 Dec): **both platforms showed blank screens that no test could see.** Android: `Object.assign(three.Object3D, { position })` throws (read-only), and every test mocked `ScenePanel`. Windows: the `app://` handler used `net.fetch('file://')`, which the shell's own network filter cancelled. Both were found by running the real app (Playwright Chromium with software WebGL; Electron 45 downloaded into the sandbox under Xvfb) and are written up in `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`. Smaller traps: `pkill -f electron` kills its own shell call (use `pkill -x`); a background web server dies when the shell call returns (start it in the same call as the test); run app tests from `apps/app` (`--root` from the repo root breaks cwd-relative tests); **the connector cannot push `.github/workflows/*` (extra permission)**: the owner adds workflow files through GitHub's web page; whole-file transcription of large files is error-prone, so always diff the pushed file against the local one (`git fetch; git show origin/main:path | cmp - path`).
- Session 3: **the desktop shell had no lockfile and had never been audited** (24 findings, one critical, found only when audited separately). The lockfile (130 kB) is too large to push through the connector, so dependency changes are delivered as a git patch the owner applies and pushes. **shell-test files (`apps/android/manifest.test.mjs`, `scripts/set-app-id.test.mjs`) run under Vitest, not `node --test`**; run them with `npm test`. The sandbox needs network access enabled in chat settings to run `npm ci` and to `git clone` the public repo (the GitHub API is rate-limited from shared IPs; the authenticated connector is not). Pasted AI answers about "similar projects" were partly wrong; **re-verify any licence by reading the repository.** The connector can read any public repo file by file but cannot create tags/releases, change repo settings or read Actions logs.

## 8. NOT verified (say so in every report)
- **Seen on real devices (owner-reported, 7 Dec):** after the fixes the Windows installer and the Android APK opened and the 3D model and simulator worked (a real phone, a real older Windows PC). The assistant has seen no CI logs or artifacts, and its own screenshots came from software rendering in a virtual display.
- **Still not confirmed on a device:** use with networking switched off; whether the installed APK holds the INTERNET permission (our manifest declares none; merged manifest not inspected); Windows uninstall deleting the data (`%APPDATA%\EchoVerse`, `%APPDATA%\usim-desktop` per the installer template; upgrade keeps data); frame rate, size budgets, low-end Android; the **packaged** Windows app (the assistant only ran Electron from source; a packaged app reads files from an archive); Arabic right-to-left by a person.
- **Delayed by the owner's decision (6 Dec):** the full device test with networking off waits until after the last milestone (`docs/BUILD_AND_RELEASE.md` section 5).
- **Release workflow:** parsed, `actionlint`-clean and its custom steps run locally, but **never run on GitHub** and **not yet in the repository**. The CI `desktop-smoke` job (needs Linux libraries for Electron on the runner) is likewise unrun.
- Android minimum WebView for our `es2022` build is unverified (Capacitor 7 states Chrome 60+). Capacitor 7 extended support ended 8 Dec 2026.
- Arabic: all older Arabic (catalogue, workspace, scoring feedback, debrief) is unreviewed; the new credits strings (`ARABIC_STRINGS_FOR_REVIEW.md` section F) await review. Legal wording. No clinical content beyond the synthetic demo.
- Licences: TotalSegmentator v2.0.1 is **CC BY 4.0, confirmed on the Zenodo record on 7 Dec** (a newer version exists, not read). Still unverified: TRUSTED, BodyParts3D, SPL atlas, the 102-subject TotalSegmentator subset record.

## 9. Repository and CI state (7 Dec, end of session 4)
- `main` head before the final documentation commit was **`53c1b36`**. Session 4 commits (author and committer checked on the first and on later ones: the project account with its GitHub no-reply address): `7f315b6` uninstall config and guard test, `403bea5` and `8e69c77` docs, `6fd2067` Arabic approval record, `d329612` scene fix, `212322b` Windows fix, `f080290` error screen and real-scene tests, `c839dc0` platform doc, `d830371` / `e310a33` / `0da2100` credits, `53c1b36` Arabic list. No identity scan of the whole history was run in session 4; none of this session's text contains a personal detail.
- **Verified by the assistant on a fresh clone of `main` at `53c1b36`:** typecheck 0 errors; **332 tests**; content gate, release gate, `check-dist` OK; `npm audit --audit-level=high` clean in root, android and desktop (11 moderate findings in desktop build tooling are documented in `NPM_AUDIT_TRIAGE.md`).
- CI results are **owner-reported** (the connector cannot read Actions): all jobs green after the blank-screen fixes (`f080290`). The assistant has **not** been told the CI result for the credits commits (`d830371` to `53c1b36`); ask. CI on `archive/registration-service` fails one old test (frozen history).
- **How code changes reach GitHub:** the connector pushes whole text files straight to `main` (author is the project account). It cannot push big files (lockfiles), `.github/workflows/*`, tags or releases, or change settings. Workflow files: the owner adds them on github.com (Add file, Create new file). Big changes: git patch plus the owner's steps: clone `https://github.com/EchoVerse-Simulator/EchoVerse.git` with `-c core.autocrlf=false`; set the **local** identity `EchoVerse contributors` / `noreply@invalid.example` **before** `git am`; apply; check author **and** committer; `git push origin main`; compare `git ls-remote origin main` with `git rev-parse HEAD`.
- **Pending files for the owner to add:** `release.yml` (new) and `ci.yml` (adds `desktop-smoke`) were delivered as downloads in chat on 7 Dec. If they are not in `.github/workflows/`, regenerate from `docs/BUILD_AND_RELEASE.md` section 7.

## 10. What the research found (details: `docs/SOURCE_REGISTER.md`)
Insonate (MIT, TypeScript, CT-derived abdominal simulator, English + Arabic, offline) is the closest project and shows the approach works in our stack; it cannot be dropped in (camera, service worker, `fetch()` loader). TotalSegmentator CT (CC BY 4.0, confirmed on the Zenodo record on 7 Dec) can supply 3D body and a CT-derived image. **Real ultrasound clips: no redistributable library found;** TRUSTED (kidney) is a lead, licence unverified. EDUS2 is GPL-3.0 and two repositories have no licence: not usable.

## 11. Next steps, in order
**A, B: DONE (6-7 Dec)** Windows uninstall deletes data (config, guard test; untested on a PC); Arabic approval recorded.
**Blank-screen fixes and error screen: DONE (7 Dec).** **Credits screen: DONE (7 Dec)**; Arabic in `ARABIC_STRINGS_FOR_REVIEW.md` section F awaits review.
**C. Rest of Milestone 7:** versioned scorers (old debriefs never change), resume an unfinished attempt, export/import of progress, accessibility pass; support-contact text (the repository Issues page, **text only**, no link; Arabic to the review list).
**D. Release workflow: written, not in the repo.** Ask the owner whether he added `release.yml` and `ci.yml`; if yes, ask for the first run's result and fix what breaks; first release: tag `v0.5.0-demo.1`.
**E. CT-derived spike (ADR 0009), approved:** licence confirmed. Blockers: the sandbox cannot reach zenodo.org (enable it in the chat's network settings) and the full dataset is 23.6 GB; prefer the 102-subject subset (`10.5281/zenodo.8367169`; **read its licence first**). Study Insonate's engine under ADR 0008; one organ, one view (normal kidney, long axis); measure frame time and size; add a credit entry to `content/credits.json` with Arabic text and Arabic strings to the review list; label derived images (ADR 0009). The "10-minute device check" reminder was given and done on 7 Dec; do not repeat it.
**F. Milestone 8:** upgrade Capacitor 7 to 8 (v7 extended support ended 8 Dec 2026; v8 needs Android 7+; re-check the hardened manifest, permissions, `webContentsDebuggingEnabled`); performance and size budgets; release candidate (lock the app id; create and back up the Android key); **all real-device tests together, networking off** (`docs/BUILD_AND_RELEASE.md` section 5, including Windows uninstall and the packaged app).
**G.** Content needs a named clinical reviewer (`docs/CONTENT_SOURCING_GUIDE.md`); not urgent until a case is to be presented as clinical.

## 12. Questions the owner still has to answer (ask them, numbered, at the end of your reply)
1. Did he add `release.yml` and `ci.yml` on GitHub, and what did the first runs show? What was the CI result for the credits commits?
2. Review the 18 credits strings (section F), in particular the term الإسناد والتراخيص.
3. For the CT spike: enable zenodo.org for the sandbox, or provide a small CT subset? (He decides after seeing the options.)
4. Clinical reviewer: still none; revisit when the first case is to be shown as clinical.

## 13. Restore and verify
```
git clone https://github.com/EchoVerse-Simulator/EchoVerse.git && cd EchoVerse
npm ci
npm run typecheck && npm test         # expect 332 passing, 0 type errors
npm run validate:content
npm run build -w apps/app             # release gate OK, built, check-dist OK
```
If the numbers differ, say so before changing anything. Tooling quirks: keep all three lockfiles (root, `apps/desktop`, `apps/android`) and use `npm ci`; app tests resolve paths from `process.cwd()`; jsdom lacks `PointerEvent`/canvas (polyfilled in `apps/app/src/test/setup.ts`); the Android SDK is not installed in the sandbox (the Electron binary can be downloaded into it, see `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`); `apps/android/android` was generated with `npx cap add android` and hardened by hand (`npm run set-app-id` keeps it consistent).
