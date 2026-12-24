import { expect, test } from 'vitest';
import { darkest, look } from './hold.ts';

test('the darkest letters with the ends as near as they go: no opening closes', () => {
  const { bad, sharp } = look(darkest()); expect(bad).toEqual([]); expect(sharp).toBeLessThan(0.005);
}, 60_000);
