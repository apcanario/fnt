import { expect, test } from 'vitest';
import { GLYPHS } from '../engine/glyphs.ts';
import { anywhere, FULL } from '../engine/hold.ts';
import { TESTS } from '../engine/tests.ts';
import { build } from './build.ts';
import { crossings } from './crossings.ts';
import { outlines } from './join.ts';
import { points, type Outline } from './ttf.ts';

// the ink that the points of a file hold, by the area inside; right when nothing overlaps
function inside(all: Outline[]) {
  let sum = 0;
  for (const q of all) for (let i = 0, n = q.length / 3; i < n; i++) {
    const at = (k: number) => q.slice((i + k) % n * 3, (i + k) % n * 3 + 3), [a, b, on] = at(0), [c, d, next] = at(1); if (!on) continue; if (next) { sum += (a * d - c * b) / 2; continue; }
    const [e, f] = at(2); sum += (2 * (a * d - c * b) + 2 * (c * f - e * d) + (a * f - e * b)) / 6;
  }
  return Math.abs(sum);
}

// the same on level lines: slow, and right with overlaps too
function lines(all: Outline[]) {
  const E: number[][] = []; let sum = 0;
  for (const q of all) for (let i = 0, n = q.length / 3; i < n; i++) {
    const at = (k: number) => q.slice((i + k) % n * 3, (i + k) % n * 3 + 3), [a, b, on] = at(0), [c, d, next] = at(1), [e, f] = at(2); if (!on) continue; if (next) { E.push([a, b, c, d]); continue; }
    for (let k = 0; k < 12; k++) { const [x0, y0, x1, y1] = [k / 12, (k + 1) / 12].flatMap(t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e, (1 - t) ** 2 * b + 2 * t * (1 - t) * d + t * t * f]); E.push([x0, y0, x1, y1]); }
  }
  const rows = new Map<number, [number, number][]>(); // row k is the level line at k * 0.7 + 0.3
  for (const [a, b, c, d] of E) for (let k = Math.ceil((Math.min(b, d) - 0.3) / 0.7); k * 0.7 + 0.3 < Math.max(b, d); k++) { const x: [number, number] = [a + (k * 0.7 + 0.3 - b) * (c - a) / (d - b), d > b ? 1 : -1], row = rows.get(k); if (row) row.push(x); else rows.set(k, [x]); }
  for (const row of rows.values()) { let w = 0, from = 0; for (const [x, d] of row.sort((p, q) => p[0] - q[0])) { if (!w) from = x; w += d; if (!w) sum += (x - from) * 0.7; } }
  return sum;
}
const off = (old: Outline[], q: Outline[]) => { const by = (f: (o: Outline[]) => number) => Math.abs(f(q) - f(old)) / f(old); return by(inside) < 0.005 ? 0 : by(lines); };

test('the search finds a crossing, and none in two shapes that only touch', () => {
  const square = (x: number): Outline => [x, 0, 1, x, 10, 1, x + 10, 10, 1, x + 10, 0, 1];
  expect(crossings([[0, 0, 1, 10, 10, 1, 10, 0, 1, 0, 10, 1]])).toEqual([[5, 5]]); expect(crossings([square(0), square(10)])).toEqual([]);
});

test('no outline in a saved file crosses another one or itself, and the ink stays: each letter and the box for a missing one', () => {
  let before = 0, round = 0;
  for (const s of [...TESTS, ...TESTS.map(t => ({ ...t, corners: 20, print: 40 })), ...anywhere(3, FULL ? 12 : 3)]) {
    let n = 0; const chars = [...GLYPHS].filter((c, i) => FULL || c.normalize('NFD').length === 1 || i % 3 === round % 3).join(''); round++; // the quick run takes each accent in one of three settings
    build(s, { chars, clean: true, outlines: (cs, dx) => {
      const old = points(cs, dx), q = outlines(cs, dx), where = `glyph ${n++} ${JSON.stringify(s)}`; if (crossings(old).length) before++;
      expect(crossings(q), where).toEqual([]); expect(off(old, q), where).toBeLessThan(0.005); return q;
    } });
    expect(n).toBe(chars.length + 1);
  }
  expect(before, 'the last step has work to do').toBeGreaterThan(15);
}, 60_000);
