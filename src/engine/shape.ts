// The slider Shape: styles that are drawn letter by letter, and Intensity, how far the base letter goes to them.
// A style is data (shapes/*.json): for each character one or two drawings, [advance, path], the normal weight first. They are the approved drawings; shape.test.ts holds them.
import { alike, between, contourOf, edges, match, way, type Match } from './morph.ts';
import { START } from './sliders.ts';
import type { Contour, Point, Seg, Setting, SliderKey } from './types.ts';
import { area, hyp } from './union.ts';
import CREATRIO from './shapes/creatrio.json' with { type: 'json' };
import CASSIOPEIA from './shapes/cassiopeia.json' with { type: 'json' };

export type StyleName = 'creatrio' | 'cassiopeia';
type Drawing = { contours: Contour[]; adv: number };
export interface Style {
  name: string;
  data: Record<string, (string | number)[][]>;
  strokes: number[];  // the thickness of the stems of each drawing
  most: number;       // the thickest stem that the letters can take
  xh: number;         // x-height and capital height, in parts of 1000 of the em
  cap: number;
  rest: Partial<Setting>; // where the resting sliders of the base letter go, so that a character with no drawing fits
  jump: string;       // letters with another skeleton than the base: they change at one place, JUMP
  rings: string;      // letters that grow and get a ring: a white more than the base letter
}
/** The place of Intensity where a letter that cannot grow changes. */
export const JUMP = 50;
export const STYLES: Record<StyleName, Style> = {
  creatrio: { name: 'Creatrio', data: CREATRIO, strokes: [77.8], most: 125, xh: 466.7, cap: 700, rest: { contrast: 0, xh: 39, cap: 64 }, jump: 'AEF', rings: '' },
  cassiopeia: { name: 'Cassiopeia', data: CASSIOPEIA, strokes: [100, 27.8], most: 100, xh: 475, cap: 700, rest: { contrast: 0, xh: 42, cap: 64, a: 100, shape: 0 }, jump: 'AEFabemos0349', rings: 'gitu' },
};
/** These still work with a drawn style; all others rest at Intensity 100. */
export const LIVE: SliderKey[] = ['weight', 'corners', 'print', 'spacing'];

function parse(d: string): Contour[] {
  const out: Contour[] = []; let c: Contour | null = null, x = 0, y = 0;
  for (const [, k, rest] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (k === 'M') { [x, y] = n; c = { x, y, segs: [] }; out.push(c); } else if (k === 'L') { c!.segs.push(['L', n[0], n[1]]); [x, y] = n; }
    else if (k === 'C') { c!.segs.push(['C', ...n] as Seg); [, , , , x, y] = n; } else if (k === 'Q') { const [a, b, X, Y] = n; c!.segs.push(['C', x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, X, Y]); x = X; y = Y; }
  }
  return out;
}
const back = (c: Contour): Contour => contourOf(edges(c).reverse().map(({ p: [a, b, d, e], line }) => ({ p: [e, d, b, a], line })));
// is the point inside the outline?
function inside(c: Contour, x: number, y: number) { let odd = false; for (const { p } of edges(c)) { let a = p[0]; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t, z = [0, 1].map(k => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]) as Point; if (a[1] > y !== z[1] > y && a[0] + (y - a[1]) * (z[0] - a[0]) / (z[1] - a[1]) > x) odd = !odd; a = z; } } return odd; }
/** All parts turn one way and all holes the other way, as in the base letters. */
const turned = (cs: Contour[]) => cs.map((c, i) => { const depth = cs.filter((o, j) => j !== i && Math.abs(area(o)) > Math.abs(area(c)) && inside(o, c.x, c.y)).length; return area(c) > 0 === (depth % 2 === 0) ? c : back(c); });

const seen: Record<string, Drawing[]> = {};
/** The drawings of a character as they are, in the units of the style. */
export function drawings(style: StyleName, ch: string): Drawing[] | null {
  const raw = STYLES[style].data[ch]; if (!raw) return null;
  return seen[style + ch] ??= raw.map(([adv, d]) => ({ adv: adv as number, contours: turned(parse(d as string)) }));
}

