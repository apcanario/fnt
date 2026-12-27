// Spacing and kerning: what is in the file, how near two letters come, and the styles of Shape.
import { beforeAll, expect, test } from 'vitest';
import { rng } from '../../engines/random.js';
import { MINE_1 } from '../engine/mine.ts';
import { load } from '../engine/shape.ts';
import { ALL, ends, inside, START } from '../engine/sliders.ts';
import { STYLES, type DrawnName } from '../engine/styles.ts';
import { TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';
import { build, place } from './build.ts';
import { groups, OFF, type Kern } from './groups.ts';
import { whites } from './near.ts';
import { FINE } from './ttf.ts';

const NAMES = Object.keys(STYLES) as DrawnName[], styled = (style: DrawnName, more: Partial<Setting> = {}): Setting => ({ ...START, style, much: 100, ...more });
beforeAll(async () => { await Promise.all(NAMES.map(load)); });

/** Reads the kerning back from the bytes of a font, as a text program does: [parts of the table, the kerning of a pair of characters]. */
function read(f: Uint8Array) {
  const d = new DataView(f.buffer, f.byteOffset), u = (p: number) => d.getUint16(p), table = (tag: string) => { for (let i = 0; i < u(4); i++) { const p = 12 + 16 * i; if (String.fromCharCode(...f.subarray(p, p + 4)) === tag) return d.getUint32(p + 8); } throw new Error(tag); };
  const cmap = table('cmap') + 20, n = u(cmap + 6) / 2, glyph = (c: string) => { const v = c.charCodeAt(0); for (let i = 0; i < n; i++) if (v <= u(cmap + 14 + 2 * i)) return v + u(cmap + 16 + 2 * n + 2 * i) & 65535 ? v + u(cmap + 16 + 4 * n + 2 * i) & 65535 : 0; return 0; };
  const gpos = table('GPOS'), look = gpos + u(gpos + 8), lookup = look + u(look + 2), parts = Array.from({ length: u(lookup + 4) }, (_, i) => { const p = lookup + u(lookup + 6 + 2 * i); expect([u(p), u(p + 2)]).toEqual([1, 2]); return p + d.getUint32(p + 4); });
  const classOf = (p: number, g: number) => { expect(u(p)).toBe(2); for (let i = 0; i < u(p + 2); i++) if (g >= u(p + 4 + 6 * i) && g <= u(p + 6 + 6 * i)) return u(p + 8 + 6 * i); return 0; };
  return { parts: parts.map(p => u(p)), kern: (a: string, b: string) => { const g = glyph(a), h = glyph(b); for (const p of parts) { const cover = p + u(p + 2); if (!Array.from({ length: u(cover + 2) }, (_, i) => u(cover + 4 + 2 * i)).includes(g)) continue; expect(u(p)).toBe(2); return d.getInt16(p + 16 + 2 * (classOf(p + u(p + 8), g) * u(p + 14) + classOf(p + u(p + 10), h))) / FINE; } return 0; } };
}

test('the kerning in the file is in groups: each pair is at most 2 units off the rule, and never nearer than 14', () => {
  for (const s of [START, TESTS[4], MINE_1, styled('track'), styled('creatrio', { much: 60 })]) {
    const { parts, kern } = read(build(s, { outlines: cs => [cs.length ? [0, 0, 1, 0, 10, 1, 10, 0, 1] : []].filter(q => q.length) })), all = new Map<string, number>(), of = (a: string, b: string) => { let k = all.get(a + b); if (k === undefined) all.set(a + b, k = kern(a, b)); return k; };
    const { list, rule, white } = whites(s, {}, of), bad: string[] = []; expect(parts, 'groups, and not one pair after the other').toEqual(parts.map(() => 2));
    const every = (l: string[], step: number) => l.filter((_, i) => i % step === 0); // to read all 45,000 pairs back takes long: each letter and sign before each third one
    for (const a of list) for (const b of every(list, 3)) { const k = of(a, b), off = Math.abs(k - (rule.get(a + b) ?? 0)); if (off > OFF / FINE + 0.5 / FINE) bad.push(`${a}${b} off by ${off}`); if (white(a, b) < (a === 'f' && 'bhkl'.includes(b) ? -40 : 14)) bad.push(`${a}${b} ${white(a, b)}`); }
    expect(bad).toEqual([]); expect(rule.size).toBeGreaterThan(1000);
  }
}, 30_000);

test('groups: no pair is lost, for any numbers, and a large table stays readable', () => {
  const r = rng(7), kern: Kern[] = []; for (let a = 1; a <= 300; a++) for (let b = 1; b <= 300; b++) { const v = Math.round((a % 90) * (b % 80) / 60 - 60 + r.next() * 3); if (v) kern.push([a, b, v]); }
  const { first, second, value } = groups(kern), row = new Map(first.flatMap((l, i) => l.map(g => [g, i]))), col = new Map(second.flatMap((l, i) => l.map(g => [g, i])));
  for (const [a, b, v] of kern) if (Math.abs(value[row.get(a)!][col.get(b)!] - v) > OFF) throw new Error(`${a} ${b}`);
  expect(first.length).toBeLessThan(150); expect(first.flat().length).toBe(300); expect(new Set(first.flat()).size).toBe(300);
});

test('stems between serifs stand in one rhythm: a u beside a stem is as far as an n', () => {
  for (const s of [{ ...START, serifs: 40 }, { ...START, serifs: 70 }, TESTS[2], TESTS[4], ...[[40, 43], [40, 80], [50, 110], [70, 60], [70, 130], [100, 35]].map(([serifs, weight]) => ({ ...TESTS[5], serifs, weight }))]) {
    const { mean, rule } = (w => ({ mean: (a: string, b: string) => w.mean(a, b, 220, 300), rule: w.rule }))(whites(s, { chars: 'nmuhip' })), n = mean('n', 'n');
    const most = s.weight === START.weight && s.contrast === START.contrast ? 0.12 : 0.08; // sans proportions with serifs: the sides of u and p stand a little nearer, with no kerning
    for (const p of ['mu', 'nu', 'hu', 'iu', 'np', 'ni']) { expect(Math.abs(mean(p[0], p[1]) / n - 1), `${p} beside nn, at ${JSON.stringify(s)}`).toBeLessThan(most); expect(rule.get(p) ?? 0, `${p}: no kerning between two stems`).toBe(0); }
  }
});

test('random settings: no two characters nearer than 14 units, the hook of f apart', () => {
  const r = rng(3), near: string[] = [];
  for (let i = 0; i < 14; i++) {
    const s: Setting = { ...START }; for (const [k] of ALL) { const [lo, hi] = ends(k); s[k] = lo + (hi - lo) * r.next(); } s.spacing = START.spacing + (inside('spacing', 100) - START.spacing) * r.next(); s.a = r.next() < 0.5 ? 0 : 100; s.g = r.next() < 0.5 ? 0 : 100;
    const { list, white } = whites(s); for (const a of list) for (const b of list) if (!(a === 'f' && 'bhkl'.includes(b)) && white(a, b) < 14) near.push(`${a}${b} ${white(a, b).toFixed(1)} at ${i}`);
  }
  // the largest bowls, whose curves go far out of a few straight lines
  for (const s of [{ ...START, weight: 137, width: 160, cap: 150 }, { ...START, weight: 137, width: 160, cap: 150, xh: -25 }]) { const { list, white } = whites(s); for (const a of list) for (const b of list) if (!(a === 'f' && 'bhkl'.includes(b)) && white(a, b) < 14) near.push(`${a}${b} ${white(a, b).toFixed(1)}, the largest`); }
  expect(near).toEqual([]);
}, 30_000);

// ---- the styles ----
test('each style has kerning: the white of the hard pairs closes, and straight stems keep theirs', () => {
  for (const style of NAMES) {
    const { rule } = whites(styled(style), { chars: 'AVToaLrjfnHPu.,(' }), k = (p: string) => rule.get(p) ?? 0;
    for (const p of ['To', 'P.', 'r.']) expect(k(p), `${style} ${p}`).toBeLessThan(-5);
    for (const p of ['nn', 'HH', 'un']) expect(Math.abs(k(p)), `${style} ${p}`).toBeLessThan(6);
  }
  for (const style of ['pen', 'roman', 'circle', 'roadsign', 'screen', 'cassiopeia'] as const) { const { rule } = whites(styled(style), { chars: 'AV' }); for (const p of ['AV', 'VA']) expect(rule.get(p), `${style} ${p}`).toBeLessThan(-20); }
});

test('no two letters of a style come too near, at each end of Weight and on the way; at the lowest Spacing they do not touch', () => {
  const near: string[] = [], [low, high] = ends('weight');
  NAMES.forEach((style, i) => { for (const [weight, much, spacing, least] of [[START.weight, 100, START.spacing, 14], [i % 2 ? low : high, 60, START.spacing, 14], [i % 2 ? high : low, 100, inside('spacing', 0), 4]]) {
    const chars = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?()&'].filter(c => least === 14 || style !== 'creatrio' && style !== 'cassiopeia' || /[A-Za-z]/.test(c)).join(''), { list, white } = whites({ ...START, style, weight, much, spacing }, { chars });
    for (const a of list) for (const b of list) if (white(a, b) < least) near.push(`${style} ${a}${b} ${white(a, b).toFixed(1)} at weight ${weight}, intensity ${much}, spacing ${spacing}`);
  } });
  expect(near).toEqual([]);
}, 30_000);

test('Old print moves the edge of a letter out: with it too no two letters of a style come nearer than 14 units', () => {
  const near: string[] = [], extreme: Partial<Setting> = { much: 17, serifs: 100, width: 20 };
  NAMES.forEach((style, i) => { for (const more of [{ print: 100 }, ...i % 5 ? [] : [{ ...extreme, print: 100 }, { print: 70, spacing: START.spacing, weight: 137 }]]) { const { list, white } = whites(styled(style, more)); for (const a of list) for (const b of list) if (!(a === 'f' && 'bhkl'.includes(b)) && white(a, b) < 14) near.push(`${style} ${a}${b} ${white(a, b).toFixed(1)} at ${JSON.stringify(more)}`); } });
  expect(near).toEqual([]);
}, 30_000);

test('a character with no drawing stands as near as the letters of the style, and a letter keeps the width it was drawn with', () => {
  for (const style of NAMES) { const { M, mean } = whites(styled(style), { chars: 'nñ' }), n = mean('n', 'n', 100, 380), far = mean('ñ', 'ñ', 100, 380); expect(M.n.lsb).toBeCloseTo(0, 6); if (style !== 'bell' && style !== 'halves') /* their n has no edge at some of these heights, or only a hair */ expect(Math.abs(far - n), `${style}: ${far} and ${n}`).toBeLessThan(42); }
});

test('with a style too, the pairs of a text alone get the same kerning as all pairs together', () => {
  for (const s of [styled('cassiopeia'), styled('kites', { much: 60 }), styled('roman', { much: 40, deco: { forms: { A: 'closed' }, two: false } } as Partial<Setting>)]) {
    const only = ['To', 'AV', 'r.', 'nj', 'é.', 'Aé'], few = place(s, { chars: 'ToAVr.njé', only }).pairs, all = place(s).pairs.filter(([a, b]) => only.includes(a + b)); const text = (p: typeof few) => p.map(([a, b, k]) => `${a}${b} ${k}`).sort();
    expect(few.length).toBeGreaterThan(2); expect(text(few)).toEqual(text(all));
  }
});

test('Intensity takes the kerning along: from the one of the base letters to the one of the style, with no step at its low end', () => {
  const at = (s: Setting) => new Map(place(s, { chars: 'ToAVLr.n' }).pairs.map(([a, b, k]) => [a + b, k])), base = at(START), one = at(styled('pen', { much: 1 }));
  for (const [p, k] of base) expect(Math.abs((one.get(p) ?? 0) - k), p).toBeLessThan(4);
});
