// Spacing and kerning by rules, for letters, figures and signs: layout() -> advances and pairs.
// No code from another tool. The numbers were fitted on measures of open fonts; no table of a font is in here.
//
// The idea, in three steps:
// 1. LEVEL. The space that a straight wall gets on each side follows from the counter of n, the x-height and the serifs.
// 2. SIDES. Each side of a glyph is compared with a straight wall. A side that goes back from its outermost point
//    gets less space. "How far back" is a soft minimum of the depth over the height, at a small and a large scale.
// 3. PAIRS. The same measure for two glyphs side by side. A part of what the two sides do not explain is the kerning.
import type { Contour, Plan, Point } from './types.ts';

/** The Spacing slider in units: what each pair gets. */
export const trackOf = (g: Plan) => { const n = (0.545 - 0.045 * g.geo) * g.cN + 0.1 * g.V; return g.track < 0 ? g.track * 0.45 * n : g.track * 0.9 * n; };

const P = {
  g: [10, 68], w: [0.3, 0.7],      // the two scales (units at x-height 500) and their weights; the weights add up to 1
  slope: 1.4,                      // ink reaches this far up and down: depth per unit of height
  plat: 60,                        // a part that is thinner than this from top to bottom counts as if it were this thick
  edge: 0.8,                       // rows at the two ends of the zone count more than rows in the middle: 1 + edge * u^2, u = -1..1
  stem: { on: 0.4, tol: 0.03, f0: 0.65, f1: 1, d0: 1.5, d1: 2.2 }, // rhythm of stems, see stemLike()
  level: { k: 0.4219, a: 0.6, b: 0.301, s: -0.512 }, cap: { a: 1.124, s: 0.118 }, // level K = k counter^a xheight^b exp(s serif / xheight); a from inside the families (weight, width), k, b, s between them (fit.mjs)
  // kerning. slope, markSlope: its own reach up and down (ink at another height counts less for a pair than for a side: a v goes under
  // the arm of T; a punctuation mark keeps the reach of the sides). The pair measure gives a raw value: what the two sides do not explain.
  // The kerning is a part of it, as designers do it (fit on 108 open families, fitresp in the report):
  //   kerning = far * raw - knee * (1 - exp(-raw / rho)), never more than `cap`  (all in units at x-height 500; raw is the size of a negative value)
  // so a small raw value gives little and a large one nearly `far` of what it is. The parts [far, knee, cap] by kind of pair:
  kern: { slope: 3, markSlope: 1.4, rho: 35,
    strong: [0.85, 15, 110],        // a capital, then a letter: T o, A V. The fit of all such pairs gives knee 25; 15 is nearer for the pairs that a reader knows (To, AV, Va), and no worse for the rest
    low: [0.35, 0, 60],             // two small letters
    lowCap: [0.3, 0, 60],           // a small letter, then a capital
    mark: [0.75, 20, 80], markFirst: [0.45, 5, 80], markIn: 0.35, // a letter, then a punctuation mark (a period under the arm of r); a mark, then a letter. All of it when 0.35 of the mark's height or more is inside the band of the letter, less below that
    marks: [0.1, 0, 60],            // two marks
    fig: [0.1, 0, 60],              // a pair with a figure: designers leave figures almost without kerning
    from: 4, full: 14,              // below `from` units no kerning, above `full` all of it
    pos: 0.25, posFrom: 6, posFull: 36, // a pair that the measure opens: a quarter of it, from 6 units, all of it above 36
    ov: 0.22 },                     // the boxes of the two glyphs overlap by this part of the narrower one at most
  // figures and punctuation: their level as a part of the level of the small letters (marks: of K + 0.17 serif), left and right (medians of 108 open families).
  // A mark that is not in the list gets its part from its height: `low` for a small mark, `tall` for one as high as a capital, `dash` for a bar.
  marks: { '0': 1.14, '1': [1.38, 1.33], '2': [1.21, 1.16], '3': [1.24, 1.16], '4': [1.37, 1.25], '5': 1.19, '6': 1.2, '7': [1.23, 1.19], '8': 1.18, '9': 1.19, '.': 0.91, ',': [0.89, 1.01], ':': 0.96, ';': [0.96, 1.07], '!': 1.2, '?': [1.24, 1.18], "'": 0.9, '"': 0.9, '\u2019': [0.86, 0.9], '\u2018': [0.92, 0.85], '\u201c': [0.92, 0.85], '\u201d': [0.86, 0.9],
    '(': [1.27, 0.99], ')': [0.99, 1.27], '[': [1.16, 1.07], ']': [1.07, 1.16], '/': 1.2, '&': [1.21, 1.09], '@': 1.31, '*': 1, '\u00ab': [1.2, 1.02], '\u00bb': [1.02, 1.2], '-': 0.79, '\u2013': 0.67, '\u2014': 0.67 },
  mark: { low: 0.9, tall: 1.2, dash: 0.72, fig: 1.19, serif: 0.17 }, figK: [0.67, 0.055], // marks do not lose space with serifs: their level is a part of K + 0.17 serif length. The level of figures: 0.67 K + 0.055 cap height stands for 1.19 K at the regular weight
  serif: 0.15,                     // from this serif length (a part of the x-height) a font counts as one with serifs
  gap: { sans: 22, serif: 14, fine: 6 }, // two letters never come nearer than this on any height: without serifs, with serifs, with hairline serifs (units at x-height 500). The middle value of designers for v y: 36, 16, 4
  close: { at: 40, part: 0.45 },  // see above: below this distance between two n, serif to serif
  join: { from: 25, to: 55, part: 0.25 }, // f before b h k l, see guard()
  accent: 1.2,                     // ink that stands apart from its letter (the dot of i, an accent) stays this far from the next letter when a pair is kerned: 1.2 K, as designers keep the dot of i from the arm of T
  word: [0.49, 0.49, 0.145],       // word space = a counter + b stem + c x-height: it follows the width of the letters and not the weight, as in designers' fonts
};
// HABITS. What designers do beyond the measure, as a mean over 88 open families (not a table of any font): for a side of a letter and for a pair of groups
// five numbers: [always, x serifs 0..1, x contrast with serifs, x contrast without serifs, x (stem / x-height - 0.18) * 5], units at x-height 500
const SIDE = 'a<\t-3,7,1,-2,2|a>\t-1,-1,-5,-1,2|b<\t-1,3,1,0,0|b>\t-2,4,1,-1,3|c<\t0,4,1,-1,4|c>\t-8,5,1,-2,3|d<\t-1,5,1,-1,3|e<\t0,4,1,-1,4|e>\t-4,3,0,-1,3|f<\t-6,3,0,-1,0|f>\t2,-3,-3,-2,-1|g<\t1,8,3,0,2|h<\t-1,3,1,0,0|h>\t1,2,0,-1,1|i<\t1,-3,1,0,-1|i>\t2,2,1,0,-1|j<\t2,1,1,0,-2|j>\t3,6,3,-1,-1|k<\t0,3,1,0,0|k>\t-9,1,0,-2,4|l<\t1,2,1,0,0|l>\t2,3,1,-1,-1|m<\t-1,-2,0,1,0|m>\t0,2,0,0,1|n<\t-1,-2,0,0,-1|n>\t1,2,0,0,1|o<\t0,5,1,-1,4|o>\t0,4,1,-1,4|p>\t-2,4,1,-1,3|q<\t-1,5,1,-1,3|q>\t2,4,1,0,-1|r<\t-1,-2,0,0,-1|r>\t4,0,-2,-1,0|s<\t-4,7,-1,-2,1|s>\t-5,8,-1,-1,1|t<\t-7,4,0,-1,2|t>\t-10,1,-3,-3,2|v<\t-1,1,1,-2,4|v>\t-1,3,1,-2,5|w<\t-4,4,1,-2,3|w>\t-3,5,1,-2,4|x<\t-7,0,0,-2,3|x>\t-7,1,1,-2,4|y<\t-1,1,0,-2,5|y>\t-2,3,1,-2,5|z<\t-3,3,-1,-1,-1|z>\t-5,2,-2,-1,-2|A<\t0,0,1,-2,7|A>\t0,-1,1,-2,8|B>\t-2,2,1,-2,5|C<\t1,2,1,0,7|C>\t-2,-2,-2,-2,2|D>\t2,2,0,-1,7|E>\t-1,-6,-3,-2,-1|F>\t7,-9,-3,-1,0|G<\t1,2,1,0,7|G>\t-1,1,-3,-3,4|J<\t9,-4,-1,0,2|J>\t1,3,0,-1,1|K>\t-4,-6,-2,-2,6|L>\t15,-18,-4,0,2|O<\t0,3,1,0,7|O>\t1,2,0,-1,7|P>\t6,-2,-2,-1,7|Q<\t0,3,1,0,7|Q>\t-2,1,-4,-1,6|R>\t-2,-5,-4,-2,6|S<\t-1,0,-3,-1,4|S>\t-3,1,-1,-2,4|T<\t9,-13,-3,0,1|T>\t9,-14,-4,-1,2|U<\t1,3,2,-1,1|U>\t1,2,0,-2,2|V<\t-1,0,1,-2,8|V>\t-1,0,1,-3,8|W<\t-4,2,1,-1,7|W>\t-4,2,-1,-2,8|X<\t-5,-6,-1,-1,6|X>\t-4,-6,-2,-2,7|Y<\t8,-4,1,-1,8|Y>\t9,-4,-2,-2,8|Z<\t0,-2,-2,-1,-1|Z>\t-3,-3,-2,-2,-1|0<\t-2,3,-1,-1,-1|0>\t-2,2,-1,-2,-2|1<\t3,-5,6,1,-6|1>\t6,-1,6,2,-9|2<\t-1,4,1,0,-7|2>\t1,1,-1,-1,-8|3<\t-5,3,1,-1,-4|3>\t1,9,1,-1,-3|4<\t-3,2,1,-1,-3|4>\t-3,4,-3,-1,-4|5<\t-3,6,2,-1,-5|5>\t0,6,2,-1,-5|6<\t0,6,1,-1,-2|6>\t-2,4,-1,-2,-3|7<\t8,-5,1,2,-9|7>\t8,-2,2,2,-6|8<\t-2,6,0,-1,-2|8>\t-2,5,-1,-1,-2|9<\t-1,4,1,-1,-3|9>\t0,4,-1,-1,-3|.<\t0,0,1,-1,7|.>\t1,-1,0,-2,6|,<\t-2,0,3,0,7|,>\t1,1,-2,-3,8|:<\t-1,1,2,-1,7|:>\t-1,-1,2,-1,6|;<\t-1,0,4,0,8|;>\t0,0,0,-3,7|!<\t-5,4,4,-2,6|!>\t-4,5,2,-3,5|?<\t3,-5,1,1,11|?>\t3,-3,0,-1,15|\'<\t-1,1,1,0,5|\'>\t0,0,1,-1,5|"<\t-1,1,1,0,5|">\t0,-2,2,0,5|(<\t2,-1,0,0,9|(>\t4,-5,-2,-1,8|)<\t3,-5,-2,-1,8|)>\t3,-1,0,-1,9|-<\t-1,-1,-3,-1,5|->\t0,-1,-3,-1,5|\u2013<\t-1,-4,-6,0,6|\u2013>\t1,-5,-5,-1,5|\u2019<\t-2,2,2,1,7|\u2019>\t0,-1,-1,-1,10|\u201c<\t1,0,-2,-1,9|\u201c>\t-2,0,3,1,8|\u201d<\t-1,1,1,1,8|\u201d>\t1,-2,-1,0,9|/<\t-1,-3,2,1,15|/>\t4,-8,0,1,12';
const PAIR = 'a t\t-4,11,-1,-2,0|a v\t-7,6,-1,-2,0|a T\t-7,8,-6,-5,4|a Y\t-4,0,-8,-7,0|a ?\t-6,0,-1,-3,1|a \u2019\t-15,-10,1,-1,2|a )\t-5,-1,-4,-5,2|a -\t-6,3,-8,-3,4|a \u201c\t-14,-11,-6,-3,7|o f\t-5,10,2,-3,-1|o v\t-10,5,3,-3,-1|o x\t-5,3,1,-2,-3|o A\t-4,-3,-4,-4,1|o J\t-1,-3,-8,-4,1|o T\t-9,3,-7,-5,1|o V\t-5,-7,-8,-3,0|o Y\t-10,4,-6,-8,-1|o .\t-11,-2,5,-2,4|o ?\t-6,2,4,-5,1|o \u2019\t-22,-4,4,0,3|o )\t-14,2,0,-5,3|o \u201c\t-20,-9,-4,-3,8|o /\t-8,1,1,-3,2|c v\t-9,4,2,-3,0|c x\t-8,2,2,-3,0|c T\t-4,7,1,-6,4|c V\t-4,0,-4,-6,3|c Y\t-9,2,-5,-8,0|c .\t-5,-1,2,-1,3|c \u2019\t-12,0,3,-1,0|c )\t-11,3,0,-5,2|c \u201c\t-12,-1,0,-2,4|c /\t-6,1,-2,-3,1|n \u2019\t-7,-5,2,0,0|n \u201c\t-7,-8,-1,-2,3|f a\t-7,6,-1,-3,-2|f l\t0,6,0,-2,2|f o\t-10,6,-4,-3,1|f f\t-6,8,-1,-2,0|f i\t0,6,3,-1,2|f j\t-2,8,1,-1,2|f s\t-6,5,-2,-2,-1|f A\t-9,7,-1,-8,3|f H\t0,8,0,-1,0|f J\t-2,8,7,-6,3|f S\t0,8,-2,-3,2|f T\t9,7,3,-4,0|f V\t9,11,5,0,0|f X\t8,8,0,-3,-1|f Y\t9,7,0,-3,0|f Z\t3,10,0,-4,0|f .\t-15,2,5,-3,5|f ?\t7,16,8,-2,8|f \u2019\t13,23,8,1,4|f )\t20,22,7,-2,5|f -\t-14,3,-6,-6,6|f \u201c\t14,22,5,-4,5|f /\t-4,-2,-4,-6,2|k a\t-6,2,0,-3,-1|k o\t-5,3,0,-2,-3|k s\t-7,5,1,-3,0|k v\t-5,-2,1,-2,1|k O\t-4,-2,-2,-3,4|k Y\t1,-5,-7,-8,3|k (\t1,4,0,-2,2|k )\t-6,0,-1,-5,2|k -\t-7,13,-1,-8,2|k \u201c\t-2,-4,-4,-3,3|r a\t-6,1,2,-3,-4|r s\t-4,2,0,-1,-3|r v\t6,1,-1,-2,1|r A\t-2,-2,-4,-8,1|r J\t1,-4,-6,-8,4|r T\t8,-10,-1,-6,1|r V\t-1,-3,-4,-4,1|r X\t6,-2,-1,-7,4|r Z\t16,-5,0,-4,-3|r .\t-16,-3,12,-2,6|r )\t-7,-4,-3,-6,1|r -\t-8,9,-3,-6,2|s v\t-7,2,0,-2,-1|s x\t-7,6,-1,-2,0|s Y\t-3,1,-7,-9,1|s \u2019\t-10,1,2,1,0|s )\t-9,1,-3,-5,2|s \u201c\t-11,2,-4,-2,4|s /\t-5,1,-2,-3,1|t o\t2,5,-1,-3,-5|t f\t-6,7,-3,-1,2|t t\t-8,8,-2,-2,1|t T\t7,-8,-4,-6,1|t )\t-2,-2,-4,-5,2|t -\t-1,12,-5,-4,2|t \u201c\t-4,1,-5,-2,4|v a\t-11,4,3,-3,-2|v o\t-10,4,1,-2,-1|v s\t-8,3,2,-2,-1|v A\t-11,-1,-3,-8,0|v J\t-5,-2,-3,-7,5|v T\t-3,-5,-2,-7,3|v V\t-5,-3,-2,-5,3|v Y\t-7,1,0,-10,3|v Z\t8,-2,1,-5,-3|v .\t-14,-2,4,-3,0|v )\t-11,-2,-2,-6,3|v -\t-9,-1,-2,-4,2|v /\t-6,5,1,-4,2|x a\t-6,3,1,-3,-1|x o\t-5,3,2,-2,-2|x s\t-6,5,0,-2,0|x )\t-6,-1,-1,-4,3|x -\t-9,10,2,-6,6|z T\t8,-7,-6,-6,2|z )\t-5,-1,-3,-3,3|A o\t-9,1,1,-2,-1|A t\t-6,5,4,-3,0|A v\t-11,2,2,-3,-4|A O\t-4,8,3,-3,-2|A S\t-7,3,0,-3,2|A T\t-7,1,6,-5,-2|A V\t-6,-3,3,-2,-8|A Y\t-7,-10,4,-3,-8|A \u2019\t-8,5,9,-3,-3|A )\t5,-3,-2,-5,5|A -\t-13,-7,-1,-5,4|A \u201c\t-6,0,7,-3,-1|B A\t-5,4,5,-4,0|B H\t0,8,5,-1,0|B T\t7,-5,3,-3,-7|B V\t-1,5,7,-3,-3|B X\t6,2,6,-2,-2|B Y\t1,3,5,-3,-2|B Z\t7,-2,3,-2,-6|B .\t-6,-5,5,-1,4|B -\t-4,3,-2,-3,4|B /\t-8,-1,3,-4,1|C i\t3,4,2,-2,-2|C n\t3,3,1,-2,-1|C v\t9,-3,-1,-3,-6|C z\t-2,9,1,-3,-2|C A\t-6,7,4,-4,0|C O\t7,-2,-1,-3,-3|C .\t-7,1,3,-2,5|C -\t6,0,-6,-5,-1|C /\t-4,-1,0,-3,2|O x\t-7,0,-1,-2,1|O A\t-4,3,2,-3,-2|O H\t1,8,1,-2,0|O T\t12,-10,1,-3,-5|O V\t-4,3,1,-3,-3|O X\t6,10,6,-3,-4|O Z\t14,-3,3,-1,-6|O .\t-14,-1,9,-4,2|O \u2019\t-5,-2,4,-1,2|O -\t-5,2,-4,-2,4|O \u201c\t-5,-2,0,-3,3|O /\t-13,2,0,-3,1|E a\t5,-3,0,-4,-7|E o\t4,-3,-2,-3,-5|E f\t6,-4,0,-2,-5|E t\t10,-4,0,-1,-7|E v\t13,0,2,-3,-9|E O\t9,-2,0,-1,-6|E J\t6,-6,-2,-3,-4|E S\t8,-5,-4,-4,-6|F a\t4,5,5,-3,-7|F o\t-6,9,4,-4,-4|F i\t3,12,6,-2,-2|F s\t-5,9,5,-4,-2|F x\t8,-6,0,-3,-4|F z\t20,-14,-1,-2,-10|F A\t-1,0,4,-4,-8|F X\t2,2,4,-3,-1|F Y\t-5,2,3,-5,0|F Z\t9,-9,-1,-3,-3|F 4\t-6,4,0,-4,2|F .\t-4,-10,5,-5,0|F -\t-8,4,3,-6,4|F /\t-5,1,9,-6,-3|H t\t0,6,2,-2,1|H O\t1,6,2,-2,1|H .\t-4,-4,3,-2,2|H -\t-3,-2,-3,-3,3|H /\t-5,-3,1,-3,2|K o\t6,1,1,-2,-4|K j\t2,9,-2,-3,0|K t\t4,6,6,-3,-1|K v\t6,6,7,-4,-7|K A\t-3,-3,-1,-4,2|K O\t8,10,4,-3,-5|K V\t-3,-6,0,-2,0|K Y\t-2,-9,1,-4,0|K 4\t-6,4,-1,-5,-1|K (\t7,7,2,-4,1|K -\t-9,5,3,-9,4|L o\t6,-7,2,-4,-5|L t\t6,-3,-1,-3,-1|L v\t7,2,4,-6,-6|L O\t20,-21,-1,-4,-10|L T\t-11,18,12,-10,2|L V\t4,1,5,-5,-10|L Y\t-10,3,11,-7,-8|L .\t-3,-2,0,-2,6|L ?\t5,-1,4,-7,0|L \u2019\t8,-1,9,-9,-5|L )\t7,-5,-1,-6,5|L \u201c\t14,-6,5,-8,-1|R a\t-5,3,0,-4,0|R o\t-3,7,1,-3,-3|R v\t-5,-5,1,-2,1|R O\t-4,11,3,-3,-1|R T\t7,-11,-2,-3,-5|R Y\t-3,-8,-5,-3,-3|R -\t-10,11,-1,-7,4|R \u201c\t-3,-4,-3,-4,3|S i\t1,7,4,-2,-1|S v\t4,2,0,-2,-5|S x\t5,5,3,-2,-4|S z\t5,6,-1,-1,-6|S A\t-6,6,4,-4,1|S V\t-3,-3,0,-3,-2|S X\t1,4,4,-4,2|S Y\t-2,-5,2,-4,-1|S .\t-5,-4,4,-1,4|S /\t-6,1,-2,-3,0|T a\t-5,19,4,-4,-2|T o\t-10,26,3,-3,2|T i\t0,12,7,-3,-2|T n\t7,-4,1,-3,-1|T s\t-4,22,4,-4,-1|T v\t-7,-1,-3,-4,-9|T x\t-4,-5,4,-4,-7|T z\t4,0,4,-1,1|T A\t-6,1,5,-5,-2|T O\t10,-7,2,-2,-5|T J\t-14,7,11,-3,5|T S\t6,-7,-2,-4,-4|T T\t9,-9,-2,-3,4|T 4\t-13,9,-3,-7,-3|T .\t-27,5,7,-5,6|T \u2019\t5,-3,-2,-1,2|T (\t20,-9,1,-3,-5|T -\t-19,15,4,-8,12|T /\t-7,6,9,-6,0|V a\t-6,-2,1,-3,-7|V o\t-8,0,-2,-3,-6|V f\t-6,4,3,-3,0|V i\t4,3,-8,-2,-5|V s\t-2,-2,1,-3,-6|V t\t-5,5,1,-3,0|V v\t-9,1,-1,-5,0|V x\t-7,6,0,-4,-2|V A\t-6,-4,-1,-3,-8|V O\t-5,5,2,-3,-2|V J\t-3,-2,2,-2,-3|V S\t-5,8,5,-3,1|V T\t6,-7,0,-2,3|V 4\t-15,8,1,-6,1|V .\t-16,-6,-5,-3,-1|V :\t-9,7,5,-5,4|V (\t6,13,4,-5,4|V -\t-20,0,0,-8,9|V /\t-12,2,7,-4,-1|Y a\t-12,7,2,-6,-10|Y o\t-13,8,-2,-5,-8|Y f\t-7,4,4,-4,1|Y i\t-4,2,-6,-3,-2|Y j\t-3,-4,-4,-2,-2|Y s\t-11,5,3,-4,-8|Y t\t-6,7,-1,-4,-2|Y v\t-14,3,3,-5,-3|Y x\t-10,2,2,-3,-4|Y A\t-9,-11,1,-4,-8|Y O\t-5,10,2,-3,-4|Y J\t-10,-1,7,-3,-2|Y X\t-1,-5,0,-3,1|Y Y\t5,-7,0,-4,4|Y 4\t-15,11,0,-9,0|Y .\t-23,-3,-5,-6,-3|Y :\t-6,4,1,-8,4|Y (\t16,10,2,-6,3|Y -\t-16,8,1,-11,8|Y /\t-11,4,3,-7,-3|Z a\t9,-6,0,-4,-7|Z o\t18,-16,-3,-3,-9|Z i\t8,-5,1,-2,-4|Z j\t7,3,-4,-2,-4|Z n\t9,-3,0,-3,-5|Z t\t7,1,0,-3,0|Z v\t8,7,5,-4,-8|Z O\t18,-13,0,-2,-7|Z (\t7,-4,-2,-3,-4|Z -\t14,-10,-9,-6,-1|0 -\t-5,3,-5,-2,2|0 /\t-5,0,0,-2,2|7 o\t-7,5,3,-1,-2|7 s\t-6,6,1,-1,-2|7 A\t-18,9,-2,-5,-3|7 T\t6,-7,0,0,1|7 0\t-4,-2,0,2,-2|7 4\t-27,6,-6,4,-5|7 .\t-30,4,10,3,-4|7 -\t-14,0,1,-1,0|7 /\t-21,3,4,0,-2|. o\t-8,-1,3,-3,4|. t\t-5,1,1,-3,3|. v\t-9,-2,5,-4,1|. O\t-11,-2,10,-5,1|. T\t-25,2,4,-8,5|. V\t-17,-4,-4,-6,0|. Y\t-24,-1,-3,-7,0|. 0\t-3,-3,0,-2,0|. 1\t-18,14,9,-3,-1|. 4\t-4,-2,-1,-2,3|. \u2019\t-7,-19,9,-11,-6|. (\t-4,0,-1,-3,4|. )\t-3,-2,-2,-4,3|. \u201c\t-6,-21,4,-11,-6|: T\t6,-6,5,-5,3|: V\t-5,4,11,-4,3|: Y\t-2,3,11,-8,5|: -\t-1,-3,-4,-3,4|: /\t1,-7,1,0,3|? A\t6,7,1,-5,3|? J\t12,-4,-2,-4,0|? -\t-5,2,-3,-5,6|? /\t-5,0,2,-4,4|\u2019 a\t-20,3,1,-2,1|\u2019 o\t-29,0,3,-2,4|\u2019 n\t-6,0,0,-1,1|\u2019 s\t-25,5,5,-4,2|\u2019 x\t-3,-3,-2,-2,1|\u2019 A\t-17,0,5,-7,0|\u2019 V\t4,-2,2,-2,4|\u2019 Y\t4,-4,1,-3,4|\u2019 4\t-11,5,0,-2,1|\u2019 .\t-11,-4,3,-11,-3|\u2019 /\t-16,0,0,-4,2|( a\t-8,1,-1,-4,0|( o\t-13,1,0,-4,2|( f\t-7,3,-2,-3,2|( j\t30,-4,-2,4,1|( n\t-4,-2,-2,-3,2|( s\t-9,0,-3,-4,2|( t\t-8,1,-2,-4,2|( v\t-8,0,-3,-4,2|( x\t-5,-2,-2,-4,3|( z\t-5,0,-3,-4,2|( O\t-6,-1,-1,-4,4|( J\t3,10,10,-3,2|( 4\t-9,1,-1,-4,2|( (\t-6,-5,-2,-5,4|( -\t-6,-2,-6,-3,2|) T\t15,-7,1,-3,-2|) V\t5,10,3,-5,3|) X\t6,6,3,-3,2|) Y\t14,7,3,-5,3|) .\t-4,0,0,-2,4|) )\t-6,-5,-2,-5,4|) -\t-12,1,-7,-1,10|) /\t-3,-2,-2,-1,5|- a\t-5,5,-3,-5,3|- o\t-3,1,-4,-2,5|- f\t-7,3,-3,-3,4|- j\t-5,1,-4,-2,2|- t\t-8,6,-3,-3,4|- v\t-8,-1,-3,-5,3|- x\t-10,7,2,-6,6|- A\t-11,-9,-1,-6,4|- H\t-3,-4,-2,-3,3|- O\t-5,1,-2,-2,5|- J\t-8,1,-5,-7,6|- T\t-19,5,2,-11,9|- V\t-18,-4,1,-7,9|- X\t-10,4,6,-9,8|- Y\t-20,1,3,-12,8|- Z\t-6,9,0,-7,5|- 0\t-8,4,-3,-4,3|- 1\t-10,1,4,-5,2|- 4\t-9,0,-7,-4,4|- .\t4,2,-2,-5,-5|- :\t-3,-2,-3,-4,3|- ?\t-5,0,1,-4,6|- (\t-12,0,-6,-1,11|- )\t-6,-1,-5,-5,3|- \u201c\t6,2,-2,-5,-1|- /\t-7,2,-2,-5,6|\u201c a\t-17,6,3,-1,3|\u201c o\t-25,-2,4,-1,7|\u201c s\t-19,2,7,0,3|\u201c A\t-24,-1,1,-6,-1|\u201c O\t-5,-5,5,0,2|\u201c J\t-13,6,7,-3,0|\u201c T\t7,-3,0,0,2|\u201c V\t6,-2,4,0,2|\u201c Y\t6,-4,2,-1,2|\u201c 4\t-11,5,3,0,1|\u201c .\t-7,-10,0,-10,-7|\u201c :\t1,3,5,-1,-2|\u201c -\t6,0,3,-2,-2|\u201c /\t-8,0,6,-1,2|/ a\t-27,2,0,-4,-3|/ o\t-28,0,-3,-4,1|/ f\t-6,-2,0,-3,0|/ n\t-14,-2,-2,-3,0|/ s\t-22,0,-2,-4,-1|/ t\t-5,-3,-3,-2,-1|/ v\t-9,-1,-3,-3,1|/ x\t-12,-4,-2,-3,1|/ z\t-12,-4,-2,-3,-3|/ A\t-11,3,-2,-7,-1|/ O\t-6,3,1,-4,0|/ T\t7,-7,-2,-2,2|/ V\t6,-2,-1,-2,2|/ Y\t8,-6,-2,-3,3|/ 4\t-19,-2,-6,-4,1|/ .\t-5,-13,6,-2,0|/ :\t-3,-4,4,-2,3|/ (\t-5,0,-3,-3,6|/ -\t-7,-1,-3,-4,3|/ /\t-69,4,15,-10,3';
const GROUP1 = '0\t0\n1\t0\n2\t0\n3\t0\n4\t0\n5\t0\n6\t0\n7\t7\n8\t0\n9\t0\nvwy\tv\nk\tk\nx\tx\nz\tz\nr\tr\nf\tf\nt\tt\nce\tc\ns\ts\nobp\to\na\ta\ndhilmnuqgj\tn\nVW\tV\nY\tY\nT\tT\nFP\tF\nA\tA\nL\tL\nKX\tK\nR\tR\nC\tC\nS\tS\nE\tE\nZ\tZ\nB\tB\nODQ\tO\nHIMNUJG\tH\n.\t.\n,\t.\n:;\t:\n-\u2013\t-\n\'"\u2019\u201d\t\u2019\n\u201c\u2018\t\u201c\n(\t(\n?!\t?\n/\t/\n)\t)', GROUP2 = '0\t0\n1\t1\n2\t0\n3\t0\n4\t4\n5\t0\n6\t0\n7\t0\n8\t0\n9\t0\nvwy\tv\nx\tx\nz\tz\nf\tf\nt\tt\noceqdg\to\ns\ts\na\ta\nmnrpu\tn\nbhkl\tl\ni\ti\nj\tj\nVW\tV\nY\tY\nT\tT\nA\tA\nJ\tJ\nX\tX\nS\tS\nZ\tZ\nOCGQ\tO\nBDEFHIKLMNPRU\tH\n.\t.\n,\t.\n:;\t:\n-\u2013\t-\n\'"\u2019\u201d\t\u2019\n\u201c\u2018\t\u201c\n)\t)\n?!\t?\n/\t/\n(\t(';
const table = (t: string) => new Map(t.split('|').map((e): [string, number[]] => { const [k, v] = e.split('\t'); return [k, v.split(',').map(Number)]; }));
const groupMap = (t: string) => new Map(t.split('\n').flatMap(e => { const [k, v] = e.split('\t'); return [...k].map((c): [string, string] => [c, v]); }));
const HAB = { side: table(SIDE), pair: table(PAIR), g1: groupMap(GROUP1), g2: groupMap(GROUP2) };
const baseOf = (c: string) => c.normalize('NFD')[0]; // an accented letter has the habits of its base letter
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const flat = (cs: Contour[], n: number) => cs.map(c => { const Q: Point[] = [[c.x, c.y]]; let q = Q[0]; for (const s of c.segs) { const e: Point = s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]; if (s[0] === 'L') Q.push(e); else for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, at = (p: number, a: number, b: number, z: number) => u ** 3 * p + 3 * u * u * t * a + 3 * u * t * t * b + t ** 3 * z; Q.push([at(q[0], s[1], s[3], e[0]), at(q[1], s[2], s[4], e[1])]); } q = e; } return Q; });

