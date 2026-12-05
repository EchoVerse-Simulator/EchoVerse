// Operator tool: writes all registrations to a CSV file (never printed to a shared log). Needs `wrangler login` once.
//   npm run export -w apps/registration-worker > registrations.csv
import { execFileSync } from 'node:child_process';
import { EXPORT_SQL, toCsv } from '../src/csv';

const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'echoverse-registrations', '--remote', '--json', '--command', EXPORT_SQL], { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 256 * 1024 * 1024 });
const parsed = JSON.parse(out.slice(out.indexOf('['))) as { results: Record<string, unknown>[] }[];
process.stdout.write(toCsv(parsed[0]?.results ?? []));
