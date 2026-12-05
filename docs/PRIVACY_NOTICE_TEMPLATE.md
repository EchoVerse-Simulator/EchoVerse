# Privacy notice and data-protection checklist (template)

> This template is **not legal advice and has not been reviewed by a lawyer or data-protection officer.** Names, university names and university numbers are personal data in most jurisdictions. Get the notice and the process checked for the countries and universities you serve before the first public release.

## What the app shows learners (keep it in step with `apps/app/src/pages/PrivacyNotice.tsx` and bump `CONSENT_VERSION` in `packages/registration-schema` when the wording changes)
- What is collected: full name, university name, university number (plus an installation id, platform and app version).
- Why: statistics about who uses the app. Not used for grading.
- Where it goes: sent once over HTTPS to the developer's server at registration. The app uses the internet for nothing else.
- What stays on the device: all cases, scores, progress and images.
- Who sees it: [the controller: set `VITE_CONTROLLER_NAME`] only. No sale, no advertising, no analytics.
- Device storage is not encrypted by the app; progress can be deleted in Settings.
- Rights: to access, correct or delete: contact [set `VITE_PRIVACY_CONTACT`].
- **Retention:** the notice states the period from `RETENTION_YEARS` (2) in `packages/registration-schema`, and the service enforces it.

## What the operator must decide and document before release
1. **Who is the data controller** (you personally, or an institution) and who is the contact.
2. **Lawful basis.** The app uses explicit consent; confirm that is valid where you operate. Consent must be freely given: check with your university or ethics committee whether making registration mandatory is acceptable for the way you will distribute the app.
3. **Where the server and database are hosted** (the Cloudflare Worker and D1 database run on Cloudflare's global infrastructure) and whether that creates cross-border transfer rules in your country.
4. **Retention period** (2 years, enforced automatically) and the deletion process (docs/registration-worker.md).
5. **Security measures:** HTTPS only, encrypted database and backups, access limited to named people, no secrets in the repository.
6. **Breach plan:** who is told, within what time.
7. **Whether a data-protection impact assessment or institutional approval is required.** Student numbers can be sensitive in some places.
8. **Translations:** the notice is shown in English and Arabic (`apps/app/src/i18n`). Have a native Arabic speaker, ideally one who also understands data-protection wording, review the Arabic text.
9. **Minors:** the app is intended for adult students; decide what happens if a user is under the age of digital consent.
10. **Accuracy of the statistics:** registration is a gate for ordinary users and can be bypassed by a determined technical user, so do not treat the numbers as audited.
