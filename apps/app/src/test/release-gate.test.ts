import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error plain .mjs module without types
import { checkStrings, checkWiring, privacyItems } from '../../scripts/release-gate-lib.mjs';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8');
const files = { app: read('src/App.tsx'), settings: read('src/pages/Settings.tsx'), notice: read('src/pages/FirstLaunchNotice.tsx'), privacy: read('src/pages/Privacy.tsx') };
const en = read('src/i18n/en.ts'), ar = read('src/i18n/ar.ts'), items: string[] = privacyItems(files.privacy);

describe('release gate (notice + Privacy screen, both languages)', () => {
  it('passes on the real source', () => { expect(items.length).toBeGreaterThanOrEqual(5); expect(checkStrings(en, ar, items)).toEqual([]); expect(checkWiring(files)).toEqual([]); });
  it('fails when an Arabic notice string is missing', () => { expect(checkStrings(en, ar.replace(/'notice\.ok':\s*'[^']*'/, ''), items).join()).toMatch(/Arabic text missing: notice\.ok/); });
  it('fails when an English Privacy string is missing', () => { expect(checkStrings(en.replace(/'privacy\.network\.text':\s*'[^']*'/, ''), ar, items).join()).toMatch(/English text missing: privacy\.network\.text/); });
  it('fails when an "Arabic" string is really English', () => { expect(checkStrings(en, ar.replace(/'notice\.title':\s*'[^']*'/, "'notice.title': 'Before you start'"), items).join()).toMatch(/not Arabic: notice\.title/); });
  it('fails when the notice or Privacy screen is not wired in', () => {
    expect(checkWiring({ ...files, app: files.app.replace('<FirstLaunchNotice', '<Nothing') }).join()).toMatch(/first-launch notice/);
    expect(checkWiring({ ...files, settings: files.settings.replace(/onOpenPrivacy/g, 'x') }).join()).toMatch(/Settings does not link/);
    expect(checkWiring({ ...files, privacy: '' }).join()).toMatch(/missing file: Privacy\.tsx/);
  });
});
