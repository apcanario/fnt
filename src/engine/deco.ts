// The decorative forms: one change at one place of a letter; every other stroke stays as `letter` drew it.
// They are drawn for letters without serifs. All forms are own drawings on our own skeleton.
import { bends, letter } from './bends.ts';
import type { Shape } from './letters.ts';
import type { Contour, Letter, Point, Seg } from './types.ts';
import { area, hyp, union } from './union.ts';

export type Form = 'none' | 'low' | 'bent' | 'dot' | 'arch' | 'cut' | 'fill' | 'bars' | 'line' | 'feet' | 'second' | 'slash' | 'diamond' | 'six' | 'notch' | 'closed';
/** What a person has chosen: a form for each changed letter, and `two`: a small letter gives the plain capital, a capital the changed one. */
export interface Deco { forms: Record<string, Form>; two: boolean }
/** The forms that each letter can take. */
export const FORMS: Record<string, Form[]> = {
  A: ['none', 'low', 'bent', 'dot', 'arch', 'cut'], B: ['cut', 'fill'], C: ['dot'], D: ['cut', 'fill'], E: ['bars', 'arch'], F: ['bars'], H: ['line', 'cut'], I: ['feet'], J: ['feet'], K: ['cut'], M: ['line', 'arch', 'cut'], N: ['second', 'arch', 'cut'],
  O: ['line', 'slash', 'dot', 'diamond', 'six', 'fill'], P: ['notch', 'cut', 'fill'], Q: ['slash', 'fill'], R: ['notch', 'cut', 'fill'], S: ['cut'], T: ['feet'], U: ['closed'], V: ['closed'], W: ['closed', 'arch'], X: ['closed', 'cut'], Y: ['closed'], 0: ['slash', 'dot'],
  a: ['cut', 'fill'], b: ['cut', 'fill'], d: ['cut', 'fill'], h: ['cut'], m: ['cut'], n: ['cut'], o: ['line', 'dot', 'diamond', 'fill'], p: ['cut', 'fill'], q: ['cut', 'fill'], r: ['cut'], u: ['cut'],
};
/** A family gives the same idea to all its letters: one box. Small letters stay plain; they have forms of their own, letter by letter. */
export const FAMILIES: { form: Form; name: string; of: string }[] = [
  { form: 'closed', name: 'Closed tops', of: 'UVWY' }, { form: 'slash', name: 'A slash through', of: 'OQ0' }, { form: 'line', name: 'Raised on a line', of: 'HMO' }, { form: 'notch', name: 'Notched stem', of: 'PR' }, { form: 'feet', name: 'Feet', of: 'IJ' },
  { form: 'bars', name: 'Bars, no stem', of: 'EF' }, { form: 'dot', name: 'Dot inside', of: 'ACO0' }, { form: 'arch', name: 'Arches', of: 'AEMNW' }, { form: 'cut', name: 'One cut', of: 'ABDHKMNPRSX' }, { form: 'fill', name: 'Filled', of: 'BDOPQR' },
];
/** The name of each form. */
export const NAME: Record<Form, string> = { none: 'No bar', low: 'Low bar', bent: 'Bent bar', dot: 'Dot', arch: 'Arch', cut: 'Cut', fill: 'Filled', bars: 'Bars', line: 'On a line', feet: 'Feet', second: 'Second stroke', slash: 'Slash', diamond: 'Diamond', six: 'Six sides', notch: 'Notch', closed: 'Closed' };
/** The forms of a setting in words, for the line that a person copies. */
export function sayDeco(d?: Deco) {
  if (!d) return ''; const by: Record<string, string> = {}; for (const [c, f] of Object.entries(d.forms).sort()) by[f] = (by[f] ?? '') + ' ' + c;
  return Object.entries(by).map(([f, l]) => `, ${NAME[f as Form].toLowerCase()}${l}`).join('') + (d.two ? ', plain and changed in one word' : '');
}
const GAP = 0.062; // the white of a cut, in parts of the capital height: the same in each weight

