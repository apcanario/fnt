// The settings on the page: the fixed tests, and the ones that a person makes by moving a slider. Which letters are marked wrong in each.
import { ALL, START } from '../engine/sliders.ts';
import { TEN, TESTS } from '../engine/tests.ts';
import type { Setting } from '../engine/types.ts';

export interface Entry { name: string; s: Setting; marks: Set<string>; seen: boolean; test: boolean }
/** The same in plain data, for the memory of the tab. */
export interface Packed { mines: number; at: number; store: (Omit<Entry, 'marks'> & { marks: string[] })[] }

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
    return [...say, ...(shut.length ? [`Not opened: Test ${shut.join(', ')}.`] : [])].join(' ');
  }

  pack(): Packed { return { mines: this.mines, at: this.list.indexOf(this.now), store: this.list.map(x => ({ ...x, marks: [...x.marks] })) }; }
  /** Throws when it is the memory of a page with other tests. */
  unpack(p: Packed) {
    if (p.store.filter(x => x.test).length !== TESTS.length) throw Error('other tests');
    this.list = p.store.map((x, i) => ({ ...x, s: x.test ? { ...TESTS[i] } : { ...START, ...x.s }, marks: new Set(x.marks) }));
    this.now = this.list[p.at] ?? this.list[0]; this.mines = p.mines;
  }
}
