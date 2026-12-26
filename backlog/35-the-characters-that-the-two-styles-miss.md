---
id: 35-the-characters-that-the-two-styles-miss
type: code
size: M
state: ready
blocked_by: []
touches: src/engine/shape.ts, src/engine/shapes/, src/font/build.ts
needs_pedro:
place: C-cloud
model:
done_when: a text with accents, punctuation and figures looks like one typeface in Creatrio and in Cassiopeia, with a picture, and the pairs that a reader knows (To, AV, Va) are kerned
claim:
---

# The characters that the two styles miss

Slice 1 (FN-22) made the stops Creatrio and Cassiopeia. How it works: `docs/shape/engine.md`, "What slice 1 built". A character with no drawing is the base letter:
- Letters with accents, æ œ ß ø and the other joined ones, punctuation and signs, in both. An accent can sit on the drawn letter.
- The figures of Creatrio.
- Kerning. The kerning of the base letters goes out with Intensity, and at 100 there is none beside a drawn letter.

The 18 styles of slice 2 have figures and the common punctuation. They miss the letters with accents, the other signs and kerning too; the white before j shows it most ("h j"). The base capitals with accents beside Cassiopeia are 7 % too high at Intensity 100: `rest.cap` in `src/engine/styles.ts` does not count that Round is on there.
