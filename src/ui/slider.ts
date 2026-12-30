// One slider from 0 to 100, for a finger, a mouse and keys. A finger that goes up or down scrolls the page and moves nothing.
import { noThrow } from '../../lib/strokes.js';

export interface SliderActions {
  step: number;              // from one place to the next. 100 is the whole way; a place can be less than 1 of it
  page: number;              // how far the keys Page up and Page down go: whole places, so that the way back ends where it began
  value(): number;
  to(value: number): void;
  hold(on: boolean): void;   // a finger starts or ends to slide
  start(): () => void;       // called when the finger comes down; gives the way back, for a slide that was a scroll
}
export interface SliderView { value: number; say: string; note: string; off?: boolean } // say: the value in words; note: why it does nothing now; off: it is not active

const SIDE = 16; // the white on each side of the bar, as in app.css. A theme can put the bar beside the name: a tap farther from it moves nothing

export function slider(name: string, on: SliderActions) {
  const e = document.createElement('div'); e.className = 's'; e.tabIndex = 0;
  for (const [k, v] of [['role', 'slider'], ['aria-label', name], ['aria-valuemin', '0'], ['aria-valuemax', '100']]) e.setAttribute(k, v);
  e.innerHTML = '<div class="t"><span class="n"></span><span class="w"></span><span class="v"></span></div><div class="bar"><div class="fill"></div><div class="k"></div></div>';
  const [n, w, v, bar, fill, knob] = ['.n', '.w', '.v', '.bar', '.fill', '.k'].map(q => e.querySelector<HTMLElement>(q)!); n.textContent = name;

  let x0 = 0, sx = 0, sy = 0, v0 = 0, pid: number | null = null, moved = false, far = false, undo = () => {};
  let wide = 1; // the bar as it is when the finger comes down: the word beside it can change its width
  e.addEventListener('pointerdown', ev => { if (pid !== null || ev.button) return; pid = ev.pointerId; x0 = sx = ev.clientX; sy = ev.clientY; v0 = on.value(); wide = bar.clientWidth; moved = far = false; undo = on.start(); });
  e.addEventListener('pointermove', ev => {
    if (ev.pointerId !== pid) return; if (!ev.buttons) { pid = null; if (moved) on.hold(false); return; } // the mouse let go outside
    // The first 15 px of a finger decide, as in Chromium: more up or down than across is a scroll, and takes a small slide back. WebKit can scroll, or stay still, with no pointercancel
    if (ev.pointerType !== 'mouse' && !(moved && far) && Math.hypot(ev.clientX - x0, ev.clientY - sy) > 15) { far = true; if (Math.abs(ev.clientY - sy) >= Math.abs(ev.clientX - x0)) { pid = null; if (moved) { undo(); on.hold(false); } return; } }
    const dx = ev.clientX - sx;
    if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < 1.5 * Math.abs(ev.clientY - sy)) return; moved = true; e.setPointerCapture(ev.pointerId); on.hold(true); sx = ev.clientX; }
    on.to(v0 + (ev.clientX - sx) / wide * 100);
  });
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== pid) return; const box = bar.getBoundingClientRect(); pid = null;
    if (moved) { if (ev.type === 'pointercancel') undo(); on.hold(false); } // cancel: the page scrolls
    else if (ev.type === 'pointerup' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8 && ev.clientY > box.top - 8 && ev.clientX > box.left - SIDE - 2 && ev.clientX < box.right + SIDE + 2) on.to((ev.clientX - box.left) / wide * 100); // a tap on the bar
  };
  noThrow(e, '.s', true); // or a quick slide takes the next tap on the page away. true: only the way across counts, up and down still scroll
  e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
  e.addEventListener('keydown', ev => { const d = { ArrowRight: on.step, ArrowUp: on.step, ArrowLeft: -on.step, ArrowDown: -on.step, PageUp: on.page, PageDown: -on.page, Home: -100, End: 100 }[ev.key]; if (d) { ev.preventDefault(); on.to(on.value() + Math.sign(d) * Math.max(on.step, Math.abs(d))); } });

  const show = (x: SliderView) => {
    v.textContent = x.say; w.textContent = x.note; knob.style.left = fill.style.width = `${x.value}%`;
    e.classList.toggle('off', !!x.off); if (x.off) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled');
    e.setAttribute('aria-valuenow', `${Math.round(x.value)}`); e.setAttribute('aria-valuetext', [x.say, x.note].filter(Boolean).join('. '));
  };
  return { e, show };
}
