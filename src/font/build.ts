// From a setting to a font. The only file of the engine that the page calls to get letters.
import { finish, type Unions } from '../engine/finish.ts';
import { GLYPHS } from '../engine/glyphs.ts';
import { draw, plan } from '../engine/letters.ts';
import { values } from '../engine/sliders.ts';
import { space, type Profile } from '../engine/spacing.ts';
import { edges, isLetter, kern, nearest, sides, trackOf, wordSpace, type Placed } from '../engine/spacing-table.ts';
import type { Contour, Point, Seg, Setting } from '../engine/types.ts';
import type { Info } from '../engine/union.ts';
import { FINE, points, writeTTF, type Glyph, type Outline } from './ttf.ts';

// a box with a cross: this letter does not exist yet
const line = (...[[x, y], ...rest]: Point[]): Contour => ({ x, y, segs: rest.map(([a, b]): Seg => ['L', a, b]) });
const NONE = { adv: 530, contours: [line([50, 0], [480, 0], [480, 700], [50, 700], [50, 0]), line([82, 32], [82, 668], [448, 668], [448, 32], [82, 32]), line([90, 60], [132, 60], [440, 640], [398, 640], [90, 60]), line([398, 60], [440, 60], [132, 640], [90, 640], [398, 60])] };

// the edges of a letter on level lines, for the rule in spacing.ts
const Y0 = -388, STEP = 20;
function rows(cs: Contour[], ROWS: number): Profile { // ROWS: as many as the tallest letter needs
  const L: number[] = Array(ROWS).fill(Infinity), R: number[] = Array(ROWS).fill(-Infinity); let min = Infinity, max = -Infinity, bot = Infinity, top = -Infinity;
  const see = (x: number, y: number) => { if (x < min) min = x; if (x > max) max = x; if (y < bot) bot = y; if (y > top) top = y; };
  const edge = (x0: number, y0: number, x1: number, y1: number) => { see(x1, y1); if (y0 === y1) return; const a = Math.min(y0, y1), b = Math.max(y0, y1), k = (x1 - x0) / (y1 - y0); for (let i = Math.max(0, Math.ceil((a - Y0) / STEP - 0.5)); i < ROWS; i++) { const y = Y0 + (i + 0.5) * STEP; if (y >= b) break; const x = x0 + (y - y0) * k; if (x < L[i]) L[i] = x; if (x > R[i]) R[i] = x; } };
  for (const c of cs) { let x = c.x, y = c.y; see(x, y); for (const s of c.segs) { if (s[0] === 'L') edge(x, y, s[1], s[2]); else { let p = x, q = y; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t, X = a * x + b * s[1] + d * s[3] + e * s[5], Y = a * y + b * s[2] + d * s[4] + e * s[6]; edge(p, q, X, Y); p = X; q = Y; } } [x, y] = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]; } }
  return { L, R, y0: Y0, step: STEP, min, max, bot, top };
}

/** The outlines without overlaps of the last geometry: Corners and Old print need no new ones. The page and each worker hold their own. */
export interface Kept { key: string; unions: Unions }

export interface BuildOptions {
  chars?: string;      // only these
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
  const M: Record<string, Placed & { contours: Contour[] }> = {}, ABC = list.filter(isLetter), prof: Record<string, Profile> = {}, lines = Math.ceil((Math.max(g.asc, g.cap) + 40 - Y0) / STEP);
  for (const c of list) {
    const d = draw(c, g), [l, r] = isLetter(c) ? [0, 0] : sides(c, g, d.width); if (isLetter(c)) prof[c] = rows(d.contours, lines); // the sides of a letter come below, from all letters together
    M[c] = { contours: clean ? finish(d.contours, g, c.charCodeAt(0), info, kept.unions, o.fast ? 96 : 32) : d.contours, lsb: l, adv: l + d.width + r, e: edges(d.contours) };
  }
  const sp = ABC.length ? space(ABC, prof, { xh: g.xh, cap: g.cap, minGap: 22 + 28 * g.z * g.ct, track: trackOf(g) }) : null;
  if (sp) for (const c of ABC) { M[c].lsb = sp.left[c] - prof[c].min; M[c].adv = sp.left[c] + sp.right[c] + prof[c].max - prof[c].min; }
  const pairs = kern(M, g);
  const gap = 14 + 26 * g.z * g.ct; // the rows can miss a thin foot: a last look at the full ink keeps two letters this far apart, thin serifs more
  if (sp) for (const a of ABC) for (const b of ABC) { const k = Math.round(Math.max(sp.kern[a + ' ' + b] ?? 0, gap - nearest(M[a], M[b]))); if (k) pairs.push([a, b, k]); }
  return { g, list, clean, M, pairs, word: sp ? sp.word : wordSpace(g), top: Math.max(g.line[0], 1.1 * g.cap) }; // top: capitals can be higher than the ascenders, and a line must have room for them
}

/** The bytes of a TTF file. */
export function build(s: Setting, o: BuildOptions = {}) {
  const { g, list, clean, M, pairs, word, top } = place(s, o), outline = o.outlines ?? points;
  const glyphs: Glyph[] = [{ adv: NONE.adv, q: outline(NONE.contours, 0), cps: (o.missing ?? []).map(c => c.codePointAt(0)!) }, { adv: word, q: [], cps: [32, 160] }], id: Record<string, number> = {};
  for (const c of list) { id[c] = glyphs.length; glyphs.push({ adv: M[c].adv, q: outline(M[c].contours, M[c].lsb), cps: [c.charCodeAt(0)] }); }
  return writeTTF({ family: o.name ?? 'Test', glyphs: glyphs.map(q => ({ ...q, adv: q.adv * FINE })), kern: pairs.map(([a, b, k]) => [id[a], id[b], Math.round(k * FINE)]), overlap: !clean,
    upm: Math.round(1000 * g.em * FINE), asc: Math.round(top * FINE), desc: Math.round(g.line[1] * FINE), cap: Math.round(g.cap * FINE), xh: g.xh * FINE });
}

/** The file that a person saves: no outline in it crosses another one or itself. */
export async function fontFile(s: Setting, name: string) {
  const { outlines } = await import('./join.ts'); return build(s, { clean: true, name, outlines });
}
