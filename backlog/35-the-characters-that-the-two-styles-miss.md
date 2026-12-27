---
id: 35-the-characters-that-the-two-styles-miss
type: code
size: M
state: ready
blocked_by: []
touches: docs/shape/signs.mjs, src/engine/shapes/, src/engine/styles.ts
needs_pedro:
place: C-cloud
model:
done_when: each of the 18 styles draws the 40 signs and joined letters that it misses, or it is written which do not and why, with a picture
claim:
---

# The signs that 18 styles miss

FN-35 built the first parts: the accents in all 20 drawn styles, and all signs in Creatrio and Cassiopeia. The figures of Creatrio are a commit of their own, so they can be refused alone. What is made of what: `docs/shape/signs.md`.

**Left:**
- **40 characters in each of the 18 styles of slice 2,** the same in all: `/ – — ‘ ’ “ ” æ œ ß ø Æ Œ Ø % @ € ¿ ¡ « » ‹ › # $ * + < = > [ \ ] ^ _ { | } ~` and the backtick. There the base character stands, with the stem and the heights of the style. A first step that needs no new idea: ¿ ¡ from ? !, the curly quotes from the comma, æ œ Æ Œ from two letters.
- **A capital with a decorative form beside Cassiopeia is 7 % too high** at Intensity 100. `rest.cap` in `src/engine/styles.ts` does not count that Round is on there. The right number is no small repair: it moves all capitals of Cassiopeia on their way, at each Intensity between 0 and 100, and no letter may change without Pedro.
- **Tõ and Vã have no kerning in Creatrio.** Its accent ~ is as wide as the letter and meets the arm of T and V.
