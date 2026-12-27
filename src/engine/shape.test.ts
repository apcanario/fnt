import { expect, test } from 'vitest';
import CASSIOPEIA from '../../docs/shape/cassiopeia.json' with { type: 'json' };
import CREATRIO from '../../docs/shape/creatrio.json' with { type: 'json' };
import { build, place } from '../font/build.ts';
import { noKerning } from '../font/near.ts';
import { places, written } from './shape.all.ts';
import { MINE_1 } from './mine.ts';
import { choose, faded, intensityOf, load, rounded, styled } from './shape.ts';
import { SHAPES, STYLES, type DrawnName } from './styles.ts';
import { plan } from './letters.ts';
import { START, values } from './sliders.ts';
import { TESTS } from './tests.ts';
import type { Setting } from './types.ts';

const NAMES = ['creatrio', 'cassiopeia'] as const, LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'], has = (style: DrawnName) => style === 'cassiopeia' ? [...LETTERS, ...'0123456789'] : LETTERS;
await Promise.all(NAMES.map(load));
const hash = async (b: Uint8Array<ArrayBuffer>) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join('');

// The fonts of letters 10f: the start, Test 1 to 6, Mine 1. Test 3, 5 and 6 are not as in 10e: they have the g with two storeys, and its points moved by 5 units at most. No other letter changed. A change of the base letters makes this test red, and that is right. Then look at the letters, and put the list that the red test calls Received here, in the same pull request; the version of the letters in the name of this comment goes up too.
// The list is of the font without its kerning: since FN-3 the kerning goes in the file in groups. The numbers were taken from the code before FN-3 and after it, and they are equal: no letter and no width changed.
const BEFORE = ['de118d43c5297f4c', 'fa813c235294bc80', 'a05d6106026d1ebc', '72a87ca473b230bb', '2b147fb9640d9e44', 'd7c98f2279e996c0', 'db2bfd74e2c321dc', '1b9154510fefa472'];
// The kerning by the rule, of the start and of Test 1, 2 and 4: the ones without serifs. It is as before FN-3 too. With serifs a u beside a stem stands as an n now.
const PAIRS = ['01ba52472d19e5e2', '98237d3dd5518749', 'eedb23f650b09ec6', '88e9eac3084b7d66'];
// The kerning of Test 6 (slab serifs) and of Creatrio, as FN-3 made them; in Test 6 the pairs with g are of letters 10f, and only they changed. After a change that is meant: look at a text, then put the new numbers here.
const NEW = ['581d39507cb838b7', '708ab48958acad45'];
test('with Shape at None each font is the same as before, byte for byte but for the table of the kerning, and so is a style at Intensity 0', async () => {
  const all = [START, ...TESTS, MINE_1]; expect(await Promise.all(all.map(s => hash(noKerning(build(s)))))).toEqual(BEFORE); expect(await Promise.all([0, 1, 2, 4].map(i => hash(new TextEncoder().encode(place(all[i]).pairs.join()))))).toEqual(PAIRS); expect(await Promise.all([TESTS[5], { ...START, style: 'creatrio' as const, much: 100 }].map(s => hash(new TextEncoder().encode(place(s).pairs.join()))))).toEqual(NEW);
  const [start, mine] = await Promise.all([START, MINE_1].map(s => hash(build(s)))); expect(await hash(build({ ...START, much: 60 })), 'an Intensity that waits').toBe(start); for (const style of NAMES) expect(await hash(build({ ...MINE_1, style, much: 0 })), style).toBe(mine);
}, 60_000);

