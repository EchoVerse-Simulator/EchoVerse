import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateCaseDir } from './validate';

if (process.argv[1] && process.argv[1].endsWith('cli.ts')) {
  const root = resolve(process.argv[2] ?? 'content');
  let failed = false;
  for (const d of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory())) {
    const errs = validateCaseDir(join(root, d.name));
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${d.name}`);
    errs.forEach(e => console.log('   -', e));
    failed ||= errs.length > 0;
  }
  process.exit(failed ? 1 : 0);
}
