// The weight of g and a in the word, for both forms of each: the ink and the strokes against o, p and n. FN-29: the g with two storeys was a light letter in a black word.
import { beforeAll, expect, test } from 'vitest';
import { letter } from './bends.ts';
import { plan } from './letters.ts';
import { faded, JUMP } from './shape.ts';
import { START, values } from './sliders.ts';
import { STYLES, type DrawnName } from './styles.ts';
import type { Contour, Point, Setting } from './types.ts';
import { area, union } from './union.ts';

type S = Partial<Setting>; type Run = [number, number];
const HIS: S = { weight: 136, width: 51, contrast: 19, shape: 72, xh: 39, desc: 42, cap: 26, asc: 29, curve: 100 }; // the setting of the picture that Pedro sent
const FORMS = { 'g with one storey': ['g', { g: 0 }], 'g with two storeys': ['g', { g: 100 }], 'a with one storey': ['a', { a: 100 }], 'a with two storeys': ['a', { a: 0 }] } as const, say = (s: S) => JSON.stringify(s).replace(/["{}]/g, '');
const whole = (cs: Contour[]) => union(cs) ?? cs, base = (c: string, s: S) => whole(letter(c, plan(values({ ...START, ...s }))).contours), ink = (cs: Contour[]) => Math.abs(cs.reduce((n, c) => n + area(c), 0));
const ALL: S[] = [0, 50].flatMap(serifs => [0, 20, 107].flatMap(contrast => [0, 35, 60, 90, 137].flatMap(weight => [-40, 50, 160].map(width => ({ serifs, contrast, weight, width })))));

// ---- the strokes: where a straight line goes in and out of the ink ----
const lines = (cs: Contour[]) => cs.map(c => { const P: Point[] = [[c.x, c.y]]; let [x, y] = P[0]; for (const s of c.segs) { if (s[0] === 'L') P.push([s[1], s[2]]); else for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; P.push([u ** 3 * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5], u ** 3 * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t ** 3 * s[6]]); } [x, y] = s.slice(-2) as Point; } return P; });
const runs = (F: Point[][], k: 0 | 1, at: number): Run[] => { const X = F.flatMap(P => P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return a[k] > at !== b[k] > at ? [[a[1 - k] + (at - a[k]) * (b[1 - k] - a[1 - k]) / (b[k] - a[k]), b[k] > a[k] ? 1 : -1]] : []; })).sort((p, q) => p[0] - q[0]), out: Run[] = []; let w = 0, from = 0; for (const [v, d] of X) { const was = w; w += d; if (!was) from = v; else if (!w) out.push([from, v]); } return out; };
const long = (r: Run) => r[1] - r[0], box = (P: Point[]) => [0, 1].map(k => P.map(p => p[k])).flatMap(v => [Math.min(...v), Math.max(...v)]);
/** The strokes and the whites of a g with two storeys. The lines go through the middle of its two whites and of the gap between them. */
function strokes(s: S) {
  const cs = base('g', { ...s, g: 100 }), F = lines(cs), big = cs.map(area).reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0), holes = F.filter((_, i) => area(cs[i]) * big < 0).map(box).sort((a, b) => b[3] - a[3]), [up, low] = holes.map(([a, b, c, d]) => [(a + b) / 2, (c + d) / 2]);
  const V = runs(F, 0, up[0]).reverse(), bowl = runs(F, 1, up[1]), loop = runs(F, 1, low[1]), gap = (V[1][0] + V[2][1]) / 2, o = lines(base('o', s)), [x0, x1, y0, y1] = box(o.flat()), side = long(runs(o, 1, (y0 + y1) / 2)[0]), level = long(runs(o, 0, (x0 + x1) / 2)[0]), right = holes[0][1] + long(bowl[1]), end = box(F.flat())[1], ear = runs(F, 0, right + (end - right) * 0.5).at(-1)!;
  return { sides: [long(bowl[0]) / side, long(bowl[1]) / side], loop: [long(loop[0]) / side, long(loop[1]) / side], levels: [V[0], V[1], V[3]].map(r => long(r) / level), link: long(runs(F, 1, gap)[0]) / side, ear: long(ear) / level, whites: [V[0][0] - V[1][1], bowl[1][0] - bowl[0][1], V[1][0] - V[2][1], V[2][0] - V[3][1]] };
}

