import { expect, test } from 'vitest';
import { anywhere, FULL, look, part } from './hold.ts';
import { GLYPHS } from './glyphs.ts';

// one of three files, so that the processors share the work: see hold.ts
test('random settings inside the limits: each letter holds together', () => {
  const runs = FULL ? 67 : 6, { bad, sharp } = look(anywhere(2, runs), part(2)); expect(sharp).toBeLessThan(0.005);
  if (!FULL) return expect(bad.length, bad.join('\n')).toBeLessThan(3); // each slider goes over its whole way at once: about 1 letter of 1,000 is known to be wrong, see docs/record.md
  console.log(`${runs} settings, ${bad.length} letters that do not hold together\n${bad.join('\n')}`);
  expect(bad.length / runs / GLYPHS.length, 'the part of all letters').toBeLessThan(0.002); // known: ink traps with Corners or Old print close to tiny pockets
}, FULL ? 600_000 : 60_000);
