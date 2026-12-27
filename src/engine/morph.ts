// From one drawn outline to another one: which place of the first goes to which place of the second, and the letter between them.
// It knows no style. The two drawings must have the same skeleton; `alike` says if they have.
import type { Contour, Point, Seg } from './types.ts';
import { area, hyp } from './union.ts';

type Bend = [Point, Point, Point, Point]; // start, two handles, end
type Edge = { p: Bend; line: boolean };
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export function edges(c: Contour): Edge[] {
  const out: Edge[] = []; let q: Point = [c.x, c.y];
  const add = (s: Seg) => { const e: Point = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]; if (hyp(e[0] - q[0], e[1] - q[1]) < 0.02) return; out.push(s[0] === 'C' ? { p: [q, [s[1], s[2]], [s[3], s[4]], e], line: false } : { p: [q, mix(q, e, 1 / 3), mix(q, e, 2 / 3), e], line: true }); q = e; };
  for (const s of c.segs) add(s); add(['L', c.x, c.y]); return out;
}
export const contourOf = (E: Edge[]): Contour => ({ x: E[0].p[0][0], y: E[0].p[0][1], segs: E.map(({ p, line }) => line ? ['L', ...p[3]] : ['C', ...p[1], ...p[2], ...p[3]]) });
const split = ([a, b, c, d]: Bend, t: number): [Bend, Bend] => { const p = mix(a, b, t), q = mix(b, c, t), r = mix(c, d, t), u = mix(p, q, t), v = mix(q, r, t), m = mix(u, v, t); return [[a, p, u, m], [m, v, r, d]]; };
/** The piece of an edge from t0 to t1. */
const part = (p: Bend, t0: number, t1: number): Bend => { const a = t0 > 0 ? split(p, t0)[1] : p; return t1 < 1 ? split(a, (t1 - t0) / (1 - t0))[0] : a; };
/** An edge in two pieces, and in n. */
export const cut = (p: Bend, t: number): [Edge, Edge] => { const [a, b] = split(p, t); return [{ p: a, line: false }, { p: b, line: false }]; };
export const slices = (p: Bend, n: number): Edge[] => { if (n < 2) return [{ p, line: false }]; const [a, b] = cut(p, 1 / n); return [a, ...slices(b.p, n - 1)]; };
/** The direction at the start or the end of an edge. A handle with no length has none, so the next one counts. */
export const way = ([a, b, c, d]: Bend, end: boolean) => { const [from, ...to] = end ? [d, c, b, a] : [a, b, c, d], z = to.find(q => hyp(q[0] - from[0], q[1] - from[1]) > 0.05) ?? to[2]; return end ? Math.atan2(from[1] - z[1], from[0] - z[0]) : Math.atan2(z[1] - from[1], z[0] - from[0]); };

// ---- which outline belongs to which ----
interface Ring { c: Contour; x0: number; y0: number; x1: number; y1: number; hole: boolean; size: number }
export function ring(c: Contour): Ring {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const { p } of edges(c)) for (let i = 0; i <= 4; i++) { const [x, y] = split(p, i / 4)[0][3]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const a = area(c); return { c, x0, y0, x1, y1, hole: a < 0, size: Math.abs(a) };
}
/** Can B grow out of A? They have the same number of parts, and B has each hole of A. It can have more: a ring begins as a point. */
export const alike = (a: Contour[], b: Contour[]) => { const n = (cs: Contour[]) => cs.filter(c => area(c) < 0).length, holes = [n(a), n(b)]; return a.length - holes[0] === b.length - holes[1] && holes[0] <= holes[1]; };
const far = (a: Ring, b: Ring, dx = 0) => hyp((a.x0 + a.x1 - b.x0 - b.x1) / 2 + dx, (a.y0 + a.y1 - b.y0 - b.y1) / 2) + 0.5 * Math.abs(Math.sqrt(a.size) - Math.sqrt(b.size));
/** The outlines of A and of B in pairs. One that has no partner stands alone: it grows from a point at the same place in the other drawing. */
function partners(A: Ring[], B: Ring[]): [Ring | null, Ring | null][] {
  const mid = (R: Ring[]) => (Math.min(...R.map(r => r.x0)) + Math.max(...R.map(r => r.x1))) / 2, dx = mid(B) - mid(A); // the two marks of " stand side by side: the middle of one drawing goes on the middle of the other, or left can go to right
  const all = A.flatMap(a => B.filter(b => a.hole === b.hole).map(b => ({ a, b, d: far(a, b, a.hole ? 0 : dx) }))).sort((p, q) => p.d - q.d), used = new Set<Ring>(), out: [Ring | null, Ring | null][] = [];
  for (const { a, b } of all) if (!used.has(a) && !used.has(b)) { used.add(a); used.add(b); out.push([a, b]); }
  return [...out, ...A.filter(a => !used.has(a)).map((a): [Ring, null] => [a, null]), ...B.filter(b => !used.has(b)).map((b): [null, Ring] => [null, b])];
}

