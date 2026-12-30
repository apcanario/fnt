// The page of the letter test: a text in the made font, fixed settings, sliders, ten letters to judge, one font file.
import { VERSION } from './engine/letters.ts';
import { about, choose, drawnOf, faded, intensityOf, load, ready, resting, weightEnds } from './engine/shape.ts';
import { SHAPES, type StyleName } from './engine/styles.ts';
import { ALL, aOf, ends, gOf, inside, MORE, NAMES, shown as seen, STOPS } from './engine/sliders.ts';
import { TEN } from './engine/tests.ts';
import type { Setting, SliderKey } from './engine/types.ts';
import { fontFile } from './font/build.ts';
import { LOOK } from './look.ts';
import { appSave, inApp } from './native.ts';
import { liveFont, missing } from './ui/live-font.ts';
import { decoGroup } from './ui/deco-group.ts';
import { Device } from './ui/device.ts';
import { codeIn, fontOf, linkOf } from './ui/link.ts';
import type { Frame } from './ui/rows.ts';
import { Settings, type Entry, type Packed } from './ui/settings.ts';
import { slider } from './ui/slider.ts';
import { steps } from './ui/steps.ts';

const $ = <E extends HTMLElement = HTMLElement>(q: string) => document.querySelector<E>(q)!, $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const say = $<HTMLTextAreaElement>('#say'), label = Object.fromEntries(ALL), shown = () => $$('.dark [data-t]').map(e => e.textContent).join('');
const DESK = matchMedia('screen and (min-width: 900px) and (min-height: 560px)'); // the letters beside the sliders: the same condition is in app.css and in ui/deco-group.css
let all = new Settings(), sliding = false, odd = '', frame: Frame | null = null; // frame: the named places of a theme (docs/themes.md); null on the page of fnt. odd: what is wrong with the link that a person opened
const device = new Device(() => localStorage);

// ---- the decorative letters ----
const group = decoGroup({ setting: () => faded(all.now.s), text: () => say.value, noSerifs: () => set('serifs', 0), change: deco => { frame?.bring(all.now.s.deco, deco); all.own(); all.now.s.deco = deco; show(); font.paint(); } });
$('#sliders').closest('section')!.after(group.e);

// ---- the font ----
// The drawings of a style come when it is chosen. Until they are there the last picture stays; when they do not come, the base letter shows
let asked: StyleName | undefined, lost: StyleName | undefined, wait = 0;
const spoken = (k: string, value: number, text: string) => text && LOOK.value(k, value, text); // what stands behind a slider
const failed = () => !!lost && lost === all.now.s.style && !ready(lost), held = (s: Setting, k: SliderKey | 'a' | 'g') => !failed() && resting(s, k); // with no drawings the base letter shows, and all its sliders work
function letters(): Setting | null {
  const { s } = all.now; if (ready(s.style)) { clearTimeout(wait); asked = lost = undefined; return s; } if (s.style === lost) return { ...s, style: undefined }; if (s.style === asked) return null;
  const style = asked = s.style!; clearTimeout(wait);
  wait = window.setTimeout(() => load(style).catch(e => { console.warn(e); if (all.now.s.style === style) lost = style; }).then(() => { if (asked === style) asked = undefined; if (all.now.s.style === style) { show(); font.paint(); } }), sliding ? 120 : 0); return null; // a finger on its way to another stop takes nothing
}
const font = liveFont(() => ({ s: letters(), text: say.value + shown() + TEN.join('') + 'a' + (frame?.text ?? '') }), () => { words(); remember(); });
function words() {
  const top = missing(say.value), page = missing(shown()), hint = odd || (top.length ? '' : failed() ? `${about(lost!).name} did not load. Choose it again to try.` : group.hint() || (device.ok || all.list.every(x => x.test) ? '' : 'Your fonts are not kept: the storage of this device is full or off. Copy their links.'));
  $('#lack').textContent = !odd && top.length ? 'Not drawn yet: ' + top.join(' ') : hint || 'Tap the text to write your own.'; $('#lack').classList.toggle('no', !!top.length || !!hint); $('#lack').classList.toggle('hint', !!hint);
  $('#lack2').textContent = page.length ? 'Not drawn yet: ' + page.join(' ') : ''; fit();
}
function fit() { if (frame) { frame.fit(); return; } // the box keeps its height, so nothing below jumps; long text gets smaller
  for (let z = DESK.matches ? Math.min(120, innerWidth >> 4) : innerWidth < 760 ? 52 : 64; z >= 16; z -= 3) { say.style.fontSize = z + 'px'; if (say.scrollHeight <= say.clientHeight + 2) break; }
  const shows = $$('.show'), box = shows[0].parentElement!.style; box.removeProperty('--less');
  if (DESK.matches) for (let k = 0.94; k > 0.39 && shows.some(e => e.scrollHeight > e.clientHeight); k -= 0.06) box.setProperty('--less', `${k}`); // the sample beside the sliders is whole too
  $('header').style.marginBottom = `${29 - $('#lack').offsetHeight}px`; // a hint with a second line lies over the page, so nothing below jumps
}

