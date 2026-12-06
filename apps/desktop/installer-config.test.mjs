import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The first-launch notice and the Privacy screen tell the learner that uninstalling removes all data.
// On Windows that is only true if the installer is configured to delete the app's data folder.
const yml = readFileSync(fileURLToPath(new URL('./electron-builder.yml', import.meta.url)), 'utf8');
const active = yml.split('\n').filter(l => !l.trim().startsWith('#')).join('\n');   // ignore comment lines

describe('Windows installer configuration', () => {
  it('deletes the app data on uninstall (the notice says "Uninstalling removes all data")', () => {
    expect(active).toMatch(/deleteAppDataOnUninstall:\s*true\b/);
    expect(active).not.toMatch(/deleteAppDataOnUninstall:\s*false\b/);
  });
  it('never publishes or checks for updates (the app makes no network requests)', () => {
    expect(active).toMatch(/^publish:\s*null\b/m);
  });
});
