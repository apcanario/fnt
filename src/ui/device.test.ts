import { expect, test } from 'vitest';
import { VERSION } from '../engine/letters.ts';
import { MINE_1 } from '../engine/mine.ts';
import { rounded } from '../engine/shape.ts';
import { START } from '../engine/sliders.ts';
import { Device, newId } from './device.ts';
import { codeOf } from './link.ts';
import { Settings, type Entry } from './settings.ts';

/** The storage of a browser, with room for so many characters. */
function box(room = 1e6) {
  const m = new Map<string, string>();
  return { m, room, getItem: (k: string) => m.get(k) ?? null, key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, setItem(k: string, v: string) { if ([...m].reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), k.length + v.length) > this.room) throw Error('full'); m.set(k, v); } };
}
/** A tab of the page, as main.ts does it. */
function tab(at: ReturnType<typeof box>) {
  const all = new Settings(), device = new Device(() => at), plain = (x: Entry) => ({ ...x, marks: [...x.marks] });
  const read = () => { const { fonts, gone, open } = device.read(); all.take(fonts, gone, x => device.same(plain(x))); return open; }, open = read(), x = all.list.find(x => x.id === open); if (x) all.open(x);
  return { all, device, read, own: () => all.list.filter(x => !x.test), save: () => device.keep(all.list.filter(x => !x.test).map(plain), all.now.id, VERSION, (id, t) => { all.list.find(x => x.id === id)!.t = t; }) };
}
const make = (t: ReturnType<typeof tab>, weight: number) => { t.all.open(t.all.list[0]); t.all.own(); t.all.now.s.weight = weight; t.save(); return t.all.now; };

test('fonts are there after a restart, in their order, with names and marks, and the last one is open', () => {
  const at = box(), a = tab(at); make(a, 40); const two = make(a, 60); a.all.rename(two, '  Rosa \n Negra '); a.all.mark('g'); a.save(); make(a, 80); a.all.open(two); a.save();
  const b = tab(at); expect(b.own().map(x => [x.name, x.s.weight, [...x.marks]])).toEqual([['Mine 1', 40, []], ['Rosa Negra', 60, ['g']], ['Mine 3', 80, []]]); expect(b.all.now.name).toBe('Rosa Negra');
  expect(make(b, 90).name).toBe('Mine 4');
});

test('two tabs keep the fonts of both, the later change of one font wins, and a deleted font does not come back but with Undo', async () => {
  const at = box(), a = tab(at), b = tab(at); const one = make(a, 40); make(b, 50); expect(tab(at).own().length).toBe(2);
  a.read(); b.read(); expect(a.own().map(x => x.s.weight).sort()).toEqual([40, 50]); await new Promise(r => setTimeout(r, 3));
  const there = b.all.list.find(x => x.id === one.id)!; there.s.weight = 44; b.save(); a.read(); expect(one.s.weight).toBe(44);
  const writes = JSON.stringify([...at.m]); a.save(); b.save(); a.read(); b.read(); expect(JSON.stringify([...at.m])).toBe(writes); // nobody answers the other one for ever
  a.all.open(one); a.all.drop(); a.device.drop(one.id); b.read(); b.save(); expect(b.own().length).toBe(1); expect(tab(at).own().length).toBe(1);
  a.all.undrop(one); a.save(); b.read(); expect(b.own().map(x => x.s.weight)).toEqual([44, 50]);
});

test('a full or refused storage says so, loses nothing, and is tried again', () => {
  const at = box(900), a = tab(at); make(a, 40); expect(a.device.ok).toBe(true); make(a, 50); make(a, 60); expect(a.device.ok).toBe(false); expect(a.own().length).toBe(3);
  at.room = 1e6; a.save(); expect(a.device.ok).toBe(true); expect(tab(at).own().length).toBe(3);
  const none = new Device(() => { throw Error('refused'); }); expect(none.read().fonts).toEqual([]); none.keep([], 'x', VERSION); none.drop('x'); expect(none.ok).toBe(false);
});

test('a record that cannot be read stays where it is, and the others open', () => {
  const at = box(); make(tab(at), 40); at.m.set('fnt.font.zz', '{"s":'); at.m.set('fnt.font.zy', 'null'); at.m.set('fnt.font.zx', '{"name":"x","marks":[],"s":{"weight":"a"},"t":1}'); at.m.set('other app', 'x');
  const b = tab(at); expect(b.own().map(x => x.name)).toEqual(['Mine 1']); b.save(); expect(at.m.get('fnt.font.zz')).toBe('{"s":'); expect(at.m.size).toBe(6);
});

test('a font of a tab from before this storage opens unchanged, and goes to the device', () => {
  const old = new Settings().pack(), entry = { name: 'Mine 1', s: rounded(MINE_1), marks: ['g'], seen: true, test: false }, store = [...old.store.map(({ id, t, ...x }) => x), entry];
  const at = box(), a = tab(at); a.all.unpack({ ...old, store, mines: 1, at: 6 }); expect(a.all.now.s).toEqual(rounded(MINE_1)); expect([...a.all.now.marks]).toEqual(['g']); a.save(); expect(tab(at).all.now.s).toEqual(rounded(MINE_1));
});

test('a font kept with older letters gets the numbers of today, and the record waits for a change', () => {
  const at = box(), id = newId(), kept = JSON.stringify({ t: 5, letters: '10c', name: 'Old', s: { ...MINE_1, serifs: 60 }, marks: ['a'] }); at.m.set(`fnt.font.${id}`, kept);
  const old = new Settings(), pack = old.pack(); old.unpack({ ...pack, letters: '10c', mines: 1, at: 6, store: [...pack.store, { name: 'Old', s: { ...MINE_1, serifs: 60 }, marks: [], seen: true, test: false }] });
  const a = tab(at); a.save(); expect(a.own()[0].s).toEqual(old.now.s); expect(a.own()[0].marks.size).toBe(0); expect(at.m.get(`fnt.font.${id}`)).toBe(kept);
});

test('a link opens the font that is here already, or a new one; names are short and never empty', () => {
  const all = new Settings(), s = { ...START, weight: 77 }; all.openLink(s); expect(all.now.name).toBe('Link 1'); all.openLink({ ...s }); expect(all.list.length).toBe(7); all.openLink({ ...s, weight: 78 }); expect(all.now.name).toBe('Link 2');
  all.openLink(all.list[2].s); expect(all.now.name).toBe('Test 3'); expect(codeOf(all.now.s)).toBe(codeOf(all.list[2].s));
  const x = all.list[6]; all.rename(x, ' \n '); expect(x.name).toBe('Link 1'); all.rename(x, 'abcdefghijklmnopqrs😀z'); expect(x.name).toBe('abcdefghijklmnopqrs'); all.rename(all.list[0], 'no'); expect(all.list[0].name).toBe('Test 1');
});
