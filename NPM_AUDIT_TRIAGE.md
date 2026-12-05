# npm audit triage (5 December 2026)

`npm audit` on the offline edition: **7 vulnerabilities (3 moderate, 2 high, 2 critical)**, the same 7 as before the cleanup (none came from the removed registration code). Checked with `npm audit --json` after `npm ci`.

| Package | Severity | Direct? | Ships in the app? | Issue (short) | Fix available |
|---|---|---|---|---|---|
| `vitest` | **critical** | direct (root devDependency) | **No** (test runner) | file read/execution when the **Vitest UI server** is listening; mocker path traversal; inherits tinypool/vite-node | only `vitest@5.1.2` (**semver-major**) |
| `tinypool` | **critical** | transitive (of vitest) | **No** | prototype-pollution gadget to code execution through worker options passed to `run()` | only via `vitest@5.1.2` (major) |
| `vite` | high | direct (apps/app devDependency) | **No** (build tool; output contains none of it) | path traversal in the dev server's optimised-deps handling; `launch-editor` Windows issues | only `vite@8.4.1` (**major**) |
| `zod` | high | direct (`case-schema`, `sim-core`) | **Yes** (validates bundled case content and the app's own session events) | memory exhaustion when validating oversized constrained collections | only `zod@4.6.7` (**major**, API changes) |
| `esbuild` (inside vite 5) | moderate | transitive | **No** | dev server accepts requests from any website | via `vite@8.4.1` (major) |
| `@vitest/mocker` | moderate | transitive | **No** | mock-redirect path traversal / injection via manual mocks | via `vitest@5.1.2` (major) |
| `vite-node` | moderate | transitive | **No** | inherits vite | via `vitest@5.1.2` (major) |

**There is no non-breaking fix for any of them.** Every fix is a major version.

## Assessment
- **Both criticals are test-runner packages.** They are not in the built app (the build output was scanned: only React, three.js, zod and the app's own code ship). They are exploitable only when running the Vitest UI server (`vitest --ui`, never used here) or when untrusted code controls the options passed to the worker pool (it does not). On a developer machine or CI they are low practical risk, but you classed the criticals as release blockers, so they are **open blockers** until fixed.
- **Only `zod` reaches users.** The app validates only content bundled by the developers and events it wrote itself, so an attacker cannot feed it oversized collections; practical risk is very low, but the fix is a major upgrade (zod 4).

## What was tried
A trial in a scratch copy: `vite@8.4.1` installed in `apps/app`, then `vitest@5.1.2` at the root failed with a peer-dependency conflict (vitest 5 needs vite 6, 7 or 8 in every workspace, while the root and other workspaces resolve vite 5). Not forced. **Nothing was changed in the repository.**

## Recommended fix (one dedicated step before the release candidate, Milestone 8)
1. Upgrade `vite` (all workspaces), `@vitejs/plugin-react` and `vitest` together; rerun typecheck, all tests, build and `check-dist`.
2. Upgrade `zod` to 4.x and migrate `case-schema` and `sim-core/events.ts` (error-message and some chained-API changes); rerun the content validator and the session-event tests.
3. Re-run `npm audit` and require **0 critical and 0 high** (add to CI as `npm audit --audit-level=high`).
