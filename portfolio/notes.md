# Notes for the case study

One dated line per thing worth telling, with a pointer to a commit or a file.

- 2026-12-24: Pedro dictated the idea. The research and the first work on the product were on the same day.
- 2026-12-24: Two rounds of questions set the scope: 34 sliders, 8 of them in a simple mode, and no predefined choices (`docs/idea.md`, headings 4 and 9).
- 2026-12-24: The research tested its claims by writing font files.
- 2026-12-24: The riskiest assumption, its test and the kill criterion were written before the app had a letter (`docs/idea.md`, headings 7 and 8).
- 2026-12-24: The work was cut in ten slices. Slices 1 to 9 are blocked until the letter test passes (`backlog/`).
- 2026-12-24: The test page moved into the app with no visible change: 495 font files equal byte for byte, and 0 pixels different in ten pairs of pictures (`docs/record.md`).
- 2026-12-24: Pedro marked letters 5 (round tops too pointed or tilted). The cause was measured in the outlines: two curve pieces met with one direction but not with one curvature. One rule repaired it in all letters (`src/engine/letters.ts`, `even`).
- 2026-12-24: After a quick slide on a slider, 23 of 24 taps on a button were lost, because the browser took the slide for a throw. After the repair none was lost (`docs/record.md`).
- 2026-12-24: Pedro had the idea of a slider from smooth to square letters. It has five places with names and no numbers between them, because a letter with twelve sides was read as a badly drawn curve (`src/engine/bends.ts`).
- 2026-12-24: The new letters went into the app with 0 differences in 41,648 letters, 120 font files and 12 pictures of the page (`docs/record.md`, "Letters 7").
- 2026-12-24: A reviewer who looked only at pictures found faults that no test had found: dark wedges in very light square letters. The page names what is not finished, so nobody has to report it.
- 2026-12-24: Pedro marked one letter in letters 7: the leg of R in Test 5, which leaned inwards. Letters 8 have a new leg. Four faults left the list on the page (`docs/record.md`, "Letters 8").
- 2026-12-24: A change that should make a slider step faster came with a fault that no test saw: a letter lost its round corners for one step, 516 times in 37,920 letters. After the repair: 0. The step is not measurably faster (`src/font/fast.test.ts`).
- 2026-12-25: Pedro tried a test page of the decorative forms and chose how they come into the app: an add-on beside the sliders, all off at the start. They went live behind an address of their own, so he can look at them before the words are approved (`backlog/26`).
- 2026-12-25: With all boxes off, 480 font files and 12 pictures of the page were equal to the ones before (`docs/record.md`, "The decorative letters").
- 2026-12-25: Letters 9 got a new J, which Pedro had marked, and repaired faults: on 320 random settings with straight pieces, 7 wrong letters against 30 before (`docs/record.md`, "Letters 9").
- 2026-12-25: The full random run was red on the new letters, and right: a spike of one unit in one light a kept its parts from going together. The repair is in the step that joins them, so it holds for every letter (`src/engine/union.ts`).
- 2026-12-25: Pedro saw in the app that a dot made the O thinner. Measured, it was up to 31 %. The forms are drawn from the plain letter now, and a blind reviewer chose the new drawing in 34 of 48 rows, the old one in 8 (`docs/pictures/decorative-old-new.png`).
- 2026-12-25: Letters 10: twelve sliders go farther and no slider stops another one. Inside the old limits 21 of 30,000 letters changed, 20 of them brackets that had a corner (`docs/record.md`, "Letters 10").
- 2026-12-25: Two extremes that were fine alone broke letters together: round corners and ink traps. Counting parts did not see a V without an arm; counting ink did (`src/engine/hold.ts`).
- 2026-12-25: A test that allowed two wrong letters of 1,800 was turned into a list of 172 known faults with no free place. A fresh reader then found five ways past that list, and all are closed (`src/engine/known.ts`).
- 2026-12-25: The list of known faults did its first work: with letters 10b it named five repaired letters and no new fault, and went from 172 to 167 (`docs/record.md`, "Letters 10b").
- 2026-12-25: The decorative letters went from an address of their own to the page for all. The drawing was approved, the words were not: a proposal went in as placeholders, with an open item for his own words, so sentences did not hold the forms back (`backlog/30`).
- 2026-12-25: Pedro saw at the far end of two sliders that the dot of i was narrower than its stem. It stopped at 200 units while the stem went to 303. One rule holds for all dots now: as wide as the stem, and a round one wider by what 32 open families do. In the lightest letters the rule made the full stop nearly disappear, so there the dots stay larger. The new test also found an older fault that nobody had seen (`docs/record.md`, "Letters 10c", `docs/pictures/dots-old-new.jpg`).
- 2026-12-25: Slice 1: all 95 characters of a keyboard. The 150 from before stayed equal, byte for byte. A blind type reviewer called one of the new signs wrong over six settings, a too thin underscore, and it was repaired (`docs/record.md`, "Slice 1", `docs/pictures/new-characters.jpg`).
- 2026-12-27: Three drawings of the look were made as style sheets over the real page, with the real letters, not as pictures of a page. So each one holds every control, and the one that is picked has a start of its build (`design/directions/README.md`).
- 2026-12-27: Pedro picked the look where the row is the slider. In the drawing the edge of a bar cut through some names; in the page the fill is strong under the words and calm behind them, so it is the same picture and each name can be read (`design/approved/`).
- 2026-12-27: A person can keep many fonts and send one as a link of 47 characters, with no account and no server. The first plan for the link had no check, and a cut link looked like an older one and opened another font; two characters more, and it opens none (`docs/decisions/0002-the-link.md`).
- 2026-12-27: A test of the speed was red now and then, and the limit stayed. Counting showed that each step of the finger did work again that had not changed. Without it half of the steps to the style Creatrio take under 172 ms and not 249, and 101,906 characters are the same, number for number (`docs/record.md`, "The step on its way to a style").
- 2026-12-27: A check that was red now and then had found a real fault: on narrow phones a sample stood over the next heading until it was drawn, because its height was a guess. The guess saved no time that could be measured, so it went (`docs/record.md`, "FN-47").
