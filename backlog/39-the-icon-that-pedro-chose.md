---
id: 39-the-icon-that-pedro-chose
type: code
size: S
state: done
blocked_by: []
touches: public/, tools/icons.mjs, docs/play/, package.json, tests/shell.test.mjs
needs_pedro:
place: C-cloud
model:
done_when: the chosen icon stands wherever the icon of the app stands outside the page, one script makes each file from public/icon.svg, no launcher cuts the letters, and a test holds the drawing and the sizes; the banner and the pictures for Google Play match it, and one command makes them
claim:
closed: 2026-12-26
---

# The icon that Pedro chose, and the pictures for the store

ICON. Pedro, 26 December: "I wanted a plain font with the circles. Go back to the first ones you drew. Those are the ones."

The drawing is `public/icon.svg`, and `npm run icons` makes the other files. The square form is for the tab, iPhones, the store and "any". The round form, `public/icon-maskable-512.png`, is only for "maskable": there the drawing is at 0.8, inside the circle that each launcher shows. Launcher icons for Android come with its project (`docs/play/README.md`).

An app that is installed already can keep the old icon until the browser looks at the manifest again.

STORE. Pedro, 26 December: "redo all of the Play Store icon sets and showcase images for all of the apps, take new screenshots, update the everything that's needed to match the fonts and colors".

`npm run store` makes the icon, the banner and nine pictures in `docs/play/`. The frame has the same numbers in all apps. The 10 inch pictures stand upright now: on its side, the frame leaves only a strip for the page. The pictures leave out the parts of the page that are still the letter test.

The name. Pedro, 26 December: "And it's all lowercase. It's always been lowercase." So the installed app is called ks fnt, and not KS FNT as in `backlog/38`. The name stands in the manifest, in the title of the store and as the `appName` for the Android project, and nowhere else: not in the icon, a picture, a caption or the page. One constant in `tests/shell.test.mjs` holds the places together.
