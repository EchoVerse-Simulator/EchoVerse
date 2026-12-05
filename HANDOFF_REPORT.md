# EchoVerse: handoff report (state at 3 December 2026)

**Purpose of this file.** It lets a fresh AI session continue exactly where the previous one stopped. Read it completely before doing anything. It is written to be pasted or uploaded together with the project files (list at the end).

---

## 1. The project in one paragraph
**EchoVerse** is a free, open-source, **fully offline** ultrasound-education simulator for **Windows and Android** (no web version). A learner reads a clinical case, picks a probe and a preset, moves a virtual probe over a 3D body, sees a simulated ultrasound image, freezes it, measures with calipers, may use costly hints, submits findings and a diagnosis, and gets a scored, explained debrief comparing their image with an expert view. Everything runs and is stored on the learner's device. The **only** network use is a **one-time mandatory registration** (full name, university name, university number, with consent) sent to the owner's online database for his statistics. Interface languages: **English (main) and Arabic (second, real right-to-left)**. It is **not a medical device**.

## 2. The user and the working agreement
- **The owner** (identity deliberately not recorded in this repository) was the planned data controller and privacy contact of the registration edition, which was cancelled and is archived here only for history. Contact details are never printed in documents and never committed.
- **Everything must be free and must not require a credit card** (project is open source, no income). He cannot pay for certificates.
- He **wants the assistant to choose the best option itself when he is unsure and to say so.** He answers in short messages and says "Proceed / Continue".
- He is not (assumed) a professional programmer: explain decisions plainly, put the questions he must answer in a short numbered list at the end, never bury bad news.
- **Honesty rules the previous session followed (keep them):** run the tests and report real numbers; say clearly what has *not* been verified (no device, no browser, no deployment); when a test fails, find out whether the code or the test is wrong, never weaken a test to pass; report bugs you find in your own earlier work; never invent clinical content, normal ranges, diagnoses, images or legal conclusions.

## 3. Decision log (chronological)
1. **v1 blueprint** (user-supplied, `docs/blueprint/…_v1_original.md`): case-first ultrasound simulator, responsive web app, accounts, instructors, LMS.
2. First architecture proposal: modular monorepo; case manifests split into a learner part and an answer key; Stage A (curated reference images) for the first release; honest labelling of fidelity.
3. Built Milestones 0–1 (schema, scoring, validator, synthetic demo case), then a server (login, roles, launch) with real tests.
4. **Pivot (user decision): offline, free, installable apps; no browser version; no authentication; instructor/university features removed; progress and grading client-side; mandatory one-time registration as the only online step.** The old server, login, roles and docs were deleted; blueprint → v2, proposal → v2.
5. User's answers to open questions: registration hosting "free, no card, you choose"; privacy contact/controller = himself; retention 2 years; name **EchoVerse**; generate the application id; signing "yes but I can't pay and don't know how"; languages English then Arabic (careful RTL); content sourcing "I really don't know, help".
6. **Assistant's choices:** registration = **Cloudflare Worker + D1** (free, no card; a Telegram bot was rejected because the token is extractable from any distributed app and Telegram has no validation/deletion/retention); application id **`io.github.echoverse.ultrasound`** (convention for people without a domain; needs a GitHub account/org named `echoverse`, or change it with `npm run set-app-id` before release); free signing/distribution routes (self-made Android key, GitHub Releases, F-Droid; Windows unsigned / Microsoft Store (free for individuals) / SignPath Foundation); content plan in `docs/CONTENT_SOURCING_GUIDE.md`.
7. Blueprint **v2.1** and Architecture Proposal **v2.1** record all of the above (they are in the package).

## 4. What is built (all in the repo)
**Monorepo (npm workspaces), TypeScript everywhere. Node 22 required** (`node:sqlite` is used in Worker tests).

| Path | Role |
|---|---|
| `apps/app` | The learner app: React + three.js, Vite. Registration gate, i18n (en/ar), catalogue, briefing, workspace (3D, image, machine, probe, freeze, calipers, help, submit), debrief, settings. |
| `apps/desktop` | Windows shell (Electron + electron-builder). Not a workspace; separate `npm install`. `security.cjs` (tested): no path traversal, request filter, no navigation, no permissions. |
| `apps/android` | Capacitor project (generated android folder is committed and hardened: only INTERNET permission, no backup, no cleartext, debugging off). Not a workspace. |
| `apps/registration-worker` | Cloudflare Worker + D1: one `POST /v1/registrations`, `/healthz`, 4 KB limit, hashed-address rate limit, daily purge ≤730 days, no logging, operator `export`/`delete-registration` scripts. **Never deployed.** |
| `packages/sim-core` | Probe/pose, image-plane geometry, phantom anatomy, synthetic image source (square calibrated pixels), machine state + control registry, measurement maths, pixel↔mm, session-event schema, `deriveSessionFacts`, `planeFromViewPlane`. Pure TS. |
| `packages/scoring` | Pure scoring (acquisition, interpretation, measurements, diagnosis, reasoning) with structured feedback codes. |
| `packages/case-schema` | Zod schemas: learner manifest (+ optional Arabic), grading manifest (answer key, hints, optional Arabic), `localizeManifest`, leak scanner. |
| `packages/registration-schema` | Registration validation shared by form and Worker; `CONSENT_VERSION`, `RETENTION_YEARS`. |
| `tools/validate-case` | Content gate (schema, no answer data in learner manifest, cross-references, translation parity, disclosed scoring = real scoring). |
| `scripts/set-app-id.mjs` | Changes application id/name everywhere (Android incl. Java package folder, Windows, Capacitor), tested. |
| `content/demo-case-001` | **Synthetic phantom case v6, not clinical.** English + Arabic. |
| `docs/` | `adr/0001–0006`, `registration-worker.md`, `OPERATOR_GUIDE.md`, `SIGNING_AND_DISTRIBUTION.md`, `CONTENT_SOURCING_GUIDE.md`, `BUILD_AND_RELEASE.md`, `LOCAL_STORAGE.md`, `PRIVACY_NOTICE_TEMPLATE.md`, `blueprint/`, `ARCHITECTURE_PROPOSAL.md`. |

