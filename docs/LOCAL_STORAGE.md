# On-device data (IndexedDB database `usim-local`, version 1)

| Store | Key | Holds |
|---|---|---|
| `meta` | `key` | `installId` (random UUID created before the first registration attempt) and `profile` (name, university name, university number, registration id, consent version, time) |
| `attempts` | `id` | `caseId`, `caseVersion`, `scoringRulesVersion`, `simVersion`, `startedAt`, `status` (`in_progress` / `submitted` / `abandoned`), and later `submittedAt`, `score` |
| `events` | `[attemptId, seq]` | The recorded session: `workspace_opened`, `probe_selected`, `preset_selected`, `setting_changed`, `probe_pose_changed` (delta-compressed), `image_frozen`, `image_unfrozen`, `image_captured`, `measurement_recorded`. Schema: `packages/sim-core/src/events.ts` |

- Saved images are not stored as pixels: a capture is its pose, machine settings and simulator version, and can be re-rendered.
- **Nothing here is uploaded.** Only the registration record leaves the device, once.
- **Delete my progress** (Settings) clears `attempts` and `events` and keeps the profile. `deleteEverything` also clears `meta`; the next launch asks to register again.
- **Upgrades:** raise `DB_VERSION` in `apps/app/src/store/idb.ts` and add an `upgrade` branch that keeps existing data. Never delete stores in an upgrade.
- **Not encrypted by the app.** It is protected only by the operating system's user separation.
