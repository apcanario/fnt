---
id: 31-other-parts-that-lag-behind-the-stem
type: code
size: S
state: done
blocked_by: []
touches: src/engine/letters.ts, src/engine/known.json, src/engine/parts.ts
needs_pedro:
place: C-cloud
model:
done_when: each part of the table follows the stem to both ends of Weight and Width, or a line says why it does not, and the gate is green
claim:
closed: 2026-12-26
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

**Repaired in letters 10e (FN-9, 26 December).** Picture: `docs/pictures/balls-old-new.jpg`. Test: `src/engine/parts.test.ts`, on the outlines. The numbers, before and after, and each limit: `docs/record.md`, "Letters 10e".
- The two balls follow the stem. Past the old stop a ball is an ellipse, as a dot is, and the arm of f r y j gets the room for it. In narrow letters the ball of r y j lagged too, and follows now.
- The ring of % stays thinner than the stem in dark letters of normal width on purpose: at its full part of the stem its white closes. In the widest letters it is an ellipse now, so it has the room.
- The ring of @ stays thinner in dark letters on purpose, for the letter inside it. In the widest letters it is thicker now, and in the lightest never thicker than the stem.

Seen, not repaired, because they are not in the table:
- g with one storey and serifs: the ball at the end of its tail still stops at 60 units.
- The balls of 2 3 5 6 9 J and ? stop at 0.135 of the height of a capital, about 93 units.
- a with straight sides (Smooth to square) is left out on purpose: its roof is near its bowl, and a larger ball leaves a spur or closes the white. In the boldest and widest letters its end goes from 0.24 to 0.43 of the stem at Eight and Six sides, and stays at 0.40 at Cut corners and Square. c f r y j follow the stem there too.
