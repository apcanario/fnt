# fnt: Shape as stops + Shape intensity. Research, 26 December 2026
Nothing in the repo was changed. Nothing here was seen by a person on a phone yet: "can be told apart" is a judgement from a contact sheet of real fonts.
## 0. Result
- 12 stops, from traditional to decorative: **Pen, Roman, Circle, Road sign, Screen, Compass, Deco, Tendril, Flowing, Manuscript, Gothic, Melted**.
- 4 are parameters only (Pen, Roman, Circle, Road sign). 3 are parameters plus a few new forms (Screen, Deco, Compass). 5 need new construction (Tendril, Flowing, Manuscript, Gothic, Melted).
- No stop for grotesque or neo-grotesque: **the base letter already is one**. Its o, widths and openings lie within a few hundredths of Inter (section 2). A stop there would look dead, as Shape 35 to 100 does today.
- Today's Shape moves o from n = 2.02 to 2.25. (Shape 100: n 2.25/2.33, open c .38, the rest as Shape 50.) Real styles go from 1.5 to over 5. That is why it is not seen.
- Trap: if Intensity stands at 0, the Shape slider does nothing. Start Intensity at 60, or lift it to 60 when Shape is first moved.
## 1. How to read the numbers
- **[M]** measured by me on the outline of an open font (regular, npm @fontsource). It is a relative or revival of the style, not the historical type. **[S]** a source says it, address in section 7. **[E]** my estimate.
- All widths and heights are of the ink, not of the advance. `n` = exponent of the superellipse |x/a|^n + |y/b|^n = 1: 2 = ellipse, 2.5 = soft square, 4+ = square with round corners, under 2 = towards a diamond. Outside / inside.
- `lean` = degrees that the thinnest place of o stands left of the top (0 = upright). `waist E` = middle of the bar / cap. `waist R` = floor of the bowl / cap. `e bar` = floor of the eye / x-height.
- `open c`, `open e` = height of the gap / x-height, 13 % in from the right side. `join n` = where the arch leaves the stem / x-height. `spread` = deviation of 12 capital widths / their mean (E F L S P B R T A H N O).
- From n to the handle in `letters.ts`: d = 2^(-1/n), k = (d - 0.5) / 0.375. So n 2 = 0.552; 2.5 = 0.69; 3 = 0.78; 4 = 0.91; 5 = 0.99; 1.6 = 0.40. `Path.C` caps handles at 0.92, so with no straight part n stops near 4.1. [calculated]
## 2. The base letter and the open fonts [M]
| Font (style) | xh/cap | asc/xh | n o | lean | O/cap | E/cap | S/cap | spread | waist E | waist R | e bar | open c | open e | join n | a, g |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **fnt, start (Shape 50)** | .74 | 1.42 | 2.14/2.20 | 0 | .91 | .66 | .75 | .12 | .52 | .53 | .57 | .41 | .17 | .67 | 2, 1 |
| fnt, Shape 0 | .69 | 1.49 | 2.02/2.01 | 0 | 1.06 | .67 | .71 | .16 | .52 | .52 | .57 | .41 | .17 | .72 | 2, 1 |
| fnt, Mine 1 | .77 | 1.41 | 1.99/2.00 | - | .93 | .65 | .71 | .13 | .52 | .54 | .57 | .52 | .25 | .63 | 1, 1 |
| Inter (neo-grotesque) | .75 | 1.33 | 2.15/2.18 | 0 | .89 | .61 | .72 | .13 | .51 | .50 | .58 | .41 | .19 | .74 | 2, 1 |
| Work Sans (grotesque) | .76 | 1.46 | 2.16/2.22 | 0 | .92 | .72 | .81 | .10 | .51 | .53 | .60 | .39 | .19 | .71 | 2, 2 |
| Cinzel (inscription, capitals) | - | - | O 2.15 | 6 | 1.02 | .67 | .51 | .23 | .49 | - | - | - | - | - | - |
| Marcellus (inscription) | .72 | 1.46 | 2.08/2.19 | 9 | 1.04 | .53 | .51 | .25 | .53 | .48 | .58 | .77 | .33 | .77 | 2, 1 |
| EB Garamond (old style) | .62 | 1.74 | 2.02/2.27 | 21 | 1.03 | .77 | .58 | .20 | .52 | .51 | .72 | .62 | .46 | .82 | 2, 2 |
| Libre Baskerville (transitional) | .69 | 1.56 | 2.03/2.16 | 6 | 1.08 | .83 | .69 | .14 | .52 | .54 | .69 | .61 | .42 | .74 | 2, 1 |
| Bodoni Moda (modern) | .61 | 1.63 | 2.08/2.37 | 0 | .85 | .72 | .64 | .13 | .52 | .52 | .62 | .48 | .42 | .68 | 2, 2 |
| Jost (geometric) | .66 | 1.69 | 2.06/2.08 | 0 | 1.01 | .57 | .66 | .23 | .54 | .51 | .60 | .59 | .15 | .74 | 2, 1 |
| Barlow (engineered) | .72 | 1.38 | 2.38/2.54, O 2.85/3.07 | 0 | .68 | .65 | .68 | .05 | .50 | .54 | .57 | .35 | .19 | .78 | 2, 1 |
| Michroma (square, wide) | .75 | 1.33 | 3.2/4.0, O 3.9/4.7 | 0 | 1.23 | 1.00 | 1.23 | .11 | .51 | .51 | .59 | .35 | .16 | .75 | 2, 1 |
| Orbitron (sci-fi) | .81 | 1.33 | 5.3/12 | 0 | 1.00 | .91 | 1.00 | .03 | .50 | .49 | .57 | .71 | .29 | .85 | 2, 1 |
| Righteous (deco, compass) | .75 | 1.40 | 2.03/2.08 | 0 | 1.03 | .68 | .80 | .11 | .50 | .40 | .38 | .36 | .36 | .67 | 2, 1 |
| Poiret One (deco) | .60 | 1.66 | 2.02/2.01 | 0 | 1.04 | .36 | .56 | .43 | .40 | .40 | .20 | .75 | .58 | .72 | 1, 1 |
| Federo (Jugendstil sans) | .63 | 1.58 | 2.01/2.34 | -9 | 1.07 | .61 | .59 | .19 | .60 | .45 | .57 | .79 | .39 | .85 | 2, 1 |
| Mystery Quest (curled) | .69 | 1.56 | 2.05/2.14 | 9 | .75 | .96 | .62 | .16 | .49 | .42 | .54 | .55 | .21 | .60 | 2, 1 |
| Uncial Antiqua | .59 | 1.47 | 2.12/2.29 | 0 | .85 | .72 | .68 | .11 | .40 | - | .64 | .79 | .36 | form of N | 1, 1 |
| UnifrakturCook / Maguntia | .71 / .79 | 1.42 / 1.24 | 1.53 / 1.69 out | 27 / 12 | 1.02 / .96 | .77 / .90 | .92 / .97 | .12 / .13 | - | - | .43 / .45 | .38 / .51 | .35 / .40 | .75 / .69 | 2 / 1 |
| Lobster / Kaushan (script) | .69 / .65 | 1.35 / 1.74 | about 2, slanted | - | .85 / .90 | .65 / .88 | .69 / .89 | .11 / .13 | - / .51 | - | .48 / .33 | .43 / - | - | **.49 / .41** | 1 / 2 |
| Caprasimo (soft, heavy) | .74 | 1.47 | 2.12/3.35 | 42 | 1.05 | .92 | .84 | .10 | .50 | .47 | .60 | .18 | .12 | .71 | 2, 2 |
| Original Surfer (low waist) | .65 | 1.64 | 2.06/2.19 | 0 | 1.07 | .77 | .93 | .10 | .36 | .41 | .36 | .33 | .17 | .63 | 2, 1 |
| Modak (bubble) | .84 | 1.29 | 2.18/6.5 | 15 | .99 | .84 | .92 | .07 | .50 | .54 | .59 | .05 | .05 | .61 | 2, 1 |

