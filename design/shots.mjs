// The pictures of design/approved/, from the built page: npm run build && node design/shots.mjs. A picture there changes only when Pedro says yes to it.
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const root = new URL('..', import.meta.url).pathname, exe = process.env.VERIFY_CHROMIUM, site = await serve(`${root}dist`), browser = await chromium.launch(exe ? { executablePath: exe } : {});
const cut = Object.fromEntries([...'ABDHKMNPRSXabdhmnpqru'].map(c => [c, 'cut']));
const own = { weight: 48, width: 72, contrast: 22, corners: 45, spacing: 40, cut: 100, ap: 72, a: 0, g: 0, style: 'round', much: 40, deco: { forms: cut, two: false } }, rests = { style: 'cassiopeia', much: 100 }; // the setting of design/directions/, and one with sliders that rest
const under = (page, q) => page.locator(q).evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - document.querySelector('header').offsetHeight));
const SCREENS = [
  ['1-first', 390, 844, own], ['2-letter-by-letter', 390, 844, own, async p => { await p.locator('#deco summary').tap(); await under(p, '#deco details'); }], ['3-rests', 390, 844, rests, p => under(p, '#sliders')],
  ['4-keyboard', 390, 500, own, p => p.locator('#say').tap()], ['5-wide', 1280, 900, own],
];
await Promise.all(['dark', 'light'].flatMap(colorScheme => SCREENS.map(async ([name, width, height, setting, act]) => {
  const small = width < 760, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: small ? 2 : 1, colorScheme, hasTouch: small, isMobile: small });
  const ready = async () => { await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--made') && document.querySelector('.pick')?.dataset.busy === 'false'); await page.waitForTimeout(500); };
  await page.goto(site.origin); await ready();
  await page.evaluate(s => { const m = history.state; m.store.push({ name: 'Mine 1', s: { ...m.store[0].s, ...s }, marks: [], seen: true, test: false }); m.mines = 1; m.at = m.store.length - 1; history.replaceState(m, ''); }, setting);
  await page.reload(); await ready(); await act?.(page); await page.waitForTimeout(400); await page.screenshot({ path: `${root}design/approved/${name}-${colorScheme}.png` }); await page.close();
})));
await browser.close(); site.close();
