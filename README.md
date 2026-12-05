# EchoVerse: case-first ultrasound simulator (offline edition)

A free, educational ultrasound practice app for **Windows and Android**. It runs **entirely offline and makes zero network requests**: no registration, no sign-in, no data collected. Cases, simulation, measurements, scoring and progress all live on the learner's device. English and Arabic (right-to-left). **Not a medical device. Not for diagnosis.**

Start here: `HANDOFF_REPORT.md` (full state and next steps). Product requirements: `docs/blueprint/` (v2.2). Design: `ARCHITECTURE.md`, `docs/ARCHITECTURE_PROPOSAL.md`, `docs/adr/`. Open questions and honest limits: `CONTENT_GAPS.md`.

## Status (Milestones 0–6 and 7a done; offline conversion done)
**Works and is tested:** first-launch notice and Privacy screen, bilingual interface, local progress and **attempt history with reopenable debriefs**, case catalogue, briefing, 3D placeholder patient, probe, live **synthetic** ultrasound image, machine controls, session log, freeze and save, calipers (distance, ellipse), **hints and reveals with costs shown first, case submission, local scoring from the recorded session, and a debrief** (your image next to the expert view). The Windows and Android shell configurations and their security tests; a release gate that refuses to ship without the notice, the Privacy screen (English and Arabic) and the zero-network tests.
**Not built yet:** resume of an unfinished attempt, versioned scorers, progress export/import, accessibility audit, credits screen, more cases, Android motion-sensor probe (see `HANDOFF_REPORT.md` for the plan).
**Never run on a real device or in a browser by a person:** the 3D scene, the Windows installer, the Android APK, and that the app opens with networking disabled on a real device.

## Licence
Source code: **Apache-2.0** (`LICENSE`, `NOTICE`). Case content authored by the project (`content/`): **CC BY 4.0** (`content/LICENSE`) unless a case's own `LICENSES.md` says otherwise. Third-party material keeps its own licence and is recorded per case.

## Layout
| Path | What it is |
|---|---|
| `apps/app` | The learner app (React + TypeScript + three.js). Built once, packaged twice. |
| `apps/desktop` | Windows shell (Electron). Separate install. |
| `apps/android` | Android shell (Capacitor project, id `io.github.echoverse_project.ultrasound`). Separate install. |
| `packages/sim-core` | Probe, image-plane geometry, phantom, synthetic image, machine, measurement maths, session events and facts. |
| `packages/scoring` | Pure, versioned, explainable scoring with structured feedback. |
| `packages/case-schema` | Typed case format: learner manifest, answer key, translations. |
| `tools/validate-case` | Content gate. |
| `scripts/set-app-id.mjs` | Changes the application id and name everywhere. |
| `content/` | Case bundles compiled into the app. `demo-case-001` is synthetic, **not clinical**. |

## Everyday commands
```bash
npm ci
npm run typecheck && npm test            # every suite (see HANDOFF_REPORT.md for counts)
npm run validate:content
npm run build -w apps/app                           # runs the release gate, then tsc, vite and the dist check; needs no server address or contact details
```
Running the app for development: `npm run dev -w apps/app` (no server exists or is needed). Releasing: `docs/BUILD_AND_RELEASE.md`. Free signing and distribution: `docs/SIGNING_AND_DISTRIBUTION.md`. Getting content: `docs/CONTENT_SOURCING_GUIDE.md`.
