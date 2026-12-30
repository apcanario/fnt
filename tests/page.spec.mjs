// The built page in Chromium. Yours: write a test here for each thing that a person can do.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { chromium, expect, test } from '@playwright/test';
import { serve, verifySite } from 'toolkit/verify';
import { GLYPHS } from '../src/engine/glyphs.ts';
import { VERSION } from '../src/engine/letters.ts';
import { MINE_1, MINE_1_LINE } from '../src/engine/mine.ts';
import { SHAPES, STYLES } from '../src/engine/styles.ts';
import './look-page.mjs'; // the same app with another theme

// A cloud container has a browser of its own, and not the build that this Playwright asks for. scripts/release/pwa.mjs does the same.
const BROWSER = '/opt/pw-browsers/chromium';
if (!process.env.VERIFY_CHROMIUM && !existsSync(chromium.executablePath()) && existsSync(BROWSER)) test.use({ launchOptions: { executablePath: BROWSER } });

// The rule pack, five widths in both themes. A rule that finds nothing to read is red, unless `allowEmpty` names it: put it in
// when the page has no such thing, take it out when it has. verify-report.json says which rule was red, and where.
verifySite({ base: 'dist', allowEmpty: ['images', 'diagram', 'shots', 'cover'] });

const SCREENS = { phone: { width: 360, height: 740 }, desk: { width: 1280, height: 800 } };

for (const [screen, viewport] of Object.entries(SCREENS)) for (const colorScheme of ['light', 'dark']) {
  test(`${screen}, ${colorScheme}: each file is in the build, and a reload with no network gives the same page`, async ({ browser }) => {
    const site = await serve('dist'), context = await browser.newContext({ viewport, colorScheme }), page = await context.newPage(), bad = [];
    const name = url => url.replace(site.origin, '');
    page.on('response', r => { if (r.status() >= 400) bad.push(`${name(r.url())}: ${r.status()}, not in the build. Import it, or put it in public/`); });
    page.on('requestfailed', r => bad.push(`${name(r.url())}: does not load`));
    page.on('pageerror', e => bad.push(`error in the page: ${e.message}`));
    try {
      await page.goto(site.origin, { waitUntil: 'networkidle' });
      await page.evaluate(() => navigator.serviceWorker.ready);
      const words = await page.locator('body').innerText();
      expect(bad).toEqual([]);
      site.close();
      await context.setOffline(true);
      await page.reload({ waitUntil: 'networkidle' });
      expect(await page.locator('body').innerText()).toBe(words);
      await expect.poll(() => made(page), 'the letters are made with no network').toMatch(/^made/);
      expect(bad, 'with no network').toEqual([]);
    } finally { await context.close(); site.close(); }
  });
}

for (const [width, height] of [[1000, 700], [390, 760]]) test(`${width} px: a reload keeps the place on the page`, async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage({ viewport: { width, height } }), place = () => page.evaluate(() => Math.round(scrollY));
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(200);
    await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); await page.waitForTimeout(200); expect(Math.abs(await place() - 400)).toBeLessThan(5);
  } finally { await page.close(); site.close(); }
});

// ---- a person with a phone: real touch events, three widths ----
const made = page => page.evaluate(() => document.documentElement.style.getPropertyValue('--made')); // a new name for each new font on the page
async function phone(browser, width, run, at = '', before = async () => {}) {
  const site = await serve('dist'), context = await browser.newContext({ viewport: { width, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), page = await context.newPage(), bad = [];
  page.on('pageerror', e => bad.push(String(e))); page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  page.on('request', r => { if (!r.url().startsWith(site.origin) && !/^(data|blob):/.test(r.url())) bad.push(`a request to ${r.url()}`); });
  await before(page); await page.goto(site.origin + at); await expect.poll(() => made(page)).toMatch(/^made/);
  const cdp = await context.newCDPSession(page), row = i => page.getByRole('slider').nth(i), chip = i => page.locator('#tests button').nth(i);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const idle = async () => { let n; do { n = await made(page); await page.waitForTimeout(120); } while (n !== await made(page) || await page.locator('.pick[data-busy=true]').count()); };
  const values = () => page.getByRole('slider').evaluateAll(l => l.map(e => Number(e.getAttribute('aria-valuenow'))));
  const knob = async i => { await row(i).evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(60); const b = await row(i).locator('.k').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const drag = async (i, dx) => { const [x, y] = await knob(i); await touch('touchStart', x, y); for (let k = 1; k <= 12; k++) { await touch('touchMove', x + dx * k / 12, y); await page.waitForTimeout(8); } await touch('touchEnd'); await idle(); };
  try { await run({ page, cdp, row, chip, touch, idle, values, knob, drag }); expect(bad).toEqual([]); } finally { await context.close(); site.close(); }
}

for (const width of [360, 430]) { // the other tests with a finger are at 390
  test(`${width} px: a finger moves one slider to both ends and no other one, a scroll changes nothing`, ({ browser }) => phone(browser, width, async ({ page, row, touch, values, knob, drag }) => {
    const others = (list, i) => list.filter((_, j) => j !== i);
    let before = await values(); await drag(1, 60); let now = await values();
    expect(now[1]).toBeGreaterThan(before[1]); expect(others(now, 1)).toEqual(others(before, 1));
    for (const i of width === 360 ? [0, 7] : [0]) for (const [dx, end] of [[width + 40, 100], [-width - 40, 0]]) { before = now; await drag(i, dx); now = await values(); expect(now[i]).toBe(end); await expect(row(i).locator('.w')).toHaveText(''); expect(others(now, i)).toEqual(others(before, i)); }
    for (const i of [2, 5]) { if (i === 5) await page.getByRole('slider', { name: 'Shape' }).press('ArrowRight'); // Intensity too, with a style
    before = await values(); const [, y] = await knob(i), top = await page.evaluate(() => scrollY); await touch('touchStart', 220, y);
    for (const x of [229, 231, 233]) { await touch('touchMove', x, y); await page.waitForTimeout(8); } expect(await values(), 'the slide has begun').not.toEqual(before);
    for (let k = 4; k <= 12; k++) { await touch('touchMove', 230, y - k * 14); await page.waitForTimeout(8); } await touch('touchEnd');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 50); expect(await values()).toEqual(before); }
  }));

  test(`${width} px: the fixed tests, the marks, a reload, letters that are not there`, ({ browser }) => phone(browser, width, async ({ page, chip, idle, values, drag }) => {
    for (let i = 0; i < 6; i++) { await chip(i).tap(); await idle(); } await chip(4).tap(); expect((await values()).slice(0, 10)).toEqual([36, 44, 82, 40, Math.round(100 / (SHAPES.length - 1)), 16, 0, 0, 0, 51]);
    const g = page.locator('#ten button').nth(3), line = page.locator('#line'), say = page.getByLabel('Your text');
    await g.tap(); await chip(0).tap(); await expect(g).toHaveAttribute('aria-pressed', 'false'); await chip(4).tap(); await expect(g).toHaveAttribute('aria-pressed', 'true');
    await expect(line).toHaveText(/^Letters 10g\. .*Test 5: wrong g\./); await expect(page.locator('#version')).toHaveText('letters 10g'); await expect(line).not.toHaveText(/Not opened/);
    const place = () => page.locator('#sliders').evaluate(e => e.offsetTop), before = await place(); await drag(1, 300);
    expect(await place(), 'nothing jumps when the text gets longer').toBe(before); expect(await say.evaluate(e => e.scrollHeight <= e.clientHeight + 2)).toBe(true);
    const words = await line.textContent(); expect(words).toContain('Mine 1'); await page.reload(); await expect(line).toHaveText(words); await page.getByRole('button', { name: 'Delete' }).tap(); await expect(line).not.toHaveText(/Mine 1/);
    const width = page.getByRole('slider', { name: 'Width' }); await width.press('ArrowRight'); await expect(width).toHaveAttribute('aria-valuenow', '46'); await width.press('PageDown'); await expect(width).toHaveAttribute('aria-valuenow', '36');
    const bar = await width.boundingBox(); await width.tap({ position: { x: 11 + (bar.width - 22) / 2, y: 40 } }); await expect(width).toHaveAttribute('aria-valuenow', '50');
    await page.evaluate(() => { const { t, ...old } = history.state; history.replaceState(old, ''); localStorage.clear(); /* the font is on the device too: the test below has it */ }); await page.reload(); await expect(line).toHaveText('Letters 10g. Test 1: opened, no letter marked. Not opened: Test 2, 3, 4, 5, 6.'); // a memory in an older shape
    await say.fill('Olá, avó: ação & pão, 5 €'); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.'); await say.fill('Ola\u0301 c\u0327a\u0303o'); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.'); await say.fill('Olá fox ő ж'); await expect(page.locator('#lack')).toHaveText('Not drawn yet: ő ж');
  }));
}

test('no slider changes the form of g: one storey without a choice, a chosen form stays, and a kept page keeps the form that it showed', ({ browser }) => phone(browser, 390, async ({ page, idle }) => {
  const g = page.getByRole('slider', { name: 'Form of g' }), serifs = page.getByRole('slider', { name: 'Serifs' }), says = async (words, value) => { await expect(g.locator('.v')).toHaveText(words); await expect(g).toHaveAttribute('aria-valuenow', value); }, one = () => says('One storey', '0'), two = () => says('Two storeys', '100');
  await one(); await g.press('Home'); await expect(page.locator('#line')).not.toHaveText(/Mine 1/); for (let i = 0; i < 4; i++) await serifs.press('PageUp'); await expect(serifs).toHaveAttribute('aria-valuenow', '40'); await one(); await expect(page.locator('#line')).toHaveText(/g with one storey/); await serifs.press('End'); await one();
  await g.press('End'); await two(); await serifs.press('Home'); await two(); await expect(page.locator('#line')).toHaveText(/g with two storeys/); await serifs.press('End'); await two(); await g.press('Home'); await one(); await idle(); await page.reload(); await one();
  await page.evaluate(() => { const m = structuredClone(history.state); m.store.at(-1).s.g = null; history.replaceState(m, ''); }); await page.reload(); await two(); await serifs.press('Home'); await two(); await idle(); await page.reload(); await two(); // kept before December 27, when nobody had chosen: with serifs it was drawn with two storeys
}));

test('a font kept with letters 10f keeps the whole g of its style; a slide to another style and back too, another style ends it', ({ browser }) => phone(browser, 390, async ({ page, idle }) => {
  const line = page.locator('#line'), shape = page.getByRole('slider', { name: 'Shape' }), mark = /g with one storey, whole as in letters 10f, letters of Ring notes at intensity 60/; await page.getByRole('slider', { name: 'Width' }).press('ArrowRight'); await idle();
  await page.evaluate(() => { const m = structuredClone(history.state); m.letters = '10f'; Object.assign(m.store.at(-1).s, { style: 'rings', much: 60, serifs: 90, g: null }); history.replaceState(m, ''); }); await page.reload(); await expect(line).toHaveText(mark); await idle(); await page.reload(); await expect(line).toHaveText(mark); await shape.scrollIntoViewIfNeeded();
  const bar = await shape.boundingBox(), at = Number(await shape.getAttribute('aria-valuenow')), x = v => bar.x + 11 + (bar.width - 22) * v / 100, y = bar.y + bar.height - 14; await page.mouse.move(x(at), y); await page.mouse.down(); await page.mouse.move(x(at) - 10, y); /* from here the slider counts */ await page.mouse.move(x(at) - 70, y, { steps: 6 }); await expect(shape).not.toHaveAttribute('aria-valuenow', `${at}`); await page.mouse.move(x(at) - 10, y, { steps: 6 }); await page.mouse.up(); await expect(line).toHaveText(mark);
  await shape.press('ArrowLeft'); await expect(line).not.toHaveText(/whole as in/);
}));

test('Form of a and Form of g are sliders with two steps, for a finger, a tap and keys, and each one changes its letter', ({ browser }) => phone(browser, 360, async ({ page, idle, drag, values }) => {
  const say = page.getByLabel('Your text'), look = async () => { await idle(); return (await say.screenshot({ animations: 'disabled' })).toString('base64'); }, line = page.locator('#line');
  for (const [i, k, names] of [[10, 'a', ['Two storeys', 'One storey']], [11, 'g', ['One storey', 'Two storeys']]]) {
    const row = page.getByRole('slider', { name: `Form of ${k}` }), at = async n => { await expect(row.locator('.v')).toHaveText(names[n]); await expect(row).toHaveAttribute('aria-valuenow', `${100 * n}`); }, word = n => new RegExp(`${k} with ${names[n].toLowerCase()}`);
    await say.fill(k === 'a' ? 'banana' : 'eggs'); const before = await look(), rest = (await values()).filter((_, j) => j !== i); await at(0);
    await drag(i, 60); await at(0); await drag(i, 200); await at(1); await expect(line).toHaveText(word(1)); const other = await look(); expect(other, 'another letter').not.toBe(before); expect((await values()).filter((_, j) => j !== i), 'no other slider moved').toEqual(rest);
    await row.press('ArrowLeft'); await at(0); expect(await look(), 'and back').toBe(before); await row.press('ArrowRight'); await at(1); const b = await row.boundingBox(); await row.tap({ position: { x: 30, y: 40 } }); await at(0); await row.tap({ position: { x: b.width - 30, y: 40 } }); await at(1);
  }
}));

test('all 95 characters of a basic keyboard are drawn', ({ browser }) => phone(browser, 390, async ({ page, idle }) => {
  const keys = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join(''), lack = page.locator('#lack'), before = await made(page);
  await page.getByLabel('Your text').fill(`${keys}\u0416`); await expect(lack).toHaveText('Not drawn yet: \u0416'); // it still says what is not there
  await page.getByLabel('Your text').fill(keys); await expect(lack).toHaveText('Tap the text to write your own.'); await idle(); expect(await made(page)).not.toBe(before);
}));

test('after a quick slide the next tap on a button counts', ({ browser }) => phone(browser, 390, async ({ page, row, chip, touch }) => {
  const y = (await row(1).boundingBox()).y + 40, b = await chip(1).boundingBox(), before = await row(1).getAttribute('aria-valuenow');
  await page.evaluate(() => { window.taps = { up: 0, click: 0 }; document.querySelector('#tests').addEventListener('pointerup', () => taps.up++); document.querySelector('#tests').addEventListener('click', () => taps.click++); });
  const level = [[22, 0], [44, 0], [66, 0], [88, 0], [110, 0]], back = level.map(([x, y]) => [-x, y]), slope = level.map(([x]) => [x, -0.8 * x]), there = [[25, 0], [50, 3], [60, 6], [40, 9], [8, 12]], strokes = [level, back, slope, there, slope, there, slope, there];
  for (let i = 1; i <= strokes.length; i++) {
    await touch('touchStart', 180, y); for (const [dx, dy] of strokes[i - 1]) await touch('touchMove', 180 + dx, y + dy); await touch('touchEnd'); // it leaves the glass while it moves
    if (i === 1) expect(await row(1).getAttribute('aria-valuenow'), 'the slide moved the slider').not.toBe(before);
    await touch('touchStart', b.x + 20, b.y + 20); await touch('touchEnd');
    await expect.poll(() => page.evaluate(() => taps), { message: `tap ${i}`, timeout: 1500 }).toEqual({ up: i, click: i });
  }
}));

// WebKit sends no pointercancel when the page scrolls, or when it stays still after a turn (measured in WebKitGTK 2.52). Chromium always sends one, so these are the events of WebKit, by hand
test('with no pointercancel, a finger that turns up or down leaves the slider as it was, and a slide begins with no jump', ({ browser }) => phone(browser, 390, async ({ row }) => {
  const width = row(1), start = Number(await width.getAttribute('aria-valuenow'));
  const go = moves => width.evaluate((e, moves) => {
    e.setPointerCapture = () => {}; const b = e.getBoundingClientRect(), x = b.x + 150, y = b.y + 40, seen = [];
    const send = (type, [dx, dy]) => { e.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, bubbles: true, buttons: type === 'pointerup' ? 0 : 1, clientX: x + dx, clientY: y + dy })); seen.push(Number(e.getAttribute('aria-valuenow'))); };
    send('pointerdown', [0, 0]); for (const m of moves) send('pointermove', m); send('pointerup', moves.at(-1)); return seen;
  }, moves);
  const small = await go([[9, 0], [14, 0], [14, -14], [20, -40], [30, -90]]); expect(small[2], 'the small slide had begun').toBeGreaterThan(start); expect(small.at(-1), 'across, then up').toBe(start);
  for (const way of [-1, 1]) expect(new Set(await go([[0, 10 * way], [0, 20 * way], [30, 20 * way], [60, 20 * way], [120, 20 * way]])), 'up or down, then across').toEqual(new Set([start]));
  const slide = await go([[4, 0], [9, 0], [12, 0], [30, 4], [60, 30], [60, 90]]); expect(slide.slice(0, 3), 'no jump at the first touch').toEqual([start, start, start]);
  expect(slide[3] - start, 'and none after it').toBeLessThan(3); expect(slide[5]).toBeGreaterThan(slide[4]); expect(slide.at(-1), 'a longer slide stays, also when the finger drifts').toBe(slide[5]);
}));