const SECOND = 'abegimorstu'; // the forms of Cassiopeia with dots and rings are its small letters
test('at Intensity 100 and the normal weight each letter is the approved drawing, with its advance', () => {
  for (const style of NAMES) {
    const { M, g } = place({ ...START, style, much: 100 }), approved: Record<string, { d: string; adv: number }> = style === 'creatrio' ? CREATRIO.glyphs.Regular : CASSIOPEIA.glyphs.Black;
    for (const c of has(style)) { const { d, adv } = approved[style === 'cassiopeia' && SECOND.includes(c) ? c + '2' : c], bridge = style === 'creatrio' && c === 'o' ? ['121.7,176.0', '43.9,176.0'] : []; /* its two outlines were one, over a bridge with no width */ expect(places(M[c].contours, g.em), `${style} ${c}`).toEqual(written(d).filter(p => !bridge.includes(p))); expect(M[c].adv / g.em, `${style} ${c}, advance`).toBeCloseTo(adv, 6); expect(M[c].lsb).toBeCloseTo(0, 6); }
  }
  const thin = STYLES.cassiopeia.strokes[1]; for (const c of has('cassiopeia')) expect(places(styled('cassiopeia', c, thin)!.contours), `Hairline ${c}`).toEqual(written((CASSIOPEIA.glyphs.Hairline as Record<string, { d: string }>)[SECOND.includes(c) ? c + '2' : c].d));
});

test('a character with no drawing is the base letter, a decorative form stays, and mixed letters take the capitals of the style', () => {
  const s: Setting = { ...START, style: 'cassiopeia', much: 100 }, { M, pairs } = place(s); for (const c of 'é&?.€') expect(M[c].contours.length, c).toBeGreaterThan(0); expect(pairs.filter(([a, b]) => has('cassiopeia').includes(a) !== has('cassiopeia').includes(b)).length, 'they have kerning with the drawn ones').toBeGreaterThan(500);
  const deco = place({ ...s, deco: { forms: { O: 'slash' }, two: true } }, { chars: 'OoHh' }).M; expect(deco.o.contours).toEqual(M.O.contours); expect(deco.h.contours).toEqual(M.H.contours); expect(deco.O.contours).not.toEqual(M.O.contours);
});

test('who chooses a style at Intensity 0 gets an Intensity that shows it; a chosen one stays', () => {
  const s: Setting = { ...START }; choose(s, 'creatrio'); expect([s.style, s.much, intensityOf(s)]).toEqual(['creatrio', 60, 60]); s.much = 30; choose(s, 'cassiopeia'); expect(s.much).toBe(30); choose(s, undefined); expect([s.style, intensityOf(s), s.much]).toEqual([undefined, 0, 30]); s.much = 0; choose(s, 'cassiopeia'); expect(s.much).toBe(60); s.much = 19; choose(s, 'creatrio'); expect(s.much, 'too low to see a style').toBe(60); s.much = 30; choose(s, 'maze'); expect(s.much, 'no letter of Maze can grow').toBe(100); s.much = 60; choose(s, 'slit'); expect(s.much).toBe(60); choose(s, 'round'); expect([s.style, s.much, s.shape]).toEqual(['round', 60, 50]);
  expect(SHAPES.slice(0, 2)).toEqual([undefined, 'round']); expect(SHAPES.length).toBe(Object.keys(STYLES).length + 2);
});

test('Round is the old slider Shape: a kept setting from circles (0) to 50 draws the same font', async () => {
  for (let shape = 0; shape < 50; shape++) for (const s of [START, MINE_1]) { const old: Setting = { ...s, shape }, now = rounded(old); expect([now.style, now.shape, now.much]).toEqual(['round', 50, 100 - 2 * shape]); expect(plan(values(faded(now))), `shape ${shape}`).toEqual(plan(values(old))); }
  for (const s of [MINE_1, { ...START, shape: 0 }, { ...START, shape: 49, serifs: 40, g: 100 }]) expect(await hash(build(rounded(s))), `shape ${s.shape}`).toBe(await hash(build(s)));
  const even: Setting = { ...START, shape: 80 }; expect(rounded(even), 'over 50 the number stays').toBe(even); const drawn: Setting = { ...START, shape: 24, style: 'creatrio', much: 60 }; expect(rounded(drawn)).toBe(drawn);
}, 60_000);
