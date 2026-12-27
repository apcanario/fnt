// The stops of the slider Shape, in their order, and what is known of each style before its drawings are there.
// The drawings (shapes/*.json) are a file each. A style is loaded when a person chooses it: `load` in shape.ts.
import type { Setting } from './types.ts';

/** For each character one or two drawings, [advance, path], the normal weight first. */
export type Drawings = Record<string, (string | number)[][]>;
/** A style that is a place of the numbers of the base letter: no drawings, and all sliders work with it. */
export interface Rule {
  name: string;
  first: number;      // the Intensity that a person gets who chooses the style and would see nothing: 60, or 100 when no letter can grow or when the style looks mild on the way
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
  over?: number;      // more white between a capital and its accent, for capitals with a loose bar at their top
  word?: number;      // the white between two words; none: the one of the base letter
  jump: string;       // letters with another skeleton than the base: they change at one place, JUMP
}
export type RuleName = 'round';
export type DrawnName = 'pen' | 'roman' | 'circle' | 'roadsign' | 'screen' | 'compass' | 'gothic' | 'melted' | 'slit' | 'track' | 'creatrio' | 'cassiopeia' | 'bell' | 'vowels' | 'misfits' | 'halves' | 'rings' | 'gone' | 'kites' | 'maze';
export type StyleName = RuleName | DrawnName;

