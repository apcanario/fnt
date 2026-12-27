// Save TTF in the Android app (docs/play/README.md). Its web view has no download, so the file goes to the app, piece by piece
// (android/app/src/main/java/com/apcanario/fnt/OutPlugin.java). In a browser there is no app, and nothing here is used.

interface Bridge { PluginHeaders?: { name: string }[]; nativePromise?(plugin: string, method: string, options: object): Promise<unknown> }
const NAME = 'Out', bridge = (scope: object) => (scope as { Capacitor?: Bridge }).Capacitor;
/** Bytes of one piece: a multiple of 3, so the base64 of a piece has no end inside the file. */
export const PIECE = 384 * 1024;

export interface FontOut { name: string; type: string; bytes: Uint8Array }
/** The name that the file has in Downloads. Null: this Android does not allow it (before 10), and the share sheet is open in its place. */
export type Save = (file: FontOut) => Promise<string | null>;

function base64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Is the page inside an app, one that has the plugin or one that does not? */
export const inApp = (scope: object = globalThis) => !!bridge(scope)?.nativePromise;

/** The Save of the app round this page; null in a browser, and in an app that has no plugin of this name. */
export function appSave(scope: object = globalThis, piece = PIECE): Save | null {
  const app = bridge(scope);
  if (!app?.nativePromise || !app.PluginHeaders?.some(p => p.name === NAME)) return null;
  const call = (method: string, options: object = {}) => app.nativePromise!(NAME, method, options);
  return async ({ name, type, bytes }) => {
    await call('begin');
    for (let at = 0; at < bytes.length || !at; at += piece) await call('write', { name, offset: at, data: base64(bytes.subarray(at, at + piece)) });
    const file = { name, type, bytes: bytes.length }, said = await call('save', file) as { saved?: boolean; name?: string } | null;
    if (said?.saved === true) return said.name ?? name;
    await call('share', file); return null;
  };
}