// ---- weight by stroke ----
/** Each edge goes `d` to the outside; heights stay on their lines. */
export function thicker(cs: Contour[], d: number, lines: number[]): Contour[] {
  if (Math.abs(d) < 1e-6) return cs;
  const Y = cs.flatMap(c => edges(c).flatMap(({ p }) => [p[0][1], p[3][1]])), lo = Math.min(...Y), hi = Math.max(...Y);
  const keep = [...new Set([lo, ...lines.filter(l => l > lo + 40 && l < hi - 40 && Y.some(y => Math.abs(y - l) < 6)), hi])].sort((a, b) => a - b), from = keep.map(l => l + (l < 100 ? -d : d));
  const at = (y: number) => { let i = 0; while (i < keep.length - 2 && y > from[i + 1]) i++; return keep.length < 2 ? y : keep[i] + (y - from[i]) * (keep[i + 1] - keep[i]) / (from[i + 1] - from[i]); };
  return cs.map(c => {
    const E = edges(c), n = E.length, off = (a: number): Point => [Math.sin(a) * d, -Math.cos(a) * d], end = E.map(({ p }, i): Point => {
      const a = way(p, true), b = way(E[(i + 1) % n].p, false), half = Math.cos((b - a) / 2), u = off(a), v = off(b), m = Math.max(half * half, 0.2); return [p[3][0] + (u[0] + v[0]) / 2 / m, p[3][1] + (u[1] + v[1]) / 2 / m]; });
    const put = ([x, y]: Point): Point => [x, at(y)];
    return contourOf(E.map(({ p, line }, i) => { const a = end[(i + n - 1) % n], z = end[i], l = hyp(p[3][0] - p[0][0], p[3][1] - p[0][1]) || 1, u: Point = [(p[3][0] - p[0][0]) / l, (p[3][1] - p[0][1]) / l], k = Math.max(0, ((z[0] - a[0]) * u[0] + (z[1] - a[1]) * u[1]) / l);
      return { line, p: [put(a), put([a[0] + (p[1][0] - p[0][0]) * k, a[1] + (p[1][1] - p[0][1]) * k]), put([z[0] + (p[2][0] - p[3][0]) * k, z[1] + (p[2][1] - p[3][1]) * k]), put(z)] }; }));
  });
}
const NORMAL = 83.9; // the stem of the base letter at the start: there a style has the weight that it was drawn with
/** The stem of the style, for a stem V of the base letter. */
export const stemOf = (style: StyleName, V: number) => { const { strokes, most } = STYLES[style]; return Math.min(most, V * strokes[0] / NORMAL); };
const weights: Record<string, Match> = {};
/** A letter of the style with this stem. */
export function styled(style: StyleName, ch: string, stem: number): Drawing | null {
  const D = drawings(style, ch); if (!D) return null; const { strokes, xh, cap } = STYLES[style], [a, b] = strokes, lines = [0, ch >= 'a' ? xh : cap];
  if (Math.abs(stem - a) < 1e-6) return D[0]; if (!D[1]) { const d = (stem - a) / 2; return { contours: thicker(D[0].contours, d, lines), adv: D[0].adv + 2 * d }; }
  if (stem < b) { const d = (stem - b) / 2; return { contours: thicker(D[1].contours, d, lines), adv: D[1].adv + 2 * d }; }
  const t = (a - stem) / (a - b); return { contours: between(weights[style + ch] ??= match(D[0].contours, D[1].contours), t), adv: D[0].adv + (D[1].adv - D[0].adv) * t };
}

// ---- Intensity ----
export const intensityOf = (s: Setting) => s.style ? s.much ?? 0 : 0;
/** The setting that the base letter is drawn with: the resting sliders fade to the place that fits the style. */
export function faded(s: Setting): Setting {
  const t = intensityOf(s) / 100; if (!t) return s; const { rest, most, strokes } = STYLES[s.style!], out: Setting = { ...s, g: s.g }, to = (a: number, b: number) => a + (b - a) * t;
  for (const k of Object.keys(START) as (keyof Setting)[]) { const v = s[k], z = { ...START, ...rest }[k]; if ((LIVE as string[]).includes(k)) continue; if (k === 'a' || k === 'g') { if (t >= JUMP / 100) (out[k] as unknown) = z; } else (out[k] as number) = to(v as number, z as number); }
  const top = START.weight + (most * NORMAL / strokes[0] - NORMAL) / 1.94; out.weight = to(s.weight, Math.min(s.weight, top)); return out;
}
const paths = new Map<string, { base: string; m: Match | null }>();
/** The letter of the setting: the base letter `base` (outlines without overlaps) on its way to the style. V: the stem of the base; em: the em of the font in parts of 1000. null: the base letter stays. */
export function shaped(s: Setting, ch: string, base: () => Contour[] | null, V: number, em: number): { contours: Contour[]; adv: number; own: number } | null {
  const style = s.style!, t = intensityOf(s) / 100, { jump, rings } = STYLES[style], d = t > 0 ? styled(style, ch, stemOf(style, V / em)) : null; if (!d) return null;
  const drawn = () => ({ contours: d.contours.map(c => sized(c, em)), adv: d.adv * em, own: 1 }); if (t >= 1) return drawn();
  const b = jump.includes(ch) ? null : base(), to = drawn(); if (!b || !alike(b, to.contours, rings.includes(ch) ? 1 : 0)) return t * 100 >= JUMP ? to : null;
  const key = JSON.stringify([b, to.contours]), was = paths.get(ch), m = was?.base === key ? was.m! : match(b, to.contours); paths.set(ch, { base: key, m }); // the same pairs as long as only Intensity moves
  return { contours: between(m, t), adv: to.adv, own: t };
}
const sized = (c: Contour, k: number): Contour => k === 1 ? c : { x: c.x * k, y: c.y * k, segs: c.segs.map(([kind, ...n]) => [kind, ...n.map(v => v * k)] as Seg) };
