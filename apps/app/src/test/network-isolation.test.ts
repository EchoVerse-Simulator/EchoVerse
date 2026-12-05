import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { buildCsp } from '../csp';

const SRC = resolve(process.cwd(), 'src');
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? (f === 'test' ? [] : files(p)) : /\.(ts|tsx)$/.test(f) ? [p] : []; });
const stripComments = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');   // so explanations may mention the banned names
const source = files(SRC).map(p => { const raw = readFileSync(p, 'utf8'); return { path: relative(SRC, p).replace(/\\/g, '/'), raw, text: stripComments(raw) }; });

describe('the app can only talk to the registration server', () => {
  it('finds the source files it is supposed to scan', () => { expect(source.length).toBeGreaterThan(20); expect(source.map(s => s.path)).toContain('registration.ts'); });
  const NETWORK = [/\bfetch\s*\(/, /XMLHttpRequest/, /\bWebSocket\b/, /EventSource/, /sendBeacon/, /serviceWorker/, /importScripts/, /\bRTCPeerConnection\b/, /<iframe/i, /\bnew Worker\s*\(\s*['"`]https?:/];
  it('no network API is used anywhere except registration.ts', () => {
    for (const s of source.filter(s => s.path !== 'registration.ts'))
      for (const re of NETWORK) expect(re.test(s.text), `${s.path} matches ${re}`).toBe(false);
  });
  it('registration.ts makes exactly one request call and uses no other network API', () => {
    const r = source.find(s => s.path === 'registration.ts')!;
    expect((r.text.match(/\?\?\s*fetch\)\s*\(/g) ?? []).length).toBe(1);
    for (const re of NETWORK.filter(x => !/fetch/.test(String(x)))) expect(re.test(r.text), String(re)).toBe(false);
  });
  it('no source file hard-codes a web address (the registration address comes from the build configuration)', () => {
    for (const s of source) expect(/https?:\/\/[a-z0-9]/i.test(s.raw), s.path).toBe(false);
  });
  it('no analytics, telemetry, advertising or remote-code packages are dependencies', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')); const all = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const bad of [/analytics/, /sentry/, /bugsnag/, /firebase/, /mixpanel/, /segment/, /amplitude/, /posthog/, /gtag/, /admob/, /axios/, /socket\.io/]) expect(all.filter(n => bad.test(n)), String(bad)).toEqual([]);
  });
  it('index.html declares a Content-Security-Policy and loads nothing remote', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toMatch(/http-equiv="Content-Security-Policy"/); expect(html).not.toMatch(/(?:src|href)=["']https?:/i);
  });
});

describe('content-security policy', () => {
  it('denies everything by default and allows only the app itself', () => {
    const c = buildCsp(); expect(c).toContain("default-src 'none'"); expect(c).toContain("connect-src 'self'"); expect(c).toContain("script-src 'self'");
    expect(c).not.toMatch(/unsafe-inline|unsafe-eval|\*/); expect(c).not.toMatch(/https?:/);
  });
  it('allows connections to exactly one extra origin: the registration server', () => {
    const c = buildCsp('https://register.example.org/v1/registrations'); expect(c).toContain("connect-src 'self' https://register.example.org;"); expect((c.match(/https:/g) ?? []).length).toBe(1);
    expect(c).not.toContain('/v1/registrations');                                        // origin only, not the path
  });
  it('refuses plain http except for localhost development, and refuses garbage', () => {
    expect(() => buildCsp('http://register.example.org/x')).toThrow(/https/); expect(buildCsp('http://localhost:3000/v1/registrations')).toContain('http://localhost:3000'); expect(() => buildCsp('not a url')).toThrow();
  });
  it('frame-ancestors is added only for header delivery (it is ignored in a meta tag)', () => {
    expect(buildCsp(undefined)).not.toContain('frame-ancestors'); expect(buildCsp(undefined, { header: true })).toContain("frame-ancestors 'none'");
  });
});
