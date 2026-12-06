# npm audit triage (updated 6 December 2026)

## Result after the dependency upgrade (this change)
| Scope | Before | After |
|---|---|---|
| Root workspaces (app, packages, tools) | 7 (2 critical, 2 high, 3 moderate) | **0** |
| `apps/android` (own lockfile) | 1 high (`tar`, in Capacitor's CLI, build-time) | **0** |
| `apps/desktop` (had **no lockfile**, so was never audited or pinned) | 24 (1 critical, 12 high, 11 moderate) with the old Electron 33 / electron-builder 25 | **11 moderate, 0 high, 0 critical** (build tooling only) |

Gate **G10** (`npm audit --audit-level=high` clean in all three places) now passes and CI enforces it.

## What changed
- `vite` 5 to **8.4.1**, `@vitejs/plugin-react` 4 to **6.3.1**, `vitest` 2 to **5.1.2** (together, because vitest 5 needs vite 6, 7 or 8 everywhere). The root `overrides` pin of `rollup` was removed (vite 8 does not use it).
- `zod` 3 to **4.6.7** in `case-schema` and `sim-core`. No source change was needed; all 294 tests pass unchanged.
- `apps/desktop`: `electron` 33 to **45.6.1** (it ships inside the installer; the old version had a high finding and is out of support), `electron-builder` 25 to **26.18.x**, new committed `package-lock.json`, and an `overrides` entry `tar ^8.1.3` for a high finding in the installer build chain (build-time only).
- `apps/android`: `overrides` entry `tar ^8.1.3` (same finding; `@capacitor/cli` 7.6.11 still starts, `cap --version` verified; `cap sync` is exercised by the CI `android-apk` job). Capacitor 7 stays: version 9 is a larger migration, not needed for G10.
- CI: audit steps (G10) and `npm ci` for both shells.

## Honest limits
- **Electron 45 has not been run.** The shell's security logic is tested without Electron; whether the window opens and the request filter works on Electron 45 is unverified until the CI installer is run on a real PC.
- **The `tar` overrides are a major version jump inside two build tools.** Untested end to end here (no Windows, no Android SDK); the CI `windows-installer` and `android-apk` jobs are the test. If either fails, revert that override and accept the build-time-only high finding.
- 11 moderate findings remain in `apps/desktop` build tooling (`glob`, `minimatch`, `@electron/asar` chain). They do not ship in the app.
- Bundle grew: main script 301 kB to 342 kB (zod 4), 3D chunk 497 kB to 505 kB.
- Vite 8 prints a non-fatal warning that `vite.config.ts` imports `./src/csp` without a file extension.
- Before this triage, only the root workspace had been audited. The desktop shell's 24 findings were not known.
