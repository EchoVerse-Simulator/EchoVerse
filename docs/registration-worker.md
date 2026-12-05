# The registration service (Cloudflare Worker + D1): setup and operation

The only server in the whole system. It receives one record per installation, once. It is a small **Cloudflare Worker** with a **D1 database**, on Cloudflare's **free plan, which does not ask for a credit card**. It has one write route (`POST /v1/registrations`) and a health check. There are **no read routes**: you read your data with the export command below.

> **Status: written and tested, never deployed.** The tests run the real code against a real SQLite engine (D1 is SQLite). The first deployment may need small fixes; follow the smoke test at the end.

## Why this and not a Telegram bot
A bot token inside a distributed app is public: anyone can unpack the app and read it. With the token a stranger can post fake registrations into your chat and can use the bot's own access to copy messages out of it. Telegram is also not a database (no validation, no deletion on request, no retention rule, no export that you control) and it is blocked in some countries. This service validates every field, deletes automatically after two years, and answers deletion requests with one command.

## Free-plan facts (check the current terms: they change)
Cloudflare's own pages say D1 is available on the Workers Free plan with no credit card, and that when a free daily limit is reached, queries fail until the limit resets: **you are never charged**. Documentation: https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/d1/platform/limits/. If the free quota is ever used up, new users see "try again later" and existing users are unaffected.

## Set it up once (about 20 minutes)
1. Create a free Cloudflare account (email only). **Turn on two-step login** for it and for your GitHub account.
2. In the project folder: `npm ci`.
3. `npx wrangler login` (opens a browser to link the account).
4. `npm run db:create -w apps/registration-worker`. It prints a `database_id`: paste it into `apps/registration-worker/wrangler.toml` (replace `REPLACE_WITH_THE_ID_PRINTED_BY_db:create`).
5. `npm run db:migrate -w apps/registration-worker` (creates the tables).
6. Set the secret used to protect the rate-limit table (type any long random text; keep a copy in your password manager):
   `cd apps/registration-worker && npx wrangler secret put RATE_LIMIT_SALT`
7. `npm run deploy -w apps/registration-worker`. It prints your address, like `https://echoverse-registration.<your-subdomain>.workers.dev`.
8. In `apps/app/.env.production.local` set `VITE_REGISTRATION_URL=<that address>/v1/registrations` (remove the leading `#`).

## What it enforces
- Every field is validated with the same rules as the app form (any language; length limits; no markup or control characters). Bodies over 4 KB are refused. Responses never contain the submitted data. Nothing is logged (`observability` is off).
- **Rate limit** per client address (default 300 per hour: a whole campus often shares one public address, so keep it generous). The address is stored only as a salted hash and deleted after two hours.
- **Retention:** a daily job deletes registrations older than **730 days (2 years)**. The code refuses to be configured for longer, and a test checks that `wrangler.toml` matches what the privacy notice promises.
- **Origins:** only the installed apps (`app://bundle` for Windows, `https://localhost` for Android) may call it from a browser engine. (This is not security by itself; the validation and rate limit are.)

## Reading your statistics
`npm run export -w apps/registration-worker > registrations.csv` (UTF-8 with a byte-order mark so Excel shows Arabic correctly; cells that start with `= + - @` are neutralised so a malicious "name" cannot run as a spreadsheet formula). Treat the file as personal data: keep it on your own encrypted device, never share or upload it, delete copies you no longer need. You can also query in the Cloudflare dashboard (D1 → your database → Console).

## Deletion requests
Verify the person's identity first, find their installation id in the export, then:
`npm run delete-registration -w apps/registration-worker -- <installation-id>`
(it refuses anything that is not a UUID). Write down the date and what you did.

## Backups
`npx wrangler d1 export echoverse-registrations --remote --output backup.sql` now and then; keep it encrypted and delete old ones, because backups count as stored personal data too. (Unverified command on your account; check `npx wrangler d1 --help`.)

## Smoke test after deploying
1. Open `<address>/healthz` in a browser: you should see `{"ok":true}`.
2. In a terminal, send a bad request and a good one with `curl` (examples in `apps/registration-worker/README.md` if present, or use the app itself): a bad one must answer `400`, a good one `201`, the same one again `200`.
3. Register once from a real build of the app; check that exactly one row appears (`npm run export`).
4. Switch the phone to airplane mode: the app must still open and work.

## Limits worth knowing
Anyone can call a public endpoint; abuse is limited (validation, size, rate), not prevented. A reinstall creates a second record (de-duplicate by university number when you analyse). If Cloudflare is unreachable, new users cannot start. The service has not been load-tested or penetration-tested.
