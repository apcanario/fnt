// The slider Serifs, 0 to 100: from no serif, over a hint at the end of a stem, to a full serif at 50 and a huge one at 100.
// The numbers follow published faces: a flared sans, a face with half serifs, book faces, slabs. They are a choice by eye.

/** The place where the letters that have another form with serifs take it: g with two storeys, the joint of K and k, the round comma, the tail of y and Q, the leg of R. */
export const FORMS_AT = 35;

// at: the place of the slider. Lengths: 2 is the longest serif, 225 units, as in letters 10c, so 1 is about 1.3 stems of the start setting. first: the length at the left of a head and at the right of a foot, other: at the remaining corners.
// thick: how much of the full thickness. high: how far above the serif the stem begins to get wider, while the serif is a hint
const at = [0, 1, 5, 10, 20, 35, 50, 75, 100];
const TABLE = {
  first: [0, 0.015, 0.09, 0.18, 0.38, 0.68, 0.95, 1.45, 2],
  other: [0, 0.008, 0.06, 0.12, 0.22, 0.51, 0.85, 1.41, 2],
  thick: [0, 0.005, 0.05, 0.133, 0.33, 0.53, 0.65, 0.82, 1],
  high: [0.5, 0.6, 0.87, 0.92, 0.75, 0.55, 0.45, 0.42, 0.42],
};
// a line through the places that never turns between them (Fritsch and Carlson)
function smooth(ys: number[]) {
  const n = ys.length, d = ys.slice(1).map((y, i) => (y - ys[i]) / (at[i + 1] - at[i]));
  const m = ys.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x: number) => { const i = Math.max(0, Math.min(n - 2, at.findLastIndex(a => a <= x))), h = at[i + 1] - at[i], t = (x - at[i]) / h, u = 1 - t; return ys[i] * (1 + 2 * t) * u * u + ys[i + 1] * (1 + 2 * u) * t * t + h * t * u * (m[i] * u - m[i + 1] * t); };
}
const first = smooth(TABLE.first), other = smooth(TABLE.other), thick = smooth(TABLE.thick), high = smooth(TABLE.high);
const part = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** The length of a serif in units, at a place of the slider and with a stem of V. A hint follows the stem; a full serif has its own length, as in published faces, where a bold serif is hardly longer. */
export const lengthAt = (x: number, V: number) => 112.5 * first(x) * (1 + (Math.min(1.3, Math.max(0.35, V / 84)) - 1) * (1 - part(x, 10, 60)));
/** All that the letters take from the place of the slider. */
export function serifsAt(x: number, V: number) {
  const t = part(x, 10, 50);
  return { sL: lengthAt(x, V), lo: x > 0 ? other(x) / first(x) : 0.5, sm: thick(x), sh: high(x), z: 0.6 * t + 0.4 * t * t * (3 - 2 * t), full: x >= FORMS_AT ? 1 : 0 };
}
/** The thickness of a full serif for a place of Serif thickness (0 to 1, and past both ends) and a level stroke of U. plain: where a thicker one has no room. */
export function slabOf(k: number, U: number) {
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), a = U * (0.45 + 0.8 * clamp(k, 0, 1));
  return { full: clamp(k > 1 ? a + (Math.max(a, 175) - a) * (k - 1) / 0.5 : k < 0 ? a + (10 - a) * k / -0.4 : a, 10, 175), plain: clamp(a, 10, 120) };
}
