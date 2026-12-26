import { expect, test } from 'vitest';
import CASSIOPEIA from '../../docs/shape/cassiopeia.json' with { type: 'json' };
import CREATRIO from '../../docs/shape/creatrio.json' with { type: 'json' };
import { build, place } from '../font/build.ts';
import { holds } from './hold.ts';
import { MINE_1 } from './mine.ts';
import { choose, drawings, faded, intensityOf, JUMP, load, rounded, stemOf, stemOnTheWay, styled, weightEnds } from './shape.ts';
import { SHAPES, STYLES, type DrawnName } from './styles.ts';
import { plan } from './letters.ts';
import { inside, START, values } from './sliders.ts';
import { TESTS } from './tests.ts';
import type { Contour, Setting } from './types.ts';
import { area, union } from './union.ts';

const NAMES = ['creatrio', 'cassiopeia'] as const, LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'], has = (style: DrawnName) => style === 'cassiopeia' ? [...LETTERS, ...'0123456789'] : LETTERS;
await Promise.all(NAMES.map(load));
const hash = async (b: Uint8Array<ArrayBuffer>) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join('');

// The fonts of letters 10d, made on main before Shape had styles: the start, Test 1 to 6, Mine 1. A later version of the letters makes new ones, on its main before the change.
const BEFORE = ['e98dad14735525ef', '7b7ca2e52b5e3c6a', '31ad0959ce72bdea', '86a8c5f07582b2d0', '260762f60b44a1c7', 'ff30aef92352ac71', '2f00c84f7b614320', '5ebb36faf5f2cba3'];
test('with Shape at None each font is the same as before, byte for byte, and so is a style at Intensity 0', async () => {
  const all = [START, ...TESTS, MINE_1]; expect(await Promise.all(all.map(s => hash(build(s))))).toEqual(BEFORE);
  expect(await hash(build({ ...START, much: 60 })), 'an Intensity that waits').toBe(BEFORE[0]); for (const style of NAMES) expect(await hash(build({ ...MINE_1, style, much: 0 })), style).toBe(BEFORE[7]);
}, 60_000);

// the points of a path, or of outlines, as a sorted list: where an outline begins, which way it turns and how a curve is written do not count
const places = (cs: Contour[], k = 1) => [...new Set(cs.flatMap(c => [[c.x, c.y], ...c.segs.map(s => s.slice(-2) as number[])]).map(p => p.map(v => (Math.round(v / k * 10) / 10 + 0).toFixed(1)).join()))].sort();
const written = (d: string) => [...new Set([...d.matchAll(/[MLCQ]([^MLCQZ]*)/g)].map(m => m[1].match(/-?[\d.]+/g)!.slice(-2).map(v => (Number(v) + 0).toFixed(1)).join()))].sort();
const SECOND = 'abegimorstu'; // the forms of Cassiopeia with dots and rings are its small letters
test('at Intensity 100 and the normal weight each letter is the approved drawing, with its advance', () => {
  for (const style of NAMES) {
    const { M, g } = place({ ...START, style, much: 100 }), approved: Record<string, { d: string; adv: number }> = style === 'creatrio' ? CREATRIO.glyphs.Regular : CASSIOPEIA.glyphs.Black;
    for (const c of has(style)) { const { d, adv } = approved[style === 'cassiopeia' && SECOND.includes(c) ? c + '2' : c], bridge = style === 'creatrio' && c === 'o' ? ['121.7,176.0', '43.9,176.0'] : []; /* its two outlines were one, over a bridge with no width */ expect(places(M[c].contours, g.em), `${style} ${c}`).toEqual(written(d).filter(p => !bridge.includes(p))); expect(M[c].adv / g.em, `${style} ${c}, advance`).toBeCloseTo(adv, 6); expect(M[c].lsb).toBeCloseTo(0, 6); }
  }
  const thin = STYLES.cassiopeia.strokes[1]; for (const c of has('cassiopeia')) expect(places(styled('cassiopeia', c, thin)!.contours), `Hairline ${c}`).toEqual(written((CASSIOPEIA.glyphs.Hairline as Record<string, { d: string }>)[SECOND.includes(c) ? c + '2' : c].d));
});

// a letter that changes at JUMP is the drawing from there on, only its stem still moves with the ones that grow; before, it is the base letter
const changesAt = (style: DrawnName, s: Setting = START) => { const at = (much: number) => place({ ...s, style, much }), before = at(JUMP - 1), next = at(JUMP), f = faded({ ...s, style, much: JUMP }), stem = stemOnTheWay(f, stemOf(style, s.weight)), outline = (p: typeof next, c: string) => places(p.M[c].contours, p.g.em).join(); return has(style).filter(c => outline(next, c) === places(styled(style, c, stem)!.contours).join() && outline(before, c) !== outline(next, c)); };
test('the letters that cannot grow change at one place, and all others grow', () => {
  expect(changesAt('creatrio').join('')).toBe('AEFMl'); expect(changesAt('cassiopeia').join('')).toBe('AEFKabeklmors03479');
  expect(changesAt('creatrio', { ...START, g: 100 }).join(''), 'g has one storey from there on, so it grows').toBe('AEFMl');
});

