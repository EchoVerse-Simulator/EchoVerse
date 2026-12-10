# EchoVerse: case-first ultrasound simulator (offline edition)

A free, educational ultrasound practice app for **Windows and Android**. It runs **entirely offline and makes zero network requests**: no registration, no sign-in, no data collected. Cases, simulation, measurements, scoring and progress all live on the learner's device. English and Arabic (right-to-left). **Not a medical device. Not for diagnosis.**

Start here: `HANDOFF_REPORT.md` (full state and next steps). Product requirements: `docs/blueprint/` (v2.2 plus `V2_3_AMENDMENTS.md`, which wins on conflicts). Design: `ARCHITECTURE.md`, `docs/ARCHITECTURE_PROPOSAL.md` (v2.3), `docs/adr/`. Open-source projects and data we examined: `docs/SOURCE_REGISTER.md`. Open questions and honest limits: `CONTENT_GAPS.md`.

## Status (Milestones 0-6, 7a, versioned scorers, resume, progress export/import and the credits screen done; offline conversion done)
**Works and is tested (407 tests):** first-launch notice and Privacy screen, bilingual interface, local progress and attempt history with reopenable debriefs that never change after submission (each attempt saves its score; scorers are versioned) and unfinished attempts that can be continued, saving and loading progress as one file (on Android as text to copy), case catalogue, briefing, 3D placeholder patient, probe, live **synthetic** ultrasound image, machine controls, session log, freeze and save, calipers, hints and reveals with costs shown first, case submission, local scoring, debrief. Windows and Android shell configurations with security tests. A release gate that refuses to ship without the notice, the Privacy screen (English and Arabic) and the zero-network tests.
**Not built yet:** accessibility pass, support-contact text, CT-derived image source, more cases.
**Seen on real devices (owner-reported, 7 Dec):** the Windows installer and the Android APK opened and ran the simulator, including the 3D scene, after two blank-screen bugs were found and fixed. Not yet confirmed on a device: use with networking off, Windows uninstall, Arabic layout by a person.
**Dependency security:** `npm audit --audit-level=high` is clean in all three places (gate G10); 11 moderate findings remain in the Windows installer's build tooling and do not ship in the app (see `NPM_AUDIT_TRIAGE.md`).

## Licence
Source code: **Apache-2.0** (`LICENSE`, `NOTICE`). Case content authored by the project (`content/`): **CC BY 4.0** (`content/LICENSE`) unless a case's own `LICENSES.md` says otherwise. Third-party material keeps its own licence and is recorded per case. Copyright holder: "EchoVerse contributors".

## Layout
| Path | What it is |
|---|---|
| `apps/app` | The learner app (React + TypeScript + three.js). Built once, packaged twice. |
| `apps/desktop` | Windows shell (Electron). Separate install. |
| `apps/android` | Android shell (Capacitor project, id `io.github.echoverse_simulator.ultrasound`). Separate install. |
| `packages/sim-core` | Probe, image-plane geometry, phantom, synthetic image, machine, measurement maths, session events and facts. |
| `packages/scoring` | Pure, versioned, explainable scoring with structured feedback. |
| `packages/case-schema` | Typed case format: learner manifest, answer key, translations. |
| `tools/validate-case` | Content gate. |
| `scripts/set-app-id.mjs` | Changes the application id and name everywhere. |
| `content/` | Case bundles compiled into the app. `demo-case-001` is synthetic, **not clinical**. |

## Everyday commands
```bash
npm ci
npm run typecheck && npm test            # every suite (407 tests)
npm run validate:content
npm run build -w apps/app                # runs the release gate, then tsc, vite and the dist check
```
Development: `npm run dev -w apps/app` (no server exists or is needed). Releasing: `docs/BUILD_AND_RELEASE.md`. Signing and distribution: `docs/SIGNING_AND_DISTRIBUTION.md`. Getting content: `docs/CONTENT_SOURCING_GUIDE.md`.

## Branches
`main` is the offline edition. `archive/registration-service` is a frozen snapshot of an earlier design that had a registration service. It is kept for history only, its CI is expected to fail one old test, and **nothing may ever be deployed from it**.
