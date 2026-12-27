// A link to a font: its whole setting in one short code behind the # of the address, so no server gets it. What may never change here: docs/decisions/0002-the-link.md.
import type { Form } from '../engine/deco.ts';
import { known } from '../engine/shape.ts';
import { START } from '../engine/sliders.ts';
import type { StyleName } from '../engine/styles.ts';
import type { Setting, SliderKey } from '../engine/types.ts';

// ---- the one list. Links stay in messages for years: a new thing goes to the END, with a new version in COUNT. Nothing moves, goes, or gets another meaning ----
/** Each slider with the farthest ends that it ever had. An end that moves out moves here too; one that moves in stays here, so its old links open as they are (rule 5). A number past these was made by no page, and the letters cannot be drawn from some of them. */
export const SLIDER: [SliderKey, number, number][] = [['weight', 0, 137], ['width', -40, 160], ['contrast', 0, 107], ['serifs', 0, 100], ['shape', 0, 100], ['bends', 0, 100], ['corners', 0, 150], ['print', 0, 100], ['spacing', -38, 134], ['thick', -40, 150], ['curve', 0, 100], ['ap', 0, 100], ['cut', 0, 100], ['xh', -25, 150], ['asc', -10, 150], ['desc', -35, 147], ['cap', -50, 150], ['capw', -15, 150], ['trap', 0, 100], ['point', 0, 100]];
/** The number of a style is its place here, from 1 on; 0 is None. The order on the page is another list, and can change. */
export const STYLE: StyleName[] = ['round', 'pen', 'roman', 'circle', 'roadsign', 'screen', 'compass', 'gothic', 'melted', 'slit', 'track', 'creatrio', 'cassiopeia', 'bell', 'vowels', 'misfits', 'halves', 'rings', 'gone', 'kites', 'maze'];
/** One bit for each decorative form of each letter. */
export const BOX = `A none,A low,A bent,A dot,A arch,A cut,B cut,B fill,C dot,D cut,D fill,E bars,E arch,F bars,H line,H cut,I feet,J feet,K cut,M line,M arch,M cut,N second,N arch,N cut,O line,O slash,O dot,O diamond,O six,O fill,P notch,P cut,P fill,Q slash,Q fill,R notch,R cut,R fill,S cut,T feet,U closed,V closed,W closed,W arch,X closed,X cut,Y closed,0 slash,0 dot,a cut,a fill,b cut,b fill,d cut,d fill,h cut,m cut,n cut,o line,o dot,o diamond,o fill,p cut,p fill,q cut,q fill,r cut,u cut`.split(',');

interface Field { bits: number; get(s: Setting): number; set(s: Setting, v: number): void }
const need = (ok: unknown) => { if (!ok) throw Error('no such font'); }, deco = (s: Setting) => s.deco ??= { forms: {}, two: false };
const LIST: Field[] = [
  { bits: 14, get: () => 0, set: (_, v) => need(!v) }, // the number for the wear of Old print. There is one wear today: 0
  ...SLIDER.map(([k, least, most]): Field => ({ bits: 8, get: s => Math.round(s[k]) + 64, set: (s, v) => { need(v - 64 >= least && v - 64 <= most); s[k] = v - 64; } })), // the numbers inside, from -64 to 191: not counted from the ends of the slider, which can move
  { bits: 1, get: s => +(s.a >= 50), set: (s, v) => { s.a = 100 * v; } },
  { bits: 1, get: s => +((s.g ?? 0) >= 50), set: (s, v) => { s.g = 100 * v; } },
  { bits: 8, get: s => known(s.style) ? STYLE.indexOf(s.style) + 1 : 0, set: (s, v) => { if (!v) return; need(known(STYLE[v - 1])); s.style = STYLE[v - 1]; s.much = 0; } },
  { bits: 7, get: s => known(s.style) ? Math.round(s.much ?? 0) : 0, set: (s, v) => { need(v <= 100); if (s.style) s.much = v; } },
  { bits: 1, get: s => +!!(s.whole && known(s.style)), set: (s, v) => { if (v) s.whole = true; } },
  { bits: 1, get: s => +!!s.deco?.two, set: (s, v) => { if (v) deco(s).two = true; } },
  ...BOX.map((box): Field => { const [c, form] = box.split(' ') as [string, Form]; return { bits: 1, get: s => +(s.deco?.forms[c] === form), set: (s, v) => { if (!v) return; need(!s.deco?.forms[c]); deco(s).forms[c] = form; } }; }),
];
/** How many things of the list each version has. A link of an older version takes START for the later ones, so START never changes after the first link of a thing. */
const COUNT: Record<number, number> = { 1: 96 }, NOW = 1;

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Two characters at the end. A cut or changed link opens no font: that is better than another font. The last one is a letter: a message can leave a - at the end out of the link. */
const check = (code: string) => { let h = 7; for (const c of code) h = Math.imul(h, 31) + ABC.indexOf(c) | 0; h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12; return ABC[h & 63] + ABC[h >>> 6 & 31]; };

/** The code of a setting. Two settings with one code are the same font. */
export function codeOf(s: Setting): string {
  let bits = '', code = ABC[NOW]; for (const f of LIST.slice(0, COUNT[NOW])) bits += f.get(s).toString(2).padStart(f.bits, '0');
  for (let i = 0; i < bits.length; i += 6) code += ABC[parseInt(bits.slice(i, i + 6).padEnd(6, '0'), 2)]; return code + check(code);
}

/** The setting of a code. 'newer': a later version of the page made it. null: it is cut, changed, or no code. */
export function fontOf(code: string): Setting | 'newer' | null {
  if (!/^[\w-]{4,}$/.test(code)) return null; const body = code.slice(0, -2); if (check(body) !== code.slice(-2)) return null;
  const list = LIST.slice(0, COUNT[ABC.indexOf(body[0])] ?? 0); if (!list.length) return 'newer';
  const bits = [...body.slice(1)].map(c => ABC.indexOf(c).toString(2).padStart(6, '0')).join(''), s: Setting = { ...START }; let at = 0;
  if (bits.length !== Math.ceil(list.reduce((n, f) => n + f.bits, 0) / 6) * 6) return null;
  try { for (const f of list) f.set(s, parseInt(bits.slice(at, at += f.bits), 2)); return s; } catch { return null; }
}

const KEY = '#font=', HOME = 'https://apcanario.github.io/fnt/';
/** The whole address. `page`: the one of this page; null in an app, whose own address opens nowhere else. */
export const linkOf = (s: Setting, page: string | null) => (page?.split(/[?#]/)[0] ?? HOME) + KEY + codeOf(s);
/** The code in the # of an address, if there is one. */
export const codeIn = (hash: string) => hash.startsWith(KEY) ? hash.slice(KEY.length) : null;