test('with short descenders the loop is low: its white stays whole and open, and no step of Weight tears it', () => {
  const bad: string[] = []; for (const more of [{ xh: 100, desc: 0 }, { xh: 150, desc: -35 }, { xh: 50, desc: -35 }, { xh: 91, desc: -4, contrast: 5, width: 141 }] as S[]) for (const serifs of [0, 50]) { let was: Contour | null = null; for (let weight = 0; weight <= 137; weight++) {
    const s = { serifs, weight, ...more, g: 100 }, c = letter('g', plan(values({ ...START, ...s }))).contours[3], P = [[c.x, c.y], ...c.segs.map(q => q.slice(-2))] as Point[], [x0, x1, y0, y1] = box(P), H = c.segs.flatMap(q => q[0] === 'C' ? [[q[1], q[2]], [q[3], q[4]]] : []) as Point[];
    if (y1 - y0 < 34 || H.some(([x, y]) => x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1)) bad.push(`the white of the loop, ${(y1 - y0).toFixed(0)} high, at ${say(s)}`);
    if (was) { const step = Math.max(...c.segs.map((q, i) => Math.max(...q.slice(1).map((v, k) => Math.abs((v as number) - (was!.segs[i][k + 1] as number)))))); if (step > 16) bad.push(`a jump of ${step.toFixed(0)} at ${say(s)}`); } was = c; } }
  expect(bad).toEqual([]);
}, 60_000);

test('with long descenders the narrow loop keeps its white and no other one, at Eight and at Six sides', () => {
  const bad: string[] = []; for (const bends of [25, 50]) for (const desc of [124, 147]) for (const contrast of [0, 50, 101]) for (const width of [-40, -6]) for (const [weight, serifs, shape] of [[20, 0, 50], [35, 100, 0], [45, 50, 50], [76, 100, 100]]) { const s = { bends, desc, contrast, width, weight, serifs, shape, xh: 46 }, A = base('g', { ...s, g: 100 }).map(area), big = A.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0), whites = A.filter(v => v * big < 0 && Math.abs(v) > 60).length; if (whites !== 2) bad.push(`${whites} whites at ${say(s)}`); }
  expect(bad).toEqual([]);
}, 60_000);

// ---- the ink ----
// Each letter has its own amount of ink at the start setting, and that is its measure: 1 is the same part of the o as there.
// The limits come from the letters beside it. Letters with three level strokes, e and s, cannot keep all their ink in a black or a narrow letter, and nobody calls them light.
// So a form may be as light as the lighter one of them, and as dark as the darkest of e, s, p and the same letter with one storey, or 1, and past that by 0.06 and 0.1, the step from one of these letters to the next.
const start: Record<string, number> = {}, part = (c: string, s: S, o: number) => ink(base(c, s)) / o / start[c + (c === 'g' ? s.g : c === 'a' ? s.a : '')];
beforeAll(() => { const o = ink(base('o', {})); for (const c of 'esnp') start[c] = ink(base(c, {})) / o; for (const v of [0, 100]) { start[`g${v}`] = ink(base('g', { g: v })) / o; start[`a${v}`] = ink(base('a', { a: v })) / o; } });

test('g and a have the ink of the word in both forms, at each Weight, Width and Contrast, with and without serifs', () => {
  const bad: string[] = []; for (const s of [...ALL, ...[0, 33, 35, 100].map(serifs => ({ ...HIS, serifs }))]) {
    const o = ink(base('o', s)), [e, z, p, one] = [part('e', s, o), part('s', s, o), part('p', s, o), part('g', { ...s, g: 0 }, o)], lo = Math.min(e, z, 1) - 0.06, hi = Math.max(e, z, p, one, 1) + 0.1;
    for (const [name, [c, m]] of Object.entries(FORMS)) { const v = part(c, { ...s, ...m }, o); if (v < lo || v > hi) bad.push(`${name}: ${v.toFixed(2)}, not ${lo.toFixed(2)} to ${hi.toFixed(2)}, at ${say(s)}`); }
  }
  expect(bad).toEqual([]);
}, 60_000);

// A person who changes the form changes the letter, not the weight. 1.25: in the widest hairlines the form with two storeys has a longer line, and a hairline cannot get thinner. With the most contrast a narrow letter has thin level strokes, and the one with four of them is lighter: there the test above holds it
test('the two forms of g are equally heavy, at each Weight and Width, and in the setting of Pedro', () => {
  const bad: string[] = []; for (const s of ALL.filter(s => s.contrast! < 100)) { const o = ink(base('o', s)), v = part('g', { ...s, g: 100 }, o) / part('g', { ...s, g: 0 }, o); if (v < 0.92 || v > 1.25) bad.push(`${v.toFixed(2)} at ${say(s)}`); } expect(bad).toEqual([]);
  for (const serifs of [0, 33, 35, 100]) { const [one, two] = [0, 100].map(g => ink(base('g', { ...HIS, serifs, g }))); expect(Math.abs(two / one - 1), `Serifs ${serifs}: ${(two / one).toFixed(2)}`).toBeLessThan(0.06); }
});