// how far the points of one drawing are from the edge of the other one, at most
const edge = (cs: Contour[]) => cs.flatMap(c => { let x = c.x, y = c.y; return c.segs.flatMap(s => { const P: number[][] = []; const n = Math.ceil(Math.hypot((s.at(-2) as number) - x, (s.at(-1) as number) - y) / 6) + 6; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push(s[0] === 'L' ? [x + (s[1] - x) * t, y + (s[2] - y) * t] : [u ** 3 * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5], u ** 3 * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t ** 3 * s[6]]); } [x, y] = s.slice(-2) as number[]; return P; }); });
const apart = (a: Contour[], b: Contour[]) => { const E = edge(b); return Math.max(...edge(a).map(p => { let m = 1e9; for (const q of E) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) m = d; } return Math.sqrt(m); })); };
test('Intensity can be seen: each quarter of it moves the growing letters, and one step moves no edge far', () => {
  for (const style of NAMES) {
    const Q = [0, 25, 50, 75, 100].map(much => place({ ...START, style, much }).M), grown = has(style).filter(c => !STYLES[style].jump.includes(c));
    for (let i = 1; i < 5; i++) { const moved = grown.filter(c => apart(Q[i][c].contours, Q[i - 1][c].contours) > 3); expect(moved.length / grown.length, `${style}, quarter ${i}`).toBeGreaterThan(0.9); }
    for (const from of [30, 70, 99]) { const [a, b] = [from, from + 1].map(much => place({ ...START, style, much }).M), far = grown.map(c => `${c} ${Math.round(apart(b[c].contours, a[c].contours))}`).filter(t => Number(t.slice(2)) > 16); expect(far, `${style}, ${from} to ${from + 1}`).toEqual([]); }
  }
}, 60_000);

test('each letter holds together: its parts and whites, at each weight and on the way', () => {
  const bad: string[] = [];
  for (const style of NAMES) for (const weight of [0, 12, START.weight, 60, 100].map(v => v === START.weight ? v : inside('weight', v))) for (const much of [30, 60, 100]) {
    const { M, g } = place({ ...START, weight, style, much });
    for (const c of has(style)) {
      if (much < JUMP && STYLES[style].jump.includes(c)) continue; const { contours } = M[c], count = (cs: Contour[], hole: boolean) => cs.filter(q => area(q) < 0 === hole).length, [parts, holes] = [count(contours, false), count(contours, true)], D = drawings(style, c)!.map(d => d.contours), H = D.map(d => count(d, true)); // the dots of Black are rings in Hairline, so the whites are those of one of the two
      if (parts !== count(D[0], false) || holes < Math.min(...H) && much === 100 || holes > Math.max(...H)) bad.push(`${style} ${c} at weight ${weight}, intensity ${much}: ${parts} parts and ${holes} holes`);
      const { why } = holds(c, { contours, width: 0 }, { ...g, trapT: 0, round: 0, wear: 0 }, parts, holes, true); if (why.length) bad.push(`${style} ${c} at weight ${weight}, intensity ${much}: ${why.join(', ')}`);
    }
  }
  expect(bad).toEqual([]);
}, 120_000);

test('on the way no letter gets a lump: it has at most a fifth more ink than at its darker end', () => {
  const bad: string[] = [], ink = (cs: Contour[]) => (union(cs) ?? cs).reduce((t, c) => t + area(c), 0);
  for (const style of NAMES) for (const weight of [0, 15, START.weight]) { const L = has(style).filter(c => !STYLES[style].jump.includes(c)), I = [1, 30, 60, 80, 100].map(much => { const { M, g } = place({ ...START, weight, style, much }, { chars: L.join('') }); return L.map(c => ink(M[c].contours) / g.em ** 2); }); L.forEach((c, i) => { const more = Math.max(I[1][i], I[2][i], I[3][i]) / Math.max(I[0][i], I[4][i]); if (more > 1.2) bad.push(`${style} ${c} at weight ${weight}: ${more.toFixed(2)}`); }); }
  expect(bad).toEqual([]);
}, 60_000);

test('at Intensity 100 a character with no drawing has the stem of the style', () => {
  for (const style of NAMES) for (const weight of [0, 15, START.weight, 80, 137]) { const { g } = place({ ...START, weight, style, much: 100 }, { chars: 'n' }), stem = stemOf(style, weight) * g.em; expect(Math.abs(g.V / stem - 1), `${style} at ${weight}: ${g.V} and ${stem}`).toBeLessThan(0.02); }
});

