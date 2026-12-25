import { expect, test } from 'vitest';
import { GLYPHS } from '../engine/glyphs.ts';
import { MINE_1 } from '../engine/mine.ts';
import { ALL, inside, START } from '../engine/sliders.ts';
import { TESTS } from '../engine/tests.ts';
import type { Contour, Setting, SliderKey } from '../engine/types.ts';
import { build, place } from './build.ts';

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

test('each slider and each form changes the letters on the live page', () => {
  const s: Setting = { ...TESTS[2], corners: 0, print: 0 }, before = build(s, { chars: 'aefgEHnopv' });
  for (const k of [...ALL.map(([k]) => k), 'a', 'g'] as const) expect(same(before, build({ ...s, [k]: s[k]! > 50 ? 5 : 95 }, { chars: 'aefgEHnopv' })), k).toBe(false);
});

// an accent on a tall capital, a cedilla and the two turned signs may reach into the next line
const inLine = (c: string) => c.normalize('NFD').length === 1 && !'¿¡'.includes(c), underTop = (c: string) => c.normalize('NFD')[0] >= 'a' || inLine(c);

// the edges of the ink every 5 units of height, counted here and not with the code of the spacing
function edges(cs: Contour[]) {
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

/** The pairs that come too near; and no ink may leave the line. */
function tooNear(s: Setting) {
  const chars = GLYPHS, near: string[] = [], { M, pairs, g, low } = place(s, { chars }), kern = new Map(pairs.map(([a, b, k]) => [a + b, k])), E = Object.fromEntries([...chars].map(c => [c, edges(M[c].contours)]));
  for (const a of chars) {
    const A = E[a]; if (underTop(a)) expect(A.head, a).toBeLessThan(g.line[0]); if (inLine(a)) expect(A.foot, a).toBeGreaterThanOrEqual(low);
    for (const b of chars) { const B = E[b]; let gap = 1e9; for (let i = Math.max(A.lo, B.lo); i <= Math.min(A.hi, B.hi); i++) if (B.L[i] - A.R[i] < gap) gap = B.L[i] - A.R[i]; gap += M[a].adv - M[a].lsb + M[b].lsb + (kern.get(a + b) ?? 0); if (gap < (a === 'f' && 'bhkl'.includes(b) ? -0.7 * g.V : 8)) near.push(`${a}${b} ${Math.round(gap)}`); }
  }
  return near;
}

// thin serifs may come as near as 13 units, on the lines that the spacing reads; the hook of f may run into the stem of b h k l, and never through it
test('at the ends of the heights no two letters come too near, and no ink leaves the line', () => {
  const near: string[] = [];
  for (const t of [START, TESTS[2], TESTS[4]]) for (const old of t === START ? [true, false] : [false]) for (const x of [0, 100]) for (const long of [0, 100]) for (const c of [0, 100]) { // old: the ends up to letters 9
    const at = (k: SliderKey, v: number) => old ? v : inside(k, v), xh = at('xh', x), cap = at('cap', c), s = { ...t, xh, asc: at('asc', long), desc: at('desc', long), cap }; near.push(...tooNear(s).map(n => `${n} (x-height ${xh}, ends ${long}, capitals ${cap})`));
  }
  expect(near).toEqual([]);
  for (const t of [START, ...TESTS]) { const { M, g, low } = place(t); for (const c of GLYPHS) { const { head, foot } = edges(M[c].contours); expect(head, `${c}, natural heights`).toBeLessThan(g.line[0]); expect(foot, `${c}, natural heights`).toBeGreaterThanOrEqual(low); } }
  const black = { ...START, weight: 100, contrast: 60, xh: inside('xh', 100), desc: inside('desc', 0) }, { M, g, low } = place(black), foot = Math.min(...Object.keys(M).filter(inLine).map(c => edges(M[c].contours).foot));
  expect(foot, 'ink below the line of the plan').toBeLessThan(g.line[1]); expect(foot).toBeGreaterThanOrEqual(low);
}, 60_000);

test('the setting of Pedro: no two letters come too near, and no ink leaves the line', () => { expect(tooNear(MINE_1)).toEqual([]); });

test('the pairs of a text alone get the same kerning as all pairs together', () => {
  const all = place(TESTS[4]).pairs, only = place(TESTS[4], { only: ['To', 'AV', 'r.', 'nn', 'a ', 'ő?'] }).pairs, near = (p: typeof all) => p.filter(([a, b]) => ['To', 'AV', 'r.', 'nn'].includes(a + b)).map(String).sort();
  expect(only.length).toBeGreaterThan(1); expect(near(only)).toEqual(near(all)); expect(only.length).toBe(near(only).length);
});

test('with all decorative boxes off a font is the same, byte for byte; a changed letter changes only itself and its pairs', () => {
  const s: Setting = { ...START, weight: 45 }, chars = 'AVOnHl', off = build(s, { chars }), one = place({ ...s, deco: { forms: { V: 'closed' }, two: false } }, { chars }), plain = place(s, { chars });
  expect(same(off, build({ ...s, deco: { forms: {}, two: false } }, { chars }))).toBe(true); expect(same(off, build({ ...s, deco: { forms: { V: 'closed' }, two: false } }, { chars }))).toBe(false);
  for (const c of 'AOnHl') expect(one.M[c]).toEqual(plain.M[c]); expect(one.pairs.filter(p => !p.slice(0, 2).includes('V'))).toEqual(plain.pairs.filter(p => !p.slice(0, 2).includes('V')));
  const two = place({ ...s, deco: { forms: { O: 'slash' }, two: true } }, { chars: 'oOn' }), N = place(s, { chars: 'NO' }); expect(two.M.n).toEqual(N.M.N); expect(two.M.o).toEqual(N.M.O); expect(two.M.O).not.toEqual(two.M.o); expect(two.g.V).toBe(plain.g.V);
});
