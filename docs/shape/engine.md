# fnt: Shape as a slider of styles, with an Intensity

## What slice 1 built (FN-22)
Two styles that are drawn letter by letter, Creatrio and Cassiopeia. They are outlines, not numbers for the drawing rules, so the way below ("without mixing outlines") does not fit them. It stays the design for the styles that are made of rules.

- **Data:** `src/engine/shapes/*.json`, for each character `[advance, path]`, the normal weight first. The source with all forms is `creatrio.json` and `cassiopeia.json` in this folder; `shape.test.ts` proves that Intensity 100 at the start value of Weight is that source, point for point.
- **Intensity:** `morph.ts` finds which place of the base outline goes to which place of the drawing, cuts both in the same pieces and mixes them. A corner goes to a corner, and what is smooth in both stays smooth. A ring or a dot grows from a point.
- **Letters that cannot grow** change at Intensity 50 (`JUMP`), at once; only their stem still moves with the growing ones. Creatrio: A E F M l, and since FN-35 0 4 & * Æ. Cassiopeia: A E F K a b e k l m o r s 0 3 4 7 9, and since FN-35 & * : ; æ œ ø Æ Œ Ø. All others grow. a and g grow only from the form that the style has; from 50 on the page gives them that form.
- **Weight:** the start value gives the drawing itself. Creatrio: each edge moves in or out, the heights stay on their lines, stems from 28 to 105. Cassiopeia: a mix of its Hairline and its Black, 27.8 to 100; the start value is Black, so it gets no thicker.
- **The other sliders:** Weight, Corners, Old print and Spacing work. All others fade with Intensity to values that fit the style, and rest at 100: not active on the page, and they keep their place. A character with no drawing then has the stem, the x-height and the capitals of the style, or nearly.
- **The old Shape** (circles to even widths) is the number `shape` in a setting, and since slice 2 the style Round moves it.

What is missing: `backlog/36`.

## What slice 2 built (FN-22)
18 more drawn styles, and Round. No style that was drawn is left out. All 18 have A to Z, a to z, 0 to 9 and . , : ; ! ? ' " - ( ) &.

- **A new style** is a file in `src/engine/shapes/` and an entry in STYLES (`src/engine/styles.ts`); its place there is its place on the slider. The tests take it by themselves: `shape.all.ts` (four files side by side) and `tests/styles.test.mjs`; the page tests save a font of each.
- **`rest`:** xh and cap must give the base letter the x-height and the capitals of the style. Work them out with `plan(values(faded(...)))`, do not guess: guessed ones were up to 25 units off.
- **Round** (the old Shape, 50 to 0) is a rule and no drawing: all sliders work with it. A kept setting under 50 becomes Round at 100 - 2 x Shape (`rounded` in `shape.ts`), and Test 2, 3 and 5 say it too. Over 50 no style does the same, so the number stays. The name was to be Circles; it is Round, because Circle is a style.
- **Choosing:** 22 stops on a phone of 360 px are 13 px apart, too near for a tap. A slide works, and the two buttons of 44 px go one stop at a time. A screen reader hears the name.
- **Loading:** each style is a file of its own, 14 to 80 kB since FN-35. The page keeps the last letters and says "loading". When it does not come, the page says "not loaded", the base letter shows and all its sliders work, and choosing the style again tries again. The offline shell takes all files after the first view, as it does with the others.
- **First Intensity:** a style chosen under 20 goes to its first Intensity. When all its letters change at 50 (Slit, Track, Bell, Misfits, Two halves, Kites, Maze), or when the style looks mild on the way (Gothic, Melted), also one chosen under 50; the first Intensity of these nine is 100.
- **Another weight** (`thicker`): one distance for each edge. Where the ink is under 0.6 of a stem the edge moves less, so a thin join stays; what turns over at a sharp corner goes away; a corner made of tiny steps becomes one corner. A dot, a comma, a quote and a dash change in their height too.
- **Limits that differ from the drawings:** Ring notes most 84 (110: the bowls swell), Loud vowels least 16 (12: the arm of K comes off), One stroke gone least 97 (84: m falls in two parts). Three letters more change at 50, because they broke on the way: R of Ring notes, W of Gothic, ? of Loud vowels.
- **Weak letters,** as their drawer named them: & in Pen, Roman, Road sign, Compass, Gothic, Slit, Bell, Two halves and Kites; 1 in Pen and Roman; K and N in Slit; X in Ring notes and Misfits; B beside 3 in Maze.
- **Small sizes:** the gaps of Slit, Track and Two halves close under about 24 to 40 px. This is judged, not measured.

