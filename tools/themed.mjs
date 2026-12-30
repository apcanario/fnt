// The app with another theme, from any folder (src/look.ts, docs/themes.md). The words are those of esc:
//   node tools/themed.mjs --theme <folder> --out <folder> [--name <the name on the page>]
// The folder has tokens.css, style.css and front/theme.js. front/parts.css, for the sheet of the parts, and public/, for files such as privacy.html and icon.svg, are optional.
// tokens.css takes the place of src/tokens.css, and style.css that of src/app.css and src/ui/deco-group.css. src/ui/rows.css, the named places, lies under it.
import { cpSync, existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), said = name => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? '' : process.argv[at + 1] ?? ''; };
if (!said('theme') || !said('out')) throw new Error('node tools/themed.mjs --theme <folder> --out <folder> [--name <name>]');
const theme = resolve(said('theme')), out = resolve(said('out')), name = said('name'), gone = ['tokens.css', 'style.css', 'front/theme.js'].filter(f => !existsSync(join(theme, f)));
if (gone.length) throw new Error(`the theme has no ${gone.join(', ')}`);
// the folder is emptied first, so it never holds the app or the theme, and never lies in them
const holds = (a, b) => (b + sep).startsWith(a + sep); for (const [a, b] of [[out, root], [out, theme], [out, process.cwd()], [root, out], [theme, out]]) if (holds(a, b)) throw new Error(`${a} holds ${b}: choose another folder for --out`);

const LOOK = '\0look', NONE = '\0none.css', PARTS = join(theme, 'front/parts.css'), slash = f => f.replaceAll('\\', '/'), at = f => slash(join(root, f)), sheets = { [at('src/tokens.css')]: join(theme, 'tokens.css'), [at('src/app.css')]: join(theme, 'style.css') };
const lay = {
  name: 'theme', enforce: 'pre',
  resolveId(id, from) {
    const by = slash(from?.split('?')[0] ?? '');
    if (id === './front/theme.ts' && by === at('src/look.ts')) return LOOK;
    if (id === './deco-group.css' && by === at('src/ui/deco-group.ts')) return NONE;
    return sheets[id.startsWith('/src/') ? at(id.slice(1)) : slash(id)] ?? null;
  },
  // the named places come only with a theme; and another home of the app does its own work for a start with no network, unless the theme says otherwise
  load(id) {
    if (id === NONE) return '';
    if (id === LOOK) return `import own from ${JSON.stringify(slash(join(theme, 'front/theme.js')))};\nimport { rows } from ${JSON.stringify(at('src/ui/rows.ts'))};\nconst home = ${JSON.stringify({ offline: false })};\nexport default () => ({ ...home, ...(typeof own === 'function' ? own() : own), ...${JSON.stringify(name ? { name } : {})}, rows });`;
  },
  transformIndexHtml: { order: 'pre', handler: html => {
    const swap = (text, a, b) => { if (text.split(a).length !== 2) throw new Error(`index.html: ${a} is not there one time`); return text.replace(a, () => b); }, APP = '<link rel="stylesheet" href="/src/app.css">';
    const t = swap(html, APP, `<link rel="stylesheet" href="/src/ui/rows.css">\n  ${APP}${existsSync(PARTS) ? `\n  <link rel="stylesheet" href="/@fs/${slash(PARTS).replace(/^\//, '')}">` : ''}`);
    // the name of the installed app is only that of fnt
    return name ? t.replace(/<title>.*?<\/title>/, () => `<title>${name.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;')}</title>`).replace(/\s*<link rel="manifest"[^>]*>/, '') : t;
  } },
};
// the words of vite.config.ts, which asks for the test runner: another repo may not have it
await build({ root, configFile: false, base: './', logLevel: 'warn', plugins: [lay], build: { outDir: out, emptyOutDir: true, modulePreload: { polyfill: false } } });
if (existsSync(join(theme, 'public'))) cpSync(join(theme, 'public'), out, { recursive: true });
console.log(`${out}: the app with the theme of ${theme}`);
