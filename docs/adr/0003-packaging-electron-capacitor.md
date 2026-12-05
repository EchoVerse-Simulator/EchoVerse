# ADR 0003: Electron for Windows, Capacitor for Android

**Status:** accepted.

**Windows: Electron (NSIS installer).** It bundles Chromium, so WebGL2 behaves identically on every machine and the installer needs no internet or extra runtime. Tauri (system WebView2) is smaller, but older Windows 10 machines may need a runtime download, which conflicts with fully offline installation.

**Android: Capacitor.** It wraps the same web bundle in the system WebView with a small, well-documented native project, served from `https://localhost`.

**Hardening (both, tested):** the page may reach nothing but its own files (page Content-Security-Policy `connect-src 'none'`, plus an independent request filter in the Windows shell that cancels every non-app request); no navigation away, no pop-ups, no permission grants; Windows serves the app from a private `app://` scheme and refuses path traversal; Android declares no permissions at all (not even INTERNET; to be confirmed on a real device), disables cloud backup and cleartext traffic, and turns web debugging off.

**Not verified in the authoring environment:** building the installer and the APK and running them on real devices. See docs/BUILD_AND_RELEASE.md.
