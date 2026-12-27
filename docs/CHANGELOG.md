# Changelog

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Accents in all 20 drawn styles of Shape: á ã ç and the others are the letter of the style with an accent of the style, at each Weight and Intensity, and are kerned (Tó, ÁV, Vá), a little less where a wide accent meets its neighbour. Creatrio and Cassiopeia have all signs and joined letters now (. , ? ! « » & @ € æ ß ø and more), and Creatrio its figures, so a text in them is one typeface; capitals with accents have the height of the others there. The signs that Pedro drew for Cassiopeia (. , : ; ! ? / - + = " ~ and more) are his outlines, in both weights. All other new forms were drawn by an agent from parts of his letters: `docs/shape/signs.md`. No letter that was drawn changed. 40 signs are still missing in the 18 other styles (`backlog/35`). Pictures: `docs/pictures/fn35-creatrio-text.jpg`, `fn35-cassiopeia-text.jpg`, `fn35-creatrio-signs.jpg`, `fn35-cassiopeia-signs.jpg`, `fn35-intensity-60.jpg`, `fn35-other-styles.jpg`. FN-35 · 2026-12-27 · 09:10 to 10:51 UTC · 101 min
- Kerning in the 20 drawn styles of Shape: To, Ty, AV, LT, We, "r.", "(j" and "fj" close up, at each Weight and Intensity. Each letter keeps its drawing and its own width. Letters with accents, signs and figures that a style has no drawing for stand in the rhythm of the style. With serifs, a u or p beside a stem stands nearly as far as an n does ("minimum", "hum"): in the slab of Test 6 it was 9 to 13 % nearer, and is 3 to 5 % nearer now. No two characters come nearer than 14 units, but for the hook of f before b h k l, and until Spacing is turned down. The saved font holds the kerning in groups, so it is smaller. Letters without serifs and all shapes are as before. Pictures: `docs/pictures/kerning-weights.jpg`, `kerning-styles.jpg`, `kerning-other-styles.jpg`. FN-3 · 2026-12-27 · 06:04 to 06:34 UTC · 30 min
- Shape has 22 stops now: None, Round, Pen, Roman, Circle, Road sign, Screen, Compass, Gothic, Melted, Slit, Track, Creatrio, Cassiopeia, Bell, Loud vowels, Misfits, Two halves, Ring notes, One stroke gone, Kites and Maze. Round is the old slider Shape: a kept setting shows it, with the same letters. A button on each side of the name goes one style back or on. The drawings of a style load when it is chosen, so the first view got smaller, 365 to 300 kB; with no network they are there too. A lighter Weight keeps thin joins. Weight rests with Misfits, Two halves and Maze, which have one thickness. Pictures: `docs/pictures/shape-all-1.jpg` to `shape-all-3.jpg`, `shape-control.png`. FN-22 · 2026-12-26 · 21:17 to 22:00 UTC · 43 min
- Shape is a choice of styles now: None, Creatrio and Cassiopeia, after two typefaces by Pedro Canario. Beside it is a slider Intensity, 0 to 100: most letters grow from the base letter to the style, and the others change at 50. Weight, Corners, Old print and Spacing work with a style; at Intensity 100 the other sliders rest, and the page shows it. The saved font has the style. With Shape at None each letter is the same as before, and a kept setting keeps what the old slider Shape did. Accents, punctuation, kerning and the figures of Creatrio are not drawn yet: there the base letter stands. Picture: `docs/pictures/shape-two-styles.jpg`. FN-22 · 2026-12-26 · 20:24 to 20:54 UTC · 30 min
- Privacy policy, a link at the end of the page. It opens the privacy page, also with no network. <!-- PL-8 · 2026-12-26 · 18:49 to 19:00 UTC · 11 min -->
- The kit for Google Play in `docs/play/`: icon (a placeholder), feature graphic, ten pictures, the listing as a draft, the answers for the forms, and what the Android project needs. A privacy page, `privacy.html`. The app is unchanged.
- The setting that Pedro would use, Mine 1, is a fixed case of the tests: its letters, dots, spacing, saved file, and each character in the browser at 17, 36 and 60 px. Picture: `docs/plans/fnt-night/mine-1.png`. The letters did not change.
- 17 more characters: # $ * + < = > [ \ ] ^ _ { | } ~ and the backtick. All 95 of a basic keyboard are there now, and the font has 167.
- Decorative letters, a group on the page for all, after the sliders. Ten boxes, each for one idea in some capitals; the forms of one letter one step deeper; and small letters as plain capitals. All off at the start. The saved font holds them.
- The slider Smooth to square, with five places: Smooth, Eight sides, Six sides, Cut corners, Square.
- The slider End cut: how the open ends of letters are cut, from level to upright.
- 70 more characters: letters with accents for western Europe, æ œ ß ø, and & % @ € ¿ ¡ « » ‹ ›. The font has 150.
- The slider Sharp points, for A V W M v w.
- The full run of the random tests: 201 settings when `GATE_TIER` is `full`.
- The full run starts each night at 03:30 UTC on GitHub (`.github/workflows/full-nightly.yml`).
- The letter test: a text in the made font, six fixed settings, eight sliders and nine more under a fold (serif thickness, serif curve, aperture, x-height, ascenders, descenders, capital height, capital widths, ink traps), two forms of a and of g, the version of the letters, limits that say why, ten letters to mark, one line with the result, and one TTF file to save.
- The engine in `src/engine/` and `src/font/`: letters, spacing and kerning, overlaps, corners, old print, the TTF writer. No package runs in the page.
- Tests: random settings inside the limits, the darkest letters with the nearest ends, a finger on the page at three widths, the time of one slider step, and the OpenType Sanitizer on the saved files.
- The repo from the project template: an installable first page, the guard, the gate, the board and the deploy workflow.
- The idea (`docs/idea.md`), the ten slices (`backlog/`) and the first notes of the case (`portfolio/notes.md`).
- The record of what each step took (`docs/record.md`).
- The plan: 20 slices after the letter test, each with its test, the letters as a stream of their own, and two decisions (`docs/decisions/`).

### Changed
- g has one storey until a person chooses two, at every place of Serifs. Up to now it took its second storey at Serifs 35, and in a black word it was a light letter there. "Form of g" chooses, as before, and no slider changes the form after that. A kept setting that showed two storeys keeps them. One group looks different: in ten of the drawn styles, at Intensity 50 to 65 with Serifs from 70 on, g grows to the style now as the other letters do, and was there already before. Picture: `docs/pictures/g-serifs.jpg`. <!-- FN-29a · 2026-12-27 · 09:43 to 10:40 UTC · 57 min, FN-29b built in the same time -->
- Letters 10f: the g with two storeys is as heavy as the word at each Weight and Width: its bowl, link, loop and ear. In a black word it had up to a quarter less ink than the g with one storey, and in the widest hairlines its loop had a dark wedge. With Smooth to square it holds together in narrow letters with long descenders too. At the start setting it is the same as before, and in the fixed tests its points moved by 5 units at most. No other letter changed, nor the g with one storey. Pictures: `docs/pictures/g-weight-black.jpg`, `g-weight-text.jpg`, `g-weight-light.jpg`. <!-- FN-29b · 2026-12-27 · 09:43 to 10:35 UTC · 52 min, FN-29a built in the same time -->
- The app has its own icon: fnt in white on dark grey, with a yellow circle. It stands on the home screen, in the tab and in the kit for Google Play. Launchers that cut a shape get a form of their own, `icon-maskable-512.png`, so no letter is cut. The page is as before. Picture: `docs/pictures/icon-old-new.png`. <!-- ICON, STORE · 2026-12-26 · 22:42 to 23:00 UTC · 18 min -->
- The banner and the pictures for Google Play are new, in the colours of the icon: nine pictures of the app with the new Shape styles, each with a caption from the listing or the page. `npm run store` makes them all with the icon, and a test holds the limits of Google.
- The name of the installed app is in small letters: ks fnt. The title of the store listing starts with it. The page, the icon and the pictures say fnt.
- The installed app is called KS FNT, under its icon and in the title of the store listing. The page, the tab, the address and the kept settings are as before, and an installed app stays the same one. <!-- KS-NAME · 2026-12-26 · 22:30 to 22:35 UTC · 5 min -->
- Letters 10e: with serifs, the ball at the end of a c f r y j and the ball at the ear of g follow the stem, as the dots do. In the boldest letters a ball was 0.4 of the stem wide, and is about as wide as the stem now. In the widest dark letters % and @ have thicker rings, and in the lightest ones the ring of @ is no thicker than the stem. Text weight and all other characters are as before. Picture: `docs/pictures/balls-old-new.jpg`. FN-9 · 2026-12-26 · 21:38 to 22:23 UTC · 45 min, after a wait of 152 min from 19:06 for the serifs and Shape
- Letters 10d: the slider Serifs starts gradually. At 1 nothing can be seen, at 5 and 10 the stems end in a hint, at 20 there are half serifs (first at the left of a head and at the right of a foot), at 50 full ones, at 100 huge ones as long as before. g gets its second storey at 35, unless a person chose its form. Letters without serifs are the same as in 10c, but for a repaired €. A kept setting gets the places of Serifs and Serif thickness that draw nearly the same serif: 1, 5, 20 and 50 on the page are 11, 21, 42 and 67 now. FN-21 · 2026-12-26 · 19:11 to 20:13 UTC · 62 min
- The shared library is the newest one (toolkit `1b80b05`). When you come back to the page with Back, each control shows its real value. A note that slides in under a finger no longer takes the tap.
- Form of a and Form of g are sliders with two steps. Each one says its form in words, and says why when it can not move.
- Letters 10c: a dot is as wide as the stem it stands for, at each weight and width. This holds for i, j, the full stop, comma, colon, semicolon, ! ?, the curly quotes and the two dots of ä ë ï ö ü ÿ. A round dot is a little wider, so that it looks the same. In the lightest letters a dot stays larger than the stem, or a full stop nearly disappears. Before, a dot stopped at 200 units, while the stem goes to 303.
- The words of the group Decorative letters are new. They are a draft, and Pedro keeps them for now (`backlog/30`, closed). The hint under the text and the small line of a box wrap now, so no word is cut on a phone.
- The list of what is known and not finished is gone: its last line was no fault. The waist of 8 is as in 29 open fonts.
- Letters 10: Weight, Width, Contrast, Serifs, Corners, Spacing, Serif thickness, X-height, Ascenders, Descenders, Capital height and Capital widths go much farther. Each slider still shows 0 to 100, and none stops another one. Ink traps get wide mouths in their second half. Old settings keep their letters, but for ink traps over 50.
- Letters 9: a wider J with a round hook. With Smooth to square, no gaps and wedges in very light letters, open whites in dark ones, a cedilla of its own, and ends of a c e s that go together at Cut corners and Square. The @ stays open in dark letters.
- The decorative forms keep the strokes and the width of their letter. What is added is as thick as the level strokes, a line is as wide as its letter, and the cuts are much larger, at each weight.
- Old print goes to its end with each weight. A thin stroke wears less.
- Letters 8: the leg of R stands under the side of its bowl and leans outwards, 6 and 9 end in balls like the other figures, and the square forms have cleaner joins and more open whites.
- Letters 7: a longer arm of a, open ends cut square to the curve, larger whites in black letters, shorter outer serifs on v w x y, more room beside í î ï, and Å and ¿ stay in the line.
- The quick tests are faster: each letter with an accent comes in one of three parts, and the test of the saved outlines runs in two files. The night run takes all letters.
- Letters 6: smoother and flatter tops, a softer bowl in R, more white between serifs, and more distance between worn letters.
- Marks for older letters stay in the copied line, under the version of their letters.
- Letters 5: new forms and new strokes in the letters with serifs, and one rule for the spacing of letters, figures and signs. Without a choice by hand, g gets two storeys as soon as there are serifs.
- Serif thickness is a part of the thin strokes, and it starts at 50. The Serifs slider is steeper. A setting that was kept in the tab gets the numbers of today for the same serifs.
- The em and the line height of the font follow the heights.
- The page is dark in both themes, until the look is chosen (`backlog/03-design.md`).

### Fixed
- The deploy no longer stops because one test of the slider Serifs is too slow for a busy runner. It drew 69,000 letters in one test with 5 seconds; it is six tests now, one for each setting, with the same drawings, the same checks and the same limit each. No letter and nothing on the page changed. <!-- FN-27 · 2026-12-27 · 10:59 to 11:06 UTC · 7 min, with the merge of main into FN-29 in the same time -->
- A page that was kept with letters 10d or 10e opens with the serifs that it had. Serifs and Serif thickness were converted a second time: 20 and 50 became 32 and 118. <!-- FN-28 · 2026-12-27 · 09:43 to 10:35 UTC · 52 min, together with FN-29b -->
- The live page can be renewed again. The deploy had stopped at the tests since Shape got its 22 stops, because the workflow did not install the font checker that they need. <!-- FN-DEPLOY · 2026-12-26 · 22:42 to 22:49 UTC · 7 min -->
- The € of a narrow letter with a small aperture: its bars ran into the two ends and shut the white. They stop before them.
- A finger that turns: in WebKit, the engine of Safari, a finger that went a little across and then up left the slider at another value, and one that went up and then across moved the slider while the page scrolled. Now the first 15 px decide, as in Chromium. <!-- FN-8, FN-10 · 2026-12-26 · 17:36 to 17:44 UTC · 8 min -->
- The line of the font makes room for the two dots of Ä and Ö in black letters, as it did for the ring of Å.
- With Smooth to square, the foot of a round dot over i, j or a letter with two dots no longer drops 9 to 15 units when it stands near the height of the ascenders or the capitals.
- Decorative letters: the keyboard stays on All plain and on a form after Enter, and the hint under the text goes away when another setting is opened.
- Letters 10b, at the square stops: r with an arm in very narrow letters, & without a needle, whole 6 and 9 in narrow black, p q b d and g that hold together in hairlines.
- Parts of a letter that did not go together because of a tiny edge do now, so Corners and Old print work on them too.
- While a finger moves a slider, no letter loses its round corners for a step. A mouse that lets go in the middle of a slide leaves the page ready.
- In a saved file, a level edge between two very small corners keeps its place. It had a slope of one unit.
- After a quick slide on a slider, the next tap on a button counts. The browser took the slide for a throw, and the tap only stopped it.
- A mouse that lets go outside of a slider moves nothing when it comes back over it.
- In a black font with short descenders, the line has room for the foot of g and of the comma.
- After a reload on a wide screen, the page stands where it was.
- The outlines in a saved file do not cross any more. `paper` does this as the last step.
- With Old print on, the letters stayed coarse after a slide.
- Ink traps show on the page when only their slider is moved.
- The line of a font has room for capitals that are higher than the ascenders, and letters with long ends are kept apart.
- Project template updated to v0.27.0-799-g29442dac.
