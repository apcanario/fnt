import { expect, test } from 'vitest';
import { look } from './hold.ts';
import { MINE_1 } from './mine.ts';

test('the setting of Pedro: each of the characters holds together, on the coarse grid and on the fine one', () => {
  for (const fine of [false, true]) expect(look([MINE_1], undefined, fine)).toMatchObject({ bad: [], sharp: 0 });
}, 60_000);
