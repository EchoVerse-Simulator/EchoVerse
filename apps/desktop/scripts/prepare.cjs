'use strict';
// Copies the built web app next to the Electron shell. Refuses to copy an app whose Content-Security-Policy would allow any connection.
const { cpSync, existsSync, rmSync, readFileSync } = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../../app/dist'), out = path.resolve(__dirname, '../app');
if (!existsSync(path.join(dist, 'index.html'))) { console.error('Build the app first: npm run build -w apps/app'); process.exit(1); }
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
const connect = (html.match(/connect-src ([^;"]+)/) || [])[1];
if (connect !== "'none'") { console.error("The app's connect-src must be 'none', found:", connect); process.exit(1); }
rmSync(out, { recursive: true, force: true }); cpSync(dist, out, { recursive: true });
console.log("prepared app (connect-src 'none')");
