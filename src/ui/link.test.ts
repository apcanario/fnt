import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FORMS, type Form } from '../engine/deco.ts';
import { MINE_1 } from '../engine/mine.ts';
import { rounded } from '../engine/shape.ts';
import { ALL, ends, START } from '../engine/sliders.ts';
import { SHAPES } from '../engine/styles.ts';
import { TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';
import { BOX, codeIn, codeOf, fontOf, linkOf, SLIDER, STYLE } from './link.ts';

/** The setting as the letters read it: with no words for "nothing". */
const plain = (s: Setting) => ({ ...s, style: s.style ?? 0, much: s.style ? s.much ?? 0 : 0, whole: !!s.whole, deco: { two: !!s.deco?.two, forms: Object.fromEntries(Object.entries(s.deco?.forms ?? {}).sort()) } });

test('20,000 random links open the same setting, boxes too', () => {
  let h = 9; const any = (n: number) => { h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((h ^ h >>> 13) >>> 0) % n; }, bad: string[] = [];
  for (let i = 0; i < 20000; i++) {
    const s: Setting = { ...START, a: 100 * any(2), g: 100 * any(2) }; for (const [k] of ALL) { const [a, b] = ends(k), dice = any(8); s[k] = dice === 0 ? a : dice === 1 ? b : a + any(b - a + 1); }
    const style = SHAPES[any(SHAPES.length)]; if (style) { s.style = style; s.much = any(101); if (!any(9)) s.whole = true; }
    if (any(3)) { const forms: Record<string, Form> = {}; for (const c in FORMS) if (!any(3)) forms[c] = FORMS[c][any(FORMS[c].length)]; s.deco = { forms, two: !any(2) }; }
    const code = codeOf(s), back = fontOf(code); if (!back || back === 'newer' || JSON.stringify(plain(back)) !== JSON.stringify(plain({ ...START, ...s })) || codeOf(back) !== code) bad.push(code);
  }
  expect(bad.slice(0, 3)).toEqual([]);
});

test('the links of each version, kept as data, open the setting that they were made from', () => {
  const kept = JSON.parse(readFileSync(new URL('links.json', import.meta.url), 'utf8')) as { version: number; code: string; s: Setting }[];
  expect(kept.length).toBeGreaterThan(8); for (const { code, s } of kept) expect(plain(fontOf(code) as Setting), code).toEqual(plain(s));
  expect(fontOf(kept[0].code)).toEqual(rounded(MINE_1)); expect(kept.slice(1, 7).map(x => x.s)).toEqual(TESTS);
});

test('the list has each slider, style and form of today, each one time', () => {
  expect(new Set(STYLE)).toEqual(new Set(SHAPES.filter(Boolean))); expect(new Set(STYLE).size).toBe(STYLE.length);
  expect([...BOX].sort()).toEqual(Object.entries(FORMS).flatMap(([c, l]) => l.map(f => `${c} ${f}`)).sort());
  const from = codeOf(START); for (const [k] of ALL) expect(codeOf({ ...START, [k]: START[k] + 1 }), k).not.toBe(from);
});

test('a link that is cut, changed or from a later version opens no font', () => {
  const code = codeOf(MINE_1); for (let i = 0; i < code.length; i++) { expect(fontOf(code.slice(0, i)), `cut at ${i}`).toBeNull(); const other = code[i] === 'A' ? 'B' : 'A'; expect(fontOf(code.slice(0, i) + other + code.slice(i + 1)), `changed at ${i}`).toBeNull(); }
  expect(fontOf(code + 'A')).toBeNull(); expect(fontOf(code.toLowerCase())).toBeNull(); expect(fontOf('')).toBeNull(); expect(fontOf('%F0%9F%98%80')).toBeNull();
});

test('each number that a slider can have goes into a link, and one that no page made opens nothing: the letters cannot be drawn from it', () => {
  expect(SLIDER.map(x => x[0]).sort()).toEqual(ALL.map(x => x[0]).sort());
  for (const [k, least, most] of SLIDER) {
    const [a, b] = ends(k); expect(least, k).toBeLessThanOrEqual(a); expect(most, k).toBeGreaterThanOrEqual(b); // not equal: an end that moves in closes no old link
    for (const v of [least, most]) expect((fontOf(codeOf({ ...START, [k]: v })) as Setting)[k], k).toBe(v); for (const v of [least - 1, most + 1]) expect(fontOf(codeOf({ ...START, [k]: v })), `${k} ${v}`).toBeNull();
  }
});

test('the address holds the code behind the #, and in an app it is the public page', () => {
  const code = codeOf(MINE_1), link = linkOf(MINE_1, 'https://a.example/fnt/?x=1#y'); expect(link).toBe(`https://a.example/fnt/#font=${code}`); expect(code.length).toBeLessThan(60);
  expect(codeIn(new URL(link).hash)).toBe(code); expect(codeIn('#top')).toBeNull(); expect(linkOf(MINE_1, null)).toBe(`https://apcanario.github.io/fnt/#font=${code}`);
});
