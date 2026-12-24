// From a setting to a font. The only file of the engine that the page calls to get letters.
import { finish, type Unions } from '../engine/finish.ts';
import { GLYPHS } from '../engine/glyphs.ts';
import { draw, plan } from '../engine/letters.ts';
import { values } from '../engine/sliders.ts';
import { layout, trackOf } from '../engine/spacing.ts';
import type { Contour, Point, Seg, Setting } from '../engine/types.ts';
import type { Info } from '../engine/union.ts';
import { FINE, points, writeTTF, type Glyph, type Outline } from './ttf.ts';

// a box with a cross: this letter does not exist yet
const line = (...[[x, y], ...rest]: Point[]): Contour => ({ x, y, segs: rest.map(([a, b]): Seg => ['L', a, b]) });
const NONE = { adv: 530, contours: [line([50, 0], [480, 0], [480, 700], [50, 700], [50, 0]), line([82, 32], [82, 668], [448, 668], [448, 32], [82, 32]), line([90, 60], [132, 60], [440, 640], [398, 640], [90, 60]), line([398, 60], [440, 60], [132, 640], [90, 640], [398, 60])] };

/** The outlines without overlaps of the last geometry: Corners and Old print need no new ones. The page and each worker hold their own. */
export interface Kept { key: string; unions: Unions }

export interface BuildOptions {
  chars?: string;      // only these
  only?: string[];     // kerning for these pairs only: the ones of the text on the page
  missing?: string[];  // other characters, to show as the box with a cross
  fast?: boolean;      // quicker and a little coarser, while a finger moves a slider
  clean?: boolean;     // take the overlaps away, for a file
  outlines?: (contours: Contour[], dx: number) => Outline[]; // the last step: from a letter, dx to the right, to the points of the file
  name?: string;
  kept?: Kept;
}

/** The outlines of each letter with its place, and the kerning of each pair: [left, right, units]. */
export function place(s: Setting, o: BuildOptions = {}) {
  const v = values(s), g = plan(v), list = [...(o.chars ?? GLYPHS)].filter(c => GLYPHS.includes(c)), clean = o.clean || g.round > 0.3 || g.wear > 0.01 || g.trapT > 0.01, info: Info = { fast: o.fast };
  const kept = o.kept ?? { key: '', unions: {} }, key = JSON.stringify([{ ...v, round: 0, wear: 0, track: 0, trapT: 0 }, !!o.fast]); if (key !== kept.key) { kept.key = key; kept.unions = {}; }
  const raw = Object.fromEntries(list.map(c => [c, draw(c, g).contours])), M: Record<string, { contours: Contour[]; lsb: number; adv: number }> = {};
  const { glyphs, pairs, word } = layout({ ...Object.fromEntries([...'nlH'].map(c => [c, raw[c] ?? draw(c, g).contours])), ...raw }, { xh: g.xh, cap: g.cap, ct: 1 - g.U / g.Vo, track: trackOf(g), only: o.only });
  for (const c of list) M[c] = { ...glyphs[c], contours: clean ? finish(raw[c], g, c.charCodeAt(0), info, kept.unions, o.fast ? 96 : 32) : raw[c] };
  const low = Math.min(g.line[1], ...[...'g,'].flatMap(c => (raw[c] ?? draw(c, g).contours).flatMap(c => c.segs.map(s => s[0] === 'L' ? s[2] : s[6])))); // with short descenders in a black font, g and the comma can go below the line of text
  return { g, list, clean, M, pairs: pairs.filter(([a, b]) => M[a] && M[b]), word, low };
}

/** The bytes of a TTF file. */
export function build(s: Setting, o: BuildOptions = {}) {
  const { g, list, clean, M, pairs, word, low } = place(s, o), outline = o.outlines ?? points;
  const glyphs: Glyph[] = [{ adv: NONE.adv, q: outline(NONE.contours, 0), cps: (o.missing ?? []).map(c => c.codePointAt(0)!) }, { adv: word, q: [], cps: [32, 160] }], id: Record<string, number> = {};
  for (const c of list) { id[c] = glyphs.length; glyphs.push({ adv: M[c].adv, q: outline(M[c].contours, M[c].lsb), cps: [c.charCodeAt(0)] }); }
  return writeTTF({ family: o.name ?? 'Test', glyphs: glyphs.map(q => ({ ...q, adv: q.adv * FINE })), kern: pairs.map(([a, b, k]) => [id[a], id[b], Math.round(k * FINE)]), overlap: !clean,
    upm: Math.round(1000 * g.em * FINE), asc: Math.round(g.line[0] * FINE), desc: Math.round(low * FINE), cap: Math.round(g.cap * FINE), xh: g.xh * FINE });
}

/** The file that a person saves: no outline in it crosses another one or itself. */
export async function fontFile(s: Setting, name: string) {
  const { outlines } = await import('./join.ts'); return build(s, { clean: true, name, outlines });
}