// ---- small tools ----
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const last = (s: Seg): Point => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]];
const poly = (...p: Point[]): Contour => { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); const q = s < 0 ? p.toReversed() : p; return { x: q[0][0], y: q[0][1], segs: [...q.slice(1), q[0]].map((a): Seg => ['L', ...a]) }; }; // ink always turns the same way
const rect = (x0: number, y0: number, x1: number, y1: number) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
const map = (c: Contour, f: (x: number, y: number) => Point): Contour => { const [x, y] = f(c.x, c.y); return { ...c, x, y, segs: c.segs.map((s): Seg => s[0] === 'L' ? ['L', ...f(s[1], s[2])] : ['C', ...f(s[1], s[2]), ...f(s[3], s[4]), ...f(s[5], s[6])]), bends: c.bends?.map(p => f(...p)) }; };
const move = (c: Contour, dx: number) => map(c, (x, y) => [x + dx, y]);
const ends = (c: Contour): Point[] => [[c.x, c.y], ...c.segs.map(last)];
const box = (c: Contour) => { const P = ends(c), X = P.map(p => p[0]), Y = P.map(p => p[1]); return { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y) }; };
const across = (t: number, dx: number, dy: number) => t * hyp(dx, dy) / Math.abs(dy); // a slanted stroke of the thickness t, measured level
function oval(x0: number, x1: number, y0: number, y1: number, k = 0.5523, hole = false): Contour { const x = (x0 + x1) / 2, y = (y0 + y1) / 2, a = (x1 - x0) / 2 * (hole ? -1 : 1), b = (y1 - y0) / 2, s = x + a, t = x - a; return { x: s, y, segs: [['C', s, y + b * k, x + a * k, y1, x, y1], ['C', x - a * k, y1, t, y + b * k, t, y], ['C', t, y - b * k, x - a * k, y0, x, y0], ['C', x + a * k, y0, s, y - b * k, s, y]] }; }
const disc = (x: number, y: number, r: number) => oval(x - r, x + r, y - r, y + r);
function archway(x0: number, x1: number, h: number, v: number, u: number, k: number): Contour { const m = (x0 + x1) / 2, r = Math.min(h * 0.62, (x1 - x0) / 2), a = h - r; return { x: x0, y: 0, segs: [['L', x0, 0], ['L', x0 + v, 0], ['L', x0 + v, a], ['C', x0 + v, a + (r - u) * k, m - (m - x0 - v) * k, h - u, m, h - u], ['C', m + (x1 - v - m) * k, h - u, x1 - v, a + (r - u) * k, x1 - v, a], ['L', x1 - v, 0], ['L', x1, 0], ['L', x1, a], ['C', x1, a + r * k, m + (x1 - m) * k, h, m, h], ['C', m - (m - x0) * k, h, x0, a + r * k, x0, a], ['L', x0, 0]].slice(1) as Seg[] }; }

/** An outline as many points. */
const dots = (c: Contour) => { const P: Point[] = []; let a: Point = [c.x, c.y]; for (const s of c.segs) { const n = s[0] === 'L' ? 1 : 12; for (let i = 0; i < n; i++) P.push(last(part(a, s, 0, i / n).s)); a = last(s); } return P; };
/** The ink on a level line, from left to right. */
function level(cs: Contour[], y: number) { const R: Point[] = []; for (const c of cs) { const P = dots(c), X: number[] = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (p[1] > y !== q[1] > y) X.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); X.sort((a, b) => a - b); for (let i = 1; i < X.length; i += 2) R.push([X[i - 1], X[i]]); } R.sort((a, b) => a[0] - b[0]); const out: Point[] = []; for (const q of R) { const l = out.at(-1); if (l && q[0] < l[1] + 1) l[1] = Math.max(l[1], q[1]); else out.push([...q]); } return out; }

