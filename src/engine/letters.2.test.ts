import { expect, test } from 'vitest';
import { anywhere, FULL, look, part } from './hold.ts';
import { GLYPHS } from './glyphs.ts';
import { against, KNOWN, listOf } from './known.ts';

// one of three files, so that the processors share the work: see hold.ts
test('random settings inside the old limits: each letter holds together', () => {
  const runs = FULL ? 67 : 6, { bad, sharp } = look(anywhere(2, runs, true), part(2)); expect(sharp).toBeLessThan(0.005);
  if (!FULL) return expect(bad).toEqual([]);
  console.log(`${runs} old settings, ${bad.length} letters that do not hold together\n${bad.join('\n')}`);
  expect(bad.length / runs / GLYPHS.length, 'the part of all letters').toBeLessThan(0.001); // known: ink traps with Corners or Old print close to tiny pockets
}, FULL ? 600_000 : 60_000);

test('random settings over the whole way: no letter is wrong but the known ones', () => {
  const { found } = look(anywhere(2, FULL ? 67 : 3), part(2), true), off = against(KNOWN['letters 2'] ?? [], found);
  if (off.length) console.log(`"letters 2": ${JSON.stringify(listOf(found))}`);
  expect(off).toEqual([]);
}, FULL ? 600_000 : 60_000);
