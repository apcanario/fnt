// Spacing of figures and signs, and the Spacing slider. The place of a sign comes from the shape of its two sides;
// pairs that touch get apart. Own rule, no code from another tool. The letters: spacing.ts.
import type { Contour, Plan } from './types.ts';

// left and right: a part of the basic space
const SIDE: Record<string, [number, number]> = {
  '.': [0.75, 0.75], ',': [0.75, 0.75], ':': [0.95, 0.95], ';': [0.95, 0.95], '!': [1.1, 1.1], '?': [0.6, 0.6],
  '-': [0.6, 0.6], '\u2013': [0.3, 0.3], '\u2014': [0.1, 0.1], '(': [0.7, 0.5], ')': [0.5, 0.7], '/': [0.2, 0.2],
  "'": [0.8, 0.8], '"': [0.8, 0.8], '\u2018': [0.6, 0.6], '\u2019': [0.6, 0.6], '\u201C': [0.6, 0.6], '\u201D': [0.6, 0.6] };
const isFigure = (c: string) => c >= '0' && c <= '9';
export const isLetter = (c: string) => /[a-z]/i.test(c);
function basic(g: Plan) { return ((0.545 - 0.045 * g.geo) * g.cN + 0.1 * g.V) / 2; }
/** The white at the left and at the right of a figure or a sign that is w wide. All figures but 1 get the same width. */
export function sides(ch: string, g: Plan, w: number): [number, number] {
  const S = basic(g), T = trackOf(g) / 2;
  if (isFigure(ch)) { // 1 is narrower when it is slim; the white over its flag counts too
    const side = (1.16 * S + 14) * g.cap / 690 + 0.25 * g.sL, full = 2 * g.V * (1.05 - 0.07 * g.hv) * g.ck + g.cF + side, adv = ch === '1' ? Math.min(full, w + side + (g.z >= 0.5 ? 0 : 24)) : full, tail = ch === '1' ? (g.z < 0.5 ? 0 : 0.1) * side : 0;
    return [(adv - w) / 2 + T, (adv - w) / 2 + T - tail];
  }
  const [l, r] = SIDE[ch]; return [l * S + T, r * S + T];
}
export const trackOf = (g: Plan) => { const n = 2 * basic(g); return g.track < 0 ? g.track * 0.45 * n : g.track * 0.9 * n; };
export const wordSpace = (g: Plan) => Math.max(182 + 0.22 * g.cN + trackOf(g), 90);

const Y0 = -524, Y1 = 1312, ST = 28, N = Math.ceil((Y1 - Y0) / ST);
export interface Edges { L: Float32Array; R: Float32Array }
export interface Placed { adv: number; lsb: number; e: Edges }
export function edges(cs: Contour[]): Edges { // left and right edge of the ink in each band of height
  const L = new Float32Array(N).fill(1e5), R = new Float32Array(N).fill(-1e5);
  const seg = (x0: number, y0: number, x1: number, y1: number) => { if (y0 > y1) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; } const a = Math.max(0, Math.floor((y0 - Y0) / ST)), b = Math.min(N - 1, Math.floor((y1 - Y0) / ST)); for (let i = a; i <= b; i++) { const p = Math.max(y0, Y0 + i * ST), q = Math.min(y1, Y0 + (i + 1) * ST), d = y1 - y0 || 1, u = x0 + (x1 - x0) * (p - y0) / d, v = x0 + (x1 - x0) * (q - y0) / d; L[i] = Math.min(L[i], u, v); R[i] = Math.max(R[i], u, v); } };
  for (const c of cs) { let x = c.x, y = c.y; for (const s of c.segs) { if (s[0] === 'L') seg(x, y, s[1], s[2]); else { let px = x, py = y; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, k = 3 * u * t * t, d = t * t * t, qx = a * x + b * s[1] + k * s[3] + d * s[5], qy = a * y + b * s[2] + k * s[4] + d * s[6]; seg(px, py, qx, qy); px = qx; py = qy; } } [x, y] = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]; } }
  return { L, R };
}
export function nearest(A: Placed, B: Placed) { let m = 1e5; for (let i = 0; i < N; i++) { if (A.e.R[i] < -9e4) continue; const r = A.adv - A.lsb - A.e.R[i]; for (let j = Math.max(0, i - 1); j <= Math.min(N - 1, i + 1); j++) if (B.e.L[j] < 9e4) m = Math.min(m, r + B.e.L[j] + B.lsb); } return m; }
/** Kerning of each pair with a figure or a sign: a full stop goes under an open letter, and nothing touches. Two letters: spacing.ts. */
export function kern(glyphs: Record<string, Placed>, g: Plan): [string, string, number][] {
  const names = Object.keys(glyphs), S = basic(g), gap = Math.max(14, Math.min(46, Math.max(S * 0.62, g.V * 0.27))) + Math.min(0, trackOf(g)), out: [string, string, number][] = [];
  for (const a of names) for (const b of names) {
    if (isFigure(a) && isFigure(b) || isLetter(a) && isLetter(b)) continue;
    let k = '.,'.includes(b) ? -S * ('rf'.includes(a) ? 0.8 : 'vwyTVWYPF'.includes(a) ? 1.4 : 0) : 0;
    if (Math.abs(k) < 7) k = 0; const m = nearest(glyphs[a], glyphs[b]) + k; if (m < gap) k += gap - m; if (Math.abs(k) >= 4) out.push([a, b, Math.round(k)]);
  }
  return out;
}
