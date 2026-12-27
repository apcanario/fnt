import { expect, test } from 'vitest';
import { MINE_1, MINE_1_LINE } from '../engine/mine.ts';
import { plan } from '../engine/letters.ts';
import { gOf, START, values } from '../engine/sliders.ts';
import { TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';
import { Settings, since10c } from './settings.ts';

test('a change never touches a test: it goes in a setting of the person, with its own marks', () => {
  const all = new Settings(); all.mark('g'); all.own(); all.now.s.weight = 50; all.own();
  expect(all.list.map(x => x.name)).toEqual(['Test 1', 'Test 2', 'Test 3', 'Test 4', 'Test 5', 'Test 6', 'Mine 1']);
  expect(all.list[0].s).toEqual(TESTS[0]);
  expect([...all.now.marks]).toEqual([]);
});

test('the line names the marks, the sliders of an own setting, and the tests that nobody opened', () => {
  const all = new Settings(); all.mark('s'); all.mark('a'); all.mark('v'); all.mark('v'); all.open(all.list[1]); all.own();
  expect(all.line()).toBe('Letters 10f. Test 1: wrong a s. Test 2: opened, no letter marked. Mine 1 (weight 30, width 50, contrast 10, serifs 0, shape 50, smooth to square 0, corners 0, old print 0, spacing 50, serif thickness 50, serif curve 80, aperture 50, end cut 50, x-height 50, ascenders 50, descenders 50, capital height 50, capital widths 50, ink traps 0, sharp points 0, a with one storey, g with one storey, letters of Round at intensity 100): opened, no letter marked. Not opened: Test 3, 4, 5, 6.');
});

test('the setting of Pedro: the page still says the line that he pasted, but for the version, and after a reload its shape is the style Round (shape.test.ts: the same letters)', () => {
  const all = new Settings(); all.own(); all.now.s = { ...MINE_1 }; expect(all.line('10c')).toBe(MINE_1_LINE);
  const again = new Settings(); again.unpack(structuredClone(all.pack())); expect(again.now.s).toEqual({ ...MINE_1, shape: 50, style: 'round', much: 52 });
  const third = new Settings(); third.unpack(structuredClone(again.pack())); expect(third.now.s, 'one time only').toEqual(again.now.s);
  Object.assign(all.now.s, { style: 'none of ours', much: 60 }); third.unpack(structuredClone(all.pack())); expect([third.now.s.style, third.now.s.much], 'a style that the page does not have').toEqual(['round', 52]);
});

test('delete opens the neighbour, and a test cannot go', () => {
  const all = new Settings(); all.own(); all.open(all.list[0]); all.own(); all.drop();
  expect(all.now.name).toBe('Mine 1'); all.drop(); expect(all.now.name).toBe('Test 6'); all.drop(); expect(all.list.length).toBe(6);
});

test('a slide that was a scroll leaves nothing behind', () => {
  const all = new Settings(), from = all.now; all.own(); all.back(from);
  expect([all.now, all.list.length]).toEqual([from, 6]);
});

test('the memory of the tab gives the same settings back', () => {
  const all = new Settings(); all.own(); all.now.s.width = 70; all.mark('R');
  const again = new Settings(); again.unpack(structuredClone(all.pack()));
  expect(again.line()).toBe(all.line()); expect(again.now.name).toBe('Mine 1'); again.open(again.list[0]); again.own(); expect(again.now.name).toBe('Mine 2');
});

test('marks for older letters go from the buttons and stay in the line under their version, the settings stay', () => {
  const all = new Settings(); all.mark('s'); all.open(all.list[1]); all.own(); Object.assign(all.now.s, { width: 70, serifs: 30 }); all.mark('g'); const old = { ...structuredClone(all.pack()), letters: '5' }; for (const k of ['point', 'bends', 'cut'] as const) delete (old.store[6].s as Partial<Setting>)[k];
  const again = new Settings(); again.unpack(old);
  expect(again.list.flatMap(x => [...x.marks])).toEqual([]); expect(again.list[0].seen).toBe(false); expect([again.now.name, again.now.s.width, again.now.s.point]).toEqual(['Mine 1', 70, 0]); expect(again.now.s.serifs).toBe(since10c({ ...START, ...old.store[6].s }).serifs);
  expect(again.line()).toMatch(/^Letters 10f\. Mine 1 .* Letters 5\. Test 1: wrong s\. Test 2: opened, no letter marked\. Mine 1 .*: wrong g\. Not opened: Test 3, 4, 5, 6\.$/);
  const third = new Settings(); third.unpack(structuredClone(again.pack())); expect(third.line()).toBe(again.line());
  expect(again.line().split('Letters 5.')[1]).not.toMatch(/sharp points|end cut|smooth to square/); expect([again.now.s.bends, again.now.s.cut]).toEqual([0, 50]);
  const oldest = structuredClone(old); delete (oldest as { letters?: string }).letters; for (const x of oldest.store) for (const k of ['trap', 'xh', 'asc', 'desc', 'cap', 'capw', 'g'] as const) delete (x.s as Partial<Setting>)[k];
  const fourth = new Settings(); fourth.unpack(oldest); expect(fourth.line()).toMatch(/^Letters 10f\. .*g with one storey.* Letters 3\. Test 1: wrong s\..*g with one storey, letters of Round at intensity 100\): wrong g\./); expect(fourth.line()).not.toContain('g with two');
  const none = new Settings(); none.unpack({ ...structuredClone(new Settings().pack()), letters: '5' }); expect(none.line()).toBe(new Settings().line());
});

