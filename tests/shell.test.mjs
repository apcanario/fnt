// The app installs, and the files from the toolkit are looked at. Yours: add your own tests of logic beside the code, as src/<name>.test.ts.
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const at = name => new URL(`../${name}`, import.meta.url);
const read = name => readFileSync(at(name), 'utf8');

test('the manifest can be installed', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  for (const key of ['name', 'short_name', 'start_url', 'display', 'theme_color', 'background_color']) expect(m[key], key).toBeTruthy();
  for (const size of ['192x192', '512x512']) expect(m.icons.some(i => i.sizes === size), size).toBe(true);
  for (const icon of m.icons) expect(existsSync(at(`public/${icon.src}`)), icon.src).toBe(true);
});

// KS-NAME. The address parts stay as they were at the first install: with another id a browser sees a new app.
test('the installed name is KS FNT, and it is still the same app', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  expect([m.name, m.short_name]).toEqual(['KS FNT', 'KS FNT']);
  expect('id' in m).toBe(false);
  expect([m.start_url, m.scope]).toEqual(['./', './']);
  const page = read('index.html');
  expect(page).toContain('<title>fnt</title>');
  // These two would win over the manifest on some phones. The page has none: one that comes has to say the same.
  for (const [tag] of page.matchAll(/<meta[^>]*name="(?:apple-mobile-web-app-title|application-name)"[^>]*>/g)) expect(tag).toContain('content="KS FNT"');
});

test('the title of the store listing starts with KS FNT and fits in 30 characters', () => {
  const [, used, title] = read('docs/play/listing.md').match(/\*\*App name\*\* \(30 at most, (\d+) used\)\s+```\n(.+)\n```/);
  expect(title).toMatch(/^KS FNT: /);
  expect(title.length).toBeLessThanOrEqual(30);
  expect(Number(used)).toBe(title.length);
});

test('the page links the manifest and registers the offline shell', () => {
  expect(read('index.html')).toMatch(/rel="manifest"/);
  expect(read('src/main.ts')).toMatch(/serviceWorker/);
});

test('npm test names each folder that came from the toolkit', () => {
  const words = JSON.parse(read('package.json')).scripts.test.split(' ');
  for (const folder of ['lib', 'engines', 'look']) if (existsSync(at(folder))) expect(words, `tools/taken.mjs ${folder}`).toContain(folder);
});