// Left and right edge at each height, and the exact box of the outline.
// Each row of `step` units is read on SUB lines, so a thin serif or a thin arm counts by its true thickness and a small
// move of a height never makes it appear or go at once. L, R: the outermost ink of the row. Lf, Rf: the edge on each line.
// Ink that is thinner than THIN units (along the line; the thinnest stroke of the app has 10) fades: its edge moves back to the next ink of the line, or FAR back
// if there is none. So a part that grows from nothing (a beak, a serif) never makes the spacing jump.
interface Profile { L: number[]; R: number[]; Lf: Float64Array; Rf: Float64Array; min: number; max: number; bot: number; top: number }
const Y0 = -524, STEP = 20, SUB = 4, THIN = 10, FAR = 300, MAXX = 48;
let XB = new Float64Array(0), DB = new Int8Array(0), XC = new Uint8Array(0); // the crossings of each line, kept between calls
function profile(polys: Point[][], y0: number, n: number, step: number): Profile {
  const nf = n * SUB, ds = step / SUB; if (XC.length < nf) { XB = new Float64Array(nf * MAXX); DB = new Int8Array(nf * MAXX); XC = new Uint8Array(nf); } XC.fill(0, 0, nf);
  let min = Infinity, max = -Infinity, bot = Infinity, top = -Infinity;
  for (const Q of polys) { const len = Q.length; let ax = Q[0][0], ay = Q[0][1]; for (let i = 0; i < len; i++) { const b = Q[i + 1 < len ? i + 1 : 0], bx = b[0], by = b[1]; if (ax < min) min = ax; if (ax > max) max = ax; if (ay < bot) bot = ay; if (ay > top) top = ay;
    if (ay !== by) { const up = by > ay, lo = up ? ay : by, hi = up ? by : ay, dir = up ? 1 : -1, m = (bx - ax) / (by - ay);
      for (let f = Math.max(0, Math.ceil((lo - y0) / ds - 0.5)), e = Math.min(nf - 1, Math.ceil((hi - y0) / ds - 0.5) - 1); f <= e; f++) { const c = XC[f]; if (c >= MAXX) continue; const x = ax + (y0 + (f + 0.5) * ds - ay) * m; let j = f * MAXX + c; const j0 = f * MAXX; while (j > j0 && XB[j - 1] > x) { XB[j] = XB[j - 1]; DB[j] = DB[j - 1]; j--; } XB[j] = x; DB[j] = dir; XC[f] = c + 1; } }
    ax = bx; ay = by; } }
  const fade = (len: number) => len >= THIN ? 0 : 1 - ease(len / THIN), Lf = new Float64Array(nf).fill(Infinity), Rf = new Float64Array(nf).fill(-Infinity), L: number[] = [], R: number[] = [];
  for (let i = 0; i < n; i++) { let l = Infinity, r = -Infinity;
    for (let f = i * SUB; f < (i + 1) * SUB; f++) { const c = XC[f]; if (!c) continue; const j0 = f * MAXX; let w = 0, st = 0, m = 0, a0 = 0, b0 = 0, a1 = 0, ay = 0, by = 0, bz = 0; // the first run a0-b0 and the start a1 of the second; the last run ay-by and the end bz of the one before
      for (let j = j0; j < j0 + c; j++) { const v = XB[j]; if (w === 0) st = v; w += DB[j]; if (w === 0 && v > st) { if (m === 0) { a0 = st; b0 = v; } else if (m === 1) a1 = st; bz = by; ay = st; by = v; m++; } }
      if (XB[j0] < l) l = XB[j0]; if (XB[j0 + c - 1] > r) r = XB[j0 + c - 1]; if (!m) continue;
      Lf[f] = a0 + fade(b0 - a0) * Math.min(FAR, m > 1 ? a1 - a0 : FAR); Rf[f] = by - fade(by - ay) * Math.min(FAR, m > 1 ? by - bz : FAR); }
    L.push(l); R.push(r); }
  return { L, R, Lf, Rf, min, max, bot, top };
}

