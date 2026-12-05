import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const r = p => readFileSync(resolve(import.meta.dirname, p), 'utf8');
const manifest = r('android/app/src/main/AndroidManifest.xml'), nsc = r('android/app/src/main/res/xml/network_security_config.xml');
const cap = JSON.parse(r('capacitor.config.json')), gradle = r('android/app/build.gradle'), appPkg = JSON.parse(r('../app/package.json')), builder = r('../desktop/electron-builder.yml');

describe('application identity', () => {
  const strings = r('android/app/src/main/res/values/strings.xml');
  it('the app is named EchoVerse everywhere a user can see it, and the id follows the GitHub-style convention', () => {
    expect(cap.appName).toBe('EchoVerse'); expect(strings).toContain('<string name="app_name">EchoVerse</string>'); expect(strings).toContain('<string name="title_activity_main">EchoVerse</string>'); expect(builder).toContain('productName: EchoVerse');
    expect(cap.appId).toMatch(/^io\.github\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/);
  });
  it('the Java package, its folder and every id string agree (a mismatch stops the app from starting)', () => {
    const path = `android/app/src/main/java/${cap.appId.split('.').join('/')}/MainActivity.java`; expect(existsSync(resolve(import.meta.dirname, path)), path).toBe(true); expect(r(path)).toMatch(new RegExp(`^package ${cap.appId.replace(/\./g, '\\.')};`));
    expect(strings).toContain(`<string name="package_name">${cap.appId}</string>`); expect(strings).toContain(`<string name="custom_url_scheme">${cap.appId}</string>`); expect(gradle).toContain(`namespace "${cap.appId}"`);
  });
  it('no trace of the old placeholder id remains', () => { expect(manifest + gradle + strings + builder).not.toContain('org.example'); });
});

describe('Android package hardening', () => {
  it('requests NO permissions at all, in particular not INTERNET (the app makes no network connections)', () => {
    expect([...manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map(m => m[1])).toEqual([]); expect(manifest).not.toMatch(/<uses-permission[^>]*INTERNET/);
  });
  it('does not allow cloud backup of local data (attempts and recorded sessions)', () => expect(manifest).toMatch(/android:allowBackup="false"/));
  it('forbids cleartext (non-HTTPS) traffic in the manifest, the network config and the Capacitor config', () => {
    expect(manifest).toMatch(/android:usesCleartextTraffic="false"/); expect(manifest).toMatch(/networkSecurityConfig="@xml\/network_security_config"/);
    expect(nsc).toMatch(/cleartextTrafficPermitted="false"/); expect(nsc).not.toMatch(/cleartextTrafficPermitted="true"/); expect(nsc).not.toMatch(/<certificates src="user"/);
    expect(cap.server.cleartext).toBe(false); expect(cap.android.allowMixedContent).toBe(false);
  });
  it('serves the app over https://localhost from the built web bundle, with remote debugging off', () => {
    expect(cap.server.androidScheme).toBe('https'); expect(cap.webDir).toBe('../app/dist'); expect(cap.android.webContentsDebuggingEnabled).toBe(false); expect(cap.server.url).toBeUndefined();   // no remote web content
  });
  it('exports only the launcher activity', () => { expect((manifest.match(/android:exported="true"/g) ?? []).length).toBe(1); });
  it('the Android version name matches the app version', () => expect(gradle).toContain(`versionName "${appPkg.version}"`));
  it('Android and Windows use the same application id (set your own before release)', () => {
    expect(gradle).toContain(`applicationId "${cap.appId}"`); expect(builder).toContain(`appId: ${cap.appId}`);
  });
});
