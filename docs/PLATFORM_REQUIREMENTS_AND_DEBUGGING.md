# Platform requirements, debugging and signing notes (7 December 2026; section 8 added 10 December)

## 1. Real-device result (owner-reported, 7 Dec)
After the two blank-screen fixes (commits `d329612`, `212322b`, `f080290`) all CI jobs were green, and the owner reports that the Windows installer and the Android APK both opened, showed the 3D model and ran the simulator on **a real Android phone and a real Windows PC with older Intel integrated graphics and 8 GB RAM**. Not yet confirmed: use with networking switched off, uninstall behaviour on Windows, whether the installed APK holds the INTERNET permission (our manifest declares none; the merged manifest was not inspected).

## 2. The two bugs that caused blank screens, and why no test saw them
- **Android/browser:** `Object.assign(new THREE.GridHelper(...), { position: ... })` throws because three.js `position` is read-only. The whole React tree unmounted. Every test replaced `ScenePanel` with a dummy, so the real scene code had never run. **Now:** `scenePanelReal.test.tsx` runs the real scene graph with only the GPU renderer faked; `ErrorBoundary` shows the error on screen instead of a blank page.
- **Windows:** the `app://` handler called `net.fetch('file://...')`; the shell's own filter cancels `file://` (`net::ERR_BLOCKED_BY_CLIENT`), so `index.html` never loaded. **Now:** files are read with Node (`readAppResponse` in `security.cjs`); `serve.test.mjs` covers it; `apps/desktop/smoke.cjs` starts the real shell and fails on a blank page; the shell shows a message box if loading fails.
- **Lesson:** a type check and mocked unit tests cannot see runtime failures in code that is mocked away. Run the real thing.

## 3. How to reproduce and check in the sandbox (what worked on 7 Dec)
Playwright's Chromium is in `/opt/pw-browsers`; Xvfb is installed; the Electron binary can be downloaded with `node apps/desktop/node_modules/electron/install.js` (network access must be on).
- **Browser:** build with `VITE_ALLOW_DEMO_CONTENT=true npm run build -w apps/app`, serve `apps/app/dist` with `python3 -m http.server` (start it in the same shell call as the test), drive it with Playwright using `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` for software WebGL; capture `console` and `pageerror`.
- **Electron:** `npm run prepare-app` in `apps/desktop`, then `xvfb-run -a node_modules/.bin/electron . --no-sandbox --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=9333` and attach Playwright with `connect_over_cdp`. Or just run the smoke test: `xvfb-run -a node_modules/.bin/electron smoke.cjs --no-sandbox --disable-gpu`.
- Do not use `pkill -f electron` in the same shell call (it matches itself); use `pkill -x electron`.
- Screenshots under software rendering show the layout and the scene, **not** real-GPU behaviour or performance.

## 4. Debugging on the owner's devices
- **Any screen crash:** the app now shows "Something went wrong" with the technical details (error name, message, first stack lines). A screenshot of that is the best report. Nothing is logged or sent anywhere.
- **Windows, no window or an error box:** the shell shows a message box if the app files cannot load. For a log file, start the installed app from a command prompt with `EchoVerse.exe --enable-logging --log-file=C:\Temp\echoverse.log` (verified to create a file in Electron 45 on Linux; not yet seen on Windows). The packaged app has developer tools disabled on purpose.
- **Android:** `capacitor.config.json` sets `android.webContentsDebuggingEnabled: false` and `loggingBehavior: none`, so chrome://inspect and Capacitor logs are off. The owner decided (7 Dec) **not** to add a debug switch. If one is ever needed for a throwaway test build, set both to enabled, build, test, and **never ship it** (untested here).
- The CI `desktop-smoke` job has run the Electron smoke test since 7 Dec. The file test `files-smoke.cjs` is not in CI (owner, 10 Dec: only when needed).

