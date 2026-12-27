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

The kerning is there since FN-3 (`docs/shape/engine.md`, "Kerning in the styles"), and a character with no drawing has the rhythm of the style.

The 18 styles of slice 2 have figures and the common punctuation. They miss the letters with accents and the other signs too. The base capitals with accents beside Cassiopeia are 7 % too high at Intensity 100: `rest.cap` in `src/engine/styles.ts` does not count that Round is on there.
