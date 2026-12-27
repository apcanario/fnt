import { expect, test } from 'vitest';
import { START } from '../engine/sliders.ts';
import { build } from './build.ts';

test('a name with any sign is whole in the file: the name table says its length in the units that it has', () => {
  for (const name of ['Rosa', 'Ação 字 😀']) {
    const b = build({ ...START }, { name, only: ['aa'], chars: 'na' }), v = new DataView(b.buffer, b.byteOffset, b.byteLength), tables = v.getUint16(4); let at = 0, size = 0;
    for (let i = 0; i < tables; i++) if (v.getUint32(12 + 16 * i) === 0x6e616d65) { at = v.getUint32(20 + 16 * i); size = v.getUint32(24 + 16 * i); }
    const n = v.getUint16(at + 2), text = at + v.getUint16(at + 4), said = Array.from({ length: n }, (_, i) => { const r = at + 6 + 12 * i, len = v.getUint16(r + 8), off = v.getUint16(r + 10); expect(text + off + len).toBeLessThanOrEqual(at + size); return String.fromCharCode(...Array.from({ length: len / 2 }, (_, j) => v.getUint16(text + off + 2 * j))); });
    expect(said.slice(0, 4)).toEqual([name, 'Regular', `${name} 1.000`, name]);
  }
});
