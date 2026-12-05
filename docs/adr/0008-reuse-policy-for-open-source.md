# ADR 0008: Reuse policy for open-source code and data

Status: accepted (6 Dec 2026). Supersedes the earlier working rule "reimplement ideas, never code", which was written before the licences were read.

## Context
A licence check of 11 candidate repositories (`docs/SOURCE_REGISTER.md`) found a mix: MIT/BSD/Apache-2.0 projects, GPL-3.0 projects, and repositories with no licence. The most relevant project (Insonate) is TypeScript and MIT, the same class as EchoVerse. EchoVerse is Apache-2.0 and must keep its invariants: zero network, no permissions, no telemetry.

## Decision
1. **Code under MIT, BSD or Apache-2.0** may be adapted into EchoVerse packages after review, with the original notice kept in `NOTICE` and a row in the Source Register. We adapt modules, never import whole apps, and every adapted module gets EchoVerse tests (including the zero-network scan).
2. **Never** reuse: GPL/AGPL code or data, code with no licence file, non-commercial or no-derivatives terms. Share-alike data needs an explicit decision.
3. **Never** take code that needs the network, a camera, a microphone, sensors with permissions, service workers, analytics, pairing or update checks, even if the licence allows it.
4. **Data** is used only after its licence is read, recorded in the case's `LICENSES.md`, credited on the in-app credits screen and in `NOTICE`. It must allow redistribution inside a free app.
5. **Clinical content** (case text, findings, normal ranges, scoring rubrics) is never adopted from a repository. It needs a named clinical reviewer.
6. Published algorithms may be reimplemented cleanly from the paper.

## Consequences
Faster progress on the image engine and anatomy, with a paper trail. More attribution work, and a dependency on upstream licences staying as read on 5 Dec 2026 (record the commit hash of anything adapted).
