import { expect, test } from 'vitest';
import { TESTS } from '../engine/tests.ts';
import { Settings } from './settings.ts';

test('a change never touches a test: it goes in a setting of the person, with its own marks', () => {
  const all = new Settings(); all.mark('g'); all.own(); all.now.s.weight = 50; all.own();
  expect(all.list.map(x => x.name)).toEqual(['Test 1', 'Test 2', 'Test 3', 'Test 4', 'Test 5', 'Mine 1']);
  expect(all.list[0].s).toEqual(TESTS[0]);
  expect([...all.now.marks]).toEqual([]);
});

test('the line names the marks, the sliders of an own setting, and the tests that nobody opened', () => {
  const all = new Settings(); all.mark('s'); all.mark('a'); all.mark('v'); all.mark('v'); all.open(all.list[1]); all.own();
  expect(all.line()).toBe('Test 1: wrong a s. Test 2: opened, no letter marked. Mine 1 (weight 30, width 50, contrast 10, serifs 0, shape 0, corners 0, old print 0, spacing 50, a with one storey): opened, no letter marked. Not opened: Test 3, 4, 5.');
});

test('delete opens the neighbour, and a test cannot go', () => {
  const all = new Settings(); all.own(); all.open(all.list[0]); all.own(); all.drop();
  expect(all.now.name).toBe('Mine 1'); all.drop(); expect(all.now.name).toBe('Test 5'); all.drop(); expect(all.list.length).toBe(5);
});

test('a slide that was a scroll leaves nothing behind', () => {
  const all = new Settings(), from = all.now; all.own(); all.back(from);
  expect([all.now, all.list.length]).toEqual([from, 5]);
});

test('the memory of the tab gives the same settings back', () => {
  const all = new Settings(); all.own(); all.now.s.width = 70; all.mark('R');
  const again = new Settings(); again.unpack(structuredClone(all.pack()));
  expect(again.line()).toBe(all.line()); expect(again.now.name).toBe('Mine 1'); again.open(again.list[0]); again.own(); expect(again.now.name).toBe('Mine 2');
});
