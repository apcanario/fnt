// The settings on the page: the fixed tests, and the ones that a person makes by moving a slider. Which letters are marked wrong in each.
import { VERSION } from '../engine/letters.ts';
import { sayDeco } from '../engine/deco.ts';
import { about, drawnOf, faded, JUMP, known, resting, rounded, sayStyle } from '../engine/shape.ts';
import { ALL, aOf, ends, gOf, START, values } from '../engine/sliders.ts';
import { STYLES } from '../engine/styles.ts';
import { TEN, TESTS } from '../engine/tests.ts';
import { FORMS_AT, lengthAt, serifsAt, slabOf } from '../engine/serifs.ts';
import type { Setting } from '../engine/types.ts';
import { newId, type Kept } from './device.ts';
import { codeOf } from './link.ts';

/** Which numbers the letters of a kept setting had: those of letters 3 and 4, those up to 10c, or those of today, which began with 10d. A page before 4b did not say which letters it had. */
const unitsOf = (letters?: string) => !letters || letters.startsWith('4') ? 'first' : /^([5-9]|10[bc]?)$/.test(letters) ? '10c' : 'today';
/** The form of g that a kept setting was drawn with. Up to letters 10f the serifs gave g a second storey when nobody chose its form (null): any serif up to 10c, and from FORMS_AT on since 10d, after a drawn style on its way had made them smaller. Since then nobody writes null. */
export function gThen(s: Partial<Setting>, letters?: string): number {
  if (typeof s.g === 'number') return s.g; const all: Setting = { ...START, ...s, g: null }, units = unitsOf(letters);
  if (units !== 'today') return units === '10c' && all.serifs > 0 ? 100 : 0;
  return resting(all, 'g') ? about(all.style!).rest.g ?? 0 : faded(all).serifs >= FORMS_AT ? 100 : 0;
}

/** Was g the whole drawing of the style, while the other letters were on their way to it? In letters 10d to 10f it was, from JUMP on, where the serifs still stood at FORMS_AT or more: then the base letter had two storeys, and could not grow. A form that a person chose did not count there. */
export const wholeThen = (s: Setting, letters?: string) => { const style = drawnOf(s); return /^10[d-f]$/.test(letters ?? '') && !!style && s.much! >= JUMP && s.much! < 100 && !STYLES[style].jump.includes('g') && faded(s).serifs >= FORMS_AT; };

// Up to letters 10c a serif had its full thickness and half of its length at once, and Serifs went from 0 to 180. `long`: the length in units that it gave.
const long10 = (v: number) => v <= 100 ? 152 * (v / 100) ** 0.5 : 152 + 73 * (v - 100) / 80;
// of the places from a to b, the one that comes nearest
const nearest = (a: number, b: number, off: (v: number) => number) => { let best = a; for (let v = a; v <= b; v++) if (off(v) < off(best) - 1e-6) best = v; return best; };
/** A setting for letters up to 10c: the places of Serifs and Serif thickness that draw nearly the same serif today. A g that nobody chose followed the serifs, so it has two storeys. */
export function since10c(s: Setting): Setting {
  if (!(s.serifs > 0)) return s;
  const { V, U } = values({ ...s, serifs: 0 }), long = long10(s.serifs), thick = slabOf(s.thick / 100, U).full * Math.min(1, long / 22);
  const serifs = nearest(1, 100, v => Math.abs(lengthAt(v, V) - long)), { sm } = serifsAt(serifs, V);
  return { ...s, serifs, thick: nearest(ends('thick')[0], ends('thick')[1], v => Math.abs(slabOf(v / 100, U).full * sm - thick) + 0.001 * Math.abs(v - s.thick)), g: s.g ?? 100 };
}

