import { expect, test } from 'vitest';
import { place } from '../font/build.ts';
import { letter } from './bends.ts';
import { anywhere, FULL } from './hold.ts';
import { plan } from './letters.ts';
import { MINE_1 } from './mine.ts';
import { ends, inside, START, values } from './sliders.ts';
import type { Contour, Point, Setting } from './types.ts';

// A dot stands for a stem: a square one is as wide as the stem of i, a round one a little wider. In the lightest letters, with a stem under 60 units, it is larger, or a full stop nearly disappears. Measured on the outlines, not read from the rule.
const line = (c: Contour) => { const P: Point[] = []; let { x, y } = c; for (const s of c.segs) { if (s[0] === 'L') { [, x, y] = s; P.push([x, y]); continue; } for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t, at = (a: number, b: number, d: number, e: number) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * e; P.push([at(x, s[1], s[3], s[5]), at(y, s[2], s[4], s[6])]); } x = s[5]; y = s[6]; } return P; };
const box = (...cs: Contour[]) => { const P = cs.flatMap(line), X = P.map(p => p[0]), Y = P.map(p => p[1]); return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) }; };
type Box = ReturnType<typeof box>;
const wide = (b: Box) => b.x1 - b.x0, high = (b: Box) => b.y1 - b.y0;

/** The dots of a sign, and the rest of it. The dot of i and the two of a mark are the parts on top; of ! and ? the lowest one; a full stop is all dot. */
function dotsOf(c: string, s: Setting) {
  const cs = letter(c, plan(values(s))).contours, by = cs.map(k => ({ k, b: box(k) })).sort((a, b) => b.b.y1 - a.b.y1), n = c.normalize('NFD').length === 2 ? 2 : c === ':' ? 2 : 1;
  if ('!?'.includes(c)) { const d = by.reduce((a, q) => q.b.y1 < a.b.y1 ? q : a); return { dots: [d.b], rest: box(...by.filter(q => q !== d).map(q => q.k)) }; }
  return { dots: by.slice(0, n).map(q => q.b), rest: by.length > n ? box(...by.slice(n).map(q => q.k)) : null };
}
const SIGNS = 'ij.:;!?üïÖ', stem = (s: Setting) => wide(box(...letter('l', plan(values({ ...s, serifs: 0, bends: 0 }))).contours));

/** What is wrong with the dots of a setting, one line for each. */
function look(s: Setting) {
  const V = stem(s), g = plan(values(s)), bad: string[] = [], say = (c: string, why: string) => bad.push(`${c}: ${why} at ${JSON.stringify(s)}`);
  const point = dotsOf('.', s).dots[0];
  for (const c of SIGNS) {
    const { dots, rest } = dotsOf(c, s);
    for (const d of dots) {
      const k = wide(d) / V, h = high(d) / wide(d), square = dots.length && letter('.', g).contours[0].segs.every(q => q[0] === 'L') && letter('.', g).contours[0].segs.length <= 5;
      if (V < 60) { if (wide(d) < Math.max(V, 33) || wide(d) > 1.13 * V + 24) say(c, `in light letters a dot is ${wide(d).toFixed(0)} wide, the stem ${V.toFixed(0)}`); }
      else if (square ? Math.abs(k - 1) > 0.005 : k < 0.995 || k > 1.345) say(c, `a ${square ? 'square' : 'round'} dot is ${k.toFixed(3)} stems wide`);
      if (h < 0.59 || h > 1.6) say(c, `a dot is ${h.toFixed(2)} times as high as it is wide`);
      if ('.:;üïÖ'.includes(c) && Math.abs(high(d) - high(point)) > 0.5) say(c, `a dot is ${high(d).toFixed(0)} high, the full stop ${high(point).toFixed(0)}`); // i, j and ? give way where they have no room
      if (c === '!' && rest && (rest.y0 - d.y1 > 0.8 * high(rest) || Math.abs(d.x0 + d.x1 - rest.x0 - rest.x1) > 1)) say(c, 'the dot does not belong to its bar');
      if (c === '?' && rest && (rest.y0 - d.y1 > 0.3 * g.cap || Math.abs((d.x0 + d.x1 - rest.x0 - rest.x1) / 2) > 0.12 * wide(rest))) say(c, 'the dot does not stand under its hook');
      if (c.normalize('NFD')[0] >= 'a' && d.y1 >= g.line[0]) say(c, `a dot leaves the height of the font`); // a mark on a tall capital may reach into the next line, see build.test.ts
      if (rest) { const gap = Math.max(d.y0 - rest.y1, rest.y0 - d.y1); if (gap < ('!?'.includes(c) ? Math.min(0.2 * high(d), 24) : c === ';' ? 40 : 30)) say(c, `a dot is ${gap.toFixed(0)} from its letter`); }
    }
    if (dots.length === 2) { const [a, b] = dots, gap = Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1); if (gap < Math.min(0.2 * V, 40)) say(c, `the two dots are ${gap.toFixed(0)} from each other`); }
  }
  for (const c of '“”') { const [a, b] = letter(c, plan(values({ ...s, bends: 0 }))).contours.map(k => box(k)).sort((p, q) => p.x0 - q.x0).filter((_, i, L) => i === 0 || i === L.length - 1); if (b.x0 - a.x1 < 4) say(c, 'its two halves touch'); }
  return bad;
}
const way = (n: number) => [...Array(n + 1)].map((_, i) => 100 * i / n);

