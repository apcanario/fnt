# fnt — the idea

## 1. Idea in one sentence
Make a whole Latin typeface with sliders, on the phone, and export it as font files.

## 2. Problem, and who has it
Pedro wants a typeface of his own for text and titles, and wants to make it on the phone. The app is free for everyone. How many other people have this problem is not measured.

## 3. Why now, why me
- The idea was dictated, researched and started on 24 December 2026.
- There is a use from the first day: the font loads in RSTR, Pedro's poster app.
- More reasons: not written yet. They are Pedro's words.

## 4. Smallest version worth shipping
- **The typeface:** full Latin, for text and titles. Display is not first.
- **The controls:** each one is a slider from 0 to 100. Where a form jumps, the slider has steps (an a with one or two storeys). There are 34 from the research, and more since: the widths of the capitals, and the decorative ones.
- **Decorative controls:** a short list, each one named by the place of the letter that it changes. The list comes from a map of the places that decorative typefaces change (`backlog/26`). A degree is a slider. Yes or no is a box to tick: the one exception to "each one is a slider".
- **Simple mode, 8 sliders:** Weight, Width, Contrast, Serifs, Shape, Corners, Old print, Spacing. The others are in an advanced mode.
- **At a limit:** the letters adapt, so that each slider goes to its end. None stops another one.
- **Calculated:** spacing and kerning.
- **Proportions first:** the heights and the widths each have a slider, from compact to tall.
- **In the first version:** ligatures, ink traps (from none to so large that they are decoration), decorative controls, waves, small caps, slanted italics.
- **Preview:** one text area.
- **Random:** one button, with a wildness slider and locks.
- **Keep and share:** many fonts on the device, and a link that holds all values.
- **Export:** TTF first, one file for each ticked weight, 1 to 9.

The slices are in `backlog/`: 20 after the letter test. A slice that did not fit one session is cut (a, b, c). The letters are a stream of their own: they are drawn and measured outside of this repo and come in as a swap of `letters.ts`, `sliders.ts` and `spacing.ts` in `src/engine/`. A slice that needs a change in these three files asks the stream for it.

## 5. Out of scope
- Scripts other than Latin.
- Predefined choices.
- For the first version: italics with forms of their own. The italics are slanted.

## 6. Appetite
After slice 3, the first font that installs, we stop and look again. The letter test has no date. The next slices start only after a pass of slice 0.

## 7. Riskiest assumption, and the cheapest test of it
**Assumption:** Pedro would set his own page in these letters.

**Test:** ten letters (a e f g i n o s v R) in the fixed settings, on his phone: five at first, six since the first look. This is slice 0.

## 8. Kill criterion
The test of heading 7 fails two times.

## 9. Locked
- Phone first, in the browser. Free for everyone.
- Each control is a slider. The only exception: the decorative controls that are yes or no are boxes.
- **Method:** a skeleton, a pen and parts, put together by rules.
- The TTF writer is our own. `paper` (MIT) removes the overlaps in a saved file; the live page uses our own code (`docs/decisions/0001-overlaps.md`).
- No GPL code.
- No name of a famous typeface.

## 10. Rejected
- Predefined choices: each control is a slider.
- Display letters first: text and titles come first.

## 11. Open questions
- Which decorative controls? The map and Pedro's choice from it, slice 1b.
- What does the app look like? The look is chosen later.
- Does each slider show the band where most published fonts are? An idea, not decided. The range stays wide in each case. It belongs to the choice of the look.

Answered by the plan: OTF, WOFF and WOFF2 come after TTF (slice 6c). The characters are those of the public lists Latin Core and Latin Plus, 465 (slices 5a and 5b).

## 12. Status
Go for slice 0. The page has letters 10c. A look at them is not the final test (`backlog/05`), and the early looks at versions 2 and 3 do not count. Slices 2 to 9 wait for a pass.

Results of the letter test, so far:
- Part 1, at most one wrong letter in each fixed setting: passed on 25 December 2026. Pedro opened Test 1 to 6 with letters 10b and marked no letter. Letters 10c came after that look: they change only the dots, and in Tests 1 and 4 the square dots are narrower.
- Part 2, one setting of his own that he would use: passed on 25 December 2026, with letters 10c. The setting is in `backlog/05`, and in `src/engine/mine.ts` for the tests.
- Part 3, it still looks right the next day, 26 December: open. Only Pedro can say it.

So the test is not passed yet. Fails: 0 of 2. Slice 1 started before part 2 was passed, on Pedro's yes of 25 December. That is for slice 1 only: the rule stays, and slice 2 waits for the pass.
