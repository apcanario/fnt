import { expect, test } from 'vitest';
import { GLYPHS } from './glyphs.ts';
import { darkest, FULL, look } from './hold.ts';

test('the darkest letters with the ends as near as they go: no opening closes', () => {
  const { bad, sharp } = look(darkest(), FULL ? GLYPHS : [...GLYPHS].filter(c => c.normalize('NFD').length === 1).join('')); expect(bad).toEqual([]); expect(sharp).toBeLessThan(0.005);
}, 60_000);