type Kind = 'low' | 'cap' | 'fig' | 'other'; // small letter, capital, figure, punctuation
const kindOf = (c: string): Kind => c >= '0' && c <= '9' ? 'fig' : c.toLowerCase() !== c ? 'cap' : c.toUpperCase() !== c ? 'low' : 'other';

// depth of each row behind the outermost point of that side, with the reach of the ink up and down. lf, rf: the same on each line of the profile.
interface Reach { l: Float64Array; r: Float64Array; lf: Float64Array; rf: Float64Array; lo: number; hi: number; min: number; max: number }
function sides(pr: Profile, slope: number, plat: number, step: number, slope2 = 0): Reach & { two: Reach | null } { // slope2: a second reach; the result has it as .two
  const n = pr.L.length, nf = n * SUB, lf = new Float64Array(nf), rf = new Float64Array(nf); let a = Infinity, b = -Infinity, lo = n, hi = -1;
  for (let i = 0; i < n; i++) if (pr.L[i] < Infinity) { a = Math.min(a, pr.L[i]); b = Math.max(b, pr.R[i]); lo = Math.min(lo, i); hi = i; }
  if (pr.min <= a) a = pr.min; if (pr.max >= b) b = pr.max;
  for (let f = 0; f < nf; f++) { lf[f] = pr.Lf[f] < Infinity ? Math.max(0, pr.Lf[f] - a) : Infinity; rf[f] = pr.Rf[f] > -Infinity ? Math.max(0, b - pr.Rf[f]) : Infinity; }
  // a part that is thin from top to bottom (a hairline arm, a thin serif) is seen as if it were `plat` units thick: it grows up and
  // down by half of what it lacks. A part that is thicker does not change (a bowl, a beak, a slab serif), and nothing jumps between.
  const wn = Math.round(plat / 2 / (step / SUB)), A = Math.max(0, lo * SUB - 2 * wn - 1), B = Math.min(nf, (hi + 1) * SUB + 2 * wn + 1);
  for (const q of [lf, rf]) { const er = new Float64Array(nf).fill(Infinity), op = new Float64Array(nf).fill(Infinity), out = Float64Array.from(q);
    for (let f = A, last = -1; f < B; f++) { let m = -Infinity; if (f - wn < 0 || f + wn >= nf) m = Infinity; else if (last >= f - wn && last <= f + wn) m = Infinity; else for (let j = f + wn; j >= f - wn; j--) { const v = q[j]; if (v > m) { m = v; if (v === Infinity) { last = j; break; } } } er[f] = m; }
    for (let f = A; f < B; f++) { let m = Infinity; for (let j = Math.max(0, f - wn), e = Math.min(nf - 1, f + wn); j <= e; j++) if (er[j] < m) m = er[j]; op[f] = m; }
    for (let f = A; f < B; f++) if (q[f] < op[f] - 2) { let e = f, m = q[f]; while (e + 1 < nf && q[e + 1] < op[e + 1] - 2) { e++; if (q[e] < m) m = q[e]; }
      let a = f, b = e; while (q[a] > m + 2) a++; while (q[b] > m + 2) b--; const pad = Math.max(0, Math.round((2 * wn + 1 - (b - a + 1)) / 2)); // the part of the run that is nearest: a to b
      for (let j = Math.max(0, a - pad), t = Math.min(nf - 1, b + pad); j <= t; j++) if (m < out[j]) out[j] = m; f = e; }
    q.set(out); }
  const reach = (lf: Float64Array, rf: Float64Array, slope: number): Reach => { const sl = slope / SUB, l = new Float64Array(n), r = new Float64Array(n);
    for (const q of [lf, rf]) { for (let f = 1; f < nf; f++) if (q[f - 1] + sl < q[f]) q[f] = q[f - 1] + sl; for (let f = nf - 2; f >= 0; f--) if (q[f + 1] + sl < q[f]) q[f] = q[f + 1] + sl; }
    for (let i = 0; i < n; i++) { let u = Infinity, v = Infinity; for (let f = i * SUB; f < (i + 1) * SUB; f++) { if (lf[f] < u) u = lf[f]; if (rf[f] < v) v = rf[f]; } l[i] = u; r[i] = v; }
    return { l, r, lf, rf, lo, hi, min: a, max: b }; };
  const two = slope2 ? reach(Float64Array.from(lf), Float64Array.from(rf), slope2) : null; return { ...reach(lf, rf, slope), two };
}