test('a mouse that lets go outside of a slider moves nothing when it comes back', async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage({ viewport: SCREENS.desk }), width = page.getByRole('slider', { name: 'Width' });
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); const b = await width.boundingBox(), x = b.x + b.width / 2, y = b.y + 40, value = await width.getAttribute('aria-valuenow');
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 90); await page.mouse.up(); await page.mouse.move(x, y); await page.mouse.move(x + 90, y, { steps: 5 }); expect(await width.getAttribute('aria-valuenow')).toBe(value);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 90, y, { steps: 5 }); await page.mouse.up(); expect(await width.getAttribute('aria-valuenow')).not.toBe(value);
    // and in the middle of a slide: the next move comes with no button, and the page goes on as after a finger that lifts
    const line = page.locator('#line'), was = await line.textContent(); await page.mouse.down(); await page.mouse.move(x, y, { steps: 5 }); expect(await line.textContent(), 'while it slides the line waits').toBe(was);
    await width.evaluate(e => e.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, buttons: 0, bubbles: true }))); await expect(line).not.toHaveText(was); await page.mouse.up();
  } finally { await page.close(); site.close(); }
});

test('Smooth to square stands at five places with a name, for keys and for a finger, and End cut rests with it', ({ browser }) => phone(browser, 390, async ({ page, row, idle, drag }) => {
  const square = page.getByRole('slider', { name: 'Smooth to square' }), cut = page.getByRole('slider', { name: 'End cut' }), say = page.getByLabel('Your text'), smooth = await say.screenshot({ animations: 'disabled' }), names = ['Smooth', 'Eight sides', 'Six sides', 'Cut corners', 'Square'];
  await page.getByText('More sliders').tap(); await expect(cut.locator('.w')).toHaveText(''); for (const [key, name] of [['Home', 'Level'], ['ArrowRight', '1'], ['End', 'Upright']]) { await cut.press(key); await expect(cut.locator('.v')).toHaveText(name); } for (let i = 0; i < 5; i++) await cut.press('PageDown'); await expect(cut.locator('.v')).toHaveText('Square to the curve'); await idle(); const pictures = [smooth.toString('base64')];
  for (const [i, name] of names.entries()) { if (i) await square.press('ArrowRight'); await expect(square.locator('.v')).toHaveText(name); await expect(square).toHaveAttribute('aria-valuenow', `${25 * i}`); await idle(); if (i) pictures.push((await say.screenshot({ animations: 'disabled' })).toString('base64')); }
  expect(new Set(pictures).size, 'five pictures').toBe(5); await expect(cut.locator('.w')).toHaveText('rests with Smooth to square'); expect(await cut.locator('.w').evaluate(e => e.scrollWidth <= e.clientWidth), 'the message fits').toBe(true); const before = await say.screenshot({ animations: 'disabled' }); await cut.press('End'); await idle(); expect((await say.screenshot({ animations: 'disabled' })).equals(before), 'End cut changes nothing').toBe(true);
  const a = page.getByRole('slider', { name: 'Form of a' }), why = a.locator('.w'); await expect(why).toHaveText('two storeys at Square'); await a.press('End'); await expect(a).toHaveAttribute('aria-valuenow', '0'); await square.press('ArrowLeft'); await expect(why).toHaveText('two storeys at Cut corners'); expect(await why.evaluate(e => e.scrollWidth <= e.clientWidth), 'the message fits').toBe(true);
  await square.press('Home'); await expect(square.locator('.v')).toHaveText('Smooth'); await expect(cut.locator('.w')).toHaveText(''); await expect(why).toHaveText(''); await a.press('End'); await expect(a).toHaveAttribute('aria-valuenow', '100'); await drag(6, 90); const now = Number(await row(6).getAttribute('aria-valuenow')); expect(now).toBeGreaterThan(0); expect(now % 25).toBe(0);
}));

test('the sliders under the fold move, each goes from 0 to 100, and an arrow goes to the next number inside', ({ browser }) => phone(browser, 390, async ({ page, chip, idle, values, drag }) => {
  const fold = page.locator('#fold'); await expect(fold).not.toHaveAttribute('open'); await chip(2).tap(); await idle(); await page.getByText('More sliders').tap();
  const before = await values(); for (const [i, dx] of [[12, 60], [13, -80], [14, 50]]) await drag(i, dx); const now = await values(); // 10 and 11 are the two forms
  expect(now[12]).toBeGreaterThan(before[12]); expect(now[13]).toBeLessThan(before[13]); expect(now[14]).toBeGreaterThan(before[14]); expect(now.slice(0, 12)).toEqual(before.slice(0, 12));
  const high = page.getByRole('slider', { name: 'X-height' }), line = page.locator('#line'); // the line has the numbers inside, so an old line still says the same letters
  for (const [key, seen, inside] of [['Home', '0', '-25'], ['End', '100', '150'], ['ArrowLeft', '99', '149'], ['ArrowLeft', '99', '148']]) { await high.press(key); await expect(high).toHaveAttribute('aria-valuenow', seen); await expect(high.locator('.v')).toHaveText(seen); await expect(line).toContainText(`x-height ${inside},`); }
  const rows = page.getByRole('slider'), n = await rows.count(); expect(n).toBe(23); for (let i = 0; i < n; i++) { if (i === 6) await page.getByRole('slider', { name: 'Shape' }).press('Home'); /* with a style at Intensity 100 the others rest */ if (i === 10) await page.getByRole('slider', { name: 'Smooth to square' }).press('Home'); /* a has two forms again */ for (const [key, end] of [['Home', '0'], ['End', '100']]) { await rows.nth(i).press(key); await expect(rows.nth(i)).toHaveAttribute('aria-valuenow', end); } } // whatever the others are
  await page.getByText('More sliders').tap(); await expect(fold).not.toHaveAttribute('open');
}));

