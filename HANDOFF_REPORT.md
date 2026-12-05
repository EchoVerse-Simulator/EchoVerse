# EchoVerse: handoff report (state at 5 December 2026, end of session 2)

**Purpose.** It lets a fresh AI session continue exactly where this one stopped. Read it completely before doing anything. It replaces the 3 Dec report. It is meant to be uploaded with the files listed in section 12.

---

## 1. The project in one paragraph
**EchoVerse** is a free, open-source (public/private still undecided), **fully offline** ultrasound-education simulator for **Windows and Android** (no web version). A learner reads a clinical case, picks a probe and preset, moves a virtual probe over a 3D body, sees a simulated ultrasound image, freezes it, measures with calipers, may use costly hints, submits findings and a diagnosis, and gets a scored, explained debrief comparing their image with an expert view. Everything runs and is stored on the learner's device. **Since 5 Dec 2026 the app makes ZERO network requests: registration was cancelled, there is no server, no profile, no data collected.** First launch shows a one-time informational notice; a Privacy screen lives in Settings. Languages: **English (main) and Arabic (second, real right-to-left)**. It is an educational simulator, **not a medical device**. No clinically reviewed content exists yet (only a synthetic demo case).

## 2. The user and the working agreement
- **The owner** (identity deliberately NOT recorded in this repository; he wants to stay anonymous): native Arabic speaker and medical doctor; he is **Arabic reviewer A** (role and review date are recorded, never his name; a second native speaker co-reviews high-stakes content). **Never print or commit his name, contact details or any other identifying detail** (an obsolete git-ignored `apps/app/.env.production.local` may exist on his machine; the app no longer reads it; he may delete it).
- **Everything free, no credit card.** He **wants the assistant to choose the best option when he is unsure and say which.** Short messages ("Proceed").
- Explain plainly; **end each reply with a short numbered list of what he must decide or do.** Work in **small tested steps**; run tests and report real numbers; say plainly what could not be verified; if a test fails, decide whether the code or the test is wrong, never weaken a test to pass; report bugs in your own earlier work; **report every requested item as succeeded / failed / not possible, with evidence**; test counts before and after, and explain any deleted test; never invent clinical content, normal ranges, diagnoses, images or legal conclusions.
- He wants no pushing to GitHub until **he has seen the `.gitignore` and the staged file list** (section 9, item 15).

## 3. Decision log (chronological)
1. v1 blueprint (his): case-first simulator, web app, accounts, instructors.
2. Modular monorepo; case manifests split into learner part + answer key; Stage A (curated reference images) first; honest fidelity labelling. Milestones 0–1 built.
3. **Pivot (his):** offline, free, installable apps; no browser version; no authentication; instructor/university features removed; progress and grading on the device.
4. Name **EchoVerse**; English then Arabic (careful RTL); content sourcing: he asked for help (`docs/CONTENT_SOURCING_GUIDE.md`).
5. (3 Dec) A one-time registration with a Cloudflare Worker + D1 was designed and built (never deployed). **Cancelled on 5 Dec.**
6. (5 Dec) **Application id `io.github.echoverse_project.ultrasound`** approved (GitHub organisation `echoverse-project` exists; a hyphen is invalid in Android ids). Changeable until the first store upload; **locked at the release candidate**.
7. (5 Dec) **Registration cancelled; zero network requests** (ADR 0007). One-time versioned notice (one OK button, no checkbox) + Privacy screen; support contact **TBD** (project-only mailbox not created); in-app delete is local only; release gate rewritten (G1–G9, blueprint 18.1).
8. Windows signing: SignPath Foundation if the repo is public, else unsigned with published checksums (open-source decision TBD). Android key: created and backed up (3-2-1, off-repo) at the release-candidate milestone. Clinical reviewer: TBD; until named, only labelled demo content ships (`CONTENT_GAPS.md`).

## 4. What is built (in the repo, branch `main`)
Monorepo (npm workspaces), TypeScript, **Node 22**.

