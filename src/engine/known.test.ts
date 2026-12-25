import { expect, test } from 'vitest';
import { against, KNOWN, listOf, type Found } from './known.ts';
import { inside9 } from './old-range.ts';
import { START } from './sliders.ts';

test('no letter of the list stands inside the old limits', () => {
  expect(Object.keys(KNOWN).length).toBeGreaterThan(0); for (const [name, list] of Object.entries(KNOWN)) for (const { at, setting, wrong } of list) { expect(inside9(setting), `${name}, setting ${at}`).toBe(false); expect(wrong.length).toBeGreaterThan(0); }
});

test('the list has no free place: a new fault, another fault, a repaired letter and another setting each make it red', () => {
  const s = { ...START, weight: 130 }, found = (c: string, why = '2 parts'): Found[] => [{ s: START, asked: ['v', 'w'], bad: [] }, { s, asked: ['v', 'w'], bad: [...c].map(c => ({ c, why })) }], list = listOf(found('w'));
  expect(against(list, found('w'))).toEqual([]); expect(against(list, found('wv'))).toEqual([expect.stringMatching(/^NEW, setting 1: v: 2 parts at /)]); expect(against(list, found(''))).toEqual([expect.stringMatching(/^REPAIRED, setting 1: w\./)]); expect(against(list, found('w', '0 parts'))).toEqual([expect.stringMatching(/^ANOTHER FAULT, setting 1: w: 0 parts/)]);
  expect(against([{ ...list[0], wrong: [...list[0].wrong, { c: 'é', why: '3 parts' }] }], found('w')), 'a letter that this run did not look at').toEqual([]); expect(against([{ ...list[0], setting: { ...s, weight: 131 } }], found('w'))).toEqual([expect.stringMatching(/^Setting 1 is another one/)]);
});
