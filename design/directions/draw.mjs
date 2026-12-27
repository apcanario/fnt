// The three drawings of the look, on the page of today with the real letters: node design/directions/draw.mjs [a b c today]
// It starts the page with vite, puts one setting and one style sheet on it, and takes the pictures. The app does not load a file of this folder.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const here = f => fileURLToPath(new URL(f, import.meta.url)), only = process.argv.slice(2), looks = only.length ? only : ['today', 'a', 'b', 'c'], seen = {}, whole = {};
// The setting of all pictures: End cut upright, and the decorative form Cut in each letter that has it.
const cut = Object.fromEntries([...'ABDHKMNPRSXabdhmnpqru'].map(c => [c, 'cut']));
const setting = { weight: 48, width: 72, contrast: 22, corners: 45, spacing: 40, cut: 100, ap: 72, a: 0, g: 0, style: 'round', much: 40, deco: { forms: cut, two: false } };
mkdirSync(here('pictures/'), { recursive: true });
const vite = await createServer({ root: here('../../'), logLevel: 'error', server: { port: 5199 } }); await vite.listen();
const browser = await chromium.launch(process.env.VERIFY_CHROMIUM ? { executablePath: process.env.VERIFY_CHROMIUM } : {});

async function draw(look, theme) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => { throw e; });
  const settled = async () => { await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--made').includes('made') && document.querySelector('.pick').dataset.busy === 'false'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); };
  await page.goto('http://localhost:5199/'); await settled();
  await page.evaluate(own => { const m = history.state; m.store.push({ name: 'Mine 1', s: { ...m.store[0].s, ...own }, marks: [], seen: true, test: false }); m.mines = 1; m.at = m.store.length - 1; history.replaceState(m, ''); }, setting);
  await page.reload(); await settled();
  if (look !== 'today') {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    for (const f of ['base.css', `${look}.css`]) await page.addStyleTag({ path: here(f) });
    await page.evaluate(() => { // --at and --n: where a slider stands, for the style sheet
      for (const s of document.querySelectorAll('.s')) { const at = s.querySelector('.fill').style.width; s.style.setProperty('--at', at); s.style.setProperty('--n', parseFloat(at) / 100); }
      // the lines of the letters: where a line of the text has its foot, from the font itself
      const say = document.querySelector('#say'), c = getComputedStyle(say), g = document.createElement('canvas').getContext('2d'); g.font = `${c.fontSize} ${c.fontFamily}`;
      const m = g.measureText('x'), L = parseFloat(c.lineHeight), foot = (L - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      for (const [k, v] of Object.entries({ row: L, foot })) document.documentElement.style.setProperty(`--${k}`, `${v}px`);
    });
  }
  await page.waitForTimeout(200);
  const say = await page.evaluate(() => { const s = document.querySelector('#say'); return { over: s.scrollHeight - s.clientHeight, wide: document.documentElement.scrollWidth, rows: [...document.querySelectorAll('.s')].filter(x => x.getBoundingClientRect().bottom <= innerHeight).length, all: document.querySelectorAll('.s').length }; });
  console.log(look, theme, say);
  const key = look === 'today' ? look : `${look}-${theme}`;
  seen[key] = await page.screenshot({ path: here(`pictures/${key}.png`) });
  await page.evaluate(() => { document.querySelector('#fold').open = true; });
  whole[key] = await page.screenshot({ fullPage: true });
  await page.close();
}
/** The three side by side, under their letters. */
async function sheet(name, from, theme, scale) {
  const page = await browser.newPage({ viewport: { width: 1282, height: 800 }, deviceScaleFactor: scale }), img = l => `<figure><figcaption>${l.toUpperCase()}</figcaption><img src="data:image/png;base64,${from[`${l}-${theme}`].toString('base64')}"></figure>`;
  await page.setContent(`<style>body{margin:0;padding:28px;display:flex;gap:28px;align-items:flex-start;background:${theme === 'dark' ? '#3a3a3d' : '#b9b7af'};color:${theme === 'dark' ? '#f2f1ee' : '#141413'};font:700 40px/1 sans-serif}figure{margin:0}figcaption{margin:0 0 20px}img{display:block;width:390px}</style>${['a', 'b', 'c'].map(img).join('')}`);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  await page.screenshot({ path: here(`pictures/${name}`), fullPage: true, ...(name.endsWith('jpg') ? { quality: 82 } : {}) }); await page.close();
}
await Promise.all(looks.flatMap(l => l === 'today' ? [draw(l, 'dark')] : [draw(l, 'dark'), draw(l, 'light')]));
if (!only.length) await Promise.all([sheet('sheet-dark.png', seen, 'dark', 2), sheet('sheet-light.png', seen, 'light', 2), sheet('whole-dark.jpg', whole, 'dark', 1), sheet('whole-light.jpg', whole, 'light', 1)]);
await browser.close(); await vite.close();
