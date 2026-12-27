// What a step of the finger does not do again (backlog/43).
import { expect, test } from 'vitest';
import { load, shaped, styled } from './shape.ts';
import { letter } from './bends.ts';
import { plan } from './letters.ts';
import { START, values } from './sliders.ts';
import { layout, type LayoutOptions } from './spacing.ts';

await load('creatrio');

test('two stems of one letter in turns: each is drawn one time', () => { // on the way to a style a letter can ask for the stem of the style and for the one of that Intensity, in each step
  const at = (stem: number) => styled('creatrio', 'A', stem), [a, b] = [60, 70].map(at); expect(a).not.toEqual(b);
  for (let i = 0; i < 3; i++) { expect(at(60)).toBe(a); expect(at(70)).toBe(b); }
});

test('the outlines of the style stay the same ones while the stem and the em stay: what is measured on them is kept', () => {
  const s = { ...START, style: 'creatrio' as const, much: 100 }, at = (width: number, em: number) => shaped({ ...s, width }, 60, 'n', () => null, em)!.contours;
  const a = at(50, 0.9); expect(at(58, 0.9)).toBe(a); expect(at(58, 1.1)).not.toEqual(a);
});

test('the spacing with no pair to kern gives each letter the same place as the one with all pairs', () => {
  for (const more of [{}, { serifs: 60, weight: 80 }, { width: 140, spacing: -20 }, { print: 60, contrast: 90 }]) {
    const g = plan(values({ ...START, ...more })), raw = Object.fromEntries([...'nlHoOvyfjAVT.,:07iéçÅ"'].map(c => [c, letter(c, g).contours])), o: LayoutOptions = { xh: g.xh, cap: g.cap, track: 4, ct: 0.3, wear: g.wear, tight: 0, wide: 0 };
    const { glyphs, word, pairs } = layout(raw, o), less = layout(raw, { ...o, only: [] }); expect(pairs.length).toBeGreaterThan(0); expect(less).toEqual({ glyphs, word, pairs: [] });
  }
});