// Old print at 30 and ink traps at 50, with the keys
async function wear(page) {
  if (!await page.locator('#fold').getAttribute('open').then(o => o !== null)) await page.getByText('More sliders').tap();
  for (const [name, n] of [['Old print', 3], ['Ink traps', 5]]) for (let i = 0; i < n; i++) await page.getByRole('slider', { name }).press('PageUp');
}

test('ink traps show on the page, and when the finger lifts the letters are drawn one more time, in full', ({ browser }) => phone(browser, 390, async ({ page, idle, touch, knob }) => {
  const say = page.getByLabel('Your text'), plain = await say.screenshot({ animations: 'disabled' });
  await page.getByText('More sliders').tap(); const traps = page.getByRole('slider', { name: 'Ink traps' }); await traps.press('End'); await expect(traps).toHaveAttribute('aria-valuenow', '100'); await idle();
  expect((await say.screenshot({ animations: 'disabled' })).equals(plain)).toBe(false);
  const slide = async () => { const [x, y] = await knob(1); await touch('touchStart', x, y); for (const dx of [12, 20, 28]) { await touch('touchMove', x + dx, y); await page.waitForTimeout(30); } await idle(); const held = await made(page); await touch('touchEnd'); await idle(); expect(await made(page)).not.toBe(held); };
  await slide(); await traps.press('Home'); for (let i = 0; i < 3; i++) await page.getByRole('slider', { name: 'Old print' }).press('PageUp'); await idle(); await slide(); // with ink traps alone, then with Old print alone
}));

test('the letters follow the finger, with a processor four times slower', ({ browser }) => phone(browser, 390, async ({ page, cdp, chip, idle, touch, knob }) => {
  await page.evaluate(() => { // from the finger to the picture with the new font
    window.took = []; let t = 0, name = ''; const style = document.documentElement.style;
    addEventListener('pointermove', () => { t ||= performance.now(); }, true);
    new MutationObserver(() => { const now = style.getPropertyValue('--made'); if (now === name || !t) return; name = now; const t0 = t; t = 0; requestAnimationFrame(() => requestAnimationFrame(() => window.took.push(performance.now() - t0))); }).observe(document.documentElement, { attributeFilter: ['style'] });
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const [name, i] of [['Test 1', 0], ['Test 3, with Old print and ink traps', 2], ['Test 1, on its way to Creatrio', 0]]) {
    await chip(i).tap(); await idle(); if (i) await wear(page); if (name.includes('Creatrio')) { await reach(page.getByRole('slider', { name: 'Shape' }), 'Creatrio'); await idle(); } const [x, y] = await knob(1); await page.evaluate(() => { window.took.length = 0; }); await touch('touchStart', x, y); await touch('touchMove', x + 12, y);
    for (let k = 0; k < 14; k++) { const n = await page.evaluate(() => window.took.length); await touch('touchMove', x + 20 + (k % 2 ? 24 : 0) + k, y); await expect.poll(() => page.evaluate(() => window.took.length), { intervals: [10] }).toBeGreaterThan(n); }
    await touch('touchEnd'); await idle(); const ms = (await page.evaluate(() => window.took)).sort((a, b) => a - b), half = Math.round(ms[ms.length >> 1]);
    console.log(`one step of ${name}: half under ${half} ms, slowest but one ${Math.round(ms.at(-2))} ms`);
    expect(half, 'a wide limit: the time depends on the machine').toBeLessThan(250);
  }
}));

for (const width of [360, 390]) for (const at of ['', '/?try=decorative']) test(`${width} px, address "${at}": the decorative letters are on the page, all off, and no word is cut`, ({ browser }) => phone(browser, width, async ({ page, idle }) => { // the second address is the old one, from the time of a first look
  const group = page.locator('#deco'), boxes = group.locator('.box'), lack = page.locator('#lack'), top = () => group.evaluate(e => e.offsetTop);
  const cut = () => page.locator('#lack, #deco h2, #deco p, #deco button, #deco span, #deco small, #deco summary').evaluateAll(l => l.filter(e => e.clientWidth && (e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1)).map(e => e.textContent));
  await expect(group.getByRole('heading', { name: 'Decorative letters' })).toBeVisible(); await expect(group.getByRole('group', { name: 'Decorative letters' })).toBeVisible();
  await expect(group.getByRole('checkbox', { checked: false })).toHaveCount(11); await expect(page.locator('#line')).toHaveText(/^Letters 10g\. Test 1: opened, no letter marked\./); expect(await cut()).toEqual([]);
  await page.getByLabel('Your text').fill('only small'); await idle(); const place = await top();
  for (let i = 0; i < 10; i++) { await boxes.nth(i).tap(); await expect(lack).toContainText('None of these are in your text yet, so type a capital'); expect(await cut()).toEqual([]); expect(await top(), 'nothing jumps when the hint has two lines').toBe(place); }
  await page.getByRole('button', { name: 'All plain' }).tap(); const mix = group.getByRole('checkbox', { name: 'Mix plain and changed letters in one word' }); await expect(mix).toContainText('Type small letters for the plain ones and capitals for the changed ones');
  await mix.tap(); await expect(mix).toContainText('Now tick a box as well, or every letter just stays plain'); expect(await cut()).toEqual([]);
  await mix.tap(); await group.locator('summary').tap(); await expect(group.locator('.strip button:visible')).toHaveCount(35); for (const b of await group.locator('.strip button').all()) { await b.tap(); expect(await cut(), await b.innerText()).toEqual([]); }
  await page.locator('#tests button').nth(4).tap(); await expect(group).toContainText('These only work without serifs.'); expect(await cut()).toEqual([]);
}, at));

test('the decorative boxes: tick, combine, undo, and what they need', ({ browser }) => phone(browser, 390, async ({ page, row, chip, idle }) => {
  const box = name => page.getByRole('checkbox', { name: new RegExp(`^${name}`) }), line = page.locator('#line'), on = (name, state) => expect(box(name)).toHaveAttribute('aria-checked', state);
  for (const b of await page.locator('#deco button:visible').all()) { const { width, height } = await b.boundingBox(); expect(Math.min(width, height), await b.innerText()).toBeGreaterThanOrEqual(44); }
  const was = await made(page); await box('A slash').tap(); await expect.poll(() => made(page)).not.toBe(was); await on('A slash', 'true'); await expect(line).toContainText('slash 0 O Q');
  await box('Dot inside').tap(); await on('A slash', 'mixed'); await expect(box('A slash')).toContainText('O 0: Dot inside'); await on('Dot inside', 'true'); await expect(line).toContainText('slash Q'); await box('Dot inside').tap(); await on('A slash', 'true'); // the letter gets the form back that it had
  await page.getByLabel('Your text').fill('only small letters'); await idle(); await box('Closed tops').tap(); await expect(page.locator('#lack')).toContainText('type a capital U V W Y'); await chip(1).tap(); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.'); // no box is ticked in this setting
 
  await chip(4).tap(); await idle(); await expect(box('Closed tops')).toBeDisabled(); await page.getByRole('button', { name: 'Set Serifs to 0' }).tap(); await expect(box('Closed tops')).toBeEnabled(); expect(await row(3).getAttribute('aria-valuenow')).toBe('0');
  await page.locator('#deco summary').tap(); await page.getByRole('button', { name: 'A', exact: true }).tap(); await page.getByRole('button', { name: 'Bent bar' }).tap(); await expect(line).toContainText('bent bar A'); await page.getByRole('button', { name: 'All plain' }).tap(); await expect(line).not.toContainText('bent bar A'); await page.getByRole('button', { name: 'Undo All plain' }).tap(); await expect(line).toContainText('bent bar A');
  await page.locator('#deco .forms button', { hasText: 'Low bar' }).press('Enter'); await expect(line).toContainText('low bar A'); await expect(page.locator('#deco .forms button', { hasText: 'Low bar' })).toBeFocused(); // the keyboard stays where it was
  await page.getByRole('button', { name: 'All plain' }).press('Enter'); await expect(page.getByRole('button', { name: 'Undo All plain' })).toBeFocused(); await page.keyboard.press('Enter'); await expect(line).toContainText('low bar A');
}));

// the letters of the saved file against those on the page: which part of the ink is in another place
async function compare(page, file, text) {
  return page.evaluate(async ([bytes, text, glyphs]) => {
    const face = new FontFace('saved', new Uint8Array(bytes)); await face.load(); document.fonts.add(face); const live = getComputedStyle(document.documentElement).getPropertyValue('--made'), c = new OffscreenCanvas(300, 320).getContext('2d', { willReadFrequently: true });
    const width = font => { c.font = `200px ${font}`; return c.measureText(text).width; };
    const draw = (font, letter) => { c.clearRect(0, 0, 300, 320); c.font = `160px ${font}`; c.fillText(letter, 40, 220); const d = c.getImageData(0, 0, 300, 320).data, on = new Uint8Array(d.length / 4); for (let i = 0; i < on.length; i++) on[i] = d[4 * i + 3] >> 7; return on; };
    const off = (a, b) => { let ink = 0, other = 0; for (let i = 0; i < a.length; i++) { ink += a[i]; if (a[i] !== b[i]) other++; } return other / ink; };
    return { widths: [width(live), width('saved')], letters: [...glyphs].map(letter => { const page = draw(live, letter), base = letter.normalize('NFD')[0]; return { letter, same: off(page, draw('saved', letter)), lost: base === letter ? null : off(page, draw('saved', base)) }; }) };
  }, [[...readFileSync(await file.path())], text, GLYPHS]);
}
async function sanitized(file, name) {
  const { stdout, stderr } = await promisify(execFile)('python3', ['-m', 'ots', await file.path()]).catch(e => { throw Error(`the sanitizer refused ${name}, or it is not there (pip install -r requirements.txt): ${e.stderr}`); });
  expect(stdout + stderr).not.toMatch(/WARNING|ERROR/);
}

const nameAt = i => i ? (STYLES[SHAPES[i]]?.name ?? 'Round') : 'None';
const reach = async (shape, name) => { await shape.press('Home'); for (let i = 0; i < SHAPES.length && await shape.locator('.v').textContent() !== name; i++) await shape.press('ArrowRight'); await expect(shape.locator('.v')).toHaveText(name); }; // with the keys

for (const width of [320, 360]) test(`${width} px: two buttons beside the name of Shape go through all styles, one at a time, and a screen reader hears each name`, ({ browser }) => phone(browser, width, async ({ page, idle }) => {
  const shape = page.getByRole('slider', { name: 'Shape', exact: true }), next = page.getByRole('button', { name: 'Next shape' }), back = page.getByRole('button', { name: 'Previous shape' }), heard = page.locator('.said'), place = () => next.evaluate(e => { const b = e.getBoundingClientRect(); return [b.x, b.width, b.height]; }), at = await place();
  await expect(back).toHaveAttribute('aria-disabled', 'true'); expect(at.slice(1)).toEqual([44, 44]); await expect(heard).toHaveText('');
  for (let i = 1; i < SHAPES.length; i++) {
    await expect(next).not.toHaveAttribute('aria-disabled'); await next.tap(); await expect(shape.locator('.v')).toHaveText(nameAt(i)); await expect(shape).toHaveAttribute('aria-valuetext', nameAt(i)); await expect(heard).toHaveText(nameAt(i));
    expect(await place(), 'the button stays under the finger').toEqual(at); expect(await shape.locator('.v').evaluate(e => e.scrollWidth <= e.clientWidth && e.offsetHeight <= 44), `${nameAt(i)} fits`).toBe(true);
  }
  await expect(next).toHaveAttribute('aria-disabled', 'true'); await next.tap({ force: true }); /* or it waits until the button is active */ await expect(shape).toHaveAttribute('aria-valuenow', '100'); await back.tap(); await expect(shape.locator('.v')).toHaveText(nameAt(SHAPES.length - 2)); await idle();
  await shape.tap({ position: { x: 20, y: 30 } }); await expect(shape.locator('.v'), 'a tap on the word Shape moves nothing').toHaveText(nameAt(SHAPES.length - 2));
}));

test('a style comes when it is chosen: the page says so, keeps the letters until then, and shows the base letter when it does not come', async ({ browser }) => {
  const site = await serve('dist'), context = await browser.newContext({ viewport: { width: 390, height: 760 }, serviceWorkers: 'block' }), page = await context.newPage(), asked = []; let go = () => {};
  page.on('request', r => { asked.push(r.url().split('/').at(-1).split('-')[0]); }); const held = new Promise(r => { go = r; });
  await page.route(/assets\/creatrio-/, async r => { await held; await r.continue(); }); await page.route(/assets\/cassiopeia-/, r => r.abort());
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await page.waitForLoadState('networkidle'); expect(asked.filter(n => Object.hasOwn(STYLES, n)), 'none comes with the first view').toEqual([]);
    const shape = page.getByRole('slider', { name: 'Shape', exact: true }), note = shape.locator('.w'), first = await made(page);
    await reach(shape, 'Cassiopeia'); await page.getByRole('button', { name: 'Previous shape' }).click(); await expect(shape.locator('.v')).toHaveText('Creatrio'); await expect(page.locator('.said'), 'a screen reader hears that it loads').toHaveText('Creatrio, loading'); await page.getByLabel('Your text').fill('typed while it loads'); await expect.poll(() => page.evaluate(() => history.state.say), 'and the text is remembered').toBe('typed while it loads'); await expect(note).toHaveText('loading'); await expect(shape).toHaveAttribute('aria-valuetext', 'Creatrio. loading'); await page.waitForTimeout(300); const before = await made(page);
    await page.waitForTimeout(200); expect(await made(page), 'the last picture stays').toBe(before); go(); await expect(note).toHaveText(''); await expect.poll(() => made(page)).not.toBe(before); expect(first).toMatch(/^made/);
    await expect(page.locator('.said')).toHaveText('Creatrio'); await reach(shape, 'Cassiopeia'); await expect(note).toHaveText('not loaded'); await expect(page.locator('#lack')).toHaveText('Cassiopeia did not load. Choose it again to try.'); await page.getByRole('slider', { name: 'Intensity' }).press('End'); await expect(page.getByRole('slider', { name: 'Width' }), 'the base letter shows, so its sliders work').not.toHaveAttribute('aria-disabled'); await page.unroute(/assets\/cassiopeia-/); await shape.press('ArrowLeft'); await expect(note).toHaveText(''); await shape.press('ArrowRight'); await expect(shape.locator('.v')).toHaveText('Cassiopeia'); await expect(note, 'choosing it again tries again').toHaveText(''); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.');
    await page.route(/assets\/maze-/, r => r.abort()); await reach(shape, 'Maze'); await expect(note).toHaveText('not loaded'); await page.unroute(/assets\/maze-/); await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).click()]); await expect(note, 'the file brought the drawings').toHaveText('');
  } finally { await context.close(); site.close(); }
});

