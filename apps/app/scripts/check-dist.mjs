// Release gate, part 3: inspects the BUILT app and fails if it could make any network connection.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const fail = (m) => { console.error('check-dist FAILED:', m); process.exit(1); };
if (!existsSync(resolve(dist, 'index.html'))) fail('dist/index.html not found (run the build first)');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');

const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
if (!m) fail('no Content-Security-Policy meta tag');
const csp = Object.fromEntries(m[1].split(';').map(s => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
if (csp['default-src']?.join(' ') !== "'none'") fail("default-src must be 'none'");
if (csp['connect-src']?.join(' ') !== "'none'") fail(`connect-src must be exactly 'none' (found: ${(csp['connect-src'] ?? ['missing']).join(' ')})`);
for (const [d, vals] of Object.entries(csp)) for (const v of vals) if (/^(https?|wss?):/.test(v) || v === '*' || /unsafe/.test(v)) fail(`${d} allows ${v}`);
if (/(?:src|href)=["']https?:/i.test(html)) fail('index.html loads a remote resource');
if (/__CSP__/.test(html)) fail('CSP placeholder was not replaced');

// None of the built code (the app, React, three.js) may contain a network API.
const NETWORK = /fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|serviceWorker|importScripts|RTCPeerConnection/;
const js = readdirSync(join(dist, 'assets')).filter(f => f.endsWith('.js'));
if (js.length === 0) fail('no built JavaScript found');
for (const f of js) { const hit = NETWORK.exec(readFileSync(join(dist, 'assets', f), 'utf8')); if (hit) fail(`${f} contains a network API: ${hit[0]}`); }
console.log(`check-dist OK. connect-src 'none'; ${js.length} built scripts contain no network API.`);