// ---- the sliders ----
const isMore = (k: SliderKey) => MORE.some(m => m[0] === k);
const gap = (k: SliderKey) => STOPS[k] ? 100 / (STOPS[k].length - 1) : 1; // from one place of a slider to the next, in the numbers inside. seen(): the same place on the page, where each slider goes from 0 to 100
// Shape: the stops are styles. Intensity: how far the letters go to the style
let first: { from: Entry; style?: StyleName; whole?: true } | undefined; // the mark of a kept g, for a slide over other styles that ends on the first one
const back = () => { const from = all.now, { style, much, shape, whole } = from.s; first = { from, style, whole }; return () => { all.back(from); from.s = { ...from.s, style, much, shape }; if (whole) from.s.whole = whole; if (!style) delete from.s.style; if (much === undefined) delete from.s.much; lost = undefined; show(); font.paint(); }; };
const hold = (on: boolean) => { sliding = on; font.fast(on); if (!on) { show(); font.paint(); } }, stop = 100 / (SHAPES.length - 1), stopOf = (s: Setting) => Math.max(0, SHAPES.indexOf(s.style));
const shape = slider('Shape', { step: stop, page: stop, value: () => stopOf(all.now.s) * stop, hold, start: back, to: v => {
  const style = SHAPES[Math.round(Math.max(0, Math.min(100, v)) / stop)]; if (style === all.now.s.style) return; lost = undefined; all.own(); choose(all.now.s, style); if (first?.whole && first.from === all.now && first.style === style) all.now.s.whole = true; font.paint(); show();
} }), pick = steps(shape.e, 'shape', d => shape.e.dispatchEvent(new KeyboardEvent('keydown', { key: d < 0 ? 'ArrowLeft' : 'ArrowRight' })));
const much = slider('Intensity', { step: 1, page: 10, value: () => all.now.s.much ?? 0, hold, start: back, to: v => {
  const to = Math.round(Math.max(0, Math.min(100, v))); if (!all.now.s.style || to === (all.now.s.much ?? 0)) return; all.own(); all.now.s.much = to; show(); font.paint();
} });
const rows = ALL.flatMap(([k, name]) => {
  if (k === 'shape') { $('#sliders').append(pick.e, much.e); return []; } // from circles to even widths, the Shape up to December 2026: from 0 to 50 it is the style Round. A kept setting over 50 still has it, and no slider moves it
  const row = slider(name, {
    step: seen(k, gap(k)) - seen(k, 0), page: seen(k, Math.round((ends(k)[1] - ends(k)[0]) / 10)) - seen(k, 0), value: () => seen(k, all.now.s[k]), to: v => set(k, inside(k, v)),
    hold: on => { sliding = on; font.fast(on); if (on) return; show(); const { print, corners, trap } = all.now.s; if (print || corners || trap) font.paint(); }, // the last picture has all points
    start: () => { const from = all.now, v = from.s[k]; return () => { all.back(from); from.s[k] = v; show(); font.paint(); }; },
  });
  $(isMore(k) ? '#more' : '#sliders').append(row.e); return [{ k, row }];
});
function set(k: SliderKey, to: number) {
  if (held(all.now.s, k)) return;
  const [lo, hi] = ends(k), v = Math.round(Math.max(lo, Math.min(hi, to)) / gap(k)) * gap(k);
  if (v !== all.now.s[k]) { all.own(); all.now.s[k] = v; font.paint(); } show();
}

