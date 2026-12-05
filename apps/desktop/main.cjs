'use strict';
const { app, BrowserWindow, Menu, net, protocol, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { APP_ORIGIN, isAllowedNavigation, isAllowedRequest, permissionAllowed, resolveAppFile } = require('./security.cjs');

const ROOT = path.join(__dirname, 'app');                          // the built web app, copied here by scripts/prepare.cjs

// Serve the app from a private, secure custom scheme (not file://) so the Content-Security-Policy and IndexedDB behave like a normal secure site.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();                  // two copies would fight over the same local database
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const file = resolveAppFile(ROOT, req.url);
    return file ? net.fetch(pathToFileURL(file).toString()) : new Response('Not found', { status: 404 });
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
  win.loadURL(`${APP_ORIGIN}/index.html`);
});

app.on('web-contents-created', (_e, contents) => {
  contents.on('will-navigate', (e, url) => { if (!isAllowedNavigation(url)) e.preventDefault(); });
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));       // no pop-ups, no external browser windows
});
app.on('window-all-closed', () => app.quit());
