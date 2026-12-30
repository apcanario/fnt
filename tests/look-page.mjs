// The same app with another theme: the named places of src/ui/rows.ts. The theme is tests/look/. Part of page.spec.mjs.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { serve } from 'toolkit/verify';

test.describe('another theme', () => {
  // one site with both homes, as two folders
  let site, dir; test.beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'fnt-look-')); execFileSync(process.execPath, ['tools/themed.mjs', '--theme', 'tests/look', '--out', join(dir, 'site/other'), '--name', 'other'], { stdio: ['ignore', 'ignore', 'inherit'] }); cpSync('dist', join(dir, 'site/fnt'), { recursive: true }); site = await serve(join(dir, 'site')); });
  test.afterAll(() => { site?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); });
  async function open(browser, [width, height], more = {}) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], ...more }), page = await context.newPage(), bad = [];
    page.on('pageerror', e => bad.push(e.message)); page.on('console', m => m.type() === 'error' && bad.push(m.text())); page.on('request', r => { if (!r.url().startsWith(site.origin) && !/^(blob|data):/.test(r.url())) bad.push(r.url()); });
    await page.goto(`${site.origin}/other/`); await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--made'));
    const key = k => page.locator(`[data-key="${k}"]`), pickOf = n => page.locator('[data-slot=tiles] [data-pick]:visible', { hasText: n }), slider = n => page.getByRole('slider', { name: n, exact: true });
    const small = () => page.evaluate(() => [...document.querySelectorAll('.places button, .places input, .places a, .places .s')].filter(e => e.offsetParent && !e.closest('[inert]')).map(e => [e.textContent || e.ariaLabel, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([n, r]) => `${n}: ${r.width} x ${r.height}`));
    return { page, key, pickOf, slider, small, end: async () => { expect(bad).toEqual([]); await context.close(); } };
  }
  const chosen = page => page.locator('#mine [aria-pressed=true]');
  const tops = (page, list) => page.evaluate(l => l.map(n => document.querySelector(`.places > [data-slot=${n}]`).getBoundingClientRect().top), list);

  test('a phone: each place has its keys, each group shows what it holds, and the words fill their place', async ({ browser }) => {
    const { page, key, pickOf, slider, small, end } = await open(browser, [390, 844]);
    expect(await page.title()).toBe('other'); await expect(page.locator('h1')).toHaveText('other'); await expect(page.locator('[data-slot=bar-start] a')).toHaveAttribute('href', '/create/'); await expect(page.locator('[data-slot=bar-end]')).toBeHidden(); expect(await page.locator('.places').getAttribute('data-home')).toBe('narrow');
    const y = await tops(page, ['bar', 'words', 'own', 'line', 'tiles', 'groups', 'foot']); expect([...y].sort((a, b) => a - b), 'one under the other').toEqual(y); await expect(page.locator('meta[name=theme-color]').first()).toHaveAttribute('content', '#101418');
    // one slider in sight; the first move makes a font of one's own, and the word behind it is that of the theme
    await expect(page.getByRole('slider')).toHaveCount(1); await slider('Weight').press('End'); await expect(chosen(page)).toHaveText('Mine 1'); await expect(slider('Weight')).toHaveAttribute('aria-valuetext', /^heavy/);
    await pickOf('Width').tap(); await expect(page.getByRole('slider')).toHaveCount(1); await expect(slider('Width')).toBeVisible(); await pickOf('Form of a, g').tap(); await key('a100').tap(); await expect(key('a100')).toHaveAttribute('aria-pressed', 'true');
    const size = () => page.evaluate(() => { const e = document.querySelector('#say'); return [parseFloat(e.style.fontSize) > 40, e.scrollHeight <= e.clientHeight, e.scrollWidth <= e.clientWidth]; }); await expect.poll(size).toEqual([true, true, true]);
    await key('more').tap(); await expect(slider('X-height')).toBeVisible(); expect(await small()).toEqual([]);
    // a form whose letters are not in the text brings them, and takes no word away
    await key('deco').tap(); await page.locator('#say').fill('lazy dog'); await page.locator('.box', { hasText: 'Closed tops' }).tap(); await expect(page.locator('#say')).toHaveValue('UVWY lazy dog'); expect(await small()).toEqual([]);
    await key('letter').tap(); await page.locator('.strip button', { hasText: /^B$/ }).tap(); await page.locator('.forms button').nth(1).tap(); await expect(page.locator('#say')).toHaveValue('B UVWY lazy dog'); expect(await small()).toEqual([]);
    await key('wrong').tap(); await page.locator('#ten button', { hasText: /^g$/ }).tap(); const copy = page.locator('#copy'); await expect(copy).toHaveText('Copy your result: g'); await copy.tap(); await expect(copy).toHaveText('copied'); expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/Mine 1 \(weight 137.* g/); expect(await small()).toEqual([]);
    await key('link').tap(); await expect(key('link')).toHaveText('copied'); expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/other\/#font=/); await end();
  });

  test('serifs: Decorative and Letter by letter say why they rest, and one key ends it', async ({ browser }) => {
    const { page, key, pickOf, slider, end } = await open(browser, [390, 844]); await pickOf('Serifs').tap(); await slider('Serifs').press('End');
    for (const g of ['deco', 'letter']) { await key(g).tap(); await expect(page.getByText('These only work without serifs.')).toBeVisible(); } await page.getByRole('button', { name: 'Set Serifs to 0' }).tap(); await expect(page.locator('.forms')).toBeVisible(); await expect(page.getByText('These only work without serifs.')).toBeHidden(); await end();
  });

  // Motion is on here, and the theme slides both: a door that moves loses no press
  test('the menu and the page are doors: a double tap is one tap, a new name and Delete with its way back, Escape', async ({ browser }) => {
    const { page, key, slider, small, end } = await open(browser, [390, 844], { reducedMotion: 'no-preference' }), root = page.locator('.places'), field = page.locator('.facts input');
    const twice = async e => { const b = await e.boundingBox(); await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2); };
    await twice(key('menu')); await expect(root).toHaveAttribute('data-door', ''); await expect(key('done')).toBeFocused(); await expect(page.locator('.facts')).toContainText('Move a slider and your own setting comes here.'); await expect(field).toBeHidden(); await expect(page.locator('#drop')).toBeHidden(); expect(await page.locator('[data-slot=tiles]').evaluate(e => e.inert)).toBe(true);
    await page.keyboard.press('Escape'); await expect(root).not.toHaveAttribute('data-door'); await expect(key('menu')).toBeFocused();
    await slider('Weight').press('End'); await page.keyboard.press('Escape'); await key('menu').focus(); await page.keyboard.press('Enter'); await field.fill('Rivers'); await field.press('Enter'); await expect(page.locator('[data-fact=this] b')).toHaveText('Rivers'); await field.fill('No'); await field.press('Escape'); await expect(field).toHaveValue('Rivers'); await expect(root).toHaveAttribute('data-door', ''); expect(await small()).toEqual([]);
    await twice(page.locator('#drop')); await expect(page.locator('#drop')).toHaveText('Undo delete'); await expect(page.locator('#mine button')).toHaveCount(0); await page.locator('#drop').focus(); await page.keyboard.press('Enter'); await expect(page.locator('#mine button')).toHaveText('Rivers'); await key('done').focus(); await page.keyboard.press('Enter'); await expect(root).not.toHaveAttribute('data-door');
    await twice(key('page')); await expect(key('page')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('.show')).toHaveCount(2); await page.locator('.dark h3').fill('Other'); await expect(page.locator('.light h3')).toHaveText('Other'); await page.keyboard.press('Escape'); await expect(key('page')).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('.show').first()).toBeHidden(); await end();
  });

  test('Save makes the font one time for a double tap, and says so; a failure is read by the eye', async ({ browser }) => {
    const { page, end } = await open(browser, [390, 844]), save = page.locator('#save'), files = []; page.on('download', d => files.push(d.suggestedFilename()));
    await expect(save).toHaveAccessibleName('Save TTF'); await expect(page.locator('[data-of=save]')).toHaveCount(1); const [file] = await Promise.all([page.waitForEvent('download'), save.dblclick()]); expect(file.suggestedFilename()).toMatch(/^Letter-Test-1-\w{3}\.ttf$/); expect(readFileSync(await file.path()).length).toBeGreaterThan(20000);
    await expect(save).toHaveAccessibleName('Save TTF'); await expect(page.locator('.places')).not.toHaveAttribute('data-making'); expect(files).toHaveLength(1); await expect(page.locator('#saved')).not.toHaveAttribute('data-seen');
    await page.evaluate(() => { URL.createObjectURL = () => { throw Error('no place'); }; console.error = () => {}; }); await save.focus(); await page.keyboard.press('Enter'); await expect(page.locator('#saved')).toHaveAttribute('data-seen', ''); await expect(page.locator('#saved')).toHaveText('The file was not made. Tap Save TTF again.'); await expect(save).toHaveAccessibleName('Save TTF'); await page.locator('#say').focus(); await page.keyboard.press('End'); await page.locator('[data-key=more]').tap(); await expect(page.locator('#saved')).not.toHaveAttribute('data-seen'); await end();
  });

  test('a row that is wider than its place has an arrow at each end that has more', async ({ browser }) => {
    const { page, end } = await open(browser, [390, 844], { reducedMotion: 'reduce' }), lane = page.locator('[data-slot=groups] .lane'), arrow = d => lane.locator(`.go[data-key=${d}]`);
    await expect(arrow('right')).toBeVisible(); await expect(arrow('left')).toBeHidden(); await arrow('right').tap(); await expect(arrow('left')).toBeVisible(); for (let i = 0; i < 4 && await arrow('right').isVisible(); i++) await arrow('right').tap(); await expect(arrow('right')).toBeHidden(); await expect(page.locator('[data-key=wrong]')).toBeInViewport({ ratio: 1 }); await end();
  });

  for (const [width, height] of [[667, 375], [844, 390], [932, 430]]) test(`${width} x ${height}, a phone on its side: the words at the left, the rows beside them, nothing cut`, async ({ browser }) => {
    const { page, key, small, end } = await open(browser, [width, height]), box = n => page.locator(`.places > [data-slot=${n}]`).boundingBox(); await expect(page.locator('.places')).not.toHaveAttribute('data-wide');
    for (const g of ['sliders', 'more', 'deco', 'letter', 'wrong']) { await key(g).evaluate(e => e.click()); const [w, o, r, f] = await Promise.all(['words', 'own', 'groups', 'foot'].map(box)); expect(o.x, g).toBeGreaterThanOrEqual(w.x + w.width - 1); expect(r.y + r.height, g).toBeLessThanOrEqual(f.y + 1); expect(f.y + f.height, g).toBeLessThanOrEqual(height + 1); expect(await small(), g).toEqual([]); } await end();
  });

  test('a large screen: three columns, all that a group holds is open; a turn to a small one keeps the controls', async ({ browser }) => {
    const { page, key, slider, small, end } = await open(browser, [1280, 800]); const x = await page.evaluate(() => ['groups', 'words', 'tiles'].map(n => document.querySelector(`.places > [data-slot=${n}]`).getBoundingClientRect().left)); expect([...x].sort((a, b) => a - b)).toEqual(x); expect(new Set(x).size).toBe(3);
    await expect(page.getByRole('slider')).toHaveCount(10); await expect(key('a0')).toBeVisible(); await expect(page.locator('[data-slot=line]')).toBeHidden(); expect(await small()).toEqual([]); await key('deco').click(); await expect(page.locator('.box:visible')).toHaveCount(10); await expect(page.locator('.wide')).toBeVisible();
    await key('sliders').click(); await page.setViewportSize({ width: 390, height: 844 }); await expect(page.getByRole('slider')).toHaveCount(1); await slider('Weight').press('End'); await expect(chosen(page)).toHaveText('Mine 1'); await page.setViewportSize({ width: 1280, height: 800 }); await expect(page.getByRole('slider')).toHaveCount(10); await end();
  });

  test('a finger moves the slider in its row, a tap on its name moves nothing, a tap on the bar goes there', async ({ browser }) => {
    const { page, slider, end } = await open(browser, [390, 844], { isMobile: true }), s = slider('Weight'), now = async () => Number(await s.getAttribute('aria-valuenow')), was = await now(), bar = await s.locator('.bar').boundingBox(), name = await s.locator('.n').boundingBox(), cdp = await page.context().newCDPSession(page);
    await page.touchscreen.tap(name.x + 4, name.y + 4); expect(await now()).toBe(was); await page.touchscreen.tap(bar.x + bar.width * .75, bar.y + bar.height / 2); expect(Math.abs(await now() - 75)).toBeLessThanOrEqual(1);
    const y = bar.y + bar.height / 2, touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] }); await touch('touchStart', bar.x + bar.width * .75); const from = bar.x + bar.width * .75 - 10; await touch('touchMove', from); /* the first 8 px only say that it is a slide */ for (let i = 1; i <= 10; i++) await touch('touchMove', from - bar.width * .05 * i); await touch('touchEnd'); expect(Math.abs(await now() - 25)).toBeLessThanOrEqual(2); await end();
  });

  for (const width of [360, 390, 1280]) test(`${width} px: a drag over all styles of Shape goes one way, and the bar does not move under the finger`, async ({ browser }) => {
    const { page, pickOf, slider, end } = await open(browser, [width, 800]); if (width < 900) await pickOf('Shape').click(); const s = slider('Shape'), at = async () => Number(await s.getAttribute('aria-valuenow')), bar = () => s.locator('.bar').boundingBox(), b = await bar(), y = b.y + b.height / 2, seen = [], places = new Set();
    await page.mouse.move(b.x, y); await page.mouse.down(); for (let x = 4; x <= b.width + 8; x += 4) { await page.mouse.move(b.x + x, y); seen.push(await at()); const { x: l, width: w } = await bar(); places.add(`${l} ${w}`); } await page.mouse.up();
    expect(seen).toEqual([...seen].sort((a, b) => a - b)); expect(seen.at(-1)).toBeGreaterThan(90); expect([...places]).toHaveLength(1); expect(b.width).toBeGreaterThan(80); await s.press('Home'); for (let i = 0; i < 21; i++) { await s.press('ArrowRight'); expect(await s.locator('.v').evaluate(e => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth), await s.locator('.v').textContent()).toBe(true); } await end();
  });

  test('the keyboard: a key with the focus does not stand under an arrow', async ({ browser }) => {
    const { page, key, end } = await open(browser, [390, 844], { reducedMotion: 'reduce' }); await key('sliders').focus();
    for (const g of ['more', 'deco', 'letter', 'wrong']) { await page.keyboard.press('Tab'); await expect(key(g)).toBeFocused(); await expect.poll(() => key(g).evaluate(e => { const r = e.getBoundingClientRect(); return [.1, .5, .9].every(k => e.contains(document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2))); }), g).toBe(true); } await end();
  });

  for (const [width, height] of [[320, 256], [480, 320]]) test(`${width} x ${height}: a very low window reaches Save, and the words have room`, async ({ browser }) => {
    const { page, key, end } = await open(browser, [width, height]); for (const g of ['sliders', 'deco']) { await key(g).evaluate(e => e.click()); await page.locator('#save').scrollIntoViewIfNeeded(); await expect(page.locator('#save')).toBeInViewport({ ratio: .99 }); const [w, o] = await Promise.all(['words', 'own'].map(n => page.locator(`.places > [data-slot=${n}]`).boundingBox())); expect(w.height).toBeGreaterThan(90); expect(o.x >= w.x + w.width - 1 || o.y >= w.y + w.height - 1, 'no row lies over the words').toBe(true); } await end();
  });

  test('what the page behind the eye has to say goes with it', async ({ browser }) => {
    const { page, key, end } = await open(browser, [390, 844]); await key('page').tap(); await page.locator('.dark h3').fill('Ÿ'); const lack = page.locator('#lack2'); await expect(lack).toBeVisible(); await key('page').focus(); await page.keyboard.press('Enter'); await expect(lack).toBeHidden(); await end();
  });

  test('high contrast: the chosen key and the place of a slider are seen', async ({ browser }) => {
    const { page, key, end } = await open(browser, [390, 844], { forcedColors: 'active' }); expect(await key('sliders').evaluate(e => getComputedStyle(e).outlineStyle)).toBe('solid'); const [knob, ground] = await page.evaluate(() => ['.s:not([hidden]) .k', '.places'].map(q => getComputedStyle(document.querySelector(q)).backgroundColor)); expect(knob).not.toBe(ground); await end();
  });

  test('two homes on one site: neither reads, changes or deletes what the other saved', async ({ browser }) => {
    const { page, key, slider, end } = await open(browser, [390, 844]), box = () => page.evaluate(() => ({ ...localStorage })), of = (b, own) => Object.fromEntries(Object.entries(b).filter(([k]) => k.startsWith('look ') === own));
    await slider('Weight').press('End'); await expect.poll(async () => Object.keys(of(await box(), true)).length).toBe(2); const theirs = of(await box(), true); expect(of(await box(), false)).toEqual({});
    await page.goto(`${site.origin}/fnt/`); await expect(page.locator('#nomine')).toBeVisible(); for (let i = 0; i < 2; i++) { await page.locator('#tests button').first().click(); await slider('Width').press(i ? 'Home' : 'End'); } await expect(page.locator('#mine button')).toHaveCount(2); expect(of(await box(), true)).toEqual(theirs); const ours = of(await box(), false); expect(Object.keys(ours).filter(k => k.startsWith('fnt.font.'))).toHaveLength(2);
    await page.goto(`${site.origin}/other/`); await expect(page.locator('#mine button')).toHaveText(['Mine 1']); await expect(slider('Weight')).toHaveAttribute('aria-valuenow', '100'); await key('menu').tap(); await page.locator('#drop').tap(); await expect(page.locator('#mine button')).toHaveCount(0); expect(of(await box(), false)).toEqual(ours);
    await page.goto(`${site.origin}/fnt/`); await expect(page.locator('#mine button')).toHaveCount(2); await end();
  });
});
