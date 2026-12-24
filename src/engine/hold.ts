// For the tests: does each letter hold together at random settings inside the limits, and does `union` keep the ink?
// The ink is counted here on a grid of its own, with the winding number. So the check does not use the code that it checks.
import { rng } from '../../engines/random.js';
import { finish } from './finish.ts';
import { GLYPHS } from './glyphs.ts';
import { draw, plan } from './letters.ts';
import { ALL, broken, range, START, values } from './sliders.ts';
import type { Contour, Point, Setting } from './types.ts';
import { union, type Info } from './union.ts';

const PARTS: Record<string, number> = { i: 2, j: 2, ':': 2, ';': 2, '!': 2, '?': 2, '"': 2, '\u201C': 2, '\u201D': 2 };
const HOLES: Record<string, number> = { a: 1, b: 1, d: 1, e: 1, g: 1, o: 1, p: 1, q: 1, A: 1, B: 2, D: 1, O: 1, P: 1, Q: 1, R: 1, 4: 1, 6: 1, 8: 2, 9: 1, 0: 1 };

function polygon(c: Contour) {
  const P: Point[] = [[c.x, c.y]]; let [x, y] = P[0];
  for (const s of c.segs) {
    if (s[0] === 'L') { [, x, y] = s; P.push([x, y]); continue; }
    for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; P.push([a * x + b * s[1] + d * s[3] + e * s[5], a * y + b * s[2] + d * s[4] + e * s[6]]); }
    x = s[5]; y = s[6];
  }
  return P;
}
// where a level line crosses the outlines, from left to right: [x, up or down]
function crossings(F: Point[][], y: number) {
  const X: Point[] = [];
  for (const P of F) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] > y !== b[1] > y) X.push([a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), b[1] > a[1] ? 1 : -1]); }
  return X.sort((a, b) => a[0] - b[0]);
}
/** The area of the ink, from level lines that are `gap` apart. */
function area(cs: Contour[], gap: number) {
  const F = cs.map(polygon), Y = F.flat().map(q => q[1]), top = Math.max(...Y); let sum = 0;
  for (let y = Math.min(...Y) + gap * 0.342; y < top; y += gap) { let w = 0, from = 0; for (const [x, d] of crossings(F, y)) { if (!w) from = x; w += d; if (!w) sum += (x - from) * gap; } }
  return sum;
}
const offBy = (a: Contour[], b: Contour[], gap: number) => { const A = area(a, gap); return Math.abs(A - area(b, gap)) / A; };
/** On a grid of `step` units: the parts that hang together, and the holes. */
function count(cs: Contour[], step: number) {
  const F = cs.map(polygon); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const P of F) for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const W = Math.ceil((x1 - x0) / step) + 3, H = Math.ceil((y1 - y0) / step) + 3, grid = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) { const X = crossings(F, y0 + (j - 0.5) * step + 0.013); let w = 0, k = 0; for (let i = 0; i < W; i++) { const x = x0 + (i - 0.5) * step; while (k < X.length && X[k][0] <= x) w += X[k++][1]; if (w) grid[j * W + i] = 1; } }
  const seen = new Uint8Array(W * H); let parts = 0, holes = -1; // the white around the letter is not a hole
  for (let i = 0; i < W * H; i++) {
    if (seen[i]) continue; const v = grid[i], Q = [i]; seen[i] = 1; let n = 0;
    while (Q.length) { const c = Q.pop()!, x = c % W; n++; for (const d of v ? [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1] : [1, -1, W, -W]) { const e = c + d; if (e < 0 || e >= W * H || Math.abs(e % W - x) > 1 || seen[e] || grid[e] !== v) continue; seen[e] = 1; Q.push(e); } }
    if (v) { if (n > 1) parts++; } else if (n > 2 && n * step * step > 20) holes++; // the tip of an ink trap is narrower than the grid: a few cells of white are no hole
  }
  return { parts, holes };
}

