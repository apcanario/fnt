---
id: 20-slice-8b-waves-and-old-print-with-twins
type: code
size: M
state: ready
blocked_by: [24-slice-7c-reach-with-collisions]
touches: src/engine/, src/font/, tests/
needs_pedro:
place: C-cloud
model:
done_when: Waves, Wave length and Twins work, and with Old print or Waves on, two equal letters side by side are not identical, and the gate is green
claim:
---

# Slice 8b: waves, and old print with twins

**After it, a person can** make lines that are not straight, and an old print that does not repeat itself.

Twins has three steps: all equal, two forms, three forms. With Old print and Waves at 0 it does nothing.

**The known risk:** the size of the file. A worn font of 81 characters is 50 kB today, so 575 characters are about 350 kB for each weight, and more with each twin. The page says the size before it saves.

**Test:** in the browser, the two e in "ee" differ with Old print on and are equal at 0; random settings; the size of a whole font for each number of twins.

**Serves:** `docs/idea.md` heading 4, waves; heading 4, old print.

**State, 1 January 2027, half built.** Old print is there. Left: Waves, Wave length and Twins.
