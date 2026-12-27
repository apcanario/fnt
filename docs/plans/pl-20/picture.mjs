// The picture of row PL-20, docs/pictures/pl-20-android.jpg: npm run build && node docs/plans/pl-20/picture.mjs
// Made in a browser. The app is a stand-in for the plugin, the bars of Android are drawn over the page, and the icons are the files of android/ in the shapes that launchers cut.
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { serve } from 'toolkit/verify';

const read = f => readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8'), res = f => read(`android/app/src/main/res/${f}.xml`);
const browser = await chromium.launch({ executablePath: process.env.VERIFY_CHROMIUM ?? (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium') }), site = await serve('dist');

// ---- the icons: a drawing of Android as an SVG ----
const attr = (tag, name) => new RegExp(`android:${name}="([^"]+)"`).exec(tag)?.[1];
function body(xml, ink) {
  return xml.replace(/^[\s\S]*?<vector[^>]*>/, '').replace('</vector>', '').replace(/<group[^>]*>|<path[^>]*>/g, t => {
    if (t.startsWith('<path')) return `<path d="${attr(t, 'pathData')}" fill="${ink ?? attr(t, 'fillColor')}"/>`;
    const [px, py, sx, sy, x, y] = ['pivotX', 'pivotY', 'scaleX', 'scaleY', 'translateX', 'translateY'].map(k => Number(attr(t, k))); return `<g transform="translate(${x + px} ${y + py}) scale(${sx} ${sy}) translate(${-px} ${-py})">`;
  }).replaceAll('</group>', '</g>');
}
const ground = />(#[0-9a-f]{6})</.exec(res('values/ic_launcher_background'))[1], fore = res('drawable/ic_launcher_foreground'), one = res('drawable/ic_launcher_monochrome');
const layers = (radius, back, front) => `<svg viewBox="18 18 72 72" style="border-radius:${radius}"><rect width="108" height="108" fill="${back}"/>${front}</svg>`; // a launcher shows the 72 of 108 in the middle
const icons = [
  ['public/icon.svg, the drawing', read('public/icon.svg')],
  ['Android 8 and later, a circle', layers('50%', ground, body(fore))],
  ['Android 8 and later, rounded', layers('30%', ground, body(fore))],
  ['Themed, light', layers('50%', '#d9e2ff', body(one, '#1b2a55'))],
  ['Themed, dark', layers('50%', '#2b3a66', body(one, '#d9e2ff'))],
  ['Android 7, square', `<svg viewBox="0 0 96 96">${body(res('mipmap-anydpi/ic_launcher'))}</svg>`],
  ['Android 7, round', `<svg viewBox="0 0 96 96">${body(res('mipmap-anydpi/ic_launcher_round'))}</svg>`],
];

// ---- the page in the app ----
const app = how => { window.Capacitor = { PluginHeaders: [{ name: 'Out' }], nativePromise: async (_, method, o) => { if (how === 'full') throw Error('no room'); if (method === 'save') return how === 'old' ? { saved: false } : { saved: true, name: o.name }; } }; };
async function phone(how, save) {
  const context = await browser.newContext({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await context.newPage(); await page.addInitScript(app, how);
  await page.goto(site.origin); await page.waitForTimeout(700); await page.evaluate(() => document.documentElement.style.setProperty('--safe-area-inset-top', '32px'));
  if (save) { await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForTimeout(300); await page.evaluate(() => scrollTo(0, 1e6)); await page.getByRole('button', { name: 'Save TTF' }).tap(); await page.waitForFunction(() => !/^(Making.*)?$/.test(document.querySelector('#saved').textContent)); }
  const png = await page.screenshot(); await context.close(); return `data:image/png;base64,${png.toString('base64')}`;
}
const phones = [];
for (const [text, ...how] of [['The page begins under the status bar', 'new'], ['After Save: the file is in Downloads', 'new', true], ['After Save before Android 10: the share sheet opens', 'old', true], ['After Save on a full phone', 'full', true]]) phones.push([text, await phone(...how)]);

const page = await browser.newPage({ viewport: { width: 1560, height: 1040 }, deviceScaleFactor: 1.5 });
await page.setContent(`<style>body{margin:0;padding:28px 30px;background:#24242a;color:#f3f1ee;font:16px/1.4 system-ui,sans-serif}h1{font-size:20px;margin:0 0 18px}div.r{display:flex;justify-content:space-between;margin-bottom:26px}figure{margin:0;text-align:center}
.i{width:190px}.i svg{width:104px;height:104px;display:block;margin:0 auto 8px;overflow:hidden}.p{width:360px;text-align:left}.p div{position:relative;width:360px;height:700px;border-radius:22px;overflow:hidden;margin-bottom:8px}.p img{width:360px;display:block}
.bar{position:absolute;top:0;left:0;right:0;height:32px;line-height:32px;padding:0 18px;display:flex;justify-content:space-between;font-size:13px}.nav{position:absolute;bottom:8px;left:120px;width:120px;height:4px;border-radius:2px;background:#f3f1ee}</style>
<h1>In a browser, with a stand-in for the Android app: not a photo of a phone. The clock and the line at the foot are drawn.</h1>
<div class="r">${icons.map(([t, svg]) => `<figure class="i">${svg}${t}</figure>`).join('')}</div>
<div class="r">${phones.map(([t, src]) => `<figure class="p"><div><img src="${src}"><span class="bar"><span>12:30</span><span>100 %</span></span><span class="nav"></span></div>${t}</figure>`).join('')}</div>`);
await page.waitForTimeout(300); await page.screenshot({ path: 'docs/pictures/pl-20-android.jpg', type: 'jpeg', quality: 82, fullPage: true });
await browser.close(); site.close(); process.exit();
