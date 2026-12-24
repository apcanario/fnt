---
id: 24-slice-7c-reach-with-collisions
type: code
size: M
state: ready
blocked_by: [19-slice-7b-ligatures]
touches: src/engine/, src/font/, tests/
needs_pedro:
place: C-cloud
model:
done_when: Reach moves the ends of f g j t y ß and F J T Q into the neighbour, and at no place of the slider do two letters touch by accident, and the gate is green
claim:
---

# Slice 7c: reach, with collisions

**After it, a person can** let the f hang over its neighbour, and the font finds an answer where two letters meet.

**The answers, in this order:** a ligature; a shorter form of the letter in front of an accent, a b, h, k, l, a bracket or a quote, and for g, j and y side by side; more space, last.

**Test:** each letter that reaches, beside each other character, at Reach 0, 50 and 100: joined on purpose, or at least 14 units apart.

**Serves:** `docs/idea.md` heading 4, the controls.
