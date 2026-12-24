// After the overlaps are gone: round corners, and the look of old print.
import type { Contour, Plan, Point } from './types.ts';
import { inkTraps } from './traps.ts';
import { soften } from './bends.ts';
import { area, hyp, union, type Info } from './union.ts';

type Bend = [Point, Point, Point, Point]; // start, two handles, end
type Edge = { p: Bend; line: boolean };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const split = (P: Bend, t: number): [Bend, Bend] => { const [p, q, r, z] = P, u = 1 - t, ax = p[0] * u + q[0] * t, ay = p[1] * u + q[1] * t, bx = q[0] * u + r[0] * t, by = q[1] * u + r[1] * t, cx = r[0] * u + z[0] * t, cy = r[1] * u + z[1] * t, dx = ax * u + bx * t, dy = ay * u + by * t, ex = bx * u + cx * t, ey = by * u + cy * t, f: Point = [dx * u + ex * t, dy * u + ey * t]; return [[p, [ax, ay], [dx, dy], f], [f, [ex, ey], [cx, cy], z]]; };
const cubics = (c: Contour): Edge[] => { let q: Point = [c.x, c.y]; return c.segs.map((s): Edge => { const e: Point = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]], p: Bend = s[0] === 'C' ? [q, [s[1], s[2]], [s[3], s[4]], e] : [q, [q[0] + (e[0] - q[0]) / 3, q[1] + (e[1] - q[1]) / 3], [q[0] + (e[0] - q[0]) * 2 / 3, q[1] + (e[1] - q[1]) * 2 / 3], e]; q = e; return { p, line: s[0] === 'L' }; }).filter(({ p: P }) => hyp(P[3][0] - P[0][0], P[3][1] - P[0][1]) > 0.3); };
const len = ({ p: P, line }: Edge) => { if (line) return hyp(P[3][0] - P[0][0], P[3][1] - P[0][1]); let L = 0, q = P[0]; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, z: Point = [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]]; L += hyp(z[0] - q[0], z[1] - q[1]); q = z; } return L; };
const back = (Q: Edge[]): Contour => ({ x: Q[0].p[0][0], y: Q[0].p[0][1], segs: Q.map(({ p: P, line }) => line ? ['L', ...P[3]] : ['C', ...P[1], ...P[2], ...P[3]]) });
const dir = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
function roundCorners(c: Contour, r: number, swell = 1): Contour { // swell: ink fills an inner corner more than it wears an outer one
  if (r < 0.3) return c; const Q = cubics(c), n = Q.length, L = Q.map(len), cut: number[] = Array(n).fill(0), res: Edge[] = [];
  for (let i = 0; i < n; i++) { const A = Q[i].p, B = Q[(i + 1) % n].p, inner = (A[3][0] - A[2][0]) * (B[1][1] - B[0][1]) - (A[3][1] - A[2][1]) * (B[1][0] - B[0][0]) < 0; let d = Math.abs(dir(A[2], A[3]) - dir(B[0], B[1])); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.3) cut[i] = Math.min(r * (inner ? swell : 1) * Math.min(1.6, Math.max(0.5, Math.tan(d / 2))), L[i] * 0.47, L[(i + 1) % n] * 0.47); }
  for (let i = 0; i < n; i++) {
    let P = Q[i].p; const a = cut[(i - 1 + n) % n], b = cut[i], l = L[i];
    if (a) P = split(P, a / l)[1]; if (b) P = split(P, 1 - b / (l - a))[0]; res.push({ p: P, line: Q[i].line });
    if (b) { const z = split(Q[(i + 1) % n].p, b / L[(i + 1) % n])[0][3], C = Q[i].p[3], m = (u: Point, v: Point): Point => [u[0] + (v[0] - u[0]) * 0.56, u[1] + (v[1] - u[1]) * 0.56]; res.push({ p: [P[3], m(P[3], C), m(z, C), z], line: false }); }
  }
  return back(res);
}
// a smooth field: the edge moves a little, in a slow and in a quick wave, another way for each letter
function field(seed: number) {
  const h = (i: number, j: number, s: number) => { let v = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s + seed, 1274126177); v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967295 * 2 - 1; };
  return (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(h(i, j, s), h(i + 1, j, s), a), lerp(h(i, j + 1, s), h(i + 1, j + 1, s), a), b); };
}
function worn(c: Contour, w: number, seed: number, step: number, amp: number): Contour { // amp: under 1 when the thin strokes are thin, so that the wear never eats a hairline
  w = Math.max(0, (w - 0.14) / 0.86); if (w < 0.01) return c; const f = field(seed), Q: { p: Bend; w: number }[] = [], slow = 6 * w * amp, quick = 9 * w * amp;
  for (const e of cubics(c)) { let P = e.p; const n = Math.max(1, Math.round(len(e) / step)), put = (p: Bend) => { Q.push({ p, w: e.line ? 0.6 + 0.4 * w : 0.04 + 0.6 * w * w + 0.1 * w }); }; for (let i = n; i > 1; i--) { const [a, b] = split(P, 1 / i); put(a); P = b; } put(P); } // curves stay clean longer than straight edges
  // the quick wave comes and goes: most of an edge is clean, some places are not
  const mv = (l: number) => ([x, y]: Point): Point => { const q = quick * Math.max(0, f(x / 95, y / 95, 5) * 1.5 + 0.12); const X = x + slow * f(x / 190, y / 190, 1), Y = y + slow * f(x / 190, y / 190, 2); return q ? [X + l * q * f(x / 46, y / 46, 3), Y + l * q * f(x / 46, y / 46, 4)] : [X, Y]; };
  const m = Q.length, R = Q.map(({ p: P, w: l }): Bend => { const g = mv(l); return [P[0], g(P[1]), g(P[2]), g(P[3])]; }); // where the line was smooth it stays smooth: the two handles share one direction
  for (let i = 0; i < m; i++) { const A = Q[i].p, j = (i + 1) % m, E = Q[j].p; R[j][0] = R[i][3]; let d = Math.abs(dir(A[2], A[3]) - dir(E[0], E[1])); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.3) continue;
    const p = R[i][3], u = R[i][2], v = R[j][1], l = hyp(p[0] - u[0], p[1] - u[1]), k = hyp(v[0] - p[0], v[1] - p[1]), t = Math.atan2(v[1] - u[1], v[0] - u[0]), c = Math.cos(t), n = Math.sin(t); R[i][2] = [p[0] - c * l, p[1] - n * l]; R[j][1] = [p[0] + c * k, p[1] + n * k]; }
  return back(R.map(p => ({ p, line: false })));
}
export type Unions = Record<number, Contour[] | null>; // by seed
export function finish(contours: Contour[], g: Plan, seed: number, info?: Info, keep?: Unions, step = 32): Contour[] { // keep: the unions of the same geometry, so that Corners and Old print need no new one
  const amp = Math.max(0.4, Math.min(1, g.U / 62)), small = Math.max(g.round, 20 * g.wear);
  if (info?.fast && small <= 6 && g.trapT <= 0.01 && !g.bends) return contours.map(c => worn(roundCorners(c, small), g.wear, seed, step, amp)); // while a finger moves, with small corners: the parts stay as they are and lie over each other. The last picture joins them
  const u = keep?.[seed] ?? union(contours, info)?.filter(c => !g.bends || Math.abs(area(c)) > 60) ?? null; if (keep) keep[seed] = u; if (!u) return contours; const r = small;
  // with ink traps the outer corners get round first, then the notches are cut: a notch stays open
  const bent = contours.flatMap(c => c.bends ?? []), t = Math.max(g.V, g.U), round = (c: Contour, swell?: number) => g.bends ? soften(c, r, r / 45, bent, t, g.bends) : roundCorners(c, r, swell);
  if (g.trapT > 0.01) return inkTraps(u.map(c => round(c, 0)), { ...g, lines: [0, g.xh, g.cap, g.asc, g.desc] }).map(c => worn(c, g.wear, seed, step, amp));
  return u.map(c => worn(round(c, 1 + 1.2 * Math.min(1, 3 * g.wear)), g.wear, seed, step, amp));
}