test('a style that was never chosen is there with no network', ({ browser }) => phone(browser, 390, async ({ page, idle }) => {
  await page.evaluate(() => navigator.serviceWorker.ready); await page.context().setOffline(true); const shape = page.getByRole('slider', { name: 'Shape', exact: true }), before = await made(page);
  await shape.press('End'); await idle(); await expect(shape.locator('.w')).toHaveText(''); expect(await made(page)).not.toBe(before);
}));

test('Shape stands at named stops, Intensity goes with it, and at 100 the sliders that do nothing are not active', ({ browser }) => phone(browser, 390, async ({ page, idle, drag, values }) => {
  const at = name => page.getByRole('slider', { name, exact: true }), shape = at('Shape'), much = at('Intensity'), width = at('Width'), line = page.locator('#line'), look = async () => { await idle(); return (await page.getByLabel('Your text').screenshot({ animations: 'disabled' })).toString('base64'); }, fits = e => e.locator('.w').evaluate(w => w.scrollWidth <= w.clientWidth);
  await expect(shape.locator('.v')).toHaveText('None'); await expect(much).toHaveAttribute('aria-disabled', 'true'); await expect(much.locator('.w')).toHaveText('needs a Shape'); await much.press('End'); await expect(much).toHaveAttribute('aria-valuenow', '0'); await expect(line).not.toContainText('Mine'); await at('Serifs').press('ArrowRight'); await expect(page.locator('#deco')).toContainText('These only work without serifs.'); const none = await look(), pictures = [none];
  for (const name of ['Creatrio', 'Cassiopeia']) { await reach(shape, name); await expect(shape).toHaveAttribute('aria-valuetext', name); await expect(much).toHaveAttribute('aria-valuenow', '60'); await expect(much).not.toHaveAttribute('aria-disabled'); pictures.push(await look()); await expect(line).toContainText(`letters of ${name} at intensity 60`); }
  await drag(5, 300); await expect(much).toHaveAttribute('aria-valuenow', '100'); pictures.push(await look()); expect(new Set(pictures).size).toBe(4);
  await page.getByText('More sliders').tap(); for (const name of ['Width', 'Contrast', 'Serifs', 'Smooth to square', 'Form of a', 'Form of g', 'X-height', 'Ink traps']) { await expect(at(name), name).toHaveAttribute('aria-disabled', 'true'); await expect(at(name).locator('.w')).toHaveText('rests with Cassiopeia'); expect(await fits(at(name)), `${name}: the message fits`).toBe(true); }
  const before = await values(); await width.press('End'); await drag(1, 80); expect(await values(), 'a resting slider keeps its place').toEqual(before); for (const name of ['Weight', 'Corners', 'Old print', 'Spacing']) { await expect(at(name), name).not.toHaveAttribute('aria-disabled'); }
  await at('Weight').press('End'); await expect(at('Weight').locator('.w')).toHaveText('thickest with Cassiopeia'); expect(await fits(at('Weight'))).toBe(true); const words = await line.textContent(); await page.reload(); await expect(line).toHaveText(words); await expect(shape.locator('.v')).toHaveText('Cassiopeia');
  await expect(page.locator('#deco')).toContainText('The boxes change capitals only.'); // Serifs rests, so the decorative forms work
  await at('Weight').press('Home'); for (let i = 0; i < before[0]; i++) await at('Weight').press('ArrowRight'); await shape.press('Home'); await expect(much).toHaveAttribute('aria-disabled', 'true'); await expect(width).not.toHaveAttribute('aria-disabled'); await drag(4, 170); await expect(shape.locator('.v')).not.toHaveText('None'); await expect(much, 'Intensity stays when it is chosen').toHaveAttribute('aria-valuenow', '100');
}));

// The characters that have a drawing. Some base characters made of parts, as € and 8, are up to 2 % off in a saved file, also without a style (backlog/34)
test('Save TTF with Creatrio and with Cassiopeia, on the way and in full: the sanitizer takes the file, and its letters look as on the page', async () => {
  const exact = await chromium.launch({ ...(process.env.VERIFY_CHROMIUM || !existsSync(chromium.executablePath()) ? { executablePath: process.env.VERIFY_CHROMIUM ?? BROWSER } : {}), args: ['--font-render-hinting=none'] });
  await phone(exact, 390, async ({ page, idle }) => {
    const shape = page.getByRole('slider', { name: 'Shape' }), much = page.getByRole('slider', { name: 'Intensity' }), text = 'Hamburg age RS 0123456789'; await page.getByLabel('Your text').fill(`${text} ${GLYPHS}`);
    for (const name of ['Creatrio', 'Cassiopeia']) { await reach(shape, name); await much.press('End'); for (const at of [100, 50]) {
      if (at === 50) for (let i = 0; i < 5; i++) await much.press('PageDown'); await expect(much).toHaveAttribute('aria-valuenow', `${at}`); await idle(); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).tap()]);
      await sanitized(file, `${name} at ${at}`); const { widths, letters } = await compare(page, file, text), worst = letters.filter(x => (name === 'Creatrio' ? /[A-Za-z]/ : /[A-Za-z0-9]/).test(x.letter)).toSorted((a, b) => b.same - a.same)[0]; expect(worst.same, `${name} at ${at}: ${worst.letter} in the saved file`).toBeLessThan(0.01); expect(Math.abs(widths[0] - widths[1])).toBeLessThan(2);
    } }
  }).finally(() => exact.close());
});

const DRAWN = Object.entries(STYLES).filter(([k]) => k !== 'creatrio' && k !== 'cassiopeia');
for (let part = 0; part < 3; part++) test(`Save TTF with each other style at Intensity 100, part ${part + 1}: the sanitizer takes the file, and its letters look as on the page`, async () => {
  test.setTimeout(90_000); const exact = await chromium.launch({ ...(process.env.VERIFY_CHROMIUM || !existsSync(chromium.executablePath()) ? { executablePath: process.env.VERIFY_CHROMIUM ?? BROWSER } : {}), args: ['--font-render-hinting=none'] });
  await phone(exact, 390, async ({ page, idle }) => {
    const text = 'Hamburg age RS 0123456789 .,:;!?-()&'; await page.getByLabel('Your text').fill(text);
    for (const [key, { name }] of DRAWN.filter((_, i) => i % 3 === part)) {
      await reach(page.getByRole('slider', { name: 'Shape' }), name); await page.getByRole('slider', { name: 'Intensity' }).press('End'); await idle(); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).tap()]);
      await sanitized(file, name); const { widths, letters } = await compare(page, file, text), wrong = letters.filter(x => text.includes(x.letter) && x.same > (/[A-Za-z0-9]/.test(x.letter) ? 0.01 : 0.04)); /* a sign is so small that one row of pixels is 3 % of it */ expect(wrong.map(x => `${x.letter} ${x.same}`), `${key}, in the saved file`).toEqual([]); expect(Math.abs(widths[0] - widths[1])).toBeLessThan(2);
    }
  }).finally(() => exact.close());
});