// the length and the thickness of a serif, in units, as letters 3 and 4 made them
const before = (s: Setting, letters: string) => { const { V } = values(s); return [letters === '3' ? 1.1 * s.serifs : 138 * (s.serifs / 100) ** 0.55, V * (0.1 + 0.9 * s.thick / 100)]; };
const now = (s: Setting) => { const { sL, sT } = plan(values(s)); return [sL, sT]; };

test('a setting for older letters keeps its serifs, and a slider that is new gets its start value', () => {
  for (const letters of ['3', '4b']) {
    const all = new Settings(); all.own(); Object.assign(all.now.s, { contrast: 40, serifs: 30, thick: 40, g: 0 }); const old = structuredClone(all.pack()), s = old.store[6].s, was = before(s, letters); old.letters = letters;
    if (letters === '3') { delete old.letters; for (const k of ['trap', 'xh', 'asc', 'desc', 'cap', 'capw', 'g'] as const) delete (s as Partial<Setting>)[k]; }
    const again = new Settings(); again.unpack(old); const t = again.now.s, is = now(t);
    expect(Math.abs(is[0] - was[0]), `length, letters ${letters}`).toBeLessThan(1.5); expect(Math.abs(is[1] - was[1]), `thickness, letters ${letters}`).toBeLessThan(0.6);
    expect([t.trap, t.xh, t.g, t.contrast]).toEqual([START.trap, START.xh, 0, 40]);
  }
});

test('FN-28: letters 10d and later have the numbers of today, so nothing is converted a second time', () => {
  for (const letters of ['10d', '10e', '10c']) { const old = new Settings(); old.own(); Object.assign(old.now.s, { serifs: 20, thick: 50 }); const all = new Settings(); all.unpack({ ...structuredClone(old.pack()), letters }); const { s } = all.now; expect([s.serifs, s.thick], letters).toEqual(letters === '10c' ? [32, 118] : [20, 50]); expect(gOf(s), letters).toBe(letters === '10c' ? 100 : 0); }
});

test('a memory with other tests is refused', () => {
  const all = new Settings(); all.own(); const old = structuredClone(all.pack()), again = new Settings(); old.store.splice(5, 1); expect(() => again.unpack(old)).toThrow('other tests');
});

test('without a choice by hand g follows the serifs; a choice stays, and the line says what the page shows', () => {
  const all = new Settings(); all.own(); expect(all.line()).toContain('g with one storey'); all.now.s.serifs = 20; expect(all.line()).toContain('g with one storey'); all.now.s.serifs = 40; expect(all.line()).toContain('g with two storeys'); all.now.s.g = 0; expect(all.line()).toContain('g with one storey');
  const again = new Settings(); again.own(); again.now.s.serifs = 20; const third = new Settings(); third.unpack(structuredClone(again.pack())); expect(third.now.s.g).toBeNull();
});

test('at Cut corners and Square a has two storeys, also when one was chosen, and the line says it', () => {
  const all = new Settings(); all.own(); all.now.s.a = 100; expect(all.line()).toContain('a with one storey'); all.now.s.bends = 50; expect(all.line()).toContain('a with one storey'); all.now.s.bends = 75; expect(all.line()).toContain('a with two storeys');
});

test('the decorative forms go in the line of an own setting, and come back after a reload', () => {
  const all = new Settings(); expect(all.line()).not.toContain('closed'); all.own(); all.now.s.deco = { forms: { V: 'closed', U: 'closed', O: 'slash' }, two: true };
  expect(all.line()).toContain('slash O, closed U V, plain and changed in one word)'); const back = new Settings(); back.unpack(structuredClone(all.pack())); expect(back.now.s.deco).toEqual(all.now.s.deco); expect(back.list[0].s.deco).toBeUndefined();
});

// what letters 10c drew: the length and the thickness of a serif, in units
const in10c = (s: Setting) => { const { U } = values(s); return [s.serifs <= 100 ? 152 * (s.serifs / 100) ** 0.5 : 152 + 73 * (s.serifs - 100) / 80, U * (0.45 + 0.8 * s.thick / 100)]; };

test('a setting of letters 10c opens as nearly the same letter: the same length of the serif, and its thickness where that goes', () => {
  for (const weight of [10, 35, 60, 100]) for (const serifs of [9, 28, 36, 60, 90, 120, 150, 180]) for (const g of [null, 0, 100]) {
    const old = new Settings(); old.own(); Object.assign(old.now.s, { weight, serifs, thick: 40, g }); const was = { ...old.now.s }, all = new Settings(); all.unpack({ ...structuredClone(old.pack()), letters: '10c' });
    const t = all.now.s, is = now(t), [long, thick] = in10c(was), say = `${JSON.stringify([weight, serifs, g])} is ${t.serifs}, ${t.thick}`;
    expect(Math.abs(values(t).sL - long), say).toBeLessThan(2); /* 175 units is the thickest full serif, and a small one has a part of it */ if (thick < 175 * values(t).sm && thick > 11) expect(Math.abs(is[1] - thick), say).toBeLessThan(1); expect(gOf(t), say).toBe(g ?? 100);
    const again = new Settings(); again.unpack(structuredClone(all.pack())); expect(again.now.s, 'only one time').toEqual(t);
  }
  const page = (p: number) => since10c({ ...START, serifs: Math.round(1.8 * p) }).serifs; expect([1, 5, 20, 50, 100].map(page)).toEqual([11, 21, 42, 67, 100]);
  expect(since10c({ ...START, thick: 30 }), 'without serifs nothing changes').toEqual({ ...START, thick: 30 });
});
