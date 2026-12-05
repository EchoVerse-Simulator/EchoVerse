import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import path from 'node:path';
const { resolveAppFile, isAllowedRequest, isAllowedNavigation, permissionAllowed, APP_ORIGIN } = createRequire(import.meta.url)('./security.cjs');
const ROOT = path.resolve('/tmp/usim-app-root');

describe('app:// file serving', () => {
  it('serves files inside the app folder, and the index for the root', () => {
    expect(resolveAppFile(ROOT, 'app://bundle/')).toBe(path.join(ROOT, 'index.html')); expect(resolveAppFile(ROOT, 'app://bundle/index.html')).toBe(path.join(ROOT, 'index.html'));
    expect(resolveAppFile(ROOT, 'app://bundle/assets/index-abc.js')).toBe(path.join(ROOT, 'assets', 'index-abc.js'));
    expect(resolveAppFile(ROOT, 'app://bundle/assets/x.js?v=1#h')).toBe(path.join(ROOT, 'assets', 'x.js'));
  });
  it('refuses every way of escaping the folder', () => {
    for (const bad of ['app://bundle/../secret.txt', 'app://bundle/assets/../../secret', 'app://bundle/%2e%2e/secret', 'app://bundle/%2E%2E%2Fsecret', 'app://bundle/assets/%2e%2e/%2e%2e/etc/passwd',
      'app://bundle/..%5Csecret', 'app://bundle/assets\\..\\secret', 'app://bundle/a%00.js', 'app://bundle/%zz', 'app://bundle//etc/passwd', 'app://bundle/C:/Windows/win.ini'])
      { const r = resolveAppFile(ROOT, bad); expect(r === null || r.startsWith(ROOT + path.sep), bad).toBe(true); if (r) expect(path.relative(ROOT, r).startsWith('..'), bad).toBe(false); }
    // The URL parser collapses dot segments (so '/../x' becomes '/x', still inside the folder: proven above). Inputs that cannot be normalised are refused outright:
    for (const refused of ['app://bundle/a%00.js', 'app://bundle/..%5Csecret', 'app://bundle/assets%5C..%5Csecret', 'app://bundle/%zz']) expect(resolveAppFile(ROOT, refused), refused).toBeNull();
  });
  it('refuses other hosts, schemes and malformed URLs', () => {
    for (const bad of ['app://evil/index.html', 'https://bundle/index.html', 'file:///etc/passwd', 'not a url', '']) expect(resolveAppFile(ROOT, bad), bad).toBeNull();
  });
});

describe('network filter (every request the window makes)', () => {
  it('allows the app itself and in-memory resources', () => { for (const u of [`${APP_ORIGIN}/index.html`, `${APP_ORIGIN}/assets/a.js`, 'data:image/png;base64,AAAA', 'blob:app://bundle/1234']) expect(isAllowedRequest(u), u).toBe(true); });
  it('allows NO remote origin of any kind: https, http, websockets, ftp, file, look-alike hosts', () => {
    for (const u of ['https://example.org/x', 'http://example.org/x', 'https://register.example.org/v1/registrations', 'https://fonts.googleapis.com/css', 'wss://example.org/s', 'ws://localhost:3000/', 'ftp://example.org/', 'file:///etc/passwd', 'http://localhost:5173/'])
      expect(isAllowedRequest(u), u).toBe(false);
  });
  it('a leftover second argument (the old registration origin) cannot open anything', () => { expect(isAllowedRequest('https://register.example.org/x', 'https://register.example.org')).toBe(false); });
  it('rejects look-alike app origins', () => { for (const u of ['app://bundle.evil.com/x', 'app://bundlex/index.html', 'app://other/x']) expect(isAllowedRequest(u), u).toBe(false); });
});

describe('navigation and permissions', () => {
  it('the window may only navigate within the app', () => {
    expect(isAllowedNavigation(`${APP_ORIGIN}/index.html`)).toBe(true); for (const u of ['https://example.com', 'app://other/x', 'file:///c:/x', 'javascript:alert(1)']) expect(isAllowedNavigation(u), u).toBe(false);
  });
  it('every permission request is denied', () => expect(permissionAllowed()).toBe(false));
});
