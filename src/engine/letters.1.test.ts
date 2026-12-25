import { expect, test } from 'vitest';
import { look } from './hold.ts';
import { START } from './sliders.ts';
import { TESTS } from './tests.ts';

test('the start and the fixed tests: each letter holds together', () => {
  expect(look([START, ...TESTS])).toMatchObject({ bad: [], sharp: 0 });
}, 60_000);
