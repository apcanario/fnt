// The shapes of the data that the engine hands on. No letter is drawn here.

/** One piece of an outline: a line to (x, y), or a curve with two handles to (x, y). */
export type Line = ['L', number, number];
export type Curve = ['C', number, number, number, number, number, number];
export type Seg = Line | Curve;
/** A closed outline. Outlines of one letter may overlap (fill: nonzero). Units: 1/1000 of the font size. */
export interface Contour { x: number; y: number; segs: Seg[] }
export interface Letter { contours: Contour[]; width: number }
export type Point = [number, number];

export type SliderKey = 'weight' | 'width' | 'contrast' | 'serifs' | 'shape' | 'corners' | 'print' | 'spacing' | 'thick' | 'curve' | 'ap';
/** What a person has set: each slider from 0 to 100, and the form of a (0: two storeys, 100: one). */
export type Setting = Record<SliderKey | 'a', number>;

/** The sliders in units: what a letter is drawn from. */
export interface Values {
  V: number;      // thickness of upright strokes
  U: number;      // thickness of level strokes
  wd: number;     // width: 1 is normal
  form: number;   // 0: circles, 1: squarer
  sL: number;     // length of the serifs
  round: number;  // corners
  wear: number;   // old print
  track: number;  // spacing: -1 to 1
  aForm: number;  // 1: a with one storey
  thick: number;  // serif thickness: 0 to 1
  curve: number;  // serif curve: 0 is square, 1 runs into the stem
  ap: number;     // aperture: 0 is nearly closed, 1 is wide open
}

/**
 * What the other files read from the plan of a setting. `letters.ts` works out more, for itself.
 * Another `letters.ts` can take its place when it gives `plan(values)` with these, and `draw(character, plan)`.
 */
export interface Plan extends Values {
  xh: number;     // height of the small letters
  cap: number;    // height of the capitals
  cN: number;     // the counter of n
  geo: number;    // how near to true circles
  z: number;      // how far the serifs have grown in: 0 to 1
}
