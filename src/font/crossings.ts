// Where does an outline of a font file cross another one, or itself? It reads the points as a program reads them.
import type { Outline } from './ttf.ts';

type Step = [number, number, number, number]; // x0, y0, x1, y1
function steps(q: Outline): Step[] { // the curves as short straight steps
  const n = q.length / 3, S: Step[] = [], at = (i: number) => [q[i % n * 3], q[i % n * 3 + 1], q[i % n * 3 + 2]];
  for (let i = 0; i < n; i++) {
    const [x0, y0, on] = at(i); if (!on) continue; const [x1, y1, next] = at(i + 1);
    if (next) { S.push([x0, y0, x1, y1]); continue; }
    const [x2, y2] = at(i + 2); let px = x0, py = y0;
    for (let k = 1; k <= 16; k++) { const t = k / 16, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2; S.push([px, py, x, y]); px = x; py = y; }
  }
  return S.filter(([a, b, c, d]) => a !== c || b !== d);
}
const side = (x0: number, y0: number, x1: number, y1: number, x: number, y: number) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
/** Each place where two edges cross. Edges that only touch, or lie on each other, do not count. */
export function crossings(outlines: Outline[]): [number, number][] {
  const S = outlines.flatMap(steps).sort((a, b) => Math.min(a[0], a[2]) - Math.min(b[0], b[2])), found: [number, number][] = [];
  for (let i = 0; i < S.length; i++) {
    const [a, b, c, d] = S[i], right = Math.max(a, c), low = Math.min(b, d), high = Math.max(b, d);
    for (let j = i + 1; j < S.length; j++) {
      const [e, f, g, h] = S[j]; if (Math.min(e, g) > right) break; if (Math.max(f, h) < low || Math.min(f, h) > high) continue;
      const p = side(a, b, c, d, e, f), q = side(a, b, c, d, g, h), r = side(e, f, g, h, a, b), s = side(e, f, g, h, c, d);
      if (p * q < -1e-6 && r * s < -1e-6) { const t = r / (r - s); found.push([a + (c - a) * t, b + (d - b) * t]); }
    }
  }
  return found;
}
