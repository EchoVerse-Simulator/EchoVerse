'use strict';
const { app, BrowserWindow, Menu, dialog, protocol, session } = require('electron');
const path = require('node:path');
const { APP_ORIGIN, isAllowedNavigation, isAllowedRequest, permissionAllowed, readAppResponse } = require('./security.cjs');

const ROOT = path.join(__dirname, 'app');                          // the built web app, copied here by scripts/prepare.cjs

// Serve the app from a private, secure custom scheme (not file://) so the Content-Security-Policy and IndexedDB behave like a normal secure site.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();                  // two copies would fight over the same local database
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  protocol.handle('app', req => {
    // Read the file with Node, not net.fetch(file://...): the filter below cancels file:// requests, which used to leave a blank window.
    const r = readAppResponse(ROOT, req.url);
    return new Response(r.body, { status: r.status, headers: { 'content-type': r.contentType } });
  });
  // Hard network filter: only the app's own files. The app makes no network connections, so every other request is cancelled.
  session.defaultSession.webRequest.onBeforeRequest((details, cb) => cb({ cancel: !isAllowedRequest(details.url) }));
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(permissionAllowed()));
  session.defaultSession.setPermissionCheckHandler(() => permissionAllowed());

  if (app.isPackaged) Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 640, show: false, title: 'EchoVerse',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, devTools: !app.isPackaged, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  // If the app cannot load, say so on screen (a local message box; nothing is sent anywhere) instead of leaving a blank window.
  win.webContents.on('did-fail-load', (_e, code, desc, url, isMainFrame) => { if (isMainFrame) { win.show(); dialog.showErrorBox('EchoVerse could not start', `The app files could not be loaded (${desc}, code ${code}).\n${url}`); } });
  win.webContents.on('render-process-gone', (_e, d) => { win.show(); dialog.showErrorBox('EchoVerse stopped', `The window process ended unexpectedly (${d.reason}). Please restart the app.`); });
  win.loadURL(`${APP_ORIGIN}/index.html`);
});

app.on('web-contents-created', (_e, contents) => {
  contents.on('will-navigate', (e, url) => { if (!isAllowedNavigation(url)) e.preventDefault(); });
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));       // no pop-ups, no external browser windows
});
app.on('window-all-closed', () => app.quit());
