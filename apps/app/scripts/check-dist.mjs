// Release gate: inspects the BUILT app and fails if it could talk to anything but the registration server.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const fail = (m) => { console.error('check-dist FAILED:', m); process.exit(1); };
if (!existsSync(resolve(dist, 'index.html'))) fail('dist/index.html not found (run the build first)');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');

const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
if (!m) fail('no Content-Security-Policy meta tag');
const csp = Object.fromEntries(m[1].split(';').map(s => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
if (csp['default-src']?.join(' ') !== "'none'") fail("default-src must be 'none'");
for (const d of ['script-src', 'style-src', 'img-src', 'font-src', 'connect-src'])
  for (const src of csp[d] ?? []) if (/^https?:/.test(src) && !(d === 'connect-src')) fail(`${d} allows a remote origin: ${src}`);
const remote = (csp['connect-src'] ?? []).filter(s => /^https?:/.test(s));
if (remote.length > 1) fail(`connect-src allows more than one remote origin: ${remote.join(', ')}`);
if (remote.some(s => s.startsWith('http:') && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(s))) fail('connect-src allows plain http to a non-local host');
if (csp['script-src']?.some(s => /unsafe|\*/.test(s))) fail('script-src is not strict');
if (/(?:src|href)=["']https?:/i.test(html)) fail('index.html loads a remote resource');
if (/__CSP__/.test(html)) fail('CSP placeholder was not replaced');
console.log('check-dist OK. Network allowed:', (csp['connect-src'] ?? []).join(' '));
