// The sliders, 0 to 100, and what each one means for the letters.
import { plan } from './letters.ts';
import type { Setting, SliderKey, Values } from './types.ts';

const mix = (a: number, b: number, v: number) => a + (b - a) * v / 100;
export const SLIDERS: [SliderKey, string][] = [['weight', 'Weight'], ['width', 'Width'], ['contrast', 'Contrast'], ['serifs', 'Serifs'], ['shape', 'Shape'], ['bends', 'Smooth to square'], ['corners', 'Corners'], ['print', 'Old print'], ['spacing', 'Spacing']];
export const MORE: [SliderKey, string][] = [['thick', 'Serif thickness'], ['curve', 'Serif curve'], ['ap', 'Aperture'], ['cut', 'End cut'], ['xh', 'X-height'], ['asc', 'Ascenders'], ['desc', 'Descenders'], ['cap', 'Capital height'], ['capw', 'Capital widths'], ['trap', 'Ink traps'], ['point', 'Sharp points']]; // under the fold. X-height: small (tall letters) to large (compact). Capital widths: even to old (narrow E and S, wide O)
export const ALL = [...SLIDERS, ...MORE];
export const START: Setting = { weight: 35, width: 50, contrast: 20, serifs: 0, shape: 50, corners: 0, print: 0, spacing: 50, a: 0, g: null, thick: 50, curve: 80, ap: 50, xh: 50, asc: 50, desc: 50, cap: 50, capw: 50, trap: 0, point: 0, bends: 0, cut: 50 };
/** A slider that stands only at some places: their names, from 0 to 100 in equal steps. */
export const STOPS: Partial<Record<SliderKey, string[]>> = { bends: ['Smooth', 'Eight sides', 'Six sides', 'Cut corners', 'Square'] };
/** The form of a: at Cut corners and Square a letter a with one storey would be an o, so it always has two there. */
export const aOf = (s: Setting) => s.bends > 62 ? 0 : s.a;
/** The form of g: a choice made by hand always counts; without one a letter with serifs gets two storeys, a letter without serifs one. */
export const gOf = (s: Setting) => s.g ?? (s.serifs > 0 ? 100 : 0);
// how much a thin stroke can wear: a quarter of its thickness. From two thirds of that on the slider goes slower, so that it still does something at its end
const wearOf = (w: number, thin: number) => { const most = Math.min(1, thin / 48), k = most * 0.66; return w <= k ? w : k + (w - k) * (most - k) / (1 - k); };
/** Places of a slider that have a name; between them it shows its number. */
export const NAMES: Partial<Record<SliderKey, Record<number, string>>> = { cut: { 0: 'Level', 50: 'Square to the curve', 100: 'Upright' } };
export function values(s: Setting): Values {
  const side = (k: SliderKey) => (s[k] - 50) / 50, hx = side('xh'), em = hx > 0 ? 1 - 0.13 * hx : 1 - 0.32 * hx; // a small x-height gets a larger em, so its strokes are a little thicker against it
  const wd = s.width < 50 ? 0.55 + 0.45 * s.width / 50 : 1 + 0.8 * (s.width - 50) / 50, pen = mix(16, 210, s.weight) * (1 + (wd < 1 ? 0.45 : 0.25) * Math.min(0.3, wd - 1)) * em ** 0.75, V = pen, U = pen * (1 - 0.88 * s.contrast / 100);
  return { h: { x: hx, a: side('asc'), d: side('desc'), c: side('cap'), w: side('capw') }, V, U, wd, form: s.shape / 100, sL: 152 * (s.serifs / 100) ** 0.5, bends: Math.round(s.bends / 25), cutQ: (s.cut - 50) / 50, round: mix(0, 45, s.corners), wear: wearOf(s.print / 100, Math.min(U, V)), track: (s.spacing - 50) / 50, aForm: s.a >= 50 ? 1 : 0, gForm: gOf(s) >= 50 ? 1 : 0, thick: s.thick / 100, curve: s.curve / 100, ap: s.ap / 100, point: s.point / 100, trapT: s.trap / 100 };
}

// ---- limits ----
// Each rule says how much room is left (0 or more is good) and which sliders share it. All rules work in both directions.
type Rule = { by: SliderKey[]; room: (v: Values) => number };
const thinner = (v: Values) => Math.min(v.U, v.V);
const RULES: Rule[] = [
  { by: ['contrast', 'width', 'weight', 'xh'], room: v => v.U / v.V - 0.32 * Math.min(1, Math.max(0, (1 - v.wd) / 0.36)) * Math.min(1, Math.max(0, (v.V - 60) / 50)) }, // narrow and dark with hairlines: the ends of c and G have no room
  { by: ['weight', 'contrast', 'width', 'xh'], room: v => 130 - v.U },                  // level strokes thicker than this fill up e, a and s
  { by: ['weight', 'contrast', 'width', 'xh'], room: v => v.U - 10 },                    // a hairline that still prints
  { by: ['serifs', 'width', 'weight', 'shape', 'xh'], room: v => 0.42 * plan(v).cN - v.sL },     // serifs inside n may not touch
  { by: ['thick', 'weight', 'contrast', 'width', 'xh'], room: v => 120 - v.U * (0.45 + 0.8 * v.thick) }, // a slab thicker than this fills the counters
  { by: ['corners', 'weight', 'contrast', 'width', 'xh'], room: v => 0.48 * thinner(v) - v.round },

  { by: ['spacing', 'serifs', 'width', 'weight', 'shape', 'xh'], room: v => { const g = plan(v), n = (0.545 - 0.045 * g.geo) * g.cN + 0.1 * g.V; return n + (g.track < 0 ? 0.45 : 0.9) * n * g.track - 0.9 * g.sL - 8; } },
];
const ok = (r: Rule, s: Setting) => r.room(values(s)) >= -1e-6;
export const broken = (s: Setting) => RULES.filter(r => !ok(r, s));
export type Stop = { k: SliderKey; up: boolean }; // the slider to move, and in which direction
export function range(s: Setting, key: SliderKey) { // the free part of one slider now, and what stops it at each end
  const free = (v: number) => RULES.every(r => !r.by.includes(key) || ok(r, { ...s, [key]: v })); let lo = s[key], hi = s[key]; while (lo > 0 && free(lo - 1)) lo--; while (hi < 100 && free(hi + 1)) hi++;
  const who = (v: number): Stop | null => { // the slider that has to move least to make room, and in which direction
    const r = RULES.find(r => r.by.includes(key) && !ok(r, { ...s, [key]: v })); if (!r) return null; let best: Stop | null = null, bd = 1e9;
    for (const k of r.by) if (k !== key) for (let d = 1; d <= 100 && d < bd; d++) if ([s[k] - d, s[k] + d].some(x => x >= 0 && x <= 100 && ok(r, { ...s, [key]: v, [k]: x }))) { bd = d; best = { k, up: s[k] + d <= 100 && ok(r, { ...s, [key]: v, [k]: s[k] + d }) }; } return best ?? { k: r.by.find(k => k !== key)!, up: true }; };
  return { lo, hi, byLo: lo > 0 ? who(lo - 1) : null, byHi: hi < 100 ? who(hi + 1) : null };
}
