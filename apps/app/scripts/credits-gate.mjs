// Build-time credits gate (used by vite.config.ts and by the tests).
//  1. collectThirdParty: reads the licence of every open-source package the app is built with (its runtime dependency tree)
//     and REFUSES the build if a package has a licence outside the allow-list or no licence text we could ship.
//  2. findUncreditedAssets: REFUSES the build if content/ holds an image, model, clip or data file that is not credited in content/credits.json.
import { readFileSync, readdirSync, existsSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

/** Licences we accept for software we ship (permissive only; ADR 0008). Anything else needs a recorded decision first. */
export const ALLOWED_SOFTWARE_LICENSES = ['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD'];
/** Licences we accept for content assets (images, models, data). No NonCommercial, NoDerivatives, ShareAlike or unlicensed material. */
export const ALLOWED_CONTENT_LICENSES = ['CC0-1.0', 'CC-BY-4.0', 'MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause'];

const readJson = p => JSON.parse(readFileSync(p, 'utf8'));

function resolvePackage(name, fromDir) {
  for (let d = fromDir; ; d = path.dirname(d)) {
    const p = path.join(d, 'node_modules', name);
    if (existsSync(path.join(p, 'package.json'))) return realpathSync(p);
    if (path.dirname(d) === d) return null;
  }
}

/** Licence identifier from package.json (string, or the older {type} / array forms). */
function licenseOf(pkg) {
  const l = pkg.license ?? pkg.licenses;
  if (typeof l === 'string') return l.trim();
  if (l && typeof l === 'object' && !Array.isArray(l) && l.type) return String(l.type).trim();
  if (Array.isArray(l) && l.length === 1 && l[0]?.type) return String(l[0].type).trim();
  return null;
}

function licenseText(dir) {
  const file = readdirSync(dir).find(f => /^(licen[sc]e|copying)(\.|$)/i.test(f) && statSync(path.join(dir, f)).isFile());
  return file ? readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim() : null;
}

/**
 * Walks `dependencies` (not devDependencies) from `appDir`. Workspace packages (our own code, outside node_modules) are not listed
 * but their dependencies are. Returns [{ name, version, license, copyright, text }] sorted by name. Throws on a licence problem.
 */
export function collectThirdParty(appDir, allowed = ALLOWED_SOFTWARE_LICENSES) {
  const found = new Map(), visited = new Set();
  const walk = dir => {
    if (visited.has(dir)) return; visited.add(dir);
    const pkg = readJson(path.join(dir, 'package.json'));
    for (const dep of Object.keys(pkg.dependencies ?? {})) {
      const depDir = resolvePackage(dep, dir);
      if (!depDir) throw new Error(`Credits gate: dependency "${dep}" of ${pkg.name} is not installed (run npm ci).`);
      const dp = readJson(path.join(depDir, 'package.json'));
      if (!depDir.split(path.sep).includes('node_modules')) { walk(depDir); continue; }      // our own workspace package
      if (!found.has(dp.name)) {
        const lic = licenseOf(dp);
        if (!lic || !allowed.includes(lic)) throw new Error(`Credits gate: ${dp.name}@${dp.version} has licence "${lic ?? 'none'}", which is not on the allow-list (${allowed.join(', ')}). Record a decision before shipping it.`);
        const text = licenseText(depDir);
        if (!text) throw new Error(`Credits gate: ${dp.name}@${dp.version} has no LICENSE file; its notice cannot be shown in the app.`);
        const copyright = text.split('\n').map(l => l.trim()).find(l => /^copyright\b/i.test(l)) ?? null;
        found.set(dp.name, { name: dp.name, version: dp.version, license: lic, copyright, text });
      }
      walk(depDir);
    }
  };
  walk(path.resolve(appDir));
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const TEXT_OK = new Set(['.md', '.txt']);                                   // notes and licence files
const CASE_DATA = new Set(['player.json', 'grading.json', 'credits.json']);   // the only JSON files that are plain case data; any other JSON could be a dataset and must be credited
/** Files in `contentDir` that are neither plain case data/notes nor listed in `creditedFiles` (paths relative to contentDir, forward slashes). */
export function findUncreditedAssets(contentDir, creditedFiles) {
  const credited = new Set(creditedFiles.map(f => f.split('\\').join('/')));
  const out = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { walk(path.join(dir, e.name), r); continue; }
      const ext = path.extname(e.name).toLowerCase();
      if (TEXT_OK.has(ext) || CASE_DATA.has(e.name) || /^licen[sc]e/i.test(e.name)) continue;
      if (!credited.has(r)) out.push(r);
    }
  };
  if (existsSync(contentDir)) walk(contentDir, '');
  return out.sort();
}

const KINDS = ['image', 'model', 'dataset', 'clip', 'text', 'other'];
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;
const bilingual = v => v && typeof v === 'object' && nonEmpty(v.en) && nonEmpty(v.ar);

/** Problems found in a parsed content/credits.json (empty list = valid). Does not touch the disk. */
export function validateCredits(data) {
  const problems = [];
  if (!data || typeof data !== 'object' || data.schema !== 1 || !Array.isArray(data.assets)) return ['credits.json must be { "schema": 1, "assets": [...] }'];
  const ids = new Set();
  data.assets.forEach((a, i) => {
    const at = `assets[${i}]${a && a.id ? ` (${a.id})` : ''}`;
    if (!a || typeof a !== 'object') { problems.push(`${at}: not an object`); return; }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(a.id ?? '')) problems.push(`${at}: id must be lower-case letters, digits and hyphens`);
    else if (ids.has(a.id)) problems.push(`${at}: duplicate id`); else ids.add(a.id);
    if (!KINDS.includes(a.kind)) problems.push(`${at}: kind must be one of ${KINDS.join(', ')}`);
    for (const f of ['title', 'changes', 'usedIn']) if (!bilingual(a[f])) problems.push(`${at}: ${f} needs non-empty en and ar text`);
    for (const f of ['creator', 'source']) if (!nonEmpty(a[f])) problems.push(`${at}: ${f} is required`);
    if (!ALLOWED_CONTENT_LICENSES.includes(a.licence)) problems.push(`${at}: licence "${a.licence}" is not on the allow-list (${ALLOWED_CONTENT_LICENSES.join(', ')})`);
    if (!Array.isArray(a.files) || a.files.length === 0) problems.push(`${at}: files must list at least one path`);
    else for (const f of a.files) if (!nonEmpty(f) || f.startsWith('/') || f.includes('\\') || f.split('/').includes('..')) problems.push(`${at}: bad file path "${f}" (use a relative path with /)`);
  });
  return problems;
}

/** Throws if credits.json is malformed, lists a file that does not exist, or content/ holds an uncredited asset. */
export function assertContentCredited(contentDir, creditsFile) {
  const credits = existsSync(creditsFile) ? readJson(creditsFile) : { schema: 1, assets: [] };
  const problems = validateCredits(credits);
  if (problems.length) throw new Error(`Credits gate: content/credits.json is not valid:\n  ${problems.join('\n  ')}`);
  const files = credits.assets.flatMap(a => a.files);
  const absent = files.filter(f => !existsSync(path.join(contentDir, f)));
  if (absent.length) throw new Error(`Credits gate: content/credits.json lists files that do not exist: ${absent.join(', ')}`);
  const missing = findUncreditedAssets(contentDir, files);
  if (missing.length) throw new Error(`Credits gate: these content files are not credited in content/credits.json: ${missing.join(', ')}`);
}
