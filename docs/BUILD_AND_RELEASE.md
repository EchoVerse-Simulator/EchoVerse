# Building and releasing EchoVerse for Windows and Android

**Status:** the app bundle, the release gate (`check:dist`), the release-config guard, the Windows shell's security logic and the Android manifest hardening are built and tested. **Building the Windows installer and the Android APK, installing them and running them on real devices has NOT been done** (the authoring environment has no Windows, Android SDK or devices). Treat the shell steps as the intended procedure and follow the smoke test.

## 1. One-time setup
1. **Application id and name.** It is `io.github.echoverse_project.ultrasound` / `EchoVerse`. To change it (do this BEFORE the first public release; afterwards a new id means users lose their local data): `npm run set-app-id -- io.github.<yourname>.echoverse EchoVerse`. It updates Android, Windows and Capacitor together and a test checks they agree. (The `io.github.<name>` form is the convention when you do not own a domain; create a GitHub account or organisation with that name.)
2. **Registration service:** deploy it first (`docs/registration-worker.md`), free, no card.
3. **Your private build settings:** `apps/app/.env.production.local` (git-ignored; never upload it). It needs `VITE_REGISTRATION_URL`, `VITE_CONTROLLER_NAME`, `VITE_PRIVACY_CONTACT`. **A release build refuses to build without them.** `VITE_ALLOW_DEMO_CONTENT=true` only while the sole content is the synthetic demo.
4. **Read** `docs/OPERATOR_GUIDE.md` (your responsibilities) and `docs/SIGNING_AND_DISTRIBUTION.md` (free ways to sign and distribute).

## 2. Build and verify the app bundle (any computer, Node 22)
```
npm ci
npm run typecheck && npm test && npm run validate:content
npm run build -w apps/app && npm run check:dist
```
`check:dist` fails the release if the built app could contact anything except its own files and the one registration host.

## 3. Windows installer (build on Windows, or the CI `windows-installer` job)
```
cd apps/desktop && npm install && npm run dist      # output: apps/desktop/release/*.exe
```
Unsigned installers show a SmartScreen warning (see the signing guide for the free routes). The installer works with no internet. The app never checks for updates; users install new versions manually and keep their data.

## 4. Android package (needs JDK 17+ and the Android SDK; or the CI `android-apk` job)
```
cd apps/android && npm install && npm run apk:debug     # test build: android/app/build/outputs/apk/debug
```
- **Release signing:** create the keystore once (command in the signing guide), back it up, never commit it (`.gitignore` excludes `*.jks`/`*.keystore`). Add a standard `signingConfigs.release` block to `android/app/build.gradle` that reads a local `keystore.properties` (not yet added or tested), then `npm run apk:release` (APK to share) or `npm run aab:release`.
- Raise `versionCode` in `android/app/build.gradle` for every release. Minimum Android is 6.0 (API 23, the Capacitor default); decide the real minimum after device testing.

## 5. Smoke test on real devices before every release
1. Install on a clean Windows 10/11 PC and on at least two Android devices (one low-end).
2. Internet **on**: the registration screen appears in your language; bad input is refused; a valid registration succeeds; exactly one row appears in the database.
3. **Airplane mode:** close and reopen; open the case; choose probe and preset; scan; freeze; measure; use a hint; submit; read the debrief. Everything must work with no network.
4. Registration with the network **off** on a fresh install shows the offline message and does not open the app.
5. Switch to Arabic: the screen flips right-to-left, the scanner does not mirror, numbers read correctly. Have a native speaker read every screen.
6. Restart the device; data is still there. Install a newer build over the old one; data is still there.
7. Check the 3D view and frame rate on the lowest-end device; use Low-performance mode if needed.
8. Publish SHA-256 checksums with the installers.

## 6. Release checklist
Application id decided · contact details in `.env.production.local` · privacy notice reviewed · registration service live, smoke-tested, 2-step login on · `check:dist` passed · Arabic reviewed · content licences recorded · signing plan chosen · smoke tests passed · versions bumped (`apps/app`, `apps/desktop`, `apps/android` versionName/versionCode) · `CONTENT_GAPS.md` reviewed and no unreviewed content presented as clinical.
