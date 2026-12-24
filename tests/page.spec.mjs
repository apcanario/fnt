// The built page in Chromium. Yours: write a test here for each thing that a person can do.
import { expect, test } from '@playwright/test';
import { serve, verifySite } from 'toolkit/verify';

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
      expect(bad, 'with no network').toEqual([]);
    } finally { await context.close(); site.close(); }
  });
}

test('a person can write in the text area, and the page says that the letters are not there yet', async ({ browser }) => {
  const site = await serve('dist'), page = await browser.newPage(SCREENS.phone);
  await page.goto(site.origin);
  const text = page.getByLabel('Your text');
  await expect(text).toHaveValue('The quick brown fox jumps over the lazy dog');
  await text.fill('Hamburg');
  await expect(text).toHaveValue('Hamburg');
  await expect(page.getByText('The letters of fnt are in the making.')).toBeVisible();
  await page.close();
  site.close();
});
