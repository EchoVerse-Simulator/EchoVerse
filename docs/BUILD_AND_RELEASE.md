# Building and releasing EchoVerse for Windows and Android

**Status:** the app bundle, the release gate, the Windows shell's security logic and the Android manifest hardening are built and tested. The CI `windows-installer` and `android-apk` jobs have produced an unsigned installer and a debug APK (owner-reported for the first run on `main`). On 7 Dec the owner reported that, after two blank-screen fixes, both ran on a real Android phone and a real older Windows PC (`docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md`). **The full smoke test in section 5 (networking off, uninstall, upgrade, Arabic by a person) has NOT been done.** In particular, whether the Android app runs **without the INTERNET permission** is unconfirmed (our manifest declares none; the merged manifest was not inspected): Capacitor serves the bundle locally and should not need it. If it fails to start, say so; the policy `connect-src 'none'` still blocks all connections.

## 1. One-time setup
1. **Application id and name.** It is `io.github.echoverse_simulator.ultrasound` / `EchoVerse`. It can change until the first store upload and is **locked at the release candidate** (afterwards a new id means users lose their local data): `npm run set-app-id -- <new id> EchoVerse`. Android, Windows and Capacitor are updated together and a test checks they agree. Hyphens are not valid in Android ids; use underscores.
2. **No server, no private settings.** There is nothing to deploy and no contact details to configure. The optional `apps/app/.env.production.local` may set `VITE_ALLOW_DEMO_CONTENT=true` for test builds only. (An old file from the registration edition is obsolete; delete it.)
3. **Read** `docs/SIGNING_AND_DISTRIBUTION.md` (free ways to sign and distribute).
4. **Support contact:** the Privacy screen says it is TBD. The plan is the repository's Issues page shown as text only (no link). Change it in the Privacy strings (`privacy.contact.text` in `en.ts` and `ar.ts`), add the Arabic to `ARABIC_STRINGS_FOR_REVIEW.md`, and raise `FIRST_LAUNCH_NOTICE_VERSION` only if the notice wording itself changed.

## 2. Build and verify the app bundle (any computer, Node 22)
```
npm ci
npm run typecheck && npm test && npm run validate:content
npm run build -w apps/app
```
`npm run build -w apps/app` runs, in order: **the release gate** (notice and Privacy screen wired in; their strings present in English and real Arabic; the zero-network tests pass), `tsc`, `vite build`, then **`check-dist`** (policy is `connect-src 'none'`, nothing remote, no network API in any built script). Any failure stops the build.

## 3. Windows installer (build on Windows, or the CI `windows-installer` job)
```
cd apps/desktop && npm ci && npm run dist      # output: apps/desktop/release/*.exe
```
Unsigned installers show a SmartScreen warning (see the signing guide; SignPath Foundation needs a public repository; its terms were read on 6 Dec, see `docs/PLATFORM_REQUIREMENTS_AND_DEBUGGING.md` section 7; we stay unsigned with published checksums for now). The installer works with no internet. The app never checks for updates; users install new versions manually and keep their data. **Uninstall behaviour:** `electron-builder.yml` sets `deleteAppDataOnUninstall: true`, so uninstalling removes the app's data, as the notice says (a test, `apps/desktop/installer-config.test.mjs`, keeps it true). Reading the installer template shipped with electron-builder 26: a normal uninstall deletes `%APPDATA%\EchoVerse` and `%APPDATA%\usim-desktop` (the product-name and package-name folders); installing a newer build over an older one keeps the data, because the old uninstaller is then run with `--updated`. **Not yet confirmed on a real PC** (see section 5, steps 6 and 9).

## 4. Android package (needs JDK 17+ and the Android SDK; or the CI `android-apk` job)
```
cd apps/android && npm ci && npm run apk:debug     # test build: android/app/build/outputs/apk/debug
```
- **Release signing:** create the keystore once (command in the signing guide), back it up (3-2-1, outside the repository), never commit it (`.gitignore` excludes `*.jks`/`*.keystore`/`keystore.properties`/`.pfx`/`.p12`/`.pem`/`.key`). Add a standard `signingConfigs.release` block to `android/app/build.gradle` that reads a local `keystore.properties` (not yet added or tested), then `npm run apk:release` or `npm run aab:release`.
- Raise `versionCode` in `android/app/build.gradle` for every release. Minimum Android is 6.0 (API 23); decide the real minimum after device testing.

