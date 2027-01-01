---
id: 10-slice-5-accents-money-special-letters
type: code
size: M
state: ready
blocked_by: [08-slice-3-writer-and-export]
touches: src/engine/accents.ts, src/engine/glyphs.ts, src/engine/spacing.ts, tests/
needs_pedro:
place: C-cloud
model:
done_when: each letter with an accent and each special letter of the list Latin Core shows and exports, the item file names their number from the first step, and "Olá, você não vem à praça?" shows no box, and the gate is green
claim:
---

# Slice 5a: letters with accents

**After it, a person can** write Portuguese, and the other languages of western and central Europe.

**It runs beside 4a and 6a:** the accents get a file of their own, and the page needs no change.

**First step:** write the list of characters in the repo as data, with the source of the list. Accents are drawn one time and put on a letter at a fixed place. The letters that are no letter with an accent (ß æ œ ø ð þ ł ı) have rules of their own.

**Test:** each character of the list exists; no accent touches its letter or leaves the height of the font, in random settings; í, ì, î and ï lose the dot; the page test types the sentence above.

**There since letters 6:** 53 letters with an accent and æ œ ß ø, for western Europe. The signs of a basic keyboard, such as + = * #, came with slice 1. Open: the rest of the list (º ª Ÿ ° and more), and ç Ç Ä, which leave the line by up to 35 units at the far ends of the heights.

**Serves:** `docs/idea.md` heading 4, full Latin; heading 11, which accents.

**State, 1 January 2027, half built.** The note on the page, "Not in it yet", still names + = *, which are there since slice 1. That is a text of the page: put it right with this slice.
