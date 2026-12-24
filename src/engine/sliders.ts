// The sliders, 0 to 100, and what each one means for the letters.
import { plan } from './letters.ts';
import type { Setting, SliderKey, Values } from './types.ts';

const mix = (a: number, b: number, v: number) => a + (b - a) * v / 100;
export const SLIDERS: [SliderKey, string][] = [['weight', 'Weight'], ['width', 'Width'], ['contrast', 'Contrast'], ['serifs', 'Serifs'], ['shape', 'Shape'], ['corners', 'Corners'], ['print', 'Old print'], ['spacing', 'Spacing']];
export const MORE: [SliderKey, string][] = [['thick', 'Serif thickness'], ['curve', 'Serif curve'], ['ap', 'Aperture']]; // under the fold
export const ALL = [...SLIDERS, ...MORE];
export const START: Setting = { weight: 35, width: 50, contrast: 20, serifs: 0, shape: 50, corners: 0, print: 0, spacing: 50, a: 0, thick: 25, curve: 80, ap: 50 };
export function values(s: Setting): Values {
  const wd = s.width < 50 ? 0.55 + 0.45 * s.width / 50 : 1 + 0.8 * (s.width - 50) / 50, pen = mix(16, 210, s.weight) * (1 + (wd < 1 ? 0.45 : 0.25) * Math.min(0.3, wd - 1)), V = pen, U = pen * (1 - 0.88 * s.contrast / 100);
  return { V, U, wd, form: s.shape / 100, sL: mix(0, 110, s.serifs), round: mix(0, 45, s.corners), wear: s.print / 100, track: (s.spacing - 50) / 50, aForm: s.a >= 50 ? 1 : 0, thick: s.thick / 100, curve: s.curve / 100, ap: s.ap / 100 };
}

// ---- limits ----
// Each rule says how much room is left (0 or more is good) and which sliders share it. All rules work in both directions.
type Rule = { by: SliderKey[]; room: (v: Values) => number };
const thinner = (v: Values) => Math.min(v.U, v.V);
const RULES: Rule[] = [
  { by: ['weight', 'contrast', 'width'], room: v => 130 - v.U },                  // level strokes thicker than this fill up e, a and s
  { by: ['weight', 'contrast', 'width'], room: v => v.U - 10 },                    // a hairline that still prints
  { by: ['serifs', 'width', 'weight', 'shape'], room: v => 0.42 * plan(v).cN - v.sL },     // serifs inside n may not touch
  { by: ['corners', 'weight', 'contrast', 'width'], room: v => 0.48 * thinner(v) - v.round },
  { by: ['print', 'weight', 'contrast', 'width'], room: v => 0.25 * thinner(v) - 12 * v.wear },
  { by: ['spacing', 'serifs', 'width', 'weight', 'shape'], room: v => { const g = plan(v), n = (0.545 - 0.045 * g.geo) * g.cN + 0.1 * g.V; return n + (g.track < 0 ? 0.45 : 0.9) * n * g.track - 0.9 * g.sL - 8; } },
  { by: ['thick', 'weight', 'width'], room: v => 120 - v.V * (0.1 + 0.9 * v.thick) }, // a slab thicker than this fills the counters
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
