// Runs over all drawn styles by itself: a new entry in STYLES needs no new test.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from 'vitest';
import { fontFile, place } from '../src/font/build.ts';
import { GLYPHS } from '../src/engine/glyphs.ts';
import { ring } from '../src/engine/morph.ts';
import { drawings, faded, load } from '../src/engine/shape.ts';
import { START } from '../src/engine/sliders.ts';
import { STYLES } from '../src/engine/styles.ts';
import { area } from '../src/engine/union.ts';

const ACCENTS = '\u0300\u0301\u0302\u0303\u0308\u030A\u0327', MISSING = { creatrio: [...'0123456789'], cassiopeia: [] }; // the accents by themselves: no place of the font has one
const NAMES = Object.keys(STYLES), LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'];
await Promise.all(NAMES.map(load));
const dataOf = async style => JSON.parse(await readFile(new URL(`../src/engine/shapes/${style}.json`, import.meta.url), 'utf8'));

test.each(NAMES)('%s: each character parses, is closed, has ink and a sensible advance', async style => {
  const bad = [], data = await dataOf(style); expect([...LETTERS, ...ACCENTS].filter(c => !data[c]), 'all letters and accents are there').toEqual([]);
  for (const [c, forms] of Object.entries(data)) {
    const mark = ACCENTS.includes(c); if (!mark && !GLYPHS.includes(c)) bad.push(`${c}: the font has no such character`); if (forms.length !== STYLES[style].strokes.length) bad.push(`${c}: ${forms.length} drawings`);
    for (const [adv, d] of forms) { if (typeof adv !== 'number' || !(adv > (mark ? 16 : 60) && adv < 1600)) bad.push(`${c}: advance ${adv}`); if (!/^(M-?[\d.]+ -?[\d.]+([LCQ]-?[\d.]+( -?[\d.]+)+)+Z)+$/.test(String(d).replace(/,/g, ' ').replace(/\s*([MLCQZ])\s*/g, '$1'))) bad.push(`${c}: the path ${String(d).slice(0, 40)}`); }
    for (const { contours, adv } of drawings(style, c) ?? []) {
      const R = contours.map(ring), x0 = Math.min(...R.map(r => r.x0)), x1 = Math.max(...R.map(r => r.x1)), numbers = contours.flatMap(q => [q.x, q.y, ...q.segs.flatMap(s => s.slice(1))]);
      if (!numbers.every(Number.isFinite)) bad.push(`${c}: a number that is none`); if (!(contours.reduce((t, q) => t + area(q), 0) > 500)) bad.push(`${c}: no ink`);
      for (const q of contours) { const [x, y] = q.segs.at(-1).slice(-2); if (Math.hypot(x - q.x, y - q.y) > 0.02) bad.push(`${c}: an open outline`); }
      if (!mark && (x0 < -0.35 * adv || x1 > 1.35 * adv)) bad.push(`${c}: from ${x0} to ${x1}, advance ${adv}`);
    }
  }
  expect(bad).toEqual([]);
});

test.each(NAMES)('%s: a character with no drawing is the base letter that fits the style', style => {
  const s = { ...START, style, much: 100 }, none = [...GLYPHS].filter(c => !drawings(style, c)); expect(none.filter(c => c.normalize('NFD').length > 1), 'letters with an accent').toEqual([]); if (MISSING[style]) expect(none).toEqual(MISSING[style]); else expect(none).toContain('@');
  const { M } = place(s), base = place({ ...faded(s), style: undefined }).M; for (const c of none) { expect(M[c].contours.length, c).toBeGreaterThan(0); expect(M[c].contours, c).toEqual(base[c].contours); }
  const hint = place({ ...s, much: 1 }).M, start = place({ ...faded({ ...s, much: 1 }), style: undefined }).M; for (const c of none) expect(Math.abs(hint[c].adv - start[c].adv), `${c}: its white grows to the one of the style, and does not jump`).toBeLessThan(4); // the width at 100: src/font/kerning.test.ts
});

test.each(NAMES)('%s: a parser takes the saved font, on the way and in full', async style => {
  const dir = await mkdtemp(join(tmpdir(), 'fnt-'));
  try {
    await Promise.all([60, 100].map(async much => { const file = join(dir, `${much}.ttf`); await writeFile(file, await fontFile({ ...START, style, much }, `Test ${style}`)); const { stdout, stderr } = await promisify(execFile)('python3', ['-m', 'ots', file]).catch(e => { throw Error(`the sanitizer refused ${style} at ${much}, or it is not there (pip install -r requirements.txt): ${e.stderr}`); }); expect(stdout + stderr).not.toMatch(/WARNING|ERROR/); }));
  } finally { await rm(dir, { recursive: true }); }
}, 60_000);
