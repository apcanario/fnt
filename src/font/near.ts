// For the tests: how near two letters come, on outlines read here and not with the code of the spacing.
import type { Contour, Setting } from '../engine/types.ts';
import { place, type BuildOptions } from './build.ts';

// the edges of the ink every 5 units of height, counted here and not with the code of the spacing
export function edges(cs: Contour[]) {
  const L = new Float64Array(600).fill(1e9), R = new Float64Array(600).fill(-1e9); // row i is the height (i - 200) * 5
  const line = (x0: number, y0: number, x1: number, y1: number) => { for (let i = Math.ceil(Math.min(y0, y1) / 5); i * 5 < Math.max(y0, y1); i++) { const x = x0 + (i * 5 - y0) * (x1 - x0) / (y1 - y0), k = i + 200; if (x < L[k]) L[k] = x; if (x > R[k]) R[k] = x; } };
  for (const c of cs) {
    let { x, y } = c;
    for (const s of c.segs) {
      if (s[0] === 'L') { line(x, y, s[1], s[2]); [, x, y] = s; continue; }
      const [, a, b, d, e, X, Y] = s, x0 = x, y0 = y; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t, nx = u ** 3 * x0 + 3 * u * u * t * a + 3 * u * t * t * d + t ** 3 * X, ny = u ** 3 * y0 + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * Y; line(x, y, nx, ny); x = nx; y = ny; }
    }
  }
  const lo = L.findIndex(x => x < 1e9), hi = L.findLastIndex(x => x < 1e9); return { L, R, lo, hi, foot: (lo - 200) * 5, head: (hi - 200) * 5 };
}

/** The white between two letters at the height where they are nearest; far apart when no height has both. kern: the kerning of a pair, from the rule when it is not given. */
export function whites(s: Setting, o: BuildOptions = {}, kern?: (a: string, b: string) => number) {
  const p = place(s, o), { M, pairs, list } = p, rule = new Map(pairs.map(([a, b, k]) => [a + b, k])), E = Object.fromEntries(list.map(c => [c, edges(M[c].contours)]));
  const between = (a: string, b: string) => M[a].adv - M[a].lsb + M[b].lsb + (kern ? kern(a, b) : rule.get(a + b) ?? 0);
  return { ...p, E, rule,
    white: (a: string, b: string) => { const A = E[a], B = E[b]; let gap = 1e9; for (let i = Math.max(A.lo, B.lo); i <= Math.min(A.hi, B.hi); i++) if (B.L[i] - A.R[i] < gap) gap = B.L[i] - A.R[i]; return gap + between(a, b); },
    /** the mean white between the two on the heights from `from` to `to` */
    mean: (a: string, b: string, from: number, to: number) => { let t = 0, n = 0; for (let i = from / 5 + 200; i <= to / 5 + 200; i++) { t += E[b].L[i] - E[a].R[i]; n++; } return t / n + between(a, b); } };
}

/** A font file without its kerning, as one row of bytes: two settings with the same letters, widths and lines give the same row. */
export function noKerning(f: Uint8Array): Uint8Array<ArrayBuffer> {
  const d = new DataView(f.buffer, f.byteOffset), out: number[] = [];
  for (let i = 0; i < d.getUint16(4); i++) { const p = 12 + 16 * i, tag = String.fromCharCode(...f.subarray(p, p + 4)), t = f.slice(d.getUint32(p + 8), d.getUint32(p + 8) + d.getUint32(p + 12)); if (tag === 'GPOS') continue; if (tag === 'head') t.fill(0, 8, 12); /* the sum over the whole file */ for (const v of t) out.push(v); }
  return new Uint8Array(out);
}
