# Architecture

```
 ┌───────────────────────────── the learner's device (Windows or Android) ─────────────────────────────┐
 │  Shell: Electron (Windows) / Capacitor WebView (Android)  — serves the app from local files          │
 │   └─ apps/app (React SPA)         NO NETWORK: connect-src 'none', no INTERNET permission              │
 │        ├─ first-launch notice (once) · Privacy screen · settings (language, text size, delete all)   │
 │        ├─ catalogue / briefing / history                                                              │
 │        ├─ workspace: 3D scene · image viewport · machine · probe · freeze · calipers · recorder       │
 │        ├─ content (compiled in): learner manifests (+ answer keys loaded only at submission)         │
 │        └─ LocalStore (IndexedDB v2): attempts · session log · settings                               │
 └────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
        (no server of any kind; the old registration service lives only on branch archive/registration-service)
```

**Shared code:** `sim-core` (geometry, image, machine, measurement, event schema, session facts), `scoring`, `case-schema`. The app computes everything locally.

## Invariants (each is enforced by a test or a build gate unless marked)
1. **Zero network.** The app makes no network requests at all. Enforced: page policy `connect-src 'none'`; the Windows shell cancels every non-app request; the Android manifest declares no permissions; a source-scanning test (app + bundled packages, no exemptions, with a self-test that proves it can fail) plus a no-server/telemetry-dependency test; `check-dist` scans the built scripts.
2. **No data is collected, and nothing identifies the user.** No registration, profile or installation id (the v2 storage upgrade removes old ones). A one-time informational notice and an always-reachable Privacy screen say so, in both languages; "Delete all data on this device" is local only.
3. **Grading data is separated, not secret.** Learner manifests contain no answer-key fields (validator + test); answer keys are loaded only on request. Both ship in the app, so this is a teaching convenience, **not** a security boundary.
4. **Scores are personal feedback, not official grades.** Scoring is pure and versioned (`SCORERS` registry in `packages/scoring`: a released version is never edited; a pinned test fails if its output changes); every attempt records its case, scoring-rules and simulator versions.
5. **Acquisition is graded against a set of acceptable views plus landmarks,** never one coordinate; marker orientation is detected; probe and preset choice are graded from data the learner interface never sees.
6. **The 3D view and the image come from one pose** (`sim-core`); a test proves the drawn fan lies on the simulated image plane. Image pixels are square and calibrated: calipers measure true millimetres.
7. **Every accepted view must be physically reproducible in the simulator** with its landmarks visible (tested against the demo case).
8. **Every machine control is modelled or honestly says it is not** (registry + test that modelled controls really change the image).
9. **Content honesty.** Every case declares its fidelity and review status; unreviewed content is labelled and hidden from release builds; "approved" requires reviewers and dates.
10. **The session log is local, append-only, contiguous and schema-validated.** It is for review and replay, never uploaded.
11. **Storage migrations are append-only.** Never edit an old migration branch; add a new one that keeps the learner's data; every upgrade has a test that upgrades a real old-version database. (This number was the registration Worker's invariant in v2.1; the Worker no longer exists on `main`.)
12. **Shell hardening:** no navigation away, no pop-ups, no permissions, no path traversal; Android declares no permissions, no backup, no cleartext.
13. **Scoring is explained, not hard-worded.** Feedback is a code plus parameters; each language words it. Acquisition gives full credit anywhere inside an accepted region and fades to zero at twice the tolerance; probe and preset choice, hints and reveals cost exactly what the case disclosed to the learner before they used them (disclosure and grading are checked equal by the validator).
14. **A debrief shows the score saved at submission and never changes.** Each submitted attempt stores the scorer's full output (`result.snapshot`); the debrief shows it and never scores again, so a later change to rules, geometry or anatomy cannot alter it or make it disagree with History. An attempt from before snapshots was scored again only with the scorer of its own rules version and only if the totals match the saved ones; otherwise the saved totals are shown and the screen says the detail cannot be rebuilt. The recorded session and the exact case version still supply the images, measurements and help shown. At submission, scoring input is recomputed from the saved pose and settings, never taken from the screen.
15. **Right-to-left done properly:** the interface mirrors; the scanner never does; numbers and ids stay left-to-right; plural forms follow each language; every message exists in both languages (compiler + test).
16. **Release gate (blueprint 18.1, G1–G9).** The build refuses to ship without: the first-launch notice (G3), the Privacy screen (G4), both in English and real Arabic (G5), the zero-network tests passing (G6), policy `connect-src 'none'` (G7), no network API in the built scripts (G8), and shells with no remote access (G9); plus typecheck/tests (G1) and content rules (G2). The old registration-address / controller / contact requirements are gone.
17. **An unfinished attempt can be continued** (`apps/app/src/resume.ts`) only with the same case version, the same simulator version and a registered scorer for its scoring rules; the workspace is rebuilt by replaying the recorded session; the log carries on with the next `seq` and from the last recorded pose (otherwise a move back to the start position would never be recorded); the learner's choices so far are kept as a draft that cannot touch a submitted attempt; scoring uses the rules the attempt was started under. A submission that was logged but never written is finished from the log and the draft.