test('Save TTF gives a file that the OpenType Sanitizer takes, for each fixed test, and with no network; its letters look as on the page', async () => {
  // A browser can move the edge of a letter to the next pixel, and not in the same way in two fonts: up to 4.5 % of ý. This one does not.
  const exact = await chromium.launch({ ...(process.env.VERIFY_CHROMIUM || !existsSync(chromium.executablePath()) ? { executablePath: process.env.VERIFY_CHROMIUM ?? BROWSER } : {}), args: ['--font-render-hinting=none'] });
  await phone(exact, 390, async ({ page, chip, idle }) => {
    await page.evaluate(() => navigator.serviceWorker.ready); await page.context().setOffline(true); await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/);
    for (const i of [0, 1, 3, 4, 5, 2]) {
      await chip(i).tap(); await idle(); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).tap()]);
      expect(file.suggestedFilename()).toMatch(new RegExp(`^Letter-Test-${i + 1}-[0-9A-Z]+\\.ttf$`));
      await sanitized(file, `Test ${i + 1}`);
      if (i !== 2) continue; // each letter looks the same in the saved file, and a letter that lost its accent would be seen
      const text = 'Ação, pão & avó 5 €', was = await made(page); await page.getByLabel('Your text').fill(`${text} ${GLYPHS}`); await expect.poll(() => made(page)).not.toBe(was); await idle(); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.');
      const { widths, letters } = await compare(page, file, text);
      const worst = letters.toSorted((a, b) => b.same - a.same), most = worst[0], least = letters.filter(x => x.lost !== null).toSorted((a, b) => a.lost - b.lost)[0], say = (x, n) => `${(100 * n).toFixed(1)} % of ${x.letter}`;
      console.log(`the saved file against the page: ${worst.slice(0, 3).map(x => say(x, x.same)).join(', ')} is different; a lost accent is at least ${say(least, least.lost)}; the line is ${widths.map(w => w.toFixed(1)).join(' and ')} wide`);
      expect(most.same, `${most.letter} in the saved file`).toBeLessThan(0.01); expect(least.lost, `the test sees that ${least.letter} lost its accent`).toBeGreaterThan(0.05); expect(Math.abs(widths[0] - widths[1])).toBeLessThan(2);
    }
  }).finally(() => exact.close());
});

for (const width of [320, 360, 390]) test(`${width} px: a section that was never drawn has its real height, so nothing stands over the next one, and a tap at the end of the page hits`, ({ browser }) => phone(browser, width, async ({ page, touch }) => {
  // a new copy of each section: the browser has no height of it from before, as on the first view
  const over = await page.evaluate(() => { const all = [...document.querySelectorAll('main > section')], copies = all.map(s => s.cloneNode(true)); all.forEach((s, i) => s.replaceWith(copies[i]));
    const say = copies.flatMap(s => { const end = Math.round(s.getBoundingClientRect().bottom), low = Math.round(Math.max(...[...s.children].map(c => c.getBoundingClientRect().bottom))); return low > end + 1 ? [`"${s.querySelector('h2').textContent}" ends at ${end}, and what is in it at ${low}`] : []; });
    copies.forEach((c, i) => c.replaceWith(all[i])); return say; });
  expect(over).toEqual([]);
  await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); // at once to the end, with the finger where the link stands in that moment
  const [x, y] = await page.evaluate(() => { scrollTo(0, 1e6); const b = document.querySelector('footer a').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  await touch('touchStart', x, y); await page.waitForTimeout(80); await touch('touchEnd'); await expect(page).toHaveURL(/privacy/);
}));

test('Privacy policy is the last thing on the page: 44 px high, it opens the page with keys and a finger, and with no network, and Back keeps the setting', ({ browser }) => phone(browser, 390, async ({ page, values, drag }) => {
  const link = page.getByRole('link', { name: 'Privacy policy', exact: true }), title = page.getByRole('heading', { level: 1, name: 'fnt: privacy policy' });
  await expect(link).toHaveCount(1); expect((await page.locator('body').innerText()).trim(), 'nothing comes after it').toMatch(/\nPrivacy policy$/); await drag(1, 60); const before = await values();
  const back = async () => { await page.goBack(); await expect.poll(() => made(page)).toMatch(/^made/); expect(await values()).toEqual(before); };
  await page.getByRole('button', { name: 'Save TTF' }).focus(); await page.keyboard.press('Tab'); await expect(link, 'the next stop after the last button').toBeFocused();
  expect(await link.evaluate(e => getComputedStyle(e).outlineStyle), 'the focus is seen').toBe('solid'); expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press('Enter'); await expect(title).toBeVisible(); expect(new URL(page.url()).pathname).toBe('/privacy.html'); await back();
  await page.evaluate(() => navigator.serviceWorker.ready); await page.context().setOffline(true); await link.tap(); await expect(title).toBeVisible(); await back();
}));

test('both built pages reserve text and data mining, and the privacy page holds the promise on data and AI and the reservation of rights, word for word', async ({ page }) => {
  const site = await serve('dist');
  try { for (const at of ['/', '/privacy.html']) { await page.goto(site.origin + at); expect(await page.locator('head > meta[name="tdm-reservation"]').evaluateAll(all => all.map(e => e.content)), at).toEqual(['1']); } } finally { site.close(); } // the privacy page stays open
  const under = title => page.evaluate(title => { const out = []; let e = [...document.querySelectorAll('h2')].find(h => h.textContent === title)?.nextElementSibling; for (; e && e.tagName !== 'H2'; e = e.nextElementSibling) out.push(e.textContent); return out; }, title);
  expect((await under('What I collect'))[1]).toBe('I will never gather your data. I will never use this app, or anything that you make with it, to train AI or large language models. This holds for everything that I publish.');
  expect(await under('Changes')).toEqual(['That promise does not change. If another part of this page changes, the new text comes to this address with a new date.']);
  expect(await under('Copyright')).toEqual(['All rights reserved. You may not use my work, or any part of it, to train, test or improve AI or machine learning models, and you may not mine it for text and data. This reserves my rights under Article 4(3) of Directive (EU) 2019/790. Parts that come with their own licence keep it.']);
  expect((await page.locator('h2').allTextContents()).slice(-3)).toEqual(['Changes', 'Copyright', 'Contact']);
});

test('the setting of Pedro: it comes back after a reload, Save TTF gives a file that the sanitizer takes, and each letter in it looks as on the page at three sizes', async () => {
  const exact = await chromium.launch({ ...(process.env.VERIFY_CHROMIUM || !existsSync(chromium.executablePath()) ? { executablePath: process.env.VERIFY_CHROMIUM ?? BROWSER } : {}), args: ['--font-render-hinting=none'] }); // see the test before
  await phone(exact, 390, async ({ page, idle }) => {
    // the page keeps its settings in the memory of the tab: put his there, as the page itself writes it
    await page.evaluate(([s, say]) => { const m = history.state; m.store.push({ name: 'Mine 1', s, marks: [], seen: true, test: false }); history.replaceState({ ...m, mines: 1, at: m.store.length - 1, say }, ''); }, [MINE_1, GLYPHS]);
    await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); await idle(); await expect(page.locator('#line')).toHaveText(MINE_1_LINE.replace(/^Letters \S+ /, `Letters ${VERSION}. `).replace('shape 24', 'shape 50').replace('g with one storey)', 'g with one storey, letters of Round at intensity 52)')); // the same letters: shape.test.ts
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).tap()]);
    const { stdout, stderr } = await promisify(execFile)('python3', ['-m', 'ots', await file.path()]).catch(e => { throw Error(`the sanitizer refused the file, or it is not there (pip install -r requirements.txt): ${e.stderr}`); }); expect(stdout + stderr).not.toMatch(/WARNING|ERROR/);
    const seen = await page.evaluate(async ([bytes, glyphs]) => {
      const face = new FontFace('saved', new Uint8Array(bytes)); await face.load(); document.fonts.add(face); const live = getComputedStyle(document.documentElement).getPropertyValue('--made'), c = new OffscreenCanvas(130, 130).getContext('2d', { willReadFrequently: true });
      const draw = (font, size, letter) => { c.clearRect(0, 0, 130, 130); c.font = `${size}px ${font}`; c.fillText(letter, 20, 90); return c.getImageData(0, 0, 130, 130).data.filter((_, i) => i % 4 === 3); }, sum = a => a.reduce((t, v) => t + v, 0);
      return [17, 36, 60].flatMap(size => { const none = draw('saved', size, '\u4E00').join(); return [...glyphs].map(letter => { const a = draw(live, size, letter), b = draw('saved', size, letter); return { size, letter, ink: sum(b) / 255, box: b.join() === none, off: sum(a.map((v, i) => Math.abs(v - b[i]))) / sum(a) }; }); });
    }, [[...readFileSync(await file.path())], GLYPHS]);
    expect(seen.length).toBe(3 * [...GLYPHS].length); console.log(`the most different, by size: ${[17, 36, 60].map(size => { const w = seen.filter(x => x.size === size).toSorted((a, b) => b.off - a.off)[0]; return `${size} px ${w.letter} ${(100 * w.off).toFixed(1)} %`; }).join(', ')}`);
    expect(seen.filter(x => x.ink < 1 || x.box), 'no ink, or the box of a letter that is not there').toEqual([]); expect(seen.filter(x => !(x.off < 0.03)), 'another letter than on the page').toEqual([]);
  }).finally(() => exact.close());
});

