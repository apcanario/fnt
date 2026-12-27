---
id: 33-serifs-that-grow-from-a-hint
type: code
size: M
state: done
blocked_by: []
touches: src/engine/, src/ui/settings.ts, tests/page.spec.mjs
needs_pedro:
place: C-cloud
model:
done_when: Serifs starts with nothing to see at 1, a hint at 10, half serifs at 20, full ones at 50 and huge ones at 100; no letter jumps but at one named place; a setting without serifs keeps its font; a kept setting opens as nearly the same letter
claim:
closed: 2026-12-26
---

# Serifs that grow from a hint

FN-21, part 1. Pedro, 26 December: the slider "goes from no serif in zero to a full serif in 1 and a huge serif in 100. It's supposed to start gradually."

The curves are one table in `src/engine/serifs.ts`: lengths, thickness and the height of a hint at nine places, in parts of the stem. They are a choice by eye. Letters 10d.

- The letters that have another form with serifs take it at one place, 35 (`FORMS_AT`): g with two storeys (no longer since FN-29, `backlog/41`), the joint of K and k, the round comma, and, with thin strokes or round forms, the leg of R, the tail of Q and of y, the ear of g. 1, G, & and a grow smoothly from one form to the other.
- Picture: `docs/pictures/serifs-old-new.png`.

Open: the place where g changes is Pedro's look. The slider Shape was part 2: it is FN-22 now, and `backlog/35` to `37`.

Known and left:
- A kept setting with a very small old serif (1 to 5 on the page) opens with the same length, but thinner: today a serif of that length is a hint. Its dots and commas can also be those of a plain letter.
- At weights over 100 and at the stops of Smooth to square some ends still move by 10 to 50 units in one step.
