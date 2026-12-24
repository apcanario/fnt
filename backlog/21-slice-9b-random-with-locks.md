---
id: 21-slice-9b-random-with-locks
type: code
size: M
state: ready
blocked_by: [09-slice-4-the-advanced-mode-and-the-messages-at-a]
touches: src/ui/, src/engine/, tests/
needs_pedro:
place: C-cloud
model:
done_when: one button makes a new font, a slider says how wild, and a locked slider never moves, and the gate is green
claim:
---

# Slice 9b: random, with locks

**After it, a person can** play: find a font that they did not look for, and keep what they like of it.

Wildness 0 moves each free slider by 3 at most; 100 takes any place inside the limits. A decorative box can be locked like a slider; it changes only when Wildness is over 50. One step back brings the last font again.

**Test:** 10,000 presses: each result is inside the limits, a locked slider or box is as it was, wildness 0 moves nothing by more than 3; one step back gives the same setting.

**Serves:** `docs/idea.md` heading 4, random.
