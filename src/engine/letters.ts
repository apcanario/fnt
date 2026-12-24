// The letters, drawn by rules. Units: 1/1000 of the font size, small letters are 500 high.
// Each letter is a set of closed outlines that may overlap (fill: nonzero). A contour is {x, y, segs};
// a seg is ['L', x, y] or ['C', x1, y1, x2, y2, x, y]. Outer and inner edge are drawn on their own:
// so a curve can be thin at a join, and a counter can be squarer than the outside.
import type { Contour, Letter, Plan, Point, Seg, Values } from './types.ts';

const rad = (d: number) => d * Math.PI / 180, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ramp = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cos = (a: number) => Math.cos(rad(a)), sin = (a: number) => Math.sin(rad(a));

// direction of a curve that starts level at (x0, y0) and ends at (x, y); f: where the tangents meet, as a part of the way. 0.55 is a circle
const tang = (x0: number, y0: number, x: number, y: number, f = 0.58) => Math.atan2(y - y0, (x - x0) * (1 - f)) * 180 / Math.PI;

class Path { // a pen that remembers its direction; angles in degrees, 0 = right, 90 = up
  x: number; y: number; x0: number; y0: number; a: number; k: number; segs: Seg[] = [];
  constructor(x: number, y: number, a: number, k: number) { this.x0 = this.x = x; this.y0 = this.y = y; this.a = a; this.k = k; }
  L(x: number, y: number) { if (Math.hypot(x - this.x, y - this.y) > 0.01) { this.a = Math.atan2(y - this.y, x - this.x) * 180 / Math.PI; this.segs.push(['L', x, y]); this.x = x; this.y = y; } return this; }
  dir(a: number) { this.a = a; return this; }
  // a curve that arrives with direction a; the handles go k of the way to the place where the two tangents meet
  C(x: number, y: number, a: number, k = this.k, k2 = k) {
    const u = [cos(this.a), sin(this.a)], v = [cos(a), sin(a)], dx = x - this.x, dy = y - this.y, D = Math.hypot(dx, dy), det = u[0] * v[1] - u[1] * v[0];
    let p = (dx * v[1] - dy * v[0]) / det, q = (u[0] * dy - u[1] * dx) / det;
    if (!(Math.abs(det) > 0.03 && p > 0 && p < 1.4 * D)) p = 0.62 * D;
    if (!(Math.abs(det) > 0.03 && q > 0 && q < 1.4 * D)) q = 0.62 * D;
    const th = Math.abs(((a - this.a) % 360 + 540) % 360 - 180), z = th < 8 || th > 150 ? 1.19 : 4 / 3 * Math.tan(rad(th / 4)) / Math.tan(rad(th / 2)) / 0.5523; k = Math.min(0.92, k * z); k2 = Math.min(0.92, k2 * z); // a short arc needs longer handles
    this.segs.push(['C', this.x + u[0] * p * k, this.y + u[1] * p * k, x - v[0] * q * k2, y - v[1] * q * k2, x, y]);
    this.x = x; this.y = y; this.a = a; return this;
  }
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
interface Shape extends Plan {
  asc: number; desc: number;            // ends of b and p
  os: number;                           // how far a round letter passes the line
  ct: number; old: number;              // contrast; from slab to book serif
  k: number; ki: number; hv: number;    // roundness outside and inside; how heavy
  cO: number; Vo: number;               // counter and side of o
  th: number; J: number;                // how thick the level strokes are; the thin place at a join
  Vc: number; Uc: number;               // strokes of the capitals
  Vd: number; thin: number;             // thick and thin slanted stroke
  sT: number; sBx: number; sBy: number; // a serif: thickness, and its curve
  cup: number; tm: number;              // how hollow a foot is; the least thickness of an end
}
export function plan(p: Values): Shape {
  const { V, U, wd, form, sL } = p, g = { ...p } as Shape; g.xh = 500; g.cap = 700; g.asc = 745; g.desc = -228; g.os = lerp(12, 10, form);
  g.ct = 1 - U / V;                                     // contrast: 0 is equal strokes
  g.z = Math.min(1, sL / 34);                           // the end parts of curves grow in with the first part of Serifs
  g.k = lerp(0.5523, 0.6, form); g.ki = lerp(0.5523, 0.625, form); g.hv = ramp(V, 95, 165); // hv: how heavy
  const nar = clamp((1 - wd) / 0.45, 0, 1) * (0.4 + 0.6 * g.hv); g.k += 0.05 * nar; g.ki += 0.05 * nar; // narrow letters have straighter sides   // roundness, outside and inside
  const fat = V - 80, sq = 1 - 0.8 * g.hv * Math.max(0, 1 - wd); // heavy and narrow: the counters get narrower too, or the letter is only heavy
  g.cN = Math.max(60, (lerp(274, 246, ramp(form, 0, 0.5)) - 0.55 * fat + 8 * g.z) * wd * sq); g.cO = Math.max(70, (272 + 94 * (1 - form) ** 2 - 0.55 * fat) * wd * sq);
  g.Vo = V * lerp(1.04, 1.07, g.ct) * (1 - 0.06 * g.hv); g.geo = 1 - ramp(form, 0, 0.35); // geo: how near to true circles
  g.th = ramp(U, 10, 48); g.J = Math.max(Math.min(U, 15), Math.min(U * lerp(0.78, 0.95, ramp(g.ct, 0.35, 0.6)), V * 0.56));        // round side; thin place at a join
  g.Vc = V * 1.08; g.Uc = U * 1.03; g.Vd = V * 0.98;                            // capital stem; thick slanted stroke
  g.thin = lerp(V * 0.94, U * 1.04, Math.min(1, g.ct * 1.6)); g.thin = Math.max(g.thin, U * 1.0); // thin slanted stroke
  const cv = p.curve; // how round the serifs are
  g.old = ramp(cv, 0.08, 0.6) * g.z;                    // 0: slab, square serifs; 1: book serif, with a curve, a slope and drops
  g.sT = clamp(V * lerp(0.1, 1, p.thick), 10, 120) * Math.min(1, sL / 22); g.sBy = cv * Math.min(74, sL * 1.05); g.sBx = lerp(0.12, 0.97, ramp(cv, 0, 0.7));
  g.cup = 6 * g.old * Math.min(1, sL / 45);             // feet are a little hollow
  g.tm = Math.max(U, V * 0.46);                         // the least thickness of an end: it does not fall with the hairline
  return g;
}

type End = { o: Point; i: Point; ao: number; ai: number; mid?: Point[] }; // the end of a stroke, see `open`
type Tip = Pick<End, 'o' | 'i'>;
type Drop = Tip & { c: Point; r: number };
type EndPlace = { u: number; v: number; x: number; y?: number; xc?: number; side?: number; plain?: number; lim?: number };
type Stem = { v?: number; fl?: number; fr?: number; hl?: number; hr?: number; flag?: boolean };

export function draw(ch: string, g: Shape): Letter {
  const { V, U, wd, form, sL, xh, cap, asc, desc, os, ct, old, z, hv, th, geo, k, ki, cN, cO, Vo, J, Vc, Uc, Vd, thin, sT, ap, tm, cup } = g;
  const out: Contour[] = [], P = (x: number, y: number, a = 0, kk = k) => new Path(x, y, a, kk);
  const add = (q: Path, hole = false) => { if (Math.hypot(q.x - q.x0, q.y - q.y0) > 0.01) q.L(q.x0, q.y0); const c = { x: q.x0, y: q.y0, segs: q.segs }; out.push((area2(c) > 0) === !hole ? c : reverse(c)); };
  const poly = (...pts: Point[]) => { const q = P(...pts[0]); for (const t of pts.slice(1)) q.L(...t); add(q); };
  const rect = (x0: number, y0: number, x1: number, y1: number) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const mirror = (fn: () => void, w: number) => { const n = out.length; fn(); for (let i = n; i < out.length; i++) out[i] = reverse(moved(out[i], x => w - x, y => y)); };
  const turn = (fn: () => void, w: number, h: number) => { const n = out.length; fn(); for (let i = n; i < out.length; i++) out[i] = moved(out[i], x => w - x, y => h - y); };

  // ---- serifs ----
  // half a serif from the edge of a stem at x (going to it from the tip); s: -1 left, +1 right; up: +1 foot, -1 head
  const tip = (q: Path, x: number, y: number, L: number, s: number, up: number, outwards: boolean) => { // adds the points of one side, stem to tip (outwards) or tip to stem
    if (L < 0.5) return q.L(x, y); if (g.sBy < 0.5) { const X = x + s * L, t = y + sT * up; return outwards ? q.L(x, t).L(X, t).L(X, y) : q.L(X, y).L(X, t).L(x, t); } const bx = L * g.sBx, by = g.sBy, X = x + s * L, t = sT * up;
    if (outwards) { q.L(x, y + t + by * up).dir(-90 * up).C(x + s * bx, y + t, s > 0 ? 0 : 180, 0.55); return q.L(X, y + t).L(X, y); }
    if (cup > 0.5 && q.y === y && Math.abs(X - q.x) > 2 * L) { const D = X - q.x; q.segs.push(['C', q.x + D * 0.3, y + cup * 1.3 * up, X - D * 0.3, y + cup * 1.3 * up, X, y]); q.x = X; q.y = y; } // the hollow foot
    q.L(X, y).L(X, y + t).L(x + s * bx, y + t).dir(s > 0 ? 180 : 0); return q.C(x, y + t + by * up, 90 * up, 0.55);
  };
  // a stem with its serifs: fl, fr at the foot, hl, hr at the head (parts of sL). flag: the head slopes as in a book serif
  const stem = (x: number, y0: number, y1: number, o: Stem = {}) => {
    const v = o.v ?? V, { fl = 0, fr = 0, hl = 0, hr = 0, flag = false } = o, q = P(x, (y0 + y1) / 2);
    fl ? tip(q, x, y0, fl * sL, -1, 1, true) : q.L(x, y0); fr ? tip(q, x + v, y0, fr * sL, 1, 1, false) : q.L(x + v, y0);
    if (flag && sL > 0) {
      const L = sL * 0.86 * hl, d = old * (L + v) * 0.27, e = old * 7, t = sT * lerp(1, 1.0, old), bx = L * g.sBx, by = g.sBy * 1.1;
      q.L(x + v, y1 + e * z).L(x - L, y1 - d).L(x - L, y1 - d - t).L(x - bx, y1 - d - t).dir(0); by > 0.5 ? q.C(x, y1 - d - t - by, -90, 0.55) : q.L(x, y1 - d - t);
    } else { hr ? tip(q, x + v, y1, hr * sL, 1, -1, true) : q.L(x + v, y1); hl ? tip(q, x, y1, hl * sL, -1, -1, false) : q.L(x, y1); }
    add(q);
  };
  const FLAG: Stem = { hl: 1, flag: true };

  // ---- curves ----
  const round = (x0: number, x1: number, y0: number, y1: number, v: number, u: number) => { // a closed bowl
    const m = (y0 + y1) / 2, c = (x0 + x1) / 2, one = (a: number, b: number, l: number, h: number, kk: number, hole = false) => add(P(b, m, 90, kk).C(c, h, 180).C(a, m, 270).C(c, l, 0).C(b, m, 90), hole);
    one(x0, x1, y0, y1, k); one(x0 + v, x1 - v, y0 + u, y1 - u, ki, true);
  };
  // where a curve goes into a stem it runs on in its own direction, a little way, so that nothing sticks out
  const into = (x: number, y: number, a: number, d: number): Point => { const k = Math.tan(rad(a)), e = Math.min(d, 26 / Math.max(0.1, Math.abs(k))); return [x - e, y - e * k]; };
  // an arch from a stem with its right edge at x, over a counter c, down to a stem of its own
  const arch = (x: number, c: number, o: { v?: number; y0?: number; foot?: boolean; fl?: number; fr?: number; from?: boolean } = {}) => {
    const v = o.v ?? V, h = xh, u = U * 0.98, xr = x + c + v, nt = lerp(0.125, 0.15, form) * xh + old * 14, yo = h - nt, yi = yo - Math.max(J * lerp(1.75, 1.5, form), 18, 0.8 * J / cos(tang(x + (c + v) * 0.47, h + os, x, yo) + 180)), top = h + os, y0 = o.y0 ?? 0, ys = h - lerp(0.43, 0.39, form) * Math.min(xh, c * 1.45 + 110), ysi = ys - 4 - 18 * hv;
    const xo = x + (c + v) * lerp(0.485, 0.46, form), xi = lerp(xo - u * 0.3, x + c * 0.5, th), ti = Math.min(top - u, yo + (top - yo) * Math.sqrt(1 - Math.min(0.99, (xo - xi) / (xo - x)) ** 2) - u * 0.8), ao = tang(xo, top, x, yo) + 180, ai = tang(xi, ti, x, yi, lerp(0.62, lerp(0.7, 0.78, form), th)) + 180, dv = v * 0.2, q = P(x, yo, ao).C(xo, top, 0).C(xr, ys, -90);
    if (o.foot) { tip(q, xr, 0, sL * (o.fr ?? 1), 1, 1, true); tip(q, x + c, 0, sL * (o.fl ?? 1), -1, 1, false); } else q.L(xr, y0).L(x + c, y0);
    q.L(x + c, ysi).dir(90).C(xi, ti, 180, ki).C(x, yi, ai + 180, ki);
    if (o.from) { // the second bow of m comes out of the first one: go back along the outer edge until it is inside the first bow
      const a = 0.54 * (c + v), t = Math.tan(rad(ao)), over = (d: number) => yo - d * t - ys - (top - ys) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d / a)) ** 2)); let d = 0; while (d < a && over(d) > -u * 0.25) d += 2; const yb = Math.min(ys, yi, yo - d * t) - 10; q.L(x, yb).L(x - 0.45 * v, yb).L(x - d, yo - d * t); }
    else q.L(...into(x, yi, ai, dv)).L(...into(x, yo, ao, v * 0.6)); add(q); return xr;
  };
  // a bowl that hangs on a stem with its right edge at x (mirror it for d, q, g, a)
  const bowl = (x: number, c: number) => {
    const h = xh, v = Vo, xr = x + c + v, m = h / 2, T = h + os, B = -os, ax = v + c * 0.52, cx = xr - ax, G = geo * 0.85;
    const cut = (rx: number, ry: number) => { const q = Math.max(-0.97, (x - cx) / rx), r = Math.sqrt(1 - q * q); return [m + ry * r, Math.atan(-ry * q / rx / r) * 180 / Math.PI]; }, [co, ca] = cut(ax, T - m), [ci, cb] = cut(ax - v, T - U - m); // where the two circles meet the stem
    const nt = lerp(lerp(0.115, 0.14, form) * xh + old * 10, h - co, G), gap = Math.max(lerp(J * lerp(1.75, 1.6, form), (co - ci) * 0.9, G), 18, 0.8 * J / cos(tang(x + (c + v) * 0.405, T, x, h - nt) + 180)), xt = lerp(x + (c + v) * 0.405, cx, G), xi = lerp(lerp(xt - U * 0.2, x + c * 0.5, th), cx, G), dT = Math.max(0, T - U - (h - nt + (T - h + nt) * Math.sqrt(1 - Math.min(0.99, Math.max(0, xt - xi) / (xt - x)) ** 2) - U * 0.8)) * (1 - G); // dT: the inner edge stays under the outer one
    const a = lerp(tang(xt, T, x, h - nt) + 180, ca, G), ai = lerp(tang(xi, T - U - dT, x, h - nt - gap, lerp(0.62, lerp(0.68, 0.76, form), th)) + 180, cb, G);
    const q = P(x, h - nt, a).C(xt, T, 0).C(xr, m, 270).C(xt, B, 180).C(x, nt, 180 - a).L(x - V * 0.25, nt + V * 0.2).L(x - V * 0.25, nt + gap + V * 0.2).L(x, nt + gap).dir(-ai)
      .C(xi, B + U + dT, 0, ki).C(xr - v, m, 90, ki).C(xi, T - U - dT, 180, ki).C(x, h - nt - gap, 180 + ai, ki).L(x - V * 0.25, h - nt - gap - V * 0.2).L(x - V * 0.25, h - nt - V * 0.2); add(q); return xr;
  };
  // the end of an open curve. Sans: a cut that is level (square forms) or across the stroke (round forms). Serif: a wedge with an upright face
  const flat = ramp(form, 0.1, 0.5);
  // c, C, G, e: outer and inner edge with two ends. t: {x, y} of the upper end, b: of the lower end, on the outer edge
  const open = (w: number, h: number, o: { v?: number; u?: number; tx?: number; ty?: number; bx?: number; by?: number; cap?: boolean; lim?: number; be?: End }) => {
    const v = o.v ?? Vo, u = o.u ?? U, T = h + os, B = -os, m = h * 0.5, xt = w * 0.53, xb = w * 0.54;
    const te = topEnd(w, h, { u, v, x: o.tx ?? w * 0.965, y: o.ty, side: o.cap ? 0 : 1, lim: o.lim ?? h * 0.5 + 17 }), be = o.be ?? lowEnd(w, h, { u, v, x: o.bx ?? w * 0.985, y: o.by, lim: h * 0.5 - 17 });
    const q = P(...te.o, te.ao + 180).C(xt, T, 180).C(0, m, 270).C(xb, B, 0).C(...be.o, be.ao); for (const e of be.mid ?? []) q.L(...e);
    q.L(...be.i).dir(be.ai + 180).C(xb, B + u, 180, ki).C(v, m, 90, ki).C(xt, T - u * (o.cap ? 1 : nk), 0, ki).C(...te.i, te.ai, ki); add(q);
  };
  // ends: o = point on the outer edge, i = on the inner edge, ao and ai = direction of the stroke there, going to the end
  // book serifs with contrast end in a drop: the thin stroke runs into a round. (x0, y0): the level place before it; s: to the right or left; t: down or up
  const drop = (x0: number, y0: number, xe: number, s: number, t: number, r: number, far = 1.3): Drop => { const rx = Math.abs(xe - x0), q = s < 0 && t < 0 ? 1 : s, e = Math.min(0.97, Math.max(0, (rx - r) / Math.max(rx, 1))), yc = y0 + t * r * Math.max(far, Math.min(2.1, 1.02 / Math.sqrt(1 - e * e))); return { o: [xe - q * r * 0.045, yc], i: [xe - q * r * 1.9, yc - t * r * 0.12], c: [xe - q * r, yc], r: r / 1.06 }; }; // far enough down, so that the round does not stand out above the curve
  const rd = Math.max(V * 0.46, U * 0.6), nk = 1 - 0.24 * old * z * ramp(U / V, 0.45, 0.85); // size of the round; the neck before it gets thinner when the strokes are equal
  // the round itself: it starts in the middle of the cut end and grows to its place
  const ball = (d: Drop | 0, O: Point, I: Point, n: number, turned = false) => { if (!d || n < 0.02) return; const at = (j: 0 | 1) => (O[j] + I[j]) / 2 + (d.c[j] - (d.o[j] + d.i[j]) / 2) * n, x = at(0); dot(turned ? w - x : x, at(1), d.r * n, 1); };
  // Aperture: 0.5 is the drawn place; 0 brings the end to `lim`, the nearest place that stays open; 1 opens it wide. y in units
  const slide = (y: number, lim: number, wide: number) => ap < 0.5 ? lerp(y > lim === wide > lim ? lim : y, y, ap * 2) : lerp(y, wide, ap * 2 - 1), cl = 1 - 2 * ap;
  const topEnd = (w: number, h: number, { u, v, x, y, xc = w * 0.53, side = 0, plain = 0, lim = h * 0.6 }: EndPlace): End => {
    const t = Math.max(lerp(u, v, 0.42), v * 0.46), y0 = h * ((y ?? lerp(0.755, 0.70, form)) + 0.03 * hv), a0 = tang(xc, h + os, x, y0, lerp(0.635, 0.68, flat)), x0 = x, low = lerp(t * cos(a0), 0, flat), Y = slide(y0, lim + low, h * lerp(0.86, 0.84, form)), E = (q: number) => Math.sqrt(Math.max(0, 1 - ((q - h / 2) / (h / 2 + os)) ** 2)), dx = (w - xc) * (E(Y) - E(y0)), fa = (cl > 0 ? 0.24 : 0.07) * cl; x = Math.min(x + dx, Math.max(x, w * 0.99));
    const a = tang(xc, h + os, x, Y, lerp(0.635, 0.68, flat) + fa);
    const sans: End = { o: [x, Y], i: flat < 1 ? [x - lerp(t * sin(-a) * 1.0, t / sin(-a), flat), Y - lerp(t * cos(a), 0, flat)] : [x - t / sin(-a), Y], ao: a, ai: 0 }; sans.ai = tang(xc, h + os - u, ...sans.i, lerp(0.62, 0.64, flat) + fa);
    if (!z || plain) return sans; const X = x0 - w * 0.02, f = Math.min(h * lerp(0.245, 0.21, old), U + V * lerp(0.55, 0.65, old)) * (h > 600 ? 0.95 : 1) * (1 - 0.14 * old), yf = h * 0.955 - f, wedge: Tip = { o: [X, h * 0.955], i: [X - lerp(1, f * 0.2, old), slide(yf, lerp(yf, Math.min(yf, lim), 0.75), yf + f * 0.3)] };
    const r = Math.min(rd, h * 0.132), b = side ? old : 0, yb = h + os - h * 0.21, d = b ? drop(xc, h + os, (x0 + dx * 0.5) * lerp(1, 0.985, z), side, -1, r, (h + os - slide(yb, Math.min(yb, lim + r), h + os - r * 1.12)) / r) : 0, e: End = { ...mixEnd(sans, d ? mixEnd(wedge, d, b) : wedge, z), ao: 0, ai: 0 }; ball(d, e.o, e.i, b * z, side < 0); e.ao = tang(xc, h + os, ...e.o, lerp(0.6, lerp(0.5, 0.97, b), z)); e.ai = tang(xc, h + os - u, ...e.i, lerp(0.6, lerp(lerp(0.6, 0.8, old), 0.76, b), z)); return e;
  };
  const lowEnd = (w: number, h: number, { u, v, x, y, xc = w * 0.54, lim = h * 0.4 }: EndPlace): End => {
    const t = Math.max(lerp(u, v, 0.42), v * 0.46), y0 = h * ((y ?? lerp(0.245, 0.30, form)) - 0.03 * hv), a0 = tang(xc, -os, x, y0, lerp(0.635, 0.68, flat)), up = lerp(t * cos(a0), 0, flat), Y = slide(y0, lim - up, h * lerp(0.14, 0.16, form)), E = (q: number) => Math.sqrt(Math.max(0, 1 - ((q - h / 2) / (h / 2 + os)) ** 2)), dx = (w - xc) * (E(Y) - E(y0)), fa = (cl > 0 ? 0.24 : 0.07) * cl, xs = Math.min(x + dx, Math.max(x, w * 0.99)), a = tang(xc, -os, xs, Y, lerp(0.635, 0.68, flat) + fa);
    const sans: End = { o: [xs, Y], i: [xs - lerp(t * sin(a), t / sin(a), flat), Y + lerp(t * cos(a), 0, flat)], ao: a, ai: 0 }; sans.ai = tang(xc, u - os, ...sans.i, lerp(0.62, 0.64, flat) + fa);
    // book serif: a pen end across the stroke. It is never thinner than a third of the stem
    if (!z) return sans; const b = Math.max(lerp(u * 0.8, u * 0.56, old), v * lerp(0.36, 0.31, old)), yb = slide(h * 0.2, lim - b * 0.62, h * 0.12), xb = Math.min(x + w * 0.01 + (w - xc) * (E(yb) - E(h * 0.2)), Math.max(x + w * 0.01, w)), book: Tip = { o: [xb, yb], i: [xb - b * 0.8, yb + b * 0.62] }, e: End = { ...mixEnd(sans, book, z), ao: 0, ai: 0 }; e.ao = tang(xc, -os, ...e.o, lerp(0.6, 0.56, z) + fa); e.ai = tang(xc, u - os, ...e.i, 0.6 + fa); return e;
  };
  const mixEnd = (a: Tip, b: Tip, t: number): Tip => ({ o: mix(a.o, b.o, t), i: mix(a.i, b.i, t) });

  // an end between three forms: sans, wedge (with Serifs) and drop (b: how far)
  const grow = (sans: Point, wedge: Point, d: Point | 0, b: number) => { const e = mix(sans, wedge, z); return d ? mix(e, d, b) : e; };

  const sShape = (w: number, h: number, v0: number, u: number) => {
    const T = h + os, B = -os, v = v0 * lerp(0.93, 0.86, ct), xl = w * 0.035, xm = w * 0.5, sp = Math.min(v0 * lerp(0.99, 1.04, ct), h * 0.27), a = -lerp(21, 24, old) - clamp((h / w - 1.28) * 14, -4, 10), c = [w * 0.507, h * 0.507], n = [-sin(a) * sp / 2, cos(a) * sp / 2];
    const lim = h * 0.507 + sp * 0.42 + 22, te = topEnd(w, h, { u, v, x: w * lerp(0.935, 0.965, flat), y: lerp(0.775, 0.715, form), xc: xm, lim }), le = topEnd(w, h, { u, v, x: w * lerp(0.965, 0.98, flat), y: lerp(0.765, 0.705, form), xc: w - xm, lim }), fl = ([x, y]: Point): Point => [w - x, h - y], kk = lerp(0.56, 0.62, form), e = -0.075 * w * ramp(v0, 14, 70), ex = cos(a) * e, ey = sin(a) * e; // the two edges turn over at different places: so the inner bows stay round
    if (z) { const s = sT * 0.25 * z; te.o[1] += s; le.o[1] += s; }
    const yl = h * 0.738, yr = h * 0.268, nx = Math.tan(rad(a)), yI = c[1] + n[1] + ey - (c[0] + n[0] + ex - xl - v) * nx, yJ = c[1] - n[1] - ey - (c[0] - n[0] - ex - w + v) * nx, tv = ramp(v0, 12, 60), yli = lerp(yl, Math.max(yl, yI + 0.44 * (T - u - yI)), tv), yri = lerp(yr, Math.min(yr, yJ - 0.44 * (yJ - B - u)), tv), k1 = lerp(0.55, 0.57, tv), k2 = lerp(0.68, 0.7, tv);
    const q = P(...te.o, te.ao + 180, kk).C(xm, T, 180).C(xl, yl, 270).C(c[0] - n[0] - ex, c[1] - n[1] - ey, a, 0.68, 0.55).C(w - v, yri, 270, k1, k2).C(xm, B + u, 180, ki).C(...fl(le.i), le.ai + 180, ki).L(...fl(le.o)).dir(le.ao)
      .C(xm, B, 0).C(w, yr, 90).C(c[0] + n[0] + ex, c[1] + n[1] + ey, 180 + a, 0.68, 0.55).C(xl + v, yli, 90, k1, k2).C(xm, T - u, 0, ki).C(...te.i, te.ai, ki); add(q);
  };
  // a slanted stroke with straight ends; w0, w1: how wide it is on the level lines
  const across = (t: number, dx: number, dy: number) => t * Math.hypot(dx, dy) / Math.abs(dy);
  const bar4 = (x0: number, y0: number, x1: number, y1: number, w0: number, w1 = w0) => poly([x0, y0], [x0 + w0, y0], [x1 + w1, y1], [x1, y1]);
  // a serif on a slanted end: a flat part from xa to xb, with its two sides
  const slab = (xa: number, xb: number, y: number, up: number, l: number, r: number, sl = 0, mL = 1e4, mR = 1e4) => { // sl: how far the stroke moves to the right for one unit into the letter; mL, mR: the most room at each side
    if (sL < 0.5) return; const L = Math.min(Math.max(1, mL), Math.max(l * sL, 0.36 * sL - sl * sT)), R = Math.min(Math.max(1, mR), Math.max(r * sL, 0.36 * sL + sl * sT)), sh = ramp(Math.abs(sl), 0, 0.22), bR = g.sBy * (sl > 0 ? 1 - sh : 1) * Math.min(1, R / 26), bL = g.sBy * (sl < 0 ? 1 - sh : 1) * Math.min(1, L / 26), an = Math.atan2(up, sl) * 180 / Math.PI, at = (x: number, b: number): Point => [x + sl * (sT + b), y + (sT + b) * up], x1 = (xb -= 1.4) + sl * sT, x0 = (xa += 1.4) + sl * sT, bz = g.sBy || 1, tR = Math.max(x1 + 1, Math.min(xb + R - 1, x1 + R * g.sBx * bR / bz)), tL = Math.min(x0 - 1, Math.max(xa - L + 1, x0 - L * g.sBx * bL / bz));
    const q = P(xa - 1.4 - L, y).L(xb + 1.4 + R, y); if (xb + R > x1 + 1 && bR > 0.5) q.L(xb + 1.4 + R, y + sT * up).L(tR, y + sT * up).dir(180).C(...at(xb, bR), an, 0.55); else if (xb + R > x1 + 1) q.L(xb + 1.4 + R, y + sT * up).L(x1, y + sT * up); else q.L(...at(xb, bR)); q.L(...at(xa, bL)); if (xa - L < x0 - 1 && bL <= 0.5) q.L(xa - 1.4 - L, y + sT * up); else if (xa - L < x0 - 1) q.dir(an + 180).C(tL, y + sT * up, 180, 0.55).L(xa - 1.4 - L, y + sT * up); add(q); };
  // the upright serif at the end of a level stroke (z, T, E, L); y0 is the free end, y1 the edge of the stroke
  const beak = (x: number, y0: number, y1: number, s: number, u: number) => { if (sL < 0.5) return; const t = Math.max(sT * lerp(0.95, 1.1, old), 8), bx = lerp(4, 46, old) * z, yb = y1; poly([x, y1 - Math.sign(y0 - y1) * u * 0.9], [x, y0], [x - s * t, y0], [x - s * (t + bx * 0.35), yb + (y0 - yb) * 0.35], [x - s * (t + bx), yb], [x - s * (t + bx), y1 - Math.sign(y0 - y1) * u * 0.9]); };

  let w = 0; const cH = cN * 1.42, cw = (f: number) => (2 * Vc + cH) * f, CS: Stem = { fl: 1, fr: 1, hl: 1, hr: 1 }, Vr = Vc * lerp(1.04, 1.07, ct), capO = cO * lerp(1.53, 1.6, ramp(form, 0, 0.5)), ab = z ? Math.min(sL * 1.15 + 14 * z, cap * 0.16) : 0, Vf = V * 1.03, fw = 2 * Vf + cN * 1.02, pd = Math.min(V * lerp(1.12, 1.2, old), xh * 0.4);
  // where the straight or round sides are, for the spacing: [left, right] shapes are set in spacing.mjs
  switch (ch) {
    case 'n': stem(0, 0, xh, { fl: 1, fr: 1, ...FLAG }); w = arch(V, cN, { foot: true }); break;
    case 'h': stem(0, 0, asc, { fl: 1, fr: 1, ...FLAG }); w = arch(V, cN, { foot: true }); break;
    case 'm': { const v = V * lerp(0.98, 0.93, ramp(V, 90, 170)), c = cN * lerp(0.93, 0.9, z); stem(0, 0, xh, { v, fl: 1, fr: 0.8, ...FLAG }); const a = arch(v, c, { v, foot: true, fl: 0.8, fr: 0.8 }); w = arch(a, c, { v, foot: true, fl: 0.8, from: true }); break; }
    case 'u': { const c = cN * 0.99; w = 2 * V + c; turn(() => arch(V, c, { y0: z * (24 + old * 30) }), w, xh); stem(w - V, 0, xh, { fr: 0.9, ...FLAG }); if (sL) stem(0, xh * 0.6, xh, FLAG); break; }
    case 'r': {
      stem(0, 0, xh, { fl: 1, fr: 1.1, ...FLAG }); const c = cN * lerp(0.55, 0.74, z) + V * lerp(0.58, 0.4, z), nt = lerp(0.125, 0.16, form) * xh + old * 14, yo = xh - nt, yi = yo - Math.max(J * 1.55, 18), T = xh + os * 0.8; w = V + c;
      const u = U * lerp(1.04, 0.95, ct) * nk, lv = ramp(ct, 0.42, 0.78), ly = xh + os * 0.8 - u - V * 0.36, sansO: Point = [w + V * 0.22 * lv, lerp(xh + os * 0.2, ly, lv)], sansI: Point = [lerp(w, Math.max(w - V * 0.16, Math.min(w - 4, V + 36)), lv), lerp(xh + os * 0.2 - Math.max(u * 1.04, tm), ly, lv)], wO: Point = [w, xh * 0.965], wI: Point = [w - 3, xh * 0.965 - Math.min(xh * lerp(0.235, 0.23, old), U + V * lerp(0.5, 0.7, old))]; let O = mix(sansO, wO, z), I = mix(sansI, wI, z);
      const xo = V + c * 0.72, xi = V + c * lerp(0.7, 0.62, th), ti = Math.min(T - u, yo + (T - yo) * Math.sqrt(1 - ((xo - xi) / (xo - V)) ** 2) - u * 0.8), b = old * z; if (b) { const e = drop(xo, T, w, 1, -1, Math.min(rd, xh * 0.13), 1.15); O = mix(O, e.o, b); I = mix(I, e.i, b); ball(e, O, I, b); } add(P(V, yo, tang(xo, T, V, yo) + 180).C(xo, T, 0).C(...O, tang(xo, T, ...O, lerp(0.5 + 0.2 * lv * (1 - z), 0.96, b))).L(...I).dir(180 + tang(xi, ti, ...I, lerp(0.6, lerp(0.42, 0.76, old), z))).C(xi, ti, 180, ki).C(V, yi, tang(xi, ti, V, yi, lerp(0.62, lerp(0.7, 0.78, form), th)), ki).L(V * 0.6, yi).L(V * 0.6, yo)); break;
    }
    case 'o': w = 2 * Vo + cO; round(0, w, -os, xh + os, Vo, U); break;
    case 'b': stem(0, sL ? 0 : 0, asc, { ...FLAG }); w = bowl(V, cO * 0.96); break;
    case 'p': stem(0, desc, xh, { fl: 1, fr: 1, ...FLAG }); w = bowl(V, cO * 0.96); break;
    case 'd': w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96), w); stem(w - V, 0, asc, { fr: 0.9, ...FLAG }); break;
    case 'q': w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96), w); stem(w - V, desc, xh, { fl: 1, fr: 1, hr: z * 0.0 }); break;
    case 'c': w = (2 * Vo + cO) * lerp(0.9, 0.93, form); open(w, xh, {}); break;
    case 'e': {
      w = 2 * Vo + cO * lerp(0.93, 0.98, form) * (1 - 0.06 * z); const ub = Math.min(U * lerp(0.96, 1.08, ramp(ct, 0.35, 0.65)) * (1 - 0.1 * hv), xh * 0.2), yb = xh * 0.455 - ub * 0.12, T = xh + os, B = -os, v = Vo * 0.99, be = lowEnd(w, xh, { u: U, v, x: w * 0.965, y: lerp(0.235, 0.27, form), xc: w * 0.535, lim: yb - 30 }), my = xh * 0.52, r = lerp(v * 0.96, v * 0.92, ct);
      add(P(w, yb, 90).L(w, my).C(w * 0.505, T, 180).C(0, xh / 2, 270).C(w * 0.535, B, 0).C(...be.o, be.ao).L(...be.i).dir(be.ai + 180).C(w * 0.535, B + U, 180, ki).C(v, yb, 91, ki).L(w, yb));
      add(P(v, yb + ub, 89).C(w * 0.505, T - U, 0, ki).C(w - r, yb + ub, 270, ki), true); break;
    }
    case 's': w = (2 * V * 0.94 + cN * 0.98) * (1 - 0.05 * z); sShape(w, xh, V, U); break;
    case 'a': if (g.aForm >= 0.5) { w = V + cO * 0.96 + Vo; mirror(() => bowl(V, cO * 0.96), w); stem(w - V, 0, xh, { fr: 0.9, hr: 0 }); break; } {
      w = 2 * V + cN * lerp(0.93, 0.96, z); const r = w - V, T = xh + os, ub = U * lerp(0.94, 0.82, hv), yT = xh * (lerp(0.62, 0.605, ct) + 0.012 * hv), v = Vo * lerp(0.97, 0.9, hv), x = w * 0.075, m = xh * 0.285;
      // the roof and the stem; at the foot a small tail grows with Serifs
      const te = topEnd(w - x, xh, { u: U, v: V, x: (w - x) * 0.985, y: lerp(0.765, 0.715, form), xc: w * 0.5, side: -1, lim: yT + 26 }), M = ([a, b]: Point): Point => [w - a, b], xt = w * 0.5;
      const q = P(...M(te.o), -te.ao).C(xt, T, 0).C(w, xh * 0.655, 270);
      if (z) tip(q, w, 0, sL * 0.75, 1, 1, true).L(r, 0); else q.L(w, 0).L(r, 0);
      q.L(r, xh * 0.655).dir(90).C(xt, T - U * nk, 180, ki).C(...M(te.i), 180 - te.ai, ki); add(q);
      // the bowl
      const xb = w * 0.42, yo = xh * 0.14 + old * 8, yi = yo + J * 1.5, bi = -os + U;
      const d = xh * lerp(0.045, 0.03, form) * (1 - 0.6 * hv), xs = w * 0.52, xo = xs + v * 0.1, as = Math.atan2(d, r - xs) * 180 / Math.PI;
      add(P(r + V * 0.4, yT).L(r, yT).L(xs, yT - d).C(0, m, 270, 0.62, 0.6).C(xb, -os, 0).C(r, yo, tang(xb, -os, r, yo)).L(r + V * 0.4, yo).L(r + V * 0.4, yi).L(r, yi).dir(180 + tang(xb + V * 0.1, bi, r, yi, 0.68)).C(xb + V * 0.1, bi, 180, ki).C(v, m, 90, ki).C(xo, yT - ub - d * (r - xo) / (r - xs), as, 0.6, 0.62).L(r, yT - ub).L(r + V * 0.4, yT - ub)); break;
    }
    case 'g': {
      w = V + cO * 0.95 + Vo; mirror(() => bowl(V, cO * 0.95), w); hook(w, xh, w * 0.5, desc, w * 0.07, 1); if (sL) { const L = sL * 0.68, y = xh; const e = old * (L + V) * 0.13, q = P(w - V, y).L(w + L, y + e).L(w + L, y + e - sT).dir(188).C(w, y - sT - g.sBy, 270, 0.6).L(w - V, y - sT - g.sBy); add(q); } break;
    }
    case 'j': case 'i': {
      const d = V * lerp(lerp(1.12, 1.05, ramp(form, 0, 0.5)), 1.14, old) * lerp(1, 0.96, hv), y = Math.min(xh + Math.max(xh * 0.17, V * 0.62), asc + 40 - d) + old * 6, cx = V / 2; w = V;
      if (z > 0.5 && old > 0) dot(cx - old * 3, y + d / 2, d / 2, Math.min(1, old * 1.0)); else { const e = d * lerp(1, 0.93, hv); rect(cx - d / 2, y, cx + d / 2, y + e); }
      if (ch === 'i') stem(0, 0, xh, { fl: 1, fr: 1, ...FLAG }); else { hook(V, xh * 0.76, -cN * lerp(0.24, 0.14, z) + V * 0.1, desc, Math.min(-cN * lerp(0.5, 0.5, z) - V * 0.16 * hv, -old * z * (2 * Math.min(V * 0.52, 60) + 58)), 0.16); stem(0, xh * 0.7, xh, FLAG); } break;
    }
    case 'l': stem(0, 0, asc, { fl: 1, fr: 1, ...FLAG }); w = V; break;
    case 'f': case 't': {
      const l = cN * lerp(0.26, 0.24, z) + V * 0.08, ub = Math.min(U * 0.94, xh * 0.24) * (1 - 0.22 * old * ramp(U / V, 0.45, 0.85)), bt = xh; 
      if (ch === 'f') {
        const T = asc + os * 0.6, x1 = l + V, R = Math.max(x1 + cN * lerp(0.5, 0.6, z) + V * 0.06, x1 + old * z * (2 * Math.min(V * 0.5, 62) + 4)), xt = x1 + cN * 0.3, u = U * 0.98 * nk, wO: Point = [R + 6, T - cap * 0.03], wI: Point = [R + 2, T - cap * 0.03 - Math.min(cap * lerp(0.125, 0.12, old), U * 0.9 + V * 0.3)], b = old * z, lv = ramp(ct, 0.42, 0.78), ly = T - u - V * 0.4, dr = b ? drop(xt, T, R + 14, 1, -1, Math.min(rd, 62), 1.2) : 0, O = grow([R + V * 0.42 * lv, lerp(T - 2, ly, lv)], wO, dr && dr.o, b), I = grow([lerp(R, R + V * 0.02, lv), lerp(T - 2 - Math.max(u, tm), ly, lv)], wI, dr && dr.i, b), ys = asc - Math.max(150, V * 1.2); ball(dr, O, I, b);
        const q = P(l, ys, 90).C(xt + V * 0.05, T, 0, 0.6).C(...O, tang(xt + V * 0.05, T, ...O, lerp(0.5 + 0.2 * lv * (1 - z), 0.96, b))).L(...I).dir(180 + tang(xt + V * 0.12, T - u, ...I, lerp(0.6, lerp(0.42, 0.76, old), z))).C(xt + V * 0.12, T - u, 180, ki).C(x1, ys - 6, 270, ki); tip(q, x1, 0, sL * 1.15, 1, 1, true); tip(q, l, 0, sL, -1, 1, false); add(q); w = x1 + cN * 0.36 + V * 0.08; rect(0, bt - ub, w, bt);
      } else {
        const x1 = l + V, R = x1 + cN * lerp(0.42, 0.5, z) + V * 0.12 * hv, Y = xh * lerp(1.24, 1.2, z), ys = xh * 0.27, u = U, bot = -os * 0.8, xb = x1 + cN * lerp(0.2, 0.12, z * old), tt = Math.max(u * lerp(0.85, 0.7, old), V * 0.36), wO: Point = [R, xh * 0.12], wI: Point = [R - tt * 0.7, xh * 0.12 + tt * 0.7], zo = z * old, O = mix([R, bot + 3], wO, zo), I = mix([R, bot + 3 + Math.max(u, tm)], wI, zo), xi = Math.min(xb + V * 0.18, I[0] - 14);
        const q = P(l, xh).L(l, ys).dir(270).C(xb, bot, 0, 0.6).C(...O, tang(xb, bot, ...O, 0.55)).L(...I).dir(180 + tang(xi, bot + u, ...I, 0.55)).C(xi, bot + u, 180, ki).C(x1, ys + 4, 90, ki).L(x1, Y);
        if (old * z > 0.02) q.dir(lerp(180, 245, old * z)).C(lerp(l, l * 0.12, old * z), lerp(Y, xh - 5, old * z), 190, 0.5).L(l, xh - 5); else q.L(l, Y); add(q); w = R; rect(0, bt - ub, x1 + cN * 0.4 + V * 0.06, bt);
      } break;
    }
    case 'v': w = vee(0, xh, 0, 2 * V + cN * lerp(1.2, 1.12, z), Vd, thin); break;
    case 'y': w = why(); break;
    case 'w': w = dubya(xh, cN * lerp(1.02, 1.2, hv) + V * lerp(0.56, 0.72, hv), Vd * (0.97 - 0.09 * hv), thin * (0.97 - 0.09 * hv)); break;
    case 'x': w = ex(xh, 1.95 * V + cN * lerp(0.98, 1.1, z), Vd * (1 - 0.1 * z * (1 - old)), thin * (1 - 0.08 * z * (1 - old))); break;
    case 'k': {
      stem(0, 0, asc, { fl: 1, fr: 0.9, ...FLAG }); w = 1.98 * V + cN * lerp(0.98, 1.08, Math.max(z, hv)); kay(V, w, Vd * (1 - 0.12 * z * (1 - old)), thin * (1 - 0.1 * Math.max(hv, z * (1 - old))), xh * lerp(0.2, 0.13, ramp(V, 90, 170)), xh); break;
    }
    case 'z': w = 1.55 * V + cN * 0.98; zed(w, xh, Math.min(U, xh * 0.24), Vd * (0.94 - 0.08 * z * (1 - old))); break;
    // ---- capitals ----
    case 'H': w = cw(1); cap2(0, CS); cap2(w - Vc, CS); rect(Vc * 0.5, cap * 0.515 - Uc / 2, w - Vc * 0.5, cap * 0.515 + Uc / 2); break;
    case 'I': w = Vc; cap2(0, CS); break;
    case 'T': w = cw(0.97); { const x = w / 2 - Vc / 2; cap2(x, { fl: 1, fr: 1 }); rect(0, cap - Uc, w, cap); beak(0, cap - Uc - ab, cap - Uc, -1, Uc); beak(w, cap - Uc - ab, cap - Uc, 1, Uc); } break;
    case 'L': w = cw(0.8); cap2(0, CS); rect(Vc * 0.5, 0, w, Uc); beak(w, Uc + ab * 1.1, Uc, 1, Uc); break;
    case 'E': case 'F': {
      w = cw(ch === 'E' ? 0.84 : 0.8); cap2(0, { ...CS, hr: 0, fr: ch === 'E' ? 0 : 1 }); rect(Vc * 0.5, cap - Uc, w * 0.98, cap); beak(w * 0.98, cap - Uc - ab, cap - Uc, 1, Uc); const m = cap * (ch === 'E' ? 0.52 : 0.49), xm = w * lerp(0.92, 0.8, z);
      rect(Vc * 0.5, m - Uc / 2, xm, m + Uc / 2); if (sL) { const t = Math.max(8, sT), e = Math.max(Uc / 2, Math.min(Uc / 2 + sL * 0.52, cap * 0.48 - Uc - ab * 1.1 - 26)); poly([xm - t, m - e], [xm, m - e], [xm, m + e], [xm - t, m + e], [xm - t - old * 14, m]); }
      if (ch === 'E') { rect(Vc * 0.5, 0, w, Uc); beak(w, Uc + ab * 1.1, Uc, 1, Uc); } break;
    }
    case 'D': w = cw(lerp(1.08, 1, form)); cap2(0, { fl: 1, hl: 1 }); lobe(Vc * 0.5, w, 0, cap, Vr, Uc, w - cap * lerp(0.5, 0.45, form) * Math.min(1, wd * 0.98 + 0.05)); break;
    case 'P': w = cw(0.88); cap2(0, { fl: 1, fr: 1, hl: 1 }); lobe(Vc * 0.5, w, cap * 0.41, cap, Vr, Uc, w - cap * 0.29); break;
    case 'B': { w = cw(0.93); cap2(0, { fl: 1, hl: 1 }); const m = cap * 0.52, x = w * 0.95; lobe(Vc * 0.5, x, m - Uc / 2, cap, Vr * 0.97, Uc * 0.97, x - cap * 0.23); lobe(Vc * 0.5, w, 0, m + Uc * 0.46, Vr, Uc, w - cap * 0.255); break; }
    case 'R': {
      w = cw(0.95); const m = cap * (0.45 - 0.02 * hv), x = w * 0.955, xs = x - cap * 0.275; cap2(0, { fl: 1, fr: 1, hl: 1 }); lobe(Vc * 0.5, x, m, cap, Vr * (1 - 0.13 * hv), Uc * (1 - 0.12 * hv), xs);
      const W = w * lerp(1.02, 1.0, z), jx = Math.max(Vc * 1.02, W * lerp(0.42, 0.4, ct)), A = across(Vc * (0.99 - 0.1 * hv), W - jx - Vc, m), k = (W - A - jx) / m; poly([W - A, 0], [W, 0], [jx + A - k * Uc * 0.6, m + Uc * 0.6], [jx - k * Uc * 0.6, m + Uc * 0.6]); slab(W - A, W, 0, 1, 0.5, 0.85, -k); w = W; break;
    }
    case 'K': w = cw(0.98); cap2(0, CS); kay(Vc, w, Vc * 0.98, Math.max(thin, U) * 1.05, cap * lerp(0.26, 0.2, ramp(V, 90, 170)), cap, 0.2); break;
    case 'U': {
      w = cw(0.99); const b = lerp(Vc, thin, ct), xl = w * 0.5, r = Math.min(cap * 0.42, w * 0.52), ii = w - b; const q = P(0, cap, 270).L(0, r).C(xl, -os, 0).C(w, r, 90).L(w, cap).L(ii, cap).L(ii, r + 4).dir(270).C(xl + (Vc - b) / 2, Uc - os, 180, ki).C(Vc, r + 4, 90, ki).L(Vc, cap); add(q);
      slab(0, Vc, cap, -1, 1, 0.9); slab(ii, w, cap, -1, 0.9, 1); break;
    }
    case 'J': { w = cw(0.64); const x = w - Vc, xb = w * 0.44, sO: Point = [0, cap * 0.13], sI: Point = [Math.min(Vc * 0.9, xb - 6), cap * 0.19], r = Math.min(cap * 0.36, w * 0.75); slab(x, w, cap, -1, 1, 0.8); add(P(w, cap).L(w, r).dir(270).C(xb, -os, 180).C(...sO, tang(xb, -os, ...sO, 0.7)).L(...sI).dir(180 + tang(xb + Vc * 0.1, Uc - os, ...sI, 0.7)).C(xb + Vc * 0.1, Uc - os, 0, ki).C(x, r + 4, 90, ki).L(x, cap)); break; }
    case 'O': case 'Q': w = 2 * Vr + capO; round(0, w, -os, cap + os, Vr, Uc); if (ch === 'Q') { const a = [w * 0.55, cap * 0.2], b = [w * 0.97, -cap * 0.05], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = lerp(Vc, U, 0.35) / 2, n = [(a[1] - b[1]) / l * t, (b[0] - a[0]) / l * t]; poly([a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]); } break;
    case 'C': w = (2 * Vr + capO) * 0.93; open(w, cap, { v: Vr, u: Uc, tx: w * 0.97, ty: lerp(0.755, 0.715, form), by: lerp(0.245, 0.285, form), cap: true }); break;
    case 'G': { w = (2 * Vr + capO) * 0.95; const y = cap * 0.47; open(w, cap, { v: Vr, u: Uc, tx: w * 0.95, ty: lerp(0.765, 0.73, form), cap: true, lim: y + 34 + sT, be: { o: [w, cap * 0.262], i: [w - Vc, cap * 0.262], ao: 88, ai: 86, mid: [[w, cap * 0.34], [w - Vc, cap * 0.34]] } }); stem(w - Vc, cap * 0.3, y, { v: Vc, hl: 0.9, hr: 0.7 }); if (z < 1) rect(lerp(w * 0.56, w - Vc, z), y - Uc, w - Vc * 0.5, y); break; }
    case 'S': w = (2 * Vc + cN * 1.24) * lerp(1, 0.96, z); sShape(w, cap, Vc, Uc); break;
    case 'V': w = vee(0, cap, 0, cw(1.06), Vc * 0.98, thin * 1.04); break;
    case 'A': { w = cw(1.08); turn(() => vee(0, cap, 0, w, Vc * 0.98, thin * 1.04), w, cap); const y = cap * lerp(0.235, 0.27, z), t = y / cap, B = thin * 1.04, u = Uc * 0.96, a = Vc * 0.98, AA = across(a, w / 2 - a / 2, cap), BB = across(B, w / 2 - B / 2, cap), f = Math.min(AA, (AA + BB) / 2) * lerp(0.96, 0.78, ct), m = w / 2 - (AA - BB) * 0.28, xl = (q: number) => lerp(0, m - f / 2, q) + BB * 0.5, xr = (q: number) => lerp(w, m + f / 2, q) - AA * 0.5, t2 = (y + u) / cap; poly([xl(t), y], [xr(t), y], [xr(t2), y + u], [xl(t2), y + u]); break; }
    case 'W': w = dubya(cap, cH * 0.98 + Vc * lerp(0.62, 0.72, hv), Vc * (0.95 - 0.09 * hv), thin * (1 - 0.09 * hv)); break;
    case 'X': w = ex(cap, cw(1.03), Vc * 0.98, thin * 1.04); break;
    case 'Y': { w = cw(1.03); const y = cap * 0.4, a = Vc * 0.98, b = thin * 1.04, h = cap - y, x = w / 2 - Vc / 2, A = across(a, w / 2 - a / 2, h), B = across(b, w / 2 - b / 2, h), kx = x / h, c = cross([A, cap], [A + kx * h, y], [w - B, cap], [w - B - kx * h, y]); const q = P(0, cap).L(A, cap).L(...c).L(w - B, cap).L(w, cap).L(x + Vc, y); tip(q, x + Vc, 0, sL, 1, 1, true); tip(q, x, 0, sL, -1, 1, false); q.L(x, y); add(q); slab(0, A, cap, -1, 0.9, 0.7, kx); slab(w - B, w, cap, -1, 0.7, 0.9, -kx); break; }
    case 'Z': w = cw(0.92); zed(w, cap, Uc, Vc * 0.98); break;
    case 'N': { w = cw(1.02); const v = lerp(Vc * 0.97, thin, ct), A = across(Vc * 0.98, w - v - Vc, cap) * 0.98; cap2(0, { v, fl: 1, fr: 1, hl: 1 }); cap2(w - v, { v, hl: 1, hr: 1 }); poly([0, cap], [Math.max(A, v * 0.98), cap], [w, 0], [w - Math.max(A, v * 0.98), 0]); break; }
    case 'M': { w = cw(1.24); const v = lerp(Vc * 0.96, thin, ct), v2 = Vc * 0.98, m = w / 2 - (v2 - v) / 2, a = Vc * 0.93, b = thin * 0.98, y = 0, A = across(a, m - a * 0.5, cap), B = across(b, m - b * 0.5, cap), f = (A + B) / 2 * 0.9; cap2(0, { v, fl: 1, fr: 1, hl: 1 }); cap2(w - v2, { v: v2, fl: 1, fr: 1, hr: 1 }); const c = cross([A, cap], [m - f / 2 + A * 0.97, y], [w - B, cap], [m + f / 2 - B * 0.97, y]); poly([0, cap], [A, cap], c, [w - B, cap], [w, cap], [m + f / 2, y], [m - f / 2, y]); break; }
    // ---- figures: capital height, all with the same width ----
    case '0': w = fw; round(0, w, -os, cap + os, Vf, Uc); break;
    case '1': { const x = fw * 0.42; cap2(x, { v: Vf, fl: 1, fr: 1 }); { const t = lerp(Vf, Uc, 0.6) * 1.12, x0 = fw * 0.05, y0 = cap * 0.8, sl = (cap - y0) / (x + Vf * 0.3 - x0); poly([x + Vf * 0.5, cap], [x + Vf * 0.3, cap], [x0, y0], [x0, y0 - t], [x + Vf * 0.5, y0 - t + (x + Vf * 0.5 - x0) * sl]); } w = fw * 0.42 + Vf + (z ? sL : 0); break; }
    case '2': { w = fw; const xt = w * 0.48, te = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.97, y: 0.735, xc: w - xt, plain: 1 }), M = ([a, b]: Point): Point => [w - a, b], r = w * 0.98, t = Vf * 0.92; let A = t * 1.2, an = 50;
      for (let n = 0; n < 5; n++) { an = Math.atan2(cap * 0.57 - Uc, r - A * 0.5) * 180 / Math.PI; A = t / sin(an); } // the neck is a straight stroke to the foot; two bows join it to the head
      const l = (r - A * 0.5) * 0.36, cx = A * 0.5 + l, cy = Uc * 0.95 + l * Math.tan(rad(an)), nx = sin(an) * t / 2, ny = -cos(an) * t / 2;
      add(P(...M(te.o), -te.ao).C(xt, cap + os, 0).C(r, cap * 0.715, 270).C(cx + nx, cy + ny, 180 + an, 0.6).L(A, Uc * 0.95).L(A, Uc * 0.5).L(0, Uc * 0.5).L(0, Uc * 0.95).L(cx - nx, cy - ny).dir(an).C(r - Vf, cap * 0.71, 90, 0.6).C(xt, cap + os - Uc, 180, ki).C(...M(te.i), 180 - te.ai, ki)); rect(0, 0, w, Uc); beak(w, Uc + ab * 0.8, Uc, 1, Uc); break; }
    case '3': { w = fw; const m = cap * 0.52, xt = w * 0.47, lim = Math.max(cap * 0.6, m + Uc * 0.5 + 28), te = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.95, y: 0.75, xc: w - xt, plain: 1, lim }), be = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.99, y: 0.735, xc: w - xt, plain: 1, lim }), M = ([a, b]: Point): Point => [w - a, b], N = ([a, b]: Point): Point => [w - a, cap - b], r = w * 0.95, um = Uc * 0.95;
      add(P(...M(te.o), -te.ao).C(xt, cap + os, 0).C(r, cap * 0.755, 270).C(w * 0.66, m + um * 0.12, 200).dir(-20).C(w, cap * 0.275, 270).C(xt, -os, 180).C(...N(be.o), 180 + be.ao).L(...N(be.i)).dir(be.ai).C(xt, Uc - os, 0, ki).C(w - Vf, cap * 0.28, 90, ki).C(w * 0.46, m - um * 0.5, 180, ki).L(w * 0.3, m - um * 0.5).L(w * 0.3, m + um * 0.5).L(w * 0.46, m + um * 0.5).C(r - Vf * 0.96, cap * 0.75, 90, ki).C(xt, cap + os - Uc, 180, ki).C(...M(te.i), 180 - te.ai, ki)); break; }
    case '4': { w = fw * 1.04; const y = cap * 0.2, x = w * 0.8 - Vf, A = across(Vf * 0.92, x + Vf - Vf, cap - y); rect(0, y, w, y + Uc); stem(x, 0, cap, { v: Vf, fl: 0.8, fr: 0.8 }); poly([0, y + Uc * 0.5], [0, y + Uc * 1.02], [x + Vf * 0.98 - A, cap], [x + Vf * 0.98, cap], [x + Vf * 0.5, cap - Vf * 0.8], [A * 1.0, y + Uc * 0.98], [A, y + Uc * 0.5]); break; }
    case '5': { w = fw; const xt = w * 0.47, be = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.98, y: 0.745, xc: w - xt, plain: 1 }), N = ([a, b]: Point): Point => [w - a, cap - b], T = cap * 0.635, xl = w * 0.1; rect(xl, cap - Uc, w * 0.92, cap); poly([xl * 0.75, cap * 0.42], [xl * 0.75 + Vf * 0.82, cap * 0.42], [xl + Vf * 0.84, cap - Uc * 0.5], [xl, cap - Uc * 0.5]);
      add(P(xl * 0.75 + Vf * 0.4, cap * 0.42).L(xl * 0.75 + Vf * 0.4, T - Uc * 1.1).L(xl * 0.75 + Vf * 0.82, T - Uc * 0.9).dir(tang(w * 0.52, T, xl * 0.75 + Vf * 0.82, T - Uc * 0.9, 0.5) + 180).C(w * 0.52, T, 0).C(w, cap * 0.315, 270).C(xt, -os, 180).C(...N(be.o), 180 + be.ao).L(...N(be.i)).dir(be.ai).C(xt, Uc - os, 0, ki).C(w - Vf, cap * 0.315, 90, ki).C(w * 0.47, T - Uc, 180, ki).C(xl * 0.75 + Vf * 0.82, cap * 0.42, tang(w * 0.47, T - Uc, xl * 0.75 + Vf * 0.82, cap * 0.42, 0.7))); break; }
    case '6': six(); break;
    case '9': turn(six, fw, cap); break;
    case '7': { w = fw * 0.97; const A = across(Vf, w * 0.62, cap); rect(0, cap - Uc, w, cap); poly([w - A * 0.98, cap - Uc * 0.6], [w, cap - Uc * 0.6], [w, cap - Uc * 1.0], [w * 0.22 + A, 0], [w * 0.22, 0], [w - A * 1.02, cap - Uc]); beak(0, cap - Uc - ab * 0.7, cap - Uc, -1, Uc); break; }
    case '8': { w = fw * 1.01; const m = cap * 0.53, i = w * 0.045; round(i, w - i, m - Uc * 0.42, cap + os, Vf * 0.95, Uc * 0.95); round(0, w, -os, m + Uc * 0.48, Vf * 1.0, Uc); break; }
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
    case '?': { w = fw * 0.84; const xt = w * 0.47, te = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.97, y: 0.75, xc: w - xt, plain: 1 }), M = ([a, b]: Point): Point => [w - a, b], x = w * 0.5 - Vf / 2, lo = pd * lerp(1.7, 1.4, ramp(V, 90, 170)), nk = Math.max(cap * 0.32, lo + 14); pt(w * 0.5 - pd / 2, 0);
      add(P(...M(te.o), -te.ao).C(xt, cap + os, 0).C(w, cap * 0.74, 270).C(x + Vf * 0.96, nk, 270, 0.62, 0.42).L(x + Vf * 0.96, lo).L(x, lo).L(x, nk).dir(90).C(w - Vf, cap * 0.735, 90, 0.42, 0.62).C(xt, cap + os - Uc, 180, ki).C(...M(te.i), 180 - te.ai, ki)); break; }
    case '-': w = Math.max(cN * 0.9, V * 1.6); rect(0, xh * 0.5 - Uc / 2, w, xh * 0.5 + Uc / 2); break;
    case '\u2013': w = 500 * Math.sqrt(wd); rect(0, xh * 0.5 - U * 0.45, w, xh * 0.5 + U * 0.45); break;
    case '\u2014': w = 860 * Math.sqrt(wd); rect(0, xh * 0.5 - U * 0.45, w, xh * 0.5 + U * 0.45); break;
    case '/': w = cap * 0.42 * wd + V; bar4(0, -cap * 0.1, w - V * 0.95, cap * 1.05, V * 0.95); break;
    case '(': case ')': { w = V + cap * 0.17 * Math.sqrt(wd); const y0 = -cap * 0.17, y1 = asc + 10, f = () => { const a = V * 0.92, e = Math.min(U, V) * 0.9; add(P(w - e, y1, 236).C(0, (y0 + y1) / 2, 270, 0.75).C(w - e, y0, 304, 0.75).L(w, y0).dir(124).C(a, (y0 + y1) / 2, 90, 0.75).C(w, y1, 56, 0.75)); }; ch === '(' ? f() : mirror(f, w); break; }
    default: return { contours: [], width: 0 };
  }
  return { contours: out, width: w };

  // ---- parts for more than one letter ----
  function cap2(x: number, o: Stem) { stem(x, 0, cap, { v: Vc, ...o }); }
  function lobe(x: number, xr: number, y0: number, y1: number, v: number, u: number, xs: number) { const m = (y0 + y1) / 2; xs = Math.max(xs, Vc * 1.05); const xi = Math.max(Vc * 1.03, Math.min(xs + v * 0.1, xr - v - 0.9 * (m - y0 - u))); add(P(x, y1).L(xs, y1).C(xr, m, 270).C(xs, y0, 180).L(x, y0).L(x, y0 + u).L(xi, y0 + u).C(xr - v, m, 90, ki).C(xi, y1 - u, 180, ki).L(x, y1 - u)); }
  function pt(x: number, y: number) { old * z > 0.5 ? dot(x + pd / 2, y + pd / 2, pd / 2, 1) : dot(x + pd / 2, y + pd / 2, pd / 2, old * z * 2); }
  function comma(x: number, y: number) { const d = pd; if (old * z > 0.5) { pt(x, y); add(P(x + d, y + d * 0.5, 270).C(x + d * 0.18, y - d * 1.0, 212).L(x + d * 0.1, y - d * 0.84).dir(35).C(x + d * 0.62, y + d * 0.1, 80).L(x + d * 0.5, y + d * 0.5)); } else poly([x, y + d], [x, y], [x + d * 0.42, y], [x + d * 0.08, y - d * 0.92], [x + d * 0.46, y - d * 0.92], [x + d, y + d * 0.25], [x + d, y + d]); }
  function six() { w = fw; const xt = w * 0.54, H = cap * 0.615, te = topEnd(w, cap, { u: Uc, v: Vf, x: w * 0.95, y: 0.77, xc: xt, plain: 1, lim: H + os + 28 }); const top = H + os * 0.5, c = w * 0.5, m = (top - os) / 2, jx = Vf * 0.98, jy = H * 0.84, u = Uc * 0.97;
    add(P(...te.o, te.ao + 180).C(xt, cap + os, 180).C(0, cap * 0.4, 270, 0.58).L(0, m).dir(270).C(c, -os, 0).C(w, m, 90).C(c * 1.06, top, 180).C(jx, jy, tang(c * 1.06, top, jx, jy)).L(jx, jy + 6).dir(86).C(xt, cap + os - Uc, 0, ki).C(...te.i, te.ai, ki));
    add(P(w - Vf, m, 90, ki).C(c, top - u, 180).C(Vf, m, 270).C(c, Uc - os, 0).C(w - Vf, m, 90), true); }
  function dot(cx: number, cy: number, r: number, rnd: number) { const kk = lerp(1, 0.5523, rnd); if (rnd < 0.02) return rect(cx - r, cy - r, cx + r, cy + r); const R = r * lerp(1, 1.06, rnd); add(P(cx + R, cy, 90, kk).C(cx, cy + R, 180).C(cx - R, cy, 270).C(cx, cy - R, 0).C(cx + R, cy, 90)); }
  // a stem that goes down and turns to the left: g, j. xr: right edge of the stem, xb: lowest place, xe: the end
  function hook(xr: number, y1: number, xb: number, d: number, xe: number, kh: number) { // kh: how far the end comes up
    const xl = xr - V, u = U * 0.98 * nk, big = kh > 0.5, up = Math.min(Math.max(u + lerp(30, 48, flat), V * 0.7 + 34), -d - 46 - lerp(lerp(u, V, 0.3) * 0.79, 22, flat)), ys = d + Math.min(-d * 0.95, (xr - xb) * 0.85 + 20), an = lerp(38, 58, flat), te = Math.max(lerp(u, V, 0.3), tm);
    const sO: Point = big ? [xe, d + up] : [xe, d + up * kh], sI: Point = big ? [xe + lerp(te * sin(an), te / sin(an), flat), d + up + lerp(te * cos(an), 0, flat)] : [xe + u * kh * 0.42, d + up * kh + Math.max(u * 0.97, tm)], wO: Point = [xe - 2, d - d * 0.13], wI: Point = [xe + 6, d - d * 0.13 + Math.min(V * 0.85, Math.max(U * 1.3, V * 0.55))], b = old * z, dr = b ? drop(xb, d, xe, -1, 1, Math.min(rd, 60), Math.min(1.75, 91 / Math.min(rd, 60))) : 0, O = grow(sO, wO, dr && dr.o, b), I = grow(sI, wI, dr && dr.i, b); I[0] = Math.min(I[0], xb - V * (big ? 0.2 : 0.02)); ball(dr, O, I, b);
    add(P(xr, y1).L(xr, ys).dir(270).C(xb + V * 0.12, d, 180, k).C(...O, tang(xb + V * 0.12, d, ...O, lerp(big ? lerp(0.58, 0.66, flat) : 0.55, 0.96, b))).L(...I).dir(180 + tang(xb + V * 0.05, d + u, ...I, lerp(big ? 0.62 : 0.58, 0.76, b))).C(xb + V * 0.05, d + u, 0, ki).C(xl, ys + 8, 90, ki).L(xl, y1));
  }
  function vee(x: number, h: number, base: number, W: number, a: number, b: number) { // v and V: thick stroke left. The strokes get a little thinner to the point, so it does not get dark
    const pt = lerp(lerp(0.96, 0.78, ct), 0.42, old * z), A = across(a, W / 2 - a / 2, h), B = across(b, W / 2 - b / 2, h), f = Math.min(A, (A + B) / 2) * pt, m = x + W / 2 + (A - B) * 0.28, t = lerp(0.97, 0.84, ramp(V, 90, 170));
    const x1 = m - f / 2, x2 = m + f / 2, iL: Point = [x + A, h], dL: Point = [x1 + A * t, 0], iR: Point = [x + W - B, h], dR: Point = [x2 - B * t, 0]; // inner lines, going down to the base line
    const c = cross(iL, dL, iR, dR); poly([x, h], [x + A, h], c, [x + W - B, h], [x + W, h], [x2, base], [x1, base]);
    const sa = (x1 - x) / h, sb = (x2 - x - W) / h; const ro = (W - A - B) / 2 - 17; slab(x, x + A, h, -1, 1, 0.7, sa, 1e4, ro); slab(x + W - B, x + W, h, -1, 0.8, 0.95, sb, ro); return x + W;
  }
  function cross(a: Point, b: Point, c: Point, d: Point): Point { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / (x1 * y2 - y1 * x2); return [a[0] + x1 * t, a[1] + y1 * t]; }
  function why() {
    const W = 2 * V + cN * lerp(1.2, 1.12, z), h = xh, A = across(Vd, W / 2 - Vd / 2, h), B = across(thin, W / 2 - thin / 2, h), m = W / 2 + (A - B) * 0.28, f = Math.min(A, (A + B) / 2) * lerp(0.96, 0.86, ct), t = lerp(0.97, 0.9, ramp(V, 90, 170));
    const xL = m - f / 2, xR = m + f / 2, s = (W - xR) / h, ry = (y: number) => xR + s * y, end = desc, bend = ramp(form, 0.05, 0.32) < 0.03 ? 0 : ramp(form, 0.05, 0.32); // ry: the right edge at height y
    const c = cross([A, h], [xL + A * t, 0], [W - B, h], [xR - B * t, 0]);
    const ang = Math.atan2(h, W - xR) * 180 / Math.PI, y0 = lerp(end * 0.3, h * 0.1, bend), b = old * z * ramp(bend, 0.4, 1), yj = (xL - xR + B) / (s + xL / h), xj = xR + s * yj - B; // yj: where the left stroke meets the tail
    const q = P(0, h).L(A, h).L(...c).L(W - B, h).L(W, h).L(ry(y0), y0).dir(ang + 180);
    if (bend > 0.02) { // the tail turns to the left; round forms keep it straight
      const u = U * lerp(1, 1.05, z) * nk, xb = ry(end) - V * 0.62 - cN * 0.13 * bend, xi = xb - V * 0.16, xe = xb - cN * lerp(0.27, 0.32, z) * bend - V * 0.36, lv = ramp(ct, 0.42, 0.78), ly = end + u + V * 0.42, sO: Point = [xe - V * 0.12 * lv, lerp(end + 4, ly, lv)], sI: Point = [lerp(xe, xe + V * 0.38, lv), lerp(end + 4 + Math.max(u, tm), ly, lv)], wO: Point = [xe, end + 14], wI: Point = [xe + 5, end + 14 + Math.min(V * 0.85, Math.max(U * 1.3, V * 0.55))], dr = b ? drop(xb, end, xe - V * 0.12, -1, 1, Math.min(rd, 60), 1.6) : 0;
      let O = grow(sO, wO, dr && dr.o, b), I = grow(sI, wI, dr && dr.i, b); const n = (v: number) => (v % 360 + 540) % 360 - 180, m = (p: Point, c: Point) => mix(p, c, bend), up: Point = [ry(end + u) - B, end + u];
      const aO = tang(xb, end, ...O, lerp(0.5 + 0.2 * lv * (1 - z), 0.96, b)), aI = n(180 + tang(xi, end + u, ...I, lerp(0.58, 0.74, b))), p1 = m([ry(end), end], [xb, end]), p2 = m(up, [xi, end + u]); O = m([ry(end) - B * 0.4, end], O); I = m([ry(end) - B, end], I); ball(dr, O, I, b * bend);
      q.C(...p1, lerp(ang + 180, 180, bend), 0.6).C(...O, lerp(180, aO < 0 ? aO + 360 : aO, bend)).L(...I).dir(lerp(Math.atan2(p2[1] - I[1], p2[0] - I[0]) * 180 / Math.PI, aI, bend)).C(...p2, lerp(ang, 0, bend), 0.6).C(xj, yj, ang, 0.66, 0.6);
    } else q.L(ry(end), end).L(ry(end) - B, end).L(xj, yj);
    add(q);
    const ro = (W - A - B) / 2 - 17; slab(0, A, h, -1, 1, 0.7, xL / h, 1e4, ro); slab(W - B, W, h, -1, 0.8, 0.95, -s, ro); return W;
  }
  function dubya(h: number, q: number, a: number, b: number) { // q: from one thick stroke to the next
    const lean = q * 0.5, A = across(a, lean, h), B = across(b, lean, h), pt = lerp(lerp(0.95, 0.8, ct), 0.5, old * z), f = (A + B) / 2 * pt, W = 2 * q + A * 0.45 + B * 0.55, t = lerp(0.96, 0.86, ramp(V, 90, 170));
    const m1 = W * 0.27 + (A - B) * 0.14, m2 = W * 0.73 + (A - B) * 0.14, top = W / 2, F = f * 1.0; // two points below, one above
    const l1 = m1 - f / 2, r1 = m1 + f / 2, l2 = m2 - f / 2, r2 = m2 + f / 2, tl = top - F / 2, tr = top + F / 2;
    const c1 = cross([A, h], [l1 + A * t, 0], [tl, h], [r1 - B * t, 0]), c2 = cross([tr, h], [l2 + A * t, 0], [W - B, h], [r2 - B * t, 0]), cm = cross([tl + B * t, h], [r1, 0], [tr - A * t, h], [l2, 0]);
    poly([0, h], [A, h], c1, [tl, h], [tr, h], c2, [W - B, h], [W, h], [r2, 0], [l2, 0], cm, [r1, 0], [l1, 0]);
    const ro = tl - A - 24; slab(0, A, h, -1, 1, 0.5, l1 / h, 1e4, ro); slab(W - B, W, h, -1, 0.5, 0.95, (r2 - W) / h, W - B - tr - 24); return W;
  }
  function ex(h: number, W: number, a: number, b: number) {
    const i = W * 0.035, A = across(a, W - a - i, h), B = across(b, W - b - i, h), sh = ramp(V, 100, 180) * V * 0.045; // the thin stroke steps aside at the crossing, or it looks bent
    bar4(W - A, 0, i * 0.8, h, A); const L0 = [0, 0], R1 = [W - B - i, h];
    const at = (y: number) => L0[0] + (R1[0] - L0[0]) * y / h; bar4(0, 0, at(h * 0.5) - sh, h * 0.5, B, B * 0.97); bar4(at(h * 0.5) + sh, h * 0.5, R1[0], h, B * 0.97, B);
    const sb = R1[0] / h, sa = (i * 0.8 - W + A) / h; const ro = (W - A - B) / 2 - 17, rt = (W - B - i * 1.8 - A) / 2 - 17; slab(0, B, 0, 1, 0.85, 0.6, sb, 1e4, ro); slab(W - A, W, 0, 1, 0.4, 0.95, sa, ro); slab(i * 0.8, i * 0.8 + A, h, -1, 0.95, 0.4, -sa, 1e4, rt); slab(W - B - i, W - i, h, -1, 0.6, 0.85, -sb, rt); return W;
  }
  function kay(x: number, W: number, a: number, b: number, y0: number, top: number, r = 0.24) { // the thin arm meets the stem, the thick leg leaves the arm. y0: lowest place of the arm on the stem
    const i = W * 0.03, hx = W - i; let B = b * 1.2, sl = 1; for (let n = 0; n < 6; n++) { sl = (top - y0) / (hx - x); B = b * Math.hypot(1, sl) / sl; } // sl: slope of the lower edge
    const yu = y0 + B * sl, jx = x + (hx - x) * r; poly([x - V * 0.2, y0], [x, y0], [hx, top], [hx - B, top], [x, yu], [x - V * 0.2, yu]);
    const lo = (t: number) => y0 + (t - x) * sl, jy = lo(jx), A = across(a, W - jx - a, jy), k = (jx - W + A) / jy; // the leg: both edges run up into the arm
    const e = (y0 - x * sl + W * sl) / (1 - k * sl), pt = (X: number, y: number, d: number): Point => [X + k * d, y + d]; poly([W - A, 0], [W, 0], pt(W + k * e, e, 0), pt(W + k * e, e, 0.4 * B * sl * 0.5), pt(jx, jy, 0.4 * B * sl * 0.5), [jx, jy]);
    slab(hx - B, hx, top, -1, 0.65, 0.8, -1 / sl, hx - B - x - 26); slab(W - A, W, 0, 1, 0.45, 0.95, k, W - A - x - 0.9 * sL - 26);
  }
  function zed(W: number, h: number, u: number, a: number) {
    const A = across(a, W - a, h - 2 * u) * 1.0, i = W * 0.03; rect(i, h - u, W - i * 0.4, h); rect(0, 0, W, u); poly([0, u * 0.98], [0, u * 0.55], [A * 0.9, u * 0.55], [A, u * 0.98], [W - i * 0.4, h - u * 0.98], [W - i * 0.4, h - u * 0.55], [W - i * 0.4 - A * 0.9, h - u * 0.55], [W - i * 0.4 - A, h - u * 0.98]);
    beak(i, h - u - sL * 0.9 - 12 * z, h - u, -1, u); beak(W, u + sL * 0.95 + 12 * z, u, 1, u);
  }
}
