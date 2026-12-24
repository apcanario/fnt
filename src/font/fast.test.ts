// The quick pictures while a finger moves a slider.
import { expect, test } from 'vitest';
import { letter } from '../engine/bends.ts';
import { plan } from '../engine/letters.ts';
import { range, START, values } from '../engine/sliders.ts';
import type { Setting } from '../engine/types.ts';
import { union, type Info } from '../engine/union.ts';
import { build, type Kept } from './build.ts';

test('a quick step finds an outline wherever the full way finds one: or a letter loses its corners for one step', () => {
  const lost: string[] = []; let coarse = 0;
  for (const [key, more] of [['width', { serifs: 35, trap: 30 }], ['xh', { serifs: 20, corners: 40 }]] as const) {
    const s: Setting = { ...START, ...more }, { lo, hi } = range(s, key);
    for (let v = lo; v <= hi; v += 3) { const g = plan(values({ ...s, [key]: v })); for (const c of 'Hamburgefonstivxkwz') { const info: Info = { fast: true }; if (!union(letter(c, g).contours, info) && union(letter(c, g).contours)) lost.push(`${c} at ${key} ${v}`); if (info.tries! > 1) coarse++; } }
  }
  expect(coarse, 'steps where fewer points give no outline: the test sees the second way').toBeGreaterThan(0); expect(lost).toEqual([]);
});

test('each step of Corners changes the quick picture', () => {
  const seen = [4, 6, 10, 14, 20, 25, 31, 32, 40].map(corners => build({ ...START, corners }, { fast: true, chars: 'nRa' }).join());
  expect(new Set(seen).size).toBe(seen.length);
});

test('the picture after the finger is the full one, with nothing of the quick ones in it', () => {
  for (const more of [{ corners: 12 }, { print: 25 }, { corners: 40 }, { trap: 50 }, { corners: 40, bends: 50 }]) {
    const s: Setting = { ...START, ...more }, kept: Kept = { key: '', unions: {} }, chars = 'nRag&'; build(s, { fast: true, chars, kept });
    expect(build(s, { chars, kept }), JSON.stringify(more)).toEqual(build(s, { chars }));
  }
});
