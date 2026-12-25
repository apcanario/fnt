import { test } from 'vitest';
import { anywhere, FULL } from '../engine/hold.ts';
import { TESTS } from '../engine/tests.ts';
import { joined } from './joined.ts';

// one of two files, so that the processors share the work: see joined.ts
test('no outline in a saved file crosses another one or itself, and the ink stays: the fixed tests as they are, square forms, and random settings', () => {
  joined([...TESTS, { ...TESTS[0], corners: 30, bends: 50 }, { ...TESTS[4], bends: 100 }, ...anywhere(3, FULL ? 12 : 3, true), ...anywhere(3, FULL ? 12 : 2)]);
}, 60_000);
