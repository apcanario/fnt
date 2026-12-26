---
id: 36-the-other-forms-of-the-two-styles
type: code
size: M
state: ready
blocked_by: []
touches: src/engine/shape.ts, src/engine/shapes/, src/ui/
needs_pedro:
place: C-cloud
model:
done_when: a person can choose the form of each letter that has more than one drawing, and the saved font has it
claim:
---

# The other forms of the two styles

They are in `docs/shape/creatrio.json` and `cassiopeia.json`, and nothing uses them yet:
- The plain small letters of Cassiopeia (a b e g i m o r s t u), and its three other sets of capitals (A2, A3, A4 and so on).
- The second forms of Creatrio: m n u o t e.

The engine has no choice of a form for each letter of a style. `src/engine/deco.ts` has one for its own forms and can be the model.

Also open: Weight over the thickest drawing (Cassiopeia ends at its Black, which is the start value of Weight, and Creatrio at a stem of 105), and Width, which rests with a drawn style.
