// Every icon from one source, public/icon.svg. Run `npm run icons` after you change it.
// From the template, changed here (ICON): the round form for launchers that cut a shape, and the icon of the store.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const svg = readFileSync(new URL('public/icon.svg', root), 'utf8');
// The round form: the ground stays whole, the drawing on it gets smaller and goes up, to stand inside the circle that no launcher cuts.
const [, head, drawing] = svg.match(/^(<svg[^>]*><rect[^>]*\/>)(.*)<\/svg>\s*$/s) ?? [];
if (!drawing) throw new Error('icons: public/icon.svg has to be a ground (rect) and the drawing on it');
const round = `${head}<g transform="translate(48 48) scale(.8) translate(-48 -57)">${drawing}</g></svg>`;
const exe = process.env.VERIFY_CHROMIUM;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage();
/** The same pixels as a 32 bit PNG, which Google Play asks of the store icon: a screenshot with no clear pixel comes with 24. */
const deep = async png => Buffer.from(await page.evaluate(async src => {
  const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png').split(',')[1];
}, `data:image/png;base64,${png.toString('base64')}`), 'base64');
mkdirSync(new URL('assets/', root), { recursive: true });
for (const [size, file, form] of [
  [192, 'public/icon-192.png', svg], [512, 'public/icon-512.png', svg], [512, 'docs/play/icon-512.png', svg],
  [512, 'public/icon-maskable-512.png', round], [1024, 'assets/icon-only.png', svg],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${form}`);
  writeFileSync(fileURLToPath(new URL(file, root)), await deep(await page.screenshot({ omitBackground: true })));
  console.log(`icons: ${file}`);
}
await browser.close();
