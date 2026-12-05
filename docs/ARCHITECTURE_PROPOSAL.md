# EchoVerse: Architecture Proposal v2.2 (offline edition, zero network, as built)

Replaces v2.1. It records what exists after Milestone 6, Milestone 7a (attempt history) and the decision of 5 Dec 2026 to cancel registration.

## 1. Decisions
| Area | Choice | Why |
|---|---|---|
| Product | **EchoVerse**: free, open-source (decision on public/private still open), fully offline learner app for Windows and Android; no web version | Your decision |
| Application id | `io.github.echoverse_project.ultrasound` (approved; changeable until the first store upload, locked at release candidate) | Hyphens are invalid in Android ids; underscore is the convention |
| UI and 3D | One React + TypeScript SPA (Vite), three.js on WebGL2 | One codebase for both platforms |
| Windows / Android shells | Electron + NSIS installer / Capacitor | Bundled Chromium (offline install) / system WebView |
| Languages | English main, Arabic second, real RTL; scanner never mirrors; typed message tables; Arabic plurals | Your decision |
| Local data | IndexedDB (v2) behind a `LocalStore` interface: attempts, session log, settings. **Migrations are append-only** | No server; exit plan to SQLite |
| Content | Compiled into each release; learner manifests (with optional Arabic) separate from answer keys loaded on demand | No server; honest that it is not secret |
| Scoring | Pure, versioned TypeScript, local; structured feedback codes; disclosed costs equal applied costs | Explainable and translatable |
| **Network** | **None.** Policy `connect-src 'none'`; Windows request filter cancels every non-app request; Android declares no permissions; source-scan test with self-test; built-script scan | Your decision of 5 Dec 2026: registration cancelled, zero network requests |
| **First run** | One-time dismissible informational notice (versioned flag, one OK button, no checkbox) + Privacy screen in Settings; the app opens directly on the catalogue | Honest, non-blocking |
| **Release gate** | Explicit gates G1–G9 (blueprint 18.1), run by `npm run build -w apps/app` | Cannot ship without notice, Privacy screen (both languages) and a passing zero-network test |
| Support contact | **TBD**, shown as such on the Privacy screen | A project-only mailbox is not created yet |
| Removed | Registration screen, consent, installation id, profile, receipt, registration Worker, registration schema, D1, salt docs, operator guide, privacy-notice template | Archived on branch `archive/registration-service` |

## 2. Release gate (G1–G9; changed twice, see blueprint 18.1)
G1 typecheck + all tests · G2 content validator, unreviewed content hidden · G3 first-launch notice wired and versioned · G4 Privacy screen reachable from Settings · G5 notice and Privacy strings in English and real Arabic · G6 zero-network tests pass · G7 built page policy `connect-src 'none'` · G8 no network API in built scripts · G9 shells allow nothing remote and Android has no permissions. Removed from v2.1: registration address, controller name, privacy contact, and "policy allows one registration host".

## 3. Learner journey (all local)
(First launch only: notice → OK) → catalogue (progress) → briefing → clinical briefing → workspace: choose probe and preset → scan → freeze → calipers → save/record → help (costs shown first) → finish and submit → **debrief**. **History** lists every attempt on the device (newest first) and reopens any submitted debrief, rebuilt from storage. Settings: language, text size, Privacy, version, **Delete all data on this device**.

## 4. Local data
Settings, attempts (pinned to case, scoring-rules and simulator versions; result snapshot) and the session log (`docs/LOCAL_STORAGE.md`). A saved image is its pose + machine settings (re-rendered). The debrief is rebuilt from attempt + log + case version. The v2 upgrade drops the old profile and installation id and keeps everything else.

## 5. Milestones
| # | Milestone | Status |
|---|---|---|
| 0–1 | Schema, scoring, validator, demo case | done |
| 2 | Catalogue, briefing, local store | done (registration gate removed on 5 Dec) |
| 3–4 | 3D patient, probe, image, machine controls, session log | done |
| 5 | Freeze, save, calipers, measurement recording | done |
| 6 | Hints/reveals, submission, local scoring, debrief | done |
| (extra) | English + Arabic RTL; EchoVerse identity; signing and content guides | done |
| **offline conversion** | Registration cancelled; notice, Privacy screen, zero-network proof, new release gate, append-only storage upgrade | **done and tested; not yet verified on a device** |
| 7a | Attempt history with reopenable debriefs | **done** |
| 7 rest | Versioned scorers, resume, credits screen, export/import, accessibility pass | next |
| 8 | Device smoke tests with networking off, performance and size budget, release candidate (id locked, signing chosen) | planned |
| 9+ | Reviewed clinical cases (needs a named clinical reviewer), case-builder tool, more probes/modalities, Android sensors, more languages | after content exists |

## 6. What I need from you
Create the project mailbox (or keep the contact TBD); review the Arabic strings (list provided); decide public vs private repository (decides SignPath); name a clinical reviewer per specialty (guide: `docs/CONTENT_SOURCING_GUIDE.md`); test on real devices with networking off; view the staged file list before the first push. See `CONTENT_GAPS.md`.
