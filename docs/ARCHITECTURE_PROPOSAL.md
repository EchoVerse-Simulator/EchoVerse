# EchoVerse: Architecture Proposal v2.3 (offline edition, zero network, as built and published)

Replaces v2.2. It records the state after Milestone 6, Milestone 7a, the offline conversion, the first GitHub push (5 Dec 2026), the account rename and the open-source research (6 Dec 2026), the platform fixes and credits screen (7 Dec), versioned scorers and resume (8 Dec 2026), and progress export/import (10 Dec 2026).

## 1. Decisions
| Area | Choice | Why |
|---|---|---|
| Product | **EchoVerse**: free, open-source, fully offline learner app for Windows and Android; no web version | Owner's decision |
| Repository | Public: `github.com/EchoVerse-Simulator/EchoVerse` (`main`; `archive/registration-service` is history only) | Needed for open-source distribution and possible free signing |
| Anonymity | Owner's identity must never appear in files, history, commits, releases or contact points. Commits use the project account's GitHub no-reply address | Owner's requirement |
| Licences | Apache-2.0 code; CC BY 4.0 for own content; third-party assets keep and credit their own | Permissive, store-friendly, owner chose |
| Application id | `io.github.echoverse_simulator.ultrasound` (changeable until the release candidate, then locked) | Follows the account name; underscores because hyphens are invalid |
| UI and 3D | One React + TypeScript SPA (Vite), three.js on WebGL2 | One codebase for both platforms |
| Shells | Electron + NSIS installer (Windows) / Capacitor (Android) | Bundled Chromium; system WebView |
| Languages | English main, Arabic second, real RTL; scanner never mirrors; typed message tables | Owner's decision |
| Local data | IndexedDB v2 behind `LocalStore`; **migrations append-only** | No server; exit plan to SQLite |
| Content | Compiled into each release; learner manifests separate from answer keys | No server |
| Scoring | Pure, versioned TypeScript (`SCORERS` registry; each submitted attempt saves its full score so a debrief never changes); structured feedback codes | Explainable, translatable, stable over time |
| Attempt continuity | An unfinished attempt is continued by replaying its recorded session, only with the same case, simulator and a known scoring-rules version; choices so far are saved as a draft | Learners are interrupted; versions must never mix inside one attempt |
| **Network** | **None.** `connect-src 'none'`; Windows filter cancels non-app requests; Android declares no permissions; source scan and built-script scan | Owner's decision |
| **Image fidelity** | Synthetic phantom today. New tier **"derived from CT (educational approximation)"** behind `ImageSource`, proven first on one organ (ADR 0009) | Fills the 3D-body gap without licensing clinical clips |
| **Reuse** | Permissive code adapted with notices; GPL/unlicensed/NC/ND never; network, camera, pairing code never (ADR 0008) | Licence safety, invariants |
| Release gate | G1-G9 (blueprint 18.1) plus **G10 dependency security** (passes since the 6 Dec upgrade; enforced in CI) | Cannot ship with high/critical findings |
| CI | `ci.yml` on every push: typecheck, tests, content gate, build, check-dist, audits; unsigned Windows installer and debug APK as artifacts | Owner builds on GitHub Actions |

## 2. Open-source findings in one paragraph
See `docs/SOURCE_REGISTER.md`. The closest project is Insonate (MIT, TypeScript, CT-derived, bilingual, offline). It confirms the approach is feasible in our stack but cannot be dropped in: it uses the camera, a service worker and `fetch()`. Real-ultrasound data remains the gap. TotalSegmentator (CC BY 4.0, confirmed on the Zenodo record on 7 Dec) supplies labelled CT. TRUSTED supplies real kidney ultrasound but its licence is unverified.

## 3. Learner journey (all local)
(First launch: notice, OK) then catalogue, briefing, clinical briefing, workspace (probe, preset, scan, freeze, calipers, save/record, help with costs shown first, finish and submit), debrief. History lists every attempt, reopens debriefs (which never change) and continues unfinished attempts. Settings: language, text size, Privacy, version, delete all data.

## 4. Milestones
| # | Milestone | Status |
|---|---|---|
| 0-6 | Schema, scoring, validator, 3D patient, probe, image, machine, calipers, hints, submission, debrief, English + Arabic | done |
| offline conversion | Registration cancelled; notice, Privacy screen, zero-network proof, release gate | done and tested; **not verified on a device** |
| 7a | Attempt history | done |
| publish | Anonymous public repo, licences, id rename | **done** (6 Dec) |
| docs | Source Register, ADR 0008/0009, v2.3 amendments | **done** (6 Dec) |
| deps | vite 8, vitest 5, zod 4, Electron 45, electron-builder 26; G10 enforced in CI | **done** (CI green per owner; installer not run by a person) |
| fix | Windows uninstall deletes app data (config + test); Arabic approval of the four re-worded strings recorded | **done** (session 4; uninstall behaviour not yet run on a PC) |
| fix | Blank screens on Android (3D scene) and Windows (shell file loading) found and fixed; on-screen error screen; real-scene tests; Electron smoke test | **done** (7 Dec; owner reports both apps then ran on a real phone and a real PC) |
| 7c | Credits and licences screen; build stops on a disallowed licence or an uncredited content asset | **done** (7 Dec) |
| 7d | Release workflow (`release.yml`, draft release with SHA-256 checksums) and CI `desktop-smoke` job | in the repository (added by the owner 7 Dec); CI green; **`release.yml` has never run** (runs on a `v*` tag) |
| 7b | Versioned scorers: registry, saved score snapshot, old attempts rescored only with their own rules or shown as saved totals | **done** (8 Dec) |
| 7e | Resume of an unfinished attempt from History (replay, draft, log continued from the last pose) | **done** (8 Dec; not yet run on a device) |
| fix | Flaky desktop smoke test (looked before the app had drawn); the crash screen now fails it; recorder keeps recording after 24 hours | **done** (8 Dec) |
| 7f | Progress export/import: one validated file, all-or-nothing load, never overwrites; Windows dialogs, Android text route; real-shell test | **done** (10 Dec; not run on a device) |
| next | Rest of Milestone 7 (accessibility pass, support-contact text); CT-derived spike (licence confirmed 7 Dec); Milestone 8 incl. Capacitor 7 to 8 and **all device tests together, networking off** (delayed by owner) | planned |

## 5. What I need from the owner
See `HANDOFF_REPORT.md` section 12.
