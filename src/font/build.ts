// From a setting to a font. The only file of the engine that the page calls to get letters.
import { finish, type Unions } from '../engine/finish.ts';
import { GLYPHS } from '../engine/glyphs.ts';
import { letter } from '../engine/bends.ts';
import { look } from '../engine/deco.ts';
import { plan } from '../engine/letters.ts';
import { ring } from '../engine/morph.ts';
import { drawings, drawnOf, faded, intensityOf, load, marked, shaped, shapedMark, type Shaped } from '../engine/shape.ts';
import { values } from '../engine/sliders.ts';
import { STYLES } from '../engine/styles.ts';
import { layout, trackOf, type LayoutOptions } from '../engine/spacing.ts';
import type { Contour, Letter, Point, Seg, Setting } from '../engine/types.ts';
import { union, type Info } from '../engine/union.ts';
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

// a mark that is wider than its narrow letter (í, î, ï) keeps a small white to its neighbours
function beside(c: string, { contours, width }: Letter, { lsb, adv }: { lsb: number; adv: number }) {
  if (!/[Ì-Ïì-ï]/.test(c)) return { lsb, adv }; let a = 0, b = width;
  for (const q of contours) for (const [x, y] of [[q.x, q.y], ...q.segs.map(s => s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]])]) if (y > 520) { a = Math.min(a, x); b = Math.max(b, x); }
  const left = Math.max(lsb, 28 - a); return { lsb: left, adv: left + width + Math.max(adv - lsb - width, 28 + b - width) };
}

// a letter on its way to a style: from the white of the base letter to the one that the style was drawn with. Spacing (`track`) opens and closes both; two letters never run into each other
function onTheWay(base: { lsb: number; adv: number }, { contours, adv, own }: Shaped, track: number) {
  const mix = (a: number, b: number) => a + (b - a) * own, R = contours.map(ring), x0 = Math.min(...R.map(r => r.x0)), x1 = Math.max(...R.map(r => r.x1)); let lsb = mix(base.lsb, track / 2), all = mix(base.adv, adv + track);
  if (track < 0) { lsb = Math.max(lsb, 4 - x0); all = Math.max(all, lsb + x1 + 4, 14); } return { lsb, adv: all };
}

// an accent that is wider than its letter in the style (ï) keeps a white to its neighbours too
function roomy(c: string, { contours, own }: Shaped, { lsb, adv }: { lsb: number; adv: number }) {
  if (!marked(c)) return { lsb, adv }; const R = contours.map(ring), x0 = Math.min(...R.map(r => r.x0)), x1 = Math.max(...R.map(r => r.x1)), more = [Math.max(0, 14 - lsb - x0) * own, Math.max(0, 14 + lsb + x1 - adv) * own]; return { lsb: lsb + more[0], adv: adv + more[0] + more[1] };
}

