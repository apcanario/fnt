// The fixed settings of the letter test (docs/idea.md, heading 7), and the ten letters that a person judges.
import { rounded } from './shape.ts';
import { START } from './sliders.ts';
import type { Setting } from './types.ts';

export const TEN = [...'aefginosvR'];
const test = (o: Partial<Setting>): Setting => rounded({ ...START, ...o }); // a shape under 50 is an Intensity of Round
// Test 3, 5 and 6 have full serif forms, so since letters 10d they stand at Serifs 40: a little longer than before (90 units, not 80), and as thick.
export const TESTS = [
  test({ weight: 34, contrast: 18, shape: 58 }), // even sans
  test({ weight: 30, contrast: 10, shape: 0, a: 100 }), // circles and lines
  test({ weight: 38, width: 47, spacing: 46, contrast: 58, serifs: 40, shape: 35, g: 100, thick: 102, curve: 90, corners: 8, ap: 55, xh: 42 }), // old-style book serif
  test({ weight: 40, width: 36, contrast: 9, shape: 88 }), // narrow, with straight sides
  test({ weight: 50, width: 48, contrast: 88, serifs: 40, shape: 42, g: 100, thick: 101, curve: 12, ap: 40 }), // high contrast, thin flat serifs
  test({ weight: 43, spacing: 46, contrast: 30, serifs: 40, shape: 80, g: 100, thick: 111, curve: 0 }), // slab
];