// the form of a and of g: sliders with two places. Only a touch here changes the form
const FORMS = ['a', 'g'] as const, STOREYS = { a: ['Two storeys', 'One storey'], g: ['One storey', 'Two storeys'] };
const form = (k: 'a' | 'g', s: Setting) => k === 'g' ? gOf(s) : aOf(s), rest = (k: 'a' | 'g', s: Setting) => s.style && held(s, k) ? `rests with ${about(s.style).name}` : s.deco?.two ? 'rests with mixed letters' : k === 'a' && aOf({ ...s, a: 100 }) !== 100 ? `two storeys at ${STOPS.bends![Math.round(s.bends / gap('bends'))]}` : ''; // why it does nothing now
const setForm = (k: 'a' | 'g', v: number) => { const to = v < 50 ? 0 : 100; if (rest(k, all.now.s) || to === all.now.s[k]) return; all.own(); all.now.s[k] = to; show(); font.paint(); };
const forms = FORMS.map(k => {
  const row = slider(`Form of ${k}`, {
    step: 100, page: 100, value: () => form(k, all.now.s), hold: on => { sliding = on; font.fast(on); if (!on) { show(); font.paint(); } },
    to: v => setForm(k, v),
    start: () => { const from = all.now, v = from.s[k]; return () => { all.back(from); from.s = { ...from.s, [k]: v }; show(); font.paint(); }; },
  });
  $('#forms').append(row.e); return { k, row };
});

