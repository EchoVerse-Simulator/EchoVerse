'use strict';
// Pure helpers for the Windows shell. Kept free of Electron imports so they can be unit tested anywhere.
const path = require('node:path');

const APP_ORIGIN = 'app://bundle';

/** Maps an app:// URL to a file inside `root`, or null. Refuses anything that could escape the app folder. */
function resolveAppFile(root, requestUrl) {
  let u; try { u = new URL(requestUrl); } catch { return null; }
  if (u.protocol !== 'app:' || u.host !== 'bundle') return null;
  let p; try { p = decodeURIComponent(u.pathname); } catch { return null; }
  if (p.includes('\0') || p.includes('\\')) return null;
  if (p === '/' || p === '') p = '/index.html';
  if (p.split('/').some(seg => seg === '..' || seg === '.')) return null;
  const abs = path.resolve(root, '.' + p), base = path.resolve(root) + path.sep;
  return abs.startsWith(base) ? abs : null;
}
const isAppUrl = url => url === APP_ORIGIN || url.startsWith(APP_ORIGIN + '/');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8',
};
/** Content type for a file name. Module scripts need a JavaScript type, so this must be right. */
const mimeFor = file => MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';

/**
 * Reads the app file for an app:// URL straight from disk (Node fs). The window's network filter cancels every non-app request,
 * including file://, so the handler must not make a file:// request itself (that blocked index.html and left a blank window).
 * Returns { status, body, contentType }. Never throws.
 */
function readAppResponse(root, requestUrl, fs = require('node:fs')) {
  const file = resolveAppFile(root, requestUrl);
  if (!file) return { status: 404, body: 'Not found', contentType: 'text/plain; charset=utf-8' };
  try { return { status: 200, body: fs.readFileSync(file), contentType: mimeFor(file) }; }
  catch { return { status: 404, body: 'Not found', contentType: 'text/plain; charset=utf-8' }; }
}

/** Network filter applied to EVERY request the window makes, independent of the page's own policy (defence in depth). Only the app's own files and in-memory resources are allowed; there is no remote origin. */
function isAllowedRequest(url) {
  return isAppUrl(url) || url.startsWith('data:') || url.startsWith('blob:');
}
const isAllowedNavigation = isAppUrl;
/** The app needs no camera, microphone, location, notifications or clipboard access. */
const permissionAllowed = () => false;

module.exports = { APP_ORIGIN, resolveAppFile, isAppUrl, isAllowedRequest, isAllowedNavigation, permissionAllowed, mimeFor, readAppResponse };
