import { expect, test } from 'vitest';
import { GLYPHS } from '../engine/glyphs.ts';
import { anywhere } from '../engine/hold.ts';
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
  for (let y = -1100.3; y < 2700; y += 0.7) { let w = 0, from = 0; for (const [x, d] of E.filter(([, b, , d]) => b > y !== d > y).map(([a, b, c, d]) => [a + (y - b) * (c - a) / (d - b), d > b ? 1 : -1]).sort((p, q) => p[0] - q[0])) { if (!w) from = x; w += d; if (!w) sum += (x - from) * 0.7; } }
  return sum;
}
const off = (old: Outline[], q: Outline[]) => { const by = (f: (o: Outline[]) => number) => Math.abs(f(q) - f(old)) / f(old); return by(inside) < 0.005 ? 0 : by(lines); };

test('the search finds a crossing, and none in two shapes that only touch', () => {
  const square = (x: number): Outline => [x, 0, 1, x, 10, 1, x + 10, 10, 1, x + 10, 0, 1];
  expect(crossings([[0, 0, 1, 10, 10, 1, 10, 0, 1, 0, 10, 1]])).toEqual([[5, 5]]); expect(crossings([square(0), square(10)])).toEqual([]);
});

test('no outline in a saved file crosses another one or itself, and the ink stays: 80 letters and the box for a missing one', () => {
  let before = 0;
  for (const s of [...TESTS, ...TESTS.map(t => ({ ...t, corners: 20, print: 40 })), ...anywhere(3, 6)]) {
    let n = 0;
    build(s, { clean: true, outlines: (cs, dx) => {
      const old = points(cs, dx), q = outlines(cs, dx), where = `glyph ${n++} ${JSON.stringify(s)}`; if (crossings(old).length) before++;
      expect(crossings(q), where).toEqual([]); expect(off(old, q), where).toBeLessThan(0.005); return q;
    } });
    expect(n).toBe(GLYPHS.length + 1);
  }
  expect(before, 'the last step has work to do').toBeGreaterThan(25);
}, 60_000);