// ---- the Android app (docs/play/README.md): a stand-in for its plugin Out, as strict as OutPlugin.java and OutFiles.java ----
/** `how`: new, old (before Android 10), full (nothing can be written), torn (the end of the file is lost), other (an app that has no such plugin). */
const android = how => {
  const files = new Map(), log = window.log = [];
  const whole = async o => { const f = files.get(o.name); if (f?.length !== o.bytes) throw Error(`${o.name} is not whole`); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', Uint8Array.from(f, c => c.charCodeAt(0))))].map(x => x.toString(16).padStart(2, '0')).join(''); };
  window.Capacitor = { PluginHeaders: [{ name: how === 'other' ? 'SystemBars' : 'Out' }], nativePromise: async (plugin, method, o) => {
    if (plugin !== 'Out' || how === 'full' || how === 'other') throw Error('no room');
    if (method === 'begin') return files.clear();
    if (method === 'write') { const was = files.get(o.name) ?? '', piece = atob(o.data); if (was.length !== o.offset) throw Error('not the next piece'); files.set(o.name, was + (how === 'torn' ? piece.slice(0, -9) : piece)); return; }
    log.push([method, o.name, o.type, await whole(o)]); if (method === 'save') return how === 'old' ? { saved: false } : { saved: true, name: o.name.replace('.ttf', ' (1).ttf') }; // that name was taken in Downloads
  } };
};
const inApp = (browser, how, run) => phone(browser, 390, run, '', page => page.addInitScript(android, how));
const saveTo = async (page, text) => { await page.getByRole('button', { name: 'Save TTF' }).tap(); await expect(page.locator('#saved')).toHaveText(text); return page.evaluate(() => window.log); };

test('in the Android app Save TTF gives the plugin the same name and bytes that a browser saves, and the page says the name in Downloads', async ({ browser }) => {
  const files = [], sets = [async () => {}, async ({ chip }) => chip(5).tap(), async ({ page }) => { await reach(page.getByRole('slider', { name: 'Shape' }), 'Maze'); await page.getByRole('slider', { name: 'Intensity' }).press('End'); }];
  await phone(browser, 390, async it => { for (const set of sets) { await set(it); await it.idle(); const [file] = await Promise.all([it.page.waitForEvent('download'), it.page.getByRole('button', { name: 'Save TTF' }).tap()]); await expect(it.page.locator('#saved')).toHaveText(`${file.suggestedFilename()} is in your downloads.`); files.push(['save', file.suggestedFilename(), 'font/ttf', createHash('sha256').update(readFileSync(await file.path())).digest('hex')]); } });
  expect(new Set(files.map(f => f[3])).size).toBe(3);
  await inApp(browser, 'new', async it => {
    it.page.on('download', () => { throw Error('a download in the app'); });
    for (const [i, set] of sets.entries()) { await set(it); await it.idle(); expect(await saveTo(it.page, `${files[i][1].replace('.ttf', ' (1).ttf')} is in your downloads.`)).toEqual(files.slice(0, i + 1)); }
  });
});

test('before Android 10 Save TTF opens the share sheet, and nobody says that the file is in Downloads', ({ browser }) => inApp(browser, 'old', async ({ page }) => {
  const log = await saveTo(page, /^Choose where Letter-Test-1-\w{3}\.ttf goes\.$/); expect(log.map(l => l[0])).toEqual(['save', 'share']); expect(log[1].slice(1)).toEqual(log[0].slice(1));
}));

for (const how of ['full', 'torn']) test(`what the app does not take (${how}) is no saved font: the page says so, and the button works again`, async ({ browser }) => {
  const wrong = []; await inApp(browser, how, async ({ page }) => {
    page.removeAllListeners('console'); page.on('console', m => m.type() === 'error' && wrong.push(m.text()));
    for (const n of [1, 2]) { expect(await saveTo(page, 'The file was not saved. Is the phone full?')).toEqual([]); await expect.poll(() => wrong.length).toBe(n); }
  }); expect(wrong[0]).toContain(how === 'full' ? 'no room' : 'is not whole');
});

test('an app round the page that lacks the plugin: Save TTF tries a download, and the page does not say that the file is there', ({ browser }) => inApp(browser, 'other', async ({ page }) => {
  const [file] = await Promise.all([page.waitForEvent('download'), saveTo(page, /^Look for Letter-Test-1-\w{3}\.ttf in your downloads\.$/)]); expect(file.suggestedFilename()).toMatch(/^Letter-Test-1-/);
}));

test('in the app the page keeps no copy of itself, Back leaves the privacy page for the same setting, and the first page has no step before it', ({ browser }) => inApp(browser, 'new', async ({ page, values, drag, chip, idle }) => {
  const step = () => page.evaluate(() => [navigation.canGoBack, history.length]), none = () => page.evaluate(async () => [(await navigator.serviceWorker.getRegistrations()).length, (await caches.keys()).length]), start = await step();
  await drag(1, 60); await chip(2).tap(); await drag(2, 40); await page.locator('#say').fill('Hamburg'); await idle(); const before = await values();
  expect(await step(), 'no change is a step for Back').toEqual(start);
  await page.getByRole('link', { name: 'Privacy policy' }).tap(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('fnt: privacy policy'); expect((await step())[0]).toBe(true);
  await page.goBack(); await expect.poll(() => made(page)).toMatch(/^made/); expect(await values()).toEqual(before); await expect(page.locator('#say')).toHaveValue('Hamburg'); expect((await step())[0]).toBe(start[0]);
  expect(await none()).toEqual([0, 0]);
}));

test('the bars of Android stand over the page: its header begins under them, on both sides nothing is hidden, and without them nothing moves', ({ browser }) => inApp(browser, 'new', async ({ page }) => {
  const at = () => page.evaluate(() => { const top = document.querySelector('header').getBoundingClientRect().top, b = document.querySelector('#say').getBoundingClientRect(); return [top, b.top, b.left, innerWidth - b.right]; });
  const bars = (top, side) => page.evaluate(([top, side]) => { const { style } = document.documentElement; style.setProperty('--safe-area-inset-top', `${top}px`); style.setProperty('--safe-area-inset-left', `${side}px`); style.setProperty('--safe-area-inset-right', `${side}px`); }, [top, side]); // as SystemBars.java writes them
  expect(await at()).toEqual([0, 0, 16, 16]); await bars(0, 0); expect(await at()).toEqual([0, 0, 16, 16]); await bars(40, 0); expect(await at()).toEqual([0, 40, 16, 16]);
  await page.evaluate(() => scrollTo(0, 500)); expect(await at(), 'after a scroll too').toEqual([0, 40, 16, 16]); await bars(24, 48); expect(await at()).toEqual([0, 24, 48, 48]);
}));

// ---- the look: the row is the slider (design/README.md) ----
for (const colorScheme of ['dark', 'light']) for (const [width, height] of [[320, 640], [390, 844], [1280, 800]]) test(`${width} px, ${colorScheme}: each slider goes from edge to edge, its mark is seen at 0 and at 100, and neither the mark nor the strong bar touches a word`, async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage({ viewport: { width, height }, colorScheme }), rows = page.getByRole('slider');
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await page.getByText('More sliders').click(); await page.getByRole('slider', { name: 'Shape' }).press('ArrowRight');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(colorScheme === 'dark' ? 'rgb(10, 10, 12)' : 'rgb(245, 244, 240)'); expect(await rows.count()).toBe(23);
    for (const key of ['Home', 'End']) for (let i = 0; i < 23; i++) {
      if (key === 'Home' && (await rows.nth(i).getAttribute('aria-label')) === 'Shape') continue; // at None Intensity rests: the test of Shape has it
      await rows.nth(i).press(key); if (await rows.nth(i).getAttribute('aria-label') === 'Smooth to square' && key === 'End') await rows.nth(i).press('Home'); // or the form of a rests
      const { name, row, mark, bar, words, sides } = await rows.nth(i).evaluate(e => {
        const box = q => { const b = (q ? e.querySelector(q) : e).getBoundingClientRect(); return { x: b.x, r: b.right, y: b.y, b: b.bottom }; }, r = document.createRange(), wrap = document.querySelector('main').getBoundingClientRect();
        return { name: e.ariaLabel, row: box(), mark: box('.k'), bar: box('.fill'), sides: [wrap.x, wrap.right], words: ['.n', '.w', '.v'].map(q => { r.selectNodeContents(e.querySelector(q)); const b = r.getBoundingClientRect(); return { x: b.x, r: b.right, b: b.bottom, any: b.width > 0 }; }).filter(w => w.any) };
      });
      expect([mark.r - mark.x, mark.b - mark.y], `${name}: the mark`).toEqual([4, 16]); expect(mark.x - row.x, `${name}, ${key}: white before the mark`).toBeGreaterThanOrEqual(13.9); expect(row.r - mark.r, `${name}, ${key}: white after it`).toBeGreaterThanOrEqual(13.9);
      expect(words.length).toBeGreaterThan(0); for (const w of words) expect(w.b, `${name}: its words end over the bar`).toBeLessThanOrEqual(Math.min(mark.y, bar.y) + 0.5);
      if (width < 760) expect([row.x, row.r], `${name}: from edge to edge`).toEqual(sides);
    }
  } finally { await page.close(); site.close(); }
});

test('another setting moves the bars to their places in one calm step, under a finger they are there at once, and with less motion nothing glides', async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage({ viewport: { width: 390, height: 844 } }), time = () => page.locator('.s .k').first().evaluate(e => getComputedStyle(e).transitionDuration);
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); expect(await time()).toBe('0s');
    await page.locator('#tests button').nth(4).click(); expect(await time()).toBe('0.3s'); await expect.poll(time).toBe('0s');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.locator('#tests button').nth(1).click(); expect(await time()).toBe('0s');
  } finally { await page.close(); site.close(); }
});

test('in the app the light signs of Android stand on a dark frame in light mode too, and a browser has no frame', ({ browser }) => inApp(browser, 'new', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' }); const frame = () => page.evaluate(() => { const c = getComputedStyle(document.body, '::after'); return [c.borderTopWidth, c.borderBottomWidth, c.borderTopColor, c.pointerEvents]; });
  expect(await frame()).toEqual(['0px', '0px', 'rgb(10, 10, 12)', 'none']); await page.evaluate(() => { for (const [k, v] of [['top', 40], ['bottom', 48]]) document.documentElement.style.setProperty(`--safe-area-inset-${k}`, `${v}px`); }); expect(await frame()).toEqual(['40px', '48px', 'rgb(10, 10, 12)', 'none']);
}));

test('with keys the focus is seen on a slider at both ends, on the buttons in ink and on a cell, in both modes, and it never stands under the header', async ({ browser }) => {
  const site = await serve('dist');
  for (const colorScheme of ['dark', 'light']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme });
    try {
      await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await page.keyboard.press('Tab');
      const ring = async (e, name) => { // each of the four sides, in the middle and near both ends: the pixels change with the focus
        await e.focus(); await page.waitForTimeout(80); const b = await e.boundingBox(), clip = { x: Math.max(0, b.x - 4), y: b.y - 4, width: Math.min(390, b.width + 8), height: b.height + 8 }, on = await page.screenshot({ clip }); await e.evaluate(x => x.blur()); await page.waitForTimeout(40); const off = await page.screenshot({ clip });
        const parts = await page.evaluate(async ([a, b]) => { const px = async s => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height); }, [p, q] = [await px(a), await px(b)], w = p.width, h = p.height, other = (x, y) => { const k = 4 * (y * w + x); return Math.abs(p.data[k] - q.data[k]) > 60; }; return [0.1, 0.5, 0.9].flatMap(f => [[0, h / 2 | 0], [h / 2 | 0, h]].map(([from, to]) => { for (let y = from; y < to; y++) if (other(w * f | 0, y)) return true; return false; })); }, [on.toString('base64'), off.toString('base64')]);
        expect(parts, `${colorScheme}, ${name}: over and under it, at three places`).toEqual(Array(6).fill(true));
      };
      const weight = page.getByRole('slider', { name: 'Weight' }); for (const key of ['Home', 'End']) { await weight.press(key); await page.waitForTimeout(200); await ring(weight, `Weight, ${key}`); }
      for (const name of ['Copy', 'Save TTF', 'All plain', 'Delete']) { const b = page.getByRole('button', { name, exact: true }); if (await b.isVisible()) await ring(b, name); } await ring(page.locator('#tests button').nth(1), 'Test 2');
      await page.getByRole('link', { name: 'Privacy policy' }).focus(); const under = []; for (let i = 0; i < 60; i++) { await page.keyboard.press('Shift+Tab'); const at = await page.evaluate(() => { const e = document.activeElement; return e.closest('header') || e === document.body ? null : [e.ariaLabel || e.textContent.slice(0, 20), e.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom]; }); if (!at) break; if (at[1] < -1) under.push(at); } expect(under).toEqual([]);
    } finally { await page.close(); }
  } site.close();
});