## 5. Requirements (what is sourced and what is not)
| Platform | Requirement | Source / status |
|---|---|---|
| Windows | **Windows 10 or newer.** Electron 23 and later (we use 45) do not run on Windows 7, 8 or 8.1. | Electron blog "Farewell, Windows 7/8/8.1" (electronjs.org/blog/windows-7-to-8-1-deprecation-notice) |
| Windows GPU | WebGL 2 is needed (three.js). Intel HD 4000 / HD 2500 (3rd generation "Ivy Bridge") are DirectX 11 (feature level 11_0), OpenGL 4.0: expected to work. 2nd-generation HD 3000 has no Direct3D 11 and does not get WebGL 2. If WebGL cannot start, the 3D area shows "3D view unavailable" and the ultrasound image still works (tested with a faked failure). | Spec sites (techpowerup.com, notebookcheck.net) and a WebGL dev-list post (groups.google.com/g/webgl-dev-list/c/SzTfCzoB5Ss). Works on the owner's older Intel PC (7 Dec). |
| Android | **Android 6.0 (API 23) or newer and an Android System WebView based on Chrome 60 or newer** (Capacitor 7). Our web build targets `es2022`, so a WebView older than about Chrome 94 may fail: **unverified**, a minimum should be set after testing. Keep "Android System WebView" updated. | capacitorjs.com/docs/v7/android; `apps/app/vite.config.ts` |
| Android hardware | No special requirement beyond WebGL 2 in the WebView. Works on the owner's phone (Android 10, Mali-G76, 6-8 GB RAM; 7 Dec). | owner-reported |
| Sizes | The Windows installer carries its own copy of the Chromium engine; the Android app uses the phone's WebView. So Windows is much larger. Not measured. | design |

## 6. Capacitor support
Capacitor's support policy (capacitorjs.com/docs/v7/main/reference/support-policy) lists **v7 extended support ending 8 Dec 2026**; v8 is the active line with a minimum of Android 7 (API 24). The owner agreed (7 Dec) to upgrade to v8 later. Before upgrading: read the v7-to-v8 migration guide, re-check the hardened manifest, `webContentsDebuggingEnabled`, permissions and minSdk, rebuild in CI, and re-test on a device.

## 7. SignPath Foundation (read from their terms page on 6 Dec 2026; signpath.org/terms.html, marked draft)
- Certificate is issued to **SignPath Foundation**, which becomes the publisher; they may pause or revoke it.
- Requirements: OSI-approved licence (we use Apache-2.0), no proprietary components, actively maintained, **already released in the form to be signed**, functionality documented on the download page, uninstallation provided, no hacking tools, privacy statement.
- People: **multi-factor authentication for every team member**; published **team roles (authors, reviewers, approvers) and their members** (the terms allow references to GitHub team/permission pages); **every release manually approved**; builds must be automated and verifiable from the repository; a "Code signing policy" section with the exact attribution line.
- "A certain verifiable reputation" is required for executables; no threshold is given. SignPath does an initial check of "project reputation and control".
- The terms page lists **no identity-document requirement**. The application form itself (signpath.org/apply) is script-driven and could not be read, so **what personal details it asks for is unknown**. Secondhand issue threads say it is unclear whether one person may hold all roles; do not rely on that.
- **Decision (owner agreed, 7 Dec):** stay unsigned with published SHA-256 checksums until the project is released and established; confirm the application form's fields before ever applying.

## 8. Saving and loading files (checked 10 Dec 2026, for progress export/import)
- **Windows shell, real Electron 45 under Xvfb:** a `blob:` link with the `download` attribute fires `will-download`; with no handler Electron shows a native Save dialog (screenshot taken; the Windows dialog itself not seen). A file input filled through the devtools protocol (`DOM.setFileInputFiles`) is read with `File.text()` under the `app://` origin. `fetch()` of a blob is blocked by the shell's filter and the CSP: read files with `File.text()`. Repeatable test: `npm run smoke:files` in `apps/desktop` (`files-smoke.cjs`), run as `xvfb-run -a node_modules/.bin/electron files-smoke.cjs --no-sandbox --disable-gpu --user-data-dir=/tmp/udN`.
- **Android WebView (Capacitor 7.6.11, read from source, not run):** `BridgeWebChromeClient.onShowFileChooser` opens the system document picker for `<input type=file>` and needs no permission; no `DownloadListener` is set, so a blob download link very probably does nothing; Web Share is unlikely to work in a WebView. Hence the text route. An optional native save (system create-document intent) would be new native code; it still needs no permission.
- A hidden file input opened with a button's `click()` works in Chromium; do not set `accept` on Android (some pickers grey out `.json`).
