# Architecture

```
 ┌───────────────────────────── the learner's device (Windows or Android) ─────────────────────────────┐
 │  Shell: Electron (Windows) / Capacitor WebView (Android)  — serves the app from local files          │
 │   └─ apps/app (React SPA)                                                                            │
 │        ├─ registration gate ──────────────────────────────────────────┐  (the ONLY network use)     │
 │        ├─ catalogue / briefing / settings                              │                             │
 │        ├─ workspace: 3D scene · image viewport · machine · probe       │                             │
 │        │             freeze · calipers · session recorder              │                             │
 │        ├─ content (compiled in): learner manifests (+ answer keys loaded only at submission)         │
 │        └─ LocalStore (IndexedDB): profile · attempts · session log     │                             │
 └────────────────────────────────────────────────────────────────────────┼─────────────────────────────┘
                                                                          ▼  HTTPS, once
                                            registration Worker (Cloudflare) ── D1 database ── CSV export / delete (operator scripts)
```

**Shared code:** `sim-core` (geometry, image, machine, measurement, event schema, session facts), `scoring`, `case-schema`, `registration-schema`. The app computes everything locally; the Worker only validates and stores one record per installation.

## Invariants (each is enforced by a test or a build gate unless marked)
1. **Network isolation.** The app makes exactly one kind of request: the one-time registration. Enforced three ways: the page Content-Security-Policy (`connect-src` = itself + the registration origin), the Windows shell's independent request filter, and a source-scanning test that fails on any other network API or hard-coded address. `npm run check:dist` verifies the built policy.
2. **Registration is a gate, not a security control.** The app does not open until registration succeeds once; retries reuse one installation id so the server never duplicates. A determined technical user can bypass it (documented).
3. **Grading data is separated, not secret.** Learner manifests contain no answer-key fields (validator + test); answer keys are loaded only on request. Both ship in the app, so this is a teaching convenience, **not** a security boundary.
4. **Scores are personal feedback, not official grades.** Scoring is pure and versioned; every attempt records its case, scoring-rules and simulator versions.
5. **Acquisition is graded against a set of acceptable views plus landmarks,** never one coordinate; marker orientation is detected; probe and preset choice are graded from data the learner interface never sees.
6. **The 3D view and the image come from one pose** (`sim-core`); a test proves the drawn fan lies on the simulated image plane. Image pixels are square and calibrated: calipers measure true millimetres.
7. **Every accepted view must be physically reproducible in the simulator** with its landmarks visible (tested against the demo case).
8. **Every machine control is modelled or honestly says it is not** (registry + test that modelled controls really change the image).
9. **Content honesty.** Every case declares its fidelity and review status; unreviewed content is labelled and hidden from release builds; "approved" requires reviewers and dates.
10. **The session log is local, append-only, contiguous and schema-validated.** It is for review and replay, never uploaded.
11. **Registration Worker:** one write route, no read routes, strict validation, 4 KB bodies, hashed-address rate limiting, no personal data in responses or logs, a daily purge that enforces the 2-year retention (capped in code), spreadsheet-safe export.
12. **Shell hardening:** no navigation away, no pop-ups, no permissions, no path traversal; Android requests only INTERNET, no backup, no cleartext.
13. **Scoring is explained, not hard-worded.** Feedback is a code plus parameters; each language words it. Acquisition gives full credit anywhere inside an accepted region and fades to zero at twice the tolerance; probe and preset choice, hints and reveals cost exactly what the case disclosed to the learner before they used them (disclosure and grading are checked equal by the validator).
14. **A debrief is rebuilt from what is stored** (attempt record + recorded session + the exact case version), so there is one way to make it and old attempts can be reopened. Scoring input is recomputed from the saved pose and settings, never taken from the screen.
15. **Right-to-left done properly:** the interface mirrors; the scanner never does; numbers and ids stay left-to-right; plural forms follow each language; every message exists in both languages (compiler + test).
16. **A release build refuses to build** without the registration address, controller name and privacy contact, so placeholder text can never reach real users.