test('with text two times as large no word of a slider is cut, and the words stay over the bar', async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await reach(page.getByRole('slider', { name: 'Shape' }), 'One stroke gone'); await page.waitForTimeout(300); await page.evaluate(() => { for (const e of document.querySelectorAll('.s .n, .s .v, .s .w')) e.style.fontSize = `${2 * parseFloat(getComputedStyle(e).fontSize)}px`; for (const e of document.querySelectorAll('.s .n, .s .v')) e.style.lineHeight = '1.25'; });
    const bad = await page.locator('#sliders .s, #forms .s').evaluateAll(l => l.filter(e => { const r = document.createRange(), box = e.getBoundingClientRect(), bar = e.querySelector('.bar').getBoundingClientRect(); return ['.n', '.v'].some(q => { r.selectNodeContents(e.querySelector(q)); const b = r.getBoundingClientRect(); const less = e.parentElement.querySelector('.less'), plus = e.parentElement.querySelector('.plus'), beside = e.parentElement.matches('.pick') && (q === '.n' ? b.right > less.getBoundingClientRect().left + 1 : b.left < less.getBoundingClientRect().right - 1 || b.right > plus.getBoundingClientRect().left + 1); return b.width && (beside || b.right > box.right + 1 || b.top < box.top - 1 || b.bottom > bar.top + 1); }); }).map(e => e.ariaLabel)); expect(bad).toEqual([]);
  } finally { await page.close(); site.close(); }
});

// ---- many fonts on the device, and a link (FN-7) ----
const own = page => page.locator('#mine button').allTextContents(), named = (page, name) => page.getByRole('button', { name, exact: true });
/** A browser with one storage and as many tabs as a test opens. */
async function tabs(browser, run, options = {}) {
  const site = await serve('dist'), context = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, ...options }), bad = [];
  const open = async (at = '', before) => { const page = await context.newPage(); page.on('pageerror', e => bad.push(String(e))); await before?.(page); await page.goto(site.origin + at); await expect.poll(() => made(page)).toMatch(/^made/); return page; };
  try { await run({ open, context, site }); expect(bad).toEqual([]); } finally { await context.close(); site.close(); }
}
const weight = page => page.getByRole('slider', { name: 'Weight' }), result = page => page.locator('#line').textContent();

test('many fonts: each one stays after its tab is closed, with its name, and the last one is open again', ({ browser }) => tabs(browser, async ({ open }) => {
  let page = await open(); await expect(named(page, 'Rename')).toBeDisabled(); await expect(named(page, 'Delete')).toBeDisabled(); const below = () => page.locator('#sliders').evaluate(e => e.getBoundingClientRect().top + scrollY), top = await below();
  for (const i of [0, 2, 4]) { await page.locator('#tests button').nth(i).tap(); await weight(page).press('End'); } expect(await own(page)).toEqual(['Mine 1', 'Mine 2', 'Mine 3']); await expect(named(page, 'Delete')).toBeEnabled();
  await named(page, 'Mine 2').tap(); await named(page, 'Rename').tap(); const field = page.getByRole('textbox', { name: 'Name of this font' }); await expect(field).toBeFocused(); await expect(field).toHaveValue('Mine 2'); await page.keyboard.type('Rosa'); expect(await below()).toBe(top); await page.keyboard.press('Enter');
  await expect(field).toBeHidden(); await expect(named(page, 'Rename')).toBeFocused(); expect(await own(page)).toEqual(['Mine 1', 'Rosa', 'Mine 3']);
  await named(page, 'Rename').tap(); await page.keyboard.type('No'); await page.keyboard.press('Escape'); expect(await own(page)).toEqual(['Mine 1', 'Rosa', 'Mine 3']); // Escape keeps the old name
  await named(page, 'Rename').tap(); await page.keyboard.type('Rosa 2'); await named(page, 'Rename').tap(); await expect(field).toBeHidden(); expect(await own(page)).toEqual(['Mine 1', 'Rosa 2', 'Mine 3']); expect(await below()).toBe(top);
  const words = (await result(page)).match(/Rosa 2 \(.*?\)/)[0]; await page.close(); page = await open(); expect(await own(page)).toEqual(['Mine 1', 'Rosa 2', 'Mine 3']); await expect(named(page, 'Rosa 2')).toHaveAttribute('aria-pressed', 'true'); expect(await result(page)).toContain(words);
  await page.locator('#tests button').nth(0).tap(); await expect(named(page, 'Rename')).toBeDisabled(); await weight(page).press('Home'); expect((await own(page)).at(-1)).toBe('Mine 4');
  const [download] = await Promise.all([page.waitForEvent('download'), (async () => { await named(page, 'Rosa 2').tap(); await named(page, 'Save TTF').tap(); })()]); expect(download.suggestedFilename()).toMatch(/^Letter-Rosa-2-\w+\.ttf$/);
}));

test('Delete has an Undo, a deleted font stays away, and two open tabs show the same fonts', ({ browser }) => tabs(browser, async ({ open }) => {
  const a = await open(), b = await open(); await weight(a).press('End'); await expect.poll(() => own(b)).toEqual(['Mine 1']); await b.locator('#tests button').nth(1).tap(); await weight(b).press('Home'); await expect.poll(() => own(a)).toEqual(['Mine 1', 'Mine 2']);
  await expect(named(a, 'Mine 1')).toHaveAttribute('aria-pressed', 'true'); await named(b, 'Mine 1').tap(); await weight(b).press('Home'); await expect(weight(a)).toHaveAttribute('aria-valuenow', '0'); // the open font follows too
  const line = await result(a); await named(a, 'Delete').tap(); expect(await own(a)).toEqual(['Mine 2']); await expect.poll(() => own(b)).toEqual(['Mine 2']); await a.getByRole('button', { name: 'Undo delete' }).tap(); expect(await own(a)).toEqual(['Mine 1', 'Mine 2']); expect(await result(a)).toBe(line); await expect.poll(() => own(b)).toEqual(['Mine 1', 'Mine 2']);
  await named(a, 'Delete').tap(); await named(a, 'Delete').waitFor({ state: 'hidden' }); await named(a, 'Mine 2').tap(); await expect(a.getByRole('button', { name: 'Undo delete' })).toHaveCount(0); await named(a, 'Delete').tap(); await a.locator('#nomine').waitFor(); await a.reload(); await expect.poll(() => made(a)).toMatch(/^made/); expect(await own(a)).toEqual([]);
  await b.reload(); await expect.poll(() => made(b)).toMatch(/^made/); expect(await own(b)).toEqual([]);
  const bar = await weight(b).boundingBox(), y = bar.y + bar.height - 8; await b.mouse.move(200, y); await b.mouse.down(); await b.mouse.move(260, y, { steps: 4 }); await a.locator('#tests button').nth(3).tap(); await weight(a).press('End'); await b.waitForTimeout(300); await b.mouse.up(); await expect.poll(async () => (await own(b)).length, 'a font that came while a finger was on a slider').toBe(2);
  await named(a, 'Rename').tap(); await a.keyboard.type('a/b: c?'); await a.keyboard.press('Enter'); const [file] = await Promise.all([a.waitForEvent('download'), named(a, 'Save TTF').tap()]); expect(file.suggestedFilename()).toMatch(/^Letter-a_b_-c_-\w+\.ttf$/); await expect(a.locator('#saved')).toHaveText(`${file.suggestedFilename()} is in your downloads.`);
}));

test('a font that an older page kept in its tab opens unchanged, with its marks and its text, and is on the device then', ({ browser }) => tabs(browser, async ({ open }) => {
  const page = await open(); await page.evaluate(s => { const m = structuredClone(history.state); m.store = m.store.map(({ id, t, ...x }) => x); m.store.push({ name: 'Mine 1', s, marks: ['g'], seen: true, test: false }); m.mines = 1; m.at = 6; m.say = 'Hello'; localStorage.clear(); history.replaceState(m, ''); }, MINE_1);
  await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); const line = await result(page); expect(line).toContain(MINE_1_LINE.match(/Mine 1 \(.*?ink traps 100/)[0].replace('shape 24', 'shape 50')); expect(line).toContain('wrong g'); await expect(page.locator('#say')).toHaveValue('Hello');
  await page.evaluate(() => { const { t, ...old } = history.state; history.replaceState(old, ''); }); await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); expect(await own(page), 'a tab in an older shape loses no font').toEqual(['Mine 1']); await page.close(); const later = await open(); expect(await own(later)).toEqual(['Mine 1']); expect((await result(later)).match(/Mine 1 \(.*$/)[0]).toContain(line.match(/Mine 1 \(.*?\): wrong g/)[0]);
}));

test('a link opens the same font on another device, one time, and nothing of it goes to a server', async ({ browser }) => {
  let link, line; const values = async page => (await result(page)).match(/\((weight.*?)\):/)[1];
  await tabs(browser, async ({ open }) => {
    const page = await open(); await page.getByRole('slider', { name: 'Shape' }).press('End'); await weight(page).press('End'); await page.locator('#deco .box').nth(3).tap(); await named(page, 'Copy link').tap(); await expect(page.locator('#link')).toHaveText('Copied'); link = await page.evaluate(() => navigator.clipboard.readText()); line = await values(page); await expect(named(page, 'Copy link')).toBeVisible({ timeout: 8000 });
  }, { permissions: ['clipboard-read', 'clipboard-write'] });
  expect(link).toMatch(/^http:\/\/[^/]+\/#font=[\w-]{40,60}$/); const at = '/' + new URL(link).hash;
  await tabs(browser, async ({ open, site }) => {
    const asked = []; const page = await open(at, p => p.on('request', r => asked.push(r.url()))); expect(await own(page)).toEqual(['Link 1']); expect(await values(page)).toBe(line); expect(page.url()).toBe(site.origin + '/'); expect(asked.filter(u => u.includes('font='))).toEqual([]);
    await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); expect(await own(page)).toEqual(['Link 1']); await page.locator('#tests button').nth(2).tap(); await page.evaluate(h => { location.hash = h; }, new URL(link).hash); await expect(named(page, 'Link 1')).toHaveAttribute('aria-pressed', 'true'); expect(await own(page)).toEqual(['Link 1']);
    await page.evaluate(h => { location.hash = h; }, new URL(link).hash.slice(0, -5)); await expect(page.locator('#lack')).toHaveText(/This link opens no font/); expect(await own(page)).toEqual(['Link 1']); await weight(page).press('Home'); await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.');
    const cut = await open(at.slice(0, -3)); await expect(cut.locator('#lack')).toHaveText(/This link opens no font/); expect(cut.url()).toBe(site.origin + '/'); await cut.evaluate(h => { location.hash = h; }, new URL(link).hash); await expect(cut.locator('#lack'), 'the whole link after it').toHaveText('Tap the text to write your own.');
    await cut.getByLabel('Your text').fill('ж'); await expect(cut.locator('#lack')).toHaveText('Not drawn yet: ж'); await cut.evaluate(h => { location.hash = h; }, new URL(link).hash.slice(0, -3)); await expect(cut.locator('#lack')).toHaveText(/This link opens no font/);
  });
});

test('when the browser refuses to copy, the link stands on the page to be copied by hand', ({ browser }) => tabs(browser, async ({ open }) => {
  const page = await open('', p => p.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); document.execCommand = () => false; })); await named(page, 'Copy link').tap(); await expect(page.locator('#address')).toBeVisible(); expect(await page.evaluate(() => String(getSelection()))).toMatch(/#font=[\w-]+$/); await page.locator('#tests button').nth(1).tap(); await expect(page.locator('#address')).toBeHidden();
}));