test('from end to end of Weight and Width a square dot is as wide as the stem, and a round one a little wider', () => {
  const n = FULL ? 10 : 5, bad: string[] = [], round: number[] = [];
  for (const w of way(n)) for (const d of way(n)) for (const shape of [58, 0]) for (const contrast of [18, 107]) {
    const s = { ...START, weight: inside('weight', w), width: inside('width', d), shape, contrast }; bad.push(...look(s)); const k = wide(dotsOf('i', s).dots[0]) / stem(s); if (stem(s) < 60) continue; // look() asks the light ones
    if (shape) { if (Math.abs(k - 1) > 0.005) bad.push(`not as wide as the stem: ${k}`); } else { round.push(k); if (k < 1.1) bad.push(`a round dot does not look as wide as the stem: ${k.toFixed(3)} at ${w}, ${d}`); }
  }
  expect(bad).toEqual([]); expect(Math.min(...round)).toBeCloseTo(1.11, 2); expect(Math.max(...round)).toBeCloseTo(1.34, 2);
});

test('the setting of the first report: the dot of i is as wide as its stem', () => {
  const s = { ...START, weight: 137, width: 160, contrast: 18, shape: 58 }, { dots, rest } = dotsOf('i', s); expect(wide(dots[0])).toBeCloseTo(wide(rest!), 3); expect(dots[0].x0).toBeCloseTo(rest!.x0, 3);
  expect(wide(dotsOf('i', { ...s, serifs: 60 }).dots[0]) / wide(dots[0]), 'with serifs it follows the stem, not the serifs').toBeCloseTo(1.11, 2);
  expect(wide(dotsOf('i', { ...s, shape: 0, bends: 100 }).dots[0]), 'a round dot at Square').toBeCloseTo(wide(rest!), 3);
});

test('the setting of Pedro: each dot keeps its width, its height and its distance', () => { expect(look(MINE_1)).toEqual([]); });

test('random settings over the whole way, and inside the old limits: each dot keeps its width, its height and its distance', () => {
  const bad: string[] = []; let i = 0; for (const old of [false, true]) for (const s of anywhere(41, FULL ? 300 : 40, old)) bad.push(...look({ ...s, bends: i++ % 5 * 25 }));
  expect(bad).toEqual([]);
}, 60_000);

test('no dot comes too near to a neighbour, and the line has room for it', () => {
  const near: string[] = [], chars = 'ijïüÖ.:;,!?¡¿lnofrTV‘’“”ÄÜ', cuts = (cs: Contour[]) => { const L = new Map<number, Point>(); for (const P of cs.map(line)) P.forEach((p, i) => { const q = P[(i + 1) % P.length]; for (let y = Math.ceil(Math.min(p[1], q[1]) / 5); y * 5 < Math.max(p[1], q[1]); y++) { const x = p[0] + (y * 5 - p[1]) * (q[0] - p[0]) / (q[1] - p[1]), o = L.get(y); L.set(y, o ? [Math.min(o[0], x), Math.max(o[1], x)] : [x, x]); } }); return L; };
  const some = [...anywhere(43, FULL ? 120 : 14)].map((s, i) => ({ ...s, spacing: Math.max(0, s.spacing), corners: 0, print: 0, trap: 0, bends: i % 5 * 25 })); // under 0 letters may touch: the low end of Spacing
  for (const weight of ends('weight')) for (const width of ends('width')) for (const shape of [58, 0]) some.push({ ...START, weight, width, shape });
  for (const s of some) {
    const { M, pairs, high: top, low } = place(s, { chars }), kern = new Map(pairs.map(([a, b, k]) => [a + b, k])), E = Object.fromEntries([...chars].map(c => [c, cuts(M[c].contours)]));
    for (const a of chars) { const b = box(...M[a].contours); if (b.y1 > top || b.y0 < low) near.push(`${a} leaves the line at ${JSON.stringify(s)}`);
      for (const b of chars) { let gap = 1e9; if (!/[ijïüÖ.:;,!?¡¿‘’“”]/.test(a + b)) continue; for (const [y, p] of E[a]) { const q = E[b].get(y); if (q) gap = Math.min(gap, q[0] - p[1]); } gap += M[a].adv - M[a].lsb + M[b].lsb + (kern.get(a + b) ?? 0); if (gap < 8) near.push(`${a}${b} ${gap.toFixed(0)} at ${JSON.stringify(s)}`); } }
  }
  expect(near).toEqual([]);
}, 120_000);
