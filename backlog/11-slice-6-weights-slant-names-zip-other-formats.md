---
id: 11-slice-6-weights-slant-names-zip-other-formats
type: code
size: M
state: ready
blocked_by: [08-slice-3-writer-and-export]
touches: src/font/, src/ui/export.ts, tests/
needs_pedro:
place: C-cloud
model:
done_when: a person ticks weights from 1 to 9 and saves one zip with a TTF for each, and a computer shows them as one family, and the gate is green
claim:
---

# Slice 6a: a family of weights in one zip

**After it, a person can** save a family. Light, Regular, Medium and Bold are ticked at the start.

**It runs beside 4a and 5a:** it changes the writer and the part of the page that saves, and no letter.

**Heavy weights at low contrast:** in the file, the level strokes stop at their limit and the upright ones go on. The row of weights says so. This is the one place where a value gives way by itself.

**Test:** the stems grow from each weight to the next; the names 1, 2, 16 and 17 and the weight class of each file; the sanitizer on all nine; the progress line moves; saving with no network.

**Serves:** `docs/idea.md` heading 4, export.
