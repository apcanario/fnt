---
id: 26-slice-1b-decorative-forms
type: code
size: M
state: ready
blocked_by: [05-slice-0-the-letter-test]
touches: src/engine/, src/ui/, tests/
needs_pedro: Which places of a letter do you want to change, from the map and the short list?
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

**The known risk:** a letter that cannot be read, or that looks like another one (E and three lines, O with something in it and a zero). The page says it when a letter is weak at 17 px.

**Test:** each box alone, each pair of boxes, and all boxes together, in random settings: the parts and the holes are the ones that belong to the boxes. With all boxes off, each font file is equal to the one before this slice. Pairs that can be mixed up (O and 0, E and the sign of three lines, I and l) differ in their ink. A box can be ticked with a thumb and with the keyboard. A fresh reviewer reads ten words.

**Serves:** `docs/idea.md` headings 4 and 9.

## For Pedro
Device: phone
App: Claude
Button: open the page with the map and the drawings
Paste: the numbers of the controls that you want
You see: the short list of boxes and sliders that will be built
Minutes: about 5