/** Round is what the slider Shape did up to letters 10c: from the widths of today to circles. */
export const RULES: Record<RuleName, Rule> = { round: { name: 'Round', first: 60, rest: { shape: 0 } } };
export const STYLES: Record<DrawnName, Style> = {
  pen: { name: 'Pen', file: () => import('./shapes/pen.json', { with: { type: 'json' } }), strokes: [79.3], least: 44, most: 116, xh: 422.9, cap: 700, word: 204.0, rest: { xh: 22, asc: 75, g: 100, cap: 64 }, jump: 'g', first: 60 },
  roman: { name: 'Roman', file: () => import('./shapes/roman.json', { with: { type: 'json' } }), strokes: [82.1], least: 56, most: 116, xh: 460.5, cap: 700, word: 217.7, rest: { xh: 37, contrast: 50, cap: 64 }, jump: '', first: 60 },
  circle: { name: 'Circle', file: () => import('./shapes/circle.json', { with: { type: 'json' } }), strokes: [78.6], least: 44, most: 116, xh: 424.3, cap: 700, word: 200.4, rest: { a: 100, xh: 22, asc: 80, shape: 0, cap: 38 }, jump: 'a', first: 60 },
  roadsign: { name: 'Road sign', file: () => import('./shapes/roadsign.json', { with: { type: 'json' } }), strokes: [87.0], least: 52, most: 124, xh: 518.5, cap: 700, word: 230.5, rest: { shape: 100, xh: 64, cap: 64 }, jump: '', first: 60 },
  screen: { name: 'Screen', file: () => import('./shapes/screen.json', { with: { type: 'json' } }), strokes: [87.0], least: 52, most: 124, xh: 518.5, cap: 700, word: 283.8, rest: { shape: 100, xh: 64, cap: 64, width: 75 }, jump: '&"', first: 60 },
  compass: { name: 'Compass', file: () => import('./shapes/compass.json', { with: { type: 'json' } }), strokes: [94], least: 30, most: 115, xh: 520, cap: 700, word: 260, rest: { contrast: 0, a: 100, xh: 65, cap: 64 }, jump: 'AMWal&', first: 60 },
  gothic: { name: 'Gothic', file: () => import('./shapes/gothic.json', { with: { type: 'json' } }), strokes: [102.6, 50.7], least: 50.7, most: 102.6, xh: 525, cap: 700, word: 260, rest: { contrast: 0, xh: 68, cap: 64 }, jump: 'JMWY4&', first: 100 },
  melted: { name: 'Melted', file: () => import('./shapes/melted.json', { with: { type: 'json' } }), strokes: [175], least: 170, most: 180, xh: 595, cap: 700, word: 260, rest: { contrast: 0, xh: 111, cap: 64 }, jump: 'MNZ2&', first: 100 },
  slit: { name: 'Slit', file: () => import('./shapes/slit.json', { with: { type: 'json' } }), strokes: [189.2], least: 175.2, most: 203.2, xh: 473, cap: 700, word: 160, rest: { contrast: 0, xh: 41, cap: 64 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  track: { name: 'Track', file: () => import('./shapes/track.json', { with: { type: 'json' } }), strokes: [51.1], least: 43.1, most: 55.1, xh: 473, cap: 700, word: 250, rest: { contrast: 0, xh: 41, cap: 64, a: 100 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  creatrio: { name: 'Creatrio', file: () => import('./shapes/creatrio.json', { with: { type: 'json' } }), strokes: [77.8], least: 28, most: 105, xh: 466.7, cap: 700, over: 32, rest: { contrast: 0, xh: 39, cap: 64 }, jump: 'AEFMl04&*Æ', first: 60 },
  cassiopeia: { name: 'Cassiopeia', file: () => import('./shapes/cassiopeia.json', { with: { type: 'json' } }), strokes: [100, 27.8], least: 27.8, most: 100, xh: 475, cap: 700, rest: { contrast: 0, xh: 42, cap: 64, a: 100, shape: 0 }, jump: 'AEFKabeklmors03479&*:;æœøÆŒØ', first: 60 },
  bell: { name: 'Bell', file: () => import('./shapes/bell.json', { with: { type: 'json' } }), strokes: [20.8], least: 16.8, most: 34.8, xh: 473, cap: 700, word: 240, rest: { contrast: 0, xh: 41, cap: 64, a: 100 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  vowels: { name: 'Loud vowels', file: () => import('./shapes/vowels.json', { with: { type: 'json' } }), strokes: [22.7], least: 16, most: 32, xh: 473, cap: 700, word: 240, rest: { contrast: 0, xh: 41, cap: 64, a: 100 }, jump: 'AEIOUaegiouy068923?', first: 60 },
  misfits: { name: 'Misfits', file: () => import('./shapes/misfits.json', { with: { type: 'json' } }), strokes: [58.6], least: 58.6, most: 58.6, xh: 473, cap: 700, word: 220, rest: { contrast: 0, xh: 41, cap: 64, a: 100 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  halves: { name: 'Two halves', file: () => import('./shapes/halves.json', { with: { type: 'json' } }), strokes: [24.6], least: 24.6, most: 24.6, xh: 473, cap: 700, word: 220, rest: { contrast: 0, xh: 41, cap: 64, a: 100 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  rings: { name: 'Ring notes', file: () => import('./shapes/rings.json', { with: { type: 'json' } }), strokes: [62], least: 36, most: 84, xh: 473, cap: 700, word: 215, rest: { contrast: 0, xh: 41, cap: 64 }, jump: 'AEHKMNQRWXkmwxy4&', first: 60 },
  gone: { name: 'One stroke gone', file: () => import('./shapes/gone.json', { with: { type: 'json' } }), strokes: [106], least: 97, most: 112, xh: 473, cap: 700, word: 215, rest: { contrast: 0, xh: 41, cap: 64 }, jump: 'ABDEFGHKLMNOPQRSTVWXYZabdefghkmnopqrstvwxyz012456789,;&', first: 60 },
  kites: { name: 'Kites', file: () => import('./shapes/kites.json', { with: { type: 'json' } }), strokes: [42], least: 30, most: 54, xh: 473, cap: 700, word: 215, rest: { contrast: 0, xh: 41, cap: 64 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
  maze: { name: 'Maze', file: () => import('./shapes/maze.json', { with: { type: 'json' } }), strokes: [64], least: 64, most: 64, xh: 445, cap: 700, word: 215, rest: { contrast: 0, xh: 31, cap: 64 }, jump: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?\'"-()&', first: 100 },
};
/** The stops of the slider Shape, from 0 to 100 in equal steps. */
export const SHAPES: (StyleName | undefined)[] = [undefined, 'round', ...Object.keys(STYLES) as DrawnName[]];