// ---- which place belongs to which ----
interface Mark { e: number; t: number; x: number; y: number; node: boolean; turn: number; ax: number; ay: number; bx: number; by: number } // a place on an outline: edge, part of it, place in the box, direction before and after, does an edge begin here, how sharp is the corner; the two directions as steps of length 1
const GAP = 1 / 44; // the steps between two places, as a part of the whole way
const less = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
function marks(E: Edge[], box: { x0: number; y0: number; x1: number; y1: number }): Mark[] {
  const long = E.map(({ p }) => { let l = 0, q = p[0]; for (let i = 1; i <= 6; i++) { const z = split(p, i / 6)[0][3]; l += hyp(z[0] - q[0], z[1] - q[1]); q = z; } return l; }), all = long.reduce((a, b) => a + b, 0), w = Math.max(1, box.x1 - box.x0), h = Math.max(1, box.y1 - box.y0), out: Mark[] = [];
  E.forEach(({ p }, e) => {
    const n = Math.max(1, Math.round(long[e] / all / GAP)), before = way(E[(e + E.length - 1) % E.length].p, true);
    for (let i = 0; i < n; i++) { const t = i / n, [, b] = i ? split(p, t) : [p, p], d = way(b, false), a = i ? d : before; out.push({ e, t, x: (b[0][0] - box.x0) / w, y: (b[0][1] - box.y0) / h, node: !i, turn: less(d - a), ax: Math.cos(a), ay: Math.sin(a), bx: Math.cos(d), by: Math.sin(d) }); }
  });
  return out;
}
const cost = (a: Mark, b: Mark) => { const x = a.x - b.x, y = a.y - b.y, sharp = Math.abs(a.turn - b.turn); return 6 * (x * x + y * y) + 0.12 * (2 - a.ax * b.ax - a.ay * b.ay - a.bx * b.bx - a.by * b.by) + 0.05 * (sharp < 1.5 ? sharp : 1.5); };
/** What each place of A costs with each place of B, one time for all ways that are tried. A row holds B two times, so a way can begin at any place of B and go once around. */
interface Table { of: Float64Array; n: number; wide: number }
function table(A: Mark[], B: Mark[]): Table {
  const n = A.length, m = B.length, wide = 2 * m, of = new Float64Array(n * wide);
  for (let i = 0; i < n; i++) { const a = A[i], row = i * wide; for (let j = 0; j < m; j++) of[row + j] = of[row + j + m] = cost(a, B[j]); } return { of, n, wide };
}
let D = new Float64Array(0), from = new Uint8Array(0); // kept between calls
/** The cheapest way through two rows of places, from their first ones to their last ones: pairs of places, always onwards. They are the `n` places of A from `s` on and the `m` places of B from `k` on. null: it costs `most` or more.
 * rest: for each place of the first row, what all places after it cost at least. */
