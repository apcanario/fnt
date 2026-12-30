// One app, more than one theme (docs/themes.md). A theme is a folder with the sheets of the page and front/theme.js; tools/themed.mjs --theme lays it over the app.
// What a theme can say stands here, and each thing has the answer of fnt, so an empty theme is fnt. A theme gives values and places: it draws no letter, makes no font and saves nothing.
import own from './front/theme.ts';
import type { Group, Rows, Word } from './ui/rows.ts';

export interface Look {
  /** The name on the page. */
  name: string;
  /** The name of its fonts in the storage. A theme needs one of its own, so that two homes on one site never touch what the other saved. Null: the names of fnt. */
  key: string | null;
  /** { name: html } for the empty places `bar-start` and `bar-end`. A place that gets nothing is not on the page. */
  slots: Partial<Record<'bar-start' | 'bar-end', string>>;
  /** The groups in their order. Each one stands one time. */
  groups: Group[];
  /** Other words for those of src/ui/rows.ts, by their name there. */
  words: Partial<Record<Word, string>>;
  /** What stands behind a slider: `value` is its place from 0 to 100, `text` what fnt says there. */
  value(slider: string, value: number, text: string): string;
  /** The html in a key, such as a sign beside its word; null: the word. */
  face(key: Word, word: string): string | null;
  /** The colour of the bar of the browser. */
  bar: { dark: string; light: string };
  /** The app keeps itself for a start with no network. Off in a themed build: the home does that, or nobody. */
  offline: boolean;
  /** One time, when the page stands. */
  start(root: HTMLElement): void;
  /** After each change of what stands in the places, and of a word in a key. */
  drawn(root: HTMLElement): void;
  /** The named places. Only the build of a theme gives them, so the page of fnt does not load them. */
  rows: Rows | null;
}
/** What a theme gives, or a function that gives it. */
export type Said = Partial<Look> | (() => Partial<Look>);

const said = own as Said;
export const LOOK: Look = {
  name: 'fnt', key: null, slots: {}, groups: ['sliders', 'more', 'deco', 'letter', 'wrong'], words: {}, value: (_slider, _value, text) => text, face: () => null, bar: { dark: '#0a0a0c', light: '#f5f4f0' }, offline: true, start() {}, drawn() {}, rows: null,
  ...(typeof said === 'function' ? said() : said),
};
if (LOOK.rows && !LOOK.key) throw new Error('the theme has no key: its fonts would mix with those of fnt');
/** The name of a thing in the storage of the device. Every name goes through here (tests/look.test.mjs). */
export const stored = (name: string, key = LOOK.key) => key ? `${key} ${name}` : name;