**Milestones done: 0–6 + bilingual/RTL + EchoVerse identity + Cloudflare registration + guides.** Test counts at handoff (clean `npm ci`): registration-schema 11, scoring 36, sim-core 69, validate-case 11, registration-worker 29, **app 157**, desktop 9, android 10, scripts 3 = **335 passing**, 0 type errors, content gate OK, release build + `check:dist` OK.

## 5. Key behaviours and invariants (do not break; each has tests)
1. **Network isolation:** the app makes one kind of request, the registration. Enforced by the CSP (`apps/app/src/csp.ts`), the Windows request filter, a source-scanning test, and `npm run check:dist` on the built output.
2. **Registration is a gate, not a security control.** Retries reuse one install id → one server record. App stays closed until it succeeds once.
3. **Answer data is separated, not secret** (it ships in the app): learner manifests have none (validator + test); the answer key is loaded lazily (`loadGrading`) for help, submission and debrief.
4. **Scores are personal feedback, never official.** Every attempt records case version, scoring-rules version and simulator version.
5. **Acquisition scoring:** full credit anywhere inside an accepted region, fading to zero at twice the tolerance; nearest accepted view reported on ties; mirrored image (marker side) = half credit; probe/preset choice 10% each; hints/landmarks/target-view/diagnosis reveals cost exactly what `player.scoring` disclosed (validator checks disclosure equals grading).
6. **Debrief is rebuilt from storage** (attempt + session log + case version); scoring input is recomputed from saved pose and settings, never from the screen.
7. **One pose drives both the 3D view and the image;** images have square, calibrated pixels (calipers measure true mm). Caliper points are `[lateral offset from probe centre-line, depth below probe face]` in mm.
8. **Every accepted view must be reproducible in the simulator** with its landmarks visible (test). Every machine control is modelled or honestly "not modelled" (registry + test).
9. **RTL:** interface mirrors; scanner (image, 3D, calipers) never mirrors; numbers/ids stay LTR via isolates; Arabic plural forms; every message in both languages (compiler + test).
10. **Release builds refuse to build** without `VITE_REGISTRATION_URL` (https), `VITE_CONTROLLER_NAME`, `VITE_PRIVACY_CONTACT` (`apps/app/src/releaseConfig.ts`).
11. Registration Worker: no read routes; never echoes or logs personal data; retention capped at 730 days in code; `wrangler.toml` checked against the notice.

## 6. Bugs found in the assistant's own earlier work (lessons)
Unreachable second accepted view (physics vs slice thickness) → test that every accepted view is reproducible. Mirror/flip not detected → signed normals + `allowMirrored`. Square image distortion (would have wrecked calipers) → square pixels + `mmPerPixel`. Acquisition credit decayed inside the tolerance (2.5% lost for being 2.4 mm off) → full inside, fade to twice. Help-loading effect cancelled its own request (dependency on its own state). Lockfile deleted → registry served a missing `rollup` → pinned via root `overrides`. Always ask "is the code or the test wrong?".

## 7. Tooling quirks in a fresh sandbox
- Keep `package-lock.json`; root `package.json` has `"overrides": {"rollup": "4.59.0"}` (a newer rollup was not downloadable here). Use `npm ci`.
- `/bin/sh` has no brace expansion (`mkdir a/{b,c}` makes a literal folder). Use separate paths.
- App tests resolve paths from `process.cwd()`: run `npm test -w apps/app` (not `vitest --root apps/app` from the repo root).
- Worker tests load `node:sqlite` through `createRequire` (Vite does not know that built-in).
- jsdom lacks `PointerEvent` and a canvas: `apps/app/src/test/setup.ts` polyfills/stubs them and cleans the DOM (vitest globals are off).
- Electron/wrangler/Android SDK are **not installed** in the sandbox; the shells and Worker deployment cannot be run there.
- `apps/android/android` was generated with `npx cap add android` and hardened by hand; `npm run set-app-id` keeps it consistent.

