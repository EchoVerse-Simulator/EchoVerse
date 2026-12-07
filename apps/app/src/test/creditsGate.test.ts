import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { collectThirdParty, findUncreditedAssets, assertContentCredited, validateCredits, ALLOWED_SOFTWARE_LICENSES, ALLOWED_CONTENT_LICENSES } from '../../scripts/credits-gate.mjs';
import { enCredits, arCredits } from '../i18n/credits';

const appDir = process.cwd();                                                   // tests run from apps/app
const contentDir = path.resolve(appDir, '../../content');
const w = (p: string, s: string) => { mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, s); };
const pkg = (root: string, name: string, json: object, licenseText: string | null = 'Permission is hereby granted, free of charge.') => {
  const d = path.join(root, 'node_modules', name); w(path.join(d, 'package.json'), JSON.stringify({ name, version: '1.0.0', ...json }));
  if (licenseText !== null) w(path.join(d, 'LICENSE'), `Copyright (c) 2020 Someone\n\n${licenseText}\n`);
};

describe('software credits gate (real dependency tree)', () => {
  const found = collectThirdParty(appDir);
  it('lists the open-source packages the app is built with, each with a licence on the allow-list and its licence text', () => {
    const names = found.map(p => p.name);
    for (const n of ['react', 'react-dom', 'scheduler', 'three', 'zod']) expect(names, n).toContain(n);
    for (const p of found) { expect(ALLOWED_SOFTWARE_LICENSES, p.name).toContain(p.license); expect(p.text.length, p.name).toBeGreaterThan(100); expect(p.version, p.name).toMatch(/^\d+\.\d+\.\d+/); }
  });
  it('does not list our own workspace packages or development tools', () => {
    const names = found.map(p => p.name);
    expect(names.some(n => n.startsWith('@usim/'))).toBe(false);
    for (const dev of ['vite', 'vitest', 'typescript', 'jsdom', '@vitejs/plugin-react']) expect(names, dev).not.toContain(dev);
  });
  it('is sorted by name', () => { const n = found.map(p => p.name); expect(n).toEqual([...n].sort((a, b) => a.localeCompare(b))); });
});

describe('software credits gate (made to fail on purpose)', () => {
  const tree = () => { const root = mkdtempSync(path.join(tmpdir(), 'credits-')); w(path.join(root, 'app', 'package.json'), JSON.stringify({ name: 'app', dependencies: {} })); return root; };
  const setDeps = (root: string, deps: object) => w(path.join(root, 'app', 'package.json'), JSON.stringify({ name: 'app', dependencies: deps, devDependencies: { devonly: '1' } }));
  it('accepts an MIT dependency and reads its copyright line', () => {
    const root = tree(); pkg(path.join(root, 'app'), 'good', { license: 'MIT' }); setDeps(root, { good: '1' });
    const r = collectThirdParty(path.join(root, 'app')); expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ name: 'good', license: 'MIT', copyright: 'Copyright (c) 2020 Someone' });
  });
  it('REFUSES a GPL dependency', () => {
    const root = tree(); pkg(path.join(root, 'app'), 'copyleft', { license: 'GPL-3.0' }); setDeps(root, { copyleft: '1' });
    expect(() => collectThirdParty(path.join(root, 'app'))).toThrow(/copyleft@1.0.0.*GPL-3.0.*allow-list/);
  });
  it('REFUSES a dependency with no licence field, and one with no licence file', () => {
    let root = tree(); pkg(path.join(root, 'app'), 'nolic', {}); setDeps(root, { nolic: '1' });
    expect(() => collectThirdParty(path.join(root, 'app'))).toThrow(/licence "none"/);
    root = tree(); pkg(path.join(root, 'app'), 'nofile', { license: 'MIT' }, null); setDeps(root, { nofile: '1' });
    expect(() => collectThirdParty(path.join(root, 'app'))).toThrow(/no LICENSE file/);
  });
  it('REFUSES a bad licence deeper in the tree, but ignores devDependencies', () => {
    const root = tree(); const a = path.join(root, 'app');
    pkg(a, 'top', { license: 'MIT', dependencies: { deep: '1' } }); pkg(a, 'deep', { license: 'AGPL-3.0' }); pkg(a, 'devonly', { license: 'GPL-3.0' }); setDeps(root, { top: '1' });
    expect(() => collectThirdParty(a)).toThrow(/deep@1.0.0.*AGPL-3.0/);
    pkg(a, 'deep', { license: 'ISC' }, 'ISC text'); expect(collectThirdParty(a).map(p => p.name)).toEqual(['deep', 'top']);   // devonly (GPL) is never read
  });
  it('skips our own workspace packages (outside node_modules) but follows their dependencies', () => {
    const root = tree(); const a = path.join(root, 'app');
    w(path.join(root, 'pkgs', 'ws', 'package.json'), JSON.stringify({ name: 'ws', version: '0.1.0', dependencies: { shared: '1' } }));
    mkdirSync(path.join(a, 'node_modules'), { recursive: true }); symlinkSync(path.join(root, 'pkgs', 'ws'), path.join(a, 'node_modules', 'ws'));
    pkg(root, 'shared', { license: 'MIT' }); setDeps(root, { ws: '1' });
    expect(collectThirdParty(a).map(p => p.name)).toEqual(['shared']);
  });
});

