---
id: 13-slice-8-ink-traps-waves-old-print-with-twins
type: code
size: M
state: ready
blocked_by: [05-slice-0-the-letter-test]
touches: src/engine/, tests/
needs_pedro:
place: C-cloud
model:
done_when: the slider Ink traps goes from none, over a small cut that helps small print, to large open cuts at title size, and random settings show no flaw, and the gate is green
claim:
---

# Slice 1c: ink traps, from none to decoration

**After it, a person can** give the font ink traps, from none to so large that they are its decoration.

**There already, from version 4:** the slider, with small cuts from 0 to 50 and open cuts from 50 to 100. **Left to do:** in about 1 of 1,000 letters a cut closes to a tiny pocket when Corners or Old print is on too (seen in 4, 5, x, G, M and N), and nobody has reviewed the large cuts as decoration.

**The known risk:** in the research a rule for all joins put a flaw in 30 % of random settings, most of them in e. So each join has a place that is set by hand, letter by letter. Letters with no such place get no trap. The cut sits in the inner corner and has a depth and an opening that grow together.

**Test:** the number of traps of each letter is the number of its places; the parts and the holes stay the same with and without traps; a trap never cuts a stroke through, at each weight. A fresh reviewer looks at 0, 30 and 100 at title size and at 17 px.

**Serves:** `docs/idea.md` heading 4, ink traps.
