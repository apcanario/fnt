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
done_when: the € of a saved file is less than 1 % different from the one on the page at Contrast 0, X-height 39 and Capital height 64 (the numbers inside), with a test
claim:
---

# The € in the saved file is a little different

Found with FN-22, on letters with no style. At Contrast 0, X-height 39 and Capital height 64 (the numbers inside), 2 % of the pixels of € at 160 px are others in the saved file than on the page. The curves differ by up to about 2 units, so nobody sees it. The fixed tests do not have it: there the difference is 0.0 %.

The page draws the parts one over the other, and the file gets one outline from `paper` (`src/font/join.ts`). The cause is not known.