// ---- what the page shows ----
let listed = 0; // how many settings the lists show
let missed = false; // another tab changed a font while a finger was on a slider here
let undo: { font: Entry; at: Entry } | null = null, seenNow: Entry | null = null; // undo: the font that was deleted, until another one opens
function show() {
  if (missed && !sliding) again();
  const { s, marks, name, test } = all.now;
  const style = s.style && about(s.style), drawn = drawnOf(s), n = stopOf(s), note = ready(s.style) ? '' : failed() ? 'not loaded' : 'loading'; shape.show({ value: n * stop, say: spoken('shape', n * stop, style?.name ?? 'None'), note }); pick.show({ first: !n, last: n === SHAPES.length - 1, busy: note === 'loading', say: [style?.name ?? 'None', note].filter(Boolean).join(', ') }); much.show({ value: s.much ?? 0, say: spoken('intensity', s.much ?? 0, `${s.much ?? 0}`), note: style ? '' : 'needs a Shape', off: !style });
  for (const { k, row } of rows) { const off = held(s, k), [thin, thick] = k === 'weight' && drawn && intensityOf(s) === 100 ? weightEnds(drawn) : [-1e9, 1e9], full = s.weight > thick ? 'thickest' : s.weight < thin ? 'thinnest' : '', rests = k === 'cut' && s.bends > 0, asks = k === 'serifs' && s.serifs > 0 && Object.keys(s.deco?.forms ?? {}).length > 0; row.show({ value: seen(k, s[k]), say: off ? '' : spoken(k, seen(k, s[k]), STOPS[k]?.[Math.round(s[k] / gap(k))] ?? (rests ? undefined : NAMES[k]?.[s[k]]) ?? `${Math.round(seen(k, s[k]))}`), off, note: off || full ? `${full || 'rests'} with ${style!.name}` : rests ? `rests with ${label.bends}` : asks ? 'changed letters need 0' : '' }); }
  for (const { k, row } of forms) row.show({ value: form(k, s), say: rest(k, s) ? '' : STOREYS[k][form(k, s) / 100], note: rest(k, s), off: held(s, k) });
  if (sliding && listed === all.list.length) return; listed = all.list.length; // while a finger moves, only the sliders change
  if (!sliding) group.show();
  const mine = all.list.filter(x => !x.test); chips($('#tests'), all.list.filter(x => x.test)); chips($('#mine'), mine);
  $('#nomine').hidden = mine.length > 0 || !!named; $('#mine').hidden = !mine.length || !!named; if (undo?.at !== all.now) undo = null; $<HTMLButtonElement>('#name').disabled = test; $<HTMLButtonElement>('#drop').disabled = test && !undo; put('#drop', undo ? 'undrop' : 'drop', undo ? 'Undo delete' : 'Delete'); if (seenNow !== all.now) { seenNow = all.now; near(); $('#address').hidden = true; }
  $('#which').textContent = `Tap each letter that is wrong in ${name}. Tap again to undo.`;
  [...$('#ten').children].forEach((b, i) => { const on = marks.has(TEN[i]); b.setAttribute('aria-pressed', `${on}`); b.setAttribute('aria-label', TEN[i] + (on ? ', marked wrong' : '')); });
  $('#line').textContent = all.line(); frame?.show(); remember();
}
function put(q: string, word: Parameters<Frame['put']>[1], text: string) { if (frame) frame.put($(q), word); else $(q).textContent = text; } // a word that changes in a key
function chips(box: HTMLElement, list: Entry[]) {
  const key = JSON.stringify(list.map(x => [x.id, x.name])); // two fonts can have one name
  if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...list.map(({ id, name, test }) => { const b = button(test ? name.slice(5) : name, () => { undo = null; go(all.list.find(x => x.id === id)!); }); b.ariaLabel = name; return b; })); }
  list.forEach((x, i) => box.children[i].setAttribute('aria-pressed', `${x === all.now}`));
}
function near() { if (frame) { frame.near(); return; } const box = $('#mine'), b = box.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), { left, right } = box.getBoundingClientRect(); if (b && (b.left < left || b.right > right)) box.scrollLeft += b.left - left - Math.max(0, right - left - b.width) / 2; } // the open font is in sight among many
if (!LOOK.rows) { // a finger moves the row of fonts to the side; on a desktop the mouse holds it too. A click without a move opens a font
  const box = $('#mine'); let x0 = 0, from = 0, held = false, moved = false;
  box.addEventListener('pointerdown', e => { moved = false; held = DESK.matches && e.pointerType === 'mouse' && !e.button; x0 = e.clientX; from = box.scrollLeft; });
  box.addEventListener('pointermove', e => { if (!held) return; if (!e.buttons) { held = false; return; } if (!moved) { if (Math.abs(e.clientX - x0) < 8) return; moved = true; box.setPointerCapture(e.pointerId); } box.scrollLeft = from + x0 - e.clientX; });
  for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { held = false; });
  box.addEventListener('click', e => { if (moved && e.detail) { e.stopPropagation(); e.preventDefault(); } moved = false; }, true);
}
function button(text: string, tap: () => void) { const b = document.createElement('button'); b.textContent = text; b.onclick = tap; return b; }
let glides = 0; // the bars go to the places of another setting, and do not jump
function go(x: Entry) { lost = undefined; document.body.classList.add('glide'); clearTimeout(glides); glides = window.setTimeout(() => document.body.classList.remove('glide'), 350); all.open(x); show(); font.paint(); }
function tell(q: string, text: string) { $(q).textContent = text; setTimeout(() => { if ($(q).textContent === text) $(q).textContent = ''; }, 5000); }

$('#drop').onclick = () => {
  if (undo) { all.undrop(undo.font); undo = null; go(all.now); $('#told').textContent = `${all.now.name} is back.`; return; }
  const font = all.now; if (font.test) return; all.drop(); device.drop(font.id); undo = { font, at: all.now }; go(all.now); $('#told').textContent = `${font.name} is deleted.`;
};
// a new name: a field in the place of the fonts, so nothing below moves
const naming = $('#naming'), field = $<HTMLInputElement>('#naming input'); let named: Entry | null = null;
function endName(keep: boolean, focus = false) { const x = named; if (!x) return; named = null; if (keep) all.rename(x, field.value); naming.hidden = true; show(); near(); if (focus) $('#name').focus({ preventScroll: true }); }
$('#name').onmousedown = e => { if (named) e.preventDefault(); }; // the tap itself ends it, not the lost focus before it
$('#name').onclick = () => { if (named) { endName(true, true); return; } named = all.now; field.value = named.name; naming.hidden = false; show(); field.focus(); field.select(); };
naming.onsubmit = e => { e.preventDefault(); endName(true, true); }; field.onblur = () => { if (document.hasFocus()) endName(true); };
field.onkeydown = e => { if (e.key === 'Escape') endName(false, true); };

