// The slider Shape: styles that are drawn letter by letter, and Intensity, how far the base letter goes to them.
// A style is data (shapes/*.json): for each character one or two drawings, [advance, path], the normal weight first. They are the approved drawings; shape.test.ts holds them. The list of the styles is styles.ts.
import { alike, between, contourOf, cut, edges, match, ring, slices, tidy, way, type Match } from './morph.ts';
import { FORMS_AT } from './serifs.ts';
import { aOf, gOf, START } from './sliders.ts';
import type { Contour, Point, Seg, Setting, SliderKey } from './types.ts';
import { area, hyp, union } from './union.ts';
import { RULES, STYLES, type DrawnName, type Drawings, type Rule, type StyleName } from './styles.ts';

type Drawing = { contours: Contour[]; adv: number };
/** The place of Intensity where a letter that cannot grow changes. */
export const JUMP = 50;

// ---- the drawings come when a style is chosen ----
const DATA: Partial<Record<DrawnName, Drawings>> = {}, coming: Partial<Record<DrawnName, Promise<void>>> = {};
export const isDrawn = (style: string | undefined): style is DrawnName => !!style && Object.hasOwn(STYLES, style);
export const known = (style: string | undefined): style is StyleName => isDrawn(style) || !!style && Object.hasOwn(RULES, style);
/** Can a letter of this style be drawn now? */
export const ready = (style: StyleName | undefined) => !isDrawn(style) || !!DATA[style];
/** Gets the drawings of a style, one time. It fails when they do not come; the next call tries again. */
export const load = (style: StyleName | undefined): Promise<void> => !isDrawn(style) || DATA[style] ? Promise.resolve() : coming[style] ??= STYLES[style].file().then(m => { DATA[style] = m.default as Drawings; }).finally(() => { delete coming[style]; });

/** These still work with a drawn style; all others rest at Intensity 100. */
export const LIVE: SliderKey[] = ['weight', 'corners', 'print', 'spacing'];

function parse(d: string): Contour[] {
  const out: Contour[] = []; let c: Contour | null = null, x = 0, y = 0;
  for (const [, k, rest] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (k === 'Z') { if (hyp(x - c!.x, y - c!.y) > 0.01) c!.segs.push(['L', c!.x, c!.y]); } /* the rest of the engine wants each outline closed */ else if (k === 'M') { [x, y] = n; c = { x, y, segs: [] }; out.push(c); } else if (k === 'L') { c!.segs.push(['L', n[0], n[1]]); [x, y] = n; }
    else if (k === 'C') { c!.segs.push(['C', ...n] as Seg); [, , , , x, y] = n; } else if (k === 'Q') { const [a, b, X, Y] = n; c!.segs.push(['C', x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, X, Y]); x = X; y = Y; }
  }
  return out;
}
const back = (c: Contour): Contour => contourOf(edges(c).reverse().map(({ p: [a, b, d, e], line }) => ({ p: [e, d, b, a], line })));
// is the point inside the outline?
function inside(c: Contour, x: number, y: number) { let odd = false; for (const { p } of edges(c)) { let a = p[0]; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t, z = [0, 1].map(k => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]) as Point; if (a[1] > y !== z[1] > y && a[0] + (y - a[1]) * (z[0] - a[0]) / (z[1] - a[1]) > x) odd = !odd; a = z; } } return odd; }
/** All parts turn one way and all holes the other way, as in the base letters. */
const turned = (cs: Contour[]) => cs.map((c, i) => { const depth = cs.filter((o, j) => j !== i && Math.abs(area(o)) > Math.abs(area(c)) && inside(o, c.x, c.y)).length; return area(c) > 0 === (depth % 2 === 0) ? c : back(c); });

const seen: Record<string, Drawing[]> = {};
/** A letter with an accent: its letter and its accent, or null. No style has a drawing of é: it is the e of the style with the accent of the style (`\u0301` in its data) on it. */
export const marked = (ch: string): [string, string] | null => { const n = ch.normalize('NFD'); return n.length === 2 ? [n[0], n[1]] : null; };
/** The drawings of a character as they are, in the units of the style. */
export function drawings(style: DrawnName, ch: string): Drawing[] | null {
  const data = DATA[style]; if (!data) throw Error(`the style ${style} is not loaded`); const pair = marked(ch), raw = data[ch];
  if (pair) return pair.every(c => data[c]) ? STYLES[style].strokes.map(stem => styled(style, ch, stem)!) : null; if (!raw) return null;
  return seen[style + ch] ??= raw.map(([adv, d]) => ({ adv: adv as number, contours: turned(parse(d as string)) }));
}