// At the start setting: bowl 0.92 of the side of o, loop 0.73 and 0.75, link 0.81; level strokes 0.95 of the one of o. Four level strokes and three whites stand over one another, so in black the level ones cannot follow all the way: 0.72 is what
// e has there too (its three are 0.83 of the stroke), less the fourth. A loop is lighter than a bowl in each published face; under 0.45 it is a hairline beside a stem. The whites: under 40 units they fill up in print.
test('the g with two storeys has the strokes of the word and open whites: bowl, link, loop and ear', () => {
  const bad: string[] = [], no = (what: string, v: number, lo: number, hi: number, s: S) => { if (!(v >= lo && v <= hi)) bad.push(`${what} ${v.toFixed(2)}, not ${lo} to ${hi}, at ${say(s)}`); };
  for (const s of [...ALL, ...[0, 35, 100].map(serifs => ({ ...HIS, serifs }))]) { const q = strokes(s), thin = s.contrast === 107;
    q.sides.forEach(v => no('bowl', v, 0.74, 1.15, s)); q.loop.forEach(v => no('loop', v, 0.45, 1.05, s)); q.levels.forEach(v => no('level', v, 0.72, 1.3, s)); no('link', q.link, thin ? 0.38 : 0.6, 1.15, s); if (!thin) no('ear', q.ear, 0.4, 1.3, s);
    q.whites.forEach((v, i) => no(['white of the bowl, high', 'white of the bowl, wide', 'gap', 'white of the loop'][i], v, [100, 40, 40, 75][i], 1e4, s)); }
  expect(bad).toEqual([]);
}, 60_000);

test('the other strokes: the sides of g and a with one storey, the stem of a with two, and the stem of p, against o and n', () => {
  const bad: string[] = [], no = (what: string, v: number, lo: number, hi: number, s: S) => { if (!(v >= lo && v <= hi)) bad.push(`${what} ${v.toFixed(2)}, not ${lo} to ${hi}, at ${say(s)}`); };
  for (const s of ALL) { const at = (c: string, m: S = {}) => runs(lines(base(c, { ...s, ...m })), 1, 250).map(long), side = at('o')[0], stem = at('n')[0], A = base('a', s), holes = A.filter(c => area(c) * A.map(area).reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0) < 0), [, , y0, y1] = box(lines(holes)[0]), two = long(runs(lines(A), 1, (y0 + y1) / 2).at(-1)!); /* a with two storeys: through the middle of its white */ for (const [n, m] of [['g', { g: 0 }], ['a', { a: 100 }]] as [string, S][]) { const r = at(n, m); no(`${n}, bowl over o`, r[0] / side, 0.85, 1.15, s); no(`${n}, stem over n`, r.at(-1)! / stem, 0.85, 1.15, s); } no('a with two storeys, stem over n', two / stem, 0.85, 1.5, s); /* in a wide a the bowl runs into the stem there */ no('p, stem over n', at('p')[0] / stem, 0.85, 1.15, s); }
  expect(bad).toEqual([]);
}, 60_000);

// A form that cannot grow to the style stays the base letter up to JUMP, in a setting that is on its way to the style (`faded`). So it is measured in that setting, against the base o
test('on the way to a style, where the base g or a is still there, it has the ink of the word', () => {
  const bad: string[] = []; for (const style of ['round', ...Object.keys(STYLES)] as ('round' | DrawnName)[]) for (const weight of [0, 35, 90, 137]) for (const serifs of [0, 60]) { const s = faded({ ...START, weight, serifs, style, much: style === 'round' ? 100 : JUMP - 1 }), o = ink(base('o', s)), [e, z, p, one] = [part('e', s, o), part('s', s, o), part('p', s, o), part('g', { ...s, g: 0 }, o)], lo = Math.min(e, z, 1) - 0.06, hi = Math.max(e, z, p, one, 1) + 0.1;
    for (const [name, [c, m]] of Object.entries(FORMS)) { const v = part(c, { ...s, ...m }, o); if (v < lo || v > hi) bad.push(`${name}: ${v.toFixed(2)}, not ${lo.toFixed(2)} to ${hi.toFixed(2)}, at ${style}, Weight ${weight}, Serifs ${serifs}`); } }
  expect(bad).toEqual([]);
}, 60_000);
