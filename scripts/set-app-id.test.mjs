import { describe, it, expect } from 'vitest';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setAppId, validateAppId } from './set-app-id.mjs';

const REAL = new URL('..', import.meta.url).pathname;
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'appid-'));
  for (const f of ['apps/android/capacitor.config.json', 'apps/android/android/app/build.gradle', 'apps/android/android/app/src/main/res/values/strings.xml', 'apps/desktop/electron-builder.yml', 'apps/desktop/main.cjs']) { mkdirSync(join(root, f, '..'), { recursive: true }); cpSync(join(REAL, f), join(root, f)); }
  const old = JSON.parse(readFileSync(join(root, 'apps/android/capacitor.config.json'), 'utf8')).appId, dir = join(root, 'apps/android/android/app/src/main/java', ...old.split('.'));
  mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'MainActivity.java'), `package ${old};\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`);
  return { root, old };
}
const r = (root, f) => readFileSync(join(root, f), 'utf8');

describe('application id', () => {
  it('accepts normal ids and rejects bad ones', () => {
    for (const ok of ['io.github.echoverse.ultrasound', 'org.my_app.v2', 'app.echoverse']) expect(validateAppId(ok), ok).toBeNull();
    for (const bad of ['echoverse', 'Io.github.x', 'io.github.1x', 'io..x', 'io.github.', 'io.github.new', 'io.class.app', 'io.github.x-y', 'io.github.x y', '', '../x.y', 'a.b;rm']) expect(validateAppId(bad), bad).not.toBeNull();
  });
  it('changes the id and name in every place, moves the Java package, and leaves nothing of the old id behind', () => {
    const { root, old } = fixture(); setAppId(root, 'io.github.testorg.echoverse', 'EchoVerse');
    expect(JSON.parse(r(root, 'apps/android/capacitor.config.json'))).toMatchObject({ appId: 'io.github.testorg.echoverse', appName: 'EchoVerse' });
    const gradle = r(root, 'apps/android/android/app/build.gradle'); expect(gradle).toContain('namespace "io.github.testorg.echoverse"'); expect(gradle).toContain('applicationId "io.github.testorg.echoverse"');
    const strings = r(root, 'apps/android/android/app/src/main/res/values/strings.xml'); expect(strings).toContain('<string name="package_name">io.github.testorg.echoverse</string>'); expect(strings).toContain('<string name="app_name">EchoVerse</string>');
    expect(r(root, 'apps/desktop/electron-builder.yml')).toContain('appId: io.github.testorg.echoverse'); expect(r(root, 'apps/desktop/electron-builder.yml')).toContain('productName: EchoVerse'); expect(r(root, 'apps/desktop/main.cjs')).toContain("title: 'EchoVerse'");
    const java = join(root, 'apps/android/android/app/src/main/java'); expect(readFileSync(join(java, 'io/github/testorg/echoverse/MainActivity.java'), 'utf8')).toMatch(/^package io\.github\.testorg\.echoverse;/);
    if (old !== 'io.github.testorg.echoverse') expect(existsSync(join(java, ...old.split('.'), 'MainActivity.java'))).toBe(false);
    for (const f of ['apps/android/capacitor.config.json', 'apps/android/android/app/build.gradle', 'apps/android/android/app/src/main/res/values/strings.xml', 'apps/desktop/electron-builder.yml']) if (old !== 'io.github.testorg.echoverse') expect(r(root, f), f).not.toContain(old);
  });
  it('is repeatable (running it twice changes nothing more) and refuses bad input without touching any file', () => {
    const { root } = fixture(); setAppId(root, 'io.github.testorg.echoverse', 'EchoVerse'); const snap = r(root, 'apps/android/android/app/build.gradle'); setAppId(root, 'io.github.testorg.echoverse', 'EchoVerse'); expect(r(root, 'apps/android/android/app/build.gradle')).toBe(snap);
    expect(() => setAppId(root, 'Bad Id')).toThrow(); expect(() => setAppId(root, 'io.github.ok.app', '../evil')).toThrow(); expect(r(root, 'apps/android/android/app/build.gradle')).toBe(snap);
  });
});
