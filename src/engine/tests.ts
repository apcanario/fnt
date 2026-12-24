// The five fixed settings of the letter test (docs/idea.md, heading 7), and the ten letters that a person judges.
import type { Setting } from './types.ts';

export const TEN = [...'aefginosvR'];
export const TESTS: Setting[] = [
  { weight: 33, width: 50, contrast: 18, serifs: 0, shape: 60, corners: 0, print: 0, spacing: 50, a: 0 },
  { weight: 30, width: 50, contrast: 10, serifs: 0, shape: 0, corners: 0, print: 0, spacing: 50, a: 100 },
  { weight: 40, width: 50, contrast: 62, serifs: 50, shape: 40, corners: 0, print: 25, spacing: 50, a: 0 },
  { weight: 45, width: 60, contrast: 38, serifs: 55, shape: 80, corners: 0, print: 0, spacing: 50, a: 0 },
  { weight: 80, width: 20, contrast: 40, serifs: 0, shape: 80, corners: 0, print: 0, spacing: 50, a: 0 }];
