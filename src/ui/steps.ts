// A button to the left and one to the right of the name that a slider shows, for a slider with more stops than a finger can tell apart.
// They stand beside the slider, not inside it: a screen reader reads nothing inside a slider.
export interface StepsView { first: boolean; last: boolean; busy: boolean; say: string } // say: what a screen reader hears after a tap on a button

export function steps(slider: HTMLElement, what: string, to: (d: -1 | 1) => void) {
  const e = document.createElement('div'), said = document.createElement('span'); e.className = 'pick'; said.className = 'said'; said.setAttribute('role', 'status'); let tapped = false;
  const [back, on] = ([['Previous', -1, '‹'], ['Next', 1, '›']] as const).map(([word, d, sign]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = sign; b.setAttribute('aria-label', `${word} ${what}`); b.className = d < 0 ? 'less' : 'plus';
    b.onclick = () => { if (b.getAttribute('aria-disabled')) return; tapped = true; to(d); }; return b; // not `disabled`: the button at the end keeps the focus
  });
  e.append(slider, back, on, said);
  const off = (b: HTMLElement, no: boolean) => { if (no) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  const show = (x: StepsView) => { off(back, x.first); off(on, x.last); e.setAttribute('aria-busy', `${x.busy}`); if (tapped && !x.busy) { said.textContent = x.say; tapped = false; } };
  return { e, show };
}
