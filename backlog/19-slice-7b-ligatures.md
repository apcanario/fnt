---
id: 19-slice-7b-ligatures
type: code
size: M
state: ready
blocked_by: [10-slice-5-accents-money-special-letters]
touches: src/engine/, src/font/, tests/
needs_pedro:
place: C-cloud
model:
done_when: Ligatures is a slider with three steps: none, the f pairs and Th, and also ct and st, and the gate is green
claim:
---

# Slice 7b: ligatures

**After it, a person can** write "office" and "The" and see letters that are joined on purpose.

**In it:** ff fi fl ffi ffl fj Th, then ct and st.

**Test:** in the browser, each ligature shows at its step and not at step 0; the letters behind it can still be searched and copied; random settings, with the parts and the holes of each ligature.

**Serves:** `docs/idea.md` heading 4, ligatures.