// ---- cuts: an outline loses a part, and its curves stay curves ----
type Side = (x: number, y: number) => number; // over 0: this place stays
const part = (a: Point, s: Seg, t0: number, t1: number): { a: Point; s: Seg } => {
  if (s[0] === 'L') { const at = (t: number): Point => [lerp(a[0], s[1], t), lerp(a[1], s[2], t)]; return { a: at(t0), s: ['L', ...at(t1)] }; }
  const P: Point[] = [a, [s[1], s[2]], [s[3], s[4]], [s[5], s[6]]], cast = (u: number, v: number, w: number): Point => { let q = P; for (const t of [u, v, w]) q = q.slice(1).map((p, i): Point => [lerp(q[i][0], p[0], t), lerp(q[i][1], p[1], t)]); return q[0]; };
  return { a: cast(t0, t0, t0), s: ['C', ...cast(t0, t0, t1), ...cast(t0, t1, t1), ...cast(t1, t1, t1)] };
};
/** The parts of an outline, split where one of the lines crosses it. */
function split(c: Contour, sides: Side[]) {
  const out: { a: Point; s: Seg; m: Point }[] = []; let a: Point = [c.x, c.y];
  for (const s of c.segs) {
    const at = (t: number) => last(part(a, s, 0, t).s), T = [0, 1], n = s[0] === 'L' ? 1 : 12;
    for (const f of sides) for (let i = 0; i < n; i++) { let lo = i / n, hi = (i + 1) / n; const u = f(...at(lo)), v = f(...at(hi)); if (u > 0 === v > 0) continue; for (let k = 0; k < 40; k++) { const t = (lo + hi) / 2; if (f(...at(t)) > 0 === u > 0) lo = t; else hi = t; } T.push((lo + hi) / 2); }
    T.sort((x, y) => x - y); for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > 1e-6) out.push({ ...part(a, s, T[i - 1], T[i]), m: at((T[i - 1] + T[i]) / 2) }); a = last(s);
  }
  return out;
}
/** What lies on the side of a line. `where`: only there something goes; then both lines are level or upright, and the new edge turns where they meet. */
function clip(c: Contour, f: Side, where: Side = () => 1): Contour[] {
  const P = split(c, [f, where]), go = P.map(p => f(...p.m) < 0 && where(...p.m) > 0); if (!go.includes(true)) return [c]; const i0 = go.findIndex((g, i) => !g && go[(i - 1 + P.length) % P.length]); if (i0 < 0) return [];
  const segs: Seg[] = [], [x, y] = P[i0].a; let q: Point = [x, y]; const line = (p: Point) => { if (hyp(p[0] - q[0], p[1] - q[1]) > 0.01) segs.push(['L', ...p]); };
  for (let i = 0; i < P.length; i++) { const j = (i0 + i) % P.length; if (go[j]) continue; const a = P[j].a; if (go[(j - 1 + P.length) % P.length] && segs.length) { const u = Math.abs(f(...q)) < 0.5, v = Math.abs(f(...a)) < 0.5; if (u !== v) line(u ? [q[0], a[1]] : [a[0], q[1]]); } line(a); segs.push(P[j].s); q = last(P[j].s); } { const u = Math.abs(f(...q)) < 0.5, v = Math.abs(f(x, y)) < 0.5; if (go[(i0 - 1 + P.length) % P.length] && u !== v) line(u ? [q[0], y] : [x, q[1]]); } line([x, y]); return [{ ...c, x, y, segs }];
}
/** A white band goes through a stroke, `gap` wide, at right angles to it. p: a point on one edge of the stroke, n: the way to the other edge, t: how far that is. */
function slit(c: Contour, bands: { p: Point; n: Point; t: number }[], gap: number): Contour[] {
  const along = (b: { p: Point; n: Point }) => (x: number, y: number) => (x - b.p[0]) * -b.n[1] + (y - b.p[1]) * b.n[0], near = bands.map(b => ([x, y]: Point) => { const d = (x - b.p[0]) * b.n[0] + (y - b.p[1]) * b.n[1]; return d > -b.t * 0.45 && d < b.t * 1.45 && Math.abs(along(b)(x, y)) < gap; });
  const P = split(c, bands.flatMap(b => { const f = along(b); return [(x: number, y: number) => f(x, y) - gap / 2, (x: number, y: number) => f(x, y) + gap / 2]; })), gone = P.map(p => bands.some((b, i) => near[i](p.m) && Math.abs(along(b)(...p.m)) < gap / 2)), n = P.length;
  const side = (p: Point) => { for (const [i, b] of bands.entries()) if (near[i](p)) return `${i}${along(b)(...p) > 0}`; return ''; }, runs: { segs: Seg[]; a: Point; z: Point }[] = [];
  const i0 = gone.findIndex((g, i) => !g && gone[(i - 1 + n) % n]); if (i0 < 0) return [c]; for (let i = 0; i < n; i++) { const j = (i0 + i) % n; if (gone[j]) continue; if (!runs.length || gone[(j - 1 + n) % n]) runs.push({ segs: [], a: P[j].a, z: P[j].a }); const r = runs.at(-1)!; r.segs.push(P[j].s); r.z = last(P[j].s); }
  const out: Contour[] = []; while (runs.length) { const r = runs.shift()!; for (let k = 0; k < 9 && side(r.z) !== side(r.a); k++) { const i = runs.findIndex(q => side(q.a) === side(r.z)); if (i < 0) return [c]; const [q] = runs.splice(i, 1); r.segs.push(['L', ...q.a], ...q.segs); r.z = q.z; } out.push({ ...c, x: r.a[0], y: r.a[1], segs: [...r.segs, ['L', ...r.a]] }); }
  return out;
}
const right = (p: Point, q: Point, m: number): Side => { const l = hyp(q[0] - p[0], q[1] - p[1]), a = (q[1] - p[1]) / l, b = -(q[0] - p[0]) / l, d = a * p[0] + b * p[1] + m; return (x, y) => a * x + b * y - d; }; // to the right hand of p -> q, m units away

