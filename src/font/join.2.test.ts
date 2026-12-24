import { test } from 'vitest';
import { anywhere, FULL } from '../engine/hold.ts';
import { TESTS } from '../engine/tests.ts';
import { joined } from './joined.ts';

// one of two files, so that the processors share the work: see joined.ts
test('no outline in a saved file crosses another one or itself, and the ink stays: the fixed tests as they are, and random settings', () => {
  joined([...TESTS, ...anywhere(3, FULL ? 12 : 3)]);
}, 60_000);
