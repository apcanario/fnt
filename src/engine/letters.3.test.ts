import { expect, test } from 'vitest';
import { anywhere, faults } from './hold.ts';

// one of four files, so that four processors share the work: see hold.ts
test('random settings inside the limits: each letter holds together', () => {
  for (const s of anywhere(3, 8)) expect(faults(s)).toEqual([]);
}, 60_000);