Limits: an outline inside with straight cuts gives n over 10, which only means "square". Lean says little when contrast is low. Script fonts: only the clear values. Pixelify Sans (pixel): all capitals .74 wide, spread .00.
## 3. The styles: what makes each skeleton different
Numbers without a mark are [E]; for the rest see section 2. "Ref." = reference only; no outline is copied.

| # | Style | Bowl, lean, join | Openings, proportions, waist, rhythm | Forms and ends | Ref. |
|---|---|---|---|---|---|
| 1 | Roman inscription | O near a circle [S, weak source]; lean 6 to 9 [M]; stem 1/8.5 to 1/9 of the height [S] | Widest rhythm of the classics: E, F, L, S half, O full [M]; waist .50-.53 | Wide open C, G; R leg straight from the bowl; Q long tail; capitals only | Trajan, Cinzel |
| 2 | Humanist (Venetian) | Circle by broad pen; lean 20-30; deep high join | Small x-height; c, e open; e bar slopes up [S] | a 2 with small bowl, g 2, y straight | Jenson, Centaur |
| 3 | Old style (garalde) | Lean 21 [M]; join .82 [M] | xh .62 [M]; e bar level [S] and high .72 [M] | Small eye of e; a with small bowl; R long leg | Garamond, Bembo |
| 4 | Transitional | Lean 6 [M]; fuller oval | Wider, more even; xh .69 [M] | Ends towards balls; Q with curl | Baskerville |
| 5 | Modern (Didone) | Upright, axis near vertical [S]; n inside 2.4 [M] | Capitals even in width; c closes .48 [M] | Thin arches leave the stem nearly level; R leg curls | Bodoni, Didot |
| 6 | Grotesque | Oval, no lean; slight thinning at joins | Widths even, ends level, G often with spur, R leg curled, openings not wide [S] | a 2, g 1 or 2 | Akzidenz, Work Sans |
| 7 | Neo-grotesque | n 2.15 [M], folded-up curves | Even widths; ends exactly level or upright [S] | g open tail [S] | Helvetica, Inter |
| 8 | Humanist sans | n 2.1; lean slight | Wide openings, capitals from square and half-square [S] | a 2, g 2 [S] | Gill Sans, Cabin |
| 9 | Geometric | Circle [S]; join shallow, bowl meets stem at a point | Narrow E F L P [S], wide O; tall ascenders over the caps [S] | a 1, M splayed, sharp points [S]; t a plain cross | Futura, Jost |
| 10 | Square, superellipse | n 3.2-4.7 [M]; squares with round corners [S] | Wide, S as wide as O [M] | Ends level; a 2, flat top | Eurostile, Michroma |
| 11 | Engineered (DIN) | Drawn on a grid with compass and ruler; no thinning at the joins [S]; straight sides, half-circle tops | Narrow O .68, spread .05 [M] | a 2, plain g, straight R leg | DIN 1451, Barlow |
| 12 | Rounded | As 7 or 9 | As 7 or 9; only the ends change: work of Corners | - | VAG, Nunito |
| 13 | Compass alphabet (Bauhaus) | Circle and bar only, one thickness, small letters only [S] | n = half circle on two posts; e bar level at the middle | a 1 = circle and bar; y = u with tail; g = circle and hook; open counters in the later one [S] | Bayer, ITC Bauhaus |
| 14 | Constructivist, grid (De Stijl) | Rectangles; no diagonals [S] | Widths equal, waist by grid | V as U with corner; K by steps | Van Doesburg |
| 15 | Modular, pixel, screen | Upright and level strokes only [S] | Spread 0 [M] | n and u the same part turned | New Alphabet |
| 16 | Stencil logic | Any skeleton, cut at the thin places; bridge .3-.5 of the stem | - | Already in Decorative (`cut`): not Shape | Stencil |
| 17 | Art Deco | Circles beside very narrow letters; **low waist** [S] | E .36, O 1.04, spread .43 [M]; small xh .60 | E, A, R, P, B low; e bar .20-.38 [M]; S small top | Broadway, Poiret One |
| 18 | Art Nouveau | Bowl heaviest low; strokes bow like a whip; Roman skeleton with uncial and broken loans, bottom heavy [S] | Waist very high or very low, slanting bars [S] | One-storey g, looped k [S]; R leg swings under the line; ends curl | Arnold Boecklin, Eckmann |
| 19 | Arts and Crafts | As 2, darker; capitals as 1 | High waist .60-.65; small raised o | A with a high or double bar (the double bar is in a later revival [S]) | Golden Type, Willow |
| 20 | Blackletter | Curves broken: points and angles [S]; o left side angular, right side round in Fraktur; both sides meet in an angle in Schwabacher [S] | Narrow, tall, even fence of stems [S]; o .69-.73 of xh wide [M] | a 2 or 1; ends as diamonds; join by a short slant | Textura, UnifrakturCook |
| 21 | Uncial, half-uncial | Broad round forms [S]; o 1.15 xh wide [M] | Short ascenders 1.2-1.3; nearly one height | Round d, E, M, h; g flat top, no bow; t with curved stem; round a [S] | Hammer Uncial |
| 22 | Calligraphic flow | Up-strokes stay on the paper: running construction [S]; arch leaves the stem at .41-.50 [M] | Narrow oval; n and u the same turned | a 1, e as one loop, y round, v round foot | Chancery hands, Lobster |
| 23 | Psychedelic | Letter fills its rectangle [S]; gaps become even slits | Waist far up or down; widths by the space | Legs swell at the ends; A, R, K bent | Wes Wilson after Roller |
| 24 | 70s soft and swash | Round full shapes, low contrast [S]; O leans back 20-40 | Large xh .74, small openings .12-.18 [M] | Swash on R, K, y; soft ends (Corners, Serifs) | Souvenir, Cooper |
| 25 | Reverse stress | Level strokes thickest [S] | Condensed, high xh | It is Contrast under 0, not a skeleton | Italian, French Clarendon |
| 26 | Wide sci-fi | n 5+ [M], O 1.0-1.3 | Spread .03 [M]; waist .50 | Open E and A without bar; e open | Orbitron |
| 27 | Bubble | Outside n 2.2, counters a slit [M] | c, e open .05 [M]; spread .07 [M] | It is Weight + Corners: under 0.35 stem/xh it does not exist | Modak |
## 4. The twelve stops, at Intensity 100
Order rule: each stop shares a feature with the next one: Pen (round, narrow and wide) > Roman (same rhythm, upright) > Circle (Roman widths) > Road sign (circle pulled long) > Screen (corners fuller) > Compass (arcs and posts) > Deco (arcs, moved waist) > Tendril (moved waist, bowed) > Flowing (bowed, running) > Manuscript (pen, broad) > Gothic (pen, broken) > Melted (even blocks, bent).
Values follow the measured font named in the last column, unless marked E. "=" keeps the base.