for (const how of ['full', 'refused']) test(`a storage that is ${how}: the page says so, all fonts stay on it, and a reload keeps them`, ({ browser }) => tabs(browser, async ({ open }) => {
  const page = await open('', p => p.addInitScript(how => { if (how === 'full') Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; else Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); }, how));
  await expect(page.locator('#lack')).toHaveText('Tap the text to write your own.'); await weight(page).press('End'); await expect(page.locator('#lack')).toHaveText(/Your fonts are not kept/); await page.locator('#tests button').nth(1).tap(); await weight(page).press('End'); expect(await own(page)).toEqual(['Mine 1', 'Mine 2']);
  await page.reload(); await expect.poll(() => made(page)).toMatch(/^made/); expect(await own(page)).toEqual(['Mine 1', 'Mine 2']); await expect(page.locator('#lack')).toHaveText(/Your fonts are not kept/);
}));

for (const width of [320, 390, 1280]) test(`${width} px: with thirty fonts the open one is in sight, and no word of the buttons is cut`, ({ browser }) => tabs(browser, async ({ open }) => {
  const seed = p => p.addInitScript(s => { if (localStorage.length) return; for (let i = 10; i < 40; i++) localStorage.setItem(`fnt.font.a${i}`, JSON.stringify({ t: 1, letters: '10g', name: `A long name of a font`.slice(0, 18) + i, s: { ...s, weight: i }, marks: [] })); localStorage.setItem('fnt.open', 'a35'); }, MINE_1);
  const page = await open('', seed), box = await page.locator('.mine').boundingBox(), on = page.locator('#mine [aria-pressed=true]'); await expect(on).toHaveCount(1); await expect(weight(page)).toHaveAttribute('aria-valuenow', `${Math.round(35 / 1.37)}`); const b = await on.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(box.x - 1); expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 1);
  await named(page, 'Delete').tap(); expect((await own(page)).length).toBe(29); for (const q of ['#name', '#link', '#drop']) expect(await page.locator(q).evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return t.left >= b.left && t.right <= b.right && t.height < 30; }), q).toBe(true); // each on one line
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}, { viewport: { width, height: 760 } }));

// ---- a desktop: the letters stay on the left, the sliders move on the right (DT-2) ----
const DESKS = [[1024, 768], [1440, 900], [1920, 1080]], LEFT = ['header', 'section:has(> .show)', 'section:has(> .ten)'];
async function desk(browser, [width, height], run) {
  const site = await serve('dist'), context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage(), bad = []; page.on('pageerror', e => bad.push(String(e)));
  const idle = async () => { let n; do { n = await made(page); await page.waitForTimeout(120); } while (n !== await made(page) || await page.locator('.pick[data-busy=true]').count()); };
  const at = q => page.locator(q).evaluate(e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.right, b.bottom].map(Math.round); });
  try { await page.goto(site.origin); await expect.poll(() => made(page)).toMatch(/^made/); await idle(); await run({ page, idle, at }); expect(bad).toEqual([]); } finally { await context.close(); site.close(); }
}
for (const size of DESKS) test(`desktop, ${size[0]} px: the text, the page and the ten letters are whole on the left and stay there while the sliders scroll, on one grid over the full width`, ({ browser }) => desk(browser, size, async ({ page, at }) => {
  const [width, height] = size, left = () => Promise.all(LEFT.map(at)), first = await left(), [text, sample, ten] = first, edge = text[2];
  expect([text[0], text[1], ten[3]]).toEqual([0, 0, height]); expect([sample[1], ten[1]], 'one under the other, with no gap').toEqual([text[3], sample[3]]); for (const b of first) expect([b[0], b[2]]).toEqual([0, edge]);
  expect((await at('.dark')).slice(0, 1).concat((await at('.light'))[2]), 'the two halves of the sample take the whole column').toEqual([0, edge]);
  for (const q of ['#tests', '.mine', '.acts', '#sliders', '#forms', '#fold summary', '#deco .boxes', '#deco .wide', '#deco summary']) { const [x, , r] = await at(q); expect([x, r], q).toEqual([edge + 2, width]); }
  expect(await page.evaluate(() => [...document.querySelectorAll('#say, .show')].filter(e => e.scrollHeight > e.clientHeight + 2).length), 'nothing on the left is cut').toBe(0); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  // with the mouse over the letters too
  await page.mouse.move(edge / 2, 100); await page.mouse.wheel(0, 700); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300); expect(await left()).toEqual(first);
  await page.evaluate(() => scrollTo(0, 1e6)); expect(await left(), 'at the end too').toEqual(first); await expect(page.getByRole('link', { name: 'Privacy policy' })).toBeInViewport({ ratio: 0.99 }); // it ends between two pixels
}));
for (const size of [...DESKS, [1366, 640]]) test(`desktop, ${size.join(' x ')} px: the heaviest and widest letters are whole too, the sample gets smaller and grows again, and never goes under 14 px`, ({ browser }) => desk(browser, size, async ({ page, idle }) => {
  const read = () => page.evaluate(() => { const size = q => parseFloat(getComputedStyle(document.querySelector(q)).fontSize); return { cut: [...document.querySelectorAll('#say, .show')].filter(e => e.scrollHeight > e.clientHeight + 2).map(e => `${e.id || e.className}: ${e.scrollHeight} in ${e.clientHeight}`), text: size('.dark p'), title: size('.dark h3') }; }), before = await read();
  for (const name of ['Weight', 'Width']) await page.getByRole('slider', { name, exact: true }).press('End'); await idle(); const now = await read();
  expect(before.cut).toEqual([]); expect(now.cut).toEqual([]); expect(now.text).toBeGreaterThanOrEqual(14); expect(now.title).toBeLessThan(before.title); await page.locator('#tests button').first().click(); await idle(); expect(await read()).toEqual(before);
}));
test('desktop: a mouse drags the sliders of both ends of the list, and the letters change in sight', ({ browser }) => desk(browser, [1440, 900], async ({ page, idle }) => {
  await page.getByText('More sliders').click();
  for (const name of ['Weight', 'Ink traps']) {
    const s = page.getByRole('slider', { name, exact: true }); await s.scrollIntoViewIfNeeded(); const was = await made(page), old = Number(await s.getAttribute('aria-valuenow')), k = await s.locator('.k').boundingBox(), y = k.y + 8;
    await page.mouse.move(k.x + 2, y); await page.mouse.down(); await page.mouse.move(k.x + 150, y, { steps: 8 }); await expect(page.locator('#say')).toBeInViewport({ ratio: 1 }); await expect(page.locator('#ten')).toBeInViewport({ ratio: 1 }); await page.mouse.up(); await idle();
    expect(Number(await s.getAttribute('aria-valuenow')), name).toBeGreaterThan(old + 15); expect(await made(page)).not.toBe(was);
  }
}));
for (const size of DESKS) test(`desktop, ${size[0]} px: keys go through the page in the order of the phone, each focus is in sight, and typing keeps the place`, ({ browser }) => desk(browser, size, async ({ page }) => {
  const seen = [], out = []; await page.evaluate(() => scrollTo(0, 0));
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab'); const f = await page.evaluate(() => { const e = document.activeElement, b = e.getBoundingClientRect(); return { name: e.id || e.ariaLabel || e.textContent.slice(0, 20), part: e.closest('section,header,footer') ? [...document.querySelectorAll('header,section,footer')].indexOf(e.closest('section,header,footer')) : -1, cut: b.top < -1 || b.bottom > innerHeight + 1 }; });
    if (f.part < 0) break; seen.push(f.part); if (f.cut) out.push(f.name); if (f.part === 7) break;
  }
  expect(out).toEqual([]); expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(seen).toEqual(seen.toSorted((a, b) => a - b));
  const y = await page.evaluate(() => scrollY); await page.locator('#say').focus(); await page.keyboard.type('Hamburg'); expect(await page.evaluate(() => scrollY), 'the sliders stay where they are').toBe(y);
}));
for (const size of DESKS) test(`desktop, ${size[0]} px: no text is under 14 px, also in what opens`, ({ browser }) => desk(browser, size, async ({ page }) => {
  await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; }); await page.getByRole('slider', { name: 'Weight' }).press('End'); await page.locator('#ten button').first().click();
  const small = await page.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('body *')) for (const [p, has] of [[null, [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())], ['::before'], ['::after'], ['::placeholder', e.id === 'say']]) { const c = getComputedStyle(e, p), text = has ?? !/^(none|normal|"")$/.test(c.content); if (text && parseFloat(c.fontSize) < 14) bad.push(`${e.id || e.className || e.tagName}${p ?? ''} ${c.fontSize}`); } return bad; }); expect(small).toEqual([]);
  expect(await page.locator('#ten button').first().evaluate(e => getComputedStyle(e, '::after').content), 'the word on a marked letter was looked at').toBe('"wrong"');
}));
test('desktop: the mouse holds the row of fonts and moves it, and only a click opens one', async ({ browser }) => {
  await desk(browser, [1024, 768], async ({ page }) => {
    await page.evaluate(s => { for (let i = 10; i < 40; i++) localStorage.setItem(`fnt.font.a${i}`, JSON.stringify({ t: 1, letters: '10g', name: `Font ${i}`, s: { ...s, weight: i }, marks: [] })); }, MINE_1); await page.reload(); await expect(page.locator('#mine button')).toHaveCount(30);
    const box = page.locator('#mine'), b = await box.boundingBox(), y = b.y + 24, x = () => box.evaluate(e => Math.round(e.scrollLeft)), open = () => page.locator('.mine [aria-pressed=true], #tests [aria-pressed=true]').textContent(), was = await open(), from = await x();
    await page.mouse.move(b.x + 350, y); await page.mouse.down(); await page.mouse.move(b.x + 50, y, { steps: 6 }); await page.mouse.up(); expect(await x() - from).toBe(300); expect(await open(), 'a drag opens nothing').toBe(was);
    await page.mouse.click(b.x + 200, y); expect(await open()).not.toBe(was);
    await page.locator('#name').click(); await page.locator('#naming input').fill('W'.repeat(20)); await page.keyboard.press('Enter'); expect(await page.evaluate(() => document.querySelector('#which').getBoundingClientRect().bottom <= document.querySelector('#ten').getBoundingClientRect().top), 'the longest name leaves its note whole').toBe(true);
  });
});
for (const width of [320, 390, 768]) test(`${width} px: the sample page and the ten letters are seen from edge to edge, as the sliders are, and the page does not move to the side`, ({ browser }) => desk(browser, [width, 844], async ({ page, at }) => {
  const [left, , right] = await at('#sliders'); if (width < 720) expect([left, right]).toEqual([0, width]);
  for (const q of ['.dark', '.light', '#ten']) {
    const [x, , r] = await at(q); expect([x, r], q).toEqual([left, right]);
    expect(await page.locator(q).evaluate((e, ends) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return ends.map(x => e.contains(document.elementFromPoint(x, b.y + 30))); }, [left + 1, right - 2]), `${q}: nothing cuts its ends`).toEqual([true, true]); // a box that is cut keeps its size, so ask what is seen there
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
}));
test('a low window and one of 899 px keep the one column, and the page goes from one to the other', ({ browser }) => desk(browser, [900, 560], async ({ page, at }) => {
  const two = async () => (await at('#sliders'))[0] > (await at('#say'))[2]; expect(await two()).toBe(true); expect((await at('#say'))[3] - (await at('#say'))[1], 'the text keeps its room').toBeGreaterThan(150);
  for (const [width, height, want] of [[899, 900, false], [932, 430, false], [900, 900, true]]) { await page.setViewportSize({ width, height }); expect(await two(), `${width} x ${height}`).toBe(want); }
}));