| Path | Role |
|---|---|
| `apps/app` | Learner app (React + three.js + Vite): first-launch notice, Privacy screen, settings (language, text size, delete all data), i18n en/ar, catalogue, briefing, **history**, workspace (3D, image, machine, probe, freeze, calipers, help, submit), debrief. IndexedDB store v2. |
| `apps/desktop` | Windows shell (Electron). Not a workspace. `security.cjs`: no path traversal, **cancels every non-app request**, no navigation, no permissions. |
| `apps/android` | Capacitor project (generated android folder committed and hardened: **no permissions at all**, no backup, no cleartext, debugging off). Not a workspace. |
| `packages/sim-core`, `scoring`, `case-schema` | Pure TS: geometry/image/machine/measurement/session events; scoring; Zod case schemas. |
| `tools/validate-case`, `scripts/set-app-id.mjs`, `content/demo-case-001` | Content gate; app-id changer; synthetic **non-clinical** demo case (v6, EN + AR). |
| `docs/` | `blueprint/` (v1 original, **v2.2**), `ARCHITECTURE_PROPOSAL.md` (v2.2), `adr/0001–0007`, `BUILD_AND_RELEASE.md`, `LOCAL_STORAGE.md`, `SIGNING_AND_DISTRIBUTION.md`, `CONTENT_SOURCING_GUIDE.md`. Root: `README.md`, `ARCHITECTURE.md`, `CONTENT_GAPS.md`, `ARABIC_STRINGS_FOR_REVIEW.md`, `NPM_AUDIT_TRIAGE.md`. |

**Removed from `main` (kept on git branch `archive/registration-service`, never deployed):** `apps/registration-worker`, `packages/registration-schema`, registration screen/client/consent/receipt, release-config guard, operator guide, privacy-notice template, Worker docs.

