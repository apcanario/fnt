// Kerning in groups: glyphs whose pairs are nearly the same share one row, or one column, of a small table.
// No name of a letter is in here. The groups come from the numbers, so a new form of a letter finds its own place.

/** [left glyph, right glyph, units of the file] */
export type Kern = [number, number, number];
/** A pair of the table is at most this far from the rule, in units of the file (2 of them are one unit of the drawing). */
export const OFF = 4;
/** first, second: the glyphs of each group. A glyph of `second` that is in no group has no kerning. value[f][s]: for group f before group s. */
export interface Groups { first: number[][]; second: number[][]; value: number[][] }

interface Group { of: number[]; lo: Int16Array; hi: Int16Array }
// puts each line with the first group that it fits: the lowest and the highest number at each place stay within `wide`
function join(lines: Group[], wide: number): Group[] {
  const out: Group[] = [];
  for (const { of, lo, hi } of lines) {
    const g = out.find(g => { for (let i = 0; i < lo.length; i++) if (Math.max(g.hi[i], hi[i]) - Math.min(g.lo[i], lo[i]) > wide) return false; return true; });
    if (!g) { out.push({ of: [...of], lo: lo.slice(), hi: hi.slice() }); continue; }
    g.of.push(...of); for (let i = 0; i < lo.length; i++) { g.lo[i] = Math.min(g.lo[i], lo[i]); g.hi[i] = Math.max(g.hi[i], hi[i]); }
  }
  return out;
}

export function groups(kern: Kern[]): Groups {
  const A = [...new Set(kern.map(k => k[0]))].sort((a, b) => a - b), B = [...new Set(kern.map(k => k[1]))].sort((a, b) => a - b), at = new Map(A.map((a, i) => [a, i])), to = new Map(B.map((b, i) => [b, i]));
  const V = A.map(() => new Int16Array(B.length)); for (const [a, b, v] of kern) V[at.get(a)!][to.get(b)!] = v;
  const rows = join(A.map((a, i) => ({ of: [a], lo: V[i], hi: V[i] })), OFF); // half of the room for the rows, the rest for the columns
  const cols = join(B.map((b, j) => ({ of: [b], lo: Int16Array.from(rows, r => r.lo[j]), hi: Int16Array.from(rows, r => r.hi[j]) })), 2 * OFF);
  return { first: rows.map(r => r.of), second: cols.map(c => c.of), value: rows.map((_, i) => cols.map(({ lo, hi }) => Math.max(-lo[i], hi[i]) <= OFF ? 0 : Math.round((lo[i] + hi[i]) / 2))) };
}
