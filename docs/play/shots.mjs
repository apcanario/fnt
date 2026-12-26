// The store pictures, from the built page: `npm run build`, then `node docs/play/shots.mjs [name ...]`. Look at each one before it goes in.
// Needs a Chromium (VERIFY_CHROMIUM, or the one of Playwright). The sliders are moved by the keys, as a person can.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const want = process.argv.slice(2), exe = process.env.VERIFY_CHROMIUM, here = new URL('.', import.meta.url).pathname;
const SIZES = { phone: [432, 768, 2.5], 'tablet-7': [648, 1152, 2], 'tablet-10': [1280, 720, 2] }; // CSS size and scale: 9:16 or 16:9
const SLAB = { Weight: 82, Width: 42, Contrast: 55, Serifs: 60 }, FINE = { Weight: 30, Contrast: 95, Serifs: 40, Shape: 40 }, BLOCK = { Weight: 95, Width: 30, Contrast: 0, Shape: 85 }, ROUND = { Weight: 70, Width: 60, Contrast: 0, Shape: 30, Corners: 100 };
// name, size, the text, the sliders, what to do then
const SHOTS = [
  ['1-slab', 'phone', 'Night garden, six films by the river', SLAB],
  ['2-fine', 'phone', 'Paper moon, a small book fair', FINE],
  ['3-block', 'phone', 'Second wind, a run before breakfast', BLOCK],
  ['4-decorative', 'phone', 'SOFT MACHINE DRAWINGS THAT MOVE', { Weight: 45, Contrast: 0 }, async p => { for (const n of ['One cut', 'Arches']) await p.getByRole('checkbox', { name: n }).tap(); await see(p, 'Decorative letters'); }],
  ['5-text', 'phone', 'Night garden, six films by the river', SLAB, async p => { await p.evaluate(() => document.querySelector('.dark').scrollIntoView({ block: 'end' })); }],
  ['6-save', 'phone', 'Soft machine, drawings that move', ROUND, async p => { for (let i = 0; i < 3; i++) { await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(500); } }],
  ['1-slab', 'tablet-7', 'Night garden, six films by the river', SLAB], ['2-round', 'tablet-7', 'Soft machine, drawings that move', ROUND],
  ['1-fine', 'tablet-10', 'Paper moon, a small book fair', FINE], ['2-block', 'tablet-10', 'Second wind, a run before breakfast', BLOCK],
];
// the four settings of the graphic: a letter, its colours
const GRAPHIC = [[SLAB, 'g', '#1d5bd6', '#ffffff'], [FINE, 'e', '#0a0a0c', '#f2f2f0'], [BLOCK, 'S', '#f2f2f0', '#0a0a0c'], [ROUND, 'a', '#1d5bd6', '#ffffff']];
const see = (p, words) => p.evaluate(w => [...document.querySelectorAll('h2, summary, legend')].find(e => e.textContent.trim() === w)?.scrollIntoView({ block: 'center' }), words);
/** Home, then one key press for each step. */
const move = async (page, sliders) => { for (const [s, v] of Object.entries(sliders)) { await page.getByRole('slider', { name: s, exact: true }).focus(); await page.keyboard.press('Home'); for (let i = 0; i < v; i++) await page.keyboard.press('ArrowRight'); } };

const site = await serve('dist'), browser = await chromium.launch(exe ? { executablePath: exe } : {});
for (const [name, size, text, sliders, then] of SHOTS) {
  if (want.length && !want.some(w => `${size}/${name}`.includes(w))) continue; const [width, height, deviceScaleFactor] = SIZES[size], dir = `${here}${size}/`; mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', e => { console.log('error in the page:', e.message); process.exitCode = 1; }); page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(site.origin)) { console.log('asked outside:', r.url()); process.exitCode = 1; } });
  await page.goto(site.origin); await page.waitForTimeout(1200); await page.locator('#say').fill(text);
  await move(page, sliders);
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await page.waitForTimeout(800); await then?.(page); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}${name}.png` }); console.log(`${size}/${name}.png`); await context.close();
}

// The graphic: one letter in each of four settings, drawn by the page itself. No words of ours.
if (!want.length || want.includes('feature')) {
  const parts = []; let page;
  for (const [sliders, letter, ground, ink] of GRAPHIC) {
    page = await browser.newPage({ viewport: { width: 256, height: 500 } }); await page.goto(site.origin); await page.waitForTimeout(1200); await page.locator('#say').fill(letter); await move(page, sliders); await page.waitForTimeout(1500);
    await page.evaluate(([letter, ground, ink]) => { const d = document.createElement('div'); d.textContent = letter; d.style.cssText = `position:fixed;inset:0;z-index:999;background:${ground};color:${ink};font-size:400px;line-height:500px;text-align:center;font-family:${getComputedStyle(document.querySelector('#say')).fontFamily}`; document.body.append(d); }, [letter, ground, ink]);
    await page.waitForTimeout(300); parts.push((await page.screenshot()).toString('base64')); await page.close();
  }
  page = await browser.newPage({ viewport: { width: 1024, height: 500 } }); await page.setContent(`<style>*{margin:0}body{display:flex}</style>${parts.map(p => `<img src="data:image/png;base64,${p}">`).join('')}`);
  await page.waitForTimeout(300); await page.screenshot({ path: `${here}feature-graphic-1024x500.png` }); console.log('feature-graphic-1024x500.png');
}
await browser.close(); site.close();
