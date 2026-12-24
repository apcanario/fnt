// One slider from 0 to 100, for a finger, a mouse and keys. A finger that goes up or down scrolls the page and moves nothing.
export interface SliderActions {
  value(): number;
  to(value: number): void;
  hold(on: boolean): void;   // a finger starts or ends to slide
  start(): () => void;       // called when the finger comes down; gives the way back, for a slide that was a scroll
}
export interface SliderView { value: number; lo: number; hi: number; stop: string; blocks: boolean } // stop: why it goes no further; blocks: another slider stops because of this one

export function slider(name: string, on: SliderActions) {
  const e = document.createElement('div'); e.className = 's'; e.tabIndex = 0;
  for (const [k, v] of [['role', 'slider'], ['aria-label', name], ['aria-valuemin', '0'], ['aria-valuemax', '100']]) e.setAttribute(k, v);
  e.innerHTML = '<div class="t"><span class="n"></span><span class="w"></span><span class="v"></span></div><div class="bar"><div class="free"></div><div class="fill"></div><div class="k"></div></div>';
  const [n, w, v, free, fill, knob] = ['.n', '.w', '.v', '.free', '.fill', '.k'].map(q => e.querySelector<HTMLElement>(q)!); n.textContent = name;

  let sx = 0, sy = 0, v0 = 0, pid: number | null = null, moved = false, undo = () => {};
  const width = () => e.clientWidth - 22; // the bar has 11 px on each side, for half a knob
  e.addEventListener('pointerdown', ev => { if (pid !== null || ev.button) return; pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; v0 = on.value(); moved = false; undo = on.start(); });
  e.addEventListener('pointermove', ev => {
    if (ev.pointerId !== pid) return; const dx = ev.clientX - sx;
    if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < 1.5 * Math.abs(ev.clientY - sy)) return; moved = true; e.setPointerCapture(ev.pointerId); on.hold(true); sx = ev.clientX; }
    on.to(v0 + (ev.clientX - sx) / width() * 100);
  });
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== pid) return; const box = e.getBoundingClientRect(); pid = null;
    if (moved) { if (ev.type === 'pointercancel') undo(); on.hold(false); } // cancel: the page scrolls
    else if (ev.type === 'pointerup' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8 && ev.clientY - box.top > 24) on.to((ev.clientX - box.left - 11) / width() * 100); // a tap on the bar
  };
  e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
  e.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -100, End: 100 }[ev.key]; if (d) { ev.preventDefault(); on.to(on.value() + d); } });

  const show = (x: SliderView) => {
    v.textContent = `${x.value}`; w.textContent = x.stop; knob.style.left = fill.style.width = `${x.value}%`; free.style.left = `${x.lo}%`; free.style.width = `${x.hi - x.lo}%`;
    e.classList.toggle('stop', !!x.stop); e.classList.toggle('block', x.blocks);
    e.setAttribute('aria-valuenow', `${x.value}`); e.setAttribute('aria-valuetext', x.stop ? `${x.value}. ${x.stop}. Free: ${x.lo} to ${x.hi}` : `${x.value}`);
  };
  return { e, show };
}
