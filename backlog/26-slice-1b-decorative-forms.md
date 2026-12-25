---
id: 26-slice-1b-decorative-forms
type: code
size: M
state: ready
blocked_by: [05-slice-0-the-letter-test]
touches: src/engine/, src/ui/, tests/
needs_pedro:
place: C-cloud
model:
done_when: each yes-or-no control of the list that Pedro agreed is a box with a small picture of the letters that it changes, the boxes can be combined, no two letters look the same because of them, and the gate is green
claim:
---

# Slice 1b: decorative controls, the boxes

**After it, a person can** tick a box and change one place of the letters, in all letters that have this place. Two or more boxes work together.

**There is no list of controls yet, on purpose.** Decorative typefaces are references, not styles to add. In Pedro's words, 24 December, they "help define where and what we want to customize for more decorative typefaces".

**First step, in the letters stream:**
1. A map of the places of a letter that decorative faces change: which place, in which letters, and what happens to it.
2. From the map, a short list of controls. Each one is named by its place, not by a style. What has a degree is a slider (slice 1d). What is yes or no is a box, for example the upright stroke of E there or not, the middle of the O empty or not.
3. Pedro agrees the list, with drawings in our own letters. This item then gets the names of the boxes.

**Built before its turn, because Pedro wants to see it in the real app (25 December):** steps 1 and 2, and a first version at first behind an address of its own. `src/engine/deco.ts` draws the forms, `src/ui/deco-group.ts` is the group.
- Ten boxes: closed tops, a slash through, raised on a line, notched stem, feet, bars with no stem, dot inside, arches, one cut, filled. Each changes capitals (two of them the 0 too). A letter has one form at a time: the last box wins, and the other box shows half a tick.
- One more box: a small letter gives the plain capital, a capital the changed one.
- Letter by letter: each form of a letter, also the forms of A without a box and those of small letters.
- The forms need Serifs at 0. The group says so, and one button does it. A form that would fill up in a black letter is not used, and the box names the letter.

**Drawn again after his first look:** the forms keep the thickness and the width of the letter, and the cuts have the largest of three sizes, his choice (`docs/record.md`, "The decorative letters, drawn again").

**On the page for all (25 December):** Pedro approved the drawing of the forms, and the group stands on the page after the sliders, with all boxes off. The old address `?try=decorative` still opens the page. The words of the group are a proposal that went in for now. Pedro did not approve them; he changes them later (`backlog/30`).

No record says that he agreed the list of the boxes one by one (step 3): he saw all ten in the app and approved their drawing.

**Left to do:** the test with ten read words, and the note for a letter that is weak at 17 px.

**The known risk:** a letter that cannot be read, or that looks like another one (E and three lines, O with something in it and a zero). The page says it when a letter is weak at 17 px.

**Test:** each box alone, each pair of boxes, and all boxes together, in random settings: the parts and the holes are the ones that belong to the boxes. With all boxes off, each font file is equal to the one before this slice. Pairs that can be mixed up (O and 0, E and the sign of three lines, I and l) differ in their ink. A box can be ticked with a thumb and with the keyboard. A fresh reviewer reads ten words.

**Serves:** `docs/idea.md` headings 4 and 9.
