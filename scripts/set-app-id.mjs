// Sets the application id and display name everywhere they appear (Android, Windows, Capacitor). Usage:
//   npm run set-app-id -- io.github.yourname.echoverse EchoVerse
// Change it BEFORE the first public release: after release, a different id means users lose their local data.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const JAVA_KEYWORDS = new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'.split(' '));
export function validateAppId(id) {
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(id)) return 'Use lowercase letters, digits and underscores in at least two dot-separated parts, each starting with a letter (e.g. io.github.yourname.echoverse).';
  const bad = id.split('.').find(p => JAVA_KEYWORDS.has(p)); if (bad) return `"${bad}" is a reserved word and cannot be part of an application id.`;
  return null;
}
const read = p => readFileSync(p, 'utf8'), write = (p, s) => writeFileSync(p, s);
function replaceIn(p, pairs) { if (!existsSync(p)) return; let s = read(p); for (const [a, b] of pairs) s = s.split(a).join(b); write(p, s); }

export function setAppId(root, id, name) {
  const err = validateAppId(id); if (err) throw new Error(err);
  if (name !== undefined && !/^[\p{L}\p{N} ._-]{1,40}$/u.test(name)) throw new Error('The app name may contain letters, digits, spaces, . _ - (1 to 40 characters).');
  const capPath = join(root, 'apps/android/capacitor.config.json'), cap = JSON.parse(read(capPath)), old = cap.appId, oldName = cap.appName;
  cap.appId = id; if (name) cap.appName = name; write(capPath, JSON.stringify(cap, null, 2) + '\n');
  const android = join(root, 'apps/android/android/app');
  replaceIn(join(android, 'build.gradle'), [[`"${old}"`, `"${id}"`]]);
  replaceIn(join(android, 'src/main/res/values/strings.xml'), [[`>${old}<`, `>${id}<`], ...(name ? [[`>${oldName}<`, `>${name}<`]] : [])]);
  // The activity's Java package must match the id, including its folder path.
  const javaRoot = join(android, 'src/main/java'), from = join(javaRoot, ...old.split('.'), 'MainActivity.java'), to = join(javaRoot, ...id.split('.'), 'MainActivity.java');
  if (existsSync(from) && from !== to) {
    mkdirSync(dirname(to), { recursive: true }); write(to, read(from).replace(`package ${old};`, `package ${id};`)); rmSync(from);
    for (let d = dirname(from); d !== javaRoot && existsSync(d) && readdirSync(d).length === 0; d = dirname(d)) rmdirSync(d);
  } else if (existsSync(to)) write(to, read(to).replace(/^package [^;]+;/m, `package ${id};`));
  replaceIn(join(root, 'apps/desktop/electron-builder.yml'), [[`appId: ${old}`, `appId: ${id}`], ...(name ? [[`productName: ${oldName}`, `productName: ${name}`]] : [])]);
  if (name) replaceIn(join(root, 'apps/desktop/main.cjs'), [[`title: '${oldName}'`, `title: '${name}'`]]);
  return { old, id };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id, name] = process.argv.slice(2); if (!id) { console.error('Usage: npm run set-app-id -- <application.id> [App Name]'); process.exit(1); }
  try { const r = setAppId(resolve(dirname(fileURLToPath(import.meta.url)), '..'), id, name); console.log(`Application id: ${r.old} -> ${r.id}`); } catch (e) { console.error(e.message); process.exit(1); }
}
