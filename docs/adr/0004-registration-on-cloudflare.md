# ADR 0004: Registration runs on a Cloudflare Worker + D1 (free, no credit card)

**Status: SUPERSEDED by ADR 0007 (5 Dec 2026): registration was cancelled and the service removed from `main`. The code is preserved on the git branch `archive/registration-service`; nothing was ever deployed.** Original status: accepted. **Replaces** an earlier draft (Fastify + PostgreSQL) that needed a host and a database that are free *and* card-free, which is hard to find reliably.

**Options considered.** (1) A Telegram bot token inside the app: rejected, because the token is extractable from any distributed app and gives a stranger write access and the ability to copy messages out of the chat; Telegram has no validation, deletion or retention controls and is blocked in some places. (2) Hosted Postgres or Supabase free tiers: some pause idle projects (registrations would fail after quiet periods) or ask for a card. (3) A Google Sheet or Apps Script: no real rate limiting, personal data in a general-purpose account. (4) **Cloudflare Workers + D1: chosen.** Free plan, no card, HTTPS and a default address included, cron triggers for retention, free-limit overruns fail instead of billing.

**Design.** One write route, no read routes, shared validation with the app, 4 KB limit, hashed-address rate limiting, daily retention purge capped at 730 days, no logging, export and deletion only through operator scripts. Tests run the real SQL on SQLite via `node:sqlite`.

**Consequences.** (+) Free, always on, tiny. (-) Depends on one vendor; if it is unavailable new users cannot register. (-) Never yet deployed or load-tested. (-) The data lives in Cloudflare's infrastructure: the operator must record that in the privacy notice if asked where data is stored.