## Letters with an accent, and the signs (FN-35)
Which form is made of what, and the list of what is still missing: `docs/shape/signs.md`.
- **No style has a drawing of é.** Its data has the accents by themselves, under `\u0300` `\u0301` `\u0302` `\u0303` `\u0308` `\u030A` `\u0327`. `accented` in `shape.ts` sets one on the letter that is there. So é is always the e of its style, at each Weight and Intensity, and the letter does not change. í takes i without its dot.
- **The place** is measured on the letter (`spot`): over the middle of its upper half. The white is the one under the dot of j; in Creatrio there is more over a capital (`over` in `styles.ts`). All accents of a word stand on one level. A cedilla goes a little into the lowest stroke.
- **On the way** the accent of the base letter grows to the one of the style (`shapedMark`), together with its letter. A letter that changes at 50 changes with its accent.
- **Weight** changes an accent in the same parts as its stem.
- **An accent wider than its letter** (ï) keeps 14 units to each side (`roomy` in `src/font/build.ts`).
- **The capitals beside Cassiopeia** have the right height with an accent, because É is E now. `rest.cap` in `src/engine/styles.ts` stays as it was: another number moves all capitals on their way between 0 and 100. So a capital with a decorative form beside Cassiopeia is still 7 % too high (`backlog/35`).

## Kerning in the styles (FN-3)
`place` in `src/font/build.ts` runs the rule of `src/engine/spacing.ts` two times when a style is on: first on the base letters, then on the outlines on their way to the style. In the second run (`given`, "OWN SIDES"):
- **A drawn letter keeps the width and the white that it was drawn with.** Only pairs change.
- **The level of a style** is how far n and o, H and O, 0 and the period stand from the rule. A character with no drawing gets the level of its kind.
- **A side with much more white than the level says** gives 0.85 of what is over 8 units back in each pair: the left of j (its tail makes the box wide), the right of f, r and T, V and A.
- **A habit of designers** (the table PAIR) counts only where the measure sees the white too: the A of Compass has a round top, so it needs no habit of a pointed A.
- **The nearest two letters** of a style come: 0.9 of the white between two n (or two H), and never under 17 units, with up to 22 more for Old print; at the lowest Spacing about 7. The ink itself is measured, needles and large bowls too.

# The study before it (main 74c4cb7, letters 10c)
The study changed nothing in `src/`. Its trial, a patch that did not fit `main` any more, is not kept. The styles 7 to 10 (Flowing is one of them) and 24 to 26 were refused after it: never build them.
Line numbers are those of 74c4cb7, not of the trial.

**Answer: it can be done, and without mixing outlines.** Each letter is drawn from about 60 numbers. A stop is a set of other numbers, Intensity goes from one set to the other, and the letter is drawn anew each time.

## 1. How a letter is made now
Way: setting -> `values` (`sliders.ts:19`) -> `plan` (`letters.ts:94`) -> `draw` (`letters.ts:139`) -> `letter` with Smooth to square (`bends.ts:287`) -> spacing (`build.ts`) -> `finish`: joins the parts, Corners, Ink traps, Old print (`finish.ts`).

| Part of the letter | Where | Which control sets it | Fixed in code |
|---|---|---|---|
| Roundness of curves | `k`, `ki` :110 | Shape, .552 to .600 (inside .625) | a much squarer curve; `a` has its own .6 and .625 (:364, :376) |
| Circles or even widths | `geo` :100 | Shape, used up at 35 | the numbers of each letter |
| Counter, width of n, o | `cN`, `cO` :114-115 | Width, Weight, a little Shape | the ratio o to n |
| Capitals: H, O, others | `cH` :118, `oC` :119, `cw` | Width, Capital widths, Shape | one factor for each letter |
| Closed bowl o O 0 | `round` :196 | Contrast, Width, Shape | the widest place is in the middle; the axis leans only with serifs (`lean` :195) |
| Bowl on a stem b d p q | `bowl` :214 | the same | where it leaves the stem |
| Shoulder of n h m u | `arch` :203 | Shape, a little | its top at .46 to .485 of the way; height of the join .155 to .18 |
| Join, how thin | `J` :120, `jk` | Weight, Contrast | the curve of the join |
| Aperture of a c e s C G S | `slide` :248 | Aperture | |
| Open ends | `bowEnd` :250 | End cut, Serifs (post, drop) | without serifs only a plain cut |
| Spine of s S | `sShape` :283 | Contrast, a little Shape | slope 14.5 to 17.5 degrees |
| Bar of e | :357 | none | height .505; always level |
| Waist and leg of R | :419 | none | waist .42; the leg is straight without serifs |
| Stem | `stem` :175 | Weight, Serifs | always straight, no flare, no bend |
| Heights | :101-109 | X-height, Ascenders, Descenders, Capital height | |
| Forms of a and g | `aOf`, `gOf` | buttons | one or two storeys, nothing between; no slider changes them (FN-29) |

