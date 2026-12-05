// Operator tool for a deletion request. Takes an installation id (UUID from the export), validates it, then deletes that one row.
//   npm run delete-registration -w apps/registration-worker -- 3b241101-e2bb-4255-8caf-4136c566a962
import { execFileSync } from 'node:child_process';

const id = process.argv[2] ?? '';
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) { console.error('Give exactly one installation id (a UUID).'); process.exit(1); }   // never paste free text into a SQL command
execFileSync('npx', ['wrangler', 'd1', 'execute', 'echoverse-registrations', '--remote', '--command', `DELETE FROM registration WHERE install_id = '${id}'`], { stdio: 'inherit', shell: process.platform === 'win32' });
console.log('Deleted (if it existed). Write down the date and the request for your records.');
