// Is the built page in the browser the same as before? Pictures pixel for pixel, saved fonts byte for byte, and what the first view loads (row PL-20).
//   npm run build && node docs/plans/pl-20/same.mjs <dist of the base commit> dist
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const [base, now] = process.argv.slice(2), exe = process.env.VERIFY_CHROMIUM ?? (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium');
const browser = await chromium.launch({ executablePath: exe }), sites = await Promise.all([serve(base), serve(now)]), bad = [], n = { pictures: 0, fonts: 0 };
const made = page => page.evaluate(() => document.documentElement.style.getPropertyValue('--made'));
const idle = async page => { let was; do { was = await made(page); await page.waitForTimeout(150); } while (!was || was !== await made(page) || await page.locator('.pick[data-busy=true]').count()); };
const shape = async (page, times) => { const s = page.getByRole('slider', { name: 'Shape' }); await s.press('Home'); for (let i = 0; i < times; i++) await s.press('ArrowRight'); };

/** What a person does, one after the other; after each step a picture of the whole page. */
const STEPS = {
  start: async () => {},
  'More sliders open': async p => { await p.locator('#fold summary').click(); },
  'every other fold open': async p => { await p.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; }); },
  'a decorative box': async p => { await p.getByRole('checkbox').first().click(); },
  'Test 6': async p => { await p.locator('#tests button').nth(5).click(); },
  'a style, half way': async p => { await shape(p, 7); await p.getByRole('slider', { name: 'Intensity' }).press('PageDown'); },
  'a mark, and signs that are not there': async p => { await p.locator('#ten button').nth(3).click(); await p.locator('#say').fill('Ÿ º Hamburg'); },
  'a font of one\'s own, and its new name': async p => { await p.locator('#tests button').first().click(); await p.getByRole('slider', { name: 'Weight', exact: true }).press('PageUp'); await p.locator('#name').click(); },
  'the name is kept, then the font is deleted': async p => { await p.locator('#naming input').fill('Rivers'); await p.locator('#naming button').click(); await p.locator('#drop').click(); },
  'all folds closed': async p => { await p.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = false; }); },
};
const FONTS = [async () => {}, ...[1, 2, 3, 4, 5].map(i => p => p.locator('#tests button').nth(i).click()), p => shape(p, 1), p => shape(p, 12), async p => { await p.locator('#tests button').first().click(); await p.getByRole('checkbox').first().click(); }];

async function look(site, [width, height], colorScheme) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' }), page = await context.newPage(), out = [];
  // a section that was never near the screen holds its place with a guess (content-visibility), so two pictures of one page can differ: draw them all
  await page.goto(site.origin); await page.addStyleTag({ content: 'section.far { content-visibility: visible !important }' }); await page.evaluate(() => document.fonts.ready); await idle(page);
  for (const [name, go] of Object.entries(STEPS)) { await go(page); await idle(page); await page.evaluate(() => { if (!document.activeElement?.closest('#naming')) document.activeElement?.blur(); scrollTo(0, 0); }); await page.waitForTimeout(50); out.push([name, await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' })]); }
  await page.goto(`${site.origin}/privacy.html`); out.push(['the privacy page', await page.screenshot({ fullPage: true })]);
  await context.close(); return out;
}
async function fonts(site) {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' }), page = await context.newPage(), out = [];
  await page.goto(site.origin); await idle(page);
  for (const go of FONTS) { await go(page); await idle(page); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save TTF' }).click()]); await page.waitForTimeout(50); out.push([file.suggestedFilename(), createHash('sha256').update(readFileSync(await file.path())).digest('hex'), await page.locator('#saved').textContent()].join(' ')); }
  await context.close(); return out;
}
/** The bytes of the files that the page asks for until nothing more comes. */
async function weight(site) {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' }), page = await context.newPage(), all = []; page.on('response', r => all.push(r.body().then(b => b.length)));
  await page.goto(site.origin, { waitUntil: 'networkidle' }); const list = await Promise.all(all); await context.close(); return `${list.length} files, ${list.reduce((a, b) => a + b)} bytes`;
}

const jobs = [[320, 800], [360, 800], [390, 800], [768, 800], [844, 390], [932, 430], [1024, 700], [1280, 800], [1920, 1080]].flatMap(w => ['light', 'dark'].map(c => async () => {
  const [a, b] = await Promise.all(sites.map(s => look(s, w, c)));
  a.forEach(([name, png], i) => { n.pictures++; if (!png.equals(b[i][1])) bad.push(`${w.join(' x ')}, ${c}, ${name}: another picture`); });
  if (new Set(a.map(x => createHash('sha256').update(x[1]).digest('hex'))).size < a.length - 1) bad.push(`${w.join(' x ')}, ${c}: the steps look alike, so they prove nothing`);
}));
jobs.push(async () => { const [a, b] = await Promise.all(sites.map(fonts)); a.forEach((x, i) => { n.fonts++; if (x !== b[i]) bad.push(`font ${i}: ${x}, not ${b[i]}`); }); if (new Set(a).size < a.length) bad.push('two settings gave one font'); });
// five at a time, for most of a job is waiting
await Promise.all([0, 1, 2, 3, 4].map(async () => { for (let job; (job = jobs.shift());) await job(); }));
console.log(`first view: ${await weight(sites[0])} before, ${await weight(sites[1])} now`);
await browser.close(); for (const s of sites) s.close();
console.log(bad.join('\n') || `EQUAL: ${n.pictures} pictures, ${n.fonts} fonts with their names`); process.exit(bad.length ? 1 : 0);
