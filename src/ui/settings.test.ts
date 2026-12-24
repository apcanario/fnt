import { expect, test } from 'vitest';
import { broken, START } from '../engine/sliders.ts';
import { TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';
import { Settings } from './settings.ts';

test('a change never touches a test: it goes in a setting of the person, with its own marks', () => {
  const all = new Settings(); all.mark('g'); all.own(); all.now.s.weight = 50; all.own();
  expect(all.list.map(x => x.name)).toEqual(['Test 1', 'Test 2', 'Test 3', 'Test 4', 'Test 5', 'Test 6', 'Mine 1']);
  expect(all.list[0].s).toEqual(TESTS[0]);
  expect([...all.now.marks]).toEqual([]);
});

test('the line names the marks, the sliders of an own setting, and the tests that nobody opened', () => {
  const all = new Settings(); all.mark('s'); all.mark('a'); all.mark('v'); all.mark('v'); all.open(all.list[1]); all.own();
  expect(all.line()).toBe('Letters 4b. Test 1: wrong a s. Test 2: opened, no letter marked. Mine 1 (weight 30, width 50, contrast 10, serifs 0, shape 0, corners 0, old print 0, spacing 50, serif thickness 25, serif curve 80, aperture 50, x-height 50, ascenders 50, descenders 50, capital height 50, capital widths 50, ink traps 0, a with one storey, g with one storey): opened, no letter marked. Not opened: Test 3, 4, 5, 6.');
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

test('marks for older letters do not come back beside new ones, the settings do', () => {
  const all = new Settings(); all.mark('s'); all.open(all.list[1]); all.own(); all.now.s.width = 70; all.mark('g');
  const again = new Settings(); again.unpack({ ...structuredClone(all.pack()), letters: '3' });
  expect(again.list.flatMap(x => [...x.marks])).toEqual([]); expect(again.list[0].seen).toBe(false); expect([again.now.name, again.now.s.width]).toEqual(['Mine 1', 70]);
});

test('a memory from an older page: a slider that is new gets its start value, and other tests are refused', () => {
  const all = new Settings(); all.own(); all.now.s.serifs = 50; const old = structuredClone(all.pack()); delete (old.store[6].s as Partial<Setting>).trap; delete (old.store[6].s as Partial<Setting>).xh;
  const again = new Settings(); again.unpack(old); expect([again.now.s.trap, again.now.s.xh, again.now.s.serifs]).toEqual([START.trap, START.xh, 19]); // 55 units, as before
  Object.assign(old.store[6].s, { weight: 53, width: 58, contrast: 17, shape: 16, serifs: 89 }); again.unpack(old); expect(broken(again.now.s)).toEqual([]); // allowed before, not today
  old.store.splice(5, 1); expect(() => again.unpack(old)).toThrow('other tests');
});
