# What a link holds, and what may never change in it

## Context and Problem Statement

A link holds all slider values and all boxes, so that another device shows the same font with no server. Links stay in messages for years. A link that opens another font is worse than one that does not open. The number of sliders and boxes grows until the last slice, and there are more than 34 sliders now.

## Considered Options

* The names and the values as readable text: the simplest, about 400 characters.
* A version, a number for the wear, and each slider in 7 bits, in a fixed order: 46 characters for 34 sliders (measured in the research: 20,000 random links opened right, also with 6 more sliders).
* A short code, with the values on a server.

## Decision Outcome

Chosen option: "A version, a number for the wear, and each slider in 7 bits, in a fixed order", with one bit for each box in the same list, because it is short, needs no server, and an older link stays right when a slider is added.

The rules that make this hold:
1. A new slider or box goes to the end of the one list. An older link takes the start value of the slider, and the box is not ticked.
2. No slider and no box is removed, and the order never changes. One that is no longer used keeps its place.
3. The start value of a slider never changes after its first link.
4. What a value means never changes: 40 on a slider gives the same number of units as before. A better range is a new slider. A box always means the same change.
5. A later limit can forbid the setting of an older link. The page then opens it as it is and names the slider that stands outside; nothing moves by itself.
6. When the drawing of the letters gets better, an old link shows the better letters. A saved file stays as it is.

### Consequences

* Good, because one list in the code is the whole format.
* Bad, because rules 2, 3 and 4 bind each later version. A person cannot undo this after the first links are sent. How it can fail: somebody sorts the list. So the repo keeps real links of each version as data, and a test opens them.
