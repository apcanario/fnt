// The tests of the drawn styles that run over all styles by themselves. shape.1.test.ts to shape.4.test.ts take a part of the list each, so they run side by side.
import { expect, test } from 'vitest';
import { place } from '../font/build.ts';
import { GLYPHS } from './glyphs.ts';
import { holds } from './hold.ts';
import { ring } from './morph.ts';
import { drawings, faded, JUMP, load, marked, stemOf, stemOnTheWay, styled, weightEnds } from './shape.ts';
import { inside, START } from './sliders.ts';
import { STYLES, type DrawnName, type Drawings } from './styles.ts';
import type { Contour, Setting } from './types.ts';
import { area, union } from './union.ts';

// the points of a path, or of outlines, as a sorted list (0.013: or 26.25 goes up one time and down the other): where an outline begins, which way it turns and how a curve is written do not count
export const places = (cs: Contour[], k = 1) => [...new Set(cs.flatMap(c => [[c.x, c.y], ...c.segs.map(s => s.slice(-2) as number[])]).map(p => p.map(v => (Math.round(v / k * 10 + 0.013) / 10 + 0).toFixed(1)).join()))].sort();
export const written = (d: string) => [...new Set([...d.matchAll(/[MLCQ]([^MLCQZ]*)/g)].map(m => m[1].match(/-?[\d.]+/g)!.slice(-2).map(v => (Number(v) + 0).toFixed(1)).join()))].sort();

/** Part `part` (0, 1, 2 ...) of `of` parts of the styles. */
export async function all(part: number, of: number) {
const NAMES = (Object.keys(STYLES) as DrawnName[]).filter((_, i) => i % of === part), has = (style: DrawnName) => [...GLYPHS].filter(c => !marked(c) && drawings(style, c)), ACCENTED = [...GLYPHS].filter(c => marked(c)); // all that a style has a drawing of, and the letters with an accent, which have none
await Promise.all(NAMES.map(load));

test('at Intensity 100 and the normal weight each character is the drawing, with its advance', async () => {
  for (const style of NAMES) { const { M, g } = place({ ...START, style, much: 100 }), raw = (await STYLES[style].file()).default as Drawings; for (const c of has(style)) { const [D] = drawings(style, c)!; expect(places(M[c].contours, g.em), `${style} ${c}`).toEqual(written(raw[c][0][1] as string)); expect(M[c].adv / g.em, `${style} ${c}, advance`).toBeCloseTo(D.adv, 6); expect(M[c].lsb).toBeCloseTo(0, 6); } }
});

// a letter that changes at JUMP is the drawing from there on, only its stem still moves with the ones that grow; before, it is the base letter
const changesAt = (style: DrawnName, s: Setting = START) => { const at = (much: number) => place({ ...s, style, much }, { chars: has(style).join('') }), before = at(JUMP - 1), next = at(JUMP), f = faded({ ...s, style, much: JUMP }), stem = stemOnTheWay(f, stemOf(style, s.weight)), outline = (p: typeof next, c: string) => places(p.M[c].contours, p.g.em).join(); return has(style).filter(c => outline(next, c) === places(styled(style, c, stem)!.contours).join() && outline(before, c) !== outline(next, c)); };
test('the letters that cannot grow change at one place, and all others grow', () => {
  for (const style of NAMES) { expect(changesAt(style).toSorted().join(''), style).toBe([...STYLES[style].jump].filter(c => has(style).includes(c)).toSorted().join('')); if (style === 'creatrio') expect(changesAt(style, { ...START, g: 100 }).toSorted().join(''), 'g has one storey from there on, so it grows').toBe('&*04AEFMlÆ'); }
});

// how far the points of one drawing are from the edge of the other one, at most
const edge = (cs: Contour[]) => cs.flatMap(c => { let x = c.x, y = c.y; return c.segs.flatMap(s => { const P: number[][] = []; const n = Math.ceil(Math.hypot((s.at(-2) as number) - x, (s.at(-1) as number) - y) / 6) + 6; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push(s[0] === 'L' ? [x + (s[1] - x) * t, y + (s[2] - y) * t] : [u ** 3 * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5], u ** 3 * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t ** 3 * s[6]]); } [x, y] = s.slice(-2) as number[]; return P; }); });
const apart = (a: Contour[], b: Contour[]) => { const E = edge(b); return Math.max(...edge(a).map(p => { let m = 1e9; for (const q of E) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) m = d; } return Math.sqrt(m); })); };
test('Intensity can be seen: each quarter of it moves the growing letters, and one step moves no edge far', () => {
  for (const style of NAMES) {
    if (has(style).every(c => STYLES[style].jump.includes(c))) continue; // all letters change at one place
    const grown = has(style).filter(c => !STYLES[style].jump.includes(c)), chars = grown.join(''), Q = [0, 25, 50, 75, 100].map(much => place({ ...START, style, much }, { chars }).M);
    for (let i = 1; i < 5; i++) { const moved = grown.filter(c => apart(Q[i][c].contours, Q[i - 1][c].contours) > 3); expect(moved.length / grown.length, `${style}, quarter ${i}`).toBeGreaterThan(0.9); }
    for (const from of [30, 70, 99]) { const [a, b] = [from, from + 1].map(much => place({ ...START, style, much }, { chars }).M), far = grown.map(c => `${c} ${Math.round(apart(b[c].contours, a[c].contours))}`).filter(t => Number(t.slice(2)) > 16); expect(far, `${style}, ${from} to ${from + 1}`).toEqual([]); }
  }
}, 60_000);