// ---- weight by stroke ----
const SPECK = 30; // what is left of a fold: less than 6 x 6 units
type Edges = ReturnType<typeof edges>;
/** How thick the ink is at each edge of `E`, straight in from its middle, and for a curve from its ends too. L: all outlines of the letter as short lines. A place can lie a little beside the lines of its own curve, so what is nearer than 4 units does not count. */
function inks(E: Edges, L: Float64Array): number[] {
  const ray = ([x, y]: Point, a: number) => { const u = -Math.sin(a), v = Math.cos(a); let best = 1e9; for (let k = 0; k < L.length; k += 4) { const ex = L[k + 2] - L[k], ey = L[k + 3] - L[k + 1], det = u * ey - v * ex; if (Math.abs(det) < 1e-9) continue; const X = L[k] - x, Y = L[k + 1] - y, t = (X * ey - Y * ex) / det, q = (X * v - Y * u) / det; if (t > 4 && t < best && q >= 0 && q <= 1) best = t; } return best; };
  return E.map(({ p, line }) => { const [, z] = cut(p, 0.5), mid = ray(z.p[0], way(z.p, false)); return line ? mid : Math.min(mid, ray(p[0], way(p, false)), ray(p[3], way(p, true))); });
}
/** A round corner that is drawn as a row of tiny steps between two long edges becomes the one corner where the two meet. Or the steps change places, and a straight side leans. */
function crisp(E: Edges): Edges {
  const n = E.length, tiny = E.map(({ p, line }) => line && hyp(p[3][0] - p[0][0], p[3][1] - p[0][1]) < 4), first = tiny.indexOf(false); if (first < 0 || !tiny.includes(true)) return E;
  const R = [...E.slice(first), ...E.slice(0, first)].map(({ p, line }) => ({ p: [...p] as typeof p, line })), T = [...tiny.slice(first), ...tiny.slice(0, first)], out: Edges = [];
  for (let i = 0; i < n; i++) {
    out.push(R[i]); let j = i + 1; while (j < n && T[j]) j++; if (j === i + 1) continue;
    const e = R[i], f = R[j % n], p = e.p[3], q = f.p[0], a = way(e.p, true), b = way(f.p, false), det = Math.sin(b - a), dx = q[0] - p[0], dy = q[1] - p[1], s = (dx * Math.sin(b) - dy * Math.cos(b)) / det, t = (dx * Math.sin(a) - dy * Math.cos(a)) / det;
    if (Math.abs(det) < 0.35 || s < -1 || s > 10 || -t > 10 || t > 10 || f === e) continue; // no corner there: the steps stay
    const x: Point = [p[0] + s * Math.cos(a), p[1] + s * Math.sin(a)];
    e.p[2] = [e.p[2][0] + x[0] - p[0], e.p[2][1] + x[1] - p[1]]; e.p[3] = x; f.p[1] = [f.p[1][0] + x[0] - q[0], f.p[1][1] + x[1] - q[1]]; f.p[0] = x; i = j - 1;
  }
  return out;
}
const parted = (E: Edges, long: number) => E.flatMap(e => e.line || hyp(e.p[3][0] - e.p[0][0], e.p[3][1] - e.p[0][1]) < long ? [e] : slices(e.p, 6));
const lines = (cs: Contour[]) => Float64Array.from(cs.flatMap(c => edges(c).flatMap(({ p, line }) => { const n = line ? 1 : 16, out: number[] = []; let q = p[0]; for (let i = 1; i <= n; i++) { const z = i === n ? p[3] : cut(p, i / n)[0].p[3]; out.push(...q, ...z); q = z; } return out; })));
const THIN = 0.6;
/** Each edge goes `d` to the outside; heights stay on their lines. With `stem`, the thickness of the stems: a thin join, under THIN of a stem, gets thinner by less, or its two edges would cross. All other edges go the same way, or straight sides bow. */
export function thicker(cs: Contour[], d: number, heights: number[], stem = 0): Contour[] {
  if (Math.abs(d) < 1e-6) return cs; let folds = false; // two edges at a sharp inner corner can change places
  const all = d < 0 && stem ? lines(cs) : null, least = (E: Edges) => Math.min(...inks(E, all!)), own = !!all && cs.some(c => least(parted(tidy(crisp(edges(c)), 1.5), 40)) < THIN * stem);
  const Y = cs.flatMap(c => edges(c).flatMap(({ p }) => [p[0][1], p[3][1]])), lo = Math.min(...Y), hi = Math.max(...Y);
  const keep = [...new Set([lo, ...heights.filter(l => l > lo + 40 && l < hi - 40 && Y.some(y => Math.abs(y - l) < 6)), hi])].sort((a, b) => a - b);
  const moved = cs.map(c => {
    let E = tidy(crisp(edges(c)), 1.5); if (own) E = E.flatMap(e => { const many = parted([e], 40), t = many.length > 1 ? inks([...many, e], all!) : []; return t.slice(0, many.length).some(v => v < THIN * stem) ? many : [e]; }); // the ink can be thin in the middle of a curve
    const n = E.length, much = own ? inks(E, all!).map(t => d * Math.min(1, t / stem / THIN) ** 2) : E.map(() => d);
    return { E, end: E.map(({ p, line }, i): Point => { // where the two moved edges meet
      const next = E[(i + 1) % n], a = way(p, true), b = way(next.p, false), turn = Math.sin(b - a); let g = much[i], h = much[(i + 1) % n]; const [x, y] = p[3];
      if (g !== h && Math.abs(turn) > 0.35) return [x + (h * Math.cos(a) - g * Math.cos(b)) / turn, y + (h * Math.sin(a) - g * Math.sin(b)) / turn];
      if (g !== h) g = h = line === next.line ? (g + h) / 2 : line ? g : h; // smooth: a straight edge keeps its own way
      const half = Math.cos((b - a) / 2), m = Math.max(half * half, 0.05); return [x + g * (Math.sin(a) + Math.sin(b)) / 2 / m, y - g * (Math.cos(a) + Math.cos(b)) / 2 / m]; }) };
  });
  const from = keep.map(l => l + (l < 100 ? -d : d)); // where the lines went to; `at`: and back
  const move = hi - lo > 260 ? null : lo > 380 ? -d : lo < 100 ? d : 0; // a dot, a comma, a quote or a dash is all stroke: it gets thicker in its height too. A dot stays on the line, a quote hangs from its top
  const at = (y: number) => { if (move !== null) return y + move; let i = 0; while (i < keep.length - 2 && y > from[i + 1]) i++; return keep.length < 2 ? y : keep[i] + (y - from[i]) * (keep[i + 1] - keep[i]) / (from[i + 1] - from[i]); };
  const out = moved.map(({ E, end }) => {
    const n = E.length, put = ([x, y]: Point): Point => [x, at(y)];
    return contourOf(tidy(E.map(({ p, line }, i) => { const a = end[(i + n - 1) % n], z = end[i], l = hyp(p[3][0] - p[0][0], p[3][1] - p[0][1]) || 1, u: Point = [(p[3][0] - p[0][0]) / l, (p[3][1] - p[0][1]) / l], along = ((z[0] - a[0]) * u[0] + (z[1] - a[1]) * u[1]) / l, k = Math.max(0, along); if (along < 0) folds = true;
      return { line, p: [put(a), put([a[0] + (p[1][0] - p[0][0]) * k, a[1] + (p[1][1] - p[0][1]) * k]), put([z[0] + (p[2][0] - p[3][0]) * k, z[1] + (p[2][1] - p[3][1]) * k]), put(z)] }; }), 1));
  });
  return folds ? union(out, { folds })?.filter(c => Math.abs(area(c)) > SPECK) ?? out : out;
}
const NORMAL = START.weight; // there a style has the weight that it was drawn with
const pen = (weight: number) => 16 + 1.94 * weight; // the stem of the base letter, before Width and X-height change it
/** The stem of the style at a place of Weight. */
export const stemOf = (style: DrawnName, weight: number) => { const { strokes, least, most } = STYLES[style]; return Math.max(least, Math.min(most, strokes[0] * pen(weight) / pen(NORMAL))); };
/** The places of Weight where the style is at its thinnest and at its thickest. */
export const weightEnds = (style: DrawnName) => { const { strokes, least, most } = STYLES[style]; return [least, most].map(v => NORMAL + (v / strokes[0] - 1) * pen(NORMAL) / 1.94); };
const weights: Record<string, Match> = {}, last: Record<string, { stem: number; drawing: Drawing }[]> = {}, STEMS = 4; // last: the newest STEMS drawings of a letter. While a finger moves a slider that is not Weight, the stems stay; a letter on its way to a style can ask for more than one in each step (`stemOnTheWay`, and an accent in the em of the font)
// ---- letters with an accent ----
const CEDILLA = '\u0327', DOTLESS = 0.9; // the dot of i is all that begins over 0.9 of the x-height
const dotless = (cs: Contour[], xh: number) => cs.filter(c => ring(c).y0 < DOTLESS * xh);
/** Where an accent belongs on this letter: over the middle of its upper half, at its top; a cedilla under the middle of its lower half, a little way into its lowest stroke. */
function spot(cs: Contour[], under: boolean): Point {
  const L = lines(cs), X: number[] = []; let lo = 1e9, hi = -1e9; for (let k = 1; k < L.length; k += 2) { lo = Math.min(lo, L[k]); hi = Math.max(hi, L[k]); }
  const half = (lo + hi) / 2; for (let k = 0; k < L.length; k += 4) for (const i of [k, k + 2]) if (L[i + 1] > half !== under) X.push(L[i]);
  const x = (Math.min(...X) + Math.max(...X)) / 2; if (!under) return [x, hi];
  const ink = (x: number) => { const Y: number[] = []; for (let k = 0; k < L.length; k += 4) if (L[k] > x !== L[k + 2] > x) Y.push(L[k + 1] + (x - L[k]) * (L[k + 3] - L[k + 1]) / (L[k + 2] - L[k])); return Y.sort((a, b) => a - b); }; // where the ink begins and ends over this x, from below
  let low = 0; for (let k = 0; k < L.length; k += 2) if (L[k + 1] < L[low + 1]) low = k; // when the ink has gone up from the line there, as in a round or a slanted foot, the cedilla goes towards the lowest place
  for (let i = 0; i <= 12; i++) { const at = x + (L[low] - x) * i / 13, Y = ink(at); if (Y.length > 1 && (Y[0] - lo < 16 || i === 12)) return [at, Y[0] + Math.min(20, (Y[1] - Y[0]) / 2)]; } return [x, lo];
}
/** The place of an accent: its middle, and the edge at its letter. */
const hold = (cs: Contour[], under: boolean): Point => { const R = cs.map(ring); return [(Math.min(...R.map(r => r.x0)) + Math.max(...R.map(r => r.x1))) / 2, under ? Math.max(...R.map(r => r.y1)) : Math.min(...R.map(r => r.y0))]; };
const moved = (c: Contour, x: number, y: number): Contour => ({ x: c.x + x, y: c.y + y, segs: c.segs.map(([kind, ...n]) => [kind, ...n.map((v, i) => v + (i % 2 ? y : x))] as Seg) });
const onto = (mark: Contour[], from: Point, to: Point) => mark.map(c => moved(c, to[0] - from[0], to[1] - from[1]));
/** A letter with its accent. A cedilla runs into its letter; how far does not show, so it takes the first depth where the outlines join. */
const joined = (letter: Contour[], accent: Contour[], under: boolean) => { const at = (y: number) => [...letter, ...accent.map(c => moved(c, 0, y))]; return at(under ? [0, 3, -3, 6, 9].find(y => union(at(y))) ?? 0 : 0); };
/** The white between a letter of the style and its accent: the one that its j has under its dot. */
const gapOf = (style: DrawnName) => { const R = drawings(style, 'j')![0].contours.map(ring), xh = STYLES[style].xh, body = R.filter(r => r.y0 < DOTLESS * xh); return Math.max(28, Math.min(...R.filter(r => r.y0 >= DOTLESS * xh).map(r => r.y0)) - Math.max(...body.map(r => r.y1))); };
/** From the place `spot` of a letter of the style to its accent. A round letter goes a little over its line; the accents of a word stand on one level all the same. */
const lift = (style: DrawnName, base: string, top: number) => { const { xh, cap, over = 0 } = STYLES[style], big = base < 'a', line = big ? cap : xh; return (Math.abs(top - line) < 25 ? line - top : 0) + gapOf(style) + (big ? over : 0); };
/** An accent whose letter has this stem. Its stroke is thinner than a stem, so with the same step in Weight a light one would nearly go: it changes in the same parts as the stem. The width of the cedilla, a plain post, is the stroke of all of them. */
const markOf = (style: DrawnName, mark: string, stem: number) => { const { strokes: [a, b] } = STYLES[style]; return styled(style, mark, b ? stem : a + (stem - a) * Math.min(1, drawings(style, CEDILLA)![0].adv / a))!.contours; };
function accented(style: DrawnName, [base, mark]: [string, string], stem: number): Drawing {
  const l = styled(style, base, stem)!, under = mark === CEDILLA, contours = base === 'i' ? dotless(l.contours, STYLES[style].xh) : l.contours, a = markOf(style, mark, stem), at = spot(contours, under);
  return { contours: joined(contours, onto(a, hold(a, under), [at[0], at[1] + (under ? 0 : lift(style, base, at[1]))]), under), adv: l.adv };
}
/** The same on the way to the style: the letter `l` is there already, and its accent grows from the one of the base letter. base: the outlines of the base letter and of its accent. */
export function shapedMark(s: Setting, ch: string, l: Shaped, base: () => [Contour[], Contour[]], em: number): Shaped | null {
  const style = drawnOf(s)!, [b, mark] = marked(ch)!, under = mark === CEDILLA, whole = drawings(style, ch); if (!whole) return null; const n = styled(style, b, l.stem / em)!.contours, count = b === 'i' ? dotless(n, STYLES[style].xh).length : n.length, full = accented(style, [b, mark], l.stem / em).contours.map(c => sized(c, em)), to = full.slice(count), contours = b === 'i' ? dotless(l.contours, STYLES[style].xh * em) : l.contours;
  if (l.own >= 1) return { ...l, contours: [...contours, ...to] }; const [body, first] = base(), was = union(first) ?? first;
  const [p, q, r] = [spot(body, under), spot(full.slice(0, count), under), spot(contours, under)], [f, g] = [hold(was, under), hold(to, under)], way = (i: 0 | 1) => (f[i] - p[i]) * (1 - l.own) + (g[i] - q[i]) * l.own;
  const a = alike(was, to) ? between(match(was, to), l.own) : l.own < 0.5 ? was : to; return { ...l, contours: joined(contours, onto(a, hold(a, under), [r[0] + way(0), r[1] + (under ? Math.max(0, way(1)) : way(1))]), under) };
}
/** A letter of the style with this stem. */
export function styled(style: DrawnName, ch: string, stem: number): Drawing | null {
  const pair = marked(ch); if (pair) return drawings(style, pair[0]) && drawings(style, pair[1]) && accented(style, pair, stem);
  const D = drawings(style, ch); if (!D) return null; const { strokes, xh, cap } = STYLES[style], [a, b] = strokes, heights = [0, ch >= 'a' ? xh : cap];
  if (Math.abs(stem - a) < 1e-6) return D[0]; if (!D[1]) { const d = (stem - a) / 2, kept = last[style + ch] ??= [], was = kept.find(k => k.stem === stem); if (was) return was.drawing; const drawing = { contours: thicker(D[0].contours, d, heights, a), adv: D[0].adv + 2 * d }; kept.unshift({ stem, drawing }); kept.length = Math.min(kept.length, STEMS); return drawing; }
  if (stem <= b + 1e-6) return D[1];
  const t = (a - stem) / (a - b); return { contours: between(weights[style + ch] ??= match(D[0].contours, D[1].contours, true), t), adv: D[0].adv + (D[1].adv - D[0].adv) * t };
}