test('Weight goes from a hairline to the thickest stem of the style, and the letters stay on their lines', () => {
  for (const style of NAMES) {
    const { strokes, least, most } = STYLES[style], [thin, thick] = weightEnds(style); expect(stemOf(style, START.weight)).toBeCloseTo(strokes[0], 9); expect([thin, thick].map(w => Math.round(stemOf(style, w) * 100) / 100)).toEqual([least, most]); expect([0, 137].map(w => stemOf(style, w))).toEqual([least, most]);
    for (const w of [0, 20, 50]) { const { contours } = styled(style, 'I', stemOf(style, w))!, X = contours.flatMap(c => edge([c]).map(p => p[0])), Y = contours.flatMap(c => edge([c]).map(p => p[1] + 0)); expect(Math.max(...X) - Math.min(...X), `${style}, I at ${w}`).toBeCloseTo(stemOf(style, w), 0); for (const [is, line] of [[Math.min(...Y), 0], [Math.max(...Y), STYLES[style].cap]]) expect(Math.abs(is - line), `${style}, the lines of I at ${w}`).toBeLessThan(2); }
  }
});

test('at Intensity 100 the resting sliders move nothing, and those that stay live do', () => {
  const chars = 'HamburgRS29é.', of = (s: Setting) => JSON.stringify(place(s, { chars }).M);
  for (const style of NAMES) { const s: Setting = { ...START, style, much: 100 }, was = of(s);
    for (const o of [{ width: 80 }, { contrast: 60 }, { serifs: 50 }, { shape: 0 }, { bends: 50 }, { xh: 80 }, { cap: 20 }, { ap: 90 }, { a: 100 }, { g: 100 }, { trap: 80 }, { thick: 90 }, { point: 60 }]) expect(of({ ...s, ...o }), `${style}, ${Object.keys(o)}`).toBe(was);
    for (const o of [{ weight: 10 }, { corners: 60 }, { print: 80 }, { spacing: 80 }]) expect(of({ ...s, ...o }), `${style}, ${Object.keys(o)}`).not.toBe(was); }
});

test('a character with no drawing is the base letter, a decorative form stays, and mixed letters take the capitals of the style', () => {
  const s: Setting = { ...START, style: 'cassiopeia', much: 100 }, { M, pairs } = place(s); for (const c of 'é&?.€') expect(M[c].contours.length, c).toBeGreaterThan(0); expect(pairs.filter(([a, b]) => has('cassiopeia').includes(a) || has('cassiopeia').includes(b))).toEqual([]);
  const deco = place({ ...s, deco: { forms: { O: 'slash' }, two: true } }, { chars: 'OoHh' }).M; expect(deco.o.contours).toEqual(M.O.contours); expect(deco.h.contours).toEqual(M.H.contours); expect(deco.O.contours).not.toEqual(M.O.contours);
});

test('the lowest Spacing lets no two letters run into each other', () => {
  for (const style of NAMES) { const { M } = place({ ...START, style, much: 100, spacing: inside('spacing', 0) }); for (const c of has(style)) { const X = edge(M[c].contours).map(p => p[0] + M[c].lsb); expect(Math.min(...X), `${style} ${c}`).toBeGreaterThan(0); expect(M[c].adv - Math.max(...X), `${style} ${c}`).toBeGreaterThan(0); } }
});

test('who chooses a style at Intensity 0 gets an Intensity that shows it; a chosen one stays', () => {
  const s: Setting = { ...START }; choose(s, 'creatrio'); expect([s.style, s.much, intensityOf(s)]).toEqual(['creatrio', 60, 60]); s.much = 30; choose(s, 'cassiopeia'); expect(s.much).toBe(30); choose(s, undefined); expect([s.style, intensityOf(s), s.much]).toEqual([undefined, 0, 30]); s.much = 0; choose(s, 'cassiopeia'); expect(s.much).toBe(60); s.much = 19; choose(s, 'creatrio'); expect(s.much, 'too low to see a style').toBe(60); choose(s, 'round'); expect([s.style, s.much, s.shape]).toEqual(['round', 60, 50]);
  expect(SHAPES).toEqual([undefined, 'round', 'creatrio', 'cassiopeia']);
});

test('Round is the old slider Shape: a kept setting from circles (0) to 50 draws the same font', async () => {
  for (let shape = 0; shape < 50; shape++) for (const s of [START, MINE_1]) { const old: Setting = { ...s, shape }, now = rounded(old); expect([now.style, now.shape, now.much]).toEqual(['round', 50, 100 - 2 * shape]); expect(plan(values(faded(now))), `shape ${shape}`).toEqual(plan(values(old))); }
  for (const s of [MINE_1, { ...START, shape: 0 }, { ...START, shape: 49, serifs: 40 }]) expect(await hash(build(rounded(s))), `shape ${s.shape}`).toBe(await hash(build(s)));
  const even: Setting = { ...START, shape: 80 }; expect(rounded(even), 'over 50 the number stays').toBe(even); const drawn: Setting = { ...START, shape: 24, style: 'creatrio', much: 60 }; expect(rounded(drawn)).toBe(drawn);
}, 60_000);