test('each letter holds together: its parts and whites, at each weight and on the way', () => {
  const bad: string[] = [];
  for (const style of NAMES) { const done = new Set<number>(); for (const weight of [0, 12, START.weight, 60, 100].map(v => v === START.weight ? v : inside('weight', v))) for (const much of [30, 60, 100]) {
    const stem = stemOf(style, weight); if (much === 100) { if (done.has(stem)) continue; done.add(stem); } // the same letters again
    const { M, g } = place({ ...START, weight, style, much }, { chars: has(style).join('') });
    for (const c of has(style)) {
      if (much < JUMP && STYLES[style].jump.includes(c)) continue; const { contours } = M[c], count = (cs: Contour[], hole: boolean) => cs.filter(q => area(q) < 0 === hole).length, [parts, holes] = [count(contours, false), count(contours, true)], D = drawings(style, c)!.map(d => d.contours), H = D.map(d => count(d, true)); // the dots of Black are rings in Hairline, so the whites are those of one of the two
      if (parts !== count(D[0], false) || holes < Math.min(...H) && much === 100 || holes > Math.max(...H)) bad.push(`${style} ${c} at weight ${weight}, intensity ${much}: ${parts} parts and ${holes} holes`);
      const one = union(contours); if (one && much === 100 && (count(one, false) !== count(D[0], false) || count(one, true) > Math.max(...H))) bad.push(`${style} ${c} at weight ${weight}, intensity ${much}: in one outline ${count(one, false)} parts and ${count(one, true)} holes`); // two parts that hang together in one point fall apart in the file
      const { why } = holds(c, { contours, width: 0 }, { ...g, trapT: 0, round: 0, wear: 0 }, parts, holes, true); if (why.length) bad.push(`${style} ${c} at weight ${weight}, intensity ${much}: ${why.join(', ')}`);
    }
  } }
  expect(bad).toEqual([]);
}, 120_000);

test('on the way no letter gets a lump: it has at most a fifth more ink than at its darker end', () => {
  const bad: string[] = [], ink = (cs: Contour[]) => (union(cs) ?? cs).reduce((t, c) => t + area(c), 0);
  for (const style of NAMES) for (const weight of [0, 15, START.weight]) { const L = has(style).filter(c => /[A-Za-z0-9]/.test(c) && !STYLES[style].jump.includes(c)), I = [1, 30, 60, 80, 100].map(much => { const { M, g } = place({ ...START, weight, style, much }, { chars: L.join('') }); return L.map(c => ink(M[c].contours) / g.em ** 2); }); L.forEach((c, i) => { const more = Math.max(I[1][i], I[2][i], I[3][i]) / Math.max(I[0][i], I[4][i]); if (more > 1.2) bad.push(`${style} ${c} at weight ${weight}: ${more.toFixed(2)}`); }); }
  expect(bad).toEqual([]);
}, 60_000);

test('at Intensity 100 a character with no drawing has the stem of the style', () => {
  for (const style of NAMES) for (const weight of [0, 15, START.weight, 80, 137]) { const { g } = place({ ...START, weight, style, much: 100 }, { chars: 'n' }), stem = stemOf(style, weight) * g.em; expect(Math.abs(g.V / stem - 1), `${style} at ${weight}: ${g.V} and ${stem}`).toBeLessThan(0.02); }
});

