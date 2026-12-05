# Your responsibilities as the person who runs EchoVerse (in plain words)

> Not legal advice. It is a practical guide to what the project asks of you, how small the real obligations are at your scale, and how to keep yourself safe. Before a public release, ask your university's data-protection or ethics office to read the privacy notice; many universities are glad to help student projects.

## Is it OK that you are the controller and the contact?
Yes. An individual can be the "data controller" for a small project, and the person named as the privacy contact is the person who answers questions about the data. It is normal, and it is the honest thing to do. A retention period of **2 years maximum** is reasonable and is already enforced by the service.

## What being the controller actually means for you
1. **Collect little.** The app collects only: name, university, university number (plus an installation id, platform and app version). Nothing else, ever. That is the single best protection for you and for your users.
2. **Keep it safe.** Two-step login on Cloudflare and GitHub; a long random `RATE_LIMIT_SALT`; export files only on your own encrypted device; never email or share them.
3. **Answer requests.** If someone asks what you hold, to correct it, or to delete it: verify who they are, then reply (a month is the common deadline). Deleting is one command (docs/registration-worker.md).
4. **Delete on schedule.** Done automatically after 2 years.
5. **If something goes wrong** (you lose a laptop with an export, or an account is hacked): change passwords, delete exports, check the Cloudflare account activity, and tell the people affected and, where your country requires it, the authority. Write down what happened.
6. **Be honest.** Never use the data for anything else (no marketing, no selling, no sharing with others).

## Protecting your own privacy and wellbeing
- **Your email and name are shown to every user** in the privacy notice. That is required, because people need a way to reach the person responsible. If you do not want your personal address exposed, make a **free project-only mailbox** (for example a new address just for EchoVerse) and use it instead: change one line in `apps/app/.env.production.local` before you build. Do not put your phone number or home address anywhere.
- **Do not publish your private files.** `.env.production.local` is git-ignored; keep it that way and never upload it.
- **Create a GitHub account or organisation for the project** (for example `echoverse`) instead of publishing under your personal profile, if you prefer to keep the project separate from your personal identity.
- **Consider asking your university** to be a co-controller or to host the registration service. That moves responsibility from you alone to an institution, and universities often already have the processes.
- **Less data = less risk.** If you ever feel the full name is not needed for your statistics, the form and the service can be changed to drop it. Tell the assistant.
- **You can stop.** If the burden ever feels too heavy, you can turn the service off (delete the Worker) and release the app without registration. Say so and the assistant will make that change.

## Before the first public release (checklist)
Privacy notice read by someone who is not you · project email chosen · registration service deployed and smoke-tested · `check:dist` passed · Arabic text reviewed by a native speaker · all content licences recorded · app id decided (it cannot change later without users losing data).
