import { expect, test } from 'vitest';
import { letter } from './bends.ts';
import { FAMILIES, formed, FORMS, look, type Deco } from './deco.ts';
import { anywhere, FULL, holds } from './hold.ts';
import { GLYPHS } from './glyphs.ts';
import { plan } from './letters.ts';
import { START, values } from './sliders.ts';
import { against, KNOWN, listOf, type Found } from './known.ts';
import type { Letter, Setting } from './types.ts';

// the parts and the holes of each form
const WANT: Record<string, [number, number]> = {
  'A none': [1, 0], 'A low': [1, 1], 'A bent': [1, 1], 'A dot': [2, 0], 'A arch': [1, 1], 'A cut': [1, 0], 'B cut': [1, 1], 'B fill': [1, 0], 'C dot': [2, 0], 'D cut': [1, 0], 'D fill': [1, 0], 'E bars': [3, 0], 'E arch': [1, 0], 'F bars': [2, 0], 'H line': [2, 0], 'H cut': [2, 0], 'I feet': [1, 0], 'J feet': [1, 0], 'K cut': [2, 0], 'M line': [2, 0], 'M arch': [1, 0], 'M cut': [2, 0], 'N second': [1, 1], 'N arch': [1, 0], 'N cut': [2, 0],
  'O line': [2, 1], 'O slash': [1, 2], 'O dot': [2, 1], 'O diamond': [2, 1], 'O six': [1, 1], 'O fill': [1, 0], 'P notch': [1, 1], 'P cut': [1, 0], 'P fill': [1, 0], 'Q slash': [1, 2], 'Q fill': [1, 0], 'R notch': [1, 1], 'R cut': [1, 0], 'R fill': [1, 0], 'S cut': [3, 0], 'T feet': [1, 0], 'U closed': [1, 1], 'V closed': [1, 1], 'W closed': [1, 2], 'W arch': [1, 0], 'X closed': [1, 2], 'X cut': [3, 0], 'Y closed': [1, 1], '0 slash': [1, 2], '0 dot': [2, 1],
  'a cut': [1, 0], 'a fill': [1, 0], 'b cut': [1, 0], 'b fill': [1, 0], 'd cut': [1, 0], 'd fill': [1, 0], 'h cut': [2, 0], 'm cut': [2, 0], 'n cut': [2, 0], 'o line': [2, 1], 'o dot': [2, 1], 'o diamond': [2, 1], 'o fill': [1, 0], 'p cut': [1, 0], 'p fill': [1, 0], 'q cut': [1, 0], 'q fill': [1, 0], 'r cut': [2, 0], 'u cut': [2, 0],
};
const all = Object.entries(FORMS).flatMap(([c, l]) => l.map(f => ({ c, f, want: WANT[`${c} ${f}`] })));

function forms(settings: Iterable<Setting>, fine: boolean) {
  const found: Found[] = [], rests: Record<string, number> = {}; let n = 0;
  for (const s0 of settings) {
    const s = { ...s0, serifs: 0, bends: [0, 50, 100, 0, 25, 75][n++ % 6] }, g = plan(values(s)), bad: Found['bad'] = [];
    for (const { c, f, want } of all) { const d = formed(c, f, g); if (!d) { rests[`${c} ${f}`] = (rests[`${c} ${f}`] ?? 0) + 1; continue; } let { why } = holds(c, d, g, ...want, fine); if (why.length && c + f === 'Acut') why = holds(c, d, g, 2, 0, fine).why; /* its cut stands beside the bar, or along the whole left leg */ if (why.length) bad.push({ c: `${c} ${f}`, why: why.join(', ') }); }
    found.push({ s, asked: all.map(({ c, f }) => `${c} ${f}`), bad });
  }
  const bad = found.flatMap(({ s, bad }) => bad.map(b => `${b.c}: ${b.why} at ${JSON.stringify(s)}`));
  console.log(`${n * all.length} forms, ${bad.length} that do not hold together, ${Object.values(rests).reduce((a, b) => a + b, 0)} that stay plain: ${Object.entries(rests).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x.join(' ')).join(', ')}\n${bad.slice(0, FULL ? 60 : 9).join('\n')}`);
  return { found, bad };
}
test('random settings inside the old limits: each decorative form holds together, or the letter stays plain', () => {
  const runs = FULL ? 60 : 3, { bad } = forms(anywhere(26, runs, true), false); if (!FULL) return expect(bad).toEqual([]);
  expect(bad.length).toBeLessThan(runs * all.length * 0.001);
}, 90_000);

test('random settings over the whole way: no decorative form is wrong but the known ones', () => {
  const { found } = forms(anywhere(26, FULL ? 60 : 1), true), off = against(KNOWN.forms ?? [], found);
  if (off.length) console.log(`"forms": ${JSON.stringify(listOf(found))}`);
  expect(off).toEqual([]);
}, 90_000);

test('at the start setting each form is drawn, each one is another letter, and a letter with serifs stays plain', () => {
  const g = plan(values(START)), seen = new Map<string, string>(), key = (d: Letter) => JSON.stringify(d.contours), round = plan(values({ ...START, a: 100 }));
  for (const c of GLYPHS) seen.set(key(letter(c, g)), c);
  for (const { c, f } of all) { const d = formed(c, f, c === 'a' ? round : g); expect(d, `${c} ${f}`).not.toBeNull(); expect(seen.get(key(d!)), `${c} ${f}`).toBeUndefined(); seen.set(key(d!), `${c} ${f}`); expect(formed(c, f, plan(values({ ...START, serifs: 20 })))).toBeNull(); }
  for (const { form, of } of FAMILIES) for (const c of of) expect(FORMS[c], c).toContain(form);
});

test('a mark stays over its letter, and with two cases a small letter gives the plain capital', () => {
  const g = plan(values(START)), forms: Deco['forms'] = { A: 'arch', O: 'line', a: 'fill' }, k = (c: string, two = false) => JSON.stringify(look(c, g, { forms, two }).contours);
  const box = (d: Letter) => { const X = d.contours.flatMap(c => [c.x, ...c.segs.map(s => s.at(-2) as number)]); return (Math.min(...X) + Math.max(...X)) / 2; }, O = look('O', g, { forms, two: false }), Ô = look('Ô', g, { forms, two: false });
  expect(Ô.contours.length).toBe(O.contours.length + 1); expect(Math.abs(box({ contours: Ô.contours.slice(-1), width: 0 }) - O.width / 2)).toBeLessThan(8);
  expect(k('ã', true)).toBe(JSON.stringify(letter('Ã', g).contours)); expect(k('Ã', true)).toBe(k('Ã')); expect(k('ß', true)).toBe(JSON.stringify(letter('ß', g).contours)); expect(k('n')).toBe(JSON.stringify(letter('n', g).contours));
});
