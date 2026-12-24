// The app starts here. Yours: the first slice of the plan replaces this page.
import '../lib/button.js';
import '../lib/disclosure.js';
import '../lib/slider.js';
import { mount, sync } from '../lib/core.js';
import { rng } from '../engines/random.js';
import { parse } from './settings.ts';

const KEEP = 'fnt';
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const level = el<HTMLInputElement>('level');

level.value = String(parse(localStorage.getItem(KEEP)).level);
level.addEventListener('change', () => localStorage.setItem(KEEP, JSON.stringify({ level: level.valueAsNumber })));

// The engines, each in one working line. Keep what the app needs.
const dice = rng(Date.now());

el('go').addEventListener('partchange', e => {
  const { on } = (e as CustomEvent<{ on: boolean }>).detail;
  if (on) { level.value = String(Math.floor(dice.next() * 101)); sync(level.closest('[data-part]')); }
});

mount(document);
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn
