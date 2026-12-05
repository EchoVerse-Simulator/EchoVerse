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

/** Network filter applied to EVERY request the window makes, independent of the page's own policy (defence in depth). */
function isAllowedRequest(url, registrationOrigin) {
  if (isAppUrl(url) || url.startsWith('data:') || url.startsWith('blob:')) return true;
  if (!registrationOrigin) return false;
  try { return new URL(url).origin === registrationOrigin && new URL(url).protocol === 'https:'; } catch { return false; }
}
const isAllowedNavigation = isAppUrl;
/** The app needs no camera, microphone, location, notifications or clipboard access. */
const permissionAllowed = () => false;

module.exports = { APP_ORIGIN, resolveAppFile, isAppUrl, isAllowedRequest, isAllowedNavigation, permissionAllowed };
