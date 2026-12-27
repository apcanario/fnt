# design/

The design stage works here. `<toolkit>` is a clone of `apcanario/toolkit` at the tag in `package.json`; its `design/README.md` has the full rules.

1. A look from a short file: `python3 <toolkit>/design/new-system.py design/look.toml --into design/directions --letter A` (and B, C).
2. Three looks as pictures: `python3 <toolkit>/design/directions.py design/directions` (needs `directions.toml` and three screens).
3. The winner: `python3 <toolkit>/design/lock.py design/directions/out <A|B|C> --repo .`
4. After the lock: copy `design/tokens.css`, `fonts.css` and `fonts/` into the app's page folder (`www/` in a new product), link them in `index.html`, and add the check of `toolkit/design/README.md` part 3.

This file is from the template. The other files here are yours.

## The look of fnt
Pedro picked look B on 27 December 2026: "Actually no, option B!!!". `approved/` has the page in it, dark and light, from `node design/shots.mjs`; `directions/` has the three drawings that he saw. The values are in `src/app.css`.

- **A row is the slider.** It is filled up to its value: strong in the 16 px under the words, calm behind them. So no strong edge and no mark runs through a word. The mark stands 16 px from the edge at 0 and at 100, under the first and the last letter.
- **One block.** Rows and boxes go from edge to edge, with 2 px between them. No round corner, no shadow.
- **One loud colour,** the yellow of the icon, darker on light. It marks what is chosen, and nothing else. A message is ink, not a second colour.
- **What rests** has no fill and a grey mark, and says why.
- **Motion:** under a finger the bar is there at once. Another setting moves the bars in 0.3 s, or at once for a person who wants less motion.
- **On a desktop** (from 900 px wide and 560 px high) the letters are on the left and stay, the controls are one column on the right and scroll. The same bars, 16 px inside at each side, 2 px between the two columns. Pictures: `docs/pictures/dt2-desktop-*.png`; `approved/5-wide-*.png` still shows the page before it, until Pedro says yes (`backlog/49`).