type Profiles = Record<string, Profile>;
// font measures from the profiles: stem and counter of n, serif length
function measure(prof: Profiles, xh: number, y0: number, step: number) {
  const n = prof.n, row = (y: number) => Math.max(0, Math.min(n.L.length - 1, Math.round((y - y0) / step - 0.5))), wid = (p: Profile, y: number) => p.R[row(y)] - p.L[row(y)], i = row(xh * 0.45);
  const nw = wid(n, xh * 0.45); let stem = wid(prof.l, xh * 0.5); if (stem > nw * 0.45) stem = nw * 0.2;
  return { stem, counter: nw - 2 * stem, serif: Math.max(0, (n.L[i] - n.min + n.max - n.R[i]) / 2) };
}
// the profile of a glyph without the ink that stands apart from it (rows where co is 0); the box stays
function coreOnly(pr: Profile, co: Uint8Array): Profile {
  const q = { ...pr, L: pr.L.slice(), R: pr.R.slice(), Lf: Float64Array.from(pr.Lf), Rf: Float64Array.from(pr.Rf) };
  for (let i = 0; i < co.length; i++) if (!co[i]) { q.L[i] = Infinity; q.R[i] = -Infinity; for (let f = i * SUB; f < (i + 1) * SUB; f++) { q.Lf[f] = Infinity; q.Rf[f] = -Infinity; } } return q;
}

