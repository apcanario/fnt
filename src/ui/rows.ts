// The page in named places, for a theme (docs/themes.md). Only tools/themed.mjs brings this file into a build: the page of fnt has it not.
// The controls are those of the page itself, moved into the places, so what they do stands one time, in src/main.ts. Where the places are: rows.css.
import { FORMS, type Deco } from '../engine/deco.ts';
import { TESTS } from '../engine/tests.ts';
import { build } from '../font/build.ts';
import { LOOK } from '../look.ts';
import type { Entry } from './settings.ts';

export type Group = 'sliders' | 'more' | 'deco' | 'letter' | 'wrong';
const WORDS = {
  sliders: 'Sliders', more: 'More', deco: 'Decorative', letter: 'Letter by letter', wrong: 'Wrong?',
  link: 'Copy link', copied: 'Copied', hold: 'Hold it to copy', menu: 'Menu', done: 'Done', page: 'As a page', save: 'Save TTF', making: 'Making the font', saved: 'Saved', result: 'Copy your result', left: '←', right: '→',
  this: 'This one', rename: 'Rename', own: 'Your own', drop: 'Delete', undrop: 'Undo delete', letters: 'Letters', privacy: 'Privacy policy',
  form: 'Form of a, g', a0: 'a, two storeys', a100: 'a, one storey', g100: 'g, two storeys', g0: 'g, one storey',
};
export type Word = keyof typeof WORDS;
/** What src/main.ts gives: the font that is open, its sliders, and what the page of fnt does in another way. */
export interface App {
  now(): Entry; version: string; deco: HTMLElement;
  sliders: { id: string; name: string; more: boolean; e: HTMLElement }[];
  form: { at(k: 'a' | 'g'): number; to(k: 'a' | 'g', v: number): void; rests(k: 'a' | 'g'): string };
  rename(x: Entry, name: string): void;
}
export interface Frame {
  /** More letters that the font of the page needs. */ text: string;
  show(): void; fit(): void; near(): void;
  /** Another word in a key. */ put(key: Element, word: Word): void;
  /** What Save says: it makes the font, it is done, or it stands as before. `see`: its message is for the eye too. */ saving(state: 'making' | 'saved' | 'save', see?: boolean): Promise<void>;
  /** Forms were chosen: when none of their letters is in the text, they come in front of it. */ bring(was: Deco | undefined, now: Deco | undefined): void;
}
export type Rows = (app: App) => Frame;

const $ = <E extends HTMLElement = HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<E>(q)!;
const el = (tag: string, set: Record<string, string> = {}, ...kids: (Node | string)[]) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(set)) e.setAttribute(k, v); e.append(...kids); return e; };
const TWICE = 400; // ms: the second tap of a double tap is not for what the first one brought

