# ADR 0007: Registration cancelled; EchoVerse makes zero network requests

**Status:** accepted (5 Dec 2026). **Supersedes** ADR 0004 and the registration exception in ADR 0001.

**Decision.** There is no registration, no server and no data collection. The app opens directly on the case catalogue. The only first-run element is a one-time, dismissible, informational notice (no gate, no checkbox, one OK button, versioned) plus a Privacy screen reachable from Settings. The app makes no network connections of any kind and has no telemetry, analytics, crash reporting or update checks.

**Why.** It removes the personal-data duties (controller, retention, consent, deletion requests, legal review of registration data), the hosting account and the operator work, and it makes the privacy promise simple and checkable.

**How it is enforced.** Page policy `connect-src 'none'`; the Windows shell cancels every non-app request; the Android manifest declares no permissions; a source-scanning test covers the app and the packages it bundles (and is itself tested so it demonstrably fails on a `fetch()`); no server or telemetry dependency may be declared; the built scripts are scanned; the release gate (blueprint 18.1) refuses a build without the notice, the Privacy screen in both languages, and a passing zero-network test.

**Storage.** The v2 upgrade removes the old installation id and profile rows and keeps everything else (append-only migrations).

**History kept.** The registration service, its schema package and docs are on the branch `archive/registration-service` (snapshot taken before the cleanup; no secrets in it; never deployed). The empty Cloudflare D1 database that had been created was deleted.

**Consequences.** (+) Nothing to host or protect; no data to leak. (-) No usage statistics at all; no way to contact users; support contact is TBD. (-) The statement "makes no network connections" must stay true forever: any future online feature needs a new ADR, a new release gate and a visible notice change (raise `FIRST_LAUNCH_NOTICE_VERSION`).
