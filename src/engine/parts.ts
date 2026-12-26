// For the tests: how large the parts are that stand for a stem, measured on the outlines and not read from the rule: the ball at the end of a c f r y j, the ball at the ear of g, the rings of % and @. The measure is good for smooth letters with a drop or a ball, Contrast from about 50 on: with even strokes the end is a cut, and with straight sides it has corners.
import { letter } from './bends.ts';
import { plan } from './letters.ts';
import { START, values } from './sliders.ts';
import type { Contour, Point, Setting } from './types.ts';

type Run = [number, number];
const polygon = (c: Contour) => { const P: Point[] = [[c.x, c.y]]; let [x, y] = P[0]; for (const s of c.segs) { if (s[0] === 'L') P.push([s[1], s[2]]); else for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t; P.push([u ** 3 * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5], u ** 3 * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t ** 3 * s[6]]); } [x, y] = s.slice(-2) as Point; } return P; };
/** The pieces of ink on a level line, from left to right. */
function runs(F: Point[][], y: number): Run[] {
  const X: Point[] = []; for (const P of F) P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a[1] > y !== b[1] > y) X.push([a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), b[1] > a[1] ? 1 : -1]); });
  const R: Run[] = []; let w = 0, from = 0; for (const [x, d] of X.sort((a, b) => a[0] - b[0])) { if (!w) from = x; w += d; if (!w && x > from) R.push([from, x]); } return R;
}
const setting = (s: Partial<Setting>): Setting => ({ ...START, serifs: 50, g: 100, ...s });
export const stemOf = (s: Partial<Setting>) => plan(values(setting(s))).V;

/** The ball at the free end of a letter: from its tip, which hangs down (in y and j it stands up), to the level where it is farthest out. wide, high: its size. */
export function ball(c: string, more: Partial<Setting> = {}) {
  const g = plan(values(setting(more))), up = 'yj'.includes(c), left = 'ayj'.includes(c), s: Point = [left ? -1 : 1, up ? -1 : 1];
  const F = letter(c, g).contours.map(k => polygon(k).map(([x, y]): Point => [x * s[0], y * s[1]])), Y = F.flat().map(p => p[1]), top = Math.max(...Y), from = up ? -0.2 * g.xh : c === 'f' ? g.xh : g.xh * (c === 'a' ? 0.45 : c === 'r' ? 0.36 : 0.5), step = 0.5; // turned so that the ball hangs at the right
  // each tip on the way down is a piece of ink with none below it; the ball has the one farthest to the right
  let tip: { y: number; run: Run } | null = null, below: Run[] = runs(F, from + 0.01);
  for (let y = from + step; y < top; y += step) { const now = runs(F, y + 0.01); for (const r of now) if (!below.some(b => b[0] < r[1] && r[0] < b[1]) && (!tip || r[1] > tip.run[1])) tip = { y, run: r }; below = now; }
  if (!tip) return null;
  let run = tip.run, y = tip.y; const mid = (run[0] + run[1]) / 2; for (; y < top; y += step) { const next = runs(F, y + 0.01).filter(r => r[0] < run[1] && run[0] < r[1]).at(-1); if (!next || next[1] < run[1] - 0.001) break; run = next; }
  return { wide: 2 * (run[1] - mid), high: 2 * (y - tip.y) }; // from the middle of its tip to its outer side, two times: the other side can run into the arch
}
/** The ball at the ear of the g with two storeys: how high it is below its highest place, and two times the way from there to its right end. */
export function ear(more: Partial<Setting> = {}) {
  const g = plan(values(setting(more))), F = letter('g', g).contours.map(k => polygon(k).map(([x, y]): Point => [y, x])), P = F.flat(), right = Math.max(...P.map(p => p[1])); // turned: x is the height
  let best = { x: 0, top: -1e9 }; for (let x = right - 0.5; x > right - 0.95 * g.V - 25; x -= 0.5) { const top = Math.max(...runs(F, x).map(r => r[1])); if (top <= best.top) break; best = { x, top }; }
  const r = runs(F, best.x).at(-1)!; return { wide: 2 * (right - best.x), high: r[1] - r[0] };
}
/** The thickness of the sides of the rings of % (the first one) and of @ (the large one), and the white inside of %. */
export function rings(more: Partial<Setting> = {}) {
  const g = plan(values(setting(more))), of = (c: string, y: (a: number, b: number) => number) => { const F = letter(c, g).contours.map(polygon), Y = F.flat().map(p => p[1]); return runs(F, y(Math.min(...Y), Math.max(...Y))); };
  const F = letter('%', g).contours.map(polygon), ring = F.slice(0, 2), Y = ring.flat().map(p => p[1]), [a, b] = runs(ring, (Math.min(...Y) + Math.max(...Y)) / 2), at = of('@', (lo, hi) => (lo + hi) / 2);
  return { percent: a[1] - a[0], white: b ? b[0] - a[1] : 0, at: at[0][1] - at[0][0] };
}