function walk({ of, n: all, wide }: Table, s: number, k: number, n: number, m: number, most: number, rest?: Float64Array): { sum: number; path: [number, number][] } | null {
  if (D.length < n * m) { D = new Float64Array(n * m); from = new Uint8Array(n * m); }
  for (let i = 0; i < n; i++) {
    const row = (s + i) % all * wide + k, here = i * m, up = here - m; let low = 1e9;
    for (let j = 0; j < m; j++) {
      const c = of[row + j]; if (!i && !j) { D[0] = c; low = c; continue; }
      const a = i && j ? D[up + j - 1] : 1e9, b = i ? D[up + j] + 0.02 : 1e9, d = j ? D[here + j - 1] + 0.02 : 1e9; let v = a, f = 0; if (b < v) { v = b; f = 1; } if (d < v) { v = d; f = 2; }
      const sum = v + c; D[here + j] = sum; from[here + j] = f; if (sum < low) low = sum;
    }
    if (low >= most || rest && low + rest[i] > most + 1e-9) return null; // 1e-9: the sums are not exact, and a way that costs a hair less must not be lost
  }
  const sum = D[n * m - 1]; if (sum >= most) return null;
  const path: [number, number][] = []; let i = n - 1, j = m - 1; for (;;) { path.push([i, j]); if (!i && !j) break; const f = from[i * m + j]; if (f < 2) i--; if (f !== 1) j--; } return { sum, path: path.reverse() };
}
/** Two outlines cut in the same number of pieces: piece n of the first goes to piece n of the second. */
export type Pairs = [Edge, Edge, boolean][]; // true: both outlines go on smoothly after this piece
interface Way { path: [number, number][]; R: Mark[] } // the places of the first outline from its start on, and the pairs of places
/** The way for two drawings of one skeleton. */
function search(A: Mark[], B: Mark[]): Way {
  const T = table(A, B), n = A.length, m = B.length, least = A.map((_, i) => { let v = 1e9; for (let j = i * T.wide, end = j + m; j < end; j++) if (T.of[j] < v) v = T.of[j]; return v; });
  let best = null as { sum: number; path: [number, number][]; R: Mark[] } | null;
  // a way must begin at two places that belong together: a sharp corner of A is tried with each corner of B that turns nearly as much, and with the places most like it
  const starts = [...A.keys()].filter(i => A[i].node).sort((i, j) => Math.abs(A[j].turn) - Math.abs(A[i].turn)).slice(0, 2), all = [...B.keys()], step = (i: number, d: number) => (i + d + B.length) % B.length;
  for (const s of starts.length ? starts : [0]) {
    const R = turnedBy(A, s), rest = new Float64Array(n + 1), first = s * T.wide, like = (i: number) => B[i].node && Math.abs(less(B[i].turn - R[0].turn)) < 0.6, near = all.toSorted((i, j) => T.of[first + i] - T.of[first + j]).slice(0, 5);
    for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + least[(s + i + 1) % n];
    for (const k of new Set([...all.filter(like).slice(0, 8), ...near.map(i => [0, 1, -1, 2, -2].map(d => step(i, d)).find(like) ?? i)])) { const w = walk(T, s, k, n + 1, m + 1, best?.sum ?? 1e9, rest); if (w) best = { sum: w.sum, path: w.path.map(([i, j]) => [i, j + k]), R }; }
  }
  return best!;
}
const turnedBy = <T>(a: T[], k: number) => [...a.slice(k), ...a.slice(0, k)];
/** The way for two weights of one drawing: they have the same corners in the same order, but for a few, so corner goes to corner. null: they have none. */
function corners(A: Mark[], B: Mark[]): Way | null {
  const at = (M: Mark[]) => [...M.keys()].filter(i => M[i].node && Math.abs(M[i].turn) > 0.35), P = at(A), Q = at(B), n = P.length, m = Q.length, SKIP = 0.3; if (!n || !m) return null;
  const off = (i: number, j: number) => { const p = A[P[i % n]], q = B[Q[j % m]], t = Math.abs(less(p.turn - q.turn)); return t > 0.9 ? 1e9 : 3 * ((p.x - q.x) ** 2 + (p.y - q.y) ** 2) + t * t; };
  let best = 1e9, pairs: [number, number][] = [];
  for (let s = 0; s < Math.min(n, 4); s++) for (let k = 0; k < m; k++) { // corner s goes with corner k; the others follow in order, and one that fits to none is left out
    if (off(s, k) > 1) continue; const W = m + 1, D = new Float64Array((n + 1) * W).fill(1e9); D[0] = 0;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { if (!i && !j) continue; D[i * W + j] = Math.min(i ? D[(i - 1) * W + j] + SKIP : 1e9, j ? D[i * W + j - 1] + SKIP : 1e9, i && j ? D[(i - 1) * W + j - 1] + off(s + i - 1, k + j - 1) : 1e9); }
    if (D[n * W + m] >= best) continue; best = D[n * W + m]; pairs = [];
    for (let i = n, j = m; i || j;) { const v = D[i * W + j]; if (i && j && Math.abs(v - D[(i - 1) * W + j - 1] - off(s + i - 1, k + j - 1)) < 1e-9) pairs.unshift([(s + --i) % n, (k + --j) % m]); else if (i && Math.abs(v - D[(i - 1) * W + j] - SKIP) < 1e-9) i--; else j--; }
  }
  if (!pairs.length) return null; const p0 = P[pairs[0][0]], q0 = Q[pairs[0][1]], R = turnedBy(A, p0), T = table(A, B), U = [...pairs.map(([i]) => (P[i] - p0 + A.length) % A.length), A.length], V = [...pairs.map(([, j]) => (Q[j] - q0 + B.length) % B.length), B.length], path: [number, number][] = [];
  for (let i = 0; i < pairs.length; i++) path.push(...walk(T, p0 + U[i], q0 + V[i], U[i + 1] - U[i] + 1, V[i + 1] - V[i] + 1, 1e9)!.path.slice(i ? 1 : 0).map(([p, q]): [number, number] => [p + U[i], q + V[i] + q0]));
  return { path, R };
}
// the drawing of a style is the same in each step of most sliders: what is measured on it is kept as long as its outline is
const rings = new WeakMap<Contour, Ring>(), places = new WeakMap<Contour, { F: Edge[]; B: Mark[] }>();
const ringOf = (c: Contour) => { let r = rings.get(c); if (!r) rings.set(c, r = ring(c)); return r; }, placesOf = (r: Ring) => { let p = places.get(r.c); if (!p) { const F = edges(r.c); places.set(r.c, p = { F, B: marks(F, r) }); } return p; };
function pieces(a: Ring, b: Ring, weights: boolean): Pairs {
  const E = edges(a.c), A = marks(E, a), { F, B } = placesOf(b), { path, R } = weights && corners(A, B) || search(A, B), n = A.length, m = B.length, keep: number[] = [];
  // a corner of one goes with a corner of the other, when they meet; else with the place that is most like it
  const runs = (side: 0 | 1, M: Mark[]) => { for (let i = 0; i < path.length;) { let j = i; while (j + 1 < path.length && path[j + 1][side] === path[i][side]) j++; if (M[path[i][side] % M.length].node) { let c = i; for (let k = i; k <= j; k++) if (price(k) < price(c)) c = k; keep.push(c); } i = j + 1; } };
  const price = (k: number) => { const p = R[path[k][0] % n], q = B[path[k][1] % m]; return cost(p, q) - (p.node && q.node ? 0.2 : 0); };
  runs(0, R); runs(1, B); const K = [...new Set([0, ...keep, path.length - 1])].sort((i, j) => i - j), out: Pairs = [];
  // the piece of an outline between two places next to each other in K: no edge begins inside it
  const cut = (Q: Edge[], M: Mark[], i: number, j: number): Edge => { const p = M[i % M.length], q = M[j % M.length]; if (i === j) { const z = split(Q[p.e].p, p.t)[0][3]; return { p: [z, z, z, z], line: true }; } return { p: part(Q[p.e].p, p.t, q.e === p.e && q.t > p.t ? q.t : 1), line: Q[p.e].line }; };
  for (let i = 1; i < K.length; i++) { const [a0, b0] = path[K[i - 1]], [a1, b1] = path[K[i]]; if (a0 !== a1 || b0 !== b1) out.push([cut(E, R, a0, a1), cut(F, B, b0, b1), Math.abs(R[a1 % n].turn) < 0.2 && Math.abs(B[b1 % m].turn) < 0.2]); }
  return out;
}
export type Match = { pairs: Pairs; grow?: 0 | 1; wide?: number }[]; // grow: only this one of the two is drawn; the other one is a point. wide: how wide it is
/** How the drawing A goes to the drawing B. */
export function match(A: Contour[], B: Contour[], weights = false): Match { // weights: two weights of one drawing
  const P = A.map(ring), Q = B.map(ringOf), box = (R: Ring[]) => [Math.min(...R.map(r => r.x0)), Math.min(...R.map(r => r.y0)), Math.max(...R.map(r => r.x1)), Math.max(...R.map(r => r.y1))];
  const all = partners(P, Q), two = all.flatMap(([a, b]) => a && b ? [{ pairs: pieces(a, b, weights) }] : []), ends = two.flatMap(m => m.pairs.map(([p, q]) => [p.p[3], q.p[3]] as const));
  const lone = all.flatMap(([a, b]) => { const r = a ?? b!; if (a && b) return []; const f = box(a ? P : Q), t = box(a ? Q : P), c: Point = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], on = (i: 0 | 1) => t[i] + (c[i] - f[i]) * (t[i + 2] - t[i]) / (f[i + 2] - f[i] || 1);
    // a ring stays in the middle of the ink that grows around it: its point moves as the edges near it do
    const near = ends.map(e => a ? e : [e[1], e[0]] as const).filter(([q]) => hyp(q[0] - c[0], q[1] - c[1]) < 1.1 * (r.x1 - r.x0)), by = (i: 0 | 1) => c[i] + near.reduce((s, [q, z]) => s + z[i] - q[i], 0) / near.length;
    const z: Point = r.hole && near.length > 3 ? [by(0), by(1)] : [on(0), on(1)], dot: Edge = { p: [z, z, z, z], line: true };
    return [{ pairs: edges(r.c).map((e): [Edge, Edge, boolean] => a ? [e, dot, false] : [dot, e, false]), grow: a ? 0 as const : 1 as const, wide: r.x1 - r.x0 }]; });
  return [...two, ...lone];
}
/** Where both outlines go on smoothly, the one between them does too: the two handles at that place share one direction. A straight piece keeps its own. */
function smooth(E: Edge[], on: boolean[]) {
  E.forEach((e, i) => {
    const f = E[(i + 1) % E.length]; if (!on[i] || e.line && f.line) return; const q = e.p[3], l = hyp(q[0] - e.p[2][0], q[1] - e.p[2][1]), k = hyp(f.p[1][0] - q[0], f.p[1][1] - q[1]); if (l < 0.5 || k < 0.5) return;
    const a = way(e.p, true), b = way(f.p, false), d = less(b - a); if (Math.abs(d) > 1) return; const w = e.line ? a : f.line ? b : a + d * k / (l + k);
    e.p[2] = [q[0] - Math.cos(w) * l, q[1] - Math.sin(w) * l]; f.p[1] = [q[0] + Math.cos(w) * k, q[1] + Math.sin(w) * k];
  });
  return E;
}
/** Without the pieces that are shorter than `short` units: they print nothing, and `union` cannot follow them. */
export function tidy(E: Edge[], short = 2.5): Edge[] {
  const out: Edge[] = []; for (const { p, line } of E) { const l = out.at(-1); if (l && hyp(p[3][0] - l.p[3][0], p[3][1] - l.p[3][1]) < short) { const [x, y] = [p[3][0] - l.p[3][0], p[3][1] - l.p[3][1]]; l.p = [l.p[0], l.p[1], [l.p[2][0] + x, l.p[2][1] + y], p[3]]; } else out.push({ p: [l?.p[3] ?? p[0], p[1], p[2], p[3]], line }); }
  return out.length > 2 ? out : E;
}
/** The drawing between A (0) and B (1). A ring that is under 8 units wide is not there yet. */
export const between = (m: Match, t: number): Contour[] => m.filter(({ grow, wide }) => grow === undefined || (grow ? t : 1 - t) * wide! > 8).map(({ pairs, grow }) => contourOf(tidy(smooth(
  pairs.map(([a, b]) => ({ line: grow !== undefined ? (grow ? b : a).line : a.line && b.line, p: a.p.map((q, i) => mix(q, b.p[i], t)) as Bend })), pairs.map(p => p[2])))));
