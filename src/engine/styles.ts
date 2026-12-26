// The stops of the slider Shape, in their order, and what is known of each style before its drawings are there.
// The drawings (shapes/*.json) are a file each. A style is loaded when a person chooses it: `load` in shape.ts.
import type { Setting } from './types.ts';

/** For each character one or two drawings, [advance, path], the normal weight first. */
export type Drawings = Record<string, (string | number)[][]>;
/** A style that is a place of the numbers of the base letter: no drawings, and all sliders work with it. */
export interface Rule {
  name: string;
  first: number;      // the Intensity that a person gets who chooses the style and would see nothing: 60, or 100 when no letter can grow
  rest: Partial<Setting>; // where the sliders of the base letter go at Intensity 100. A drawn style: so that a character with no drawing fits
}
/** A style that is drawn letter by letter. */
export interface Style extends Rule {
  file: () => Promise<{ default: unknown }>;
  strokes: number[];  // the thickness of the stems of each drawing
  least: number;      // the thinnest and the thickest stem that the letters can take
  most: number;
  xh: number;         // x-height and capital height, in parts of 1000 of the em
  cap: number;
  jump: string;       // letters with another skeleton than the base: they change at one place, JUMP
}
export type RuleName = 'round';
export type DrawnName = 'creatrio' | 'cassiopeia';
export type StyleName = RuleName | DrawnName;

/** Round is what the slider Shape did up to letters 10c: from the widths of today to circles. */
export const RULES: Record<RuleName, Rule> = { round: { name: 'Round', first: 60, rest: { shape: 0 } } };
export const STYLES: Record<DrawnName, Style> = {
  creatrio: { name: 'Creatrio', file: () => import('./shapes/creatrio.json'), strokes: [77.8], least: 28, most: 105, xh: 466.7, cap: 700, rest: { contrast: 0, xh: 39, cap: 64 }, jump: 'AEFMl', first: 60 },
  cassiopeia: { name: 'Cassiopeia', file: () => import('./shapes/cassiopeia.json'), strokes: [100, 27.8], least: 27.8, most: 100, xh: 475, cap: 700, rest: { contrast: 0, xh: 42, cap: 64, a: 100, shape: 0 }, jump: 'AEFKabeklmors03479', first: 60 },
};
/** The stops of the slider Shape, from 0 to 100 in equal steps. */
export const SHAPES: (StyleName | undefined)[] = [undefined, 'round', ...Object.keys(STYLES) as DrawnName[]];