So Shape moves only the first two rows, and little of them. The things that make a style (axis, flare, waist, ends, leg, bend) are constants.

## 2. Design
### A stop is data
`src/engine/shape.ts` (new): a list of `{ name, to }`. `to` holds only what differs from the base. 0 means "as the base draws it". The trial has these features:
- **Curve:** `form` (circles to even widths, the old Shape), `full` (ellipse to superellipse).
- **Bowl and join:** `lean` (axis of the pen), `egg` (place of the widest point), `arch` (top of the shoulder).
- **Stem and ends:** `flare`, `kick` (last leg of n and R), `ball` (drop), `swell`, `soft` (least corner).
- **Skeleton:** `bar` (slope of the bar of e), `waist`, `belly`, `sway`.
- **On top of a slider:** `wide`, `ap`, `cut`.

For 10 to 12 stops about eight more are needed: height of the bar of e and of the waist of R by themselves, x-height, stress of the thin strokes, pointed arch (blackletter), open or spurless joins, a spur, narrow round letters. A stop for a stencil or an inline is another kind of change: it belongs to Decorative letters.

### Intensity
`feature = target x intensity / 100`, and `form = base + (target - base) x intensity / 100`. Three ways to use a feature:
1. It moves a number of the plan (`full`, `wide`, `ap`).
2. It moves a point in a drawing rule (`lean`, `arch`, `flare`, `ball`, `kick`, `bar`).
3. **The flow** (`belly`, `sway`, `waist`): a map of the whole letter after `draw`. x keeps its order on a level line and y on an upright one. So by the rule no part and no white can come or go. It gives the most movement for the least risk, and works on all letters at once.

### Equal point counts
- They are **not needed** on the page: no outline is mixed with another.
- What is needed instead: a small step of Intensity gives a small step of the edge. Measured, on n o a e s R O: at most 2.1 units (square) and 3.8 units (flowing, s, from 0 to 1) for one step.
- Structure of the outlines from 1 to 100: one for each letter, two for R in Flowing. From 0 to 1 it may change (a line becomes a curve).
- For a variable font file later, counts must be equal: add the lines as curves from the start, at both ends. It is no part of this work.
- Forms with another structure (a and g with one or two storeys, tails) switch, they do not mix. Keep them on their buttons; a stop may only propose one while nobody chose.

### With the other controls
| Control | Rule |
|---|---|
| Weight, Contrast | stay with their sliders. A stop never sets them. Offsets are in parts of the stroke, so they grow with it |
| Width | a stop multiplies it (superellipse: 1.1) |
| Aperture, End cut, Corners | a stop adds to it, and never goes past the ends |
| Serifs | flare, kick and drop rest where a real serif stands. Do this after the repair of Serifs: today `z` is full at 2.8, so flare would vanish in one step |
| Smooth to square | first the straight pieces, then the flow on their corners. Flare, kick and drop rest: in my first run they made spikes on n, d and R that the tests did not see |
| Decorative letters | `deco.ts` takes the letter from `letter()`, so it gets the style by itself; its own added strokes stay straight. Not looked at yet |
| Spacing | reads the outlines, so it follows |

**The kept setting Mine 1 stands at Eight sides.** There Flowing can be seen (slanted sides, slanted e), but Superellipse nearly not: the straight pieces throw the curve away. A squarer stop must there make the cut corners smaller (`CUT`, `bends.ts`). It is not in the trial. Without it Shape seems to do nothing there.

### Intensity 0, and what the base is now
- `intensity 0` returns before any new code runs. Proof: 57 of 57 whole font files are byte-equal to 74c4cb7 (6 tests, Mine 1, 12 random settings, each with 3 stops).
- The base is the letter at old Shape 50, the start value of today.
- **Conversion, old Shape n up to 50:** first stop "Circles" (its only target: `form` 0), Intensity `2 x (50 - n)`. It is always a whole number.
- **Mine 1: Shape 24 becomes Circles at 52.** Proof: the font file is byte-equal to today (67,940 bytes). For all n from 0 to 50, with Mine 1, Test 1 and Test 3, the plan values are equal (153 of 153).
- **Old Shape over 50** (Tests 1, 4, 6: 58, 88, 80): keep the number inside the setting as its base, with Intensity 0. No stop can give it exactly without being a stop that does nearly nothing (35 to 100 moves almost no point today). It is not shown; the pasted line says it. The base field is the present `shape`, so nothing else changes.
- Trap: at Intensity 0 the Shape slider would do nothing. So a move of Shape at Intensity 0 lifts Intensity to 60 in the same move.
- Consequence: when Mine 1 goes from Circles to another stop, it leaves the round widths. That is the meaning of one Shape at a time.

