// The slider Serifs grows from nothing: a hint, half serifs, full ones, huge ones. No step may jump, but for the forms that turn at FORMS_AT.
import { expect, test } from 'vitest';
import { build } from '../font/build.ts';
import { noKerning } from '../font/near.ts';
import { letter } from './bends.ts';
import { GLYPHS } from './glyphs.ts';
import { darkest, look } from './hold.ts';
import { draw, plan } from './letters.ts';
import { MINE_1 } from './mine.ts';
import { FORMS_AT, lengthAt } from './serifs.ts';
import { ALL, ends, START, values } from './sliders.ts';
import type { Contour, Point, Setting } from './types.ts';
import { area, union } from './union.ts';

const at = (serifs: number, more: Partial<Setting> = {}) => plan(values({ ...START, ...more, serifs })), PLAIN = [...GLYPHS].filter(c => c.normalize('NFD').length === 1), WAY = Array.from({ length: 101 }, (_, p) => p);
const points = (cs: Contour[]) => cs.flatMap(c => [[c.x, c.y], ...c.segs.map(s => s.slice(-2))]) as Point[];
// the line round a letter, without its overlaps, as short straight pieces
const rings = (cs: Contour[]) => cs.map(c => { const P: Point[] = [[c.x, c.y]]; let [x, y] = P[0]; for (const s of c.segs) { if (s[0] === 'L') P.push([s[1], s[2]]); else for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; P.push([u ** 3 * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t ** 3 * s[5], u ** 3 * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t ** 3 * s[6]]); } [x, y] = s.slice(-2) as Point; } return P; });
const far = (A: Point[][], B: Point[][]) => { let most = 0; for (const p of A.flat()) { let d = 1e9; for (const Q of B) for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], x = b[0] - a[0], y = b[1] - a[1], e = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); d = Math.min(d, Math.hypot(a[0] + x * e - p[0], a[1] + y * e - p[1])); } most = Math.max(most, d); } return most; };
/** How far the line round a letter moves in the largest step, in units, and where. The steps to FORMS_AT count only when `turn` is set. */
function largest(c: string, more: Partial<Setting> = {}, turn = false) {
  let was: Point[][] | null = null, most = [0, 0]; for (const p of WAY) { const cs = letter(c, at(p, more)).contours, now = rings(union(cs) ?? cs); if (was && (turn || p !== FORMS_AT)) { const d = Math.max(far(was, now), far(now, was)); if (d > most[0]) most = [d, p]; } was = now; } return { units: most[0], at: most[1] };
}
// how far the foot goes out at the left and at the right of the stem of I, and how thick its end is
const foot = (p: number) => { const g = at(p), P = points(letter('I', g).contours).filter(q => q[1] < g.cap / 2), x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), end = P.filter(q => q[0] > x1 - 0.01).map(q => q[1]); return { left: -x0 / g.Vc, right: (x1 - g.Vc) / g.Vc, thick: (Math.max(...end) - Math.min(...end)) / g.Vc }; };

test('at 1 nobody sees a serif yet, and at 5, 10, 20, 50, 100 it is a hint, a flare, half a serif, a full one, a huge one', () => {
  const one = foot(1); expect(one.left).toBeLessThan(0.03); expect(one.right).toBeLessThan(0.03); expect(one.thick).toBeLessThan(0.01);
  const g = at(1), P = points(letter('n', g).contours).filter(q => q[1] < 250); expect(-Math.min(...P.map(q => q[0])) / g.V).toBeLessThan(0.03);
  const right = [5, 10, 20, 50, 100].map(p => foot(p).right), low = [0.05, 0.15, 0.4, 1, 2.2], high = [0.2, 0.4, 0.75, 1.7, 3.6]; right.forEach((v, i) => { expect(v).toBeGreaterThan(low[i]); expect(v).toBeLessThan(high[i]); });
  expect(foot(10).thick).toBeLessThan(0.15); expect(foot(20).left / foot(20).right, 'half a serif: the foot goes to the right first').toBeLessThan(0.65); expect(foot(50).left / foot(50).right).toBeGreaterThan(0.85);
});

test('each place of the slider gives a longer serif than the one before, in the lightest and in the blackest letters', () => {
  for (const V of [16, 40, 84, 130, 230]) for (const p of WAY.slice(1)) expect(lengthAt(p, V), `${p}, a stem of ${V}`).toBeGreaterThan(lengthAt(p - 1, V));
  for (const more of [{}, { weight: 0 }, { weight: 137 }, { curve: 0, thick: -40 }]) { const seen = new Set(WAY.map(p => JSON.stringify(letter('n', at(p, more)).contours))); expect(seen.size, JSON.stringify(more)).toBe(101); }
});

test('Serif thickness and Serif curve still do their work at a hint and at a full serif', () => {
  for (const p of [5, 20, 60]) for (const [k, a, b] of [['thick', 10, 90], ['curve', 0, 90]] as const) expect(letter('I', at(p, { [k]: a })).contours, `${k} at ${p}`).not.toEqual(letter('I', at(p, { [k]: b })).contours);
});

