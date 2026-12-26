---
id: 34-the-euro-in-the-saved-file
type: code
size: S
state: ready
blocked_by: []
touches: src/font/join.ts, src/font/ttf.ts, tests/page.spec.mjs
needs_pedro:
place: C-cloud
model:
done_when: at the start setting, and at Contrast 0, X-height 39 and Capital height 64 (the numbers inside), € and 8 in a saved file are less than 1 % different from those on the page, with a test
claim:
---

# Curves of some characters differ a little in the saved file

Found with FN-22, on letters with no style. Pixels that are others in the saved file than on the page, at 160 px: € 2.0 % at Contrast 0, X-height 39 and Capital height 64 (the numbers inside), and 8 1.7 % at the start setting. The edges differ by up to about 2 units, so nobody sees it. n and o do not differ.

What is known: `paper` and our own `union` give the same difference, and the flag for overlaps in the file has no part in it. So it is not the join. Most probable, not proved: `points` in `src/font/ttf.ts` turns a curve that is cut at a crossing into other curves of TrueType than the whole curve on the page. A repair changes the bytes of the base letters.
