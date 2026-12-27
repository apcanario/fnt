import { expect, test } from 'vitest';
import { place } from '../font/build.ts';
import { GLYPHS } from './glyphs.ts';
import { anywhere, FULL } from './hold.ts';
import { against, KNOWN, listOf, type Found } from './known.ts';
import { MINE_1 } from './mine.ts';
import { START, STOPS } from './sliders.ts';
import type { Contour, Point, Setting } from './types.ts';
import { area } from './union.ts';

const squared = (s: Setting, stop: number, chars = GLYPHS) => place({ ...s, bends: stop * 25 }, { chars, clean: true }).M;
const polygon = (c: Contour) => { const P: Point[] = []; let x = c.x, y = c.y; for (const s of c.segs) { if (s[0] === 'L') { [, x, y] = s; P.push([x, y]); continue; } for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t, at = (a: number, b: number, d: number, e: number) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * e; P.push([at(x, s[1], s[3], s[5]), at(y, s[2], s[4], s[6])]); } x = s[5]; y = s[6]; } return P; };
const box = (F: Point[][]) => { const X = F.flat().map(p => p[0]), Y = F.flat().map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };

/** What changes too much from the smooth letter to the one at a stop. */
function compare(settings: Iterable<Setting>) {
  const found: Found[] = []; let i = 0;
  for (const any of settings) {
    const s0 = { ...any, print: 0, trap: 0, spacing: 50, a: 0 }, stop = 1 + i++ % 4, s = { ...s0, bends: stop * 25 }, smooth = squared(s0, 0), square = squared(s0, stop), bad: Found['bad'] = [];
    for (const c of GLYPHS) {
      const [A, B] = [smooth[c].contours, square[c].contours], why: string[] = [], sum = (L: Contour[]) => L.reduce((t, k) => t + area(k), 0), whites = (L: Contour[]) => L.filter(k => Math.sign(area(k)) !== Math.sign(sum(L)) && Math.abs(area(k)) > 500).length, parts = (L: Contour[]) => L.filter(k => Math.sign(area(k)) === Math.sign(sum(L))).length;
      if (!B.length || !B.flatMap(k => [k.x, k.y, ...k.segs.flatMap(([, ...n]) => n)]).every(Number.isFinite)) { bad.push({ c, why: 'EMPTY, or a place that is no number' }); continue; }
      const ink = sum(B) / sum(A); if (ink < 0.8 || ink > ('()'.includes(c) ? 1.55 : 'OQ'.includes(c.normalize('NFD')[0]) && s.serifs < 50 && s.width < 15 ? 1.5 : 1.42) /* O and Q of a narrow letter without serifs are narrower than with them, and get more ink: 1.48 in letters 10c too; a bow with thin ends gets a straight middle, thick from end to end */) why.push(`${ink.toFixed(2)} times the ink`);
      if (B.some(k => Math.abs(area(k)) < 60)) why.push('a speck'); if (whites(A) !== whites(B)) why.push(`${whites(B)} whites, not ${whites(A)}`); if (parts(A) !== parts(B)) why.push(`${parts(B)} parts, not ${parts(A)}`);
      const p = box(A.map(polygon)), q = box(B.map(polygon)); if (c !== 'Q' && (Math.abs(p[1] - q[1]) > 40 || Math.abs(p[3] - q[3]) > 40 || Math.abs(p[2] - p[0] - q[2] + q[0]) > 0.16 * (p[2] - p[0]) + 24)) why.push(`from ${p.map(Math.round)} to ${q.map(Math.round)}`); // Q gets another tail, so its size is not asked
      if (why.length) bad.push({ c, why: why.join(', ') });
    }
    found.push({ s, asked: [...GLYPHS], bad });
  }
  return found;
}
test('at each stop of Smooth to square a letter keeps its ink, its whites and its size, inside the old limits', () => {
  const found = compare(anywhere(5, FULL ? 80 : 8, true)), letters = found.length * GLYPHS.length, bad = found.flatMap(({ s, bad }) => bad.map(b => `${b.c}: ${b.why}, ${STOPS.bends![s.bends / 25]} ${JSON.stringify(s)}`));
  if (FULL) console.log(`${letters} old letters, ${bad.length} not as they were\n${bad.join('\n')}`);
  expect(bad.filter(b => b.includes('EMPTY'))).toEqual([]); expect(bad.length / letters, `the part of all letters\n${bad.join('\n')}`).toBeLessThan(0.001); // known: & and R in very dark and wide letters, q and j where the smooth one has a part more or less
}, FULL ? 600_000 : 60_000);

test('at each stop of Smooth to square no letter is wrong but the known ones, over the whole way', () => {
  const found = compare(anywhere(5, FULL ? 80 : 8)), off = against(KNOWN.square ?? [], found);
  if (off.length) console.log(`"square": ${JSON.stringify(listOf(found))}`);
  expect(off).toEqual([]);
}, FULL ? 600_000 : 60_000);

test('the setting of Pedro, at Eight sides: no letter changes too much from the smooth one', () => {
  const [{ s, bad }] = compare([MINE_1]); expect(s.bends).toBe(MINE_1.bends); expect(bad).toEqual([]);
});

// a letter in a grid of 48 by 48, stretched to fill it
const SIZE = 48;
function raster(cs: Contour[]) {
  const F = cs.map(polygon), b = box(F), grid = new Uint8Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) {
    const y = b[1] + (j + 0.5) / SIZE * (b[3] - b[1]), X: Point[] = []; for (const P of F) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (p[1] <= y !== q[1] <= y) X.push([p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]); }
    X.sort((a, c) => a[0] - c[0]); let k = 0, w = 0; for (let i = 0; i < SIZE; i++) { const x = b[0] + (i + 0.5) / SIZE * (b[2] - b[0]); while (k < X.length && X[k][0] <= x) w += X[k++][1]; if (w) grid[j * SIZE + i] = 1; }
  }
  return { grid, b };
}
const alike = (a: Uint8Array, b: Uint8Array) => { let both = 0, one = 0; for (let k = 0; k < a.length; k++) { both += a[k] & b[k]; one += a[k] | b[k]; } return both / one; };

test('at no stop two letters look the same', () => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&?', near: string[] = []; // each letter that is as high and as wide as another one
  const same = new Set(['cC', 'oO', 'sS', 'uU', 'vV', 'wW', 'xX', 'zZ', 'O0', 'o0', 'Il', 'lI', 'pP', 'kK', 'I1', 'l1']); // the same shape in the smooth letters too
  for (const look of [{ weight: 38 }, { weight: 78 }, { weight: 42, contrast: 80, serifs: 60, g: 100 }, { weight: 40, a: 100 }]) for (let stop = 1; stop < 5; stop++) {
    const M = squared({ ...START, ...look }, stop, chars), P = [...chars].map(c => ({ c, ...raster(M[c].contours) }));
    for (const [i, a] of P.entries()) for (const b of P.slice(i + 1)) { const w = [a, b].map(({ b }) => b[2] - b[0]), high = Math.abs(a.b[3] - b.b[3]) + Math.abs(a.b[1] - b.b[1]); if (high > 60 || Math.min(...w) / Math.max(...w) < 0.7 || same.has(a.c + b.c)) continue; const v = alike(a.grid, b.grid); if (v > 0.93) near.push(`${a.c} ${b.c} ${v.toFixed(2)} at ${STOPS.bends![stop]} ${JSON.stringify(look)}`); }
  }
  expect(near).toEqual([]);
}, 60_000);
