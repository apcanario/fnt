# Three drawings of the look

**Pedro picked B** (27 December 2026). It is built, and changed in two places on the way: the edge of a bar cuts no name, and the mark is seen at 0 (`design/README.md`). A and C stay as drawings only. The words "today" below mean the page before that, and `draw.mjs` gives these pictures only on that page, commit `36f9748`.

The page of today with three style sheets, so each drawing has all its controls, its words and the real letters. The app loads no file of this folder. Pedro picks one; then it is built (`backlog/03`).

All pictures: 390 px wide, one text, one setting (End cut upright, the decorative form Cut in 11 capitals and 10 small letters). First the page of today: `pictures/today.png`. Then `pictures/sheet-dark.png` and `sheet-light.png` (A, B and C beside each other), `whole-dark.jpg` and `whole-light.jpg` (down to the last line), and each first view alone, `pictures/a-dark.png` to `c-light.png`.

| | The one edge | The rule of his that it comes from | Taken out |
|---|---|---|---|
| **A** | The number is the knob: large, light, at its place in the row, with a point of colour over its middle | "big simple white numbers with a little colored pinpoint above the middle where the selected is" | the cards, the bar and the round knob |
| **B** | The row is the slider: flat bars from edge to edge, closed up to one block | "just make it rectangular, think flat dark mode braun design" | the cards, the round knob, the frames of the boxes |
| **C** | One kind of line: the letters stand on lines from edge to edge, and the line under a name is its slider | "everything is focused on the main viewport. That's awesome." | the cards, the frames round 1 to 6 and round Delete |

**Recommended: A.** The number is the knob, as he described it.

What each one costs, on a phone of 390 x 844: A shows 4 whole sliders under the letters, C 5, B 7. Today it is 7, with smaller letters. The letters are 52 px in A and B and 66 px in C; today they are 36 px. In A a finger covers the number while it slides: the letters show the change.

- **Colour:** the yellow of the icon, `#f2c14e`, and no other loud one. On light it is a darker value of the same yellow, `#b97a00` (B: `#8f5c00`, on its grey bars), or a small point could not be seen. The page of today has red and orange, and no light mode.
- **Use:** the order of the page is the same, and nothing is added or gone. Two things move inside a row, in A only: the number leaves the right edge, and the name of a Shape stands under its two arrows, not between them. The point is always at the true value; a long word at an end moves inwards, to stay inside the margins.
- **When A is built:** a tap counts from 15 px above `.bar` (`src/ui/slider.ts`), so the row needs a new line for it.
- **Motion, when it is built:** the number, the bar or the mark follows the finger at once. A change of setting moves them in 0.3 s, with no bounce.
- **Not drawn:** a slider that rests, an open "Letter by letter", a wide screen, the keyboard of the phone.

Again: `npm ci`, then `node design/directions/draw.mjs`. With another Chromium, set `VERIFY_CHROMIUM` to its path. Lines in C stand where the font has its foot; the script measures that once.