// 114 letters at 101 places in six settings are 69,000 drawings: one test of its own for each setting, or a slow runner needs more than the 5 seconds that a test has (FN-27)
const count = (cs: Contour[]) => cs.reduce((n, c) => n + 1 + c.segs.length, 0);
test.each([{}, { contrast: 70 }, { weight: 95, contrast: 35 }, { weight: 15, curve: 0 }, { a: 100, width: 0, curve: 30 }, { shape: 0, g: 100 }] as Partial<Setting>[])('a letter has the same number of points at each place of Serifs, from 0 on, but for the forms that turn at one place: %j', more => {
  const turns = new Set<string>(), jumps: string[] = [], G = WAY.map(p => at(p, more)); for (const c of PLAIN) { let was = -1; for (const p of WAY) { const n = count(draw(c, G[p]).contours); if (was >= 0 && n !== was) { if (p === FORMS_AT) turns.add(c); else jumps.push(`${c} at ${p}: ${was} to ${n}`); } was = n; } }
  expect(jumps).toEqual([]); expect([...turns].filter(c => !'gKkRQy,;‘’“”‚'.includes(c))).toEqual([]);
});

// The larger numbers have a reason: the inner serifs of slanted letters and of w go while the letter gets wider, 1 grows at both sides of its stem, f and j change a cut end into a drop
test('from 0 to 100 no step makes a jump', () => {
  for (const c of 'Inhlidr') { const { units, at } = largest(c); expect(units, `${c} at ${at}`).toBeLessThan(3.4); }
  for (const [more, chars, most] of [[{}, 'abcCDEGHSuvwAKM1', 7], [{ weight: 95, contrast: 35 }, 'hijuvwyE', 9], [{ contrast: 70 }, 'afjryscS6', 7.5]] as [Partial<Setting>, string, number][]) for (const c of chars) { const { units, at } = largest(c, more); expect(units, `${c} at ${at}, ${JSON.stringify(more)}`).toBeLessThan(most); }
}, 60_000);

test('the first step turns no form, and no slider turns g: without a choice it has one storey, and a chosen form stays', () => {
  for (const c of 'gKkRQy1G&ab') for (const more of [{}, { contrast: 70 }, { shape: 0 }]) { const [A, B] = [0, 1].map(p => { const cs = letter(c, at(p, more)).contours; return rings(union(cs) ?? cs); }); expect(Math.max(far(A, B), far(B, A)), `${c} ${JSON.stringify(more)}`).toBeLessThan(4); }
  for (const [k] of ALL) for (const v of [...ends(k), 34, 35, 50]) for (const [g, form] of [[START.g, 0], [null, 0], [0, 0], [100, 100]] as const) for (const serifs of [0, 34, 35, 100]) expect(values({ ...START, serifs, [k]: v, g }).gForm, `${k} ${v}, Serifs ${serifs}, g ${g}`).toBe(form / 100);
});

test('the setting of Pedro has no serifs, and its font is the one of letters 10c, byte for byte but for the table of the kerning', async () => {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', noKerning(build(MINE_1)))); expect(MINE_1.serifs).toBe(0); expect([...sum].map(b => b.toString(16).padStart(2, '0')).join('')).toBe('1b9154510fefa4729dd5cb88c356662707267ce741a9d8818492f43b332d5dc2');
});

test('on the way from a hint to a full serif the darkest letters keep their whites too', () => {
  for (const [i, s] of [...darkest()].filter(s => s.serifs).entries()) expect(look([{ ...s, serifs: [4, 14, 24, 34, 44][i % 5] }], PLAIN.join(''), true).bad.filter(b => !b.startsWith('&: its outlines do not go together'))).toEqual([]); // the & of the blackest letters: its overlaps stay without serifs too, in letters 10c as today
}, 30_000);

test('at each second place from a hint to a full serif a letter stays in one piece, with no speck at its ends: the lightest, the blackest, the thinnest strokes', () => {
  const bad: string[] = [];
  for (const more of [{ weight: 0 }, { weight: 10, contrast: 60 }, { contrast: 100 }, { weight: 20, contrast: 90 }, { contrast: 70 }, { weight: 130 }, { weight: 137 }] as Partial<Setting>[]) for (let p = 9; p < 50; p += 2) {
    const s = { ...START, ...more, serifs: p }; bad.push(...look([s], 'acsSCGfry1', true).bad); for (const c of 'acsSCG') if ((union(letter(c, plan(values(s))).contours) ?? []).some(k => Math.abs(area(k)) < 60)) bad.push(`${c}: a speck at ${JSON.stringify(s)}`);
  }
  expect(bad).toEqual([]);
}, 60_000);

test('the euro sign of a narrow letter that is nearly closed: its bars stop before the two ends, with and without serifs', () => {
  const s: Setting = { ...START, weight: 60, width: 2, contrast: 12, shape: 73, corners: 66, print: 92, g: 100, thick: 63, curve: 71, ap: 15, xh: 85, asc: 61, desc: 74, cap: 38, capw: 86, trap: 76, point: 100, cut: 41 };
  expect(look([0, 1, 6, 10, 20, 50].map(serifs => ({ ...s, serifs })), '€', true).bad).toEqual([]);
});