**Git:** the repo has two local branches: `archive/registration-service` (snapshot of the state before the cleanup, Worker included) and `main` (orphan root, already the offline version, so `main`'s history has no Worker). **Nothing has been pushed anywhere.**

## 5. Test counts (clean `npm ci`)
| Suite | Before (3 Dec + History) | After |
|---|---|---|
| registration-schema | 11 | removed |
| scoring | 36 | 36 |
| sim-core | 69 | 69 |
| validate-case | 11 | 11 |
| app | 162 | **155** |
| registration-worker | 29 | removed |
| desktop shell | 9 | 9 |
| android | 10 | 10 |
| scripts | 3 | 3 |
| **Total** | **340** | **293** |

Why 340 → 293 (−47): −11 registration-schema and −29 Worker (code moved to the archive branch); app −7 net: removed 10 first-run registration tests (`app.test`), 4 Arabic registration-flow tests (`rtl.test`), 5 registration-client and 4 release-config tests, 3 install-id/profile store tests; added 7 notice/Privacy tests (`notice.test`), 5 release-gate tests (`release-gate.test`), 3 Arabic notice/Privacy tests (`rtl.test`), 4 store tests (empty start + 3 old-schema upgrade tests); 3 tests were rewritten one-for-one (opens directly; settings/delete; network isolation, still 10). Also (earlier in the session) +5 for the History screen.

## 6. Key behaviours and invariants (do not break; each has tests or a gate)
1. **Zero network.** `connect-src 'none'` (`apps/app/src/csp.ts`); Windows filter cancels every non-app request; Android declares no permissions; source-scan test over the app **and the bundled packages** with no exemptions, with a self-test proving the scanner fails on fetch/XHR/WebSocket/EventSource/etc.; no server/telemetry/Cloudflare dependency may be declared; `check-dist` scans built scripts. A mutation test was run: adding a `fetch()` (and a `WebSocket` in a package) made the test fail; reverted, it passed.
2. **No data collected; nothing identifies the user.** Delete-all is local (attempts, sessions, settings, notice flag; the app returns to first-launch state).
3. **Answer data is separated, not secret** (it ships in the app). 4. **Scores are personal feedback, never official;** attempts pin case, scoring-rules and simulator versions.
5. **Acquisition scoring:** full credit inside an accepted region, fading to zero at twice the tolerance; mirrored image = half credit; probe/preset 10% each; hint/reveal costs equal what was disclosed (validator checks).
6. **Debrief is rebuilt from storage** (attempt + session log + exact case version); scoring input is recomputed from saved pose/settings.
7. **One pose drives both the 3D view and the image;** square calibrated pixels (calipers measure true mm).
8. **Every accepted view is reproducible** with landmarks visible; every machine control is modelled or honestly "not modelled".
9. **RTL:** interface mirrors; scanner never mirrors; numbers/ids stay LTR; Arabic plurals; every message in both languages (compiler + test + release gate).
10. **Storage migrations are append-only** (never edit an old branch; add a new one; test with a real old-version database). v1→v2 drops the old `installId` and `profile` rows, keeps attempts/events/settings.
11. **Release gate G1–G9** (blueprint 18.1): typecheck+tests; content rules; notice wired; Privacy screen reachable; both languages (Arabic must contain Arabic letters); zero-network tests; built CSP `connect-src 'none'`; no network API in built scripts; shells allow nothing remote. `npm run build -w apps/app` runs the gate (`release-gate.mjs`), `tsc`, `vite build`, `check-dist.mjs`. **How it changed:** v2.1's R1–R3 (registration address, controller, contact) removed; R4 (one registration host) replaced; R7 changed; G3–G5 added.
12. **First-launch notice:** versioned flag `firstLaunchNoticeVersion` (`src/firstLaunchNotice.ts`); shown once; raise `FIRST_LAUNCH_NOTICE_VERSION` to re-show.

## 7. Lessons (bugs and traps found, including in the assistant's own work)
- Earlier: unreachable accepted view; mirror not detected; square-pixel distortion; acquisition credit decayed inside tolerance; help-loading effect cancelled itself; deleted lockfile → rollup pinned via root `overrides`.
- This session: a History test failed twice because the **test helper** (not the code) did not wait for the app to load → always ask "code or test?". `npm install --package-lock-only` **left stale workspace entries** (`apps/registration-*`) in the lockfile → prune manually, then `npm ci`. Vite's **modulePreload polyfill contains a `fetch()`** → disabled (`modulePreload: { polyfill: false }`). **`cut -c` breaks Arabic output** (bytes, not characters): print Arabic with Python. `freshStore()` pre-seeds the notice flag (queued first on the same IndexedDB) so non-notice tests open on the catalogue; use `freshStore({ noticeSeen: false })` to test the notice. The Cloudflare connector could write to D1 but its sandbox cannot fetch anything, so uploading a 64 KB bundled Worker was impractical (moot now).

## 8. NOT verified (say so in every report)
The 3D scene in a browser; the Windows installer; the Android APK **and that it starts without the INTERNET permission** (removed on 5 Dec; Capacitor should not need it, unconfirmed); that the app **opens directly with networking disabled on a real device** (required before calling the offline conversion complete); performance on low-end devices; the Arabic wording (notice, Privacy, History strings were written by the software team; the owner reviews them); the RTL screens by a person; any legal review of the "not a medical device" wording. No clinical content beyond the synthetic demo.

## 9. The 15-item request of session 2: results with evidence
| # | Item | Result |
|---|---|---|
| 1 | Remove registration from the app | **Done.** Screen, consent, notice, install id, receipt/consent fields, gate, client, release-config guard and tests removed; app opens directly. Test: `app.test` "opens directly on the cases" (no textbox/checkbox, fetch never called). |
| 2 | Settings + Privacy screen | **Done.** Settings: language, text size, Privacy, version, Delete all data. Privacy screen: no data collected, local storage, unencrypted + OS user separation, uninstall removes all, support contact TBD, not a medical device. Tests in `notice.test`, `rtl.test`, `app.test`. Two wording deviations from his notice text (profile → removed; saved images → captured images) are flagged in `ARABIC_STRINGS_FOR_REVIEW.md`. |
| 3 | CSP + network test | **Done.** `connect-src 'none'`; test asserts zero network APIs (no exemptions, app + packages); **mutation demonstration done** (fetch added → test failed; WebSocket in sim-core → failed; reverted → passes). |
| 4 | Remove Worker from main; archive branch | **Done.** `apps/registration-worker`, wrangler.toml, D1 refs, salt docs removed from `main`; preserved on `archive/registration-service`. |
| 5 | Blueprint v2.2 | **Done.** `docs/blueprint/…v2.2_offline.md`: section 0, 10.2, 11.2/11.6/11.7, 13, 15, 16–20, 22 updated; "honest limit" paragraph deleted; delivery claim "zero network requests"; release gate rewritten (18.1). Clinical/licensing/provenance sections untouched. v2.1 file removed from `main` (in the archive branch). |
| 6 | Update CONTENT_GAPS, HANDOFF_REPORT, proposal; renumber gate | **Done.** Gate renumbered G1–G9 with a v2.1→v2.2 table (blueprint 18.1, proposal §2, ARCHITECTURE invariant 16, BUILD_AND_RELEASE §6). |
| 7 | Full suite, typecheck, content gate, build, check:dist | **Done:** 0 type errors; **293 tests pass**; content gate OK; release build (gate + tsc + vite + check-dist) OK; `check-dist`: connect-src 'none', 3 built scripts with no network API. |
| 8 | No telemetry/analytics/crash/update/delete endpoint | **Done.** Dependency-name test forbids them; none exist. |
| 9 | Delete the D1 database via MCP | **Done.** Confirmed 0 user tables and 0 Worker scripts, then deleted; account lists 0 databases; GET on the old id fails. He may now revoke the connector. |
| 10 | npm audit triage; Arabic strings list | **Triage done, NOT fixed:** 7 vulns (2 critical `vitest`/`tinypool`, dev-only; high `vite` dev-only; high `zod` ships but low practical risk; 3 moderate dev-only); every fix is a major upgrade; a trial failed on a peer-dependency conflict; **criticals remain open release blockers** (`NPM_AUDIT_TRIAGE.md`). **Arabic list done:** `ARABIC_STRINGS_FOR_REVIEW.md` (38 new + 7 changed strings; no plural forms or tooltips among them; one error state). |
| 11 | Project clean | **Done** (see 13). Archive tar and the obsolete env file excluded from the package. |
| 12 | Append-only storage migration | **Done.** v1 branch untouched; new `from < 2` branch drops the old rows; 3 tests build a real v1 database and check attempts/events/settings survive and the old fields are gone. |
| 13 | "No leftovers" verifiable | **Done.** `grep -ri regist` run. Remaining matches are all one of: (a) documentation of the removal/history (ADR 0004 superseded, ADR 0007, blueprint 2.1 history/gate table, proposal, README, CONTENT_GAPS, this report); (b) negative assertions in tests (app, network-isolation, desktop security, store upgrade fixture); (c) unrelated words: control **registry**, Electron `registerSchemesAsPrivileged`, "no anatomy is **registered**", Android `InstrumentationRegistry`, npm **registry** URLs and `ansi-regex`-style package names in lockfiles; (d) **image registration** (blueprint/guide) and Play/Microsoft **store developer registration** (signing guide). `package.json` files and lockfile contain **0** Cloudflare/Wrangler/workerd/miniflare entries; no `wrangler*` file, no D1 id, no `RATE_LIMIT_SALT`, no workers.dev address remains in the repo (the restore command below no longer needs a URL). |
| 14 | Archive branch order | **Order used:** `git init` → committed the full pre-cleanup state to `archive/registration-service` **first** → then created `main` as an orphan root and committed the offline cleanup there. Before committing the archive: Worker directory had no `.dev.vars`/`.env*`/salt (the salt existed only as a wrangler secret); his contact address appeared in 0 staged files. **Not pushed** (waiting for item 15). Two stale Worker files edited earlier in the session were restored to their original content in the archive snapshot (it never mentions the deleted database). |
| 15 | Push conditions | **Waiting for his approval.** `.gitignore` and staged file list are shown in the chat; excludes `node_modules`, `dist`, `.env*` (except `.env.example`), `.dev.vars*`, `*.jks`, `*.keystore`, `keystore.properties`, `*.tar.gz`/`*.tgz`/`*.apk`/`*.aab`/`*.exe`. Do not push until he says so. |

Not possible here, and said plainly: "app opens directly to the catalogue with networking disabled on a real device" (no device in the sandbox). The offline conversion is therefore **tested but not confirmed**.

## 10. Next steps, in order
1. **Get his approval of the staged list, then push** (`archive/registration-service` first, then `main`) to `echoverse-project/echoverse` (private). The GitHub connector can create branches/push files; confirm the repo's default branch behaviour.
2. **Milestone 7 remainder:** (g) versioned scorers (keep old rule versions so old debriefs never change); (b) resume an unfinished attempt (`lastEventSeq`, `startSeq`, `deriveSessionFacts`); (e) credits screen (each case's `LICENSES.md`); (c) export/import of progress (Electron save dialog; Android needs a native file plugin; validate with `SessionEventList`); (f) accessibility pass (keyboard, focus order, contrast, screen-reader labels for non-3D tasks).
3. **Dependency security step** (blocker before release): coordinated vite 8 + vitest 5 + plugin-react upgrade, then zod 4 migration; require `npm audit --audit-level=high` clean in CI.
4. **Milestone 8:** CI-built packages on real devices with networking **off** (`docs/BUILD_AND_RELEASE.md` smoke test, including Android without INTERNET), performance and install-size budget, release candidate (lock app id; create and back up the Android key).
5. **Content (needs him + a clinician):** `docs/CONTENT_SOURCING_GUIDE.md`; build the offered case-builder command; first real case "normal kidney, long axis".
6. Later: reasoning rubric, more probes/modalities, Android motion-sensor probe, more languages.

## 11. Questions he still has to answer (ask them, numbered, at the end of your reply)
1. Approve the staged file list and `.gitignore` so the push can happen?
2. Public or private repository long-term (decides SignPath for Windows signing)?
3. Project-only support mailbox: created yet (it replaces "to be announced")?
4. Arabic review of `ARABIC_STRINGS_FOR_REVIEW.md` done (name, credentials, date)? Do the two wording deviations in the notice suit him?
5. Clinical reviewer named for any specialty?
6. Has the app been run on a real Windows PC and Android device with networking off (including without the INTERNET permission)?
7. OK to schedule the major dependency upgrade (vite 8 / vitest 5 / zod 4) before Milestone 8?

## 12. Package contents and how to restore
Files: `echoverse-codebase.tar.gz` (the whole repo including `.git` with both branches; no `node_modules`, no `dist`, no `.env*`), `HANDOFF_REPORT.md` (this file), `NEW_CHAT_PROMPT.md`, `ultrasound_simulator_project_blueprint_v2.2_offline.md`, `ultrasound_simulator_project_blueprint_v1_original.md`, `ARCHITECTURE_PROPOSAL_v2.2.md`, `ARABIC_STRINGS_FOR_REVIEW.md`, `NPM_AUDIT_TRIAGE.md`, `CONTENT_GAPS.md`. The same documents are inside the repo.

```
tar xzf echoverse-codebase.tar.gz && cd usim
git branch -a                        # expect: archive/registration-service and main
npm ci
npm run typecheck && npm test        # expect 293 passing, 0 type errors
npm run validate:content
npm run build -w apps/app            # expect: release gate OK, built, check-dist OK (no env vars needed)
```
If the numbers differ, say so before changing anything.

**Tooling quirks:** keep `package-lock.json` (root `overrides` pins `rollup` 4.59.0); `/bin/sh` has no brace expansion; app tests resolve paths from `process.cwd()` so run `npm test -w apps/app`; jsdom lacks `PointerEvent`/canvas (polyfilled in `apps/app/src/test/setup.ts`); Electron/Android SDK are not installed in the sandbox; print Arabic with Python, not `cut -c`; `apps/android/android` was generated with `npx cap add android` and hardened by hand (`npm run set-app-id` keeps it consistent).
