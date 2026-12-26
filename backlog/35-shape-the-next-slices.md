---
id: 35-shape-the-next-slices
type: code
size: L
state: ready
blocked_by: []
touches: src/engine/shape.ts, src/engine/shapes/, src/ui/, docs/shape/
needs_pedro:
place: C-cloud
model:
done_when: each point of the list below is done, or is an item of its own
claim:
---

# Shape: what the first two styles do not have, and the next ones

Slice 1 (FN-22) made the stops Creatrio and Cassiopeia and the slider Intensity. How it works: `docs/shape/engine.md`, "What slice 1 built".

Missing in the two styles. A character with no drawing is the base letter:
- Letters with accents, æ œ ß ø and the other joined ones, punctuation and signs, in both. An accent can sit on the drawn letter.
- The figures of Creatrio.
- Kerning. The kerning of the base letters goes out with Intensity, and at 100 there is none beside a drawn letter.
- The other forms: the plain small letters of Cassiopeia (a b e g i m o r s t u), its three other sets of capitals, and the second forms of Creatrio (m n u o t e). They are in `docs/shape/*.json`. The engine has no choice of a form for each letter yet; `src/engine/deco.ts` has one for its own forms and can be the model.
- Weight over the thickest drawing: Cassiopeia ends at its Black, which is the start value of Weight, and Creatrio at a stem of 105.
- Width. It rests with a drawn style.

Then the other styles of `docs/shape/styles.md` and `new-*.md`, one at a time, each with a picture first. 7 to 10 (Deco, Tendril, Flowing, Manuscript) and 24 to 26 are refused: never build them. The old slider Shape, from circles to even widths, comes back as the stop Circles.
