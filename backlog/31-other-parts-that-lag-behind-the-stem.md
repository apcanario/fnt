---
id: 31-other-parts-that-lag-behind-the-stem
type: code
size: S
state: ready
blocked_by: []
touches: src/engine/letters.ts, src/engine/known.json
needs_pedro:
place: C-cloud
model:
done_when: each part of the table follows the stem to both ends of Weight and Width, or a line says why it does not, and the gate is green
claim:
---

# Other parts that lag behind the stem

Found with the dots of letters 10c: a part that keeps its old size while the stem goes on. Picture: `docs/pictures/parts-that-lag.jpg`. Only the dots were repaired.

| Part, as a part of the stem | Text weight | Boldest, widest | Lightest, narrowest | Cause in `letters.ts` |
|---|---|---|---|---|
| The ball at the end of a c f r y j, with serifs | 1.10 | 0.41 | 1.10 | its radius stops at 60 to 62 units |
| The ear of g with two storeys, its ball | 0.76 | 0.41 | 1.94 | its radius stays between 14 and 62 units |
| The rings of % | 0.82 | 0.50 to 0.53 | 0.86 | thinner on purpose, or the white closes; it goes too far in the widest |
| The ring of @ | 0.73 | 0.56 to 0.60 | 0.97 to 1.27 | the same at the bold end; at least 14 units at the light end |

The two balls are the same fault as the dots. The rings are a choice between white and stroke: look first.

**Stopped on 26 December, before any change of a letter:** the serifs go first, in the same file. What reading `letters.ts` gave, not measured yet. The limits are named by their code, because the lines will move:
- The size of the ball, `rd`, follows the stem with no limit. The limits stand where it is used: `Math.min(rd, 62)` in `armEnd` (its default) and in f, `Math.min(rd, 60)` in `hook` (j) and in `why` (y), `xh * 0.13` (65 units) and `c * 0.27` in r, `h * 0.135` (67.5 units) in `bowEnd` (a, c).
- `drop` has one more limit: the room from the top of the arch to the end, divided by 2.1. A larger ball needs a longer arm, or this limit takes over. In f and j the length of the arm already uses `rd` without the limit.
- In j and y `far` is `92 / Math.min(rd, 60)`: it changes with the limit.
- The ear of g is in `gee`, two forms: `clamp(V * LB(0.42, 0.34), 14, 62)` with a high contrast, `clamp(V * 0.42, 15, 60)` for the drop.
- The rings: `case '%'` (`v`, 0.86 to 0.62 stems, less in the blackest) and `case '@'` (`v`, 0.74 to 0.46 stems, at least 14 units).
- Pedro's setting has no serifs and g with one storey, so by the code the balls are not in it. A change of the rings can change % and @ in it.

**Next step:** merge main with the new serifs, read these places again, and save the outlines of all letters as the base. Then the failing test of the proportions, in the way of `src/engine/dots.test.ts`.
