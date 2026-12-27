// The files of the Android project that say the same thing as another file, and what may not come into them.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { android } from '../tools/launcher.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), app = f => read(`android/app/${f}`), config = JSON.parse(read('capacitor.config.json'));

/** Proposed; it can never change after the first upload to Play. docs/play/README.md says if Pedro has said yes. */
const ID = 'com.apcanario.fnt', at = ID.replaceAll('.', '/');

test('one package name, in each place where Android and the plugin read it', () => {
  expect(config.appId).toBe(ID);
  const gradle = app('build.gradle'), names = app('src/main/res/values/strings.xml');
  expect(gradle).toContain(`namespace = "${ID}"`);
  expect(gradle).toContain(`applicationId "${ID}"`);
  expect(names).toContain(`name="package_name">${ID}<`);
  expect(names).toContain(`name="custom_url_scheme">${ID}<`);
  for (const dir of [`src/main/java/${at}`, `src/test/java/${at}`]) {
    const files = readdirSync(new URL(`../android/app/${dir}`, import.meta.url));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(app(`${dir}/${f}`).startsWith(`package ${ID};\n`), f).toBe(true);
  }
  expect(read('docs/play/README.md')).toContain(ID);
  expect(read('src/native.ts')).toContain(`java/${at}/OutPlugin.java`);
});

test('the name under the icon is the installed name of the manifest', () => {
  const { name } = JSON.parse(read('public/manifest.webmanifest')), names = app('src/main/res/values/strings.xml');
  expect(config.appName).toBe(name);
  for (const n of ['app_name', 'title_activity_main']) expect(names).toContain(`name="${n}">${name}<`);
});

test('the version comes from package.json, the code from VERSION_CODE, and Play gets the target that it asks for', () => {
  const gradle = app('build.gradle');
  expect(gradle).toMatch(/versionName webVersion\n/);
  expect(gradle).toMatch(/versionCode buildCode\n/);
  expect(gradle).toContain('System.getenv("VERSION_CODE")');
  expect(read('android/variables.gradle')).toMatch(/compileSdkVersion = 36\n\s*targetSdkVersion = 36\n/);
});

test('one right, INTERNET, and no backup', () => {
  const m = app('src/main/AndroidManifest.xml');
  expect([...m.matchAll(/<uses-permission[^>]* android:name="([^"]+)"/g)].map(x => x[1])).toEqual(['android.permission.INTERNET']);
  expect(m).toContain('android:allowBackup="false"');
});

test('the launcher icons are the icon of the page (node tools/launcher.mjs)', () => {
  for (const [f, text] of Object.entries(android(read('public/icon.svg')))) expect(read(f), f).toBe(text);
});

test('the app is dark behind the page, as the page is', () => {
  const [, ground] = /--bg: (#[0-9a-f]{6})/.exec(read('src/app.css'));
  expect(config.android.backgroundColor).toBe(ground);
  expect(app('src/main/res/values/styles.xml')).toContain(`<color name="page">${ground}</color>`);
});

test('the release path and the workflow of the test APK build the same thing', () => {
  expect(JSON.parse(read('package.json')).scripts['build:android']).toBe('npm run build && cap sync android');
  expect(read('.agent/profile.toml')).toMatch(/\nandroid = "android" .*\nbuild = "npm run build:android" /);
  const flow = read('.github/workflows/apk.yml');
  expect(flow).toContain('npm run build:android');
  expect(flow).not.toMatch(/secrets\.|: write|pull_request|tags:/);
  for (const [, action] of flow.matchAll(/uses: (.+)/g)) expect(action).toMatch(/@[0-9a-f]{40} # v/);
});

test('the page and the plugin have the same names', () => {
  const java = app(`src/main/java/${at}/OutPlugin.java`), page = read('src/native.ts');
  expect(java).toContain('@CapacitorPlugin(name = "Out")');
  expect(page).toContain("NAME = 'Out'");
  expect(app(`src/main/java/${at}/MainActivity.java`)).toContain('registerPlugin(OutPlugin.class);');
  const calls = new Set([...page.matchAll(/call\('(\w+)'/g)].map(x => x[1])); expect([...calls].sort()).toEqual(['begin', 'save', 'share', 'write']);
  for (const m of calls) expect(java, m).toMatch(new RegExp(`@PluginMethod\\s+public void ${m}\\(PluginCall call\\)`));
  // the folder that the share sheet may read from
  expect(java).toContain('getCacheDir(), "out"');
  expect(app('src/main/res/xml/file_paths.xml')).toContain('<cache-path name="out" path="out/" />');
});
