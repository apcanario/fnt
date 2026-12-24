// The settings on the page: the fixed tests, and the ones that a person makes by moving a slider. Which letters are marked wrong in each.
import { VERSION } from '../engine/letters.ts';
import { ALL, broken, START } from '../engine/sliders.ts';
import { TEN, TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';

// Before version 4 of the letters, Serifs went from 0 to 110 units in equal steps, and the limits were others. The same length stands at
// another place now. Shorter serifs, when a limit of today forbids it; null when that does not help.
function today(s: Partial<Setting>): Setting | null {
  const t: Setting = { ...START, ...s }; if (s.trap !== undefined) return t;
  t.serifs = Math.round(100 * (1.1 * t.serifs / 138) ** (1 / 0.55)); while (t.serifs && broken(t).length) t.serifs--;
  return broken(t).length ? null : t;
}

export interface Entry { name: string; s: Setting; marks: Set<string>; seen: boolean; test: boolean }
/** The same in plain data, for the memory of the tab. */
export interface Packed { letters?: string; mines: number; at: number; store: (Omit<Entry, 'marks'> & { marks: string[] })[] }

export class Settings {
  list: Entry[] = TESTS.map((s, i) => ({ name: `Test ${i + 1}`, s: { ...s }, marks: new Set(), seen: !i, test: true }));
  now = this.list[0];
  private mines = 0;

  /** A test stays as it is: the first change of it goes in a new setting of the person. */
  own() {
    if (!this.now.test) return;
    this.now = { name: `Mine ${++this.mines}`, s: { ...this.now.s }, marks: new Set(), seen: true, test: false }; this.list.push(this.now);
  }
  open(x: Entry) { this.now = x; x.seen = true; }
  /** Takes the present setting away and opens its neighbour. */
  drop() {
    if (this.now.test) return;
    const i = this.list.indexOf(this.now); this.list.splice(i, 1); this.open(this.list[i] ?? this.list[i - 1]);
  }
  /** The page scrolled, so the slide was none: the setting goes that this slide made. */
  back(from: Entry) { if (from !== this.now && !this.now.test) this.list.splice(this.list.indexOf(this.now), 1); this.now = from; }
  mark(letter: string) { const m = this.now.marks; if (!m.delete(letter)) m.add(letter); }

  /** All settings and marks in one line, to copy or to read out. */
  line() {
    const shut = this.list.filter(x => x.test && !x.seen).map(x => x.name.slice(5));
    const say = this.list.filter(x => x.test ? x.seen : x.marks.size || x === this.now).map(x => {
      const wrong = TEN.filter(c => x.marks.has(c)), values = ALL.map(([k, n]) => `${n.toLowerCase()} ${x.s[k]}`).join(', ');
      return `${x.name}${x.test ? '' : ` (${values}, a with ${x.s.a ? 'one storey' : 'two storeys'}, g with ${x.s.g ? 'two storeys' : 'one storey'})`}: ${wrong.length ? `wrong ${wrong.join(' ')}` : 'opened, no letter marked'}.`;
    });
    return [`Letters ${VERSION}.`, ...say, ...(shut.length ? [`Not opened: Test ${shut.join(', ')}.`] : [])].join(' ');
  }

  pack(): Packed { return { letters: VERSION, mines: this.mines, at: this.list.indexOf(this.now), store: this.list.map(x => ({ ...x, marks: [...x.marks] })) }; }
  /** Marks for older letters say nothing about these ones, so they go; the settings stay. Throws when it is the memory of a page with other tests. */
  unpack(p: Packed) {
    if (p.store.filter(x => x.test).length !== TESTS.length) throw Error('other tests');
    const same = p.letters === VERSION;
    this.list = p.store.flatMap((x, i) => { const s = x.test ? { ...TESTS[i] } : today(x.s); return s ? [{ ...x, seen: x.seen && (same || !x.test || i === p.at), s, marks: new Set(same ? x.marks : []) }] : []; });
    this.now = this.list.find(x => x.name === p.store[p.at]?.name) ?? this.list[0]; this.now.seen = true; this.mines = p.mines;
  }
}
