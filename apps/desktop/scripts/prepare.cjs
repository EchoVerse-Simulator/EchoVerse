'use strict';
// Copies the built web app next to the Electron shell and records the registration origin for the shell's network filter.
const { cpSync, existsSync, rmSync, writeFileSync, readFileSync } = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../../app/dist'), out = path.resolve(__dirname, '../app');
if (!existsSync(path.join(dist, 'index.html'))) { console.error('Build the app first: npm run build -w apps/app'); process.exit(1); }
// The origin must match the one baked into the app's Content-Security-Policy (read it back rather than trusting an env var twice).
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
const connect = (html.match(/connect-src ([^;"]+)/) || [])[1] || '';
const remote = connect.split(/\s+/).filter(s => /^https?:\/\//.test(s));
if (remote.length > 1) { console.error('The app allows more than one remote origin:', remote); process.exit(1); }
rmSync(out, { recursive: true, force: true }); cpSync(dist, out, { recursive: true });
writeFileSync(path.resolve(__dirname, '../app-config.json'), JSON.stringify({ registrationOrigin: remote[0] || null }, null, 2));
console.log('prepared app; registration origin:', remote[0] || '(none)');