## 5. Smoke test on real devices before every release
1. Install on a clean Windows 10/11 PC and on at least two Android devices (one low-end).
2. **Turn networking off first** (airplane mode / disable the adapter). Launch: the app opens directly (no registration); the first-launch notice appears once with a single OK button; OK opens the case catalogue. Close and reopen: no notice.
3. Open the case; choose probe and preset; scan; freeze; measure; use a hint; submit; read the debrief; open History and reopen the debrief; continue an unfinished attempt from History. Everything must work. In Settings, Progress backup: save the progress (Windows: a file through the Save dialog; Android: the text, copy it somewhere), delete all data, then load it back (Windows: the file; Android: paste the text, and also try loading a file): the attempts return, a continued attempt resumes, a debrief is unchanged, and loading the same progress again adds nothing.
4. Settings: change language and text size; open the Privacy screen; **Delete all data**: attempts disappear and the notice returns.
5. Switch to Arabic: the screen flips right-to-left, the scanner does not mirror, numbers read correctly. Have a native speaker read every screen, including the notice and Privacy text.
6. Restart the device; data is still there. Install a newer build over the old one; data is still there (this exercises the storage upgrade).
7. On Android, confirm the app starts with no INTERNET permission (see Status).
8. Check the 3D view and frame rate on the lowest-end device; use Low-performance mode if needed.
9. On Windows, uninstall from Settings → Apps. Then check that `%APPDATA%\EchoVerse` and `%APPDATA%\usim-desktop` no longer exist (the app's data must be gone). Reinstall and confirm the first-launch notice appears again and History is empty. Also check the other direction (step 6): installing a newer build *over* the old one must keep the data.
10. Publish SHA-256 checksums with the installers.

## 6. Release checklist
Application id decided (locked at release candidate) · `npm run build -w apps/app` passed (**gates G1–G9 in blueprint 18.1**) · **G10: `npm audit --audit-level=high` clean** · privacy and notice wording reviewed · support contact decided (or still honestly TBD) · Arabic reviewed by the named Arabic reviewer (credentials and date recorded in each case's metadata; second native co-reviewer for high-stakes content) · clinical reviewer named per specialty before any case ships · content licences recorded and credited in the app · signing plan chosen · smoke tests passed on real devices with networking off · versions bumped (`apps/app`, `apps/desktop`, `apps/android` versionName/versionCode) · `CONTENT_GAPS.md` reviewed and no unreviewed content presented as clinical.

## 7. Release workflow (tag-triggered, draft only)
`.github/workflows/release.yml` (written 7 Dec; **to be added by the owner through GitHub's web page, because the connector cannot write workflow files**) builds both packages when a version tag is pushed and opens a **draft** release. Nothing is published automatically.
- **Tag name:** `v0.5.0` must equal the version in `apps/app/package.json` and `apps/desktop/package.json` (the workflow stops otherwise). A tag containing `-demo`, e.g. `v0.5.0-demo.1`, builds **with** the synthetic demo case and is marked as a pre-release; any other tag builds **without** it (so the catalogue is empty until a clinically reviewed case exists).
- **Steps it runs:** typecheck, all tests, content validator, app build (release gate and `check-dist`), the three audits, then the Windows installer (unsigned) and the Android APK (debug-signed, because no release key exists yet), then SHA-256 checksums (`SHA256SUMS.txt` and one line in the release notes). The draft's notes say the files are unsigned, how to verify a checksum, and (for `-demo`) that the demo case is not clinical.
- **What was verified (7 Dec):** the YAML parses and `actionlint` reports no problems; the tag/version check and the release-notes/checksum steps were run locally from the exact YAML text. **Not verified: a real run on GitHub** (the assistant cannot see Actions). Expect to fix small things on the first run; paste the log.
- **Adding the files (once):** on github.com as the project account: Add file, Create new file; type `.github/workflows/release.yml`; paste the file; Commit directly to `main`. For `ci.yml`: open it, press the pencil, replace the content with the new version (it adds the `desktop-smoke` job), commit. Then check the commit's author and committer are the project account.
- **Releasing:** Code, Tags (or `git tag v0.5.0-demo.1 && git push origin v0.5.0-demo.1`); open the Actions run; when green, open Releases, check the draft and the checksums, then Publish. Download a file, compute its SHA-256 and compare.
- **Manual run:** Actions, release, Run workflow: builds and uploads the files as workflow artifacts and creates no release.
