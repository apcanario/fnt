import { expect, test } from 'vitest';
import { FULL } from './hold.ts';
import { ball, ear, rings, stemOf } from './parts.ts';
import { ends, inside } from './sliders.ts';
import type { Setting } from './types.ts';

// The balls and the rings stand for a stem, as the dots do (dots.test.ts). At text weight they have the size that was drawn; from there to both ends of Weight and Width they keep that proportion.
const way = (n: number) => [...Array(n + 1)].map((_, i) => 100 * i / n), TEXT = { weight: 35 }, HIGH = [58, 88]; // Contrast: a book face, with a drop, and a high one, with a round ball
function* places(n: number): Generator<Partial<Setting>> { for (const contrast of HIGH) for (const w of way(n)) for (const d of way(n)) yield { contrast, weight: inside('weight', w), width: inside('width', d) }; }
const N = FULL ? 10 : 5, told = (s: Partial<Setting>) => JSON.stringify(s);

test('from end to end of Weight and Width the ball of a c f r y j follows the stem', () => {
  const bad: string[] = [];
  for (const c of 'acfryj') for (const s of places(N)) {
    const V = stemOf(s), b = ball(c, s), text = ball(c, { ...TEXT, contrast: s.contrast })!.wide / stemOf(TEXT); if (V < 40) continue; // the lightest letters: the next test
    if (!b) bad.push(`${c}: no ball at ${told(s)}`); else { const k = b.wide / V, h = b.high / b.wide; if (k < 0.8 * text || b.wide > Math.max(1.4 * V, 1.13 * V + 24) /* the bound of the dots */) bad.push(`${c}: ${k.toFixed(2)} stems wide, at text weight ${text.toFixed(2)}, at ${told(s)}`); if (h < 0.42 || h > 1.65) /* flat: a with thick level strokes, where the bowl is near; high: c in narrow letters */ bad.push(`${c}: ${h.toFixed(2)} times as high as wide at ${told(s)}`); }
  }
  expect(bad).toEqual([]);
}, 60_000);

test('from end to end the ball at the ear of g follows the stem, and in the lightest letters it is no larger than the other balls', () => {
  const bad: string[] = []; for (const s of places(N)) {
    const V = stemOf(s), e = ear(s), text = ear({ ...TEXT, contrast: s.contrast }).high / stemOf(TEXT), k = Math.sqrt(e.high * e.wide) / V;
    if (V < 40 ? e.high > 1.13 * V + 14 : k < 0.8 * text || k > 1.25 * text) bad.push(`${k.toFixed(2)} stems, at text weight ${text.toFixed(2)}, V ${V.toFixed(0)}, ${e.wide.toFixed(0)} x ${e.high.toFixed(0)}, at ${told(s)}`);
  } expect(bad).toEqual([]);
}, 60_000);

test('the rings of % and @: never thicker than the stem, in the widest letters at least as near to it as in the bold ones of normal width, and the white stays open', () => {
  const bad: string[] = []; for (const s of places(N)) {
    const V = stemOf(s), r = rings(s); if (r.percent > V + 0.01 || r.at > V + 0.01) bad.push(`thicker than the stem: ${told(s)}`); if (r.percent < 0.45 * V || r.at < 0.45 * V) bad.push(`% ${(r.percent / V).toFixed(2)}, @ ${(r.at / V).toFixed(2)} at ${told(s)}`); if (r.white < Math.min(0.3 * V, 40)) bad.push(`the white of % is ${r.white.toFixed(0)} at ${told(s)}`);
  }
  for (const contrast of HIGH) { const V = 137, s = { weight: V, width: ends('width')[1], contrast }, r = rings(s), v = stemOf(s); expect(r.percent / v).toBeGreaterThan(0.6); expect(r.at / v).toBeGreaterThan(0.65); }
  expect(bad).toEqual([]);
}, 60_000);