describe('content credits gate', () => {
  const content = () => { const c = mkdtempSync(path.join(tmpdir(), 'content-')); w(path.join(c, 'case-1', 'player.json'), '{}'); w(path.join(c, 'case-1', 'grading.json'), '{}'); w(path.join(c, 'case-1', 'LICENSES.md'), 'x'); w(path.join(c, 'LICENSE'), 'x'); w(path.join(c, 'credits.json'), '{}'); return c; };
  const entry = (files: string[]) => ({ id: 'kidney-ct', kind: 'model', title: { en: 'Kidney model', ar: 'نموذج الكلية' }, creator: 'A. Author', source: 'Dataset X', licence: 'CC-BY-4.0',
    changes: { en: 'Simplified.', ar: 'تم تبسيطه.' }, usedIn: { en: 'Case 1', ar: 'الحالة 1' }, files });
  it('finds nothing to credit in plain case data and notes', () => { expect(findUncreditedAssets(content(), [])).toEqual([]); });
  it('REFUSES an uncredited image, model or dataset (and any other JSON file), and accepts it once credited', () => {
    const c = content(); w(path.join(c, 'case-1', 'kidney.png'), 'x'); w(path.join(c, 'case-1', 'mesh.glb'), 'x'); w(path.join(c, 'case-1', 'volume.json'), '{}');
    expect(findUncreditedAssets(c, [])).toEqual(['case-1/kidney.png', 'case-1/mesh.glb', 'case-1/volume.json']);
    w(path.join(c, 'credits.json'), JSON.stringify({ schema: 1, assets: [entry(['case-1/kidney.png'])] }));
    expect(() => assertContentCredited(c, path.join(c, 'credits.json'))).toThrow(/not credited.*case-1\/mesh\.glb.*case-1\/volume\.json/);
    w(path.join(c, 'credits.json'), JSON.stringify({ schema: 1, assets: [entry(['case-1/kidney.png', 'case-1/mesh.glb', 'case-1/volume.json'])] }));
    expect(() => assertContentCredited(c, path.join(c, 'credits.json'))).not.toThrow();
  });
  it('REFUSES a credit entry that points at a file that does not exist', () => {
    const c = content(); w(path.join(c, 'credits.json'), JSON.stringify({ schema: 1, assets: [entry(['case-1/missing.png'])] }));
    expect(() => assertContentCredited(c, path.join(c, 'credits.json'))).toThrow(/do not exist.*missing\.png/);
  });
  it('validates entries: required fields, bilingual text, allowed licence, safe paths, unique ids', () => {
    expect(validateCredits({ schema: 1, assets: [entry(['a/b.png'])] })).toEqual([]);
    expect(validateCredits(null)).not.toEqual([]); expect(validateCredits({ schema: 2, assets: [] })).not.toEqual([]);
    const bad = (patch: object) => validateCredits({ schema: 1, assets: [{ ...entry(['a/b.png']), ...patch }] }).join(' ');
    expect(bad({ licence: 'CC-BY-NC-4.0' })).toMatch(/not on the allow-list/); expect(bad({ licence: 'CC-BY-SA-4.0' })).toMatch(/not on the allow-list/); expect(bad({ licence: 'GPL-3.0' })).toMatch(/not on the allow-list/);
    expect(bad({ title: { en: 'Only English' } })).toMatch(/title needs non-empty en and ar/); expect(bad({ creator: '' })).toMatch(/creator is required/);
    expect(bad({ files: [] })).toMatch(/at least one path/); expect(bad({ files: ['../x.png'] })).toMatch(/bad file path/); expect(bad({ files: ['/etc/x.png'] })).toMatch(/bad file path/);
    expect(bad({ kind: 'movie' })).toMatch(/kind must be one of/); expect(bad({ id: 'Bad Id' })).toMatch(/id must be/);
    expect(validateCredits({ schema: 1, assets: [entry(['a.png']), entry(['b.png'])] }).join(' ')).toMatch(/duplicate id/);
  });
  it('accepts the project\'s real content folder today (nothing from outside is shipped)', () => {
    expect(() => assertContentCredited(contentDir, path.join(contentDir, 'credits.json'))).not.toThrow();
  });
  it('keeps the content licence allow-list free of NonCommercial, NoDerivatives, ShareAlike and copyleft licences', () => {
    for (const l of ALLOWED_CONTENT_LICENSES) expect(l, l).not.toMatch(/-NC|-ND|-SA|GPL/);
    for (const l of ALLOWED_SOFTWARE_LICENSES) expect(l, l).not.toMatch(/GPL|AGPL|LGPL|MPL/);
  });
});

describe('credits strings', () => {
  const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
  it('exist in English and Arabic with the same placeholders, and Arabic is real Arabic', () => {
    expect(Object.keys(arCredits).sort()).toEqual(Object.keys(enCredits).sort());
    for (const k of Object.keys(enCredits) as (keyof typeof enCredits)[]) {
      expect(arCredits[k].length, k).toBeGreaterThan(0); expect(ph(arCredits[k]), k).toBe(ph(enCredits[k]));
      if (k !== 'credits.assets.licence') expect(/[\u0600-\u06FF]/.test(arCredits[k]), k).toBe(true);
    }
  });
});