| Stop | xh/cap | asc/xh | n o out/in | lean | O | E | S | spread | waist E, B | waist R | e bar | open c / e | join n | a, g | From |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Pen | .62 | 1.65 E | 2.02/2.27 | 21 | 1.03 | .70 E | .58 | .20 | .53 | .51 | .70, slope 12 deg E | .62/.46 | .82 | 2, 2 | EB Garamond |
| Roman | .70 | 1.46 | 2.08/2.10 | 7 | 1.04 | .53 | .51 | .25 | .53 | .47 | .58 | .77/.36 | .77 | =, = | Marcellus |
| Circle | .66 | 1.65 | 2.00/2.00 E | 0 | 1.01 | .55 | .64 | .23 | .54 | .51 | .55 E | .59/.15 | .74 | 1, 1 | Jost |
| Road sign | .74 | 1.36 | 2.45/2.6, O 2.9/3.1 | 0 | .68 | .64 | .67 | .05 | .50 | .53 | .57 | .33/.17 | .78 | 2, 1 | Barlow |
| Screen | .77 | 1.33 | 3.6/4.4 | 0 | 1.10 E | .92 | 1.08 E | .06 | .51 | .50 | .57 | .35/.18 | .78 | 2, 1 | Michroma, Orbitron |
| Compass | .75 | 1.40 | 2.00/2.00, half circles on posts | 0 | 1.02 | .68 | .78 | .11 | .50 | .42 | .44 E | .36/.30 | half circle | 1, 1 | Righteous |
| Deco | .60 | 1.66 | 2.00/2.00 | 0 | 1.06 | .40 | .54 | .38 | .36 E | .38 | .30 E | .70/.45 | .72 | 1, 1 | Poiret One |
| Tendril | .68 | 1.55 | 2.0 top / 2.5 foot E | -10 | .92 E | .75 E | .60 | .17 | .64 E | .60 E | .66, slope 15 deg E | .55/.30 | .60 | 2, 1 | Federo, Mystery Quest, [S] |
| Flowing | .68 | 1.55 | 2.0/2.1, o .84 xh wide E | 30 E | .88 | .72 E | .68 | .12 | .52 | .48 | .48 | .45/.30 | .46 | 1, 1 | Lobster, Kaushan |
| Manuscript | .78 E | 1.25 E | 2.1/2.3, o 1.15 xh wide | 0 to -5 | .95 E | .75 | .68 | .11 | .42 | .45 E | .62 | .75/.36 | .62 E | 1, 1 flat top | Uncial Antiqua, [S] |
| Gothic | .75 | 1.33 | broken: 6 straight or nearly straight pieces, fits n 1.6 | 27 | .80 E | .70 | .72 E | .10 | .55 E | .50 E | .45 | .40/.35 | .75 by a slant of 40 deg E | 2, 1 | UnifrakturCook, Grenze Gotisch |
| Melted | .85 | 1.20 E | 3.0/5.0 E | 10 E | .85 E | .80 E | .85 E | .04 E | .66 E | .64 E | .66 E | .12/.10 | .60 | 2, 1 | Modak, [S] |

