import { expect, test } from 'vitest';
import { faults } from './hold.ts';
import { broken, START } from './sliders.ts';
import { TESTS } from './tests.ts';

test('the start and the five tests: inside the limits, and each letter holds together', () => {
  for (const s of [START, ...TESTS]) { expect(broken(s)).toEqual([]); expect(faults(s)).toEqual([]); }
}, 60_000);
