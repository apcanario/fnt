// The fixed settings of the letter test (docs/idea.md, heading 7), and the ten letters that a person judges.
import { START } from './sliders.ts';
import type { Setting } from './types.ts';

export const TEN = [...'aefginosvR'];
const test = (o: Partial<Setting>): Setting => ({ ...START, ...o });
export const TESTS = [
  test({ weight: 33, contrast: 18, shape: 60 }),
  test({ weight: 30, contrast: 10, shape: 0, a: 100 }),
  test({ weight: 38, contrast: 55, serifs: 50, shape: 35, corners: 12, print: 12, thick: 10, curve: 95, ap: 58 }), // old-style book serif
  test({ weight: 45, width: 60, contrast: 38, serifs: 55, shape: 80, thick: 56, curve: 0 }),
  test({ weight: 80, width: 20, contrast: 40, shape: 80 }),
  test({ weight: 36, contrast: 22, serifs: 50, shape: 35, corners: 12, print: 12, thick: 15, curve: 95, ap: 58 }),
];
