// The letters, drawn by rules. Units: 1/1000 of the font size, small letters are 500 high.
// Each letter is a set of closed outlines that may overlap (fill: nonzero). A contour is {x, y, segs};
// a seg is ['L', x, y] or ['C', x1, y1, x2, y2, x, y]. Outer and inner edge are drawn on their own:
// so a curve can be thin at a join, and a counter can be squarer than the outside.
import type { Contour, Curve, Letter, Plan, Point, Seg, Values } from './types.ts';

/** Which letters these are. The page and the copied result name it, so that marks are never read against other letters. Each swap sets it. */
export const VERSION = '9';

const rad = (d: number) => d * Math.PI / 180, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ramp = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cos = (a: number) => Math.cos(rad(a)), sin = (a: number) => Math.sin(rad(a));

// direction of a curve that starts level at (x0, y0) and ends at (x, y); f: where the tangents meet, as a part of the way. 0.55 is a circle
const tang = (x0: number, y0: number, x: number, y: number, f = 0.58) => Math.atan2(y - y0, (x - x0) * (1 - f)) * 180 / Math.PI;

class Path { // a pen that remembers its direction; angles in degrees, 0 = right, 90 = up
  x: number; y: number; x0: number; y0: number; a: number; k: number; segs: Seg[] = []; crown?: number; apart?: Apart; // crown, apart: see even()
  constructor(x: number, y: number, a: number, k: number) { this.x0 = this.x = x; this.y0 = this.y = y; this.a = a; this.k = k; }
  L(x: number, y: number) { if (Math.hypot(x - this.x, y - this.y) > 0.01) { this.a = Math.atan2(y - this.y, x - this.x) * 180 / Math.PI; this.segs.push(['L', x, y]); this.x = x; this.y = y; } return this; }
  dir(a: number) { this.a = a; return this; }
  H(p: number, x: number, y: number, a: number, q: number) { const v = [cos(a), sin(a)]; return this.S([this.x + cos(this.a) * p, this.y + sin(this.a) * p], [x - v[0] * q, y - v[1] * q], [x, y], a); } // handles as lengths
  S(c: Point, d: Point, e: Point, a?: number) { // the points as they are
    const X = e[0] - this.x, Y = e[1] - this.y, off = (p: Point) => Math.abs((p[0] - this.x) * Y - (p[1] - this.y) * X) / Math.max(1, Math.hypot(X, Y)); if (off(c) < 0.05 && off(d) < 0.05) return this.L(...e);
    this.segs.push(['C', ...c, ...d, ...e]); this.x = e[0]; this.y = e[1]; this.a = a ?? Math.atan2(e[1] - d[1], e[0] - d[0]) * 180 / Math.PI; return this;
  }
  shut(e: End) { return this.S(e.cap[0], e.cap[1], e.cap[2]).S(e.cap[3], e.cap[4], e.o); } // along the end of a stroke, from the inner edge to the outer edge
  over(e: End) { return this.S(e.cap[4], e.cap[3], e.cap[2]).S(e.cap[1], e.cap[0], e.i).dir(e.ai + 180); } // and back
  // a curve that arrives with direction a; the handles go k of the way to the place where the two tangents meet
  C(x: number, y: number, a: number, k = this.k, k2 = k) {
    const u = [cos(this.a), sin(this.a)], v = [cos(a), sin(a)], dx = x - this.x, dy = y - this.y, D = Math.hypot(dx, dy), det = u[0] * v[1] - u[1] * v[0];
    let p = (dx * v[1] - dy * v[0]) / det, q = (u[0] * dy - u[1] * dx) / det;
    if (!(Math.abs(det) > 0.03 && p > 0 && p < 1.4 * D)) p = 0.62 * D;
    if (!(Math.abs(det) > 0.03 && q > 0 && q < 1.4 * D)) q = 0.62 * D;
    const th = Math.abs(((a - this.a) % 360 + 540) % 360 - 180), z = th < 8 || th > 150 ? 1.19 : 4 / 3 * Math.tan(rad(th / 4)) / Math.tan(rad(th / 2)) / 0.5523; const sq = ramp(th, 20, 60), of = (q: number) => Math.min(0.92, (q > 0.5523 && th >= 8 ? lerp(0.5523, q, sq) : q) * z); k = of(k); k2 = of(k2); // a short arc needs longer handles, and it stays a part of a circle: only a whole quarter can be squarer
    this.segs.push(['C', this.x + u[0] * p * k, this.y + u[1] * p * k, x - v[0] * q * k2, y - v[1] * q * k2, x, y]);
    this.x = x; this.y = y; this.a = a; return this;
  }
}
// Two curve pieces that meet at a highest, lowest or outermost place bend equally there: the place glides along its own tangent until the curvature
// is the same on both sides. crown: longer handles at the tops and bottoms, so that the top is the flattest place of the arc and never a point
type Apart = [number, number, number]; // for s and S: each side by its own length; [low, high, part]: inside these lines only a part of it
function even(c: Contour, crown = 1, apart?: Apart): Contour {
  const n = c.segs.length, G = c.segs, end = last(G[n - 1]), closed = Math.hypot(end[0] - c.x, end[1] - c.y) < 0.01;
  for (let i = 0; i < n; i++) {
    const a = G[i], b = G[(i + 1) % n]; if (a[0] !== 'C' || b[0] !== 'C' || i === n - 1 && !closed) continue;
    const p: Point = [a[5], a[6]], a0: Point = i ? last(G[i - 1]) : [c.x, c.y], a1: Point = [a[1], a[2]], b0: Point = [b[3], b[4]], b1: Point = [b[5], b[6]];
    for (const [t, m] of [[0, 1], [1, 0]] as const) { // t: along the tangent; m: across it
      const A: Point = [a[3], a[4]], B: Point = [b[1], b[2]], h1 = p[t] - A[t], h2 = B[t] - p[t], l1 = Math.abs(p[t] - a0[t]), l2 = Math.abs(b1[t] - p[t]);
      if (Math.abs(p[m] - A[m]) > 0.035 * Math.abs(h1) || Math.abs(p[m] - B[m]) > 0.035 * Math.abs(h2) || h1 * h2 <= 0) continue;
      if (Math.min(l1, l2) < 24 || Math.max(l1, l2) > 5 * Math.min(l1, l2)) continue; // not at the round corners of an end
      const d1 = Math.abs(a1[m] - p[m]), d2 = Math.abs(b0[m] - p[m]); if (d1 < 1 || d2 < 1 || (a1[m] - p[m]) * (b0[m] - p[m]) < 0) continue;
      const r = clamp(Math.sqrt(d1 / d2), 0.4, 2.5), x = A[t] + (B[t] - A[t]) * r / (1 + r); if (t) a[6] = x; else a[5] = x; if (i === n - 1) c[t ? 'y' : 'x'] = x;
      if (!t && crown !== 1) { // both sides by the same part, so that they still bend equally; less beside a short arc
        const turn = (u: number, w: number) => ramp(Math.atan2(Math.abs(u), Math.abs(w)) * 180 / Math.PI, 30, 75), ta = turn(a1[1] - a0[1], a1[0] - a0[0]), tb = turn(b0[1] - b1[1], b0[0] - b1[0]);
        const f = (q: number, o: number, t: number) => { const k = 1 + (crown - 1) * (apart ? t * (p[1] > apart[0] + 1 && p[1] < apart[1] - 1 ? apart[2] : 1) : (ta + tb) / 2); return x + Math.sign(q - x) * Math.min(Math.abs(q - x) * k, 0.9 * Math.max(Math.abs(o - x), Math.abs(q - x) / 0.9)); };
        a[3] = f(A[0], a[1], ta); b[1] = f(B[0], b[3], tb); }
      break;
    }
  }
  return c;
}
const area2 = (c: Contour) => { let s = 0, x = c.x, y = c.y; for (const [, ...g] of c.segs) for (let i = 0; i < g.length; i += 2) { s += x * g[i + 1] - g[i] * y; x = g[i]; y = g[i + 1]; } return s; };
const last = (s: Seg): Point => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]];
// each point of an outline goes to another place
const moved = (c: Contour, fx: (x: number) => number, fy: (y: number) => number): Contour => ({ x: fx(c.x), y: fy(c.y), segs: c.segs.map(s => s[0] === 'L' ? ['L', fx(s[1]), fy(s[2])] : ['C', fx(s[1]), fy(s[2]), fx(s[3]), fy(s[4]), fx(s[5]), fy(s[6])]) });
function reverse(c: Contour): Contour {
  const P: Point[] = [[c.x, c.y], ...c.segs.map(last)], segs: Seg[] = [], end = P[P.length - 1];
  for (let i = c.segs.length - 1; i >= 0; i--) { const s = c.segs[i], e = P[i]; segs.push(s[0] === 'L' ? ['L', ...e] : ['C', s[3], s[4], s[1], s[2], ...e]); }
  return { x: end[0], y: end[1], segs };
}

// The values that all letters share. They depend on the sliders only, so they are worked out one time.
export interface Shape extends Plan {
  old: number; od: number;              // from slab to book serif; how near to the old kind of it
  ct: number; hv: number; z: number;    // contrast: 0 is equal strokes; how heavy, and how far the serifs have grown in: 0 to 1
  nar: number; gw: number;              // how narrow; how wide for a circle
  k: number; ki: number; k0: number;    // roundness, outside and inside
  cO: number; cF: number; nW: number;   // counter of o and of the figures, width of n
  cH: number; cz: number; Hw: number; oC: number; cs: number; // capitals: counter and width of H, the others, O against H, their serifs
  th: number; J: number; jk: number;    // how thick the level strokes are; the thin place at a join, and how thick it is
  eased?: boolean;                      // the level strokes of a black a, e, s are already thinner
  plain?: number;                       // 1: the a of æ, without its foot
  ck: number; Ub: number;               // how much thicker the strokes of the capitals are; the level strokes of 2, 5, 7
  Vd: number; thin: number; TD0: number; VD: number; TD: number; // slanted strokes, thick and thin
  sBx: number; lng: number; cup: number; // a serif: its curve, how long against the stem, how hollow
  ue: number; tm: number;               // the foot of c and e; the least thickness of an end
}
export function plan(p: Values): Shape {
  const { V, U, wd, form, sL } = p, g = { ...p } as Shape, cv = p.curve, R = U / V, fat = V - 85, dark = V / 500 - 0.17; g.xh = 500;
  g.ct = 1 - R; g.os = 10 + 3 * g.ct;                   // contrast: 0 is equal strokes
  g.z = Math.min(1, sL / 34);                           // the end parts of curves grow in with the first part of Serifs
  g.old = ramp(cv, 0.08, 0.6) * g.z;                    // 0: slab, square serifs; 1: book serif, with a curve, a slope and drops
  g.od = g.old * ramp(g.ct, 0.4, 0.62) * (1 - 0.6 * ramp(g.ct, 0.74, 0.9));   // the old kind of book serif: the forms of a pen, between low contrast and hairlines
  g.geo = 1 - ramp(form, 0, 0.35); g.hv = ramp(V, 95, 165); const { geo, z, old, hv } = g, nar = clamp((1 - wd) / 0.36, 0, 1); g.nar = nar; // geo: how near to true circles; hv: how heavy
  g.cap = 675 + 48 * geo + z * (18 + 12 * old); g.asc = 710 + 38 * geo + z * (18 + 58 * old); g.desc = -(203 + 30 * geo + z * (14 + 28 * old) + 14 * hv);
  const h = g.h, e = h.x; g.em = e > 0 ? 1 - 0.13 * e : 1 - 0.32 * e; // the x-height stays 500 here; the em gets smaller or larger around it
  g.asc = Math.max(590, 575 + U, 545 + V * 0.62, g.asc * g.em * (1 + (h.a > 0 ? 0.24 : 0.15) * h.a)); g.cap = Math.max(560, g.cap * g.em * (1 + 0.13 * h.c)); g.desc *= g.em * (1 + (h.d > 0 ? 0.5 : 0.36) * h.d); g.line = [Math.max(g.asc * 1.28, g.cap * 1.1), g.desc * 1.37];
  if (z) { const lo = z * (1 - ramp(V, 55, 105)), low1 = (v: number) => v - 500 * 0.1 * lo; g.asc = Math.max(590, 575 + U, low1(g.asc)); g.cap = Math.max(560, low1(g.cap) - 500 * 0.02 * z); g.desc += 500 * 0.035 * z; g.line = [Math.max(g.asc * 1.28, g.cap * 1.1), g.desc * 1.37]; }
  g.k = lerp(0.5523, 0.6, form); g.ki = lerp(g.k, lerp(0.5523, 0.625, form), ramp(U, 12, 28)); // roundness, outside and inside; a hairline has the same curve on both sides
  g.ck = (g.cap / (690 * (1 + 0.04 * geo))) ** 0.4;        // tall capitals beside small letters need a little more stroke
  // the white: a heavier stroke takes its room from the inside, 1.2 units for each unit; a narrow letter loses white, not stroke
  const low = Math.max(44, 0.36 * V), soft = (a: number, lo: number) => { const d = a - lo; return lo + (d + Math.sqrt(d * d + (0.4 * lo) ** 2)) / 2; };
  g.k0 = (1 - ramp(form, 0, 0.15)) * (1 - nar) * (1 - 0.6 * z); g.cN = soft((250 + 22 * geo - 22 * g.k0 - 4 * z) * wd - 1.2 * fat, low); const gw = geo * (1 - nar) * (1 - 0.35 * z); g.gw = gw; // a narrow letter cannot be a circle, so it does not get the width of one
  g.cO = g.cN * (1.19 + 0.06 * gw + 0.21 * g.k0 * (1 - 0.6 * ramp(V, 90, 150)) + z * (0.05 * old - 0.02) - 0.06 * nar); g.nW = 2 * V + g.cN;
  g.Vo = V * (1.01 + 0.04 * z + 0.264 * clamp(0.9 - R, 0, 0.55)) * (1 - 0.03 * hv); g.Vc = V * (1.02 + 0.25 * clamp(0.9 - R, 0, 0.35) + 0.02 * z) * g.ck; g.Uc = U * 1.03 * g.ck; // round side; capital stem
  g.cH = soft((g.cap * 0.777 - 174) * wd ** (wd > 1 ? 0.72 : 1 - 0.48 * z) * (1 - 0.1 * nar * (1 - 0.7 * z)) * (1 - z * (0.04 + 0.05 * ramp(V, 85, 135))) - 1.2 * fat, low * 1.1); g.cF = soft((g.cap * 0.705 - 172 - (34 * ramp(V, 40, 90) - 24 * ramp(V, 95, 135)) * z) * wd ** (wd > 1 ? 0.52 : 1 - 0.35 * z) - 1.3 * fat, low); const h1 = g.cH; const slim = z * (1 - 0.75 * ramp(V, 95, 135)) * (1 - 0.6 * nar); g.cH *= 1.03 + 0.06 * z; g.cH *= 1 - 0.14 * slim; g.cz = (2 * g.Vc + h1) / (2 * g.Vc + g.cH / (1 - 0.14 * slim)) * (1 + 0.025 * (1 - z)) * (1 + 0.035 * slim); g.Hw = 2 * g.Vc + g.cH; g.cs = sL ? Math.max(0.6, Math.min(1.2 + 0.2 * g.od, (g.cH - 34) / (2 * sL))) : 1; // cz: the other capitals do not get wider with H
  g.oC = 1.14 + 0.18 * gw + z * (0.05 + 0.08 * old) - 0.43 * dark - 0.09 * nar * (1 - 2 * z); g.oC *= g.cz * Math.max(1, wd) ** 0.26; const cs = h.w; g.oC = cs < 0 ? lerp(g.oC, 1.03, -0.75 * cs) : lerp(g.oC, Math.max(g.oC, (g.cap * wd + 24) / g.Hw), 0.9 * cs * (1 - 0.5 * nar)); // width of O against H; Capital widths: even to old
  g.th = ramp(U, 10, 48); g.J = Math.max(Math.min(U, 15), Math.min(U * 0.97, V * (0.1 + 0.72 * R) * (1 - 0.9 * dark))); // thin place at a join
  g.Vd = V * (lerp(0.98, 0.95, ramp(V, 60, 170)) + 0.05 * z * old * (1 - 0.5 * ramp(V, 85, 135))) * (1 + 0.07 * ramp(g.ct, 0.55, 0.85)) * (1 + 0.05 * z * ramp(g.ct, 0.35, 0.5) * (1 - ramp(g.ct, 0.6, 0.8))); g.thin = Math.min(g.Vd * 0.98, U * lerp(1.1, lerp(1.4, 1.15, z), ramp(g.ct, 0.55, 0.85)));      // thick and thin slanted stroke
  g.TD0 = lerp(U, g.Vd, (0.5 + 0.2 * hv) * (1 - 0.6 * z) * (1 - lerp(0.8, 1, z) * ramp(g.ct, lerp(0.45, 0.35, z), lerp(0.85, 0.7, z)))); g.thin = Math.max(g.thin, g.TD0); if (z) g.thin = Math.min(g.Vd * 0.98, g.thin * (1 + 0.14 * z * ramp(V, 50, 90) * ramp(g.ct, 0.3, 0.55))); g.VD = g.Vc * lerp(0.965, 0.99, z) * (1 + 0.04 * hv); g.TD = Math.min(g.VD, Math.max(g.thin * 1.04 * g.ck, lerp(g.Uc, g.VD, 0.75 * (1 - 0.6 * z) * (1 - lerp(0.8, 1, z) * ramp(g.ct, lerp(0.45, 0.35, z), lerp(0.85, 0.7, z))))));
  g.sT = clamp(U * lerp(0.45, 1.25, p.thick), 10, 120) * Math.min(1, sL / 22); g.sBy = ramp(cv, 0.08, 0.7) * Math.min(80, sL * 1.12) * lerp(0.55, 0.9, ramp(g.ct, 0.3, 0.65)); g.sBx = lerp(0.12, 0.97, ramp(cv, 0, 0.7));
  g.lng = z * ramp(sL, 0.8 * V, 2.4 * V);               // serifs long against the stem: slanted letters give back what the serifs add
  g.jk = lerp(lerp(2.2, 1.5, z), lerp(1.12, 1, z), ramp(V, 90, 160));                // how thick a join is
  g.ue = Math.min(V * lerp(0.95, 0.8, z), U * (1 + 0.4 * old * ramp(g.ct, 0.1, 0.4) + (0.05 + 0.06 * form) * (1 - z) * (1 - hv))); // book serif: c and e are thicker at the foot than at the top
  g.Ub = Math.max(g.Uc, lerp(g.Uc, V * lerp(0.66, 0.42, ramp(g.ct, 0.5, 0.85)), z));   // with serifs the level strokes of 2, 5 and 7 are thicker than a hairline
  g.cup = 0;                                            // hollow feet look bent on a screen
  g.tm = Math.max(U, V * 0.46);                         // the least thickness of an end: it does not fall with the hairline
  return g;
}

type End = { o: Point; i: Point; ao: number; ai: number; cap: Point[]; pts?: Point[] }; // the end of a stroke, see "ends of open curves". pts: a square end, from o to i
type Stem = { v?: number; fl?: number; fr?: number; hl?: number; hr?: number; flag?: boolean; full?: boolean };
type EndPlace = { u: number; v: number; x: number; y: number; xc?: number; lim?: number; mid?: number; kind?: 'post' | 'arm' | 'pen' | 'fig' | 'none' };
type ArmPlace = { plain?: number; fall?: number; r?: number; bh?: number; far?: number; turned?: number; floor?: number; hang?: number };