test('Weight goes from a hairline to the thickest stem of the style, and the letters stay on their lines', () => {
  for (const style of NAMES) {
    const { strokes, least, most } = STYLES[style], [thin, thick] = weightEnds(style); expect(stemOf(style, START.weight)).toBeCloseTo(strokes[0], 9); expect([thin, thick].map(w => Math.round(stemOf(style, w) * 100) / 100)).toEqual([least, most]); expect([0, 137].map(w => stemOf(style, w))).toEqual([least, most]);
    const middle = (P: number[][]) => { const X = P.filter(p => Math.abs(p[1] - STYLES[style].cap / 2) < 12).map(p => p[0]); return X.length ? Math.max(...X) - Math.min(...X) : 0; }, thickest = (cs: Contour[]) => Math.max(...cs.filter(c => area(c) > 0).map(c => middle(edge([c])))), wide = thickest(drawings(style, 'I')![0].contours) - strokes[0]; // in the middle: the ends of I can have a foot. I can be more than one line. A capital can be thicker than a small letter
    for (const w of [0, 20, 50]) { const I = styled(style, 'I', stemOf(style, w))!.contours, Y = edge(I).map(p => p[1] + 0); expect(thickest(I) - wide, `${style}, I at ${w}`).toBeCloseTo(stemOf(style, w), 0); for (const [is, line] of [[Math.min(...Y), 0], [Math.max(...Y), STYLES[style].cap]]) expect(Math.abs(is - line), `${style}, the lines of I at ${w}`).toBeLessThan(2); }
  }
});

test('a dot keeps its proportions at another Weight', () => {
  const size = (cs: Contour[]) => { const P = edge(cs), X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y), Math.min(...Y)]; };
  for (const style of NAMES) { const { least, most, strokes } = STYLES[style]; if (!has(style).includes('.') || strokes.length > 1) continue; const [w, h, low] = size(drawings(style, '.')![0].contours); for (const stem of [least, most]) { const [W, H, foot] = size(styled(style, '.', stem)!.contours); expect(Math.abs((W - w) - (H - h)), `${style} at ${stem}: ${W} x ${H}`).toBeLessThan(3); expect(Math.abs(foot - low), `${style} at ${stem}: it stands on the line`).toBeLessThan(1); } }
});

test('another Weight leaves straight sides straight: an upright or level edge of the drawing does not lean', () => {
  const bad: string[] = [], angles = (cs: Contour[], least: number) => cs.flatMap(c => { let x = c.x, y = c.y; return c.segs.flatMap(s => { const [X, Y] = s.slice(-2) as number[], dx = X - x, dy = Y - y; x = X; y = Y; return s[0] === 'L' && Math.hypot(dx, dy) > least ? [(Math.atan2(dy, dx) + 2 * Math.PI) % Math.PI] : []; }); });
  for (const style of NAMES) { const { least, most, strokes } = STYLES[style]; if (strokes.length > 1) continue; for (const stem of [least, most]) for (const c of has(style)) { const was = [...angles(drawings(style, c)![0].contours, 20), 0, Math.PI / 2, Math.PI], lean = angles(styled(style, c, stem)!.contours, 60).filter(a => Math.min(a, Math.PI - a, Math.abs(a - Math.PI / 2)) < 0.06 && !was.some(b => Math.abs(a - b) < 0.02)); /* a slanted stroke may turn: the heights stay */ if (lean.length) bad.push(`${style} ${c} at stem ${stem}: ${lean.map(a => (a * 180 / Math.PI).toFixed(1)).join(', ')} degrees`); } }
  expect(bad).toEqual([]);
});

test('at Intensity 100 the resting sliders move nothing, and those that stay live do', () => {
  const chars = 'HamburgRS29é.@', /* @ has no drawing in most styles: Melted has no corner that is sharp */ of = (s: Setting) => JSON.stringify(place(s, { chars }).M);
  for (const style of NAMES) { const s: Setting = { ...START, style, much: 100 }, was = of(s);
    for (const o of [{ width: 80 }, { contrast: 60 }, { serifs: 50 }, { shape: 0 }, { bends: 50 }, { xh: 80 }, { cap: 20 }, { ap: 90 }, { a: 100 }, { g: 100 }, { trap: 80 }, { thick: 90 }, { point: 60 }]) expect(of({ ...s, ...o }), `${style}, ${Object.keys(o)}`).toBe(was);
    for (const o of [...(STYLES[style].least < STYLES[style].most ? [{ weight: 10 }] : []), { corners: 60 }, { print: 80 }, { spacing: 80 }]) expect(of({ ...s, ...o }), `${style}, ${Object.keys(o)}`).not.toBe(was); }
});