/** The outlines of each letter with its place, and the kerning of each pair: [left, right, units]. */
export function place(set: Setting, o: BuildOptions = {}) {
  const s = faded(set), style = drawnOf(s); // with a drawn style some sliders of the base letter rest
  const v = values(s), g = plan(v), list = [...(o.chars ?? GLYPHS)].filter(c => GLYPHS.includes(c)), clean = o.clean || g.round > 0.3 || g.wear > 0.01 || g.trapT > 0.01, info: Info = { fast: o.fast };
  const kept = o.kept ?? { key: '', unions: {} }, key = JSON.stringify([{ ...v, round: 0, wear: 0, track: 0, trapT: 0 }, !!o.fast, s.deco, ...(style ? [s.style, s.much, set.weight, s.whole] : [])]); if (key !== kept.key) { kept.key = key; kept.unions = {}; }
  const base = new Map<string, Letter>(), plain = (c: string) => { let l = base.get(c); if (!l) base.set(c, l = letter(c, g)); return l; } /* one time in a step: the spacing, the accents and the line ask for the same ones again */, raw = Object.fromEntries(list.map(c => [c, s.deco ? look(c, g, s.deco) : { ...plain(c), as: c, own: false, changed: false }])), M: Record<string, { contours: Contour[]; lsb: number; adv: number }> = {};
  // the letters on their way to the style. é, è, ê and ë take the e that is there
  const ways = new Map<string, Shaped | null>(), way = (as: string, from: () => Contour[]) => { let d = ways.get(as); if (d === undefined) ways.set(as, d = shaped(s, set.weight, as, () => union(from(), { fast: o.fast }), g.em)); return d; };
  const accent = (as: string): Shaped | null => { const [b] = marked(as)!; if (!style || !drawings(style, as)) return null; const l = way(b, () => plain(b).contours); return l && shapedMark(s, as, l, () => { const n = plain(b === 'i' ? '\u0131' : b).contours; return [n, plain(as).contours.slice(n.length)]; }, g.em); };
  const drawn: Record<string, Shaped> = {}; if (style) for (const c of list) if (!raw[c].changed) { const { as } = raw[c], d = marked(as) ? accent(as) : way(as, () => raw[c].contours); if (d) drawn[c] = d; } // a decorative form that a person chose stays
  // a letter with another form gets another name for the spacing: n, l and H stay the plain ones, because the rule reads the stem and the white from them
  const name = Object.fromEntries(list.map((c, i) => [c, raw[c].own ? String.fromCharCode(0xE000 + i) : c])), slot = Object.fromEntries(list.map(c => [name[c], c]));
  const only = o.only?.map(([a, b]) => (name[a] ?? a) + (name[b] ?? b)), rule: LayoutOptions = { xh: g.xh, cap: g.cap, ct: 1 - g.U / g.Vo, track: trackOf(g), wear: g.wear, tight: v.tight, tall: Math.max(v.h.a, v.h.c, -v.h.x) > 1, wide: -10 * v.trackW, as: c => slot[c] ? raw[slot[c]].as : c, least: (a, b) => slot[a] && raw[slot[a]].changed || slot[b] && raw[slot[b]].changed ? 0.062 * g.cap + 0.18 * g.V : 0 /* two bars side by side must not look like one line */ };
  const first = Object.fromEntries([...style ? 'nlHoO0.' : 'nlH'].map(c => [c, plain(c)])), outlines = (own: Record<string, Letter | Shaped>) => ({ ...Object.fromEntries(Object.entries(first).map(([c, l]) => [c, (own[c] ?? l).contours])), ...Object.fromEntries(list.map(c => [name[c], (own[name[c]] ?? raw[c]).contours])) }); // first: the letters that the rule reads its measures from, and the level of a style
  const level = layout(outlines({}), { ...rule, only: style ? [] : only }), { word: space } = level; let { glyphs, pairs } = level;
  if (style) { // once more, on the outlines on their way to the style: there a letter keeps its place, and only the pairs are measured
    const own: Record<string, Shaped> = {}, given: NonNullable<LayoutOptions['given']> = {}; for (const c of list) if (drawn[c]) own[name[c]] = drawn[c];
    for (const [c, l] of Object.entries(first)) if (slot[c] === undefined) { const d = shaped(s, set.weight, c, () => union(l.contours, { fast: o.fast }), g.em); if (d) own[c] = d; }
    for (const [n, d] of Object.entries(own)) { const r = slot[n] ? raw[slot[n]] : { ...first[n], as: n }; given[n] = { ...roomy(r.as, d, onTheWay(beside(r.as, r, glyphs[n]), d, trackOf(g))), own: d.own }; }
    ({ glyphs, pairs } = layout(outlines(own), { ...rule, given, only })); glyphs = { ...glyphs, ...given };
  }
  const wide = style && STYLES[style].word, t = intensityOf(s) / 100, gap = wide ? space + (wide * g.em + trackOf(g) - space) * t : space;
  const word = Math.max(gap, v.tight ? 90 + 40 * v.tight : 0) + 0.4 * Math.max(0, g.so - 1) * g.sL; // long outer serifs reach into the white between two words
  for (const c of list) {
    const d = drawn[c], own = d?.own ?? 0, contours = d?.contours ?? raw[c].contours, at = glyphs[name[c]], thick = d && { V: g.V + (d.stem - g.V) * own, U: g.U + (d.stem - g.U) * own };
    const { lsb, adv } = d ? at : beside(raw[c].as, raw[c], at); M[c] = { lsb, adv, contours: clean ? finish(contours, d ? { ...g, ...thick } : g, c.charCodeAt(0), info, kept.unions, o.fast ? 150 : 32, !!d) : contours };
  }
  if (v.tight) for (const c of list) M[c].adv = Math.max(M[c].adv, 14);
  // the line: a black comma, g or turned question mark goes lower than short descenders, and the ring or the two dots of a capital go higher than short ascenders
  let [high, low] = g.line; for (const c of 'g,¿ÅÄÖ') for (const y of (raw[c]?.own ? plain(c) : raw[c] ?? plain(c)).contours.flatMap(c => c.segs.map(s => s[0] === 'L' ? s[2] : s[6]))) { low = Math.min(low, y - (c === '¿' ? 4 : 24)); high = Math.max(high, y + 4); }
  for (const { contours } of Object.values(drawn)) for (const c of contours) for (const y of [c.y, ...c.segs.map(s => s[0] === 'L' ? s[2] : s[6])]) { low = Math.min(low, y - 24); high = Math.max(high, y + 4); }
  return { g, list, clean, M, pairs: pairs.flatMap(([a, b, k]): [string, string, number][] => slot[a] && slot[b] ? [[slot[a], slot[b], k]] : []), word, high, low };
}

/** The bytes of a TTF file. */
export function build(s: Setting, o: BuildOptions = {}) {
  const { g, list, clean, M, pairs, word, high, low } = place(s, o), outline = o.outlines ?? points;
  const glyphs: Glyph[] = [{ adv: NONE.adv, q: outline(NONE.contours, 0), cps: (o.missing ?? []).map(c => c.codePointAt(0)!) }, { adv: word, q: [], cps: [32, 160] }], id: Record<string, number> = {};
  for (const c of list) { id[c] = glyphs.length; glyphs.push({ adv: M[c].adv, q: outline(M[c].contours, M[c].lsb), cps: [c.charCodeAt(0)] }); }
  return writeTTF({ family: o.name ?? 'Test', glyphs: glyphs.map(q => ({ ...q, adv: q.adv * FINE })), kern: pairs.map(([a, b, k]) => [id[a], id[b], Math.round(k * FINE)]), grouped: !o.only, overlap: !clean || !!o.fast,
    upm: Math.round(1000 * g.em * FINE), asc: Math.round(high * FINE), desc: Math.round(low * FINE), cap: Math.round(g.cap * FINE), xh: g.xh * FINE });
}

/** The file that a person saves: no outline in it crosses another one or itself. */
export async function fontFile(s: Setting, name: string) {
  const [{ outlines }] = await Promise.all([import('./join.ts'), load(s.style)]); return build(s, { clean: true, name, outlines });
}
