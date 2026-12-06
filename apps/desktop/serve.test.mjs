import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { readAppResponse, mimeFor, isAllowedRequest } = require('./security.cjs');

// Regression: the app:// handler used to call net.fetch('file://...'). The window's own network filter cancels file:// requests,
// so index.html never loaded and Windows showed a blank window (net::ERR_BLOCKED_BY_CLIENT). The handler now reads files with Node.
const root = mkdtempSync(path.join(tmpdir(), 'echoverse-app-'));
mkdirSync(path.join(root, 'assets'));
writeFileSync(path.join(root, 'index.html'), '<!doctype html><title>t</title>');
writeFileSync(path.join(root, 'assets', 'main-abc.js'), 'export default 1;');
writeFileSync(path.join(root, 'assets', 'style.css'), 'body{}');
writeFileSync(path.join(root, 'secret.txt'), 'outside the allowed names is still inside root');

describe('readAppResponse (what the app:// handler returns)', () => {
  it('serves index.html at / and /index.html as HTML', () => {
    for (const u of ['app://bundle/', 'app://bundle/index.html']) {
      const r = readAppResponse(root, u);
      expect(r.status).toBe(200);
      expect(r.contentType).toMatch(/^text\/html/);
      expect(String(r.body)).toContain('<title>t</title>');
    }
  });
  it('serves module scripts with a JavaScript type (browsers refuse module scripts otherwise)', () => {
    const r = readAppResponse(root, 'app://bundle/assets/main-abc.js');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/javascript/);
    expect(readFileSync(path.join(root, 'assets', 'main-abc.js')).equals(r.body)).toBe(true);
  });
  it('serves CSS with a CSS type', () => { expect(readAppResponse(root, 'app://bundle/assets/style.css').contentType).toMatch(/^text\/css/); });
  it('answers 404 for a missing file, a wrong host, a wrong scheme and path escapes', () => {
    for (const u of ['app://bundle/nope.js', 'app://other/index.html', 'https://bundle/index.html', 'app://bundle/../x', 'app://bundle/%2e%2e/x', 'app://bundle/assets%5C..%5Cx'])
      expect(readAppResponse(root, u).status, u).toBe(404);
  });
  it('never throws, even if reading fails', () => {
    const boom = { readFileSync() { throw new Error('EACCES'); } };
    expect(readAppResponse(root, 'app://bundle/index.html', boom).status).toBe(404);
  });
  it('knows the file types the app uses, and falls back to a safe default', () => {
    expect(mimeFor('a.woff2')).toBe('font/woff2'); expect(mimeFor('a.SVG')).toBe('image/svg+xml'); expect(mimeFor('a.unknown')).toBe('application/octet-stream');
  });
});

describe('the network filter stays strict', () => {
  it('still cancels file:// (so the handler must not rely on it) and every remote URL', () => {
    for (const u of ['file:///C:/x/index.html', 'https://example.com/', 'http://localhost/', 'ws://x/', 'ftp://x/']) expect(isAllowedRequest(u), u).toBe(false);
    expect(isAllowedRequest('app://bundle/index.html')).toBe(true);
  });
  it('main.cjs does not load app files through net.fetch or file URLs', () => {
    const main = readFileSync(new URL('./main.cjs', import.meta.url), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
    expect(main).not.toMatch(/net\.fetch\(/);
    expect(main).not.toMatch(/pathToFileURL/);
  });
});