test('the lowest Spacing lets no two letters run into each other', () => {
  for (const style of NAMES) { const { M } = place({ ...START, style, much: 100, spacing: inside('spacing', 0) }); for (const c of has(style)) { const X = edge(M[c].contours).map(p => p[0] + M[c].lsb); expect(Math.min(...X), `${style} ${c}`).toBeGreaterThan(0); expect(M[c].adv - Math.max(...X), `${style} ${c}`).toBeGreaterThan(0); } }
});
// ---- letters with an accent ----
const parted = (style: DrawnName, c: string, M: Record<string, { contours: Contour[]; lsb: number }>, em: number) => { const [base, mark] = marked(c)!, all = M[c].contours, letter = M[base].contours.filter(q => base !== 'i' || ring(q).y0 < 0.9 * STYLES[style].xh * em); return { base, mark, letter, own: all.slice(0, letter.length), accent: all.slice(letter.length) }; };
test('an accent stands on the drawn letter, and changes nothing of it: at each Weight and Intensity', () => {
  const bad: string[] = [];
  for (const style of NAMES) for (const [weight, much] of [[START.weight, 100], [0, 100], [137, 100], [START.weight, 30], [START.weight, 60], [80, 85]]) {
    const { M, g } = place({ ...START, style, weight, much }), at = `${style} at weight ${weight}, intensity ${much}`;
    for (const c of ACCENTED) {
      const { base, mark, letter, own, accent } = parted(style, c, M, g.em); if (much < JUMP && STYLES[style].jump.includes(base)) continue; // both are the base letter still
      expect(own, `${at}: the letter in ${c}`).toEqual(letter); if (!accent.length) { bad.push(`${at}: ${c} has no accent`); continue; }
      const A = accent.map(ring), top = Math.max(...letter.map(q => ring(q).y1)), foot = Math.min(...A.map(r => r.y0)), white = foot - top; // over the letter, with a white between them
      if (mark !== '\u0327' && (white < 20 || white > 130)) bad.push(`${at}: ${c}, ${white.toFixed(1)} between the letter and its accent`);
      if (mark === '\u0327') { const one = union([...own, ...accent]) ?? [], parts = (cs: Contour[]) => cs.filter(q => area(q) > 0).length; if (parts(one) !== parts(letter)) bad.push(`${at}: the cedilla of ${c} is not a part of it`); if (Math.min(...A.map(r => r.y0)) > -60) bad.push(`${at}: the cedilla of ${c} is short`); }
      if (!(accent.reduce((t, q) => t + area(q), 0) > 700)) bad.push(`${at}: the accent of ${c} has no ink`);
    }
  }
  expect(bad).toEqual([]);
}, 60_000);

test('a capital with an accent is as high as the same capital without one, and the accents of a word stand on one level', () => {
  for (const style of NAMES) for (const much of [60, 100]) {
    const { M, g } = place({ ...START, style, much }), feet = (list: string) => [...list].map(c => Math.min(...parted(style, c, M, g.em).accent.map(q => ring(q).y0))), tops = (list: string) => [...list].map(c => Math.max(...parted(style, c, M, g.em).own.map(q => ring(q).y1)));
    expect(tops('ÁÉÍÓÚÑÝÇ'), `${style} at ${much}`).toEqual([...'AEIOUNYC'].map(c => Math.max(...M[c].contours.map(q => ring(q).y1)))); if (much < 100) continue;
    for (const list of ['áéíóúý', 'âêîôû', 'ÁÉÍÓÚÝ', 'ÂÊÎÔÛ']) { const F = feet(list); expect(Math.max(...F) - Math.min(...F), `${style}, ${list}: ${F.map(Math.round)}`).toBeLessThan(26); }
  }
});

test('the accent ~ turns back at both ends, or it reads as a grave', () => {
  for (const style of NAMES) { const P = edge(drawings(style, '\u0303')![0].contours), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), near = 0.05 * (x1 - x0);
    const left = Math.max(...P.filter(p => p[0] < x0 + near).map(p => p[1])), right = Math.min(...P.filter(p => p[0] > x1 - near).map(p => p[1])); expect(Math.max(...Y) - left, `${style}: the left end goes under the hump`).toBeGreaterThan(8); expect(right - Math.min(...Y), `${style}: the right end goes over the hollow`).toBeGreaterThan(8); }
});

test('the pairs that a reader knows are kerned with an accent too', () => {
  for (const style of NAMES) { const { pairs } = place({ ...START, style, much: 100 }), K = new Map(pairs.map(([a, b, k]) => [a + b, k])), k = (p: string) => K.get(p) ?? 0;
    for (const p of ['To', 'Tó', 'Té']) expect(k(p), `${style} ${p}`).toBeLessThan(0);
    for (const [with_, plain] of [['ÁV', 'AV'], ['VÁ', 'VA'], ['ÂV', 'AV'], ['Vá', 'Va'], ...style === 'creatrio' ? [] : [['Vã', 'Va']]]) /* the accent ~ of Creatrio, the wave of its E, is as wide as the letter, so nothing goes under the arm of V */ expect(k(with_), `${style}: ${with_} beside ${plain}`).toBeLessThanOrEqual(Math.min(0, k(plain) / 3)); }
});
}
