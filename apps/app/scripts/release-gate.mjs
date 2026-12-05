// Release gate. Run automatically by `npm run build -w apps/app`; the build stops here if anything fails.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkStrings, checkWiring, privacyItems } from './release-gate-lib.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => (existsSync(resolve(root, p)) ? readFileSync(resolve(root, p), 'utf8') : null);
const errs = [];
const privacy = read('src/pages/Privacy.tsx');
errs.push(...checkWiring({ app: read('src/App.tsx'), settings: read('src/pages/Settings.tsx'), notice: read('src/pages/FirstLaunchNotice.tsx'), privacy }));
errs.push(...checkStrings(read('src/i18n/en.ts') ?? '', read('src/i18n/ar.ts') ?? '', privacyItems(privacy)));
if (errs.length === 0) {
  const r = spawnSync('npx', ['vitest', 'run', 'src/test/network-isolation.test.ts', 'src/test/notice.test.tsx'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.status !== 0) { console.error(r.stdout || ''); console.error(r.stderr || ''); errs.push('the zero-network and first-launch-notice tests did not pass'); }
}
if (errs.length) { console.error('Release gate FAILED:\n - ' + errs.join('\n - ')); process.exit(1); }
console.log('release gate OK: first-launch notice + Privacy screen in English and Arabic, and the zero-network tests, all pass.');
