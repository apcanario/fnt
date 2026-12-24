import { expect, test } from 'vitest';
import { anywhere, look } from './hold.ts';

// one of three files, so that the processors share the work: see hold.ts
test('random settings inside the limits: each letter holds together', () => {
  const { bad, sharp } = look(anywhere(4, 8)); expect(bad).toEqual([]); expect(sharp).toBeLessThan(0.005);
}, 60_000);