// ---- Intensity ----
export const intensityOf = (s: Setting) => known(s.style) ? s.much ?? 0 : 0;
/** The style whose drawings the letters go to now; none at Intensity 0, and none for a style without drawings. */
export const drawnOf = (s: Setting) => intensityOf(s) && isDrawn(s.style) ? s.style : undefined;
export const about = (style: StyleName): Rule => isDrawn(style) ? STYLES[style] : RULES[style];
/** What rests with the style: nothing before 100, and the forms of a and g from JUMP on. */
export function resting(s: Setting, k: SliderKey | 'a' | 'g') { const style = drawnOf(s); if (!style || intensityOf(s) < (k === 'a' || k === 'g' ? JUMP : 100)) return false; const { least, most } = STYLES[style]; return k === 'weight' ? least === most : !(LIVE as string[]).includes(k); } // a style with one thickness has no Weight
/** Under this Intensity nobody sees which style it is. */
export const LOW = 20;
/** Another stop. Nobody chooses a style and sees nothing: an Intensity under LOW goes to the first one of the style. When it shows only late (`first` is 100), an Intensity under JUMP does. */
export function choose(s: Setting, style: StyleName | undefined) { s.shape = Math.max(50, s.shape); delete s.whole; /* the first styles kept a rounder base letter under them; since Round it is a style */ if (!style) { delete s.style; return; } s.style = style; const { first } = about(style); if ((s.much ?? 0) < (first === 100 ? JUMP : LOW)) s.much = first; }
/** For the line with the result. */
export const sayStyle = (s: Setting) => known(s.style) ? `, letters of ${about(s.style).name} at intensity ${s.much ?? 0}` : '';
/** A setting from before Shape had styles: its place between even widths (50) and circles (0) is an Intensity of Round, with the same letters. From 50 to 100 no style does the same, so there the number stays. */
export const rounded = (s: Setting): Setting => s.style || s.shape >= 50 ? s : { ...s, shape: 50, style: 'round', much: 100 - 2 * s.shape };
/** The setting that the base letter is drawn with: the resting sliders fade to the place that fits the style. */
export function faded(s: Setting): Setting {
  const t = intensityOf(s) / 100; if (!t) return s; const { rest } = about(s.style!), out: Setting = { ...s, g: s.g }, to = (a: number, b: number) => a + (b - a) * t, style = drawnOf(s);
  if (!style) { for (const [k, v] of Object.entries(rest) as [SliderKey, number][]) out[k] = Math.round(to(s[k], v) * 1e6) / 1e6; return out; }
  for (const k of Object.keys(START) as (keyof Setting)[]) { const v = s[k], z = { ...START, ...rest }[k]; if ((LIVE as string[]).includes(k)) continue; if (k === 'a' || k === 'g') { if (t >= JUMP / 100) (out[k] as unknown) = z; } else (out[k] as number) = to(v as number, z as number); }
  const hx = (rest.xh! - 50) / 50, em = hx > 0 ? 1 - 0.13 * hx : 1 - 0.32 * hx, wide = 1 + 0.25 * Math.min(0.3, 0.8 * ((rest.width ?? 50) - 50) / 50); // the em that `values` and `plan` give for this x-height, and what they add to the stem at a Width over 50
  out.weight = to(s.weight, (stemOf(style, s.weight) * em ** 0.25 / wide - 16) / 1.94); return out; // the base letter gets the stem of the style
}
const sizes = new WeakMap<Drawing, { em: number; contours: Contour[] }>(), inEm = (d: Drawing, em: number) => { let z = sizes.get(d); if (z?.em !== em) sizes.set(d, z = { em, contours: d.contours.map(c => sized(c, em)) }); return z.contours; }; // the same outlines as long as the stem and the em stay: `match` keeps what it measured on them
export interface Shaped { contours: Contour[]; adv: number; own: number; stem: number } // adv: the advance of the style, with its own white at the left; own: how far it is the style, 0 to 1
/** The base letter `base` (outlines without overlaps) on its way to the style. s: the setting that is `faded`; weight: the place of Weight before that; em: the em of the font in parts of 1000. null: the base letter stays. */
export function shaped(s: Setting, weight: number, ch: string, base: () => Contour[] | null, em: number): Shaped | null {
  const style = drawnOf(s), t = intensityOf(s) / 100; if (!style || !drawings(style, ch)) return null;
  const at = (stem: number): Shaped => { const d = styled(style, ch, stem)!; return { contours: inEm(d, em), adv: d.adv * em, own: 1, stem: stem * em }; }, stem = stemOf(style, weight); if (t >= 1) return at(stem);
  const b = STYLES[style].jump.includes(ch) || ch === 'g' && s.whole && t * 100 >= JUMP && s.serifs >= FORMS_AT || !formed(s, ch) ? null : base(), to = b && at(stem); // the drawing with the stem of the style only when the letter can grow to it
  if (!b || !to || !alike(b, to.contours)) return t * 100 >= JUMP ? at(stemOnTheWay(s, stem)) : null;
  return { ...to, contours: between(match(b, to.contours), t), own: t };
}
/** A letter that changed at one place gets the stem that the growing ones have at this Intensity, so that no letter of a word is darker. */
export const stemOnTheWay = (s: Setting, stem: number) => { const { least, most } = STYLES[s.style as DrawnName], t = intensityOf(s) / 100; return Math.max(least, Math.min(most, pen(s.weight) * (1 - t) + stem * t)); };
// a and g have two forms, and only one of them can grow to the style
const formed = (s: Setting, ch: string) => ch === 'a' ? aOf(s) === (about(s.style!).rest.a ?? 0) : ch !== 'g' || !gOf(s);
const sized = (c: Contour, k: number): Contour => k === 1 ? c : { x: c.x * k, y: c.y * k, segs: c.segs.map(([kind, ...n]) => [kind, ...n.map(v => v * k)] as Seg) };