/** What is known of one glyph. Two numbers or two lists: at the small and at the large scale of P.g. */
interface Known {
  kind: Kind; s: Reach; z: [number, number]; z0: number; z1: number; // its zone, in units and in rows
  rho: Float64Array; sw: Float64Array; on: Float64Array; nz: number; // how much each row counts
  apart: number[] | null; // the heights of the ink that stands apart
  Kl: Float64Array[]; Kr: Float64Array[]; kl: number; kr: number; // the two sides with the reach of the kerning
  left: number; right: number; width: number;
}
export interface LayoutOptions {
  xh: number; cap: number; track: number;
  ct: number;      // contrast: 0 even strokes to 1 hairlines
  only?: string[]; // kerning for these pairs only, as 'wy', 'To': the pairs of a text. Much faster while a finger moves
}
/**
 * From the outlines of all glyphs, as drawn (overlaps allowed), to advances and kerning. `raw` must hold n, l and H: the rule reads the stem, the white
 * and the serifs from them. lsb: move the outline by this much; adv: its advance width; word: the width of the space.
 */
export function layout(raw: Record<string, Contour[]>, o: LayoutOptions) {
  const p = P, names = Object.keys(raw), { xh, cap, track } = o, y0 = Y0, step = STEP, sc = xh / 500, prof: Profiles = {}; let high = cap;
  for (const c of names) for (const q of raw[c]) { high = Math.max(high, q.y); for (const s of q.segs) high = Math.max(high, s[0] === 'L' ? s[2] : s[6]); }
  const n = Math.min(92, Math.ceil((high + 60 - y0) / step)); for (const c of names) prof[c] = profile(flat(raw[c], 6), y0, n, step);
  const g = p.g.map(v => v * sc), slope = p.slope * step, ng = g.length, G = {} as Record<string, Known>;
  const soft = (sum: number, k: number) => p.w[k] * g[k] * Math.log(Math.max(sum, 1e-5)); // the soft minimum at one scale
  const zone = (c: string, k: Kind): [number, number] => k === 'low' ? [0, xh] : k === 'cap' ? [0, cap] : [prof[c].bot, prof[c].top]; // a figure or a mark: its own height
  // only the heights where a zone is: outside of them a row never counts
  let i0 = n - 1, i1 = 0; for (const c of names) { const k = kindOf(c), z = k === 'low' || k === 'cap' ? [0, Math.max(xh, cap)] : zone(c, k); i0 = Math.min(i0, Math.max(0, Math.floor((z[0] - y0) / step))); i1 = Math.max(i1, Math.min(n - 1, Math.ceil((z[1] - y0) / step))); }
  // the level: the space that a straight wall gets on each side, for small letters, for capitals, and for the rest. Figures keep more space than letters in heavy weights
  const m = measure(prof, xh, y0, step), serifs = Math.min(1, m.serif / (p.serif * xh)), low = p.level.k * Math.max(20, m.counter) ** p.level.a * xh ** p.level.b * Math.exp(p.level.s * m.serif / xh);
  const lv = { low, cap: p.cap.a * low + p.cap.s * m.serif, fig: (p.figK[0] * low + p.figK[1] * cap) / p.mark.fig, other: low + p.mark.serif * m.serif };
  const part = (c: string, k: Kind, s: Reach): [number, number] => { // of its level, at the left and at the right
    if (k === 'low' || k === 'cap') return [1, 1]; const t = (p.marks as Record<string, number | number[]>)[c]; if (t != null) return typeof t === 'number' ? [t, t] : [t[0], t[1]];
    const h = prof[c].L.filter(l => l < Infinity).length * step, w = s.max - s.min, x = k === 'fig' ? p.mark.fig : h < 0.14 * cap && w > 2 * h ? p.mark.dash : p.mark.low + (p.mark.tall - p.mark.low) * Math.max(0, Math.min(1, (h - 0.35 * cap) / (0.35 * cap))); return [x, x]; };

  for (const c of names) {
    const kind = kindOf(c), pr = prof[c], ks = kind === 'other' ? p.kern.markSlope : p.kern.slope, s = sides(pr, slope, p.plat * sc, step, ks === p.slope ? 0 : ks * step), z = zone(c, kind), rho = new Float64Array(n), sw = new Float64Array(n), on = new Float64Array(n);
    // the zone of a glyph: small letters baseline to x-height, capitals to cap height, all others their own height. rho: how much a row counts. A row that
    // the zone cuts counts in part, so nothing jumps. A mark or a figure is judged on its rows with ink only (the white between the two dots of a colon is not an open side)
    const own = kind === 'other' || kind === 'fig'; let nz = 0, ne = 0;
    for (let i = 0; i < n; i++) { const a = y0 + i * step, inz = Math.max(0, Math.min(1, (Math.min(z[1], a + step) - Math.max(z[0], a)) / step)), u = Math.max(-1, Math.min(1, 2 * (a + step / 2 - z[0]) / Math.max(1, z[1] - z[0]) - 1)), e = 1 + p.edge * u * u, ink = own && !(pr.L[i] < Infinity) ? 0 : 1; rho[i] = inz; sw[i] = ink * inz * e; on[i] = ink * inz; nz += ink * inz; ne += ink * inz * e; }
    nz = Math.max(0.5, nz); if (ne > 0) for (let i = 0; i < n; i++) sw[i] *= nz / ne; // the weights of the zone add up to the number of its rows
    // core: the heights of the zone, and ink that goes on from the zone without a break (an ascender, a tail). Ink that stands apart (the dot of
    // i, an accent) is not core: it does not count in the pair measure (designers kern an accented letter as its base letter), only in the limit `accent`.
    const co = new Uint8Array(n); let c0 = n, c1 = -1; for (let i = 0; i < n; i++) if (rho[i] > 0) { co[i] = 1; if (i < c0) c0 = i; c1 = i; }
    for (let i = c1 + 1; i < n && pr.L[i] < Infinity; i++) co[i] = 1; for (let i = c0 - 1; i >= 0 && pr.L[i] < Infinity; i--) co[i] = 1;
    const rows: number[] = []; for (let i = 0; i < n; i++) if (!co[i] && pr.L[i] < Infinity) rows.push(i); const apart = rows.length ? rows : null;
    const sk = apart ? sides(coreOnly(pr, co), ks * step, p.plat * sc, step) : s.two ?? s;
    const ex = (d: Float64Array, gk: number) => { const e = new Float64Array(n); for (let i = i0; i <= i1; i++) { let t = 0; for (let f = i * SUB; f < (i + 1) * SUB; f++) { const v = d[f] / gk; if (v < 25) t += Math.exp(-v); } e[i] = t / SUB; } return e; }; // the mean over the lines of the row
    // a side against a wall. The wall is full in the zone; most neighbours have no ink outside of it
    const wall = (E: Float64Array[]) => { let v = 0; for (let k = 0; k < ng; k++) { let t = 0; for (let i = 0; i < n; i++) t += sw[i] * E[k][i]; v += soft(t / nz, k); } return v; };
    const El = g.map(gk => ex(s.lf, gk)), Er = g.map(gk => ex(s.rf, gk)), Kl = sk === s ? El : g.map(gk => ex(sk.lf, gk)), Kr = sk === s ? Er : g.map(gk => ex(sk.rf, gk)), pt = part(c, kind, s);
    G[c] = { kind, s, z, z0: Math.max(0, Math.floor((z[0] - y0) / step)), z1: Math.min(n - 1, Math.ceil((z[1] - y0) / step)), rho, sw, on, nz, apart, Kl, Kr, kl: wall(Kl), kr: wall(Kr), left: lv[kind] * pt[0] + track / 2 + wall(El), right: lv[kind] * pt[1] + track / 2 + wall(Er), width: s.max - s.min };
  }
  // rhythm of stems. Designers put each straight stem at the same distance from the edge of its letter space, also a stem
  // that has no serif where n has one (the left of b, the right of q). A side that is a straight stem a little behind its
  // outermost point (not farther than about the serifs of the font) takes a part of the stem distance of n, or of H.
  // ds: the depth of the side at the middle of its zone (median of the rows from 0.3 to 0.6 of the zone); flat: the share of rows at that depth
  const stemLike = ({ s, z, rho }: Known, sd: 'l' | 'r') => { const d = s[sd], i0 = Math.round((z[0] + 0.3 * (z[1] - z[0]) - y0) / step), i1 = Math.round((z[0] + 0.6 * (z[1] - z[0]) - y0) / step), mid: number[] = []; for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) if (d[i] < Infinity) mid.push(d[i]); if (!mid.length) return null;
    mid.sort((a, b) => a - b); const ds = mid[mid.length >> 1], tol = p.stem.tol * xh; let f = 0, tw = 0; for (let i = 0; i < n; i++) if (rho[i] > 0) { tw += rho[i]; const t = Math.abs(d[i] - ds) / tol; f += rho[i] * (t < 1 ? 1 : t < 2 ? 2 - t : 0); } return { ds, flat: f / tw }; };
  for (const [kind, ref] of [['low', 'n'], ['cap', 'H']]) {
    const rl = stemLike(G[ref], 'l'), rr = stemLike(G[ref], 'r'); if (!rl || !rr) continue; const at = { l: G[ref].left + rl.ds, r: G[ref].right + rr.ds }, ser = Math.max(rl.ds, rr.ds, 1);
    for (const c of names) if (G[c].kind === kind && c !== ref) for (const sd of ['l', 'r'] as const) { const q = stemLike(G[c], sd), side = sd === 'l' ? 'left' : 'right'; if (q) G[c][side] += p.stem.on * ease((q.flat - p.stem.f0) / (p.stem.f1 - p.stem.f0)) * (1 - ease((q.ds / ser - p.stem.d0) / (p.stem.d1 - p.stem.d0))) * (at[sd] - q.ds - G[c][side]); }
  }
  const ct = Math.max(0, Math.min(1, o.ct)), fx = [1, serifs, ct * serifs, ct * (1 - serifs), Math.max(-0.7, Math.min(0.9, (m.stem / xh - 0.18) * 5))], habit = (t?: number[]) => t ? sc * (t[0] + t[1] * fx[1] + t[2] * fx[2] + t[3] * fx[3] + t[4] * fx[4]) : 0;
  for (const c of names) { const b = baseOf(c); G[c].left += habit(HAB.side.get(b + '<')); G[c].right += habit(HAB.side.get(b + '>')); }
  // long serifs in a heavy face: the feet of two n would nearly touch. Then all letters get a part of what is missing.
  const lack = (p.close.at * sc - (G.n.left + G.n.right - track)) / (6 * sc), add = p.close.part * 3 * sc * (lack > 20 ? lack : Math.log(1 + Math.exp(lack))); for (const c of names) if (G[c].kind === 'low' || G[c].kind === 'cap') { G[c].left += add; G[c].right += add; }

  // kerning: the same measure for the pair, on the rows where the two glyphs face each other.
  // It takes a part of what the two sides do not explain (the parts are in P.kern), and never lets the glyphs come nearer than minGap.
  const PH = new Map<string, Map<string, number>>(); for (const [k, t] of HAB.pair) { const [x, y] = k.split(' '); let q = PH.get(x); if (!q) PH.set(x, q = new Map()); q.set(y, habit(t)); }
  const kp = p.kern, minGap = sc * (p.gap.sans + (p.gap.serif - p.gap.sans) * fx[1] + (p.gap.fine - p.gap.serif) * fx[2]), accGap = p.accent * lv.low;
  const near = ({ s: { r, lo, hi } }: Known, { s: { l, lo: lo2, hi: hi2 } }: Known) => { let m = Infinity; for (let i = Math.max(0, Math.min(lo, lo2) - 2), e = Math.min(n - 1, Math.max(hi, hi2) + 2); i <= e; i++) if (r[i] + l[i] < m) m = r[i] + l[i]; return m; }; // the nearest that the two shapes come, with the sidebearings at zero
  // the same on the heights where one of the two has ink that stands apart (a dot, an accent)
  const nearApart = (A: Known, B: Known) => { let m = Infinity; for (const rows of [A.apart, B.apart]) if (rows) for (const i of rows) m = Math.min(m, A.s.r[i] + B.s.l[i]); return m; };
  // the two limits of a pair: never nearer than minGap; and kerning never brings a dot or an accent nearer than accGap (it does not open a pair for it).
  // f with a long hook before b h k l: to keep the two apart opens a hole in the word. Most book faces let the hook run into the stem. So up to
  // `from` units the pair opens; above that it opens less and less (at `to` only `part`), and the hook joins the stem, but never goes through it.
  const guard = (a: string, b: string, k: number) => { const A = G[a], B = G[b], base = A.right + B.left, nr = near(A, B);
    if (base + k + nr < minGap) { const k0 = Math.min(k, 0), open = minGap - nr - base; k = open; if (baseOf(a) === 'f' && 'bhkl'.includes(baseOf(b))) { const need = open - k0; k = k0 + Math.max(need * (1 - ease((need - p.join.from * sc) / ((p.join.to - p.join.from) * sc)) * (1 - p.join.part)), need - minGap - 0.7 * m.stem); } }
    if (k < 0 && (A.apart || B.apart)) { const na = nearApart(A, B); if (base + k + na < accGap) k = Math.min(0, accGap - na - base); } return k; };
  // A letter and a punctuation mark: the pair is judged only on the heights of the band of the letter (baseline to x-height, or to cap
  // height; a figure: its own height). So a comma kerns as a period (its tail below the line does not count), and a quote above a small letter almost not.
  // cut(): the side of the mark on those heights only. phi: the part of the mark's height that is inside the band.
  type Cut = { v: number; cnt: number; phi: number }; const memo: Record<string, Cut> = {};
  const cut = (m: string, L: Known, sd: 'l' | 'r'): Cut => { const key = m + L.kind + sd; if (memo[key]) return memo[key]; const { sw, on, nz } = G[m], e = sd === 'l' ? G[m].Kl : G[m].Kr; let nw = 0, cnt = 0, v = 0; for (let i = 0; i < n; i++) { nw += L.rho[i] * sw[i]; cnt += L.rho[i] * on[i]; }
    if (cnt > 0.01) for (let j = 0; j < ng; j++) { let t = 0; for (let i = 0; i < n; i++) t += L.rho[i] * sw[i] * e[j][i]; v += soft(t / nw, j); }
    return memo[key] = { v, cnt, phi: Math.min(1, cnt / Math.max(0.5, nz)) }; };
  const pair = (a: string, b: string) => {
    const A = G[a], B = G[b], ma = A.kind === 'other', mb = B.kind === 'other', lm = ma !== mb; let k = 0, phi = 1;
    if (lm) { const L = ma ? B : A, c = cut(ma ? a : b, L, ma ? 'r' : 'l'), nz = Math.min(L.nz, Math.max(c.cnt, p.plat * sc / step)); phi = c.phi;
      // The reach of the mark above and below its ink counts here (not in its side): a small mark next to a letter is seen larger than its ink, so it
      // is kerned less. A mark that is lower than `plat` counts as that high, so a hairline period is kerned as the period of a light font.
      if (c.cnt > 0.01) { k = ma ? -c.v - B.kl : -A.kr - c.v; for (let j = 0; j < ng; j++) { const x = A.Kr[j], y = B.Kl[j]; let t = 0; for (let i = L.z0; i <= L.z1; i++) t += L.rho[i] * x[i] * y[i]; k += soft(t / nz, j); } } }
    else { const ra = A.rho, rb = B.rho, nz = Math.min(A.nz, B.nz), [x0, x1] = A.Kr, [y0, y1] = B.Kl; let t = 0, u = 0;
      for (let i = Math.min(A.z0, B.z0), e = Math.max(A.z1, B.z1); i <= e; i++) { const w = ra[i] > rb[i] ? ra[i] : rb[i]; t += w * x0[i] * y0[i]; u += w * x1[i] * y1[i]; } k = -A.kr - B.kl; k += soft(t / nz, 0) + soft(u / nz, 1); }
    if (k > 0) { k *= kp.pos; k *= ease((k - kp.posFrom * sc) / ((kp.posFull - kp.posFrom) * sc)); }
    else { let [far, knee, lim] = A.kind === 'fig' || B.kind === 'fig' ? kp.fig : ma && mb ? kp.marks : ma ? kp.markFirst : mb ? kp.mark : A.kind === 'cap' ? kp.strong : B.kind === 'low' ? kp.low : kp.lowCap; if (lm && A.kind !== 'fig' && B.kind !== 'fig') far *= ease(phi / kp.markIn);
      const r = -k / sc; let h = Math.max(0, far * r - knee * (1 - Math.exp(-r / kp.rho))); h *= ease((h - kp.from) / (kp.full - kp.from));
      // the limit of a kind of pair: the kerning stays below `lim` units (at x-height 500; designers use the same kern values in light and heavy weights)
      if (h > 0.6 * lim) h = 0.6 * lim + 0.4 * lim * Math.tanh((h - 0.6 * lim) / (0.4 * lim)); k = -h * sc; }
    k += PH.get(HAB.g1.get(baseOf(a)) ?? '')?.get(HAB.g2.get(baseOf(b)) ?? '') ?? 0; if (Math.abs(k) < 3 * sc) k = 0;
    // a second limit for a pair that has much room (a comma under a quote): the boxes of the two glyphs overlap by `ov` of the narrower one at most
    const base = A.right + B.left, ovl = -kp.ov * Math.min(A.width, B.width); if (base + k < ovl) k = Math.min(0, ovl - base);
    return guard(a, b, k); };
  const pairs: [string, string, number][] = [], see = (a: string, b: string) => { const k = pair(a, b), v = Math.round(k); if (Math.abs(k) >= 1 && v) pairs.push([a, b, v]); };
  if (o.only) { for (const [a, b] of o.only) if (G[a] && G[b]) see(a, b); } else for (const a of names) for (const b of names) see(a, b);
  // the word space: near a quarter of the em. It follows the width of n (counter + stem) and the Spacing slider
  const glyphs: Record<string, { lsb: number; adv: number }> = {}; for (const c of names) { const { left, right } = G[c], { min, max } = prof[c]; glyphs[c] = { lsb: left - min, adv: left + right + max - min }; }
  return { glyphs, pairs, word: p.word[0] * m.counter + p.word[1] * m.stem + p.word[2] * xh + track };
}