for (const c of TEN) $('#ten').append(button(c, () => { all.mark(c); show(); }));

// ---- take it along ----
/** Copies the text of an element. False: the browser refused, and the text is marked for a finger. */
async function copy(e: HTMLElement): Promise<boolean> {
  try { await navigator.clipboard.writeText(e.textContent); return true; } catch {
    const hidden = e.hidden, r = document.createRange(), q = getSelection()!; e.hidden = false; r.selectNodeContents(e); q.removeAllRanges(); q.addRange(r);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* the page says what to do */ }
    if (ok) e.hidden = hidden; return ok;
  }
}
let linked = 0, resulted = 0;
$('#copy').onclick = async () => {
  const ok = await copy($('#line')); tell('#copied', ok ? 'Copied.' : 'Marked. Hold the text to copy it.');
  if (frame) { frame.put($('#copy'), ok ? 'copied' : 'hold'); clearTimeout(resulted); resulted = window.setTimeout(() => { frame!.put($('#copy'), 'result'); show(); }, 5000); }
};
$('#link').onclick = async () => {
  $('#address').textContent = linkOf(all.now.s, inApp() ? null : location.href); $('#address').hidden = true; const ok = await copy($('#address'));
  put('#link', ok ? 'copied' : 'hold', ok ? 'Copied' : 'Hold it below'); $('#told').textContent = ok ? `The link of ${all.now.name} is copied.` : 'The link is marked below. Hold it to copy it.'; clearTimeout(linked); linked = window.setTimeout(() => { put('#link', 'link', 'Copy link'); }, 5000);
};
let saving = false;
$('#save').onclick = async () => {
  if (saving) return; saving = true; // a second tap makes no second file
  const now = structuredClone(all.now.s), { deco, style, much, whole, ...s } = now, { name } = all.now, code = ([...Object.values({ ...s, g: gOf(s) }), ...[...(deco ? JSON.stringify(deco) : '') + (style ? `${style}${much}${whole ? 'g' : ''}` : '')].map(c => c.charCodeAt(0))].reduce((h, v) => Math.imul(h, 31) + v | 0, 7) >>> 0).toString(36).slice(-3).toUpperCase(), family = `Letter ${name} ${code}`; // the code: another setting is another name, or a computer keeps the old font
  tell('#saved', 'Making the file.'); await frame?.saving('making'); let bad = 'The file was not made. Tap Save TTF again.';
  try {
    const bytes = await fontFile(now, family), file = family.replace(/ /g, '-').replace(/[\\/:*?"<>|]/g, '_') + '.ttf', type = 'font/ttf', save = appSave();
    if (save) { // the Android app: a web view has no download
      bad = 'The file was not saved. Is the phone full?'; const kept = await save({ name: file, type, bytes }); tell('#saved', kept ? `${kept} is in your downloads.` : `Choose where ${file} goes.`);
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = file;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); tell('#saved', inApp() ? `Look for ${file} in your downloads.` : `${file} is in your downloads.`); // an app with no plugin may have no downloads
    } frame?.saving('saved', inApp()); if (lost) { show(); font.paint(); } // its drawings came with the file
  } catch (e) { console.error(e); $('#saved').textContent = bad; frame?.saving('save', true); }
  saving = false;
};

// ---- the memory of the tab: a reload keeps the work. The fonts are on the device too (ui/device.ts), and nothing is sent ----
type Memory = Packed & { say: string; t: string[] };
function remember() {
  if (sliding) return; const { ok } = device, mine = all.list.filter(x => !x.test); device.keep(mine.map(x => ({ id: x.id, name: x.name, s: x.s, marks: [...x.marks] })), all.now.id, VERSION, (id, t) => { mine.find(x => x.id === id)!.t = t; }); if (ok !== device.ok) words(); // first, so that the tab knows the same time
  const m: Memory = { ...all.pack(), say: say.value, t: $$('.dark [data-t]').map(e => e.textContent) };
  try { history.replaceState(m, ''); } catch { /* too often for the browser: the next change tries again */ }
}
function write(t: string, text: string) { for (const e of $$(`[data-t="${t}"]`)) if (e.textContent !== text) e.textContent = text; }
function recall() { // an older page may have kept it in another shape: then the page starts new
  const m = history.state as Memory | null; let mine = false;
  if (m?.store) try { const kept = new Settings(); kept.unpack(m); m.t.forEach((text, i) => write(`${i}`, text)); say.value = m.say; all = kept; mine = true; } catch { /* start new */ }
  const open = sync(); if (!mine) { const x = all.list.find(x => x.id === open); if (x) all.open(x); } // a new tab begins with the font that was open last
}
function sync() { const { fonts, gone, open } = device.read(); all.take(fonts, gone, x => device.same({ ...x, marks: [...x.marks] })); return open; }
function arrive() { // a link: its font opens as one of the person, and the address is clean again, so a reload does not open it one more time
  const code = codeIn(location.hash); if (code === null) return; const s = fontOf(code); odd = '';
  if (s && s !== 'newer') { all.openLink(s); lost = undefined; $('#told').textContent = `${all.now.name} is open, from the link.`; }
  else { odd = s ? 'A newer version of this page made the link. Reload the page, then open it again.' : 'This link opens no font: a part of it is missing or changed. Ask for it again.'; for (const on of ['pointerdown', 'keydown']) addEventListener(on, () => { if (odd) { odd = ''; words(); } }, { once: true }); }
  try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* it opens the same font again */ }
}
// another tab changed a font, or this page comes back from the memory of the browser
const again = () => { missed = sliding; if (sliding) return; const { now } = all, was = JSON.stringify(now.s); sync(); show(); if (now !== all.now || was !== JSON.stringify(now.s)) font.paint(); };
addEventListener('storage', e => { if (Device.isFont(e.key)) again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); });
addEventListener('hashchange', () => { if (codeIn(location.hash) === null) return; endName(true); arrive(); go(all.now); });