## 3. The trial, and how good it is
Built in one pass: about 30 changed lines and one new file. Letters n o a e s R O were made with care, all others get what the shared rules give.

**Square and technical: good.** At 100 it is a style of its own and looks drawn on purpose; 30 and 60 are usable letters. The ends of a, e, s turn the corner and are cut level. Weak: R, where the leg meets the bowl in a small notch at 100; a, whose bowl still has a slanted roof; the shoulder of n leaves the stem at a sharp slant. J, j, f, g, y still have ends of the old kind.

**Soft and flowing: half good.** It is clearly another letter, and s, R and O have flow. But it is more a friendly handmade sans than Art Nouveau. At 100 the joins of n and a are lumpy, stems wave without a clear reason, and nothing has the long whiplash line. A true one needs its own rules for the leg, the arch and the ends, and an extreme waist. It proves the method, not the style.

Whole alphabet: it holds at both stops, but this is a check of parts and whites, not of beauty. 66 characters, 12 settings (ends of Weight, Width, Contrast, Serifs, two stops of Smooth to square, traps, Mine 1), Intensity 60 and 100:
- Superellipse breaks at Weight 0: h m n u at 60, and 13 characters at 100.
- Flowing breaks at Square: g at 60, q at 100.
- All other cases: none. The same check at Intensity 0: none.
- The 49 unit tests of engine, page data and font stay green, because no test uses a stop. The page tests were not run.
- Time to build the font: 100 ms now, 66 with Superellipse, 110 with Flowing (one run each, so only the size of the numbers counts).

## 4. Order of work: each slice is one pull request
| # | Slice | What can be tried | Size | Risk |
|---|---|---|---|---|
| 0 | Repair of Serifs (diagnosis, heading 4) | a serif that starts small | M | euro sign, thin serifs |
| 1 | Shape with 2 stops, Circles and Superellipse, and Intensity; the conversion | the pair itself, in Mine 1 | L | the data of kept settings; hairlines at Weight 0; Eight sides needs its corner rule here |
| 2 | The flow, axis, flare; stops Humanist and Flowing | two soft styles | L | lumpy joins; spikes at Smooth to square |
| 3 | Ends and legs: drop, kick, level end for all of a c e f g j r s t y C G J S 2 3 5 6 9 | each stop looks finished | L | most new faults come here; tiny whites |
| 4 | Three traditional stops from the research | 7 stops | M | they look alike without Contrast |
| 5 | Three to five artistic stops, one at a time, with a picture first | 10 to 12 stops | L, maybe two | blackletter may need a skeleton of its own: leave it out if so |
| 6 | Decorative letters and full Latin at each stop | nothing breaks when mixed | M | added strokes stay straight |

Size: M is one file group and its tests, L also new drawing rules and rounds of looking. Slices 1 and 2 are half known from the trial. The unsure part is the eye: plan at least two rounds of pictures for each new stop.
Slice 1 can go before slice 0. Only flare (slice 2) needs the repaired Serifs.
Stop after slice 2 and look: is this the kind of change that is wanted?

### Tests that turn red for a good reason
| Test | Why | What to do |
|---|---|---|
| `settings.test.ts`, the pasted line of Mine 1 | it says "shape 24" | new text "shape circles, intensity 52"; keep the old line as input and prove the same bytes |
| `settings.test.ts`, memory of older letters | new VERSION and conversion | add the case n = 0, 24, 50, 58 |
| `page.spec.mjs`, names of rows and the version | one row more, new version | new text |
| `known.test.ts`, `bends.test.ts`, `letters.*.test.ts` | **only if** the new keys join the row of random numbers (`hold.ts`, `anywhere`): every setting after it changes | draw the new keys from a second row of random numbers; then the old list stays valid |

New tests, written before the code:
- Intensity 0 gives the same bytes at each stop.
- Mine 1 gives the same bytes before and after the conversion.
- Each quarter of Intensity moves o, n and s by an amount that can be seen, also at Eight sides. (Superellipse now moves o 7 to 10 units in each quarter, Flowing 14 to 16.)
- One step of Intensity moves no edge more than 5 units.
- `holds` for each stop at 60 and 100, at the ends of each slider.
- No sharp spike: no corner under 25 degrees that the base has not. The present check did not see the spikes.

Before slice 5 the artistic stops must be chosen.
