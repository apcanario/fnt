import { expect, test } from 'vitest';
import { MINE_1 } from '../engine/mine.ts';
import { TESTS } from '../engine/tests.ts';
import { crossings } from './crossings.ts';
import { joined } from './joined.ts';
import type { Outline } from './ttf.ts';

test('the search finds a crossing, and none in two shapes that only touch', () => {
  const square = (x: number): Outline => [x, 0, 1, x, 10, 1, x + 10, 10, 1, x + 10, 0, 1];
  expect(crossings([[0, 0, 1, 10, 10, 1, 10, 0, 1, 0, 10, 1]])).toEqual([[5, 5]]); expect(crossings([square(0), square(10)])).toEqual([]);
});

// one of two files, so that the processors share the work: see joined.ts
test('no outline in a saved file crosses another one or itself, and the ink stays: the fixed tests, with Corners and Old print', () => {
  expect(joined(TESTS.map(t => ({ ...t, corners: 20, print: 40 }))), 'the last step has work to do').toBeGreaterThan(5);
}, 60_000);

test('the same in the setting of Pedro, for each character', () => { joined([MINE_1, MINE_1, MINE_1]); }, 60_000); // three times: the quick run takes a third of the accents each time