// A setting for letters 3 or 4, where Serifs and Serif thickness meant other units: the values of letters 10c that draw the same serif, as near as
// 0 to 100 goes. Letters 3 had no ink traps, and Serifs went from 0 to 110 units in equal steps. g stays as it was drawn: one storey, when nobody chose.
function today(s: Partial<Setting>): Setting {
  const t: Setting = { ...START, ...s, g: s.g ?? 0 }, long = s.trap === undefined ? 1.1 * t.serifs : 138 * (t.serifs / 100) ** 0.55, { V, U } = values(t);
  t.serifs = Math.round(100 * Math.min(1, long / 152) ** 2);
  t.thick = t.serifs && s.thick !== undefined ? Math.round(100 * Math.max(0, Math.min(1, (V * (0.1 + 0.9 * s.thick / 100) / U - 0.45) / 0.8))) : START.thick; // it was a part of the stem, and it is a part of the thin stroke
  return t;
}

/** A setting of any older letters, as the one of today that draws the same. */
function sinceThen(s: Partial<Setting>, letters?: string): Setting {
  const units = unitsOf(letters); s = { ...s, g: gThen(s, letters) }; if (s.style && !known(s.style)) s = { ...s, style: undefined }; // a style that is gone
  return rounded(units === 'today' ? { ...START, ...s, ...(wholeThen({ ...START, ...s }, letters) ? { whole: true as const } : {}) } : since10c(units === '10c' ? { ...START, ...s } : today(s)));
}

export interface Entry { id: string; t: number; name: string; s: Setting; marks: Set<string>; seen: boolean; test: boolean } // id: its record on the device; t: when it changed last (device.ts)
/** The same in plain data, for the memory of the tab. Up to December 2026 a font had no id and no time. */
export interface Packed { letters?: string; earlier?: string; mines: number; at: number; store: (Omit<Entry, 'marks' | 'id' | 't'> & { id?: string; t?: number; marks: string[] })[] }
/** How long a name can be: with "Letter " and the code of Save TTF it fits in the 31 characters that Windows takes. */
export const LONGEST = 20;
const numbered = (list: Entry[], word: string) => Math.max(0, ...list.map(x => x.test || !x.name.startsWith(word + ' ') ? 0 : Number(x.name.slice(word.length + 1).match(/^\d{1,9}$/)?.[0] ?? 0)));

export class Settings {
  list: Entry[] = TESTS.map((s, i) => ({ id: `test${i + 1}`, t: 0, name: `Test ${i + 1}`, s: { ...s }, marks: new Set(), seen: !i, test: true }));
  now = this.list[0];
  private mines = 0;
  private earlier = ''; // the result for older letters, when it had a mark: it stays in the line, under its own version and with the sliders of that time

