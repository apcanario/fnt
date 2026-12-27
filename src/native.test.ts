// Save TTF in the Android app, with a stand-in for the app that is as strict as OutPlugin.java and OutFiles.java. On the page: tests/page.spec.mjs
import { expect, test } from 'vitest';
import { appSave, inApp, PIECE } from './native.ts';

interface Asked { name: string; type: string; bytes: number; offset: number; data: string }
function app(old = false) {
  const there = new Map<string, number[]>([['the save before.ttf', [1]]]), calls: string[] = [];
  const whole = (o: Asked) => { if (there.get(o.name)?.length !== o.bytes) throw Error(`${o.name} is not whole`); expect(o.type).toBe('font/ttf'); };
  const does: Record<string, (o: Asked) => unknown> = {
    begin: () => there.clear(),
    write: o => {
      const was = there.get(o.name) ?? [];
      if (was.length !== o.offset) throw Error('not the next piece');
      there.set(o.name, [...was, ...Uint8Array.from(atob(o.data), c => c.charCodeAt(0))]);
    },
    save: o => { whole(o); return old ? { saved: false } : { saved: true, name: o.name.replace('.', ' (1).') }; }, // the name was taken there
    share: whole,
  };
  const nativePromise = async (plugin: string, method: string, o: object): Promise<unknown> => { expect(plugin).toBe('Out'); calls.push(method); return does[method](o as Asked); };
  return { there, calls, does, Capacitor: { PluginHeaders: [{ name: 'Out' }], nativePromise } };
}
const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 7) % 256), font = (n: number) => ({ name: 'a.ttf', type: 'font/ttf', bytes: bytes(n) });

test('a browser has no app; an app without the plugin has no Save of its own, and is still an app', () => {
  const nativePromise = async () => {};
  expect([appSave({}), inApp({})]).toEqual([null, false]);
  expect([appSave(), inApp()]).toEqual([null, false]);
  for (const Capacitor of [{ nativePromise }, { PluginHeaders: [{ name: 'SystemBars' }], nativePromise }]) expect([appSave({ Capacitor }), inApp({ Capacitor })]).toEqual([null, true]);
  expect(appSave({ Capacitor: { PluginHeaders: [{ name: 'Out' }] } }), 'nothing to call').toBeNull();
});

test('a piece has whole groups of three bytes', () => expect(PIECE % 3).toBe(0));

test.each([0, 1, 6, 7, 20])('each byte of a file of %i arrives, in pieces, and the app says its name in Downloads', async n => {
  const a = app();
  expect(await appSave(a, 6)!(font(n))).toBe('a (1).ttf');
  expect([...a.there]).toEqual([['a.ttf', [...bytes(n)]]]);
  expect(a.calls).toEqual(['begin', ...Array(Math.max(1, Math.ceil(n / 6))).fill('write'), 'save']);
});

test('one piece can be large', async () => {
  const a = app(); await appSave(a)!(font(100000)); expect(a.there.get('a.ttf')).toEqual([...bytes(100000)]); expect(a.calls.length).toBe(3);
});

test('an Android that may not write into Downloads opens the share sheet, with the same file', async () => {
  const a = app(true);
  expect(await appSave(a)!(font(9))).toBeNull();
  expect(a.calls).toEqual(['begin', 'write', 'save', 'share']); expect(a.there.get('a.ttf')).toEqual([...bytes(9)]);
});

test('a file that is not whole is refused, and the next save begins again', async () => {
  const a = app(), { write } = a.does;
  a.does.write = o => { if (o.offset !== 6) write(o); }; // the second piece is lost
  await expect(appSave(a, 6)!(font(12))).rejects.toThrow('a.ttf is not whole');
  await expect(appSave(a, 6)!(font(18))).rejects.toThrow('not the next piece');
  expect(await appSave(a, 6)!(font(6))).toBe('a (1).ttf');
});

test('what the app refuses is an error, not a font that is lost in silence', async () => {
  const a = app(true); a.does.share = () => { throw Error('no sheet'); };
  await expect(appSave(a)!(font(9))).rejects.toThrow('no sheet');
  a.does.begin = () => { throw Error('no room'); };
  await expect(appSave(a)!(font(9))).rejects.toThrow('no room');
});