/** What is wrong with the letters at these settings, one line for each. sharp: the part of the letters where `union` gave up. */
export function look(settings: Iterable<Setting>) {
  const bad: string[] = []; let letters = 0, gaveUp = 0;
  for (const s of settings) { const f = faults(s); bad.push(...f.bad); gaveUp += f.gaveUp; letters += GLYPHS.length; }
  return { bad, sharp: gaveUp / letters };
}
function faults(s: Setting) {
  const v = values(s), g = plan(v), step = Math.max(2.5, Math.min(7, Math.min(v.U, v.V) * 0.3)), bad: string[] = []; let gaveUp = 0;
  if (broken(s).length) throw Error(`outside the limits: ${JSON.stringify(s)}`);
  for (const c of GLYPHS) {
    const d = draw(c, g), A = count(d.contours, step), info: Info = {}, u = union(d.contours, info), why: string[] = [];
    if (!d.contours.every(c => [c.x, c.y, ...c.segs.flatMap(([, ...n]) => n)].every(Number.isFinite))) why.push('a place that is no number');
    if (A.parts !== (PARTS[c] ?? 1)) why.push(`${A.parts} parts`);
    if (A.holes !== (c === 'g' && g.gForm ? 2 : HOLES[c] ?? 0)) why.push(`${A.holes} holes`);
    if (!u) gaveUp++; // the page then shows the letter with its overlaps: the ink is right, only its corners stay sharp
    else {
      let off = offBy(d.contours, u, 1.5); if (off > 0.01) off = offBy(d.contours, u, 0.1); // level strokes need finer lines
      if (off > 0.01) why.push(`union: ${(100 * off).toFixed(1)} % of the ink`);
      if (g.round > 0.3 || g.wear > 0.01 || g.trapT > 0.01) { const cs = finish(d.contours, g, c.charCodeAt(0)), wrong = (f: typeof A) => f.parts !== A.parts || f.holes !== A.holes; let f = count(cs, g.trapT > 0.01 ? 2 : step); if (wrong(f)) f = count(cs, 0.5); // the tip of a trap is thinner than a coarse grid
      if (wrong(f)) why.push(`corners, wear and traps: ${f.parts} parts, ${f.holes} holes`); }
    }
    if (why.length) bad.push(`${c}: ${why.join(', ')} at ${JSON.stringify(s)}`);
  }
  return { bad, gaveUp };
}

/** The nightly run on GitHub sets GATE_TIER to "full". It takes many more settings than a pull request. */
export const FULL = import.meta.env?.GATE_TIER === 'full';

/** Settings that a person can reach: each slider goes two times to a random place in its free part. */
export function* anywhere(seed: number, runs: number): Generator<Setting> {
  const random = rng(seed).next;
  for (let i = 0; i < runs; i++) {
    const s = { ...START, a: random() < 0.5 ? 0 : 100, g: random() < 0.5 ? 0 : 100 }, keys = ALL.map(([k]) => ({ k, at: random() })).sort((a, b) => a.at - b.at);
    for (const { k } of [...keys, ...keys]) { const { lo, hi } = range(s, k); s[k] = Math.round(lo + random() * (hi - lo)); }
    yield s;
  }
}

/** The darkest letters, with the ends as near as they go: an opening that closes counts as a hole. */
export function* darkest(): Generator<Setting> {
  for (const contrast of [40, 65, 95]) for (const [serifs, thick, curve] of [[0, START.thick, START.curve], [40, 8, 95], [40, 55, 0]]) for (const shape of [0, 100]) {
    const s = { ...START, contrast, shape, ap: 0 }; s.weight = range(s, 'weight').hi; s.serifs = Math.min(serifs, range(s, 'serifs').hi); s.curve = curve; s.thick = Math.min(thick, range(s, 'thick').hi); yield s;
  }
  for (const shape of [0, 100]) for (const ap of [0, 15]) { const s = { ...START, weight: 100, contrast: 95, shape, thick: 52, curve: 0, ap }; s.serifs = range(s, 'serifs').hi; yield s; } // the post at the end of s may not touch the spine
}
