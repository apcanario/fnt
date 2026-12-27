import { expect, test } from 'vitest';
import { letter } from './bends.ts';
import { GLYPHS } from './glyphs.ts';
import { FULL } from './hold.ts';
import { plan } from './letters.ts';
import { MINE_1 } from './mine.ts';
import { ball, ear, rings, stemOf } from './parts.ts';
import { faded } from './shape.ts';
import { ends, inside, START, values } from './sliders.ts';
import { TESTS } from './tests.ts';
import type { Setting } from './types.ts';

// The balls and the rings stand for a stem, as the dots do (dots.test.ts). At text weight they have the size that was drawn; from there to both ends of Weight and Width they keep that proportion.
const way = (n: number) => [...Array(n + 1)].map((_, i) => 100 * i / n), TEXT = { weight: 35 }, HIGH = [58, 88]; // Contrast: a book face, with a drop, and a high one, with a round ball
function* places(n: number): Generator<Partial<Setting>> { for (const contrast of HIGH) for (const w of way(n)) for (const d of way(n)) yield { contrast, weight: inside('weight', w), width: inside('width', d) }; }
const N = FULL ? 10 : 5, told = (s: Partial<Setting>) => JSON.stringify(s);

test('from end to end of Weight and Width the ball of a c f r y j follows the stem', () => {
  const bad: string[] = [];
  for (const c of 'acfryj') for (const s of places(N)) {
    const V = stemOf(s), b = ball(c, s), text = ball(c, { ...TEXT, contrast: s.contrast })!.wide / stemOf(TEXT); if (V < 40) continue; // the lightest letters: the next test
    if (!b) bad.push(`${c}: no ball at ${told(s)}`); else { const k = b.wide / V, h = b.high / b.wide; if (k < 0.8 * text || b.wide > Math.max(1.5 * V, 1.13 * V + 24) /* the bound of the dots */) bad.push(`${c}: ${k.toFixed(2)} stems wide, at text weight ${text.toFixed(2)}, at ${told(s)}`); if (h < 0.42 || h > 1.65) /* flat: a with thick level strokes, where the bowl is near; high: c in narrow letters */ bad.push(`${c}: ${h.toFixed(2)} times as high as wide at ${told(s)}`); }
  }
  expect(bad).toEqual([]);
}, 60_000);

test('from end to end the ball at the ear of g follows the stem, and in the lightest letters it is no larger than the other balls', () => {
  const bad: string[] = []; for (const s of places(N)) {
    const V = stemOf(s), e = ear(s), text = ear({ ...TEXT, contrast: s.contrast }).high / stemOf(TEXT), k = Math.sqrt(e.high * e.wide) / V;
    if (V < 40 ? e.high > 1.13 * V + 14 : k < 0.8 * text || k > 1.25 * text) bad.push(`${k.toFixed(2)} stems, at text weight ${text.toFixed(2)}, V ${V.toFixed(0)}, ${e.wide.toFixed(0)} x ${e.high.toFixed(0)}, at ${told(s)}`);
  } expect(bad).toEqual([]);
}, 60_000);

test('the rings of % and @: never thicker than the stem, in the widest letters at least as near to it as in the bold ones of normal width, and the white stays open', () => {
  const bad: string[] = []; for (const s of places(N)) {
    const V = stemOf(s), r = rings(s); if (r.percent > V + 0.01 || r.at > V + 0.01) bad.push(`thicker than the stem: ${told(s)}`); if (r.percent < 0.45 * V || r.at < 0.45 * V) bad.push(`% ${(r.percent / V).toFixed(2)}, @ ${(r.at / V).toFixed(2)} at ${told(s)}`); if (r.white < Math.min(0.3 * V, 40)) bad.push(`the white of % is ${r.white.toFixed(0)} at ${told(s)}`);
  }
  for (const contrast of HIGH) { const V = 137, s = { weight: V, width: ends('width')[1], contrast }, r = rings(s), v = stemOf(s); expect(r.percent / v).toBeGreaterThan(0.6); expect(r.at / v).toBeGreaterThan(0.65); }
  expect(bad).toEqual([]);
}, 60_000);

test('with straight sides the upper arm of c keeps its end: it reaches as far to the right as the lower one, or nearly', () => {
  const bad: string[] = [], n = FULL ? 10 : 6; for (const bends of [25, 50, 75, 100]) for (const c of 'cç') for (const w of way(n)) for (const d of way(n)) for (const contrast of [2, 34, 47, 60, 88]) for (const shape of [10, 60]) {
    const s = { ...START, serifs: 52, bends, contrast, shape, weight: inside('weight', w), width: inside('width', d) }, P = letter(c, plan(values(s))).contours[0].segs.map(q => q.slice(-2) as number[]), right = (up: boolean) => Math.max(...P.filter(p => p[1] > 250 === up).map(p => p[0])), short = right(false) - right(true);
    if (short > 60) bad.push(`${c}: ${short.toFixed(0)} short at ${told(s)}`);
  } expect(bad).toEqual([]);
}, 60_000);

// The outlines of letters 10d, made on main before the balls and the rings changed. A later version of the letters makes new ones, on its main before the change.
const sum = async (sets: Partial<Setting>[], chars: string[]) => { const text = sets.flatMap(s => { const g = plan(values(faded({ ...START, ...s }))); return chars.map(c => { const { contours, width } = letter(c, g); return c + JSON.stringify([width, contours], (_, v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v); }); }).join(''); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join(''); };
const ALL = [...GLYPHS], ROUND = new Set([...'acfryjæ%@']), REST = ALL.filter(c => !ROUND.has(c.normalize('NFD')[0])), far = [0, 1].flatMap(w => [0, 1].flatMap(d => [40, 58, 88].map(contrast => ({ contrast, serifs: 50, weight: ends('weight')[w], width: ends('width')[d] }))));
test('no letter without such a part changed: the outlines are the ones of letters 10d, point for point', async () => {
  expect(REST.length).toBe(149); expect(await sum([...far, ...TESTS], REST.filter(c => c !== 'g')), 'at the ends of Weight and Width, and in the six tests').toBe('71e2d0e14f5da58a'); expect(await sum([...far, ...TESTS].map(s => ({ ...s, g: 0 })), ['g']), 'g with one storey').toBe('da5cf33878a3f4be');
  const near = [START, ...TESTS.filter((_, i) => i !== 4), MINE_1]; // the g with two storeys is another one since 10f (weight.test.ts); these two are of main before that
  expect(await sum(near, ALL.filter(c => c !== 'g')), 'the start, the setting of Pedro, and Test 1 to 4 and 6: each letter but g; in Test 5 the balls of r, f, j and y are larger').toBe('0e9d099348b7022d'); expect(await sum(near.map(s => ({ ...s, g: 0 })), ['g']), 'and g with one storey').toBe('8935cc6cb8196f44');
});
