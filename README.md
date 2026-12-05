# EchoVerse: case-first ultrasound simulator (offline edition)

A free, educational ultrasound practice app for **Windows and Android**. After a one-time registration it runs **entirely offline**: cases, simulation, measurements, scoring and progress all live on the learner's device. English and Arabic (right-to-left). **Not a medical device. Not for diagnosis.**

Start here: `HANDOFF_REPORT.md` (full state and next steps). Product requirements: `docs/blueprint/` (v2.1). Design: `ARCHITECTURE.md`, `docs/ARCHITECTURE_PROPOSAL.md`, `docs/adr/`. Open questions and honest limits: `CONTENT_GAPS.md`.

## Status (Milestones 0–6 done)
**Works and is tested:** first-run registration (privacy notice, consent, three required fields), bilingual interface, local profile/progress, case catalogue, briefing, 3D placeholder patient, probe, live **synthetic** ultrasound image, machine controls, session log, freeze and save, calipers (distance, ellipse), **hints and reveals with costs shown first, case submission, local scoring from the recorded session, and a debrief** (your image next to the expert view). The registration service (Cloudflare Worker + D1), the Windows and Android shell configurations and their security tests.
**Not built yet:** attempt history screen and resume, progress export/import, "delete everything", accessibility audit, credits screen, more cases, Android motion-sensor probe (see `HANDOFF_REPORT.md` for the plan).
**Never run on a real device or in a browser by a person:** the 3D scene, the Windows installer, the Android APK, and the deployed registration service.

## Layout
| Path | What it is |
|---|---|
| `apps/app` | The learner app (React + TypeScript + three.js). Built once, packaged twice. |
| `apps/desktop` | Windows shell (Electron). Separate install. |
| `apps/android` | Android shell (Capacitor project, id `io.github.echoverse_project.ultrasound`). Separate install. |
| `apps/registration-worker` | The only server: Cloudflare Worker + D1, one write route, operator export and delete scripts. |
| `packages/sim-core` | Probe, image-plane geometry, phantom, synthetic image, machine, measurement maths, session events and facts. |
| `packages/scoring` | Pure, versioned, explainable scoring with structured feedback. |
| `packages/case-schema` | Typed case format: learner manifest, answer key, translations. |
| `packages/registration-schema` | Registration validation shared by the app form and the service. |
| `tools/validate-case` | Content gate. |
| `scripts/set-app-id.mjs` | Changes the application id and name everywhere. |
| `content/` | Case bundles compiled into the app. `demo-case-001` is synthetic, **not clinical**. |

## Everyday commands
```bash
npm ci
npm run typecheck && npm test            # every suite (see HANDOFF_REPORT.md for counts)
npm run validate:content
npm run build -w apps/app && npm run check:dist     # needs apps/app/.env.production.local (see apps/app/.env.example)
```
Running the app for development: `npm run dev -w apps/app` (no server needed; registration will say "no registration server set up" until you deploy one or set `VITE_REGISTRATION_URL`). Releasing: `docs/BUILD_AND_RELEASE.md`. Registration service: `docs/registration-worker.md`. Your responsibilities: `docs/OPERATOR_GUIDE.md`. Free signing and distribution: `docs/SIGNING_AND_DISTRIBUTION.md`. Getting content: `docs/CONTENT_SOURCING_GUIDE.md`.