say.addEventListener('input', font.paint);
for (const e of $$('[data-t]')) e.addEventListener('input', () => { write(e.dataset.t!, e.textContent); font.paint(); });
for (const e of $$('.dark [data-t]')) write(e.dataset.t!, e.textContent);
$('#version').textContent = `letters ${VERSION}`; 
if (LOOK.rows) {
  frame = LOOK.rows({
    now: () => all.now, version: VERSION, deco: group.e,
    sliders: [...rows.map(({ k, row }) => ({ id: k as string, name: label[k], more: isMore(k), e: row.e })), { id: 'shape', name: 'Shape', more: false, e: pick.e }, { id: 'intensity', name: 'Intensity', more: false, e: much.e }].sort((a, b) => a.e.compareDocumentPosition(b.e) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1), // as they stand on the page
    form: { at: k => form(k, all.now.s), rests: k => rest(k, all.now.s), to: setForm }, rename: (x, name) => { all.rename(x, name); show(); },
  });
  document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]').forEach(m => { m.content = LOOK.bar[m.media.includes('light') ? 'light' : 'dark']; });
}
recall(); arrive(); addEventListener('resize', fit); DESK.addEventListener('change', near); show(); font.paint(); document.fonts.ready.then(near); // the names get another width when the font of the page is there

// Not in the Android app: all files are in it, and a copy of them in the web view could show the page of an older app
if (LOOK.offline && import.meta.env.PROD && 'serviceWorker' in navigator && !inApp()) navigator.serviceWorker.register('./sw.js').catch(() => {});
console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn
