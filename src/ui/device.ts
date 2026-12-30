// The fonts of a person on the device: one record for each font, so two open tabs never write over each other's fonts. No page in here.
import type { Setting } from '../engine/types.ts';
import { stored } from '../look.ts';

/** One font as it is kept: the letters say what its numbers meant (settings.ts). t: when it changed last. */
export interface Kept { id: string; t: number; letters: string; name: string; s: Setting; marks: string[] }
type Box = Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'>;
const FONT = stored('fnt.font.'), OPEN = stored('fnt.open'), GONE = 'gone';
let last = 0;
/** A new id. They sort in the order in which the fonts were made. */
export const newId = () => { last = Math.max(last + 1, Date.now()); return last.toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 6).padEnd(4, '0'); };

export class Device {
  /** False: the last write was refused. The storage is full, or the browser gives none. */
  ok = true;
  private wrote = new Map<string, string>(); // what the record of each font says, without its time
  private open = ''; // two open tabs do not take this from each other
  private box: () => Box;
  constructor(box: () => Box) { this.box = box; } // a function: a browser can refuse the storage itself

  /** All fonts, the oldest first, and the ids of those that were deleted. A record that cannot be read is left alone. */
  read(): { fonts: Kept[]; gone: Set<string>; open: string | null } {
    const fonts: Kept[] = [], gone = new Set<string>(); let open: string | null = null;
    try {
      const box = this.box(); open = box.getItem(OPEN);
      for (let i = 0; i < box.length; i++) {
        const key = box.key(i)!; if (!key.startsWith(FONT)) continue; const id = key.slice(FONT.length), text = box.getItem(key)!; if (text === GONE) { gone.add(id); continue; }
        try { const k = { ...JSON.parse(text), id } as Kept; if (k.s && Object.values(k.s).length && typeof k.name === 'string' && Array.isArray(k.marks)) fonts.push(k); } catch { /* the other fonts still open */ }
      }
    } catch { this.ok = false; }
    return { fonts: fonts.sort((a, b) => a.id < b.id ? -1 : 1), gone, open };
  }
  /** The page shows this font as the device has it: nothing to write until it changes. */
  same(x: Omit<Kept, 't' | 'letters'>) { this.wrote.set(x.id, body(x)); }
  static isFont = (key: string | null) => !!key?.startsWith(FONT);
  /** Writes each font that changed, and which one is open. `at` gets the time of each change. One that is refused is tried again the next time. */
  keep(list: Omit<Kept, 't' | 'letters'>[], open: string, letters: string, at: (id: string, t: number) => void = () => {}) {
    try {
      const box = this.box(); let ok = true;
      for (const x of list) {
        const now = body(x); if (this.wrote.get(x.id) === now) continue; const t = Date.now(); at(x.id, t); // a refused one too: then the tab has the later one
        try { const { id, name, s, marks } = x; box.setItem(FONT + id, JSON.stringify({ t, letters, name, s, marks })); this.wrote.set(id, now); } catch { ok = false; }
      }
      this.ok = ok; if (this.open !== open) try { box.setItem(OPEN, open); this.open = open; } catch { this.ok = false; }
    } catch { this.ok = false; }
  }
  /** A mark stays in its place, so that another open tab does not bring the font back. */
  drop(id: string) { this.wrote.delete(id); try { this.box().setItem(FONT + id, GONE); } catch { this.ok = false; } }
}
const body = ({ name, s, marks }: Pick<Kept, 'name' | 's' | 'marks'>) => JSON.stringify([name, s, marks]);
