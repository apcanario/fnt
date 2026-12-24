---
id: 07-slice-2-spacing-and-kerning
type: code
size: M
state: ready
blocked_by: [06-slice-1-all-letters-figures-punctuation]
touches: src/engine/spacing-table.ts, src/font/, tests/
needs_pedro:
place: C-cloud
model:
done_when: figures and signs follow the same measured rule as the letters, the kerning is written in groups, each pair in the file is at most 4 units off the rule and never nearer than 14 units, and a fresh reviewer likes the text at least as well as before, and the gate is green
claim:
---

# Slice 2: spacing and kerning for a large font

**After it, a person can** read a paragraph with figures, quotes and brackets in it, and nothing stands apart or touches.

**Why groups:** today each pair stands alone in the file. With 575 characters that is 330,000 pairs. Letters with the same side share one group.

**The rule itself** (`spacing.ts`) comes from the letters stream. **Look at first:** the right side of n in the slab is tight ("um" clots); quotes and figures were seen in one picture only.

**Test:** read the pairs back from the file and compare each one with the rule; the nearest pair in random settings; the size of the file. A blind comparison, before and after, in the fixed settings.

**Serves:** `docs/idea.md` heading 4, calculated spacing and kerning. No person sets a pair by hand.