What each stop also needs, its test letters and what it must not break:
1. **Pen**: *a e g*. Parameters. The lean must show also at contrast 0: the upper left and lower right quarters get n 1.85, the other two 2.25 [E]. Keep: contrast (only turn it, never add it); the eye of e open at small sizes.
2. **Roman**: *E S R*. Parameters. The R leg is straight, from the bowl. Keep: E and L may not look like another font than H: stems stay equal. The change is mostly in capitals, so the page must show some while this stop is chosen.
3. **Circle**: *a o E*. Parameters; one-storey a exists. Also M splayed. Keep: a against o (stem at full height), l against I.
4. **Road sign**: *O C S*. Parameters, plus a true straight side on O C D G (40 % of the height [E]). Keep: the mean width of a line, by giving back what O loses.
5. **Screen**: *o S e*. Parameters, plus straight parts on each side, because k alone ends at n 4.1. Keep: it is not Square of "Smooth to square": always curves in the corner, radius at least 0.25 xh outside. D against O.
6. **Compass**: *a y e*. New: y as u with a tail, t as cross with a quarter circle, round tops for A and M. Reuse: a 1, g 1. No gaps in the outline (that is stencil). Keep: a, o, e apart; thinning at joins at black weights although the style has none.
7. **Deco**: *E R S*. Parameters if waist becomes a value. It is today a fixed number in E, F, B, P, R, A, K, S and e. New: S with small top, large foot. Keep: P against D; at waist .36 the lower room of E and B must stay over 1.2 thin strokes.
8. **Tendril**: *R a k*. New: stems bow by .03 of the height, foot of the bowl fuller, legs of R K swing out under the line, ends curl in by a third of a turn over Intensity 75. Keep: a stem is one weight at its middle; no overlap with Decorative leaves.
9. **Flowing**: *n u a*. New: arches that leave the stem at .46, u as n turned, v w y with round feet, an exit stroke of .18 xh on a d h i l m n t u. No slant (that is the italic) and no joined letters. Keep: n against u, r against v; join not black (needs a thinner arch at its start).
10. **Manuscript**: *d E g*. New: d with a bent-back stem, round E, round M and h, g with flat top and no bow, t with curved stem. Do not take the N-form of n, nor the closed t (reads as z or c). Keep: d against o, E against e by height.
11. **Gothic**: *o n g*. New: every curve becomes 2 or 3 pieces at a pen angle of 40 deg, arch = short slant, not a curve. Simple capitals as in Germania One and Grenze Gotisch, not Fraktur capitals. No k that looks like t, no long s. Keep: n u m i apart (keep the dot, and the open top of u); white between stems = white inside n.
12. **Melted**: *A R e*. New: strokes swell to the ends (+25 % at the ends, -15 % at the middle, so the area stays [E]), each letter fills its box, gaps .12 xh. Keep: the blackness of the line (area within 5 %), and gaps at least 1/3 of a thin stroke, else a and e close.
For all: digits and signs take only n, widths and waist, no new form. Accents follow the letter. Weight = the stem of n; within 3 % at every stop and Intensity. Contrast = thin/thick; within .03, except Pen and Gothic, where only its angle turns.
## 5. Intensity, 0 to 100
- t = Intensity / 100. Value = base + (stop - base) x t, for each value on its own. All values straight, but for n take d of section 1: equal steps then look equal. Intensity 0 = exactly the base letter, byte for byte, at each stop.
- Between two stops there is nothing: Shape has places, no numbers. Both controls stay sliders, as `docs/idea.md` asks ("where a form jumps, the slider has steps"). `STOPS` in `sliders.ts` already does this for "Smooth to square".
- What cannot be blended jumps. That is the usual way in variable fonts too: a to one-storey a, g to one-storey g by a swap at a limit [S]. The jump comes late enough that the values near it already look alike, and never two groups at one place:

| Intensity | Group that jumps | At the stops |
|---|---|---|
| 35 | a to one storey (Mine 1 has it already) | Circle, Compass, Flowing, Manuscript; Deco at 50 |
| 45 | g to two storeys / flat top | Pen / Manuscript |
| 50 | curve to broken pieces (all letters at once; the pieces first differ by 2-3 units, then grow) | Gothic |
| 55 | y t u v w | Compass, Flowing |
| 60 | round d E M h | Manuscript |
| none | S, R leg, bows, swelling, straight sides: they grow from length 0 | Deco, Tendril, Melted, Road sign, Screen |

- After a jump the new form starts mild and grows: use (Intensity - limit) / (100 - limit).
- What a person chose for a or g by hand always wins (`gOf` does this for g; without a choice g has one storey, FN-29). At "Cut corners" and "Square" the a stays two-storey (`aOf`), so no jump there.
- X-height, Ascenders, Capital height, Capital widths, Aperture and Width stay with their sliders: the stop moves their middle, the slider adds to it. At a limit the letters adapt.
- The mean width of a word (test: "nonhamburgefons") stays within 5 % at each stop, but Road sign -10 %, Screen +15 % [E]. So Shape is not felt as Width.
## 6. What to build, and in what order
1. Make values of what are numbers in the code: n by corner (four quarters, inside and outside), waist, height of the join, spread of the capitals, bar of e with its slope. After that Pen, Roman, Circle, Road sign and most of Screen and Deco work with no new drawing. That is a first half to show.
2. Then Compass and the S of Deco; then Flowing (its arch is also of use to a true italic); then Manuscript, Tendril, Gothic, Melted. Each one is a swap of a few letters; Gothic and Melted touch all.
3. Kept settings: `form` stays in the file as a hidden value of the base. Mine 1 (Shape 24) then opens equal, with Intensity 0. Do not try to turn old Shape numbers into a stop.
4. "Smooth to square" acts after Shape. With Gothic, Screen or Melted at Eight sides and more, both change the same corner: Gothic must win on its own pieces, or the page says it as End cut does.
5. Serifs act on top. Pen and Roman look right with them; Compass, Screen, Gothic and Melted need a look with Serifs over 0.
6. Tests: at Intensity 100 at least two of the three test letters of a stop lie 20 units or more (mean, em 1000) from the base and from each neighbour stop [E]; today 35 to 100 moves o by 2. Each 10 of Intensity moves them. Intensity 0 is byte-equal. Stem and area in the limits of section 4. a o e, n u, D O, d o differ at 16 px.
7. If 12 are too many on a phone (12 places in about 330 px = 28 px each), leave out Compass and Manuscript first: ten remain, in the same order.
Not made stops, and why: rounded = Corners; stencil = Decorative `cut`; pixel and grid = Smooth to square, last places; reverse stress = Contrast under 0; bubble = Weight + Corners; 70s soft = Pen + Corners + Weight, with swash as Decorative; transitional and modern = Pen or base + Contrast + Serifs; neither can be told from its neighbour without contrast.
## 7. Claims and addresses
Verified by reading the page (through the page reader):
- Venetian sloping bar of e, level in garalde, near-vertical in transitional, pointed and angular blackletter: https://en.wikipedia.org/wiki/Vox-ATypI_classification
- Grotesque, neo-grotesque, geometric and humanist sans features: https://en.wikipedia.org/wiki/Sans-serif
- Blackletter, with the o of Fraktur and Schwabacher: https://en.wikipedia.org/wiki/Blackletter . Uncial and half-uncial forms: https://en.wikipedia.org/wiki/Uncial_script
- Bottom heavy, uncial and broken loans, one-storey g, looped k: https://en.wikipedia.org/wiki/Arnold_B%C3%B6cklin_(typeface) . Whiplash lines: https://en.wikipedia.org/wiki/Art_Nouveau
- Grid, compass, no thinning: https://en.wikipedia.org/wiki/DIN_1451 . Level strokes thickest: https://en.wikipedia.org/wiki/Reverse-contrast_typefaces
Seen only as an extract in the search result, page not opened (two of these hosts are blocked here):
- Low waist as a mark of Deco: https://letterformarchive.org/art-deco/ and https://myfonts.com/pages/fontscom-learning-fyti-typefaces-art-deco
- Very high and very low waists, slanting bars in Art Nouveau: https://www.myfonts.com/pages/fontscom-learning-fyti-typefaces-art-nouveau
- Stem 1/8.5 to 1/9: https://penelope.uchicago.edu/encyclopaedia_romana/imperialfora/trajan/column.html . O as a circle (weak): https://vectree.io/pdf/c/roman-inscriptional-geometry
- E F L P narrow in Futura: https://Perlego.com/book/1102365/never-use-futura-pdf . Ascenders over the caps: https://www.myfonts.com/a/font/content/font-field-guide/Futura
- Squares with round corners: https://www.wikiwand.com/en/Eurostile . Melior and the superellipse: https://www.typewolf.com/melior (no exponent found in any source)
- Compass alphabet: https://theartstory.org/amp/artist/bayer-herbert/ ; open counters: https://www.creativebloq.com/typography/greatest-fonts-97-itc-bauhaus-71412410
- No diagonals: https://en.wikipedia.com/wiki/Architype_Van_Doesburg ; only level and upright: https://www.wikipedia.org/wiki/New_Alphabet
- Roller, Wilson, letters that fill the space: https://luc.devroye.org/fonts-51665.html and https://en.wikipedia.org/wiki/Wes_Wilson . Double bar: https://luc.devroye.org/fonts-39934.html
- Souvenir round and low in contrast: https://en.wikipedia.org/wiki/Souvenir_(typeface) . O of Cooper Black tilts back: https://en.wikipedia.org/wiki/Cooper_Black
- Running and interrupted construction: https://www.lettermodel.org/letterform_construction.html . Swap of a and g at a limit: https://handbook.glyphsapp.com/switching-shapes/
Inferred, no source: every [E]; all "keep" rules; waist .60-.65 in Arts and Crafts; the order of the stops; that the names are free (no trade mark search was made). "Uncial" was avoided as a name because few people know it.
