// The store pictures, from the built page: `npm run store` makes them all, with the icons and the banner. After a build, `node docs/play/shots.mjs [name ...]` makes some.
// Look at each one before it goes in. Needs a Chromium (VERIFY_CHROMIUM, or the one of Playwright). The sliders are moved by the keys, as a person can.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const want = process.argv.slice(2), exe = process.env.VERIFY_CHROMIUM, here = new URL('.', import.meta.url).pathname;
const GROUND = '#1c1d1f', DOT = '#F2C14E';
// The frame, the same in all apps, in the numbers of a phone picture (1080 x 1920). A tablet has the same, times width / 1080.
const SIDE = 80, BASE = 160, LETTERS = 76, DOT_Y = 240, DOT_R = 34, TOP = 320, CORNER = 24;
// width of the picture, and the width of the page in it in CSS px. All are 9:16: on a picture that lies on its side the frame leaves only a strip for the page
const SIZES = { phone: [1080, 368], 'tablet-7': [1296, 552], 'tablet-10': [1620, 768] };
const SLAB = { Weight: 60, Width: 21, Contrast: 51, Serifs: 45 }, FINE = { Weight: 22, Contrast: 89, Serifs: 40 }, HEAVY = { Weight: 70, Corners: 100 };

const top = (page, words) => page.evaluate(w => {
  const e = [...document.querySelectorAll('h2, .s .n')].find(e => e.textContent.trim().startsWith(w)), box = e.closest('.s, section');
  scrollTo(0, 0); scrollTo(0, box.getBoundingClientRect().top - document.querySelector('header').offsetHeight - (box.matches('.s') ? 1 : 12)); // over a slider stands the knob of the one before
}, words);
const style = (name, much) => async page => {
  const shape = page.getByRole('slider', { name: 'Shape', exact: true }), at = shape.locator('.v'); await shape.focus();
  for (let i = 0; i < 22 && await at.textContent() !== name; i++) await page.keyboard.press('ArrowRight');
  if (await at.textContent() !== name) throw new Error(`no Shape ${name}`);
  await move(page, { Intensity: much });
};
const boxes = (...names) => async page => { for (const n of names) await page.getByRole('checkbox', { name: n }).tap(); };
const paper = async page => {
  const [title, text] = [page.locator('.dark h3'), page.locator('.dark p')];
  await title.fill('Night garden'); await text.fill('Six films by the river, one each Friday in June. Bring a blanket and something warm to drink. We start when the last light leaves the water, and we end before the last boat.');
};
// name, size, caption, the text in the letters, the sliders, what more to do, what stands at the top
// The captions stand word for word in listing.md or on the page; only a first letter got large.
const SHOTS = [
  ['1-move', 'phone', 'Move the sliders', 'Night garden, six films by the river', SLAB, null, 'Sliders'],
  ['2-letters', 'phone', 'Every letter changes', 'Second wind, a run before breakfast', { Weight: 50 }, style('Gothic', 100), 'Shape'],
  ['3-decorative', 'phone', 'Decorative letters', 'SOFT MACHINE DRAWINGS THAT MOVE', { Weight: 45, Contrast: 0 }, boxes('Closed tops', 'A slash through'), 'Decorative letters'],
  ['4-page', 'phone', 'As a page', 'Night garden', FINE, paper, 'As a page'],
  ['5-own', 'phone', 'Make your own font', 'Paper moon, a small book fair', HEAVY, style('Loud vowels', 100), 'Shape'],
  ['1-move', 'tablet-7', 'Move the sliders', 'Night garden, six films by the river', SLAB, null, 'Sliders'],
  ['2-letters', 'tablet-7', 'Every letter changes', 'Second wind, a run before breakfast', { Weight: 50 }, style('Gothic', 100), 'Shape'],
  ['1-move', 'tablet-10', 'Move the sliders', 'Paper moon, a small book fair', { Weight: 70, Contrast: 0, Corners: 100 }, null, 'Sliders'],
  ['2-decorative', 'tablet-10', 'Decorative letters', 'SOFT MACHINE DRAWINGS THAT MOVE', { Weight: 45, Contrast: 0 }, async p => { await paper(p); await boxes('One cut', 'Arches')(p); }, 'Decorative letters'], // not lower on the page: there it is still the letter test
];
/** Home, then one key press for each step. */
const move = async (page, sliders) => { for (const [s, v] of Object.entries(sliders)) { await page.getByRole('slider', { name: s, exact: true }).focus(); await page.keyboard.press('Home'); for (let i = 0; i < v; i++) await page.keyboard.press('ArrowRight'); } };
const bad = words => { console.log(words); process.exitCode = 1; };
const url = (type, bytes) => `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;

const site = await serve('dist'), browser = await chromium.launch(exe ? { executablePath: exe } : {});
/** Draws one picture in its real pixels. The PNG has no alpha: the page behind it is opaque. */
async function draw(width, height, svg, file) {
  const page = await browser.newPage({ viewport: { width, height } });
  const font = url('font/woff2', readFileSync(new URL('../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', import.meta.url)));
  await page.setContent(`<style>@font-face{font-family:Caption;font-weight:100 1000;src:url(${font})}*{margin:0}svg{display:block}</style>${svg}`);
  const wide = await page.evaluate(async () => { await document.fonts.load('800 76px Caption'); await Promise.all([...document.images].map(i => i.decode())); return document.fonts.check('800 76px Caption') ? document.querySelector('text')?.getBBox().width ?? 0 : Infinity; });
  if (wide > width * (1 - 2 * SIDE / 1080)) bad(`${file}: the caption is too wide, or its font did not load`);
  writeFileSync(here + file, await page.screenshot()); console.log(file); await page.close();
}

async function shot([name, size, caption, text, sliders, then, at]) {
  const [width, css] = SIZES[size], height = width / 9 * 16, k = width / 1080, w = width - 2 * SIDE * k, h = height - (TOP + SIDE) * k;
  mkdirSync(here + size, { recursive: true });
  const context = await browser.newContext({ viewport: { width: css, height: Math.round(h * css / w) }, deviceScaleFactor: w / css, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', e => bad(`error in the page: ${e.message}`)); page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(site.origin)) bad(`asked outside: ${r.url()}`); });
  await page.goto(site.origin); await page.waitForTimeout(1200); await page.locator('#say').fill(text);
  await move(page, sliders); await then?.(page);
  await page.evaluate(() => document.activeElement?.blur()); await page.waitForTimeout(800); await top(page, at); await page.waitForTimeout(1500); await top(page, at); await page.waitForTimeout(300);
  const png = await page.screenshot(); await context.close();
  if (png.readUInt32BE(16) !== w || png.readUInt32BE(20) !== h) bad(`${size}/${name}: the page is ${png.readUInt32BE(16)} x ${png.readUInt32BE(20)}, not ${w} x ${h}`);
  await draw(width, height, `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="${GROUND}"/>
    <text x="${SIDE}" y="${BASE}" font-family="Caption" font-weight="800" font-size="${LETTERS}" fill="#fff">${caption}</text><circle cx="${SIDE + DOT_R}" cy="${DOT_Y}" r="${DOT_R}" fill="${DOT}"/>
    <clipPath id="c"><rect x="${SIDE}" y="${TOP}" width="920" height="1520" rx="${CORNER}"/></clipPath><image x="${SIDE}" y="${TOP}" width="920" height="1520" clip-path="url(#c)" href="${url('image/png', png)}"/></svg>`, `${size}/${name}.png`);
}

const todo = SHOTS.filter(([name, size]) => !want.length || want.some(w => `${size}/${name}`.includes(w)));
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await shot(todo.shift()); }));

// The banner: the word of the icon and one circle.
if (!want.length || want.includes('feature')) {
  const word = readFileSync(new URL('../../public/icon.svg', import.meta.url), 'utf8').match(/<path[^>]*\/>/)[0];
  await draw(1024, 500, `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500"><rect width="1024" height="500" fill="${GROUND}"/><g transform="translate(72 285) scale(6.3889) translate(-10 -58)">${word}</g><circle cx="106" cy="400" r="34" fill="${DOT}"/></svg>`, 'feature-graphic-1024x500.png');
}
await browser.close(); site.close();