  /** A test stays as it is: the first change of it goes in a new setting of the person. */
  own() {
    if (!this.now.test) return;
    this.mines = Math.max(this.mines, numbered(this.list, 'Mine')) + 1; this.add(`Mine ${this.mines}`, { ...this.now.s });
  }
  private add(name: string, s: Setting) { this.now = { id: newId(), t: 0, name, s, marks: new Set(), seen: true, test: false }; this.list.push(this.now); }
  /** Opens the font of a link: the one that is here already, or a new one. The link has no name in it. */
  openLink(s: Setting) {
    const code = codeOf(s), here = this.list.find(x => codeOf(x.s) === code);
    if (here) this.open(here); else this.add(`Link ${numbered(this.list, 'Link') + 1}`, s);
  }
  /** An empty name changes nothing. */
  rename(x: Entry, name: string) { const to = name.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, LONGEST).replace(/[\ud800-\udbff]$/, '').trim(); if (to && !x.test) x.name = to; }
  open(x: Entry) { this.now = x; x.seen = true; }
  /** Takes the present setting away and opens its neighbour. */
  drop() {
    if (this.now.test) return;
    const i = this.list.indexOf(this.now); this.list.splice(i, 1); this.open(this.list[i] ?? this.list[i - 1]);
  }
  /** Brings a font back to its place after `drop`. */
  undrop(x: Entry) { this.list.push(x); this.sort(); this.open(x); }
  private sort() { this.list = [...this.list.filter(x => x.test), ...this.list.filter(x => !x.test).sort((a, b) => a.id < b.id ? -1 : 1)]; }

  /** The fonts of the device come in: new ones, and those that another tab changed later. The deleted ones go. `same`: the font is now as the device has it. */
  take(fonts: Kept[], gone: Set<string>, same: (x: Entry) => void) {
    for (const k of fonts) {
      const x = this.list.find(x => x.id === k.id); if (x && x.t > k.t) continue; if (x && x.t === k.t) { same(x); continue; }
      let s: Setting; try { s = sinceThen(k.s, k.letters); if (!ALL.every(([k]) => Number.isFinite(s[k]))) continue; } catch { continue; }
      const now = { id: k.id, t: k.t, name: k.name, s, marks: new Set(k.letters === VERSION ? k.marks : []) }; // the same object: a finger can be on it
      if (x) same(Object.assign(x, now)); else { const y = { ...now, seen: true, test: false }; this.list.push(y); same(y); }
    }
    if (!this.now.test && gone.has(this.now.id)) this.drop(); this.list = this.list.filter(x => x.test || !gone.has(x.id)); if (!this.list.includes(this.now)) this.open(this.list[0]); this.sort();
  }
  /** The page scrolled, so the slide was none: the setting goes that this slide made. */
  back(from: Entry) { if (from !== this.now && !this.now.test) this.list.splice(this.list.indexOf(this.now), 1); this.now = from; }
  mark(letter: string) { const m = this.now.marks; if (!m.delete(letter)) m.add(letter); }

  /** All settings and marks in one line, to copy or to read out. */
  line(letters = VERSION) {
    const shut = this.list.filter(x => x.test && !x.seen).map(x => x.name.slice(5));
    const say = this.list.filter(x => x.test ? x.seen : x.marks.size || x === this.now).map(x => {
      const wrong = TEN.filter(c => x.marks.has(c)), values = ALL.filter(([k]) => k in x.s).map(([k, n]) => `${n.toLowerCase()} ${x.s[k]}`).join(', ');
      return `${x.name}${x.test ? '' : ` (${values}, a with ${aOf(x.s) ? 'one storey' : 'two storeys'}, g with ${gOf(x.s) ? 'two storeys' : 'one storey'}${x.s.whole ? ', whole as in letters 10f' : ''}${sayStyle(x.s)}${sayDeco(x.s.deco)})`}: ${wrong.length ? `wrong ${wrong.join(' ')}` : 'opened, no letter marked'}.`;
    });
    return [`Letters ${letters}.`, ...say, ...(shut.length ? [`Not opened: Test ${shut.join(', ')}.`] : []), ...(this.earlier ? [this.earlier] : [])].join(' ');
  }

  pack(): Packed { return { letters: VERSION, earlier: this.earlier, mines: this.mines, at: this.list.indexOf(this.now), store: this.list.map(x => ({ ...x, marks: [...x.marks] })) }; }
  /** Marks for older letters say nothing about these ones: they go from the buttons and stay in the line. The settings stay. Throws when it is the memory of a page with other tests. */
  unpack(p: Packed) {
    if (p.store.filter(x => x.test).length !== TESTS.length) throw Error('other tests');
    const same = p.letters === VERSION; p = { ...p, store: p.store.map((x, i) => ({ ...x, id: x.test ? `test${i + 1}` : x.id ?? newId(), t: x.t ?? 0, s: { ...x.s, g: gThen(x.s, p.letters) } })) }; /* first of all, so that the line for older letters says what was drawn too */ this.earlier = p.earlier ?? '';
    if (!same && p.store.some(x => x.marks.length)) { this.list = p.store.map(x => ({ ...x, marks: new Set(x.marks) }) as Entry); this.now = this.list[p.at]; this.earlier = this.line(p.letters ?? (p.store.some(x => 'trap' in x.s) ? '4' : '3')); } // a page before 4b did not say which letters it had
    this.list = p.store.map((x, i) => ({ ...x, seen: x.seen && (same || !x.test || i === p.at), s: x.test ? { ...TESTS[i] } : sinceThen(x.s, p.letters), marks: new Set(same ? x.marks : []) }) as Entry);
    this.now = this.list[p.at] ?? this.list[0]; this.now.seen = true; this.mines = p.mines;
  }
}