// where the two cuts of S stand: a quarter of its width along the stroke, away from its top and from its foot. The middle stays whole
function sCuts(c: Contour, w: number, g: Shape, far: number) {
  const Q: Point[] = []; let a: Point = [c.x, c.y]; for (const s of c.segs) { const n = s[0] === 'L' ? Math.max(1, Math.round(hyp(s[1] - a[0], s[2] - a[1]) / 6)) : 24; for (let i = 0; i < n; i++) Q.push(last(part(a, s, 0, i / n).s)); a = last(s); if (s[0] === 'L') Q.push(a); }
  const P = Q.filter((p, i) => { const q = Q[(i + 1) % Q.length]; return hyp(q[0] - p[0], q[1] - p[1]) > 0.01; }), n = P.length, hv = clamp((g.V - 46) / 110, 0, 1), way = far * w * 0.27 * (1 - 0.14 * hv) + g.Uc * 0.2, y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
  return [{ y: y1, x: w * 0.51, s: -1 }, { y: y0, x: w * 0.49, s: 1 }].map(({ y, x, s }) => {
    let i = 0, best = 1e9; P.forEach((p, j) => { const d = Math.abs(p[1] - y) * 20 + Math.abs(p[0] - x); if (d < best) { best = d; i = j; } }); const dir = (P[(i + 3) % n][0] - P[i][0]) * s > 0 ? 1 : n - 1; let len = 0; while (len < way) { const j = (i + dir) % n; len += hyp(P[j][0] - P[i][0], P[j][1] - P[i][1]); i = j; }
    const at = (d: number, dd: number) => { let j = i, l = 0; while (l < d) { const k = (j + dd) % n; l += hyp(P[k][0] - P[j][0], P[k][1] - P[j][1]); j = k; } return P[j]; }, b = at(g.V * 0.22, dir), e = at(g.V * 0.22, n - dir), l = hyp(b[0] - e[0], b[1] - e[1]), mid: Point = [w / 2, (y0 + y1) / 2]; let p = P[i]; let N: Point = [-(b[1] - e[1]) / l, (b[0] - e[0]) / l];
    if (g.bends) { let a: Point = [c.x, c.y], near = 1e9; for (const s of c.segs) { const z = last(s), L = hyp(z[0] - a[0], z[1] - a[1]), t = ((P[i][0] - a[0]) * (z[0] - a[0]) + (P[i][1] - a[1]) * (z[1] - a[1])) / (L * L || 1), h = clamp(t, 0, 1), d = hyp(a[0] + (z[0] - a[0]) * h - P[i][0], a[1] + (z[1] - a[1]) * h - P[i][1]); if (d < near - 0.01 && L > g.Uc) { near = d; const m = Math.min(0.5, (GAP * g.cap * 0.5 + g.Vc * 0.45) / L), k = clamp(h, m, 1 - m); p = [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k]; N = [-(z[1] - a[1]) / L, (z[0] - a[0]) / L]; } a = z; } } // straight pieces: the cut stands on one of them, away from its corners
    if ((mid[0] - p[0]) * N[0] + (mid[1] - p[1]) * N[1] < 0) N = [-N[0], -N[1]];
    let t = 1e9; for (let j = 0; j < n; j++) { const q = P[j], r = P[(j + 1) % n], f = (z: Point) => (z[0] - p[0]) * -N[1] + (z[1] - p[1]) * N[0], u = f(q), v = f(r); if (u > 0 === v > 0) continue; const h = u / (u - v), d = (lerp(q[0], r[0], h) - p[0]) * N[0] + (lerp(q[1], r[1], h) - p[1]) * N[1]; if (d > g.Uc * 0.35 && d < t) t = d; } return { p, n: N, t };
  });
}

