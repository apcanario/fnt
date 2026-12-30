// One app with more than one theme (src/look.ts, docs/themes.md). The theme of fnt is empty, so its page is as before (docs/plans/pl-20/same.mjs compares two builds); another folder gives another look.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import own from '../src/front/theme.ts';
import { LOOK, stored } from '../src/look.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), read = f => readFileSync(join(ROOT, f), 'utf8'), all = (d, end) => readdirSync(join(ROOT, d), { recursive: true }).map(String).filter(f => f.endsWith(end) && !f.endsWith('.test.ts')).map(f => join(d, f));

test('the theme of fnt is empty: its page, its words and the place of what people saved', () => {
  expect(own).toEqual({}); expect([LOOK.rows, LOOK.key, LOOK.name, LOOK.offline, LOOK.slots, LOOK.words]).toEqual([null, null, 'fnt', true, {}, {}]);
  expect([LOOK.face('save', 'Save TTF'), LOOK.value('weight', 40, '40')]).toEqual([null, '40']); expect(read('index.html')).not.toMatch(/rows\.css/);
  expect([stored('fnt.font.'), stored('fnt.font.', 'other')]).toEqual(['fnt.font.', 'other fnt.font.']);
});
test('each name in the storage goes through stored()', () => {
  const by = all('src', '.ts').filter(f => /localStorage|sessionStorage|indexedDB|caches\./.test(read(f))); expect(by).toEqual(['src/main.ts']); expect(read('src/main.ts').match(/localStorage/g)).toHaveLength(1); // it gives the box to device.ts
  const names = read('src/ui/device.ts').split('\n').filter(l => /'fnt\./.test(l)); expect(names).toEqual(["const FONT = stored('fnt.font.'), OPEN = stored('fnt.open'), GONE = 'gone';"]);
});
test('each word that a theme can say is in the table of docs/themes.md', () => { const text = read('docs/themes.md'); for (const k of Object.keys(LOOK).filter(k => k !== 'rows')) expect(text, k).toMatch(new RegExp(`^\\| \`${k}\``, 'm')); });

test('the build lays a theme over the app from node_modules/ of another repo, with only the files of the package, and changes nothing there', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fnt-look-')), app = join(dir, 'node_modules/fnt'), theme = join(dir, 'theme'), out = join(dir, 'out');
  const go = (...more) => spawnSync(process.execPath, [join(app, 'tools/themed.mjs'), '--theme', theme, ...more], { cwd: dir, encoding: 'utf8' });
  try {
    const pack = JSON.parse(spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' }).stdout), files = (Array.isArray(pack) ? pack[0] : Object.values(pack)[0]).files.map(f => f.path);
    expect(files.filter(f => /^(docs|android|design|marketing|tests|backlog|portfolio)\/|\.test\.ts$/.test(f))).toEqual([]);
    for (const f of files) { mkdirSync(dirname(join(app, f)), { recursive: true }); cpSync(join(ROOT, f), join(app, f)); }
    // what npm brings there: the dependencies, and not what only this repo needs
    for (const p of ['vite', ...Object.keys(JSON.parse(read('package.json')).dependencies)]) symlinkSync(join(ROOT, 'node_modules', p), join(dir, 'node_modules', p), 'junction');
    cpSync(join(ROOT, 'tests/look'), theme, { recursive: true }); writeFileSync(join(theme, 'front/parts.css'), '.of-the-parts{color:red}'); mkdirSync(join(theme, 'public')); writeFileSync(join(theme, 'public/privacy.html'), 'of the theme');
    const got = go('--out', out, '--name', 'A & b'); expect(got.status, got.stderr).toBe(0);
    const page = readFileSync(join(out, 'index.html'), 'utf8'), made = end => readdirSync(join(out, 'assets')).filter(f => f.endsWith(end)).map(f => readFileSync(join(out, 'assets', f), 'utf8')).join('\n');
    expect(page).toContain('<title>A &amp; b</title>'); expect(page).not.toMatch(/rel="manifest"/); expect(page).toMatch(/tdm-reservation/); expect(readFileSync(join(out, 'privacy.html'), 'utf8')).toBe('of the theme');
    const css = made('.css'); for (const has of ['of-the-parts', '--strong', 'data-slot']) expect(css).toContain(has); for (const not of ['#deco', '--acc', 'DM Sans']) expect(css, 'a sheet of the page of fnt').not.toContain(not); expect(made('.js')).toContain('copy link');
    expect(readdirSync(app).sort()).toEqual([...new Set(files.map(f => f.split('/')[0]))].sort());
    // what would empty the folder of the app or of the theme is refused, and so is a folder that is no theme
    for (const bad of [app, dir, theme, join(app, 'docs/none'), join(theme, 'made')]) { const no = go('--out', bad); expect(no.status, bad).not.toBe(0); expect(no.stderr).toMatch(/choose another folder/); } expect(existsSync(join(theme, 'style.css'))).toBe(true);
    rmSync(join(theme, 'style.css')); const no = go('--out', out); expect(no.status).not.toBe(0); expect(no.stderr).toMatch(/the theme has no style\.css/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 60000);