export const rows: Rows = app => {
  let stands = false; // the first drawing is done
  const word = (w: Word) => LOOK.words[w] ?? WORDS[w], still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 900px) and (min-height: 481px)');
  const put = (key: Element, w: Word) => { if (key.getAttribute('data-word') === w) return; key.setAttribute('data-word', w); const html = LOOK.face(w, word(w)); if (html === null) { key.textContent = word(w); key.removeAttribute('aria-label'); } else { key.innerHTML = html; key.setAttribute('aria-label', word(w)); } if (stands) LOOK.drawn(root); };
  const key = (w: Word, tap: () => void) => { const b = el('button', { type: 'button', 'data-key': w }) as HTMLButtonElement; put(b, w); b.onclick = tap; return b; };
  const slot = (name: string, ...kids: (Node | string)[]) => el('div', { 'data-slot': name }, ...kids);
  const given = (name: 'bar-start' | 'bar-end') => { const e = slot(name); e.innerHTML = LOOK.slots[name] ?? ''; e.hidden = !e.innerHTML; return e; };

  // ---- a row that scrolls to the side says so: a key with an arrow at each end that has more ----
  const lanes: { box: HTMLElement; look(): void }[] = [];
  function lane(box: HTMLElement) {
    const e = el('div', { class: 'lane' }, box), go = (d: number) => box.scrollBy({ left: d * Math.max(90, box.clientWidth - 150), behavior: still.matches ? 'instant' : 'smooth' });
    for (const [w, d] of [['left', -1], ['right', 1]] as const) { const b = key(w, () => go(d)); b.classList.add('go'); b.tabIndex = -1; b.ariaHidden = 'true'; e.append(b); } // the keys of a keyboard reach each button in the row itself
    const look = () => { e.toggleAttribute('data-left', box.scrollLeft > 2); e.toggleAttribute('data-right', box.scrollLeft + box.clientWidth < box.scrollWidth - 2); };
    box.classList.add('names'); box.addEventListener('scroll', look, { passive: true }); new ResizeObserver(look).observe(box); lanes.push({ box, look });
    box.addEventListener('focusin', ev => { const b = (ev.target as Element).closest<HTMLElement>('button:focus-visible'); if (b) clear(box, b); });
    box.addEventListener('click', ev => { const b = (ev.target as Element).closest('button'); if (b?.isConnected) clear(box, b); }); return e;
  }
  /** The button comes out from under the arrows. */
  function clear(box: HTMLElement, b: HTMLElement) {
    if (box.scrollWidth <= box.clientWidth + 1) return; const { left, width } = box.getBoundingClientRect(), r = b.getBoundingClientRect(), side = 48;
    if (r.left < left + side) box.scrollLeft += r.left - left - side; else if (r.right > left + width - side) box.scrollLeft += Math.min(r.right - left - width + side, r.left - left - side);
  }

  // ---- the places ----
  const root = el('main', { class: 'places' }), rest = el('div', { hidden: '' }), menu = key('menu', () => door(!root.hasAttribute('data-door'))), see = key('page', () => page(!root.hasAttribute('data-page'))), link = $('#link'), save = $('#save'), drop = $('#drop'), copy = $('#copy'), ten = $('#ten'), result = $('#line');
  const own = lane(el('div', { role: 'group', 'aria-label': 'Tests and your own' }, $('#tests'), $('#mine'))), notes = slot('notes', $('#lack'), $('#lack2'), $('#address'), result, $('#saved'));
  const words = slot('words', $('#say')), pages = slot('page', $('.show.dark'), $('.show.light')), tiles = slot('tiles'), line = slot('line'), field = el('input', { maxlength: '20', 'aria-label': 'Name of this font', enterkeyhint: 'done', autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
  const fact = (w: Word, ...kids: (Node | string)[]) => el('div', { class: 'fact', 'data-fact': w }, el('span', {}, word(w)), ...kids), title = el('b'), version = el('b', {}, app.version), privacy = el('a', { href: 'privacy.html', 'data-key': 'privacy' }, word('privacy'));
  const facts = { rename: fact('rename', field), own: fact('own', $('#nomine')) }, done = key('done', () => door(false));
  const side = slot('door', done, el('div', { class: 'facts' }, el('h2', {}, LOOK.name), fact('this', title), facts.rename, facts.own, drop, fact('letters', version), privacy)); side.setAttribute('role', 'dialog'); side.setAttribute('aria-label', word('menu'));

  // ---- the groups. Each has a pane in the tiles, and one in the line, which is the end of the same pane on a large screen ----
  const deco = (q: string) => $(q, app.deco), panes: Partial<Record<Group, { tiles: HTMLElement; line: HTMLElement; ends: Node[]; names?: HTMLElement }>> = {}, picked: Partial<Record<Group, string>> = { sliders: 'weight', more: 'xh' }; let group: Group = LOOK.groups[0];
  const pane = (g: Group, inTiles: Node[], inLine: Node[]) => { panes[g] = { tiles: el('div', { 'data-pane': g }, ...inTiles), line: el('div', { 'data-pane': g }), ends: inLine }; tiles.append(panes[g]!.tiles); line.append(panes[g]!.line); };
  const FORM = ([['a', 0], ['a', 100], ['g', 100], ['g', 0]] as const).map(([k, v]) => ({ k, v, b: key(`${k}${v}` as Word, () => app.form.to(k, v)) })), why = el('small', { class: 'why' }), forms = el('div', { class: 'ag' }, lane(el('div', { role: 'group', 'aria-label': 'Form of a and g' }, ...FORM.map(x => x.b))), why);
  for (const g of ['sliders', 'more'] as const) {
    const list = [...app.sliders.filter(x => x.more === (g === 'more')).map(x => ({ id: x.id, name: x.name })), ...(g === 'sliders' ? [{ id: 'form', name: word('form') }] : [])];
    const names = el('div', { role: 'group', 'aria-label': word(g) }, ...list.map(({ id, name }) => { const b = el('button', { type: 'button', 'data-pick': id }, name); b.onclick = () => { picked[g] = id; show(); }; return b; }));
    pane(g, [lane(names)], [$(g === 'more' ? '#more' : '#sliders'), ...(g === 'sliders' ? [forms] : [])]); panes[g]!.names = names;
  }
  const top = deco('.top'); deco('details').setAttribute('open', '');
  pane('deco', [lane(deco('.boxes'))], [deco('.wide'), deco('.plain')]); pane('letter', [lane(deco('.strip'))], [lane(deco('.forms'))]);
  pane('wrong', [lane(ten)], [copy]); ten.setAttribute('role', 'group'); ten.setAttribute('aria-label', 'Which letters are wrong?');
  const groups = el('div', { role: 'group', 'aria-label': 'Groups' }, ...LOOK.groups.map(g => { const b = key(g, () => { group = g; show(); near(tiles); }); return b; }));
  for (const [e, w] of [[link, 'link'], [save, 'save'], [drop, 'drop']] as const) { e.dataset.key = w; put(e, w); }
  save.dataset.slot = 'main'; see.dataset.slot = 'second'; see.setAttribute('aria-pressed', 'false'); menu.setAttribute('aria-expanded', 'false'); result.hidden = true;
  root.append(slot('bar', given('bar-start'), el('h1', {}, LOOK.name), link, given('bar-end'), menu), words, pages, notes, slot('own', own), line, tiles, slot('groups', lane(groups)), slot('foot', see, save), side, $('#told'), $('#copied'));
  rest.append(...document.body.childNodes); document.body.append(root, rest);

  // ---- what comes over the words: the menu, and the letters as a page ----
  const under = [words, notes, own.parentElement!, line, tiles, groups.closest<HTMLElement>('[data-slot]')!];
  const quiet = () => { const open = root.hasAttribute('data-door'), paper = root.hasAttribute('data-page'); side.inert = !open; pages.inert = !paper || open; for (const e of under) e.inert = open || e === words && paper; if (stands) LOOK.drawn(root); };
  /** A door that a theme moves is hidden in its first pictures, and takes no focus there. */
  function focus(e: HTMLElement, asked: () => boolean, tries = 20) { if (!asked()) return; e.focus({ preventScroll: true }); if (document.activeElement !== e && tries) requestAnimationFrame(() => focus(e, asked, tries - 1)); }
  function door(open: boolean) { if (open === root.hasAttribute('data-door')) return; if (!open) field.blur(); root.toggleAttribute('data-door', open); menu.setAttribute('aria-expanded', `${open}`); quiet(); focus(open ? done : menu, () => open === root.hasAttribute('data-door')); }
  function page(open: boolean) { root.toggleAttribute('data-page', open); see.setAttribute('aria-pressed', `${open}`); quiet(); }
  addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (root.hasAttribute('data-door')) door(false); else if (root.hasAttribute('data-page')) { page(false); see.focus({ preventScroll: true }); } });
  let at = -TWICE, x0 = 0, y0 = 0; const second = (e: MouseEvent) => { if (e.timeStamp - at < TWICE && (e.type !== 'click' || e.detail) && Math.hypot(e.clientX - x0, e.clientY - y0) < 30) { e.stopPropagation(); e.preventDefault(); } }; // a click of the keyboard has no detail
  for (const type of ['pointerdown', 'mousedown', 'click'] as const) root.addEventListener(type, second, true); // mousedown: it would take the focus
  root.addEventListener('click', () => $('#saved').removeAttribute('data-seen')); // a message of Save goes with the next press
  root.addEventListener('click', e => { if ((e.target as Element).closest('[data-key=menu],[data-key=done],[data-key=page],[data-key=drop],[data-key=save]')) { at = e.timeStamp; x0 = e.clientX; y0 = e.clientY; } });

  // ---- a new name ----
  let named: Entry | null = null; const kept = () => { const x = named; named = null; if (x && field.value !== x.name) app.rename(x, field.value); show(); };
  field.onfocus = () => { named = app.now(); }; field.onblur = () => { if (document.hasFocus()) kept(); };
  field.onkeydown = e => { if (e.key === 'Enter') field.blur(); if (e.key === 'Escape' && named) { e.preventDefault(); field.value = named.name; field.blur(); } };

  // ---- each test shows its own a ----
  TESTS.forEach(async (s, i) => { try { const f = new FontFace(`test${i + 1}`, build(s, { chars: 'a' })); await f.load(); document.fonts.add(f); } catch (e) { console.error(e); } });

  function layout() { for (const p of Object.values(panes)) (wide.matches ? p.tiles : p.line).append(...p.ends); root.toggleAttribute('data-wide', wide.matches); (wide.matches ? tiles : line).prepend(top); }
  function near(box: HTMLElement) { for (const { box: b, look } of lanes) if (box.contains(b)) { const on = b.querySelector<HTMLElement>('[aria-pressed=true]'); if (on) clear(b, on); look(); } }
  function show() {
    const x = app.now(), { s } = x, rests = (group === 'deco' || group === 'letter') && s.serifs > 0; top.hidden = !rests; root.dataset.group = group;
    for (const [g, p] of Object.entries(panes)) { p.tiles.hidden = g !== group; p.line.hidden = g !== group || rests; }
    for (const b of groups.children) b.setAttribute('aria-pressed', `${b.getAttribute('data-key') === group}`);
    for (const g of ['sliders', 'more'] as const) for (const b of panes[g]!.names!.children) b.setAttribute('aria-pressed', `${b.getAttribute('data-pick') === picked[g]}`);
    for (const { id, more, e } of app.sliders) e.hidden = !wide.matches && id !== picked[more ? 'more' : 'sliders'];
    forms.hidden = !wide.matches && picked.sliders !== 'form'; for (const { k, v, b } of FORM) { b.setAttribute('aria-pressed', `${app.form.at(k) === v}`); b.disabled = !!app.form.rests(k); }
    why.textContent = (['a', 'g'] as const).map(k => [k, app.form.rests(k)]).filter(([, w]) => w).map(l => l.join(' ')).join(', '); why.hidden = !why.textContent;
    [...$('#tests').children].forEach((b, i) => { if (!b.firstElementChild) b.innerHTML = `<span class="face" style="font-family:test${i + 1}">a</span>`; });
    title.textContent = x.name; facts.rename.hidden = x.test; facts.own.hidden = !x.test; if (!named) field.value = x.name; drop.hidden = (drop as HTMLButtonElement).disabled;
    const marks = [...x.marks].join(' '); if (!copy.dataset.word || copy.dataset.word === 'result') { copy.dataset.word = ''; put(copy, 'result'); if (marks) { (copy.querySelector('span') ?? copy).textContent = `${word('result')}: ${marks}`; copy.removeAttribute('aria-label'); } }
    result.hidden = true; for (const l of lanes) l.look(); if (!stands) { stands = true; LOOK.start(root); } LOOK.drawn(root);
  }
  /** The words are as large as their place takes, with no word cut. */
  function fit() {
    const say = $('#say'); if (!words.clientHeight) return; let lo = 20, hi = 190;
    while (hi - lo > 1) { const m = lo + hi >> 1; say.style.fontSize = `${m}px`; if (say.scrollHeight <= say.clientHeight && say.scrollWidth <= say.clientWidth) lo = m; else hi = m; } say.style.fontSize = `${lo}px`;
  }
  layout(); quiet(); wide.addEventListener('change', () => { layout(); show(); near(root); fit(); }); new ResizeObserver(fit).observe(words);
  return {
    text: Object.keys(FORMS).join(''), show, fit, near: () => near(own), put,
    async saving(state, seen = false) { root.toggleAttribute('data-making', state === 'making'); put(save, state); $('#saved').toggleAttribute('data-seen', seen); if (state === 'making') await new Promise(r => setTimeout(r, 40)); /* or the word is not on the screen before the work */ else if (state === 'saved') setTimeout(() => { if (save.dataset.word === 'saved') put(save, 'save'); }, 1500); },
    bring(was, now) {
      const say = $<HTMLTextAreaElement>('#say'), fresh = Object.keys(now?.forms ?? {}).filter(c => now!.forms[c] !== was?.forms[c]), base = say.value.normalize('NFD'); if (fresh.length && !fresh.some(c => base.includes(c))) say.value = `${fresh.slice(0, 6).join('')} ${say.value}`;
    },
  };
};
