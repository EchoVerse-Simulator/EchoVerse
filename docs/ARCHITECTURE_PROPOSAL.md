# EchoVerse: Architecture Proposal v2.1 (offline edition, as built)

Replaces the first proposal and v2. It records what exists after Milestone 6 and the decisions taken since the offline pivot.

## 1. Decisions
| Area | Choice | Why |
|---|---|---|
| Product | **EchoVerse**: free, open-source, fully offline learner app for Windows and Android; no web version | Your decision |
| Application id | `io.github.echoverse_project.ultrasound` (change with `npm run set-app-id` before release) | Convention when you own no domain |
| UI and 3D | One React + TypeScript SPA (Vite), three.js on WebGL2 | One codebase for both platforms |
| Windows / Android shells | Electron + NSIS installer / Capacitor | Bundled Chromium (offline install) / system WebView |
| Languages | English main, Arabic second, real RTL; scanner never mirrors; typed message tables; Arabic plurals | Your decision |
| Local data | IndexedDB behind a `LocalStore` interface (profile, attempts, session log, language) | No server; exit plan to SQLite |
| Content | Compiled into each release; learner manifests (with optional Arabic) separate from answer keys loaded on demand | No server; honest that it is not secret |
| Scoring | Pure, versioned TypeScript, local; structured feedback codes; disclosed costs equal applied costs | Explainable and translatable |
| Registration | One-time, mandatory, consented. **Cloudflare Worker + D1 (free, no card)**; one write route; 2-year retention enforced by a daily purge | The only network use |
| Network control | CSP + Windows request filter + source-scan test + release gate | Makes "only registration goes online" checkable |
| Release safety | A release build refuses to build without registration URL, controller name and privacy contact | No placeholders reach users |

## 2. Registration contract
`POST {VITE_REGISTRATION_URL}` JSON: `installId` (UUID made on the device before the first attempt), `fullName`, `universityName`, `universityNumber`, `consentAccepted: true`, `consentVersion`, `platform`, `appVersion`. Replies: `201` created / `200` updated `{registrationId}`; `400` field **codes** only (values never echoed); `413` over 4 KB; `415`; `429` + `Retry-After`; `503`; `500`. Same `installId` = same record. No read endpoints. Validation is shared with the form (`packages/registration-schema`).

## 3. Learner journey (all local)
Registration gate (once) → catalogue (progress) → briefing → clinical briefing → workspace: choose probe and preset → scan → freeze → calipers → save/record → **help (costs shown first)** → **finish and submit (pick the judged image, findings, diagnosis)** → **debrief** (score by area, what to improve, measurement table, your image beside the expert view, findings, diagnosis, explanation, help used). Settings: language, who you are, "delete my progress".

## 4. Local data
Profile, settings, attempts (pinned to case, scoring-rules and simulator versions; result snapshot) and the session log (`docs/LOCAL_STORAGE.md`). A saved image is its pose + machine settings (re-rendered). The debrief is rebuilt from attempt + log + case version.

## 5. Milestones
| # | Milestone | Status |
|---|---|---|
| 0–1 | Schema, scoring, validator, demo case | done |
| 2 | Registration gate, local profile/store, catalogue, briefing | done |
| 3–4 | 3D patient, probe, image, machine controls, session log | done |
| 5 | Freeze, save, calipers, measurement recording | done |
| 6 | Hints/reveals, submission, local scoring, debrief | **done** |
| (extra) | English + Arabic RTL; EchoVerse identity; Cloudflare registration; operator, signing and content guides | **done** |
| 7 | Attempt history and review, resume, export/import, delete-everything, credits screen, accessibility pass | next |
| 8 | Device smoke tests, performance and size budget, release candidate (signing route chosen) | planned |
| 9+ | Reviewed clinical cases (needs a clinician), case-builder tool, more probes/modalities, Android sensors, more languages | after content exists |

## 6. What I need from you
Deploy the Worker and give me the address; decide the contact email; confirm the app id; choose signing routes; find a clinical reviewer (guide: `docs/CONTENT_SOURCING_GUIDE.md`); get the Arabic reviewed. See `CONTENT_GAPS.md`.
