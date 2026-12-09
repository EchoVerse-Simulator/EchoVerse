# On-device data (IndexedDB database `usim-local`, version 2)

| Store | Key | Holds |
|---|---|---|
| `meta` | `key` | Settings only, as `setting:<name>`: `language`, `textSize`, `firstLaunchNoticeVersion` |
| `attempts` | `id` | `caseId`, `caseVersion`, `scoringRulesVersion`, `simVersion`, `startedAt`, `status` (`in_progress` / `submitted` / `abandoned`), and later `submittedAt`, `score`, `result` (since 8 Dec 2026 `result.snapshot` keeps the scorer's full output, so a debrief never changes; optional, so no schema change); while unfinished, `draft` keeps the findings, diagnosis and image chosen so far, so the attempt can be continued from History |
| `events` | `[attemptId, seq]` | The recorded session (14 event types): `workspace_opened`, `probe_selected`, `preset_selected`, `setting_changed`, `probe_pose_changed` (delta-compressed), `image_frozen`, `image_unfrozen`, `image_captured`, `hint_used`, `landmark_revealed`, `target_view_revealed`, `answer_revealed`, `case_submitted`, `measurement_recorded`. Schema: `packages/sim-core/src/events.ts` |

- There is **no profile, no installation identifier and no registration data**. The app collects nothing.
- **Continuing an unfinished attempt** (History) replays its events. New events carry on the numbering (`seq`) and the probe-position deltas from the last recorded pose; `tMs` counts from the start of each sitting and is capped at 24 hours. `saveDraft` writes `draft` only while the attempt is `in_progress`.
- Saved images are not stored as pixels: a capture is its pose, machine settings and simulator version, and can be re-rendered.
- **Nothing here is uploaded.** The app makes no network connections.
- **Delete all data on this device** (Settings, with confirmation) calls `deleteEverything`: it clears attempts, events and every setting, so the next launch is a first launch (the notice is shown again). `deleteProgress` (attempts and events only, keeps settings) exists in the store for future use.
- **Upgrades are append-only.** To change the schema, raise `DB_VERSION` in `apps/app/src/store/idb.ts` and ADD a new `if (from < N)` branch. Never edit an old branch, never delete a store that holds learner data. Every upgrade needs a test that builds a database at the old version, upgrades it, and checks nothing was lost (see `store.test.ts`).
  - **v1 → v2 (offline edition):** removes the `installId` and `profile` rows left by the registration edition (name, university, receipt, consent version). Attempts, events and settings are untouched.
- **Not encrypted by the app.** It is protected only by the operating system's user separation.
