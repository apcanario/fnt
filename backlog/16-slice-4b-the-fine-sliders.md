---
id: 16-slice-4b-the-fine-sliders
type: code
size: M
state: ready
blocked_by: [09-slice-4-the-advanced-mode-and-the-messages-at-a]
touches: src/engine/, src/ui/, tests/
needs_pedro:
place: C-cloud
model:
done_when: six more sliders work: end cut, joins, made for (small text to large titles), kerning, word space, and figures with two steps, and the gate is green
claim:
---

# Slice 4b: the fine sliders

**After it, a person can** tune how strokes end and join, how strong the kerning is, and if the figures have ascenders.

"Made for" adds space and thickness on top of the others and moves no other slider.

**Look at first:** Joins changes the corners that the ink traps cut. The test of slice 1c stays green.

**Test:** random settings with all sliders; each slider at 0, 50 and 100 changes what its name says and nothing else, measured on the outlines; kerning 0 writes no pair.

**Serves:** `docs/idea.md` heading 4, the controls.

**State, 1 January 2027, half built.** End cut is there (`MORE` in `src/engine/sliders.ts`). Left: joins, made for, kerning, word space, figures.
