import { expect, test } from 'vitest';
import { GLYPHS } from '../engine/glyphs.ts';
import { ALL, broken, START } from '../engine/sliders.ts';
import { TESTS } from '../engine/tests.ts';
import type { Contour, Setting } from '../engine/types.ts';
import { build, place } from './build.ts';

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

test('each slider and each form changes the letters on the live page', () => {
  const s: Setting = { ...TESTS[2], corners: 0, print: 0 }, before = build(s, { chars: 'aefgEHnop' });
  for (const k of [...ALL.map(([k]) => k), 'a', 'g'] as const) expect(same(before, build({ ...s, [k]: s[k]! > 50 ? 5 : 95 }, { chars: 'aefgEHnop' })), k).toBe(false);
});

// the edges of the ink every 5 units of height, counted here and not with the code of the spacing
function edges(cs: Contour[]) {
  const L = new Map<number, number>(), R = new Map<number, number>();
  const line = (x0: number, y0: number, x1: number, y1: number) => { for (let i = Math.ceil(Math.min(y0, y1) / 5); i * 5 < Math.max(y0, y1); i++) { const x = x0 + (i * 5 - y0) * (x1 - x0) / (y1 - y0); L.set(i, Math.min(L.get(i) ?? 1e9, x)); R.set(i, Math.max(R.get(i) ?? -1e9, x)); } };
  for (const c of cs) {
    let { x, y } = c;
    for (const s of c.segs) {
      if (s[0] === 'L') { line(x, y, s[1], s[2]); [, x, y] = s; continue; }
      const [, a, b, d, e, X, Y] = s, x0 = x, y0 = y; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t, nx = u ** 3 * x0 + 3 * u * u * t * a + 3 * u * t * t * d + t ** 3 * X, ny = u ** 3 * y0 + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * Y; line(x, y, nx, ny); x = nx; y = ny; }
    }
  }
  return { L, R };
}

// thin serifs may come as near as 6 units; the hook of f may run into the stem of b h k l, and never through it
test('at the ends of the heights no two letters come too near, and no ink leaves the line', () => {
  const chars = GLYPHS, near: string[] = [];
  for (const t of [START, TESTS[2], TESTS[4]]) for (const xh of [0, 100]) for (const long of [0, 100]) for (const cap of [0, 100]) {
    const s = { ...t, xh, asc: long, desc: long, cap }, { M, pairs, g, low } = place(s, { chars }), kern = new Map(pairs.map(([a, b, k]) => [a + b, k])), E = Object.fromEntries([...chars].map(c => [c, edges(M[c].contours)]));
    for (const a of chars) {
      const heights = [...E[a].L.keys()].map(i => i * 5); expect(Math.max(...heights), a).toBeLessThan(g.line[0]); expect(Math.min(...heights), a).toBeGreaterThanOrEqual(low);
      for (const b of chars) { let gap = 1e9; for (const [i, r] of E[a].R) if (E[b].L.has(i)) gap = Math.min(gap, M[a].adv - M[a].lsb - r + M[b].lsb + E[b].L.get(i)! + (kern.get(a + b) ?? 0)); if (gap < (a === 'f' && 'bhkl'.includes(b) ? -0.7 * g.V : 5)) near.push(`${a}${b} ${Math.round(gap)} (x-height ${xh}, ends ${long}, capitals ${cap})`); }
    }
  }
  expect(near).toEqual([]);
  const black = { ...START, weight: 100, contrast: 60, xh: 100, desc: 0 }, { M, g, low } = place(black), foot = Math.min(...Object.values(M).flatMap(m => [...edges(m.contours).L.keys()].map(i => i * 5)));
  expect(broken(black)).toEqual([]); expect(foot, 'ink below the line of the plan').toBeLessThan(g.line[1]); expect(foot).toBeGreaterThanOrEqual(low);
}, 60_000);

test('the pairs of a text alone get the same kerning as all pairs together', () => {
  const all = place(TESTS[4]).pairs, only = place(TESTS[4], { only: ['To', 'AV', 'r.', 'nn', 'a ', 'é?'] }).pairs, near = (p: typeof all) => p.filter(([a, b]) => ['To', 'AV', 'r.', 'nn'].includes(a + b)).map(String).sort();
  expect(only.length).toBeGreaterThan(1); expect(near(only)).toEqual(near(all)); expect(only.length).toBe(near(only).length);
});
