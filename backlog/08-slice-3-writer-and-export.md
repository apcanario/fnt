---
id: 08-slice-3-writer-and-export
type: code
size: M
state: ready
blocked_by: [07-slice-2-spacing-and-kerning, 27-no-crossings-in-the-saved-file]
touches: src/font/, src/ui/export.ts, src/main.ts, tests/
needs_pedro: Does the saved font install on your computer, under its name?
place: C-cloud
model:
done_when: a person gives the font a name and saves one TTF, and the file installs on a computer under that name, and the gate is green
claim:
---

# Slice 3: one file that installs, with a name

**After it, a person can** name their font, save it, and install it on a computer. This is the first usable font. RSTR takes the file as soon as its own upload of fonts is there; this slice does not wait for it.

**In it:** the name in the file, with a rule for two settings with one name; the weight class; the marks that a computer reads. The file is made in a worker, so the page does not stop. The part of the page that saves gets a file of its own, so that the next slices do not meet in one place.

**Test:** the OpenType Sanitizer on each fixed setting and on random ones; the names and the weight class read back from the file; saving with no network.

**After this slice we stop and look again** (heading 6 of the idea). Then three slices can run beside each other: accents (5a), the advanced mode (4a) and the family of weights (6a). When one must wait, accents come first.

**Serves:** `docs/idea.md` headings 3 and 4, the use from the first day.

**State, 1 January 2027, half built.** There: a font has a name, and the file has it too, as `Letter <name> <code>` (`src/main.ts`, `family`); the code keeps two settings apart. Left: the weight class is always 400, also in a black font (`weight` in `src/font/ttf.ts`); nobody has seen the file install on a computer.

## For Pedro
Device: laptop
App: the file manager, then any text program
Button: open the TTF file, press Install, then choose the font in the text program
Paste: nothing
You see: your font under its own name
Minutes: about 5
