'use strict';
// Smoke test: starts the REAL shell (main.cjs) and checks that the app actually appears (not a blank window).
// Needs a display. Windows/macOS: `npm run smoke`. Linux CI: `xvfb-run -a npx electron smoke.cjs --no-sandbox` (after `npm run prepare-app`).
const { app, BrowserWindow, dialog } = require('electron');
let done = false;
const finish = (code, msg) => { if (done) return; done = true; (code ? console.error : console.log)(msg); app.exit(code); };
dialog.showErrorBox = (title, body) => finish(1, `SMOKE FAIL: the shell showed an error box: ${title}: ${body}`);   // a real box would block; report instead
require('./main.cjs');
const started = Date.now();
app.whenReady().then(() => {
  // The app shows a short placeholder while it reads its settings, so keep looking until it has drawn and fail only if it never does.
  setInterval(async () => {
    const waited = Date.now() - started, win = BrowserWindow.getAllWindows()[0];
    if (!win) return waited > 8000 ? finish(1, 'SMOKE FAIL: no window was created') : undefined;
    const wc = win.webContents, late = waited > 25000;
    if (wc.isLoading() || !wc.getURL()) return late ? finish(1, 'SMOKE FAIL: the page has not loaded after 25 s') : undefined;
    try {
      const url = wc.getURL();
      if (!url.startsWith('app://bundle/')) return finish(1, `SMOKE FAIL: the window shows "${url}", not app://bundle/`);
      const page = await wc.executeJavaScript(`({ rootChildren: document.getElementById('root') ? document.getElementById('root').children.length : -1, textLength: document.body.innerText.length, crashed: !!document.querySelector('#root main[role="alert"]') })`);
      if (page.crashed) return finish(1, 'SMOKE FAIL: the app shows its error screen');
      if (page.rootChildren < 1 || page.textLength < 20) return late ? finish(1, `SMOKE FAIL: the page is still blank after 25 s (root children ${page.rootChildren}, text length ${page.textLength})`) : undefined;
      finish(0, `SMOKE OK: ${url} shows the app (root children ${page.rootChildren}, text length ${page.textLength})`);
    } catch (e) { finish(1, `SMOKE FAIL: ${e && e.message}`); }
  }, 250);
});
