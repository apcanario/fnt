// Spacing and kerning of the letters by rules: space() -> {left, right, kern}. Figures and signs: spacing-table.ts.
// No code from another tool. The numbers in P were fitted on measures of open fonts; no table of a font is in here.
//
// The idea, in three steps:
// 1. LEVEL. The space that a straight wall gets on each side follows from the counter of n, the stem, the x-height and the serifs.
// 2. SIDES. Each side of a letter is compared with a straight wall. A side that goes back from its outermost point
//    gets less space. "How far back" is a soft minimum of the depth over the height, at a small and a large scale.
// 3. PAIRS. The same measure for two letters side by side. A part of what the two sides do not explain is the kerning.
/** The left and the right edge of the ink of a letter at each height, and its exact box. */
export interface Profile { L: number[]; R: number[]; y0: number; step: number; min: number; max: number; bot: number; top: number }
type Profiles = Record<string, Profile>;
export interface Measures { xh: number; cap: number; stem: number; counter: number; serif: number }
type Level = { low: number; cap: number };
export interface SpaceOptions { xh: number; cap: number; minGap: number; track: number }

const P = {
  g: [15, 60], w: [0.3, 0.7],      // the two scales (units at x-height 500) and their weights; the weights add up to 1
  slope: 1,                        // ink reaches this far up and down: depth per unit of height
  rhoExt: 0.35,                    // rows above or below the zone of a glyph count this much
  wall: 0.43,                      // and the wall that a side is compared with is this thin there
  level: { k: 0.7155, a: 0.473, b: 0.37, c: -0.068, s: 0.238 }, cap: { a: 1.138, s: 0.109 },
  kern: { gain: 0.5, from: 6, full: 14 },  // kerning takes this part; below `from` units none, above `full` all of it
  word: [0.286, 0.247, 144],       // word space = a counter + b stem + c
};
const isLow = (c: string) => c.length === 1 && c >= 'a' && c <= 'z', isCap = (c: string) => c.length === 1 && c >= 'A' && c <= 'Z';
// depth of each row behind the outermost point of that side, with the reach of the ink up and down
function sides(pr: Profile, slope: number) {
  const n = pr.L.length, l = new Float64Array(n), r = new Float64Array(n); let a = Infinity, b = -Infinity, lo = n, hi = -1;
  for (let i = 0; i < n; i++) if (pr.L[i] < Infinity) { a = Math.min(a, pr.L[i]); b = Math.max(b, pr.R[i]); lo = Math.min(lo, i); hi = i; }
  if (pr.min <= a) a = pr.min; if (pr.max >= b) b = pr.max;
  for (let i = 0; i < n; i++) { l[i] = pr.L[i] < Infinity ? pr.L[i] - a : Infinity; r[i] = pr.R[i] > -Infinity ? b - pr.R[i] : Infinity; }
  for (const q of [l, r]) { for (let i = 1; i < n; i++) q[i] = Math.min(q[i], q[i - 1] + slope); for (let i = n - 2; i >= 0; i--) q[i] = Math.min(q[i], q[i + 1] + slope); }
  return { l, r, lo, hi, min: a, max: b };
}
// font measures from the profiles: stem and counter of n, serif length 
function measure(prof: Profiles, xh: number, cap: number): Measures {
  const any = Object.values(prof)[0], row = (y: number) => Math.max(0, Math.min(any.L.length - 1, Math.round((y - any.y0) / any.step - 0.5)));
  const wid = (c: string, y: number) => prof[c] && prof[c].L[row(y)] < Infinity ? prof[c].R[row(y)] - prof[c].L[row(y)] : null;
  const ext = (c: string) => { let a = Infinity, b = -Infinity; for (let i = 0; i < prof[c].L.length; i++) if (prof[c].L[i] < Infinity) { a = Math.min(a, prof[c].L[i]); b = Math.max(b, prof[c].R[i]); } return [Math.min(a, prof[c].min), Math.max(b, prof[c].max)]; };
  let stem = wid('l', xh * 0.5) ?? wid('i', xh * 0.5); const nw = wid('n', xh * 0.45);
  if (nw != null) { if (stem == null || stem > nw * 0.45) stem = nw * 0.2; const [a, b] = ext('n'), i = row(xh * 0.45); return { xh, cap, stem, counter: nw - 2 * stem, serif: Math.max(0, (prof.n.L[i] - a + b - prof.n.R[i]) / 2) }; }
  return { xh, cap, stem: stem ?? xh * 0.17, counter: xh * 0.5, serif: 0 };
}
// the level: the space that a straight wall gets on each side, for small letters and for capitals
function level(m: Measures): Level {
  const L = P.level, low = L.k * Math.max(20, m.counter) ** L.a * m.xh ** L.b * Math.max(8, m.stem) ** L.c * Math.exp(L.s * m.serif / m.xh);
  return { low, cap: P.cap.a * low + P.cap.s * m.serif };
}
export function space(names: string[], prof: Profiles, o: SpaceOptions) {
  const p = P, any = prof[names[0]], y0 = any.y0, step = any.step, n = any.L.length, xh = o.xh, cap = o.cap, sc = xh / 500;
  const S: Record<string, ReturnType<typeof sides>> = {}, E: Record<string, Record<'l' | 'r', Float64Array[]>> = {}, Z: Record<string, [number, number]> = {}, rho: Record<string, Float64Array> = {}, val: Record<string, { l: number; r: number; nz: number }> = {}, left: Record<string, number> = {}, right: Record<string, number> = {}, kern: Record<string, number> = {}, g = p.g.map(v => v * sc), slope = p.slope * step, ng = g.length;
  // the zone of a glyph: small letters baseline to x-height, capitals baseline to cap height.
  // rho: how much a row counts: 1 in the zone, less above and below it. A row that the zone cuts counts in part, so nothing jumps.
  const zone = (c: string): [number, number] => isLow(c) ? [0, xh] : [0, cap];
  const sum = (a: Float64Array, b: Float64Array | null, wt: Float64Array) => { let s = 0; if (b) for (let i = 0; i < n; i++) s += wt[i] * a[i] * b[i]; else for (let i = 0; i < n; i++) s += wt[i] * a[i]; return s; };
  for (const c of names) {
    const s = S[c] = sides(prof[c], slope), z = Z[c] = zone(c), r = rho[c] = new Float64Array(n), sw = new Float64Array(n), nz = Math.max(0.5, (z[1] - z[0]) / step);
    for (let i = 0; i < n; i++) { const a = y0 + i * step, inz = Math.max(0, Math.min(1, (Math.min(z[1], a + step) - Math.max(z[0], a)) / step)); r[i] = inz + (1 - inz) * p.rhoExt; sw[i] = inz + (1 - inz) * p.rhoExt * p.wall; }
    E[c] = { l: g.map(gk => s.l.map(v => Math.exp(-v / gk))), r: g.map(gk => s.r.map(v => Math.exp(-v / gk))) };
    // a side against a wall. The wall is full in the zone and thin outside it (most neighbours have no ink there).
    const v = val[c] = { l: 0, r: 0, nz }; for (let k = 0; k < ng; k++) { v.l += p.w[k] * g[k] * Math.log(Math.max(sum(E[c].l[k], null, sw) / nz, 1e-5)); v.r += p.w[k] * g[k] * Math.log(Math.max(sum(E[c].r[k], null, sw) / nz, 1e-5)); }
  }
  // level: from the measures; one constant for small letters and one for capitals. track: the Spacing slider, units for each pair.
  const m = measure(prof, xh, cap), lv = level(m), track = o.track;
  const K = (c: string) => (isCap(c) ? lv.cap : lv.low) + track / 2;
  for (const c of names) { left[c] = K(c) + val[c].l; right[c] = K(c) + val[c].r; }
  // kerning: the same measure for the pair, on the rows where the two letters face each other.
  // It takes a part (gain) of what the two sides do not explain, and never lets the letters come nearer than minGap.
  const kp = p.kern, minGap = o.minGap, wt = new Float64Array(n), t1 = kp.from * sc, t2 = kp.full * sc;
  for (const a of names) for (const b of names) {
    const ra = rho[a], rb = rho[b], nz = Math.min(val[a].nz, val[b].nz); for (let i = 0; i < n; i++) wt[i] = ra[i] > rb[i] ? ra[i] : rb[i];
    let k = -val[a].r - val[b].l; for (let j = 0; j < ng; j++) k += p.w[j] * g[j] * Math.log(Math.max(sum(E[a].r[j], E[b].l[j], wt) / nz, 1e-5));
    k *= kp.gain; const t = Math.max(0, Math.min(1, (Math.abs(k) - t1) / (t2 - t1))); k *= t * t * (3 - 2 * t);
    let near = Infinity; const A = S[a].r, B = S[b].l; for (let i = 0; i < n; i++) if (A[i] + B[i] < near) near = A[i] + B[i];
    const base = right[a] + left[b]; if (base + k + near < minGap) k = minGap - near - base;
    if (Math.abs(k) >= 1) kern[a + ' ' + b] = k;
  }
  // the word space: designers keep it near a quarter of the em; it follows the counter and the stem a little
  const word = (p.word[0] * m.counter + p.word[1] * m.stem + p.word[2]) + track;
  return { left, right, kern, word };
}
