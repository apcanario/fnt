---
id: 50-a-themed-build-in-safari-and-firefox
type: code
size: S
state: ready
blocked_by: []
touches: src/ui/rows.css, src/ui/rows.ts, tests/look-page.mjs
needs_pedro:
place: C-cloud
model:
done_when: the tests of "another theme" are green in WebKit and in Firefox, and a home with its real theme was looked at on a phone
claim:
---

# A themed build in Safari and in Firefox
The theme of hikite is live at https://hikite.org/fonts/. The named places (HK-59, `docs/themes.md`) were tried in Chromium only. Three things can differ: how large the text gets, for `fit()` in `src/ui/rows.ts` reads the scroll width of a text field; the focus in a door that moves; and the arrows of a row that scrolls to the side.
