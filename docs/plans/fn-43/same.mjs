// Are the letters of two copies of the repo the same? For each setting: the drawn outlines, the places, the kerning and the bytes of the font.
// node docs/plans/fn-43/same.mjs <folder of the base> <folder of the branch> [part, from 0] [parts]
// Run the parts beside each other. Both copies take the same steps in the same order, as a finger does; what one keeps from the step before must not show.
import { resolve } from 'node:path';
const [a, b, part = 0, parts = 1] = process.argv.slice(2);
const open = async dir => { const at = f => import(`${resolve(dir)}/src/${f}`), [f, e, s, t, y, d, j] = await Promise.all(['font/build.ts', 'engine/shape.ts', 'engine/sliders.ts', 'engine/tests.ts', 'engine/styles.ts', 'engine/deco.ts', 'font/join.ts'].map(at)); await Promise.all(y.SHAPES.map(e.load)); return { ...f, ...s, ...t, ...y, ...d, outlines: j.outlines, kept: { key: '', unions: {} } }; };
const [A, B] = await Promise.all([open(a), open(b)]), { ALL, ends, SHAPES, START, TESTS, FORMS } = A;
const text = [...'Handgloves & 123, the quick brown fox jumps. Só Ação çÅï “AV” TyRQ'], chars = [...new Set(text)].join(''), only = [...new Set(text.slice(1).map((c, i) => text[i] + c))];
let seed = 7 + Number(part); const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; }, one = l => l[Math.floor(rnd() * l.length)];
const seen = { settings: 0, characters: 0, points: 0 }, off = [];
function compare(s, o, name) {
  const [p, q] = [A, B].map(X => { const { M, pairs, word, high, low } = X.place(s, { ...o, kept: X.kept }); return { M, pairs, word, high, low }; }), [f, g] = [A, B].map(X => X.build(s, { ...o, kept: X.kept, ...(o.saved ? { outlines: X.outlines } : {}) }));
  const same = JSON.stringify(p) === JSON.stringify(q) && Buffer.from(f).equals(Buffer.from(g)); seen.settings++; for (const m of Object.values(p.M)) { seen.characters++; for (const c of m.contours) seen.points += c.segs.length; }
  if (!same) off.push(`${name}: ${Object.keys(p.M).filter(c => JSON.stringify(p.M[c]) !== JSON.stringify(q.M[c])).join('') || 'places or pairs'}`);
}
const jobs = []; for (const style of SHAPES) for (const much of style ? [20, 50, 60, 85, 100] : [0]) jobs.push({ style, much });
for (const [i, { style, much }] of jobs.entries()) {
  if (i % parts !== part % parts) continue; const from = { ...one([START, ...TESTS]), ...(style ? { style, much } : {}) }; if (!style) { delete from.style; delete from.much; }
  for (const k of ['width', 'weight', one(ALL)[0], one(ALL)[0]]) { const [lo, hi] = ends(k), v = lo + rnd() * (hi - lo) * 0.8; for (const d of [0, 0.4, 3, 9]) compare({ ...from, [k]: v + d }, { chars, only, fast: true }, `${style} ${much}, ${k} ${v + d}, quick`); } // a finger
  const wild = { ...from }; for (const [k] of ALL) if (rnd() < 0.4) { const [lo, hi] = ends(k); wild[k] = lo + rnd() * (hi - lo); } wild.a = one([0, 100]); wild.g = one([0, 100]);
  compare(wild, { chars, only }, `${style} ${much}, many sliders`); if (style && much < 100) compare({ ...wild, much: much + 3 }, { chars, only, fast: true }, `${style} ${much + 3}, many sliders, quick`);
  const deco = { forms: Object.fromEntries(Object.entries(FORMS).map(([c, l]) => [c, one(l)])), two: rnd() < 0.5 }; compare({ ...from, serifs: 0, deco }, { chars: chars + 'ABCDEFMNOPUVWXY0', only }, `${style} ${much}, decorative forms`);
  compare(wild, { chars, clean: true, saved: true }, `${style} ${much}, many sliders, the saved file`);
  if (i % 3 === 0) compare(from, {}, `${style} ${much}, all characters and pairs`);
}
console.log(`${seen.settings} settings, ${seen.characters} characters, ${seen.points} pieces of outline: ${off.length ? `${off.length} differ\n${off.join('\n')}` : 'all the same'}`); process.exitCode = off.length ? 1 : 0;
