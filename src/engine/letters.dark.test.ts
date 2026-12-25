import { expect, test } from 'vitest';
import { GLYPHS } from './glyphs.ts';
import { darkest, FULL, look } from './hold.ts';

for (const old of [true, false]) test(`the darkest letters ${old ? 'inside the old limits' : 'of all'}, with the ends as near as they go: no opening closes`, () => {
  const { bad, sharp } = look(darkest(old), FULL ? GLYPHS : [...GLYPHS].filter(c => c.normalize('NFD').length === 1).join('')); expect(bad).toEqual([]); expect(sharp).toBeLessThan(0.005);
}, 60_000);
