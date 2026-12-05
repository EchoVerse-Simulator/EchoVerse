import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { buildCsp } from '../csp';
import { findNetworkApis } from './networkScan';

const APP = resolve(process.cwd());                       // apps/app
const REPO = resolve(APP, '../..');
const walk = (dir: string, skipTests: boolean): string[] => !existsSync(dir) ? [] : readdirSync(dir).flatMap(f => {
  const p = join(dir, f); if (f === 'node_modules' || f === 'dist') return [];
  return statSync(p).isDirectory() ? (skipTests && (f === 'test' || f === 'tests') ? [] : walk(p, skipTests)) : /\.(ts|tsx|js|mjs|cjs)$/.test(f) && !/\.test\.[a-z]+$/.test(f) ? [p] : [];
});
// Everything that ships inside the app: its own source and the workspace packages it bundles. No exemptions.
const SHIPPED = [join(APP, 'src'), join(REPO, 'packages/sim-core/src'), join(REPO, 'packages/scoring/src'), join(REPO, 'packages/case-schema/src')];
const source = SHIPPED.flatMap(d => walk(d, true)).map(p => ({ path: relative(REPO, p).replace(/\\/g, '/'), raw: readFileSync(p, 'utf8') }));
const manifests = ['package.json', 'apps/app/package.json', 'apps/desktop/package.json', 'apps/android/package.json', 'packages/sim-core/package.json', 'packages/scoring/package.json', 'packages/case-schema/package.json']
  .filter(p => existsSync(join(REPO, p))).map(p => ({ path: p, json: JSON.parse(readFileSync(join(REPO, p), 'utf8')) }));

describe('the app makes zero network requests', () => {
  it('finds the source files it is supposed to scan (so it cannot pass by scanning nothing)', () => {
    expect(source.length).toBeGreaterThan(30); const paths = source.map(s => s.path);
    expect(paths).toContain('apps/app/src/App.tsx'); expect(paths).toContain('apps/app/src/store/idb.ts'); expect(paths.some(p => p.startsWith('packages/sim-core/src/'))).toBe(true);
  });
  it('no source file uses fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon, a service worker or any other network API (no exemptions)', () => {
    for (const s of source) expect(findNetworkApis(s.raw), s.path).toEqual([]);
  });
  it('no source file hard-codes a web address', () => { for (const s of source) expect(/https?:\/\/[a-z0-9]/i.test(s.raw), s.path).toBe(false); });
  it('no analytics, telemetry, crash-reporting, update-check, advertising or server dependency (including Cloudflare/Wrangler) is declared anywhere', () => {
    const BAD = [/analytics/, /telemetry/, /sentry/, /bugsnag/, /crashlytics/, /firebase/, /mixpanel/, /segment/, /amplitude/, /posthog/, /gtag/, /admob/, /axios/, /socket\.io/, /updater/, /wrangler/, /cloudflare/, /miniflare/, /registration-/];
    for (const m of manifests) { const names = Object.keys({ ...m.json.dependencies, ...m.json.devDependencies, ...m.json.peerDependencies, ...m.json.optionalDependencies }); for (const bad of BAD) expect(names.filter(n => bad.test(n)), `${m.path} ${bad}`).toEqual([]); }
    expect(manifests.length).toBeGreaterThanOrEqual(5);
  });
  it('the workspace list no longer contains a registration service', () => {
    const root = manifests.find(m => m.path === 'package.json')!.json; expect(JSON.stringify(root.workspaces)).not.toMatch(/regist/i); expect(existsSync(join(REPO, 'apps/registration-worker'))).toBe(false);
  });
  it('index.html declares a Content-Security-Policy and loads nothing remote', () => {
    const html = readFileSync(join(APP, 'index.html'), 'utf8'); expect(html).toMatch(/http-equiv="Content-Security-Policy"/); expect(html).not.toMatch(/(?:src|href)=["']https?:/i);
  });
});

describe('the scanner itself can fail (a test that passes either way proves nothing)', () => {
  it('flags every network API it is meant to catch', () => {
    const bad: Record<string, string> = { 'fetch()': "await fetch('/x')", XMLHttpRequest: 'new XMLHttpRequest()', WebSocket: "new WebSocket('wss://x')", EventSource: "new EventSource('/s')", sendBeacon: "navigator.sendBeacon('/b', d)",
      serviceWorker: "navigator.serviceWorker.register('/sw.js')", importScripts: "importScripts('a.js')", RTCPeerConnection: 'new RTCPeerConnection()', iframe: '<iframe src="x" />', WebTransport: 'new WebTransport(u)' };
    for (const [name, code] of Object.entries(bad)) expect(findNetworkApis(code), name).toContain(name);
  });
  it('ignores mentions in comments, but not code after them', () => {
    expect(findNetworkApis('// we never call fetch( here\n/* XMLHttpRequest is banned */ const a = 1;')).toEqual([]);
    expect(findNetworkApis('const a = 1; // fine\nfetch("/x");')).toEqual(['fetch()']);
  });
});

describe('content-security policy', () => {
  it("denies everything by default and allows no connection at all: connect-src 'none'", () => {
    const c = buildCsp(); expect(c).toContain("default-src 'none'"); expect(c).toContain("connect-src 'none'"); expect(c).toContain("script-src 'self'");
    expect(c).not.toMatch(/connect-src[^;]*'self'/); expect(c).not.toMatch(/unsafe-inline|unsafe-eval|\*/); expect(c).not.toMatch(/https?:|wss?:/);
  });
  it('frame-ancestors is added only for header delivery (it is ignored in a meta tag)', () => {
    expect(buildCsp()).not.toContain('frame-ancestors'); expect(buildCsp({ header: true })).toContain("frame-ancestors 'none'");
  });
});
