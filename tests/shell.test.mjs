// The app installs, and the files from the toolkit are looked at. Yours: add your own tests of logic beside the code, as src/<name>.test.ts.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const at = name => new URL(`../${name}`, import.meta.url);
const read = name => readFileSync(at(name), 'utf8');

test('the manifest can be installed', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  for (const key of ['name', 'short_name', 'start_url', 'display', 'theme_color', 'background_color']) expect(m[key], key).toBeTruthy();
  for (const size of ['192x192', '512x512']) expect(m.icons.some(i => i.sizes === size), size).toBe(true);
  for (const icon of m.icons) expect(existsSync(at(`public/${icon.src}`)), icon.src).toBe(true);
});

// The name of the installed app, one time: these tests hold each place that says it to this one. It stands nowhere else: not in the icon, a picture or the page.
const APP = 'ks fnt';

// KS-NAME. The address parts stay as they were at the first install: with another id a browser sees a new app.
test('the installed name is the one of all places, and it is still the same app', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  expect([m.name, m.short_name]).toEqual([APP, APP]);
  expect('id' in m).toBe(false);
  expect([m.start_url, m.scope]).toEqual(['./', './']);
  const page = read('index.html');
  expect(page).toContain('<title>fnt</title>');
  // These two would win over the manifest on some phones. The page has none: one that comes has to say the same.
  for (const [tag] of page.matchAll(/<meta[^>]*name="(?:apple-mobile-web-app-title|application-name)"[^>]*>/g)) expect(tag).toContain(`content="${APP}"`);
});

// ICON. Pedro chose the drawing: it changes only when he chooses again. The other files come from it with `npm run icons`.
test('the icon is the chosen one, and each file of it is there in its size', () => {
  expect(createHash('sha256').update(readFileSync(at('public/icon.svg'))).digest('hex')).toBe('7c13c1469145216ce925b3b512ba8adf4ac35fea07e4812e34cc0d0c31b27914');
  for (const [file, size] of [['public/icon-192.png', 192], ['public/icon-512.png', 512], ['public/icon-maskable-512.png', 512], ['docs/play/icon-512.png', 512]]) {
    const png = readFileSync(at(file));
    expect(png.toString('latin1', 1, 4), file).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([size, size]);
  }
  expect(readFileSync(at('docs/play/icon-512.png')).equals(readFileSync(at('public/icon-512.png')))).toBe(true);
  expect(readFileSync(at('public/icon-maskable-512.png')).equals(readFileSync(at('public/icon-512.png')))).toBe(false);
  // A launcher that cuts a shape gets the round form, and only that one: no file serves both.
  const { icons } = JSON.parse(read('public/manifest.webmanifest'));
  expect(icons.map(i => [i.src, i.sizes, i.purpose ?? 'any'])).toEqual([
    ['icon-192.png', '192x192', 'any'], ['icon-512.png', '512x512', 'any'], ['icon-maskable-512.png', '512x512', 'maskable'],
  ]);
  expect(read('index.html')).toContain('<link rel="apple-touch-icon" href="/icon-192.png">');
});

// STORE. The limits of Google Play: https://support.google.com/googleplay/android-developer/answer/9866151
test('the store pictures keep the limits of Google Play', () => {
  const look = file => { const png = readFileSync(at(`docs/play/${file}`)); expect(png.toString('latin1', 1, 4), file).toBe('PNG'); return { size: png.length, w: png.readUInt32BE(16), h: png.readUInt32BE(20), bits: png[24], colour: png[25] }; }; // colour 2: no alpha, 6: with alpha
  const icon = look('icon-512.png'), banner = look('feature-graphic-1024x500.png');
  expect([icon.w, icon.h, icon.bits, icon.colour]).toEqual([512, 512, 8, 6]);
  expect(icon.size).toBeLessThan(1024 * 1024);
  expect([banner.w, banner.h, banner.bits, banner.colour]).toEqual([1024, 500, 8, 2]);
  const listing = read('docs/play/listing.md');
  for (const [folder, least] of [['phone', 4], ['tablet-7', 2], ['tablet-10', 2]]) {
    const files = readdirSync(at(`docs/play/${folder}`));
    expect(files.length, folder).toBeGreaterThanOrEqual(least); expect(files.length, folder).toBeLessThanOrEqual(8);
    for (const name of files) {
      const p = look(`${folder}/${name}`), [short, long] = [p.w, p.h].sort((a, b) => a - b);
      expect(short, name).toBeGreaterThanOrEqual(320); expect(long, name).toBeLessThanOrEqual(3840); expect(long / short, name).toBeLessThanOrEqual(2);
      expect(p.colour, name).toBe(2); expect(listing, name).toContain(`\`${folder}/${name}\``);
    }
  }
});

test('the title of the store listing starts with the installed name and fits in 30 characters', () => {
  const [, used, title] = read('docs/play/listing.md').match(/\*\*App name\*\* \(30 at most, (\d+) used\)\s+```\n(.+)\n```/);
  expect(title.startsWith(`${APP}: `), title).toBe(true);
  expect(title.length).toBeLessThanOrEqual(30);
  expect(Number(used)).toBe(title.length);
  expect(read('docs/play/README.md'), 'the name for the Android project').toContain(`\`appName\` \`${APP}\``);
  expect(read('index.html'), 'the page').not.toMatch(/\bks\b/i);
});

test('the page links the manifest and registers the offline shell', () => {
  expect(read('index.html')).toMatch(/rel="manifest"/);
  expect(read('src/main.ts')).toMatch(/serviceWorker/);
});

test('npm test names each folder that came from the toolkit', () => {
  const words = JSON.parse(read('package.json')).scripts.test.split(' ');
  for (const folder of ['lib', 'engines', 'look']) if (existsSync(at(folder))) expect(words, `tools/taken.mjs ${folder}`).toContain(folder);
});