## 8. NOT verified (be honest about this in every report)
The 3D scene in a real browser; the Windows installer; the Android APK; the deployed Worker and Cloudflare free-plan terms today; the Arabic wording and the RTL screens by a person; performance on low-end devices; any legal/privacy review. No clinical content exists beyond the synthetic demo.

## 9. Next steps, in order
**Milestone 7 (next):** (a) attempt history screen and reopening any debrief (the debrief already rebuilds from storage); (b) resume an unfinished attempt (read `lastEventSeq`, pass `startSeq` to the recorder, restore captures/measurements/help from the log via `deriveSessionFacts`); (c) export/import of progress as a file (Electron: save dialog; Android: needs a native share/file plugin; validate with `SessionEventList`); (d) "delete everything including my registration" in Settings (`store.deleteEverything()` exists); (e) credits screen reading each case's `LICENSES.md`; (f) accessibility pass (keyboard, focus order, contrast, screen-reader labels for non-3D tasks); (g) versioned scorers (keep old rule versions so old debriefs don't change).
**Milestone 8:** CI-built Windows/Android packages on real devices (docs/BUILD_AND_RELEASE.md smoke test), performance and install-size budget, release candidate, signing route.
**Content (needs the user + a clinician):** follow `docs/CONTENT_SOURCING_GUIDE.md`; build the offered **case-builder command** (image + annotations + licence → case files, runs the validator); one real case first ("normal kidney, long axis").
**Later:** reasoning rubric, more probes/modalities, Android motion-sensor probe, more languages.

## 10. Questions the user still has to answer (ask them, numbered, at the end of your reply)
1. Has the registration Worker been deployed (address?) — steps in `docs/registration-worker.md`.
2. Keep the personal email as the public privacy contact, or switch to a project-only address?
3. Is a GitHub account/organisation named `echoverse` available, or should the app id change?
4. Android signing key created and backed up? Which Windows route (unsigned, Store, SignPath)?
5. Who is the clinical reviewer (or is a faculty contact available)?
6. Who will review the Arabic text?

## 11. Package contents (what the user is carrying to the new chat)
`echoverse-codebase.tar.gz` (the whole repo; includes the git-ignored `apps/app/.env.production.local` with his contact details: do not publish), `HANDOFF_REPORT.md` (this file), `NEW_CHAT_PROMPT.md`, `ultrasound_simulator_project_blueprint_v2.1_offline.md`, `ultrasound_simulator_project_blueprint_v1_original.md`, `ARCHITECTURE_PROPOSAL_v2.1.md`. Inside the repo the same documents are under `docs/`.

## 12. How to restore and verify in a new session (do this first)
```
tar xzf echoverse-codebase.tar.gz && cd usim
npm ci
npm run typecheck && npm test            # expect 335 passing
npm run validate:content
VITE_REGISTRATION_URL=https://echoverse-registration.example.workers.dev/v1/registrations npm run build -w apps/app && npm run check:dist
```
If the numbers differ, say so before changing anything.

---

## Addendum: session 2 (5 December 2026)
- **Restore verified:** 335/335 tests, 0 type errors, content gate OK, release build + `check:dist` OK. `npm audit` reports 7 vulnerabilities (3 moderate, 2 high, 2 critical); not yet investigated.
- **Owner's answers:** privacy contact will be a **project-only mailbox, not yet created (TBD)**; GitHub organisation **`echoverse-project`** with an empty private repo `echoverse` (Claude GitHub App authorised); Android key not yet created (release-candidate milestone); Windows route = SignPath Foundation if the repo is public, else unsigned + published checksums (open-source decision TBD); **Arabic reviewer = the owner** (native speaker, physician; record name, credentials, review date per case; second native speaker for high-stakes content); **clinical reviewer TBD** (no clinical case ships until one is named; see `CONTENT_GAPS.md`).
- **App id changed** to `io.github.echoverse_project.ultrasound` (a hyphen is not valid in an Android package id; underscore is the usual convention). Done with `npm run set-app-id`; docs updated.
- **Cloudflare:** D1 database `echoverse-registrations` created (id now in `apps/registration-worker/wrangler.toml`; migrations NOT yet applied; Worker NOT deployed). The Cloudflare connector could write to D1 but its sandbox cannot fetch anything, so uploading the 64 KB bundled Worker would have meant retyping minified code; the owner deploys with wrangler instead (`docs/registration-worker.md`, steps 3, 5, 6, 7). No workers.dev subdomain existed yet on the account.
- **Milestone 7(a) done:** `pages/History.tsx`, a "History" link in the header, reopening any submitted debrief (rebuilt from storage), Back returns to the history, English + Arabic text, 5 tests (`src/test/m7.test.tsx`). Total now **340 tests**.
- **Still NOT verified:** everything in section 8, plus the Arabic wording of the new History text (written by the assistant; needs the owner's review).
- **Next:** M7 (d) delete-everything check, (g) versioned scorers, (b) resume, (e) credits, (c) export/import, (f) accessibility.
