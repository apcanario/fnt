---
id: 39-the-icon-that-pedro-chose
type: code
size: S
state: done
blocked_by: []
touches: public/, tools/icons.mjs, docs/play/icon-512.png, tests/shell.test.mjs
needs_pedro:
place: C-cloud
model:
done_when: the chosen icon stands wherever the icon of the app stands outside the page, one script makes each file from public/icon.svg, no launcher cuts the letters, and a test holds the drawing and the sizes
claim:
closed: 2026-12-26
---

# The icon that Pedro chose

ICON. Pedro, 26 December: "I wanted a plain font with the circles. Go back to the first ones you drew. Those are the ones."

The drawing is `public/icon.svg`, and `npm run icons` makes the other files. The square form is for the tab, iPhones, the store and "any". The round form, `public/icon-maskable-512.png`, is only for "maskable": there the drawing is at 0.8, inside the circle that each launcher shows. Launcher icons for Android come with its project (`docs/play/README.md`).

The feature graphic does not show the icon, so it did not change. An app that is installed already can keep the old icon until the browser looks at the manifest again.