export function draw(ch: string, g: Shape): Letter {
  if (g.V > 130 && 'aes'.includes(ch) && !g.eased) { const k = 1 - 0.17 * ramp(g.V, 130, 195) * ramp(g.U, 80, 130); g = { ...g, U: g.U * k, ue: g.ue * k, eased: true }; } // black: three level strokes need room
  const lng = g.lng, { V, U, wd, form, sL, xh, cap, asc, desc, os, ct, old, od, z, hv, th, geo, nar, k, ki, cN, cO, nW, Hw, Vo, J, Vc, Uc, Vd, thin, sT, ap, tm, cup } = g;
  const out: Contour[] = [], P = (x: number, y: number, a = 0, kk = k) => new Path(x, y, a, kk);
  const crown = 1.035 + (1 - geo) * (0.05 - 0.035 * old * (1 - ramp(ct, 0.6, 0.85)));
  const add = (q: Path, hole = false) => { if (Math.hypot(q.x - q.x0, q.y - q.y0) > 0.01) q.L(q.x0, q.y0); const c = even({ x: q.x0, y: q.y0, segs: q.segs }, q.crown ?? crown, q.apart); out.push((area2(c) > 0) === !hole ? c : reverse(c)); };
  // hairlines: the inner edge has other places for its handles than the outer edge, so the two could cross, and the letter had a gap. in: a curve inside, [contour, number]; ex: the one outside it. Both give way until the stroke has the thickness t at its thinnest place: the outer one gets a little fuller, the inner one a little flatter
  const apart = ([c, i]: [Contour, number], [o, j]: [Contour, number], t: number) => { const from = (c: Contour, i: number): Point => i ? last(c.segs[i - 1]) : [c.x, c.y], run = (c: Contour, i: number) => { const q = from(c, i), s = c.segs[i] as Curve, P: Point[] = []; for (let n = 1; n < 20; n++) { const t = n / 20, u = 1 - t; const at = (k: 0 | 1) => u * u * u * q[k] + 3 * u * u * t * (s[1 + k] as number) + 3 * u * t * t * (s[3 + k] as number) + t * t * t * (s[5 + k] as number); P.push([at(0), at(1)]); } return P; }, set = (c: Contour, i: number, h: Curve, f: number) => { const q = from(c, i), [, , , , , x, y] = c.segs[i] as Curve; c.segs[i] = ['C', q[0] + (h[1] - q[0]) * f, q[1] + (h[2] - q[1]) * f, x + (h[3] - x) * f, y + (h[4] - y) * f, x, y]; }, a = [...c.segs[i]] as Curve, b = [...o.segs[j]] as Curve;
    for (let n = 1; n <= 14; n++) { const A = run(c, i), B = run(o, j); let m = 1e9; for (const p of A.slice(2, -2)) for (let k = 1; k < B.length; k++) { const [q, r] = [B[k - 1], B[k]], x = r[0] - q[0], y = r[1] - q[1], e = clamp(((p[0] - q[0]) * x + (p[1] - q[1]) * y) / (x * x + y * y || 1), 0, 1), d = Math.hypot(q[0] + x * e - p[0], q[1] + y * e - p[1]) * (x * (p[1] - q[1]) - y * (p[0] - q[0]) < 0 ? -1 : 1); if (Math.abs(d) < Math.abs(m)) m = d; } if (m >= t) return; set(c, i, a, 1 - 0.018 * n); set(o, j, b, 1 + 0.018 * n); } };
  const curveTo = (c: Contour, f: (a: Point, b: Point) => boolean) => c.segs.findIndex((s, i) => s[0] === 'C' && f(i ? last(c.segs[i - 1]) : [c.x, c.y], last(s)));
  const poly = (...pts: Point[]) => { const q = P(...pts[0]); for (const t of pts.slice(1)) q.L(...t); add(q); };
  const rect = (x0: number, y0: number, x1: number, y1: number) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const mirror = (fn: () => void, w: number) => { const n = out.length; fn(); for (let i = n; i < out.length; i++) out[i] = reverse(moved(out[i], x => w - x, y => y)); };
  const mirror1 = (on: boolean, c: number, fn: () => void) => on ? mirror(fn, 2 * c) : fn(); // the mirror line is at c
  const shift = (c: Contour, dx: number, dy: number) => moved(c, x => x + dx, y => y + dy);
  const small = (x: number, y: number, a: number, b: number, v: number, u: number) => { for (const [p, q, hole] of [[0, 0, false], [v, u, true]] as const) add(P(x + a - p, y + b / 2, 90).C(x + a / 2, y + b - q, 180).C(x + p, y + b / 2, 270).C(x + a / 2, y + q, 0).C(x + a - p, y + b / 2, 90), hole); }; // a small bowl
  // a line of a pen through places [x, y, direction, thickness]; without a thickness it is v on an upright and u on a level part
  const pen = (K: [number, number, number, number?][], v: number, u: number) => { const L = K.map(([x, y, d, t]) => ({ x, y, d, t: t ?? Math.hypot(v * sin(d), u * cos(d)) })), at = (k: { x: number; y: number; d: number }, e: number): Point => [k.x - sin(k.d) * e, k.y + cos(k.d) * e], q = P(...at(L[0], L[0].t / 2), L[0].d); for (const k of L.slice(1)) q.C(...at(k, k.t / 2), k.d, 0.58); const z0 = L.at(-1)!; q.L(...at(z0, -z0.t / 2)).dir(z0.d + 180); for (const k of L.slice(0, -1).reverse()) q.C(...at(k, -k.t / 2), k.d + 180, 0.58); add(q); };
  const turn = (fn: () => void, w: number, h: number) => { const n = out.length; fn(); for (let i = n; i < out.length; i++) out[i] = moved(out[i], x => w - x, y => h - y); };

  // ---- serifs ----
  // half a serif from the edge of a stem at x (going to it from the tip); s: -1 left, +1 right; up: +1 foot, -1 head
  let kH = 1, kF = 1; // the inner serifs of the stem of K
  let hollow = false; // only a foot with a serif on both sides is hollow: a bar on the same line would show a step
  const tip = (q: Path, x: number, y: number, L: number, s: number, up: number, outwards: boolean) => { // adds the points of one side, stem to tip (outwards) or tip to stem
    if (L < 0.5) return q.L(x, y); if (g.sBy < 0.5) { const X = x + s * L, t = y + sT * up; return outwards ? q.L(x, t).L(X, t).L(X, y) : q.L(X, y).L(X, t).L(x, t); } const bx = lerp(L * g.sBx, L, old), by = g.sBy, X = x + s * L, t = sT * (1 - 0.18 * old) * up, sg = 9 * old * up, kb = lerp(0.55, 0.64, old);
    if (outwards) { q.L(x, y + t + by * up).dir(-90 * up).C(x + s * bx, y + t, s > 0 ? -sg : 180 + sg, kb); return q.L(X, y + t).L(X, y); }
    if (hollow && cup > 0.5 && q.y === y && Math.abs(X - q.x) > 2 * L) { const D = X - q.x; q.segs.push(['C', q.x + D * 0.3, y + cup * 1.3 * up, X - D * 0.3, y + cup * 1.3 * up, X, y]); q.x = X; q.y = y; } // the hollow foot
    q.L(X, y).L(X, y + t).L(x + s * bx, y + t).dir(s > 0 ? 180 - sg : sg); return q.C(x, y + t + by * up, 90 * up, kb);
  };
  // a stem with its serifs: fl, fr at the foot, hl, hr at the head (parts of sL). flag: the head slopes as in a book serif
  const stem = (x: number, y0: number, y1: number, o: Stem = {}) => {
    const v = o.v ?? V, { fl = 0, fr = 0, hl = 0, hr = 0, flag = false } = o, q = P(x, (y0 + y1) / 2);
    hollow = !!(fl && fr && !o.full); fl ? tip(q, x, y0, fl * sL, -1, 1, true) : q.L(x, y0); fr ? tip(q, x + v, y0, fr * sL, 1, 1, false) : q.L(x + v, y0);
    hollow = false; if (flag && sL > 0) {
      const L = sL * lerp(1, 0.9, old) * hl, slab1 = ramp(sT / V, 0.3, 0.55) * ramp(U / V, 0.55, 0.75), inc = ramp(old, 0.12, 0.5) * (1 - 0.9 * slab1), d = inc * (L + v) * 0.27 * (1 - 0.35 * ramp(V, 85, 135)), e = inc * 7, room = y1 > xh + 20 ? y1 - d - xh - os : 1e4, t = Math.min(sT * (1 - 0.1 * old), Math.max(8, room * 0.55)), bx = lerp(L * g.sBx, L, old), by = Math.min(g.sBy * 1.15, Math.max(0, room - t - 10)); // inc: the slope of the head; a serif that is nearly flat is flat
      q.L(x + v, y1 + e * z).L(x - L, y1 - d).L(x - L, y1 - d - t).L(x - bx, y1 - d - t).dir(-4 * old); by > 0.5 ? q.C(x, y1 - d - t - by, -90, lerp(0.55, 0.64, old)) : q.L(x, y1 - d - t);
    } else { hr ? tip(q, x + v, y1, hr * sL, 1, -1, true) : q.L(x + v, y1); hl ? tip(q, x, y1, hl * sL, -1, -1, false) : q.L(x, y1); }
    add(q);
  };
  const FLAG: Stem = { hl: 1, flag: true };

  // ---- curves ----
  const kv = (kk: number, a: number, b: number) => kk + 0.1 * Math.max(ramp(b / a, 1.15, 2), nar), tight = (c: number) => clamp(1 - c / 230, 0, 1) * hv; // tall and narrow: straighter sides
  // a white that is much taller than it is wide gets straight sides and round corners (the outside too): half the length of the straight part
  const upright = (a: number, b: number) => { const s = ramp(b / a, 1.3, 2.5) * Math.max(0, b / 2 - 0.62 * a); return s < 2 ? 0 : s; }, so = ramp(U / V, 0.3, 0.8); // so: with high contrast the outside stays round, and only the white is straight
  const full = ramp(U / V, 0.4, 0.75) * (1 - 0.35 * old); // how much a white is a whole round next to a stem
  const fine = 0.7 * ramp(ct, 0.5, 0.72) * (1 - hv); // thin joins: the white runs along the stem, without a corner in the middle
  const curve = (p: Path, a: number[]) => a.map((t): Point => { const [, ...s] = p.segs[0], u = 1 - t, m = [p.x0, p.y0, ...s], b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [b[0] * m[0] + b[1] * m[2] + b[2] * m[4] + b[3] * m[6], b[0] * m[1] + b[1] * m[3] + b[2] * m[5] + b[3] * m[7]]; }), T21 = [...Array(21)].map((_, i) => i / 20);
  // how far the white may run along the stem: the thin join between it and the outer edge keeps its ink
  const joined = (outer: Path, inner: (f: number) => Path, need: number) => { let f = fine; const o = f > 0.05 ? curve(outer, T21) : []; for (; f > 0.05; f *= 0.6) { let ok = true; for (const [X, Y] of curve(inner(f), T21.slice(1, 16))) { const n = o.findIndex(q => q[0] >= X); if (n < 1) continue; const a = o[n - 1], b = o[n], y = a[1] + (b[1] - a[1]) * (X - a[0]) / Math.max(0.1, b[0] - a[0]); if (y - Y < need) { ok = false; break; } } if (ok) return f; } return 0; };
  const lean = 0.03 * old * ramp(ct, 0.05, 0.4) * ramp(U / (cO + 2 * V), 0.03, 0.08);        // book serif: the thin places of a round letter lean to the left
  const round = (x0: number, x1: number, y0: number, y1: number, v: number, u: number, o: { st?: number } = {}) => { // a closed bowl
    const m = (y0 + y1) / 2, c = (x0 + x1) / 2, st = upright(x1 - x0 - 2 * v, y1 - y0 - 2 * u) * (o.st ?? 1), one = (a: number, b: number, l: number, h: number, kk: number, hole = false, d = 0) => { const kt = kv(kk, b - a, h - l), s = hole ? st : st * so, e = d * (b - a), f = d * (h - l) * 0.5; add(P(b, m - f + s, 90, kk).C(c - e, h, 180, kt, kk).C(a, m + f + s, 270, kk, kt).L(a, m + f - s).C(c + e, l, 0, kt, kk).C(b, m - f - s, 90, kk, kt), hole); };
    one(x0, x1, y0, y1, k); one(x0 + v, x1 - v, y0 + u, y1 - u, ki, true, lean);
  };
  // where a curve goes into a stem it runs on in its own direction, a little way, so that nothing sticks out
  const into = (x: number, y: number, a: number, d: number): Point => { const k = Math.tan(rad(a)), e = Math.min(d, 26 / Math.max(0.1, Math.abs(k))); return [x - e, y - e * k]; };
  // an arch from a stem with its right edge at x, over a counter c, down to a stem of its own
  const arch = (x: number, c: number, o: { v?: number; y0?: number; foot?: boolean; fl?: number; fr?: number; from?: boolean } = {}) => {
    const v = o.v ?? V, h = xh, u = Math.min(V * 0.82, U * (lerp(1.03 + 0.05 * form, 0.98, z) + 0.34 * z * ramp(U / V, 0.18, 0.4) * ramp(ct, 0.1, 0.35))), xr = x + c + v, si = tight(c), nt = (lerp(0.155, 0.18, form) * xh + old * 6) * (1 - 0.5 * si), yo = h - nt, yi = yo - Math.max((J * g.jk * lerp(1.65, 1.4, form) + 14) * (1 - 0.3 * si), 26 + 24 * ct * hv, 0.8 * J / Math.max(lerp(0.4, 0.62 + 0.3 * si, ramp(J, 20, 50)), cos(tang(x + (c + v) * 0.47, h + os, x, yo) + 180))), kj = kv(ki, c, (h - xh * 0.55) * 1.3), kf = lerp(0.88, 0.92, form), top = h + os, y0 = o.y0 ?? 0, ys = h - lerp(0.43, 0.39, form) * Math.min(xh, (c + v) * 1.25 + 45), ysi = ys - 4 - 18 * hv;
    const xo = x + (c + v) * (lerp(0.485, 0.46, form) + 0.1 * od), xi = lerp(xo - u * 0.3, x + c * 0.5, th), ti = Math.min(top - u, yo + (top - yo) * Math.sqrt(1 - Math.min(0.99, (xo - xi) / (xo - x)) ** 2) - u * 0.8), ao = tang(xo, top, x, yo) + 180, ai = tang(xi, ti, x, yi, lerp(0.62, kf, th) * (1 - 0.3 * si)) + 180, dv = v * 0.2, tu = full * (1 - si * 0.6) * (1 - nar * (1 - ramp(V, 35, 80))), iy = lerp(yi, lerp(Math.min(yi, ysi + 8), ysi + 8, geo * 0.55), tu), ix = lerp(xi, x + c * 0.5, tu * 0.7) + c * (1 - geo) * lerp(0.025, 0.06, z), ia = lerp(ai, 90, Math.max(tu, joined(P(x, yo, ao).C(xo, top, 0), f => P(x, iy, lerp(ai, 90, f)).C(ix, ti, 0, kj, ki), u * 0.95))), q = P(x, yo, ao).C(xo, top, 0).C(xr, ys, -90); q.crown = crown + 0.22 * geo + 0.05;
    if (o.foot) { tip(q, xr, 0, sL * (o.fr ?? 1), 1, 1, true); hollow = true; tip(q, x + c, 0, sL * (o.fl ?? 1), -1, 1, false); hollow = false; } else q.L(xr, y0).L(x + c, y0);
    q.L(x + c, ysi).dir(90).C(ix, ti, 180, kj, ki).C(x, iy, ia + 180, ki, kj);
    if (o.from) { // the second bow of m comes out of the first one: go back along the outer edge until it is inside the first bow
      const a = 0.54 * (c + v), t = Math.tan(rad(ao)), over = (d: number) => yo - d * t - ys - (top - ys) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d / a)) ** 2)); let d = 0; while (d < a && over(d) > -u * 0.25) d += 2; const yb = Math.min(ys, yi, yo - d * t) - 10; q.L(x, yb).L(x - 0.45 * v, yb).L(x - d, yo - d * t); }
    else q.L(...into(x, iy, Math.min(ia, 84), dv)).L(...into(x, yo, ao, v * 0.6)); add(q); return xr;
  };
  // a bowl that hangs on a stem with its right edge at x (mirror it for d, q, g, a)
  let bowlNt = 0; // where the last bowl left its stem
  const bowl = (x: number, c: number, o: { top?: boolean; foot?: boolean; low?: number; corner?: number } = {}) => {
    const h = xh, v = Vo, xr = x + c + v, m = h / 2, T = h + os, B = -os, ax = v + c * lerp(0.52, 0.505, geo), cx = xr - ax, G = geo * 0.85 * (1 - 0.8 * ramp(wd, 1.15, 1.6)) * (1 - ramp(hv, 0.1, 0.8)) * (1 - 0.8 * nar);
    const cut = (rx: number, ry: number) => { const q = Math.max(-0.98, (x - cx) / rx), r = Math.sqrt(1 - q * q); return [m + ry * r, Math.atan(-ry * q / rx / r) * 180 / Math.PI]; }, [co, ca] = cut(ax, T - m), [ci, cb] = cut(ax - v, T - U - m); // where the two circles meet the stem
    const si = tight(c), nt = lerp((lerp(0.155, 0.185, form) * xh + old * 6) * (1 - 0.5 * si), Math.max(h - co, xh * 0.16 * (1 - 0.5 * si)), G), gap = Math.max(lerp((J * g.jk * lerp(1.7, 1.5, form) + 20) * (1 - 0.3 * si), (co - ci) * 0.9 + J * 0.4 * (1 - hv), G), 26 + 24 * ct * hv, 0.8 * J / Math.max(lerp(0.4, 0.62 + 0.3 * si, ramp(J, 20, 50)), cos(tang(x + (c + v) * 0.405, T, x, h - nt) + 180))), ko = kv(k, c + 2 * v, h), kj = kv(ki, c, h - 2 * U), st = upright(c, h - 2 * U), xt = lerp(x + (c + v) * 0.405, cx, G), xi = lerp(lerp(xt - U * 0.2, x + c * 0.5, th), cx, G), dT = Math.max(0, T - U - (h - nt + (T - h + nt) * Math.sqrt(1 - Math.min(0.99, Math.max(0, xt - xi) / (xt - x)) ** 2) - U * 0.8)) * (1 - G); // dT: the inner edge stays under the outer one
    bowlNt = nt;
    const a = lerp(tang(xt, T, x, h - nt) + 180, lerp(ca, tang(xt, T, x, h - nt, 0.63) + 180, geo), G), ai = lerp(tang(xi, T - U - dT, x, h - nt - gap, lerp(0.62, lerp(0.88, 0.93, form), th) * (1 - 0.3 * si)) + 180, cb, G);
    const ex = 0.32 * V * old * (1 - hv) * ramp(ct, 0.05, 0.3), eT = o.top ? ex : 0, eB = o.foot ? ex : 0, tu = full * (1 - si * 0.6), iy = lerp(h - nt - gap, m + (T - U - m) * lerp(0.1, 0.3, old), tu), ix = lerp(xi, x + c * 0.5, tu), ia = lerp(ai, 90, Math.max(tu, joined(P(x, h - nt, a).C(xt, T, 0), f => P(x, iy, lerp(ai, 90, f)).C(ix, T - U - dT, 0, kj, ki), U * 0.95)));
    const yl = o.low ? Math.min(h - iy + eB, Math.max(o.low, B + U + dT + 12)) : h - iy + eB; // low: how high the lower join goes
    const q = P(x, h - nt, a).C(xt, T, 0).C(xr, m + st * so, 270, k, ko).L(xr, m - st * so).C(xt, B, 180, ko, k); if (o.corner) q.C(x - V, o.corner, tang(xt, B, x - V, o.corner, 0.45)).L(x - V, yl + V * 0.2 + 8).L(x - V * 0.25, yl + V * 0.2); /* the foot of b: the bowl goes on under the stem */ else q.C(x, nt, 180 - a).L(x - V * 0.25, nt + V * 0.2).L(x - V * 0.25, yl + V * 0.2);
    q.L(x, yl).dir(o.low ? -Math.atan2(yl - B - U - dT, (ix - x) * 0.36) * 180 / Math.PI : -ia)
      .C(ix, B + U + dT, 0, kj, ki).C(xr - v, m - st, 90, ki, kj).L(xr - v, m + st).C(ix, T - U - dT, 180, kj, ki).C(x, iy - eT, 180 + ia, ki, kj).L(x - V * 0.25, iy - eT - V * 0.2).L(x - V * 0.25, h - nt - V * 0.2); q.crown = crown + 0.13 * geo; add(q); return xr;
  };
  // ---- ends of open curves ----
  // an end: o on the outer edge, i on the inner edge, ao and ai the direction of the stroke there (going to the end), cap: the way from i to o in two curves.
  // All ends are made for a stroke that comes from a level top, goes to the right and turns down; flipY, turn180 and M make the other ones.
  // The cut of a free end (slider End cut): 0 is square to the curve, -1 level, 1 upright. a: the direction of the stroke there.
  // The result is how far the inner corner goes on (over 0) or stays back (under 0) along the stroke, for half of a stroke of 1; the outer corner does the opposite
  const cutQ = g.bends ? 0 : g.cutQ, /* rests with Smooth to square */ skew = (a: number) => { const m = cutQ < 0 || 'aces\u00e6\u0153'.includes(ch) ? 56 - 16 * ramp(ct, 0.25, 0.55) : 42, /* steeper than this, the ends of capitals and figures become spikes */ to = cutQ < 0 ? Math.atan2(cos(a), sin(a) - 1e-6) * 180 / Math.PI : -a, k = cutQ < 0 ? (to > 90 ? to - 180 : to < -90 ? to + 180 : to) : to; return Math.abs(cutQ) < 0.01 ? 0 : Math.tan(rad(clamp(Math.abs(cutQ) * k, -m, m))); };
  const end = (o: Point, ao: number, i: Point, ai: number, m = mix(i, o, 0.5)): End => ({ o, ao, i, ai, cap: [mix(i, m, 1 / 3), mix(i, m, 2 / 3), m, mix(m, o, 1 / 3), mix(m, o, 2 / 3), o] });
  const mixE = (a: End, b: End, t: number): End => t < 0.001 ? a : ({ o: mix(a.o, b.o, t), i: mix(a.i, b.i, t), ao: lerp(a.ao, b.ao, t), ai: lerp(a.ai, b.ai, t), cap: a.cap.map((p, n) => mix(p, b.cap[n], t)) });
  const mapE = (e: End, f: (p: Point) => Point, d: (a: number) => number): End => ({ o: f(e.o), i: f(e.i), ao: d(e.ao), ai: d(e.ai), cap: e.cap.map(f) }), flipY = (e: End, h: number) => mapE(e, ([x, y]) => [x, h - y], a => -a), half = (e: End, w: number, h: number) => mapE(e, ([x, y]) => [w - x, h - y], a => a + 180), M = (e: End, w: number) => mapE(e, ([x, y]) => [w - x, y], a => 180 - a);
  const shut = (q: Path, e: End) => q.shut(e), over = (q: Path, e: End) => q.over(e);
  // the drop: the inner edge goes on into the round without a neck. (xe, yc): its outer side
  const drop = (xc: number, T: number, xe: number, yc: number, r: number, f = 0.95): End => { r = Math.max(6, Math.min(r, (xe - xc) / 2.1)); const e = teardrop(xc, T, xe, yc, r, f), s = 0.95 * ramp(ct, 0.53, 0.65); if (s < 0.01) return e;
    const tx = clamp((xe - r * 1.25 - xc) / (xe - xc), 0, 0.98), yo = T - (T - yc) * (1 - Math.sqrt(1 - tx * tx)), a = Math.max(lerp(128, 104, di), 180 - Math.asin(clamp((yo - U * 1.1 - yc) / r, 0.35, 0.97)) * 180 / Math.PI), // the hairline keeps its thickness up to the ball
      h = 4 / 3 * Math.tan(rad((270 - a) / 4)) * r, X = xe - r, i: Point = [X + r * cos(a), yc + r * sin(a)]; return mixE(e, { o: e.o, ao: e.ao, i, ai: clamp(tang(xc, T - U, ...i, 0.8), -76, -12), cap: [[i[0] - h * sin(a), i[1] + h * cos(a)], [X - h, yc - r], [X, yc - r], [X + r * 0.55, yc - r], [xe, yc - r * 0.55], [xe, yc]] }, s); };
  const teardrop = (xc: number, T: number, xe: number, yc: number, r: number, f = 0.95): End => { const i: Point = [xe - r * 1.92, yc + r * 0.3], ai = clamp(tang(xc, T - U, ...i, 0.7), -76, -30), b: Point = [xe - r * 0.98, yc - r], q = 0.56, o: Point = [xe, yc]; return { o, ao: Math.max(-90, tang(xc, T, xe, yc, f)), i, ai, cap: [[i[0] + cos(ai) * r * 0.72, i[1] + sin(ai) * r * 0.72], [b[0] - r * q, b[1]], b, [b[0] + r * q, b[1]], [xe, yc - r * (1 - q) - r * 0.02], o] }; };
  // the upright serif of C, S, s: the thin stroke ends in a small post that hangs down. bh: its height
  const post = (xc: number, T: number, X: number, yt: number, bh: number) => { const tb = Math.max(9, lerp(sT, Math.max(sT, V * 0.24), old)), s = 5 * old * (1 - ramp(old, 0.2, 0.7)); return end([X, yt], tang(xc, T, X, yt, 0.6), [X + s - tb, yt - bh], Math.max(lerp(-86, -72, old), tang(xc, T - U, X + s - tb, yt - bh, 0.8)), [X + s, yt - bh]); };
  const di = z * ramp(ct, 0.5, 0.74), mw = ramp(V, 60, 175), LB = (a: number, b: number) => lerp(a, b, mw); // LB(light, black): a number of the two drawn masters
  const dz = Math.max(ramp(old, 0.3, 0.7) * ramp(ct, 0.27, 0.42), z * ramp(ct, 0.5, 0.62)); // how much of a drop: book serifs with some contrast, and also flat thin serifs with a high contrast; with even strokes a, f and y end in a cut, as s, C and G do
  const rd = Math.max(V * 0.55, U * 0.66) + 9 * (1 - ramp(V, 40, 90)) * ramp(V, 12, 30); // size of the drop
  // Aperture: 0.5 is the drawn place; 0 brings the end to `lim`, the nearest place that stays open; 1 opens it wide. y in units
  const aq = Math.max(ap, 0.3 * hv * ramp(ct, 0.6, 0.9)); // black with thin strokes: the end is thicker than the room below it, so it stays higher
  const slide = (y: number, lim: number, wide: number) => aq < 0.5 ? lerp(y > lim === wide > lim ? lim : y, y, aq * 2) : lerp(y, wide, aq * 2 - 1);
  // the end at the upper right of c, C, s, S (and of a, 2, 3 by M). kind: 'post', 'drop', 'pen' (a cut across a stroke that gets a little thicker) or 'none'. mid: middle of the bow
  const bowEnd = (w: number, h: number, { u, v, x, y, xc = w * 0.53, lim = h * 0.6, mid = h / 2, kind = 'post' }: EndPlace) => {
    const T = h + os, ry = T - mid, f = (q: number, s = 0) => clamp(1 / (1 + Math.max(0, q - mid) / (ry - s)) + 0.015, 0.55, 0.86 + 0.1 * nar), e = (q: number) => Math.sqrt(Math.max(0, 1 - ((q - mid) / ry) ** 2)), t = Math.max(lerp(u, v, 0.42), v * 0.46);
    const y0 = h * (y - 0.035 * nar), a0 = tang(xc, T, x, y0, f(y0)), k0 = skew(a0) * t / 2, hang = Math.max(t * cos(a0) - k0 * sin(a0), k0 * sin(a0), 0), Y = slide(Math.min(h * 0.87, y0 + Math.max(0, cutQ) * (('cC'.includes(ch) ? 0.085 : 0.05) * h + 0.12 * t)), lim + hang, h * lerp(0.88, 0.85, form)), x1 = Math.min(x + (w - xc) * (e(Y) - e(y0)), Math.max(x, w * 0.995)), a = tang(xc, T, x1, Y, f(Y)), thick = ch === 'e' ? Math.min(t, Math.max(t * 0.6, (Y - lim) / Math.max(0.3, cos(a)))) : t, /* black: the end of e may not touch its bar */ cutAt = (Y: number, a: number, t: number): { o: Point; ao: number; i: Point } => { const k = Math.min(skew(a) * t / 2, Math.max(0, (Y - cos(a) * t - lim - ('cC'.includes(ch) ? 0.12 : 0.045) * h * cutQ) / Math.max(0.2, -sin(a)))), yo = Math.min(T - 8, Y - k * sin(a)), xo = Math.min(x1 + (w - xc) * (e(yo) - e(Y)), Math.max(x1, w * 0.995)); return { o: [xo, yo], ao: k ? tang(xc, T, xo, yo, f(yo)) : a, i: [x1 + sin(a) * t + cos(a) * k, Y - cos(a) * t + sin(a) * k] }; }, sq = cutAt(Y, a, thick);
    const i: Point = [Math.max(sq.i[0], Math.min(xc + 0.35 * (x1 - xc), Math.max(xc + 6, x1 - 0.32 * v), x1 - 12)), Math.min(sq.i[1], T - u - 4)], sans = end(sq.o, sq.ao, i, tang(xc, T - u, ...i, clamp(f(i[1], u) - 0.02, 0.55, 0.84)));
    if (!z || kind === 'none') return sans;
    const cp = h > 600, top = h * 0.962, yt = Math.min(top, T - xh * (cp ? 0.12 : 0.085) * (1 + 0.75 * Math.max(di, 0.6 * ramp(old, 0.2, 0.7)))), bh = clamp(U + V * 0.6, h * (cp ? 0.19 : 0.215), h * (cp ? 0.22 : 0.25)) * (ch === 's' ? 1.3 : ch === 'S' ? 1.06 : 1), bt = Math.min(top - bh, yt - sT * 0.9 - xh * 0.07), bot = Math.max(slide(bt, Math.min(bt, lerp(bt, lim, 0.75)), bt + bh * 0.25), Math.min(lim, yt - Math.max(u + 12, bh * 0.4))), po = post(xc, T, x * lerp(0.985, 1, old), yt, yt - bot);
    if (kind === 'post') return mixE(sans, po, z);
    if (kind === 'pen') { const b = lerp(Math.max(u * lerp(0.95, 0.75, old), v * 0.36), Math.max(u * 1.05, v * 0.14), di), yb = slide(h * lerp(0.815, 0.75, di), lim + b * 0.7, h * 0.88), xb = Math.min(x + (w - xc) * (e(yb) - e(h * lerp(0.815, 0.75, di))), w * 0.995), an = tang(xc, T, xb, yb, f(yb)), kp = Math.min(skew(an) * b * 0.8, Math.max(0, yb - cos(an) * b - lim) / Math.max(0.2, -sin(an))), pi: Point = [Math.max(xb + sin(an + 6) * b + cos(an) * kp, Math.min(xb - 6, xc + 0.3 * (xb - xc))), yb - cos(an + 6) * b + sin(an) * kp]; return mixE(sans, end([xb, yb], an, pi, tang(xc, T - u, ...pi, clamp(f(pi[1], u), 0.55, 0.8))), z); }
    const r = Math.max(8, Math.min(rd, h * 0.135, (T - lim) * 0.42, (T - u - lim - 12) / 1.32)), yd = Math.min(h * 0.775, T - u - r * 0.85 - 8), yc = Math.max(lim + r, slide(yd, Math.min(yd, lim + r), Math.min(T - r * 1.15, T - u - r * 0.8))), dr = drop(xc, T, Math.min(w, x + w * 0.012), yc, r, clamp(f(yc) + 0.16, 0.7, 0.97));
    return kind === 'fig' ? mixE(sans, dr, dz) : mixE(mixE(sans, po, z), dr, dz);
  };
  const rise = (dx: number, dy: number) => clamp(Math.atan2(dy, dx) * 180 / Math.PI * 1.4, 42, 82); // the direction at the end of a tail that starts level
  const barb = (e: End, xc: number, T: number, h: number, u: number, f = (p: Point) => p) => { const hb = mw * (1 - di), k = z >= 0.5 ? Math.max(ramp(old, 0.2, 0.7) * 0.85 * ramp(ct, 0.25, 0.5), di) * (1 - 0.5 * hb) : 0; if (k < 0.3) return; // a low one is only a nick
    // a thin wedge from the arch up to the line, and a sharp white between them
    const [x, y] = e.o, n = Math.min(h * lerp(LB(0.1, 0.17), LB(0.115, 0.13), di) * (1 + 0.3 * hb), (x - xc) * 0.72), t = (x - n - xc) / (x - xc), ya = T - (T - y) * t * t - u * 0.55, top = lerp(y, h + os * 0.3, k), s = 0.5, yb = Math.max(e.i[1] + 2, Math.min(y - 2, ya - 6)), Q: Point[] = [[x + s, yb], [x + s, top], [x + s - Math.max(3, sT * 0.12, V * lerp(0.17, 0.12, mw) * (1 - di)), top], [x - n, ya]]; poly(...Q.map(f)); };
  // the end of a short arm: f, r, and by flipY and half also t, j, y, g. fall: how far it comes down; T: its highest place
  const armEnd = (xc: number, T: number, xe: number, u: number, { plain = 0, fall = 9, r = Math.min(rd, 62), bh = xh * 0.19, far = 1.45, turned = 0, floor = -1e4, hang = 0.5 }: ArmPlace = {}) => {
    bh = Math.max(bh, u + V * hang); bh = Math.min(bh, T - xh * 0.02 - floor); r = Math.min(r, (T - floor) * 0.36); // floor: the end stays above it
    const big = turned > 0; turned = big ? (cutQ < 0 ? 1 : 1 - cutQ) : 1 - Math.abs(cutQ); /* a short arm runs nearly level, so both sides of the slider bring the upright cut; the tail of g (big) can also be cut level */ const t = Math.max(u, tm), a = tang(xc, T, xe, T - fall, lerp(0.5, 0.64, turned)), kb = big && cutQ < 0 ? Math.min(0.26 * t, -cutQ * t * cos(a) / Math.max(0.35, -sin(a))) : 0; if (!big) turned = Math.max(turned, 1 - 36 / Math.max(1, Math.abs(a))); /* a steep end cut upright is a splinter */ const i: Point = [Math.max(xe + sin(a) * t * turned - cos(a) * kb, xc + (g.bends ? 0.4 : 0.15) * (xe - xc)), T - fall - t * lerp(1, cos(a), turned) - sin(a) * kb], sans = end([xe, T - fall], a, i, tang(xc, T - u, ...i, lerp(0.5, 0.62, turned))); if (!z || plain && !dz) return sans;
    return mixE(plain ? sans : mixE(sans, post(xc, T, xe, T - xh * 0.02, bh), z), drop(xc, T, xe, Math.max(floor + r, T - Math.max(r * far * lerp(0.8, 1, di), u + r * lerp(0.62, 0.85, di) + 6)), r), dz);
  };
  // c, C, G, e: outer and inner edge with two ends
  const flatC = (1 - z) * (1 - geo) * (0.025 + 0.06 * nar); // C and G without serifs: flattest at the top and the bottom, most in narrow letters
  const open = (w: number, h: number, te: End, be: End, v: number, u: number, uf = u, st = upright(w - 2 * v, h + 2 * os - 2 * u)) => { // uf: thickness at the foot
    const T = h + os, B = -os, m = h * 0.5, xt = w * (0.53 + 0.02 * old), xb = w * 0.54, ko = kv(k, w, h + 2 * os), kj = kv(ki, w - 2 * v, h + 2 * os - 2 * u), e = lean * (w - 2 * v), cr = 'CG'.includes(ch) ? flatC : 0, kc = k + cr, ic = ki + cr;
    const q = P(...te.o, te.ao + 180).C(xt, T, 180, k, kc).C(0, m + st * so, 270, kc, ko).L(0, m - st * so).C(xb, B, 0, ko, kc).C(...be.o, be.ao, kc, k); if (be.pts) { for (const p of be.pts) q.L(...p); q.L(...be.i).dir(be.ai + 180); } else over(q, be);
    q.C(xb + e, B + uf, 180, ki, ic).C(v, m + e - st, 90, ic, kj).L(v, m + e + st).C(xt - e, T - u, 0, kj, ic).C(...te.i, te.ai, ic, ki); add(shut(q, te));
  };

  const sShape = (w: number, h: number, v0: number, u: number) => { // each edge of the spine is one curve from the left side to the right side; so the bows stay round and the spine flows
    const fineS = ramp(ct, 0.55, 0.8), T = h + os, B = -os, v = v0 * lerp(0.94, 0.88, ct) * (1 - 0.05 * hv) * (1 - 0.02 * z * (1 - ramp(ct, 0.3, 0.5))), sp = Math.min(v0 * (1 - 0.03 * z * ramp(V, 85, 135)) * (1 - 0.05 * z * (1 - ramp(ct, 0.3, 0.5))) * (lerp(lerp(0.93, 1.0, ct), 1.06, old) - 0.6 * (v0 / h - 0.17)), h * 0.29), xl = w * 0.035, xm = w * 0.5, H = h * 1.014, c = H / 2;
    const yl = c - sp / 2 + 0.52 * (T - c + sp / 2), yli = c + sp / 2 + 0.56 * (T - u - c - sp / 2), dx = w - v - xl, dy = yl + yli - H, slope = Math.tan(rad(lerp(lerp(17.5, 14.5, form), 23, old) + 3.2 * fineS * (1 - old))), pm = clamp(dy - dx * slope, dy * 0.42, dy * 0.84), a = Math.atan((dy - pm) / dx), d = 4 / 3 * ((sp - v * Math.sin(a)) / Math.cos(a) - (yli - yl)), p = pm + d / 2, q0 = Math.max(pm - d / 2, dy * 0.2);
    const lim = c + sp / 2 + 26, o = { u, v, y: lerp(0.815, 0.755, form) - 0.02 * hv, xc: xm, lim, mid: yl - h * 0.02 }, te = bowEnd(w, h, { ...o, x: w * lerp(0.972, 0.948, z) }), lr = bowEnd(w, h, { ...o, x: w * 0.985 }), le = half(lr, w, h), kn = kv(ki, w * 0.8, (T - yl) * 1.6); barb(te, xm, T, h, u); barb(lr, xm, T, h, u, ([x, y]) => [w - x, h - y]);
    const q = P(...te.o, te.ao + 180).C(xm, T, 180).C(xl, yl, 270).H(p, w - v, H - yli, 270, q0).C(xm, B + u, 180, kn, ki).C(...le.i, le.ai, ki);
    shut(q, le).dir(le.ao + 180).C(xm, B, 0).C(w, H - yl, 90).H(p, xl + v, yli, 90, q0).C(xm, T - u, 0, kn, ki).C(...te.i, te.ai, ki); q.apart = [B, T, 1 - 0.9 * fineS]; add(shut(q, te));
  };
  // a slanted stroke with straight ends; w0, w1: how wide it is on the level lines
  const across = (t: number, dx: number, dy: number) => t * Math.hypot(dx, dy) / Math.abs(dy);
  const bar4 = (x0: number, y0: number, x1: number, y1: number, w0: number, w1 = w0) => poly([x0, y0], [x0 + w0, y0], [x1 + w1, y1], [x1, y1]);
  // a serif on a slanted end: a flat part from xa to xb, with its two sides
  const inner = (a: number) => a / 2 - Math.max(16, 0.17 * a); // the room of an inner serif: a third of the white stays free
  const slab = (xa: number, xb: number, y: number, up: number, l: number, r: number, sl = 0, mL = 1e4, mR = 1e4) => { // sl: how far the stroke moves to the right for one unit into the letter; mL, mR: the most room at each side
    if (sL < 0.5) return; const meet = (W: number, away: number, m: number) => { if (away <= 0.02 * sT) return W; const e = Math.min(Math.max(W - away, 0.55 * sL), m - away); return e < 0.26 * sL ? Math.min(away, m) : away + e; }; // on the sharp side a serif stands out by two fifths of its length or more, or it ends on the stroke: no stub and no small pocket
    const L = meet(Math.min(Math.max(1, mL), Math.max(l * sL, 0.36 * sL - sl * sT)), -sl * sT, Math.max(1, mL)), R = meet(Math.min(Math.max(1, mR), Math.max(r * sL, 0.36 * sL + sl * sT)), sl * sT, Math.max(1, mR)), an = Math.atan2(up, sl) * 180 / Math.PI, bz = g.sBy || 1; xb -= 1.4; xa += 1.4;
    // the bracket of one side: how high it goes along the stroke. On the sharp side it is lower, so that it never turns back under the serif
    const high = (W: number, s: number) => { const away = sl * s, b = g.sBy * Math.min(1, W / 26); return away < 0.02 ? b : g.sBx * old * Math.max(0, Math.min(20, 0.45 * (W - away * sT))); }, bR = high(R, 1), bL = high(L, -1), at = (x: number, b: number): Point => [x + sl * (sT + b), y + (sT + b) * up], yt = y + sT * up, x1 = xb + sl * sT, x0 = xa + sl * sT;
    const flatR = Math.min(xb + R - 1, sl > 0.02 ? x1 + bR : xb + lerp(R * g.sBx * Math.min(1, bR / bz), R - 1, old)), flatL = Math.max(xa - L + 1, sl < -0.02 ? x0 - bL : xa - lerp(L * g.sBx * Math.min(1, bL / bz), L - 1, old)), kb = lerp(0.6, 0.64, old);
    const q = P(xa - 1.4 - L, y).L(xb + 1.4 + R, y); if (xb + R > x1 + 1) { q.L(xb + 1.4 + R, yt); if (bR > 0.5) q.L(flatR, yt).dir(180).C(...at(xb, bR), an, sl > 0.02 ? 0.55 : kb); else q.L(x1, yt); } else q.L(...at(xb, bR));
    q.L(...at(xa, bL)); if (xa - L < x0 - 1) { if (bL > 0.5) q.dir(an + 180).C(flatL, yt, 180, sl < -0.02 ? 0.55 : kb); q.L(xa - 1.4 - L, yt); } add(q); };
  // the upright serif at the end of a level stroke (z, T, E, L); y0 is the free end, y1 the edge of the stroke
  const beak = (x: number, y0: number, y1: number, s: number, u: number) => { if (sL < 0.5) return; const n = Math.max(sT * lerp(0.95, 1.15, old), 8), bx = Math.max(lerp(0, 0.75, old), 0.72 * di) * Math.abs(y0 - y1), d = Math.sign(y0 - y1), y2 = y1 - d * u * 0.9, q = P(x, y2).L(x + s * 3 * old, y0).L(x + s * 3 * old - s * n, y0); if (bx > 1) q.dir(-d * (90 + (bx > 0.3 * Math.abs(y0 - y1) ? 10 * s : 0))).C(x - s * (n + bx), y1, s > 0 ? 180 : 0, 0.62); else q.L(x - s * n, y1); q.L(x - s * (n + bx), y2); add(q); };

  const rnd = Math.max(dz, ramp(geo, 0.3, 0.9), ramp(z, 0.3, 0.8)); // dots: round or square
  const pts = g.point ?? 0, past = (h: number) => pts * h * (h > 600 ? 0.039 + 0.00022 * (V - 56) : 0.059 + 0.00053 * (V - 56)); // Sharp points: how far a point goes past the line
  let w = 0; const cs = g.h.w, cw = (f: number) => Hw * ('HNUMI'.includes(ch) ? 1 : g.cz) * (cs < 0 ? lerp(f, f > 1.15 ? f * 0.95 : clamp(f, 0.93, 1.02), -0.8 * cs) : f * (1 + cs * ('EFLSBPRKJ'.includes(ch) ? -0.2 : 'MW'.includes(ch) ? 0.05 : 0))), CS: Stem = { fl: 1, fr: 1, hl: 1, hr: 1 }, Vr = Vc * (lerp(1.045, 1.07, ct) + 0.07 * z * ramp(ct, 0.2, 0.6) * (1 - 0.5 * hv)), Ow = Hw * g.oC, ab = z ? Math.max(4, Math.min(sL * 1.35 + 30 * z, cap * 0.22, (cap * 0.48 - 1.6 * Uc - 34) / 1.1)) : 0, Vf = V * lerp(1.05 + 0.13 * z * (1 - ramp(V, 40, 95)), 0.98, hv) * g.ck, fw = 2 * Vf + g.cF, pd = Math.min((V * 1.06 + 22) * (1 - 0.17 * (1 - z) * ramp(ct, 0.45, 0.85)), xh * 0.4);
  // where the straight or round sides are, for the spacing: [left, right] shapes are set in spacing.mjs
  // ---- letters with a mark ----
  // Sizes, distances and thickness follow weight as in 260 open fonts, in parts of the x-height
  const nfd = ch.normalize('NFD');
  if (nfd.length === 2) {
    const b = nfd[0], mk = nfd.charCodeAt(1), big = b < 'a', d = draw(b === 'i' ? '\u0131' : b, g), s = V / xh, q = ramp(s, 0.08, 0.34), m = (lo: number, hi: number) => xh * lerp(lo, hi, q), nw = Math.min(1, wd ** 0.55) * (b === 'i' || b === 'I' ? 0.88 : 1), hs = big ? lerp(0.95, 0.86, z) : 1;
    out.push(...d.contours); w = d.width; const c = w * ((({ n: 0.52, c: 0.53, C: 0.53, E: 0.52, e: 0.51 }) as Record<string, number>)[b] ?? 0.5), top = (big ? cap : xh) + (b === 'A' ? past(cap) : 0), y = top + m(big ? 0.11 : 0.152, big ? 0.1 : 0.105), h = m(lerp(0.275, 0.3, z), lerp(0.35, 0.42, z)) * hs, t = V * lerp(1, 0.7, q);
    if (mk === 0x301 || mk === 0x300) mirror1(mk === 0x300, c, () => { // acute, and grave as its mirror: a wedge, thin at the foot
      const W = m(lerp(0.265, 0.3, z), lerp(0.5, 0.46, z)) * nw, x0 = c - W * 0.5 + (b === 'i' ? 0.1 : 0.14) * xh, a = across(t, W * 0.6, h), f = a * lerp(0.66, 0.38, z * ramp(ct, 0.15, 0.4)), k = a * lerp(1.08, 1.22, z), x1 = x0 + Math.max(W, k + 6); poly([x0, y], [x0 + f, y], [x1, y + h], [x1 - k, y + h]); });
    else if (mk === 0x302) { const W = m(0.49, 0.71) * nw, u = V * lerp(0.95, 0.63, q) * lerp(1, 0.9, ct); let a = u, k = 1; for (let i = 0; i < 6; i++) { k = h / ((W - a) / 2); a = u * Math.hypot(1, k) / k; } poly([c - W / 2, y], [c - W / 2 + a, y], [c, y + (W / 2 - a) * k * 0.98], [c + W / 2 - a, y], [c + W / 2, y], [c + a * 0.5, y + h], [c - a * 0.5, y + h]); }
    else if (mk === 0x303) { const W = m(0.5, 0.69) * nw / 2, H = m(0.175, 0.31), u = Math.max(Math.min(V * lerp(0.89, 0.63, q), H * 0.62), 8), A = (H - u) / 2, y0 = y + m(0.05, 0.015) + H / 2, F = 1.22 * Math.PI; // one even stroke along a sine; both edges are its parallels
      const edge = (e: number) => [-1, -0.7, -0.4, 0, 0.4, 0.7, 1].map(t => { const a = -A * Math.sin(F * t), b = -A * F * Math.cos(F * t), l = Math.hypot(W, b), k = Math.max(0.12, 1 - e * (W * A * F * F * Math.sin(F * t)) / l ** 3); return { t, x: c + W * t - b / l * e, y: y0 + a + W / l * e, dx: W * k, dy: b * k }; }), run = (o: Path, L: ReturnType<typeof edge>) => { for (let n = 1; n < L.length; n++) { const a = L[n - 1], b = L[n], h3 = (b.t - a.t) / 3; o.segs.push(['C', a.x + a.dx * h3, a.y + a.dy * h3, b.x - b.dx * h3, b.y - b.dy * h3, b.x, b.y]); o.x = b.x; o.y = b.y; } };
      const up = edge(u / 2), dn = edge(-u / 2).reverse(), o = P(up[0].x, up[0].y); run(o, up); o.L(dn[0].x, dn[0].y); run(o, dn); add(o); }
    else if (mk === 0x308) { const D = V * lerp(1.52, 0.93, q), sp = Math.max(m(0.41, 0.49) * nw, D * 1.22) / 2, yc = y + m(0.055, 0.015) + D / 2; for (const x of [c - sp, c + sp]) if (rnd > 0.02) dot(x, yc, D / 2, rnd); else rect(x - D / 2, yc - D / 2, x + D / 2, yc + D / 2); }
    else if (mk === 0x30a) { const R = m(0.36, 0.46) * hs / 2, u = Math.min(V * lerp(0.82, 0.47, q), R * 0.62), yc = y - 6 + R, ring = (rr: number, hole = false) => add(P(c + rr, yc, 90, 0.5523).C(c, yc + rr, 180).C(c - rr, yc, 270).C(c, yc - rr, 0).C(c + rr, yc, 90), hole); ring(R); ring(R - u, true); }
    else if (mk === 0x327) { const D = m(lerp(0.396, 0.41, z), lerp(0.44, 0.5, z)), yn = -os - (D - os) * 0.24, u = Math.min((D + yn - 16) / 1.75, Math.max(U * 0.7, V * lerp(0.82, 0.5, q) * lerp(1, 0.56, ct))), n = V * lerp(0.8, 0.52, q) * lerp(1, 0.62, ct) / 2, R = Math.max(m(0.15, 0.25), n + u * 0.75), ym = (yn - D) / 2; // a short neck and a small bow that opens to the left
      add(P(c - n, U * 0.3).L(c + n, U * 0.3).L(c + n * 0.9, yn + u * 0.1).dir(-8).C(c + R, ym, 270, 0.6).C(c - R * 0.35, -D, 180, 0.6).C(c - R * 1.06, -D + u * 0.1, 174, 0.6).L(c - R * 1.02, -D + u * lerp(1, 0.9, ramp(V, 40, 80))).dir(-5).C(c + R - Math.min(V * 0.85, R * 0.8), ym, 90, 0.62).C(c - n * 0.9, yn - u * 0.62, 176, 0.62)); }
    else return { contours: [], width: 0 };
    return { contours: out, width: w };
  }
  switch (ch) {
    case '\u0131': stem(0, 0, xh, { fl: 1, fr: 1, ...FLAG }); w = V; break; // i without its dot, for the letters with a mark
    case 'n': stem(0, 0, xh, { fl: 1, fr: 1, ...FLAG }); w = arch(V, cN, { foot: true }); break;
    case 'h': stem(0, 0, asc, { fl: 1, fr: 1, ...FLAG }); w = arch(V, cN, { foot: true }); break;
    case 'm': { const v = V * lerp(0.98, 0.93, ramp(V, 90, 170)), c = cN * lerp(0.93, 0.98, z) - nW * 0.04 * lng; stem(0, 0, xh, { v, fl: 1, fr: 0.8, ...FLAG }); const a = arch(v, c, { v, foot: true, fl: 0.8, fr: 0.8 }); w = arch(a, c, { v, foot: true, fl: 0.8, from: true }); break; }
    case 'u': { const c = cN * (0.99 + 0.08 * z); w = 2 * V + c; turn(() => arch(V, c, { y0: z * (24 + old * 30) }), w, xh); stem(w - V, 0, xh, { fr: 0.9, ...FLAG }); if (sL) stem(0, xh * 0.6, xh, FLAG); break; }
    case 'r': {
      stem(0, 0, xh, { fl: 1, fr: 1.1, ...FLAG }); w = Math.max(nW * (0.65 + 0.02 * geo + 0.05 * z + 0.03 * dz) + 0.12 * (V - 85) + 0.16 * z * (1 - dz) * Math.max(0, V - 90), V + 60); const c = w - V, nt = lerp(0.125, 0.16, form) * xh + old * 14, yo = xh - nt, yi = yo - Math.max(J * 1.55, 30 + 24 * ct * hv, 0.9 * Math.max(J, 14) / Math.max(0.3, cos(tang(V + c * lerp(0.74, 0.62, z), xh, V, yo) + 180))), T = xh + os * 0.8, u = U * lerp(1.02, 0.97, ct) * (1 - 0.1 * old);
      const xo = V + c * lerp(0.74, 0.62, z), e = armEnd(xo, T, w, u, { fall: 8, r: Math.min(rd, c * 0.27, xh * 0.13), bh: xh * lerp(0.2, 0.17, ramp(V, 90, 140)), far: 1.4, hang: lerp(0.5, 0.3, ramp(V, 80, 130)) }), xi = Math.min(V + c * lerp(lerp(0.72, 0.62, th), 0.5, z), Math.max(e.i[0] - c * 0.2, V + c * 0.3)), ti = Math.min(T - u, yo + (T - yo) * Math.sqrt(1 - ((xo - xi) / (xo - V)) ** 2) - u * 1.05 - 3); if (z < 0.01) { const fl = ti - e.i[1], dx = Math.max(4, e.i[0] - xi); e.ai = fl > 0 ? Math.max(e.ai, -Math.atan2(fl, dx * 0.45) * 180 / Math.PI) : 0; if (fl <= 0) e.i[1] = ti; Object.assign(e, end(e.o, e.ao, e.i, e.ai)); } // the lower edge of the arm runs into its corner without a hook
      const q = P(V, yo, tang(xo, T, V, yo) + 180).C(xo, T, 0).C(...e.o, e.ao); over(q, e).C(xi, ti, 180, ki).C(V, yi, tang(xi, ti, V, yi, lerp(0.62, lerp(0.7, 0.78, form), th)), ki).L(V * 0.6, yi).L(V * 0.6, yo); add(q); break;
    }
    case 'o': w = 2 * Vo + cO; round(0, w, -os, xh + os, Vo, U); break;
    case 'b': // the stem of a slab or a sans stands on the line; a book serif has a small spur, and the bowl runs into it
      if (old < 0.3 || V < 52) stem(0, 0, asc, FLAG); else { w = bowl(V, cO * 0.96); stem(0, bowlNt * 0.9, asc, FLAG); const n = bowlNt; add(P(0, xh * 0.3).L(0, -6).L(V * lerp(0.75, 0.36, ramp(ct, 0.4, 0.6)), -2).L(V, n * lerp(0.7, 1, ramp(ct, 0.4, 0.6))).L(V, xh * 0.3)); break; } w = bowl(V, cO * 0.96); break; // book serif: a small spur, and the bowl runs into it
    case 'p': stem(0, desc, xh, { fl: 1, fr: 1, ...FLAG }); w = bowl(V, cO * 0.96, { foot: true }); break;
    case 'd': w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96, { top: true }), w); stem(w - V, 0, asc, { fr: 0.9, ...FLAG }); break;
    case 'q': w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96, { top: true }), w); stem(w - V, desc, xh - 34 * old, { fl: 1, fr: 1 }); if (old > 0.02) poly([w - V, xh - 34 * old - 1], [w, xh - 34 * old - 1], [w + V * 0.05 * old, xh + 4 * old], [w - V * 0.3 * old, xh - 14 * old]); break;
    case 'c': { w = (2 * Vo + cO) * (lerp(0.91, 0.93, form) - 0.06 * z); const o = { u: U, v: Vo, x: w * 0.965, lim: xh * 0.5 + 17, mid: xh / 2 + upright(w - 2 * Vo, xh - 2 * U) }; open(w, xh, bowEnd(w, xh, { ...o, y: lerp(0.775, 0.735, form) - 0.01 * hv, kind: 'arm' }), flipY(bowEnd(w, xh, { ...o, u: g.ue, xc: w * 0.54, x: w * 0.985, y: lerp(0.775, 0.725, form) - 0.01 * hv, kind: 'pen' }), xh), Vo, U, g.ue); break; }
    case 'e': {
      w = 2 * Vo + cO * lerp(0.9, 0.93, form) * (1 - 0.15 * z); const ub = Math.min(U * lerp(0.9, 1, ramp(ct, 0.35, 0.65)) * (1 - 0.18 * hv), xh * 0.2), yb = xh * (lerp(0.505, 0.565, old * (1 - 0.6 * hv)) + 0.055 * od * (1 - hv)) - ub / 2 + 6 * ct, T = xh + os, B = -os, v = Vo * 0.99, be = flipY(bowEnd(w, xh, { u: g.ue, v, x: w * 0.965, y: lerp(0.79, 0.75, form), xc: w * 0.535, lim: xh - yb + 30, mid: xh / 2 + upright(w - 2 * Vo, xh - 2 * U), kind: 'pen' }), xh), my = Math.max(xh * 0.52, yb + ub + 6), r = lerp(v * 0.96, v * 0.92, ct), ko = kv(k, w, xh), kj = kv(ki, w - 2 * v, xh - 2 * U), e = lean * (w - 2 * v), st = upright(w - 2 * v, xh - 2 * U);
      const q = P(w, yb, 90).L(w, Math.max(my, xh / 2 + st * so)).C(w * (0.51 + 0.02 * old), T, 180, ko, k).C(0, xh / 2 + st * so, 270, k, ko).L(0, xh / 2 - st * so).C(w * 0.535, B, 0, ko, k).C(...be.o, be.ao); over(q, be).C(w * 0.535 + e, B + g.ue, 180, ki).C(v, Math.min(yb, xh / 2 - st), 90, ki, kj).L(v, yb).L(w, yb); add(q);
      { const y2 = Math.max(yb + ub, Math.min(xh / 2 + st, T - U - 0.5 * (w - 2 * v))); add(P(v, yb + ub, 90).L(v, y2).C(w * (0.51 + 0.02 * old) - e, T - U, 0, ki).C(w - r, y2, 270, ki).L(w - r, yb + ub), true); }; break;
    }
    case 's': w = nW * (0.95 - 0.09 * geo - 0.03 * z + 0.03 * nar - 0.02 * hv); sShape(w, xh, V, U); break;
    case 'a': if (g.aForm >= 0.5) { w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96), w); stem(w - V, 0, xh, { fr: 0.9, hr: 0 }); break; } {
      w = nW * (0.97 + 0.045 * nar - 0.025 * z - 0.05 * lng); const r = w - V, T = xh + os, ub = U * lerp(lerp(0.87, 0.94, z), 0.76, hv), yT = xh * (lerp(0.61, 0.6, ct) + 0.012 * hv), v = Vo * lerp(0.97, 0.9, hv), x = w * lerp(0.021, 0.034, z), m = xh * lerp(0.285, 0.265, old), xt = w * (0.525 + 0.02 * z), kr = lerp(k, 0.625, 1 - geo * 0.5);
      // the roof and the stem; at the foot a small tail grows with Serifs
      const te = M(bowEnd(w - x, xh, { u: U, v: V, x: (w - x) * 0.985, y: lerp(0.8, 0.765, form), xc: w - xt, mid: xh * 0.56, lim: yT + 26, kind: 'arm' }), w), q = P(...te.o, te.ao + 180).C(xt, T, 0).C(w, xh * (0.665 + 0.07 * nar), 270, kr, kr);
      if (g.plain) { const f = g.bends > 2 ? 0 : xh * 0.22; q.L(w, f).L(r, f); } /* in ae the bow of the e carries the stem; a square e has no bow */ else if ((old > 0.3 && V < 145 || di > 0.5) && sL > 24 && (V > 24 || sL > 40)) { const hb = lerp(Math.max(U * 0.85, V * 0.32), Math.max(U * 1.05, V * 0.13), di), l = Math.max(sL * lerp(0.6, 1.02, old), hb * 1.1, (46 + V * 0.24) * di) * (1 - 0.22 * (1 - di)), b = -os * 0.7, ye = Math.max(xh * 0.082, b + hb + 9); // book serif: the stem runs out in a small tail
        if (di > 0.5) { const X = w + l * 1.15, Y = xh * LB(0.125, 0.13), up = rise(X - w - l * 0.5, Y - b - hb); q.L(w, xh * 0.19).C(w + l * 0.5, b + hb, 0, 0.6).C(X, Y, up, 0.6).L(X + hb * sin(up), Y - hb * cos(up)).dir(up + 180).C(w + l * lerp(0.5, 0.3, ramp(hb, 12, 38)), b, 180, 0.6).C(r, xh * 0.15, 90, 0.6); } else
        q.L(w, xh * 0.17).C(w + l * 0.5, b + hb, 0, 0.6).C(w + l * 1.1, ye, 26, 0.55).L(w + l * 1.1 + 8, ye - Math.max(Math.min(18, hb), hb * 0.7)).dir(203).C(w + l * lerp(0.45, 0.05, ramp(V, 35, 75)), b, 180, 0.6).C(r, xh * 0.13, 90, 0.6);
      } else if (z) tip(q, w, 0, sL * 0.75, 1, 1, true).L(r, 0); else q.L(w, 0).L(r, 0);
      q.L(r, xh * (0.665 + 0.07 * nar)).dir(90).C(xt, T - U, 180, Math.max(ki, kr)).C(...te.i, te.ai, ki); add(shut(q, te));
      // the bowl: its roof leaves the stem almost level and goes round in one curve
      const xb = w * 0.42, si = tight(r - v), rb = (1 - 0.45 * z) * ramp(V, 18, 62), yo = (xh * lerp(0.14, 0.115, rb * (1 - ramp(V, 90, 170))) + old * 8) * (1 - 0.4 * si), bi = -os + U, y1 = yo + Math.max(20, J * 1.5 * (1 - 0.25 * si)), yi = Math.max(y1, Math.min(lerp(y1, xh * 0.345, rb), bi + 0.6 * (yT - ub - bi))), // the counter turns up into the stem in a round corner
         an = Math.min(lerp(lerp(8, 6, form), 8, old), Math.atan(xh * 0.055 / (r - w * lerp(0.44, 0.47, old))) * 180 / Math.PI), tn = Math.tan(rad(an)), dn = tn * V * 0.4, xs = w * lerp(0.44, 0.47, old), ys = yT - (r - xs) * tn, xo = Math.max(xs, v + 14) + v * 0.12, yv = yT - ub - (r - xo) * tn;
      const bow = g.plain && !(g.bends > 2), ext = bow ? Math.max(V * 0.4, Math.min(34, V)) : V * 0.4; // how far it goes under the stem
      add(P(r + V * 0.4, yT + dn).dir(180 + an * lerp(0.85, 0.3, z)).C(xs, ys, 180 + an * lerp(1.15, 1.7, z)).C(0, m, 270, 0.6, 0.6).C(xb, -os, 0).C(r, yo, tang(xb, -os, r, yo)).L(r + ext, bow ? yo + ext * Math.tan(rad(tang(xb, -os, r, yo))) : yo).L(r + ext, bow ? Math.max(yi, xh * 0.24, yo + ext * 1.6) : yi).L(r, yi).dir(180 + tang(xb + V * 0.1, bi, r, yi, lerp(0.68, 0.84, rb))).C(xb + V * 0.1, bi, 180, ki).C(v, Math.max(m - 4, bi + 0.46 * (yv - bi)), 90, ki).C(xo, yv, an * lerp(1.15, 1.7, z), 0.6, 0.6).C(r, yT - ub, an * lerp(0.85, 0.3, z)).L(r + V * 0.4, yT - ub + dn)); break;
    }
    case 'g': if (g.gForm >= 0.5) { gee(); break; } {
      w = V + cO * 0.95 + Vo; mirror(() => bowl(V, cO * 0.95), w); hook(w, xh, w * 0.5, desc, w * 0.07, 1); if (sL) { const l = sL * 0.68, y = xh; if (old < 0.12) { rect(w - V * 0.5, y - sT, w + l, y); break; } const e = old * (l + V) * 0.13, q = P(w - V, y).L(w + l, y + e).L(w + l, y + e - sT).dir(180 + Math.min(8, Math.atan((e + g.sBy) * 0.5 / l) * 180 / Math.PI)).C(w, y - sT - g.sBy, 270, 0.6).L(w - V, y - sT - g.sBy); add(q); } break;
    }
    case 'j': case 'i': {
      const d = Math.min(asc + 60 - xh - 40, pd * lerp(0.97, 0.95, hv)), y = Math.min(xh + Math.max(xh * (0.2 + 0.05 * old + 0.09 * di - 0.5 * (V / 500 - 0.17)), 46), asc + 60 - d), cx = V / 2; w = V;
      if (rnd > 0.02) dot(cx - old * 3, y + d / 2, d / 2, rnd); else rect(cx - d / 2, y, cx + d / 2, y + d * lerp(1, 0.93, hv));
      if (ch === 'i') stem(0, 0, xh, { fl: 1, fr: 1, ...FLAG }); else { hook(V, xh * 0.76, -cN * 0.24 + V * 0.05, desc, -cN * 0.42 - V * 0.2 * hv - dz * rd * 0.95, 0); stem(0, xh * 0.7, xh, FLAG); } break;
    }
    case 'l': stem(0, 0, asc, { fl: 1, fr: 1, ...FLAG }); w = V; break;
    case 'f': case 't': {
      const l = nW * (0.185 - 0.01 * geo), ub = Math.min(U * (0.94 + 0.12 * z), xh * 0.24) * (1 - 0.04 * old), bt = xh, x1 = l + V;
      if (ch === 'f') {
        const T = asc + os * 0.6, R = Math.max(nW * (0.77 - 0.05 * geo + 0.05 * z + 0.12 * dz * (1 - 0.5 * nar)), x1 + 40 + dz * rd * lerp(2.5, 2.9, di) + z * (1 - dz) * Math.max(hv, ramp(V, 70, 120)) * (sT + 24)), xt = x1 + (R - x1) * lerp(0.55, 0.42, z), u = U * 0.98, ys = asc - Math.max(150, V * 1.2), e = armEnd(xt, T, R, u, { bh: xh * 0.18, far: 1.3, floor: xh + 28, r: Math.min(rd, 62) * (1 - 0.24 * z * (1 - ramp(ct, 0.4, 0.65))) });
        const q = P(l, ys, 90).C(xt, T, 0, 0.6).C(...e.o, e.ao); over(q, e).C(Math.max(x1 + 12, Math.min(xt + V * 0.08, e.i[0] - 16)), T - u, 180, ki).C(x1, ys - 6, 270, ki); tip(q, x1, 0, sL * 1.15, 1, 1, true); tip(q, l, 0, sL, -1, 1, false); add(q); w = Math.max(x1 + 30, nW * 0.7); rect(0, bt - ub, w, bt);
      } else {
        w = Math.max(nW * (0.76 - 0.1 * geo + 0.03 * z), x1 + 45); const Y = xh * lerp(1.29 + 0.05 * geo, 1.24, z), ys = xh * 0.29, u = U, bot = -os * 0.8, xb = x1 + (w - x1) * lerp(0.52, 0.42, z * dz), xi = Math.min(xb + V * 0.12, w - 24), t = Math.max(u, tm), pen = Math.max(u * 0.95, V * lerp(0.2, 0.12, di)), Oy = bot + lerp(5, xh * lerp(0.075, 0.12, di), z * dz), o: Point = [w, Oy], sl = tang(xb, bot, ...o, 0.55), tq = 1 - Math.abs(cutQ), tr = Math.max(tq, 1 - 36 / Math.max(1, Math.abs(sl))), i: Point = [Math.max(xi + 8, w - lerp(t * sin(sl) * tr, Math.min(20, pen * 0.4), z * dz)), Oy + lerp(t * lerp(1, cos(sl), tr), pen * 0.92, z * dz)];
        const q = P(l, xh).L(l, ys).dir(270).C(xb, bot, 0, 0.62).C(...o, tang(xb, bot, ...o, 0.55)).L(...i).dir(180 + tang(xi, bot + u, ...i, 0.55)).C(xi, bot + u, 180, ki).C(x1, ys + 4, 90, ki).L(x1, Y);
        if (old < 0.02 && dz > 0.02 && di < 0.5) q.L(l, Y - xh * 0.08 * dz).L(l, xh - 1); else if (dz * z > 0.02) q.L(lerp(l, x1 - V * lerp(0.6, 0.16, ramp(ct, 0.25, 0.55)), dz * z), Y).dir(lerp(268, 245, dz * z)).C(lerp(l, l * lerp(0.55, 0.3, ramp(ct, 0.25, 0.55)), dz * z), xh - Math.min(5, ub * 0.5), lerp(262, 206, dz * z), 0.5).L(l, xh - Math.min(5, ub * 0.5)); else q.L(l, Y); add(q); rect(0, bt - ub, Math.max(x1 + 24, w * 0.97), bt);
      } break;
    }
    case 'v': w = vee(0, xh, -9 * old, nW * (1.13 + 0.02 * geo - 0.19 * z - 0.07 * lng - 0.01 * z * hv), Vd, thin); break;
    case 'y': w = why(); break;
    case 'w': w = dubya(xh, nW * (lerp(1.73, 1.64, hv) - 0.13 * z - 0.07 * lng), Vd * lerp(0.96, 0.93, hv), thin * lerp(0.96, 0.93, hv)); break;
    case 'x': w = ex(xh, nW * (1.13 - 0.21 * z - 0.09 * lng + 0.07 * z * hv), Vd * (0.95 - 0.02 * z * (1 - old) - 0.06 * z * (1 - ramp(ct, 0.3, 0.5))), thin * (1 - 0.06 * z * (1 - old))); break;
    case 'k': {
      kF = 1 - 0.5 * ramp(V, 80, 150); stem(0, 0, asc, { fl: 1, fr: 0.9 * kF, ...FLAG }); w = nW * (1.04 - 0.05 * geo - 0.08 * z + 0.03 * hv - 0.09 * lng); kay(V, w, Vd * (0.95 - 0.05 * z - 0.05 * hv), thin * (1 - 0.08 * Math.max(hv, z * (1 - old))), xh * (lerp(0.2, 0.13, ramp(V, 90, 170)) + 0.11 * z * ramp(V, 70, 130) + 0.04 * z), xh, 0.24 + 0.08 * z); break;
    }
    case 'z': w = nW * (0.95 - 0.03 * hv + 0.05 * z); zed(w, xh, Math.min(U, xh * 0.24), Vd * (0.9 - 0.06 * hv - 0.02 * z * (1 - old) - 0.06 * z * (1 - ramp(ct, 0.3, 0.5)))); break;
    // ---- capitals ----
    case 'H': w = cw(1); cap2(0, CS); cap2(w - Vc, CS); rect(Vc * 0.5, cap * 0.515 - Uc / 2, w - Vc * 0.5, cap * 0.515 + Uc / 2); break;
    case 'I': w = Vc; cap2(0, CS); break;
    case 'T': w = cw(1.0 - 0.05 * geo + 0.15 * z - 0.03 * hv); { const x = w / 2 - Vc / 2; cap2(x, { fl: 1, fr: 1 }); rect(0, cap - Uc, w, cap); beak(0, cap - Uc - ab, cap - Uc, -1, Uc); beak(w, cap - Uc - ab, cap - Uc, 1, Uc); } break;
    case 'L': w = cw(0.76 - 0.03 * geo + 0.08 * z); cap2(0, { ...CS, fr: 0 }); rect(Vc * 0.5, 0, w, Uc); beak(w, Uc + ab * 1.1, Uc, 1, Uc); break;
    case 'E': case 'F': {
      w = cw((ch === 'E' ? 0.83 : 0.81) + 0.05 * nar + 0.04 * z); cap2(0, { ...CS, hr: 0, fr: ch === 'E' ? 0 : 1 }); rect(Vc * 0.5, cap - Uc, w * 0.98, cap); beak(w * 0.98, cap - Uc - ab, cap - Uc, 1, Uc); const m = cap * (ch === 'E' ? 0.52 : 0.49), xm = w * lerp(0.92, 0.8, z);
      rect(Vc * 0.5, m - Uc / 2, xm, m + Uc / 2); if (sL) { const t = Math.max(8, sT), e = Math.max(Uc / 2, Math.min(Uc / 2 + sL * lerp(0.52, 0.95, di) + 12 * z, cap * 0.48 - Uc - ab * 1.1 - 34)); if (e - Uc / 2 > Uc * 0.24) { const i = xm - t - V * 0.5 * old, sl6 = Math.min(6, Math.atan((V * 0.5 * old + V * 0.15) * 0.5 / Math.max(1, e - Uc * 0.5)) * 180 / Math.PI); if (old < 0.2 && di < 0.5) poly([xm - t, m - e], [xm, m - e], [xm, m + e], [xm - t, m + e], [i, m + Uc * 0.4], [i, m - Uc * 0.4]); else add(P(xm - t, m - e).L(xm, m - e).L(xm, m + e).L(xm - t, m + e).dir(-90 - sl6).C(i - V * 0.15, m + Uc * 0.5, 180, 0.6).L(i - V * 0.15, m - Uc * 0.5).dir(0).C(xm - t, m - e, -90 + sl6, 0.6)); } }
      if (ch === 'E') { rect(Vc * 0.5, 0, w, Uc); beak(w, Uc + ab * 1.1, Uc, 1, Uc); } break;
    }
    case 'D': w = Ow * (0.92 - 0.03 * geo - 0.04 * z); cap2(0, { fl: 1, hl: 1 }); lobe(Vc * 0.5, w, 0, cap, Vr, Uc, w - Math.min(cap * lerp(0.5, 0.45, form), w * 0.62)); break;
    case 'P': w = Math.max(cw(0.9 - 0.02 * z - 0.05 * lng), 2.3 * Vc); cap2(0, { fl: 1, fr: 1, hl: 1 }); lobe(Vc * 0.5, w, cap * 0.41, cap, Vr, Uc, w - cap * 0.29); break;
    case 'B': { w = Math.max(cw(0.93 + 0.04 * nar), 2.42 * Vc); cap2(0, { fl: 1, hl: 1 }); const m = cap * 0.52, x = w * 0.95; lobe(Vc * 0.5, x, m - Uc / 2, cap, Vr * 0.97, Uc * 0.97, x - cap * 0.23); lobe(Vc * 0.5, w, 0, m + Uc * 0.46, Vr, Uc, w - cap * 0.255); break; }
    case 'R': {
      w = Math.max(cw(0.95 + 0.045 * nar - 0.05 * lng), 2.5 * Vc); const m = cap * (lerp(0.42, 0.45, z) - 0.02 * hv - 0.025 * z * ramp(V, 85, 135)), x = w * 0.955, xs = x - cap * 0.275; kF = Math.min(1, 0.42 * Math.max(0, w - 2.3 * Vc) / (sL * g.cs || 1)); cap2(0, { fl: 1, fr: kF, hl: 1 }); lobe(Vc * 0.5, x, m, cap, Vr * (1 - 0.13 * hv), Uc * (1 - 0.12 * hv), xs);
      if (di > 0.5) { // drawn, light and black. The outer edge of the leg stands near the right side of the bowl and goes a little outwards, as in published faces (.94 to .97 of its width); farther in, the leg seems to lean inwards
        const lw = Vc * LB(0.94, 0.9), ln = LB(6, 4), tn = Math.tan(rad(ln)), ya = m * LB(0.5, 0.52), yb = cap * 0.19, X0 = x * (LB(0.935, 0.95) + 0.028 * (1 - ramp(V, 56, 108))), /* a thin leg looks farther in than a thick one: in light weights it stands a little more to the right */ X = X0 + (ya - yb) * tn, l1 = X - lw, l0 = l1 - (ya - yb) * tn, tl = Math.max(w * LB(0.2, 0.19), 78), yt = cap * 0.075, hb = Math.max(Uc * 1.15, 15), y1 = m + Uc * 0.9, W = X + tl, xa = Math.min(x - cap * 0.3, l0 - Math.max(26, (l0 - Vc) * 0.42)), up = rise(tl * 0.58, yt - hb + os);
        add(P(xa, y1).dir(0).C(X0, ya, 270 + ln, 0.6, 0.7).L(X, yb).C(X + tl * 0.42, hb - os, 0, 0.6).C(W, yt, up, 0.6).L(W + hb * sin(up), yt - hb * cos(up)).dir(up + 180).C(lerp(X + tl * 0.42, X - lw * 0.12 + tl * 0.18, ramp(hb, 13, 38)), -os, 180, 0.6).C(l1 + (yb - cap * 0.215) * -tn, cap * 0.215, 90 + ln, 0.6).L(l0, m * 0.6).C(xa, m + 1, 180, 0.6)); w = W + hb * sin(up); break; }
      const W = w * (lerp(1.02, 1.0, z) + 0.12 * od), jx = Math.max(Vc * 1.02, W * lerp(0.42, 0.4, ct)), A = across(Vc * (0.96 - 0.04 * z - 0.08 * hv), W - jx - Vc, m), k = (W - A - jx) / m; poly([W - A, 0], [W, 0], [jx + A - k * Uc * 0.6, m + Uc * 0.6], [jx - k * Uc * 0.6, m + Uc * 0.6]); slab(W - A, W, 0, 1, 0, 1, -k, 1); w = W; break;
    }
    case 'K': w = Math.max(cw(1.0 + 0.06 * nar - 0.04 * z - 0.06 * lng + 0.05 * z * ramp(ct, 0.5, 0.75)), (2.55 + 0.4 * z) * Vc + 20); kH = Math.min(1, 0.5 * Math.max(0, w - Vc - 1.8 * Math.max(thin, U)) / (sL * g.cs || 1)); kF = Math.min(1, 0.42 * Math.max(0, w - 2.3 * Vc) / (sL * g.cs || 1)); cap2(0, { ...CS, hr: kH, fr: kF }); kay(Vc, w, Vc * 0.98, Math.max(thin, U) * 1.05, cap * (lerp(0.26, 0.2, ramp(V, 90, 170)) + 0.07 * z * ramp(V, 70, 130) + 0.05 * z), cap, 0.2 + 0.1 * z); break;
    case 'U': {
      w = cw(0.99); const b = lerp(Vc, thin, ct), xl = w * 0.5, r = Math.min(cap * 0.4, w * 0.47), ii = w - b; const q = P(0, cap, 270).L(0, r).C(xl, -os, 0).C(w, r, 90).L(w, cap).L(ii, cap).L(ii, r + 4).dir(270).C(xl + (Vc - b) / 2, Uc - os, 180, ki).C(Vc, r + 4, 90, ki).L(Vc, cap); q.crown = crown + 0.15; add(q);
      const ro = inner(ii - Vc); slab(0, Vc, cap, -1, 1, 0.9, 0, 1e4, ro); slab(ii, w, cap, -1, 0.9, 1, 0, ro); break;
    }
    case 'J': { // the hook is half of a round letter: flattest at its lowest place, with the turns at both shoulders. Width against H as in published faces: .72 to .8 without serifs, .62 to .72 with
      w = Math.max(cw(lerp(lerp(0.72, 0.8, ramp(V, 30, 150)) - 0.03 * geo, lerp(lerp(0.69, 0.72, ramp(V, 40, 120)), lerp(0.63, 0.68, ramp(V, 40, 120)) + 0.02 * ramp(ct, 0.6, 0.8), old), z)), 2.05 * Vc); const x = w - Vc, xb = w * lerp(0.495, 0.47, old), r = Math.min(cap * 0.35, w * 0.6), kb = lerp(0.635, 0.655, form) - 0.04 * hv, ks = lerp(0.56, 0.6, form), kn = lerp(0.62, 0.66, form), ib = Math.max(kn, lerp(kn, 0.72, z * ramp(V, 60, 100))), /* with a ball or a thick stem the white inside is narrow: its bottom is flatter */
        e = half(bowEnd(w, cap, { u: Uc, v: Vc, x: w, y: lerp(0.735, 0.79, Math.max(z, geo * 0.5)), xc: w - xb, mid: cap * 0.7, kind: 'fig' }), w, cap); slab(x, w, cap, -1, 1, 0.8);
      add(P(w, cap).L(w, r).dir(270).C(xb, -os, 180, ks, kb).C(...e.o, e.ao, kb, ks).over(e).C(clamp(xb + Vc * 0.05, e.i[0] + 8, Math.max(e.i[0] + 9, x - 10)), Uc - os, 0, ki, ib).C(x, r + 4, 90, ib, ki).L(x, cap)); break; }
    case 'O': case 'Q': w = Ow; round(0, w, -os, cap + os, Vr, Uc); if (ch === 'Q') {
      const si = ramp(tight(w - 2 * Vr), 0.08, 0.3), y0 = Math.min(Uc * lerp(0.4, 0.12, si), Uc - os - Math.max(thin, V * 0.62) * 0.72), yb = -cap * 0.165, t = Math.max(thin, V * 0.62) * 1.25, x1 = w * 0.97, x0 = x1 - t - Math.min(w * 0.42, (y0 - yb) * 0.95), B = -os; // a short stroke through the bowl; in a book serif a tail that swings out
      if (dz < 0.5) { const dx = x1 - t - x0, dy = yb - y0, low = (c: Contour) => c.segs.flatMap((s, i): [Point, Curve][] => s[0] === 'C' ? [[i ? last(c.segs[i - 1]) : [c.x, c.y], s]] : []).filter(([q, s]) => Math.min(q[0], s[5]) > w * 0.4 && Math.min(q[1], s[6]) < cap * 0.3)[0], lows = out.map(low), yAt = ([q, s]: [Point, Curve], x: number) => { let a = 0, b = 1; const f = (t: number, k: 0 | 1) => (1 - t) ** 3 * q[k] + 3 * (1 - t) ** 2 * t * (s[1 + k] as number) + 3 * (1 - t) * t * t * (s[3 + k] as number) + t ** 3 * (s[5 + k] as number), up = s[5] > q[0]; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (f(m, 0) < x === up) a = m; else b = m; } return f(a, 1); }, under = (x: number) => V < 40 && lows[0] && lows[1] ? (yAt(lows[0], x) + yAt(lows[1], x)) / 2 : null; /* a hairline: the middle of the stroke is read from its two edges */ const on = (x: number): Point => { let q = 0; for (let k = 0; k < 12; k++) { const u = Math.min(0.95, Math.abs((x + q * dx - w / 2) / (w / 2))), c = under(x + q * dx) ?? Uc * 0.5 - os + cap * 0.36 * (1 - Math.sqrt(1 - u * u)); q = q * 0.5 + 0.5 * (c - yb) / dy; } return [x + q * dx, yb + q * dy]; }; // the tail begins in the middle of the lower stroke, cut along it
        poly(on(x1 - t), on(x1), [x1, yb], [x1 - t, yb]); } else { const d = -Math.min(-desc * 0.98, w * 0.38), xe = w * 1.12; add(P(w * 0.42, B + Uc * 0.6).L(w * 0.62, B + Uc * 0.3).dir(-38).C(xe, d + V * 0.42, 6, 0.6).L(xe + 4, d + V * 0.42 - Math.max(U * 0.5, 14)).dir(196).C(w * 0.42, B + Uc * 0.6, 138, 0.62)); }
    } break;
    case 'C': { w = Ow * (0.94 - 0.05 * z - 0.02 * geo); const o = { u: Uc, v: Vr, x: w * 0.97, lim: cap * 0.5 + 17, mid: cap / 2 + upright(w - 2 * Vr, cap - 2 * Uc) }, y = lerp(0.775, 0.735, form), et = bowEnd(w, cap, { ...o, y }); barb(et, w * 0.53, cap + os, cap, Uc); open(w, cap, et, flipY(bowEnd(w, cap, { ...o, xc: w * 0.54, x: w * 0.985, y }), cap), Vr, Uc); break; }
    case 'G': { w = Math.max(Ow * (0.975 - 0.08 * z - 0.03 * geo), 2.5 * Vc * z); const y = cap * lerp(0.51, 0.465, z), gb = Math.min(w * 0.55, w - Vc * 1.3), c = z, a = lerp(88, 42, c), yo = cap * lerp(0.36 - 0.1 * nar, 0.115, c), yi = Math.min(y - Uc - 6, lerp(cap * (0.35 - 0.11 * nar), Uc + cap * 0.085, c)); // right side: one curve up to the bar, or a post with a corner
      const vg = Vr * (1 - 0.03 * z); const et = bowEnd(w, cap, { u: Uc, v: vg, x: w * 0.95, y: lerp(0.775, 0.745, form), lim: y + 44 + sT, mid: cap / 2 + upright(w - 2 * Vr, cap - 2 * Uc) }); barb(et, w * 0.53, cap + os, cap, Uc); open(w, cap, et, { o: [w, yo], ao: a, pts: z < 0.5 ? [[w, y], [gb, y], [gb, y - Uc], [w - Vc, y - Uc]] : [[w, y - 2], [w - Vc, y - 2]], i: [w - Vc, yi], ai: a - 2, cap: [] }, vg, Uc); if (z >= 0.5) { stem(w - Vc, cap * 0.17, y, { v: Vc, hl: 1, hr: 0.75 }); poly([w, cap * 0.18], [w, cap * LB(0.13, 0.15)], [w - Vc * 0.55, Math.max(cap * LB(0.06, 0.075), yo - Vc * 0.55 * Math.tan(rad(a)) + 1 + Vc * Vc / 1200)], [w - Vc * 1.02, Math.max(cap * 0.075, yo - Vc * 1.02 * Math.tan(rad(a)) + 1 + Vc * Vc / 360)], [w - Vc, cap * 0.18]); } break; }
    case 'S': w = cw(0.95 - 0.05 * geo + 0.01 * z + 0.04 * nar); sShape(w, cap, Vr * lerp(1.0, 0.93, ct), Uc * (1 + 0.06 * (1 - hv))); break;
    case 'V': w = vee(0, cap, -10 * old, cw(1.13 + 0.04 * geo - 0.11 * z - 0.07 * lng), g.VD, g.TD); break;
    case 'A': { const y = cap * (lerp(0.265, 0.355, z) - (0.02 + 0.07 * z) * ramp(V, 110, 170) * (1 - ramp(ct, 0.6, 0.8))) * (1 - 0.08 * hv), r2 = (y + Uc * 0.96) / cap; w = Math.max(cw(1.14 + 0.03 * geo - 0.08 * z - 0.09 * lng), (1.08 * (g.VD + g.TD) * (1 - 0.45 * r2) * (1 + 0.05 * z) + 26 + 22 * z + 0.45 * V * pts) / (1 - r2)); const TA = g.TD * (1 + 0.15 * z * (1 - di)); turn(() => vee(0, cap, 0, w, g.VD, TA), w, cap); const t = y / cap, B = TA, u = Uc * 0.96, a = g.VD, AA = across(a, w / 2 - a / 2, cap), BB = across(B, w / 2 - B / 2, cap), f = Math.min(AA, (AA + BB) / 2) * lerp(0.96, 0.78, ct) * (1 - pts), m = w / 2 - (AA - BB) * 0.28, xl = (q: number) => lerp(0, m - f / 2, q) + BB * 0.5, xr = (q: number) => lerp(w, m + f / 2, q) - AA * 0.5, t2 = (y + u) / cap; poly([xl(t), y], [xr(t), y], [xr(t2), y + u], [xl(t2), y + u]); break; }
    case 'W': w = dubya(cap, cw(lerp(1.71, 1.63, hv) - 0.06 * z - 0.09 * lng), g.VD * lerp(1.0, 0.97, hv), g.TD * lerp(1.0, 0.97, hv)); break;
    case 'X': w = ex(cap, cw(1.09 - 0.05 * z - 0.1 * lng), g.VD, g.TD); break;
    case 'Y': { w = cw(1.07 - 0.06 * z - 0.09 * lng); const y = cap * 0.4, a = g.VD, b = g.TD, h = cap - y, x = w / 2 - Vc / 2, A = across(a, w / 2 - a / 2, h), B = across(b, w / 2 - b / 2, h), kx = x / h, c = cross([A, cap], [A + kx * h, y], [w - B, cap], [w - B - kx * h, y]); const q = P(0, cap).L(A, cap).L(...c).L(w - B, cap).L(w, cap).L(x + Vc, y); tip(q, x + Vc, 0, sL, 1, 1, true); tip(q, x, 0, sL, -1, 1, false); q.L(x, y); add(q); const ro = inner(w - A - B); slab(0, A, cap, -1, 0.82, 0.7, kx, 1e4, ro); slab(w - B, w, cap, -1, 0.7, 0.82, -kx, ro); break; }
    case 'Z': w = cw(0.93 + 0.07 * z); zed(w, cap, Uc, Vc * 0.95); break;
    case 'N': { w = cw(1.02); const v = lerp(Vc * 0.97, thin, lerp(ct, ramp(ct, 0.15, 0.55), z)) * (1 - 0.12 * z * hv), A = across(g.VD * (1 + 0.08 * z * ramp(ct, 0.3, 0.5)), w - v - Vc, cap); cap2(0, { v, fl: 1, fr: 1, hl: 1 }); cap2(w - v, { v, hl: 1, hr: 1 }); poly([0, cap], [Math.max(A, v * 0.98), cap], [w, 0], [w - Math.max(A, v * 0.98), 0]); break; }
    case 'M': { w = Math.max(cw(1.22 + 0.08 * geo + 0.04 * z), 3.25 * Vc); const v = lerp(Vc * 0.96, thin, lerp(ct, ramp(ct, 0.15, 0.55), z)) * (1 - 0.12 * z * hv), v2 = Vc * 0.98, m = w / 2 - (v2 - v) / 2, a = Vc * lerp(0.93, 1.04, z * ramp(ct, 0.3, 0.5)), b = thin * lerp(0.98, 0.84, z * ramp(ct, 0.2, 0.5)), y = -past(cap), A = across(a, m - a * 0.5, cap), B = across(b, m - b * 0.5, cap), f = (A + B) / 2 * 0.9 * (1 - pts) + 1.5 * pts; const lean1 = 24 + sT * (m - f / 2) / cap, sm = (sL || 1) * g.cs, in1 = Math.min(1, Math.max(0, m - f / 2 - v - lean1) / sm), in2 = Math.min(1, Math.max(0, w - v2 - m - f / 2 - lean1) / sm); cap2(0, { v, fl: 1, fr: in1, hl: 1 }); cap2(w - v2, { v: v2, fl: in2, fr: 1, hr: 1 }); const c = cross([Math.max(A, v * 0.98), cap], [m - f / 2 + A * 0.97, y], [w - Math.max(B, v2 * 0.98), cap], [m + f / 2 - B * 0.97, y]); poly([v * 0.4 * z, cap], [Math.max(A, v * 0.98), cap], c, [w - Math.max(B, v2 * 0.98), cap], [w - v2 * 0.4 * z, cap], [m + f / 2, y], [m - f / 2, y]); break; }
    // ---- figures: capital height, all with the same width ----
    case '0': w = fw * (1 + 0.05 * z); round(0, w, -os, cap + os, Vf, Uc, { st: 0.45 }); break;
    case '1': { const x = fw * 0.42; if (z >= 0.5) { const n = Math.max(sL * 1.3, 0.2 * cap * Math.sqrt(wd)), tk = Math.max(U * 0.9, V * lerp(0.6, 0.36, dz)), y0 = cap * 0.845; w = 2 * n + Vf; stem(n, 0, cap, { v: Vf, fl: Math.min(1.45, n / sL), fr: Math.min(1.45, n / sL) }); poly([n + Vf * 0.5, cap], [n, cap], [n * 0.12, y0], [n * 0.12, y0 - tk * 0.8], [n + 2, Math.min(cap - tk * 1.45, cap - 10)], [n + Vf * 0.5, Math.min(cap - tk * 1.45, cap - 10)]); break; } // with serifs: a foot and a small flag, not an l
      const t = lerp(Vf, Uc, 0.6) * 1.12, x0 = fw * 0.05, y0 = cap * 0.81, sl = (cap - y0) / (x - x0); rect(x, 0, x + Vf, cap); poly([x + Vf * 0.5, cap], [x, cap], [x0, y0], [x0, y0 - t], [x + Vf * 0.5, y0 - t + (x + Vf * 0.5 - x0) * sl]); w = x + Vf; break; }
    case '2': { w = fw * 0.965; const xt = w * 0.48, te = bowEnd(w, cap, { u: Uc, v: Vf, x: w * 0.96, y: 0.765, xc: w - xt, mid: cap * 0.68, kind: 'fig' }), tm1 = M(te, w), r = w * 0.98, t = Vf * 0.92; let A = t * 1.2, an = 50;
      for (let n = 0; n < 5; n++) { an = Math.atan2(cap * 0.57 - g.Ub, r - A * 0.5) * 180 / Math.PI; A = t / sin(an); } // the neck is a straight stroke to the foot; two bows join it to the head
      const l = (r - A * 0.5) * 0.36, cx = A * 0.5 + l, cy = g.Ub + l * Math.tan(rad(an)), nx = sin(an) * t / 2, ny = -cos(an) * t / 2;
      add(P(...tm1.o, tm1.ao + 180).C(xt, cap + os, 0).C(r, cap * 0.715, 270).C(cx + nx, cy + ny, 180 + an, 0.6).L(A, g.Ub).L(A, g.Ub * 0.5).L(0, g.Ub * 0.5).L(0, g.Ub).L(cx - nx, cy - ny).dir(an).C(r - Vf, cap * 0.71, 90, 0.6).C(xt, cap + os - Uc, 180, ki).C(...tm1.i, tm1.ai, ki).shut(tm1)); rect(0, 0, w, g.Ub); beak(w, g.Ub + ab * lerp(0.6, 0.2, hv), g.Ub, 1, g.Ub); break; }
    case '3': { w = fw; const m = cap * 0.52, xt = w * 0.47, lim = Math.max(cap * 0.6, m + Uc * 0.5 + 28), te = bowEnd(w, cap, { u: Uc, v: Vf, x: w * 0.95, y: 0.79, xc: w - xt, mid: cap * 0.7, kind: 'fig', lim }), be = bowEnd(w, cap, { u: Uc, v: Vf, x: w * 0.99, y: 0.775, xc: w - xt, mid: cap * 0.68, kind: 'fig', lim }), tm1 = M(te, w), bm = half(be, w, cap), r = w * 0.95, um = Uc * 0.95;
      add(P(...tm1.o, tm1.ao + 180).C(xt, cap + os, 0).C(r, cap * 0.755, 270).C(w * 0.66, m + um * 0.12, 200).dir(-20).C(w, cap * 0.275, 270).C(xt, -os, 180).C(...bm.o, bm.ao).over(bm).C(xt, Uc - os, 0, ki).C(w - Vf, cap * 0.28, 90, ki).C(w * 0.46, m - um * 0.5, 180, ki).L(w * 0.3, m - um * 0.5).L(w * 0.3, m + um * 0.5).L(w * 0.46, m + um * 0.5).C(r - Vf * 0.96, cap * 0.75, 90, ki).C(xt, cap + os - Uc, 180, ki).C(...tm1.i, tm1.ai, ki).shut(tm1)); break; }
    case '4': { w = fw * (1.04 + 0.04 * z); const y = cap * lerp(0.225, 0.275, z), x = w * 0.8 - Vf, A = across(lerp(Vf * (0.92 - 0.08 * z), Math.max(thin, V * 0.3), ramp(ct, 0.08, 0.6)), x, cap - y); rect(0, y, w, y + Uc); stem(x, 0, cap, { v: Vf, fl: 0.8, fr: 0.8 }); poly([0, y + Uc * 0.5], [0, y + Uc * 1.02], [x + Vf * 0.98 - A, cap], [x + Vf * 0.98, cap], [x + Vf * 0.5, cap - Vf * lerp(0.8, 0.4, z)], [A * 1.0, y + Uc * 0.98], [A, y + Uc * 0.5]); break; }
    case '5': { w = fw * (1 - 0.05 * z); const xt = w * 0.47, be = bowEnd(w, cap, { u: Uc, v: Vf, x: w * 0.98, y: 0.78, xc: w - xt, mid: cap * 0.68, kind: 'fig', lim: cap * 0.58 + 26 }), bm = half(be, w, cap), T = cap * 0.635, xl = w * 0.1, y5 = Math.min(Math.max(cap * 0.42, T - Uc * 0.9 - V * 1.7), T - Uc * 0.9 - Math.min(V * 0.3, 44)), yj = Math.max(T - Uc * 1.1, y5 + 1); rect(xl, cap - g.Ub, w * 0.92, cap); poly([xl * 0.75, y5], [xl * 0.75 + Vf * 0.82, y5], [xl + Vf * 0.84, cap - Uc * 0.5], [xl, cap - Uc * 0.5]);
      add(P(xl * 0.75 + Vf * 0.4, y5).L(xl * 0.75 + Vf * 0.4, yj).L(xl * 0.75 + Vf * 0.82, T - Uc * 0.9).dir(tang(w * 0.52, T, xl * 0.75 + Vf * 0.82, T - Uc * 0.9, 0.5) + 180).C(w * 0.52, T, 0).C(w, cap * 0.315, 270).C(xt, -os, 180).C(...bm.o, bm.ao).over(bm).C(xt, Uc - os, 0, ki).C(w - Vf, cap * 0.315, 90, ki).C(w * 0.47, T - Uc, 180, ki).C(xl * 0.75 + Vf * 0.82, y5, tang(w * 0.47, T - Uc, xl * 0.75 + Vf * 0.82, y5, 0.7))); break; }
    case '6': six(); break;
    case '9': turn(six, fw, cap); break;
    case '7': { w = fw * 0.97; const A = across(Vf, w * 0.62, cap); rect(0, cap - g.Ub, w, cap); poly([w - A * 0.98, cap - Uc * 0.6], [w, cap - Uc * 0.6], [w, cap - Uc * 1.0], [w * 0.22 + A, 0], [w * 0.22, 0], [w - A * 1.02, cap - Uc]); beak(0, cap - g.Ub - ab * 0.5, cap - g.Ub, -1, g.Ub); break; }
    case '8': { w = fw * (1.01 - 0.035 * z); const m = cap * 0.53, i = w * 0.045; round(i, w - i, m - Uc * 0.42, cap + os, Vf * 0.95, Uc * 0.95); round(0, w, -os, m + Uc * 0.48, Vf * 1.0, Uc); break; }
    // ---- signs ----
    case '.': w = pd; pt(0, 0); break;
    case ',': case '\u2019': case '\u201A': w = pd; comma(0, ch === '\u2019' ? cap - pd : 0); break;
    case '\u2018': w = pd; turn(() => comma(0, 0), pd, cap - pd * 0.92); break;
    case '\u201C': w = pd * 2.5; for (const x of [0, pd * 1.5]) turn(() => comma(0, 0), pd + x, cap - pd * 0.92); w = pd * 2.5; break;
    case '\u201D': w = pd * 2.5; comma(0, cap - pd); comma(pd * 1.5, cap - pd); break;
    case ':': w = pd; pt(0, 0); pt(0, xh - pd); break;
    case ';': w = pd; comma(0, 0); pt(0, xh - pd); break;
    case '\'': w = V * 0.92; poly([0, cap], [w * 0.12, cap * 0.66], [w * 0.88, cap * 0.66], [w, cap]); break;
    case '"': w = V * 2.5; for (const x of [0, V * 1.58]) poly([x, cap], [x + V * 0.11, cap * 0.66], [x + V * 0.81, cap * 0.66], [x + V * 0.92, cap]); break;
    case '!': w = pd; pt(0, 0); poly([pd * 0.04, cap], [pd * 0.2, pd * 1.75], [pd * 0.8, pd * 1.75], [pd * 0.96, cap]); break;
    case '?': { w = fw * 0.84; const xt = w * 0.47, te = bowEnd(w, cap, { u: Uc, v: Vf, x: w * 0.96, y: 0.775, xc: w - xt, mid: cap * 0.68, kind: 'fig' }), tm1 = M(te, w), x = w * 0.5 - Vf / 2, lo = pd * lerp(1.65, 1.35, ramp(V, 90, 170)), nk = Math.max(cap * 0.345, lo + 26); pt(w * 0.5 - pd / 2, 0);
      add(P(...tm1.o, tm1.ao + 180).C(xt, cap + os, 0).C(w, cap * 0.74, 270).C(x + Vf * 0.96, nk, 270, 0.62, 0.42).L(x + Vf * 0.96, lo).L(x, lo).L(x, nk).dir(90).C(w - Vf, cap * 0.735, 90, 0.42, 0.62).C(xt, cap + os - Uc, 180, ki).C(...tm1.i, tm1.ai, ki).shut(tm1)); break; }
    case '-': w = Math.max(cN * 0.9, V * 1.6); rect(0, xh * 0.5 - Uc / 2, w, xh * 0.5 + Uc / 2); break;
    case '\u2013': w = 500 * Math.sqrt(wd); rect(0, xh * 0.5 - U * 0.45, w, xh * 0.5 + U * 0.45); break;
    case '\u2014': w = 860 * Math.sqrt(wd); rect(0, xh * 0.5 - U * 0.45, w, xh * 0.5 + U * 0.45); break;
    case '/': w = cap * 0.42 * wd + V; bar4(0, -cap * 0.1, w - V * 0.95, cap * 1.05, V * 0.95); break;
    case '(': case ')': { w = V + cap * 0.17 * Math.sqrt(wd); const y0 = -cap * 0.17, y1 = asc + 10, f = () => { const a = V * 0.92, e = Math.min(U, V) * 0.9; add(P(w - e, y1, 240).C(0, (y0 + y1) / 2, 270, 0.62).C(w - e, y0, 300, 0.62).L(w, y0).dir(120).C(a, (y0 + y1) / 2, 90, 0.62).C(w, y1, 60, 0.62)); }; ch === '(' ? f() : mirror(f, w); break; }
    // ---- letters and signs that are made of others ----
    case '\u00f8': case '\u00d8': { const big = ch === '\u00d8', d = draw(big ? 'O' : 'o', g), H = big ? cap : xh, e = H * 0.075, t = Math.max(U * 0.7, V * lerp(0.62, 0.42, ramp(V, 90, 170))); out.push(...d.contours); w = d.width; const i = w * 0.07 - V * 0.1, A = across(t, w - 2 * i, H + 2 * e); poly([i - A / 2, -e - os * 0.5], [i + A / 2, -e - os * 0.5], [w - i + A / 2, H + e + os * 0.5], [w - i - A / 2, H + e + os * 0.5]); break; }
    case '\u00e6': { const a = draw('a', { ...g, aForm: 0, plain: 1, nW: nW * 0.95 }), e = draw('e', g), x = a.width - V * 0.97; out.push(...a.contours, ...e.contours.map(c => shift(c, x, 0))); w = x + e.width; break; }
    case '\u0153': { const o = draw('o', g), e = draw('e', g), x = o.width - Vo * 0.86; out.push(...o.contours, ...e.contours.map(c => shift(c, x, 0))); w = x + e.width; break; }
    case '\u0152': { const e = draw('E', g), W = Ow * (0.93 - 0.03 * geo), x = W - Vc; mirror(() => lobe(Vc * 0.5, W, 0, cap, Vr, Uc, W - Math.min(cap * lerp(0.5, 0.45, form), W * 0.62)), W); out.push(...e.contours.slice(1).map(c => shift(c, x, 0))); rect(x, 0, x + Vc, cap); w = x + e.width; break; }
    case '\u00c6': { const e = draw('E', g), t = g.TD, yr = 0.27 + Uc * 0.96 / cap, x = Math.max(Hw * lerp(0.62, 0.52, nar), (1.25 * t + 0.6 * Vc * yr) / (1 - yr) + 30), X = x + 0.4 * across(t, x, cap), A = across(t, X, cap), y = cap * 0.27, u = Uc * 0.96, at = (v: number) => X * v / cap; out.push(...e.contours.slice(1).map(c => shift(c, x, 0))); rect(x, 0, x + Vc, cap); poly([0, 0], [A, 0], [X + A * 0.6, cap], [X - A * 0.4, cap]); poly([at(y) + A * 0.4, y], [x + 2, y], [x + 2, y + u], [at(y + u) + A * 0.4, y + u]); slab(0, A, 0, 1, 0.95, 0.7, X / cap, 1e4, inner(x - A)); w = x + e.width; break; }
    case '\u00df': { // a stem that turns over into two bows
      const v = Vo * 0.97, u = U, T = asc + os, xl = V, W = Math.max(nW * lerp(1.06, 1.0, z), 2 * V + v * 0.9 + 40); w = W; const xu = W * 0.9, xt = W * 0.47, yw = xh * lerp(0.72, 0.69, z), yu = (yw + u * 0.5 + T) / 2, xm = xl + (W - xl) * 0.22, yl = (yw + u - os) / 2, xb = W * 0.6, x2 = xl + (W - xl) * 0.07, yt = -os + (xb - x2) * 0.09 + 3, tl = Math.max(u * 1.05, Math.min(tm, u * 1.35), 9);
      stem(0, 0, xh * 0.6, { fl: z * 1, fr: 0 }); add(P(0, xh * 0.5).L(0, asc * 0.72).dir(90).C(xt, T, 0).C(xu, yu, 270).C(xm + (W - xm) * 0.2, yw + u * 0.12, 196).L(xm, yw + u * 0.12).L(xm, yw + u * 0.98).dir(0).C(xu - v * 0.95, yu, 90, ki).C(xt, T - u, 180, ki).C(xl, asc * 0.7, 270, ki).L(xl, xh * 0.5));
      add(P(xm, yw + u, 0).C(W, yl, 270, 0.6).C(xb, -os, 180, 0.6).C(x2, yt, 168, 0.6).L(x2 + V * 0.08, yt + tl).dir(-12).C(xb - V * 0.05, u - os, 0, 0.6).C(W - v, yl, 90, 0.6).C(xm, yw, 180, 0.6)); if (V < 40) { const c = out.at(-2)!, side = (x: number) => (a: Point, b: Point) => Math.abs(Math.max(a[0], b[0]) - x) < 1 && Math.min(a[1], b[1]) < yu - u * 2, i = curveTo(c, side(xu - v * 0.95)), j = curveTo(c, side(xu)); if (i >= 0 && j >= 0) apart([c, i], [c, j], Math.min(v, u) * 0.8 * clamp((40 - V) / 8, 0, 1)); } break; }
    case '\u20ac': { const c = draw('C', { ...g, sL: 0, z: 0, old: 0, od: 0 }), x = V * 0.55 + cap * 0.02, k = fw * 1.02 / c.width, u = Uc * 0.82, gp = Math.max(U * 0.7, 26); out.push(...c.contours.map(q => moved(q, n => n * k + x, y => y))); w = fw * 1.02 + x; for (const y of [cap / 2 + gp / 2, cap / 2 - gp / 2 - u]) rect(0, y, w * lerp(0.72, 0.58, hv), y + u); break; }
    case '%': { const R = cap * 0.25, a = Math.min(fw * 0.57, R * 2.05) * lerp(1, 1.1, hv), v = V * lerp(0.86, 0.62, ramp(V, 60, 170)), u = Math.min(U * 0.86, R * 0.55), sl = cap * 0.36 * Math.min(1.2, wd), t = Math.max(U * 0.72, v * 0.78), gp = 18 + 0.1 * V, x2 = a + sl + gp - V * 0.35; small(0, cap + os * 0.5 - 2 * R, a, 2 * R, v, u); small(x2, -os * 0.5, a, 2 * R, v, u); w = x2 + a; bar4(w / 2 - sl * 0.62 - t / 2, -cap * 0.015, w / 2 + sl * 0.62 - t / 2, cap * 1.015, across(t, sl * 1.24, cap)); break; }
    case '@': { const H = cap * 1.2, y0 = -cap * 0.22, W = w = Math.max(cw(1.5), cap * 1.2 * wd ** 0.7), v = Math.min(W * 0.104, Math.max(V * lerp(0.74, 0.46, ramp(V, 80, 190)), 14)), u = Math.min(W * 0.096, Math.max(U * lerp(0.74, 0.5, ramp(V, 80, 190)), 12)), iw = W * 0.4, ih0 = xh * 0.92, iy = y0 + (H - ih0) / 2, ix = W * 0.27, sx = ix + iw, cy = y0 + H / 2, xr = W - v / 2, // the ring falls towards the right: in a narrow dark @ the stem of the inner a gets shorter before it touches it
        gp = Math.max(18, v * 0.36), xo = W * 0.52, yo = cy + H * 0.02, xi = W - v, yi = y0 + H - u, xg = sx + v + gp * 0.8, cut = [0, 0.414, 0.5][g.bends ?? 0] ?? 1, line = (a: number, b: number, c: number, d: number, x: number) => b + (x - a) * (d - b) / (c - a), roof = !cut ? yo + (yi - yo) * Math.sqrt(Math.max(0, 1 - ((xg - xo) / (xi - xo)) ** 2)) : cut === 1 ? yi : Math.min(yi, line(xi, cut === 0.5 ? yo : lerp(yo, yi, cut), lerp(xo, xi, cut), yi, xg)), ih = Math.max(ih0 * 0.7, Math.min(ih0, roof - gp * 0.8 - iy));
      small(ix, iy, iw + v, ih, v * 1.15, u); pen([[sx + v * 0.5, iy + ih, 270], [sx + v * 0.5, iy + ih * 0.3, 270], [(sx + xr) / 2 + v * 0.2, iy + u * 0.4, 0], [xr, cy + H * 0.02, 90], [W * 0.52, y0 + H - u / 2, 180], [v / 2, cy, 270], [W * 0.52, y0 + u / 2, 0], [W * 0.8, y0 + H * 0.085, 24]], v, u); break; }
    case '&': { const W = w = Math.max(cw(1.12), 3.1 * Vc), v = Vc * 0.98, u = Uc, k = Math.max(U, V * 0.42), tp = W * 0.42, rx = W * (0.2 + 0.035 * hv); // one line: from the foot at the right up to the head, round, across, and round the large bow
      const xL = tp - rx, xf = W * 0.89, an = 180 - Math.atan(cap * 0.62 / (xf - xL)) * 180 / Math.PI, vf = v * (1 - 0.24 * hv), nx = sin(an) * vf / 2, ny = -cos(an) * vf / 2, y0 = ny + 3, sl = cos(an) / sin(an), xA = xf - nx, yA = y0 - ny, xB = xf + nx, yB = y0 + ny, a0 = xA - sl * yA, b0 = xB - sl * yB; pen([[xf, y0, an, vf], [xL, cap * 0.8, 90, v * (0.86 - 0.26 * hv)], [tp, cap + os - u / 2 * (1 - 0.2 * hv), 0, u * (1 - 0.2 * hv)], [tp + rx, cap * 0.79, 270, v * (0.78 - 0.24 * hv)], [W * 0.27, cap * 0.47, 208, k], [v / 2, cap * 0.235, 270, v], [W * 0.4, u / 2 - os, 0, u], [W * 0.9, cap * 0.47 - (z >= 0.5 ? k * 0.1 : 0), 82, k]], v, u); poly([xA, yA], [a0, 0], [b0, 0], [xB, yB], [xB - 4, yB + 5], [xA - 4, yA + 5]); if (z >= 0.5) { slab(a0, b0, 0, 1, 0, 0.85, sl, 1); if (hv < 0.35) { const ya = cap * 0.47, xa = W * 0.9; rect(xa - k * 0.45 - sL * 0.45, ya - Math.min(sT, U * 1.1), xa + k * 0.45 + sL * 0.45, ya); } } w = Math.max(W, b0 + (z >= 0.5 ? sL * 0.6 : 0)); break; }
    case '\u00bf': case '\u00a1': { const d = draw(ch === '\u00bf' ? '?' : '!', g); w = d.width; out.push(...d.contours); const n = out.length - d.contours.length, L = out.splice(n); out.push(...L.map(c => moved(c, x => w - x, y => xh - y))); break; }
    case '\u00ab': case '\u00bb': case '\u2039': case '\u203a': { const two = ch === '\u00ab' || ch === '\u00bb', h = xh * 0.3, m = xh * 0.5, t = Math.max(U, V * 0.7) * lerp(1, 0.8, hv), n = h * 0.72 * Math.min(1.15, wd), a = across(t, n, h), o = n * 0.45 + a * 1.1; w = n + a + (two ? o : 0); mirror1(ch === '\u00bb' || ch === '\u203a', w / 2, () => { for (const x of two ? [0, o] : [0]) poly([x, m], [x + n, m - h], [x + n + a, m - h], [x + a, m], [x + n + a, m + h], [x + n, m + h]); }); break; }
    default: return { contours: [], width: 0 };
  }
  return { contours: out, width: w };

  // ---- parts for more than one letter ----
  function cap2(x: number, o: Stem) { const f = 'MN'.includes(ch) ? 1 : g.cs, m = (q?: number) => q ? q * f : 0; stem(x, 0, cap, { v: Vc, ...o, fl: m(o.fl), fr: m(o.fr), hl: m(o.hl), hr: m(o.hr) }); }
  function lobe(x: number, xr: number, y0: number, y1: number, v: number, u: number, xs: number) { const m = (y0 + y1) / 2, soft = 1 - 0.75 * geo; xs = Math.max(xs - (xr - xs) * 0.17 * soft, Vc * 1.05); const xi = Math.max(Vc * 1.03, Math.min(xs + v * 0.1, xr - v - 0.9 * (m - y0 - u))), ko = kv(k, (xr - xs) * 2, y1 - y0), kj = kv(ki, (xr - v - xi) * 2, y1 - y0 - 2 * u), st = upright((xr - v - xi) * 1.4, y1 - y0 - 2 * u); add(P(x, y1).L(xs, y1).C(xr, m + st * so, 270, k + 0.07 * soft, ko).L(xr, m - st * so).C(xs, y0, 180, ko, k + 0.07 * soft).L(x, y0).L(x, y0 + u).L(xi, y0 + u).C(xr - v, m - st, 90, ki + 0.07 * soft, kj).L(xr - v, m + st).C(xi, y1 - u, 180, kj, ki + 0.07 * soft).L(x, y1 - u)); }
  function pt(x: number, y: number) { dot(x + pd / 2, y + pd / 2, pd / 2, rnd); }
  function comma(x: number, y: number) { const d = pd, n = Math.max(d * 0.95, 78 + d * 0.62); if (rnd > 0.5) { pt(x, y); add(P(x + d * 1.02, y + d * 0.52, 270).C(x + d * 0.12, y - n, 212, 0.6).L(x - d * 0.04, y - n + Math.max(18, d * 0.27)).dir(36).C(x + d * 0.55, y + d * 0.1, 88, 0.6).L(x + d * 0.5, y + d * 0.5)); } else if (z > 0.5) poly([x, y + d], [x, y], [x + d * 0.42, y], [x + d * 0.04, y - n * 0.85], [x + d * 0.46, y - n * 0.85], [x + d, y + d * 0.2], [x + d, y + d]); else { const c = 0.24 * ramp(V, 60, 130); poly([x + d * (0.02 + 0.5 * c), y + d], [x - d * (0.2 - 0.6 * c), y - n * (1 - 0.5 * c)], [x + d * (0.4 - 0.1 * c), y - n * (1 - 0.5 * c)], [x + d * 1.04, y + d]); } }
  function six() { const Vf = V * lerp(1.05 + 0.13 * z * (1 - ramp(V, 40, 95)), 0.98, hv) * g.ck * (1 + 0.11 * z * ramp(ct, 0.4, 0.65)); w = fw; const xt = w * 0.54, H = cap * 0.615, eo = { u: Uc, v: Vf, x: w * 0.94, y: 0.815, xc: xt, mid: cap * 0.6, lim: H + os + 28 }, dq = dz, pe = bowEnd(w, cap, { ...eo, kind: 'pen' }), te = dq > 0.001 ? mixE(pe, bowEnd(w, cap, { ...eo, kind: 'fig' }), dq) : pe; /* a ball, where 2 3 5 have one */ const top = H + os * 0.5, c = w * 0.5, m = (top - os) / 2, jx = Vf * 0.98, jy = H * 0.84, u = Uc * 0.97;
    add(P(...te.o, te.ao + 180).C(xt, cap + os, 180).C(0, cap * 0.35, 270, 0.62, 0.66).C(c, -os, 0).C(w, m, 90).C(c * 1.06, top, 180).C(jx, jy, tang(c * 1.06, top, jx, jy)).L(jx, jy + 6).dir(86).C(xt, cap + os - Uc, 0, lerp(0.66, ki, ramp(U, 12, 28)), lerp(0.62, ki, ramp(U, 12, 28))).C(...te.i, te.ai, ki).shut(te));
    add(P(w - Vf, m, 90, ki).C(c, top - u, 180).C(Vf, m, 270).C(c, Uc - os, 0).C(w - Vf, m, 90), true); if (V < 40) { const [o, h] = out.slice(-2), low = (k: number) => (a: Point, b: Point) => Math.min(a[0], b[0]) < k && Math.max(a[0], b[0]) < w * 0.6 && Math.min(a[1], b[1]) < u, i = curveTo(h, low(Vf * 1.5)), j = curveTo(o, low(Vf * 0.5)), e = (c: Contour, i: number) => { const a: Point = i ? last(c.segs[i - 1]) : [c.x, c.y], b = last(c.segs[i]); return a[0] < b[0] ? a : b; }; if (i >= 0 && j >= 0) { const y0 = e(h, i)[1], y1 = lerp(y0, Math.min(e(o, j)[1], y0 + (top - u - y0) * 0.35), clamp((40 - V) / 12, 0, 1)), lo = Uc - os, hi = top - u, f = (y: number) => y <= y0 ? lo + (y - lo) * (y1 - lo) / (y0 - lo) : hi - (hi - y) * (hi - y1) / (hi - y0); h.segs = h.segs.map((s, n): Seg => { if (s[0] === 'L') return s; const q: Curve = [...s], a: Point = n ? last(h.segs[n - 1]) : [h.x, h.y], b = last(s), L = Math.min(a[0], b[0]) < Vf * 1.5; if (L) { if (Math.abs(a[0] - Vf) < 2) { q[2] = f(s[2]); } if (Math.abs(b[0] - Vf) < 2) { q[4] = f(s[4]); q[6] = f(s[6]); } } return q; }); if (Math.abs(h.x - Vf) < 2) h.y = f(h.y); /* the white is widest to the left where the outside is: with different heights the stroke swells below */ apart([h, i], [o, j], Math.min(Vf, u) * 0.8 * clamp((40 - V) / 8, 0, 1)); const hiL = (k: number) => (a: Point, b: Point) => Math.min(a[0], b[0]) < k && Math.max(a[0], b[0]) < w * 0.7 && Math.max(a[1], b[1]) > H * 0.85 && Math.max(a[1], b[1]) < top + 3, m2 = curveTo(h, hiL(Vf * 1.5)), n2 = curveTo(o, hiL(jx + 2)); if (m2 >= 0 && n2 >= 0) apart([h, m2], [o, n2], Math.min(Vf, u) * 0.8 * clamp((40 - V) / 8, 0, 1)); } } }
  function dot(cx: number, cy: number, r: number, rnd: number) { const kk = lerp(1, 0.5523, rnd); if (rnd < 0.02) return rect(cx - r, cy - r, cx + r, cy + r); const R = r * lerp(1, 1.06, rnd); add(P(cx + R, cy, 90, kk).C(cx, cy + R, 180).C(cx - R, cy, 270).C(cx, cy - R, 0).C(cx + R, cy, 90)); }
  // a stem that goes down and turns to the left: g, j. xr: right edge of the stem, xb: lowest place, xe: the end
  function hook(xr: number, y1: number, xb: number, d: number, xe: number, big: 0 | 1) { // big: g, where the end comes up; j has a short level tail
    const xl = xr - V, u = U * 0.98, up = big ? Math.min(-d * lerp(0.36, 0.4, form), -d - Math.max(u, tm) - 34) : 8, ys = d + Math.min(-d * 0.95, (xr - xb) * 0.95 + 20), e = half(armEnd(-xb - V * 0.12, -d, -xe, u, { plain: 1, floor: big ? os + 26 : -1e4, fall: up, r: Math.min(rd, 60), far: Math.min(1.6, 92 / Math.min(rd, 60)), bh: xh * 0.17, turned: big ? lerp(0.88, 0.6, z) : 0 }), 0, 0);
    const q = P(xr, y1).L(xr, ys).dir(270).C(xb + V * 0.12, d, 180, k).C(...e.o, e.ao); over(q, e).C(clamp(xb + V * 0.05, e.i[0] + 8, Math.max(e.i[0] + 9, xl - 0.12 * V - 8)), d + u, 0, ki).C(xl, ys + 8, 90, ki).L(xl, y1); add(q);
  }
  // the g with two storeys, for book and slab serifs: a small bowl, a link, a flat loop and an ear
  function gee() {
    w = nW * (1.06 + 0.04 * old); const v = Math.min(w * 0.3, Vo * lerp(lerp(0.92, 0.98 - 0.1 * ramp(ct, 0.5, 0.85), z), 0.95 - 0.2 * di, hv)), u = Math.min(U * lerp(lerp(0.95, 1.08, z), 0.95, hv), xh * 0.14), bL = w * 0.05, bR = w * 0.87, bB = xh * 0.35, D = desc * (1 + 0.08 * (1 - old)), t = clamp(V * lerp(0.8, 0.68, hv), u, xh * 0.18), yT = lerp(68, 84, hv), wr = w * 1.0, vl = Math.max(u, v * lerp(0.68, 0.56, di) * (1 + 0.1 * z)), vr = Math.max(u, v * lerp(0.78, 0.7, di) * (1 + 0.1 * z)), lx = w * 0.055, lt = Math.max(u * 1.05, V * 0.5), ly = (bB + yT) / 2 + 8;
    round(bL, bR, bB, xh + os, v, u); const on = (x: number) => (bB + xh + os) / 2 - (xh + os - bB) / 2 * Math.sqrt(Math.max(0, 1 - ((x - (bL + bR) / 2) / (bR - bL) * 2) ** 2)) + u * 0.5; // the lower edge of the bowl
    const yl = lerp(D, yT - t, 0.47), yr = lerp(D, yT, 0.5);
    const xa = w * 0.27, ya = on(xa) + u * 0.2, xe = w * 0.34 + lt * 0.3, ye = on(xe), tilt = (dx: number, dy: number) => 0.6 * Math.atan2(dy, dx) * 180 / Math.PI; // the link turns in one curve
    add(P(xa, ya, 180 + tilt(xa - lx, ya - ly)).C(lx, ly, 270).C(w * 0.24, yT - t * 0.82, 332, 0.7, 0.5).dir(204).C(0, yl, 270, 0.72, 0.62).C(w * 0.47, D, 0).C(wr, yr, 90).C(w * 0.52, yT + 2, 178, 0.62, 0.7).L(w * 0.36, yT + 7).dir(178).C(lx + lt, ly + 8, 90, 0.6).C(xe, ye, tilt(xe - lx - lt, ye - ly - 8), 0.62));
    const xi = w * lerp(0.4, 0.62, ramp(w / (yT - D), 1.7, 2.8)); add(P(xi, yT - t).L(Math.max(xi + 1, w * 0.52), yT - t) /* a wide flat loop: the white starts later, so the upper left stroke keeps its weight */.dir(0).C(wr - vr, yr - 2, 270, 0.66, 0.56).C(w * 0.47, D + u, 180, ki).C(vl, yl + u * 0.4, 90, ki).C(xi, yT - t, 0, 0.64, 0.6), true);
    const ear = w * lerp(1.02, 1.05, dz) + sL * 0.12, eh = Math.max(sT * 0.9, V * 0.42, U * 0.66); // the ear
    if (dz < 0.5) { const cy = (xh + os + bB) / 2, ry = (xh + os - bB) / 2, rx = (bR - bL) / 2, y0 = xh + os - ry * 0.27, xs = (bL + bR) / 2 + rx * Math.sqrt(1 - ((y0 - cy) / ry) ** 2), s = (xh + os * 0.4 - y0) / (ear - xs); add(P(xs - 14, y0 - 14 * s).L(xs - 14, y0 - 14 * s - Math.min(eh, u)).L(xs + v * 0.3, y0 + v * 0.3 * s - eh).L(ear, xh + os * 0.4 - eh).L(ear, xh + os * 0.4)); // it leaves the shoulder and rises a little, so that the top of the bowl stays a whole curve
    } else {
      if (di > 0.5) { const r = clamp(V * LB(0.42, 0.34), 14, 62), X = ear - r * 0.6, Y = xh - r * 0.72, n = Math.max(10, u * 0.95), bx = bR - (bR - bL) * 0.13, by = xh + os - (xh - bB) * 0.2; dot(X, Y, r, 1); add(P(bx - n * 0.5, by - n * 0.5, 62).C(X - r * 0.1, Y + r * 1.02, 0, 0.6).L(X, Y + r * 1.02 - n * 1.1).dir(180).C(bx + n * 0.6, by - n * 0.9, 240, 0.6)); return; }
      const r = clamp(V * 0.42, 15, 60), n = clamp(U * 0.9, 10, r * 1.3), rx = (bR - bL) / 2, ry = (xh + os - bB) / 2, xb = (bL + bR) / 2 + rx * 0.7 - Math.min(v, u) * 0.5, ya = (xh + os + bB) / 2 + ry * 0.7 - Math.min(v, u) * 0.4, tp = xh + r * 0.28; // a stroke that swells into a drop
      add(P(xb - n * 0.45, ya, 50).C(ear - r * 0.85, tp, 4, 0.6).C(ear, tp - r * 0.92, 270, 0.62).C(ear - r * 0.8, tp - r * 1.72, 176, 0.6).C(xb + n * 0.5, ya - n * 0.6, 222, 0.7)); }
  }
  function vee(x: number, h: number, base: number, W: number, a: number, b: number) { // v and V: thick stroke left. The strokes get a little thinner to the point, so it does not get dark
    const pt = lerp(lerp(0.96, 0.5, ramp(ct, 0.1, 0.9)), 0.42, old * z * ramp(ct, 0.3, 0.55)), A = across(a, W / 2 - a / 2, h), B = across(b, W / 2 - b / 2, h), f = Math.min(A, (A + B) / 2) * pt * (1 - pts) + 1.5 * pts, m = x + W / 2 + (A - B) * 0.28, t = lerp(0.97, 0.89, ramp(V, 90, 170)) - 0.07 * z * (1 - ramp(ct, 0.5, 0.8));
    base -= past(h); const x1 = m - f / 2, x2 = m + f / 2, q0 = pts ? h / (h - base) : 1, iL: Point = [x + A, h], dL: Point = [x + (x1 - x) * q0 + A * lerp(t, 1, pts), 0], iR: Point = [x + W - B, h], dR: Point = [x + W + (x2 - x - W) * q0 - B * lerp(t, 1, pts), 0]; // inner lines, going down to the base line
    const c = cross(iL, dL, iR, dR); poly([x, h], [x + A, h], c, [x + W - B, h], [x + W, h], [x2, base], [x1, base]);
    const sa = (x1 - x) / h, sb = (x2 - x - W) / h; const ro = inner(W - A - B); slab(x, x + A, h, -1, 0.86, 0.8, sa, 1e4, ro); slab(x + W - B, x + W, h, -1, 0.8, 0.84, sb, ro); return x + W;
  }
  function cross(a: Point, b: Point, c: Point, d: Point): Point { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / (x1 * y2 - y1 * x2); return [a[0] + x1 * t, a[1] + y1 * t]; }
  function why() {
    const W = nW * (1.14 + 0.01 * geo - 0.24 * z - 0.06 * lng + 0.02 * z * hv), h = xh, A = across(Vd, W / 2 - Vd / 2, h), B = across(thin, W / 2 - thin / 2, h), m = W / 2 + (A - B) * 0.28, f = Math.min(A, (A + B) / 2) * lerp(0.96, 0.86, ct), t = lerp(0.97, 0.9, ramp(V, 90, 170));
    const xL = m - f / 2, xR = m + f / 2, s = (W - xR) / h, ry = (y: number) => xR + s * y, end = desc, foot = false, bend = form < 0.12 && z < 0.3 ? 0 : 1; // ry: the right edge at height y
    const c = cross([A, h], [xL + A * t, 0], [W - B, h], [xR - B * t, 0]), ang = Math.atan2(h, W - xR) * 180 / Math.PI, yj = (xL - xR + B) / (s + xL / h), xj = xR + s * yj - B; // yj: where the left stroke meets the tail
    const q = P(0, h).L(A, h).L(...c).L(W - B, h).L(W, h);
    if (bend > 0.02) { // the tail goes on straight and then turns to the left; round forms keep it straight
      const u = Math.max(U * lerp(1, 1.05, z), thin * 0.85), y0 = end * lerp(0.62, lerp(lerp(0.22, 0.4 + 0.2 * dz, z), 0.5, di), bend), r = (y0 - end) / sin(ang), xb = ry(end) - r * lerp(0.68, lerp(0.95, 0.72, ramp(ct, 0.3, 0.5)), z) * bend, xe = Math.min(xb - 20, xb - (nW * lerp(lerp(0.17, 0.16, old), 0.13, di) + V * lerp(0.1, 0.02, di) + dz * rd * lerp(1.15, 1.35, di) * (1 - 0.35 * ramp(V, 85, 135))) * bend * (1 - 0.45 * nar * (1 - z))), e = half(armEnd(-xb, -end, -xe, lerp(B * 0.9, u, bend), { plain: 1, fall: 8, r: Math.min(rd, 60) * lerp(1, 0.9, dz * (1 - di)), far: Math.min(lerp(1.5, 1.02, dz * (1 - di)), 92 / Math.min(rd, 60)), bh: xh * 0.16 }), 0, 0), yi = Math.min(yj - 10, y0 + u * 0.55), xi = ry(yi) - B;
      q.L(ry(y0), y0).C(xb, end, 180, 0.62).C(...e.o, e.ao); over(q, e).C(Math.max(e.i[0] + 8, Math.min(xb - u * 0.12, ry(end + u) - B * 1.25)), end + u, 0, 0.6).C(xi, yi, ang, 0.62).L(xj, yj);
    } else q.L(ry(end), end).L(ry(end) - B, end).L(xj, yj);
    add(q); if (foot) slab(ry(end) - B, ry(end), end, 1, 1.05, 0.85, s); // a slab under the straight tail
    const ro = inner(W - A - B); slab(0, A, h, -1, 0.86, 0.8, xL / h, 1e4, ro); slab(W - B, W, h, -1, 0.8, 0.84, -s, ro); return W;
  }
  function dubya(h: number, W: number, a: number, b: number) { // W: the full width
    let q = W * 0.44, A = 0, B = 0; for (let n = 0; n < 5; n++) { const lean = q * 0.5; A = across(a, lean, h); B = across(b, lean, h); q = (W - A * 0.45 - B * 0.55) / 2; } const pt = lerp(lerp(0.95, 0.55, ramp(ct, 0.1, 0.9)), 0.5, old * z * ramp(ct, 0.3, 0.55)), f = (A + B) / 2 * pt * (1 - pts) + 1.5 * pts, t = lerp(lerp(0.985, 0.88, ramp(V, 80, 170)), 1, pts), low = -9 * old - past(h), hi = h + past(h) * 0.8, q0 = pts ? h / (h - low) : 1, q1 = pts ? h / hi : 1;
    const m1 = W * 0.27 + (A - B) * 0.14, m2 = W * 0.73 + (A - B) * 0.14, top = W / 2, F = f * 1.0; // two points below, one above
    const l1 = m1 - f / 2, r1 = m1 + f / 2, l2 = m2 - f / 2, r2 = m2 + f / 2, tl = top - F / 2, tr = top + F / 2;
    const at = (a: number, b: number, k: number) => a + (b - a) * k; // where an edge that runs to a sharp point crosses the line
    const c1 = cross([A, h], [at(0, l1, q0) + A * t, 0], [at(l1, tl, q1), h], [at(tl, r1, q0) - B * t, 0]), c2 = cross([at(r2, tr, q1), h], [at(tr, l2, q0) + A * t, 0], [W - B, h], [at(W, r2, q0) - B * t, 0]), cm = cross([at(r1, tl, q1) + B * t, h], [at(tl, r1, q0), 0], [at(l2, tr, q1) - A * t, h], [at(tr, l2, q0), 0]);
    poly([0, h], [A, h], c1, [tl, hi], [tr, hi], c2, [W - B, h], [W, h], [r2, low], [l2, low], cm, [r1, low], [l1, low]);
    const ro = tl - A - 24; slab(0, A, h, -1, 0.86, 0.62, l1 / h, 1e4, ro); slab(W - B, W, h, -1, 0.62, 0.84, (r2 - W) / h, W - B - tr - 24); return W;
  }
  function ex(h: number, W: number, a: number, b: number) {
    const i = W * 0.035, A = across(a, W - a - i, h), B = across(b, W - b - i, h), sh = ramp(V, 100, 180) * V * 0.015; // the thin stroke steps aside at the crossing, or it looks bent
    bar4(W - A, 0, i * 0.8, h, A); const L0 = [0, 0], R1 = [W - B - i, h];
    const at = (y: number) => L0[0] + (R1[0] - L0[0]) * y / h; bar4(0, 0, at(h * 0.5) - sh, h * 0.5, B, B * 0.97); bar4(at(h * 0.5) + sh, h * 0.5, R1[0], h, B * 0.97, B);
    const sb = R1[0] / h, sa = (i * 0.8 - W + A) / h; const ro = inner(W - A - B), rt = inner(W - B - i * 1.8 - A); slab(0, B, 0, 1, 0.78, 0.82, sb, 1e4, ro); slab(W - A, W, 0, 1, 0.82, 0.84, sa, ro); slab(i * 0.8, i * 0.8 + A, h, -1, 0.84, 0.82, -sa, 1e4, rt); slab(W - B - i, W - i, h, -1, 0.82, 0.85, -sb, rt); return W;
  }
  function kay(x: number, W: number, a: number, b: number, y0: number, top: number, r = 0.24) { // the thin arm meets the stem, the thick leg leaves the arm. y0: lowest place of the arm on the stem
    const h = ch === 'K' ? cap : xh;
    if (z >= 0.5 && ct < 0.32) { // even strokes and serifs: a short bar joins the arm and the leg to the stem, so the joint does not get dark
      const hx = W * 0.97, yb = h * (ch === 'K' ? 0.5 : 0.47), u = Math.min(U, b) * 0.9 / 2, xb = x + (W - x) * lerp(0.17, 0.12, ramp(V, 80, 140)), A = across(a, W - a - xb, yb), B = across(b, hx - b - xb, top - yb), ka = (hx - B - xb) / (top - yb - u), kl = (W - A - xb) / (yb - u), X = cross([hx, top], [hx - ka * top, 0], [W, 0], [W - kl * top, top]);
      rect(x - V * 0.2, yb - u, xb + 3, yb + u); poly([xb, yb - u], [W - A, 0], [W, 0], X, [hx, top], [hx - B, top], [xb, yb + u]);
      slab(hx - B, hx, top, -1, 0.5, 0.8, -ka, hx - B - x - 24 - (ch === 'K' ? kH * g.cs * sL : 0)); slab(W - A, W, 0, 1, 0.5, 0.95, -kl, ch === 'K' ? 1 : W - A - x - kF * 0.9 * sL - 24); return; }
    const q = z * ramp(ct, 0.5, 0.75); y0 += h * 0.055 * q; r *= 1 - 0.45 * q; // high contrast: the joint stands higher and nearer to the stem, so the leg leans outwards as in published faces (27 to 39 degrees)
    const i = W * (0.03 + 0.03 * q), hx = W - i; let B = b * 1.2, sl = 1; for (let n = 0; n < 6; n++) { sl = (top - y0) / (hx - x); B = b * Math.hypot(1, sl) / sl; } // sl: slope of the lower edge
    const yu = y0 + B * sl, jx = x + (hx - x) * r; const y2 = y0 + 0.35 * B * sl * z; poly([x - V * 0.2, y2], [x, y2], [jx, y0 + (jx - x) * sl], [hx, top], [hx - B, top], [x, yu], [x - V * 0.2, yu]);
    const lo = (t: number) => y0 + (t - x) * sl, jy = lo(jx), A = across(a, W - jx - a, jy), k = (jx - W + A) / jy; // the leg: both edges run up into the arm
    const e = (y0 - x * sl + W * sl) / (1 - k * sl), pt = (X: number, y: number, d: number): Point => [X + k * d, y + d]; poly([W - A, 0], [W, 0], pt(W + k * e, e, 0), pt(W + k * e, e, 0.4 * B * sl * 0.5), pt(jx, jy, 0.4 * B * sl * 0.5), [jx, jy]);
    slab(hx - B, hx, top, -1, 0.5, 0.8, -1 / sl, hx - B - x - 24 - (ch === 'K' ? kH * g.cs * sL : 0)); slab(W - A, W, 0, 1, 0.5, 0.95, k, ch === 'K' ? 1 : W - A - x - kF * 0.9 * sL - 24); // the leg of K and R stands on its outer serif only
  }
  function zed(W: number, h: number, u: number, a: number) {
    const A = across(a, W - a, h - 2 * u) * 1.0, i = W * 0.03; rect(i, h - u, W - i * 0.4, h); rect(0, 0, W, u); poly([0, u * 0.98], [0, u * 0.55], [A * 0.9, u * 0.55], [A, u * 0.98], [W - i * 0.4, h - u * 0.98], [W - i * 0.4, h - u * 0.55], [W - i * 0.4 - A * 0.9, h - u * 0.55], [W - i * 0.4 - A, h - u * 0.98]);
    beak(i, h - u - sL * 0.9 - 12 * z, h - u, -1, u); beak(W, u + sL * 0.95 + 12 * z, u, 1, u);
  }
}
