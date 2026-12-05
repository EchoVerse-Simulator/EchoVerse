# ADR 0001: Free, fully offline Windows and Android apps (supersedes the web/server plan)

**Status:** accepted (2 Dec 2026). **Supersedes:** the browser/PWA delivery, application server, authentication, roles, LMS/SSO and online grading in blueprint v1 and in the first architecture proposal.

**Decision.** The product is installed on Windows and Android, is free, and runs entirely on the user's device. There is no application server, no accounts and no online grading. The single exception is a mandatory one-time registration (full name, university name, university number, with explicit consent) sent to the developer's statistics database.

**Consequences.**
- (+) Works anywhere, with no hosting cost per learner and a much smaller privacy and security surface.
- (-) Scores are computed on the device and can be altered by a determined user: they are personal feedback, never official grades.
- (-) The answer key ships inside the app, so it is separated in code but is **not** a security boundary. High-stakes assessment is out of scope.
- (-) No instructor dashboards, assignments or cohort analytics. A separate online edition would be needed for those.
- (-) Content updates ship as new app versions; users update manually.
- (-) The registration gate cannot be made unbypassable in a free offline app; it is reliable for ordinary users only.
- Anything a learner does after registering stays on their device unless an explicit, consented export is added later.