// ---- one form of one letter ----
const outer = (cs: Contour[]) => { const u = union(cs); return u && u.filter(c => area(c) > 0); };
/** The contours of a form, and its width. null: this form cannot be drawn here, so the letter stays plain. */
function drawn(ch: string, f: Form, g: Shape, d: Letter): Letter | null {
  const sq = g.bends ? 0.87 : 1, { Vc: V, Uc: U, cap, xh, os } = g, cs = d.contours, w = d.width, gap = GAP * cap, dk = clamp((V - 87) / 70, 0, 1.3), as = (contours: Contour[], width = w): Letter => ({ contours, width }); // sq: a dot with corners reaches farther than a round one. dk: how much darker than a regular weight; an added stroke gets thinner there, so that the white stays
  const v0 = lerp(V * 0.95, g.thin, g.ct), h1 = cap + os * 0.5, y5 = cap * 0.515;
  switch (f) {
    case 'closed': { // the ends of the bar lie inside the two outer strokes, whatever their thickness and slant
      if (ch === 'U' && g.bends > 3) return null; // at Square it would be an O
      const u = U * (ch === 'U' ? 1 : 1 - 0.3 * dk), body = ch === 'W' ? cs.flatMap(c => clip(c, (_, y) => cap - y)) : cs, bar = (y0: number, y1: number) => { const [a, b] = [y0, y1].map(y => level(body, y)), n = a.length - 1, m = b.length - 1; return poly([a[0][0], y0], [a[n][1], y0], [(b[m][0] + b[m][1]) / 2, y1], [(b[0][0] + b[0][1]) / 2, y1]); };
      return as([...body, bar(cap - 0.1, cap - u), ...(ch === 'X' ? [bar(0.1, u)] : [])]); }
    case 'slash': { // its two edges and its middle line end inside the ring, also in a corner of it
      const i = box(cs[1]), c: Point = [(i.x0 + i.x1) / 2, (i.y0 + i.y1) / 2], rx = (i.x1 - i.x0) / 2 + V * 0.4, ry = (i.y1 - i.y0) / 2 + U * 0.4, d: Point = ch === '0' ? [rx * 0.6, ry * 0.82] : [-rx, ry], l = hyp(...d), n: Point = [-d[1] / l * V * 0.43, d[0] / l * V * 0.43];
      const to = (k: number, side: number): Point => { const p: Point = [c[0] + n[0] * side, c[1] + n[1] * side], [a, b] = [cs[1], cs[0]].map(o => { let h = 1; const P = dots(o); P.forEach((q, i) => { const w = P[(i + 1) % P.length], z = (w: Point) => (w[0] - p[0]) * d[1] - (w[1] - p[1]) * d[0], u = z(q), v = z(w); if (u > 0 === v > 0) return; const t = u / (u - v), m = ((lerp(q[0], w[0], t) - p[0]) * d[0] + (lerp(q[1], w[1], t) - p[1]) * d[1]) * k / (l * l); if (m > 0) h = m; }); return h; }), h = k * lerp(a, b, 0.55); return [p[0] + d[0] * h, p[1] + d[1] * h]; };
      const foot: Point = [w + 0.02 * cap, -0.05 * cap], e = hyp(foot[0] - c[0], foot[1] - c[1]), m: Point = [(foot[1] - c[1]) / e * V * 0.43, -(foot[0] - c[0]) / e * V * 0.43];
      return as([cs[0], cs[1], ch === 'Q' ? poly(to(1, 1), to(1, 0), to(1, -1), [foot[0] - m[0], foot[1] - m[1]], [foot[0] + m[0], foot[1] + m[1]]) : poly(to(1, 1), to(1, 0), to(1, -1), to(-1, -1), to(-1, 0), to(-1, 1))]); }
    case 'line': {
      if (ch === 'O' || ch === 'o') { const H = ch === 'o' ? xh : cap, v = ch === 'o' ? g.V : V, dk = clamp((v - 87) / 70, 0, 1.3), u = (ch === 'o' ? g.U : U) * (1 - 0.22 * dk), y = u + H * (0.1 - 0.015 * dk), x = Math.min(w * 0.84, Math.max((H + os - y) * 1.1, w * 0.72)), uu = Math.min(u * 0.94, 0.27 * (H + os - y)), vv = Math.min(v * 0.94, x * 0.33, uu * 1.45 + v * 0.5 * g.ct); const foot = rect(x * 0.08, 0, x * 0.92, u);
        if (g.bends) { const o = box(cs[0]), h = box(cs[1]), lane = (p: number, F: number[], T: number[]) => { let k = 1; while (k < F.length - 1 && p > F[k]) k++; return lerp(T[k - 1], T[k], (p - F[k - 1]) / (F[k] - F[k - 1])); }; return as([...cs.slice(0, 2).map(c => map(c, (a, b) => [lane(a, [o.x0, h.x0, h.x1, o.x1], [0, vv, x - vv, x]), lane(b, [o.y0, h.y0, h.y1, o.y1], [y, y + uu, H - uu, H])])), foot], x); } // straight pieces: the ring of the letter itself, its strokes keep their thickness
        return as([oval(0, x, y, H + os, g.k), oval(vv, x - vv, y + uu, H + os - uu, g.ki, true), foot], x); } // a smaller O that stands on a line
      const y0 = U + 0.1 * cap, k = (cap - y0) / cap, l = rect(0.06 * w, 0, 0.94 * w, U * 0.96), y = y0 + (cap - y0) * 0.515; return as(ch === 'M' ? [...cs.map(c => map(c, (x, y) => [x, y0 + Math.max(0, y) * k])), l] : [rect(0, y0, V, cap), rect(w - V, y0, w, cap), rect(V / 2, y - U / 2, w - V / 2, y + U / 2), l]); }
    case 'notch': { const q = cs.slice(1), b = box(q[0]), y1 = ends(q[0]).filter(p => p[0] < b.x0 + 1).map(p => p[1]).sort((m, n) => m - n).find(y => y > b.y0 + 0.4 * U) ?? b.y0 + U, h0 = Math.max(0.24 * cap, V * 1.1), h = cap - U - y1 - h0 < 0.1 * cap ? cap - U - y1 : h0, // no short upright piece stays over the slant
      e = Math.min(V * 0.95, h * 0.85) * (1 + U * 0.4 / h), y2 = y1 + h; return as([rect(0, 0, V, y1), rect(0, y2 - 1, V, cap), poly([0, y2], [V, y2], [V + e, y1 - U * 0.4], [e, y1 - U * 0.4]), ...q]); } // the stem steps aside: a slanted piece of the same thickness goes into the bowl and leaves a notch at the left
    case 'feet': {
      if (ch === 'I') { const e = 0.35 * V + 0.075 * cap, W = V + 2 * e; return as([rect(e, 0, e + V, cap), rect(0, 0, W, U), rect(0, cap - U, W, cap)], W); }
      if (ch === 'J') { const e = Math.max(0, 0.45 * V + 0.12 * cap - (w - V)), k = 0.3 * V + 0.07 * cap, W = w + e + k * 0.8; return as([...cs.map(c => move(c, e)), rect(w + e - V - k - 0.05 * cap, cap - U, W, cap)], W); }
      const h = Math.max(U * 1.32, 0.19 * cap), v = V * (0.86 - 0.12 * dk); return as([...cs, rect(0, cap - h, v, cap), rect(w - v, cap - h, w, cap)]); }
    case 'bars': { const b = cs.map(box), t = clamp((b[1].y0 - b[2].y1 - 0.09 * cap) / 1.5, 0, Math.max(U, V * 0.92 * (1 - 0.35 * g.ct)) - U); if (ch === 'E') { const h = b[2].y1 - b[2].y0 + t, y = (b[1].y0 + b[3].y1 - h) / 2; return as([rect(0, b[1].y0 - t, b[1].x1, b[1].y1), rect(0, y, b[2].x1, y + h), rect(0, b[3].y0, b[3].x1, b[3].y1 + t)]); } const y = clamp(b[2].y0, 0, b[1].y0 - 1.5 * U - t) - t / 2; return as([rect(0, b[1].y0 - t, b[1].x1, b[1].y1), rect(0, y, b[2].x1, y + U + t), rect(0, 0, V, y + U + t)]); } // without the stem the bars carry the letter: never hairlines
    case 'none': return as([cs[0]]);
    case 'low': case 'bent': case 'cut': case 'dot': case 'diamond': break;
    case 'arch': {
      if (ch === 'A') { const W = w * 0.86, y = cap * 0.36 - U / 2; return as([archway(0, W, h1, V, U, g.k), rect(V * 0.5, y, W - V * 0.5, y + U)], W); }
      if (ch === 'E') { const c = letter('C', { ...g, ap: Math.max(g.ap, 0.4) }); return as([...c.contours, rect(V * 0.5, y5 - U / 2, c.width * 0.82, y5 + U / 2)], c.width); }
      if (ch === 'N') return as([archway(0, w * 0.94, h1, V, U, g.k)], w * 0.94);
      const W = (ch === 'M' ? w : letter('M', g).width) * 1.06, two = [archway(0, W / 2 + V / 2, h1, V, U, g.k), archway(W / 2 - V / 2, W, h1, V, U, g.k)]; return as(ch === 'M' ? two : two.map(c => map(c, (x, y) => [W - x, cap - y])), W); }
    case 'second': { const x = v0, a = g.VD, A = across(a, w - a * 1.15, cap), z = Math.min(A, (w - A) * 0.6), h = cap / 2, k = (w - z) / cap; return as([poly([0, cap], [A, cap], [w, 0], [w - A, 0]), rect(w - x, 0, w, cap), rect(0, 0, x, cap), poly([0, 0], [z, 0], [z + k * h, h], [k * h, h])]); } // from the left foot to the middle of the diagonal
    case 'six': { const m = w * 0.27, P: Point[] = [[0, cap / 2], [m, 0], [w - m, 0], [w, cap / 2], [w - m, cap], [m, cap]], t = (V + U) / 2, I = P.map((p, i): Point => { const a = P[(i + 5) % 6], b = P[(i + 1) % 6], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hyp(u[0], u[1]), lv = hyp(v[0], v[1]), n = [-u[1] / lu, u[0] / lu], q = [-v[1] / lv, v[0] / lv], det = n[0] * q[1] - n[1] * q[0]; return [p[0] + t * (q[1] - n[1]) / det, p[1] + t * (n[0] - q[0]) / det]; }), R = I.toReversed(); return as([poly(...P), { x: R[0][0], y: R[0][1], segs: [...R.slice(1), R[0]].map((p): Seg => ['L', ...p]) }]); }
    case 'fill': { const u = outer(cs); return u && as(u); }
  }
  if (ch === 'A') { // its bar, between the legs
    const b = box(cs[1]), P = ends(cs[0]), feet = P.filter(p => Math.abs(p[1]) < 0.5).map(p => p[0]).sort((m, n) => m - n), inn = P.filter(p => p[1] > 1 && p[1] < cap - 1).sort((m, n) => m[1] - n[1])[0]; if (!inn || feet.length < 4) return null;
    const L = (x: number) => (y: number) => x + (inn[0] - x) * y / inn[1], l = L(feet[1]), r = L(feet[2]), u = b.y1 - b.y0, in0 = 0.45 * (feet[1] - feet[0]), in1 = 0.45 * (feet[3] - feet[2]); // in0, in1: how far a bar may go into a leg
    if (f === 'dot') { const y = (b.y0 + b.y1) / 2 - u * 0.1 - 0.05 * cap * dk, R = Math.max(u * 0.35, Math.min(0.68 * V, (r(y) - l(y)) / 2 - 0.3 * V)) * sq; return as([cs[0], disc((l(y) + r(y)) / 2, y, R)]); }
    if (f === 'bent') { const h = clamp(cap * 0.36, 0.24 * cap, inn[1] - u * 1.7), m = (l(h) + r(h)) / 2, k = Math.max((r(h) - l(h)) / 2 / h, 0.75), e0 = Math.min(V * 0.2, in0), e1 = Math.min(V * 0.2, in1), x0 = l(h) - e0, x1 = r(h) + e1, tip = Math.max(0, h - (m - l(h)) / k), t = Math.min(u * 0.97 * hyp(1, (h - tip) / (m - l(h))), u * 1.9, (inn[1] - tip) * 0.55); return as([cs[0], poly([x0, h + e0 / k], [m, tip], [x1, h + e1 / k], [x1, h + e1 / k + t], [m, tip + t], [x0, h + e0 / k + t])]); } // a flat V between the legs
    const y0 = f === 'low' ? 0 : b.y0, y1 = y0 + u, e = f === 'low' ? -Math.min(V * 0.5, u * 0.5, in0) : gap * hyp(l(1) - l(0), 1), z = Math.min(V * 0.5, u * 0.5, in1); if (r(y1) - l(y1) - Math.max(0, e) < u * 0.3) return null; return as([cs[0], poly([l(y0) + e, y0], [r(y0) + z, y0], [r(y1) + z, y1], [l(y1) + e, y1])]);
  }
  if (f === 'dot' || f === 'diamond') {
    if (ch === 'C') { const x1 = w * 0.98, r = Math.min(0.72 * V, 0.145 * cap, (x1 - 2 * V) / 2) * sq; return r > 0.3 * V ? as([...cs, disc(lerp(V, x1, 0.47), cap / 2, r)]) : null; }
    const low = ch === 'o', H = low ? xh : cap, v = low ? g.V : V, b = box(cs[0]), i = box(cs[1]), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; if (ch === '0') { const r = Math.min(0.72 * V, (i.x1 - i.x0 - V) / 2); return r > 0.3 * V ? as([cs[0], cs[1], disc((i.x0 + i.x1) / 2, cap / 2, r)]) : null; }
    const d = clamp((v / H - 0.13) / 0.1, 0, 1.2), v1 = v * (1 - 0.24 * d), u1 = (low ? g.U : U) * (1 - 0.2 * d), r = Math.min(0.74 * v, (b.x1 - b.x0) / 2 - v1 - 0.36 * v, (b.y1 - b.y0) / 2 - u1 - 0.3 * v) * sq; if (r < 0.2 * v) return null; const ring = d > 0 ? [oval(b.x0, b.x1, b.y0, b.y1, g.k), oval(b.x0 + v1, b.x1 - v1, b.y0 + u1, b.y1 - u1, g.ki, true)] : [cs[0], cs[1]], q = r * 1.18; // a dark ring gets thinner, or the dot has no white around it
    return as([...ring, f === 'dot' ? disc(x, y, r) : poly([x + q, y], [x, y + q], [x - q, y], [x, y - q])]);
  }
  // one cut
  const stem = rect(0, 0, V, cap), arm = (c: Contour[], x: Side, y: Side) => c.flatMap(q => clip(q, x, y));
  switch (ch) {
    case 'H': return as([stem, rect(w - V, 0, w, cap), rect(V + gap, y5 - U / 2, w - V * 0.5, y5 + U / 2)]);
    case 'B': { const [, a, b] = cs.map(box), hi = (a.y0 + a.y1) / 2, lo = (b.y0 + b.y1) / 2; return as([cs[0], ...arm(cs.slice(1), x => x - V - gap, (_, y) => Math.min(hi - y, y - lo))]); } // B: the middle leaves the stem. P R D: the lower end of the bowl
    case 'P': case 'R': case 'D': { const b = box(cs[1]), hi = (b.y0 + b.y1) / 2; return as([cs[0], ...arm(cs.slice(1), x => x - V - gap, (_, y) => hi - y)]); }
    case 'K': { const x = V + gap, W = w + 0.35 * gap, a = V * 0.93, b = Math.max(g.TD * 0.96, a * 0.6), m = cap * 0.5, h = 0.52 * a, tx = W - V * 0.12, A = across(b, tx - b - x, cap - m - h), B = across(a, W - a - x, m - h), p = (tx - A - x) / (cap - m - h), q = (W - B - x) / (m - h), y = (W - tx + p * cap) / (p + q); return as([cs[0], poly([x, m - h], [x, m + h], [tx - A, cap], [tx, cap], [tx - p * (cap - y), y], [W, 0], [W - B, 0])], W); } // both slanted strokes start at one upright end beside the stem
    case 'S': { const c = cs.length === 1 ? cs[0] : null; if (!c) return null; for (const far of [1, 0.85, 1.15, 0.7, 0.55, 0.4]) { const s = slit(c, sCuts(c, w, g, far), gap); if (s.length === 3) return as(s); } return null; } // a black S has no room at each place
    case 'X': { const a = g.VD, b = Math.min(g.TD, g.VD * 0.98), A = across(a, w - a, cap), B = across(b, w - b, cap), e = V * lerp(0.045, 0.065, clamp((V - 46) / 110, 0, 1)), p: Point[] = [[0, cap], [A, cap], [w, 0], [w - A, 0]]; return as([poly(...p), ...clip(poly([w - B, cap], [w, cap], [B + 2 * e, 0], [2 * e, 0]), right(p[2], p[1], gap)), ...clip(poly([w - B - 2 * e, cap], [w - 2 * e, cap], [B, 0], [0, 0]), right(p[0], p[3], gap))]); }
    case 'N': { const W = w + gap * 0.3 + 0.06 * V * dk, a = g.VD * (1 - 0.05 * dk), A = across(a, W - a * 1.15, cap), p: Point[] = [[0, cap], [A, cap], [W, 0], [W - A, 0]]; return as([...clip(rect(0, 0, v0, cap), right(p[0], p[3], gap)), poly(...p), rect(W - v0 * (1 - 0.1 * dk), 0, W, cap)], W); }
    case 'M': { const W = w + gap * 0.3 + 0.14 * V * dk, a = V * 0.93, b = Math.min(a, g.thin) * (1 - 0.17 * dk), m = W / 2, A = across(a, m - a / 2, cap), B = across(b, m - b / 2, cap), F = (A + B) / 2 * 0.92, p0: Point = [m - F / 2, 0], p1: Point = [m + F / 2, 0], k1 = (p0[0] + A - A) / cap, k2 = (p1[0] - B - (W - B)) / cap, n = (W - B - A) / (k1 - k2), c: Point = [A + k1 * n, cap - n]; // c: where the two inner edges meet
      return as([...clip(rect(0, 0, v0, cap), right([0, cap], p0, gap)), poly([0, cap], [A, cap], c, [W - B, cap], [W, cap], p1, p0), rect(W - V * 0.95 * (1 - 0.1 * dk), 0, W, cap)], W); }
  }
  // small letters: the bowl or the arch stops before the stem. A bowl opens at its upper join only, the lower one holds the letter together
  if (ch === 'a' && g.aForm < 0.5) return null; const s = cs.map(c => ({ c, b: box(c) })).filter(q => q.c.segs.every(t => t[0] === 'L') && q.b.x1 - q.b.x0 < 1.1 * g.V && q.b.y1 - q.b.y0 > 0.6 * xh).sort((p, q) => q.b.y1 - q.b.y0 - p.b.y1 + p.b.y0)[0]; if (!s) return null;
  const rest = cs.filter(c => c !== s.c), B = rest.map(box), left = (Math.min(...B.map(b => b.x0)) + Math.max(...B.map(b => b.x1))) / 2 > (s.b.x0 + s.b.x1) / 2, far: Side = left ? x => x - s.b.x1 - gap : x => s.b.x0 - gap - x, m = 0.35 * gap;
  if ('bdpqa'.includes(ch)) return as([s.c, ...arm(rest, far, (_, y) => y - xh / 2)]);
  return left ? as([s.c, ...arm(rest, far, () => 1).map(c => move(c, m))], w + m) : as([move(s.c, m), ...arm(rest, x => far(x - m, 0), () => 1)], w + m);
}

