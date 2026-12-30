# One app, more than one theme

**fnt is one app. Another home of it, such as hikite, gives only a theme: a folder.** The letters, the sliders, the fonts on the device, the link and Save stand here, one time. The theme of fnt is empty (`src/front/theme.ts`), so its own page is as it was, and it does not load the code of the places.

## The build
`node tools/themed.mjs --theme <folder> --out <folder> --name <the name on the page>`

It works from any folder, also when fnt lies in `node_modules/` of another repo that has Vite. `dist/` is not touched. `files` in `package.json` keeps the package to the app: 0.5 MB.

| File of the theme | Takes the place of |
|---|---|
| `tokens.css` | `src/tokens.css` |
| `style.css` | `src/app.css` and `src/ui/deco-group.css` |
| `front/theme.js` | `src/front/theme.ts`: what a sheet cannot say |
| `front/parts.css` | nothing; it is optional and comes last |
| `public/` | optional: files such as `privacy.html` and `icon.svg`, over those of fnt |

`src/ui/rows.css` lies under `style.css`: it says where the places are, and draws nothing. `tests/look/` is the smallest theme that works.

## What a theme can say
All of it stands in `src/look.ts`, with the answer of fnt for each. `theme.js` gives an object, or a function that gives one.

| Word | What |
|---|---|
| `key` | needed: the name of its fonts in the storage. Two homes on one site never touch what the other saved |
| `name` | the name on the page. `--name` sets it, also in the title, and wins |
| `slots` | html for the empty places `bar-start` and `bar-end` |
| `groups` | the order of `sliders`, `more`, `deco`, `letter`, `wrong` |
| `words` | other words for those at the top of `src/ui/rows.ts` |
| `value` | what stands behind a slider, such as "light" for a number |
| `face` | the html in a key, such as a sign beside its word. An arrow is the key `left` or `right` |
| `bar` | the colour of the bar of the browser, dark and light |
| `offline` | the app keeps itself for a start with no network; off in a themed build, which has no `sw.js` |
| `start` | called one time, when the page stands |
| `drawn` | called when what stands in the places changed, or a word in a key |

## The places
Each has `data-slot`. On a phone they stand from the top to the foot in this order. The last column is the drawing of fonts that Pedro approved on 30 December 2026.

| Place | What stands there | In the drawing |
|---|---|---|
| `bar` | `bar-start`, name, Copy link, `bar-end`, menu | the bar |
| `words` | the text, as large as the place takes | your letters are the page |
| `page` | over `words`: the sample, `.dark` and `.light`. Root: `data-page` | the page behind the eye |
| `notes` | over the foot of `words`: what the app has to say | not drawn |
| `own` | the six tests, each with its own a, then one's own fonts | the row under the letters |
| `line` | the slider, or the finer choice | `line` |
| `tiles` | what the group holds | `tiles` |
| `groups` | Sliders, More, Decorative, Letter by letter, Wrong? | `groups` |
| `foot`: `second`, `main` | As a page; Save TTF. While it makes the font: root `data-making` | the black square and the filled field |
| `door` | the menu: name, Rename, Delete, letters, privacy. Root: `data-door` | the menu, a door from the right |

- From 900 px (and 481 px high) the root has `data-wide`: groups at the left, all of the open group at the right, `line` is empty.
- On a phone on its side (up to 480 px high) the words stand at the left and the rows beside them.
- A row that is wider than its place is a `.lane`, with `data-left` and `data-right` for the arrows (`.go`).
- A key has `data-key` and `data-word`; a chosen one `aria-pressed`, or `aria-checked` in Decorative.
- A second press at the same place within 0.4 seconds does nothing after menu, done, page, Delete and Save.

## Where the app is not the drawing
| The drawing | The app |
|---|---|
| Delete closes the menu | the menu stays, and the key is "Undo delete": the drawing had no way back |
| A decorative form puts a new text in | its letters come in front of the text, and only when none of them is there. No word of a person goes |
| Shape is a line | also a key for the style before and the next, as in fnt. A theme can hide `.less` and `.plus` |
| Mix has one line | also its line of help (`small`), and "All plain" when a letter is changed |

The colours of the page behind the eye are in the sheet of the theme: `.dark` first, `.light` second. For the other order in light mode: `order`.

## What was hard, for the row in hikite
1. **The controls are moved, not made again.** `rows.ts` puts the elements of the page into the places, so what they do stands one time. What has no place stays in a hidden box: `main.ts` finds each element by its id.
2. **A package that runs in the page must be in `dependencies`.** npm brings no `devDependencies` of a package that another repo takes, and `paper` was one. The test builds with only what npm brings.
3. **A door that a theme moves is hidden in its first pictures, and takes no focus there.** The frame tries again in the next pictures. A test with motion on found it.
4. **A slider counted with the width of its whole row.** It counts with its bar now, so a theme can put name, bar and word on one line. Name, bar and word have fixed shares: with a bar that gave way to a long word, a drag over the styles went back 11 times. A theme must keep the width of `.bar` the same for each word.
5. **The fonts of the letters are no part of the theme.** `--made` is the font of the page, and `test1` to `test6` those of the tests; `rows.css` sets them.
6. **The privacy page is that of fnt**, and names it, until the theme has its own in `public/`.

## The proof that fnt did not change
`npm run build && node docs/plans/pl-20/same.mjs <dist of the older version> dist`: 198 pictures at nine sizes, dark and light, and nine saved fonts, all equal. Make the older `dist` before the first change.
