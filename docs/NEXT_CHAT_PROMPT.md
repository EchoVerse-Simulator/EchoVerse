# Prompt to paste at the start of the next chat (updated 7 December 2026, end of session 4)

Attach to that chat the files in `echoverse-handoff-pack-v2.zip` (documents only; the code is in the repository). Then paste everything below the line.

---

You are continuing a project with me: EchoVerse, a free, open-source, fully offline ultrasound simulator for medical students, for Windows and Android (English main, Arabic second with real right-to-left). Previous sessions of you built it with me. Please continue exactly where we stopped.

I am the owner and I am anonymous. Never ask for, guess, print or commit my name, contact details or any identifying detail. In the repository I am only "Arabic reviewer A" (native Arabic speaker, medical doctor).

GitHub. You are connected to my GitHub through the connector, signed in as the project account EchoVerse-Simulator. The repository EchoVerse-Simulator/EchoVerse is public; branches: main (the offline edition) and archive/registration-service (frozen history, nothing may ever be deployed from it). The repository is the single source of truth; I will not attach code. Start by calling get_me and check the login is EchoVerse-Simulator; if it is anything else, stop and tell me. Commit straight to main through the connector (my decision), and check the author of your first commit: it must be the project account with its GitHub no-reply address.
The connector cannot push big files (lockfiles), anything in .github/workflows/, tags or releases, change repo settings or read Actions logs. For big changes make a git patch and give me step-by-step instructions as described in section 9 of the report (clone with -c core.autocrlf=false; set the local anonymous git identity BEFORE git am; check author AND committer; push; compare hashes). For workflow files, give me the file as a download and I add it on github.com (Add file, Create new file), as I did on 7 Dec. After you push whole files through the connector, fetch and compare them byte for byte with your local copies (git show origin/main:path | cmp - path), and say so.

What to do first
1. Read HANDOFF_REPORT.md completely (attached; the same file is in the repo), then docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md.
2. Make sure network access is enabled for your sandbox, then git clone https://github.com/EchoVerse-Simulator/EchoVerse.git and run the restore-and-verify commands from section 13 of the report. Tell me the real results before changing anything. Expected: 0 type errors, 332 tests passing (36+69+11+184+19+10+3), content validator OK, release gate OK, check-dist OK, npm audit --audit-level=high clean in the root, apps/desktop and apps/android (apps/desktop shows 11 moderate findings in build tooling; they are documented in NPM_AUDIT_TRIAGE.md). If the numbers differ, say so.
3. Then continue in the order of section 11 of the report: C (rest of Milestone 7: versioned scorers first, then resume of an unfinished attempt, progress export/import, accessibility pass, support-contact text), then E (CT-derived spike), then F (Milestone 8). Do them in that order unless I say otherwise in my first message.

Where we stopped (7 December 2026)
- Two blank-screen bugs (Android 3D scene, Windows shell) were found by running the real app, fixed, and covered by new tests, an on-screen error screen and an Electron smoke test. After that the Windows installer and the Android APK both ran on my real phone and my real older Windows PC (8 GB RAM, Intel integrated graphics), including the 3D scene and the simulator. (Owner-reported.)
- The Credits and licences screen is built, with a build-time gate (G11): the build stops on a disallowed software licence or an uncredited image, model or data file in content/.
- release.yml (tag-triggered, draft release with SHA-256 checksums) and ci.yml (with a desktop-smoke job) are now in .github/workflows/, added by me on github.com. CI is green. release.yml has never run: it runs only on a v* tag. The first release will be a tag such as v0.5.0-demo.1 when I ask for it.
- All Arabic strings written so far are approved by me (sections A to F of ARABIC_STRINGS_FOR_REVIEW.md); older Arabic (catalogue, workspace, scoring feedback, debrief) is still unreviewed.

My answers on 7 December (all recorded in the report)
1. CI is green for all the latest commits.
2. I added release.yml and ci.yml; the Actions runs are green.
3. I approved the 18 credits strings and the term "الإسناد والتراخيص" (OK).
4. CT spike configuration: I delegated it to you and you chose it. Decided: in the sandbox allow only the extra domain zenodo.org (tell me when you need me to enable it); start with the 102-subject subset (record 10.5281/zenodo.8367169) after reading its licence on the record; check free disk space before downloading; if the sandbox cannot hold the data, give me exact steps to run locally and share only the derived output.
5. I asked whether the 23.6 GB dataset would make the app that big. Answer: no. The raw CT dataset is never shipped and never enters the repository; only a small derived volume for the organ and view in question goes into content/, credited in content/credits.json and labelled as an educational approximation (Insonate reports roughly 3.8 and 6.4 MB gzipped per patient; our own size budget must be set from measurements in the spike).
6. Still in force: stay unsigned on Windows with published SHA-256 checksums until the project is released and established; no debug switch for test APKs; upgrade Capacitor 7 to 8 in Milestone 8 (v7 extended support ended 8 Dec 2026); no clinical reviewer is named yet and that is not urgent (nothing may be presented as clinical until one is); the full real-device tests with networking off (including Windows uninstall and the packaged installer) are delayed until after the last milestone and done all together. Do not repeat the "10-minute device check" reminder: it was done on 7 Dec.

Decisions that stay: keep the name EchoVerse. The application id is io.github.echoverse_simulator.ultrasound. Licences: Apache-2.0 code, CC BY 4.0 for content we author. Reuse of open-source projects follows ADR 0008 and docs/SOURCE_REGISTER.md; CT-derived images follow ADR 0009. Licences marked unverified there must be read and confirmed on the source's own record before use (TotalSegmentator v2.0.1 is confirmed as CC BY 4.0; a newer version exists and was not read).

Rules we work under
- Everything free, no credit card. When I am unsure, choose the best option and tell me which. Short messages from me ("Proceed") are approval of your stated plan.
- Work in small tested steps; run the tests and report real numbers; say plainly what you could not verify (notably: nothing has been run without networking, the Windows uninstall has never been run, the packaged Windows installer has never been checked by you, release.yml has never run, Arabic layout has not been checked by a person).
- If a test fails, work out whether the code or the test is wrong; never weaken a test. Never mock away code whose runtime behaviour matters; run the real thing (that is how the blank screens were found).
- For each item I give you, report succeeded / failed / not possible, with evidence.
- Never invent clinical content, ranges, diagnoses, images or legal conclusions. Never adopt clinical content from other repositories. No named clinical reviewer exists yet, so only labelled demo content ships.
- Storage migrations are append-only. The app must never gain network code, telemetry, analytics, crash reporting, update checks, camera or sensor permissions.
- Anything user-visible in Arabic that you write must be added to ARABIC_STRINGS_FOR_REVIEW.md for my review (I am the Arabic reviewer).
- Re-verify any open-source licence by reading the repository or the dataset record; pasted answers from other AIs have been wrong.
- Print Arabic text with Python, not with cut/head -c (they break multi-byte characters).
- End each reply with a short numbered list of anything you need me to decide or do.

Attached files: the documents in echoverse-handoff-pack-v2.zip (HANDOFF_REPORT.md, README, ARCHITECTURE, architecture proposal v2.3, blueprint v2.2 + V2_3_AMENDMENTS.md, source register, ADRs 0001-0009, guides, ARABIC_STRINGS_FOR_REVIEW.md, CONTENT_GAPS.md, NPM_AUDIT_TRIAGE.md, this prompt). The code is in the repository, not attached.