// how many closed whites a form must have, and how large each one at the least: in a black letter it fills up, and the letter cannot be read
const WHITES: Record<string, number> = { closedU: 1, closedV: 1, closedW: 2, closedX: 2, closedY: 1, slashO: 2, slashQ: 2, slash0: 2, lowA: 1, bentA: 1, archA: 1, notchP: 1, notchR: 1, lineO: 1, lineo: 1, secondN: 1, sixO: 1 }, LEAST = 2000;
// for the spacing: a form that has another outline than its letter keeps the habits of a letter with such sides
const LIKE: Record<string, string> = { closedU: 'H', closedV: 'Z', closedW: 'Z', closedX: 'Z', closedY: 'Z', archA: 'H', archE: 'C', archM: 'H', archN: 'H', archW: 'U', lineO: 'Z' };
/** One form of a letter; null when it does not work with this setting: then the letter stays plain. */
export function formed(ch: string, f: Form, g: Shape): Letter | null {
  if (g.sL > 0) return null; const plain = letter(ch, g), d = drawn(ch, f, g, plain); if (!d || !d.contours.length) return null;
  const l: Letter = g.bends ? { ...d, contours: d.contours.flatMap(c => c.segs.some(s => s[0] === 'C') ? bends([c], g, '\u00b0', g.bends) : [c]) } : d; // the curves that a form brings with it
  const need = WHITES[f + ch] ?? 0; if (need && g.V > 60) { const u = union(l.contours); if (u && u.filter(c => area(c) < -LEAST).length < need) return null; } return l;
}
/** What a place of the font shows. as: the character that it looks like, for its spacing. own: it is another letter than without the boxes. changed: it has a decorative form. */
export function look(ch: string, g: Shape, deco: Deco): Letter & { as: string; own: boolean; changed: boolean } {
  const up = ch.toUpperCase(); if (deco.two && ch !== up && up.length === 1) return { ...letter(up, g), as: up, own: true, changed: false };
  const all = letter(ch, g), [base, mark] = ch.normalize('NFD'), f = deco.forms[base], d = f && formed(base, f, g); if (!d) return { ...all, as: ch, own: false, changed: false }; const as = LIKE[f + base] ?? ch; if (!mark) return { ...d, as, own: true, changed: true };
  const plain = letter(base, g), dx = (d.width - plain.width) / 2; return { contours: [...d.contours, ...all.contours.slice(plain.contours.length).map(c => move(c, dx))], width: d.width, as, own: true, changed: true };
}
