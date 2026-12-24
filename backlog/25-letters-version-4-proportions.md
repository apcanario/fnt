---
id: 25-letters-version-4-proportions
type: code
size: M
state: done
blocked_by: []
touches: src/engine/letters.ts, src/engine/sliders.ts, src/engine/spacing.ts, src/font/, src/ui/, tests/
needs_pedro:
place: C-cloud
model:
done_when: version 4 of the letters is in the app, the heights and the widths of the capitals have sliders, the font files are equal to those of the letters stream, and the gate is green
claim:
closed: 2026-12-24
---

# Letters, version 4: proportions first

**After it, a person can** make a compact font (large small letters, short ascenders and descenders) or a tall one, and choose between capitals of even width and capitals of old proportions.

**Five sliders under "More sliders":** small letter height, capital height, ascenders, descenders, widths of the capitals. Both ends of each look meant, not squeezed.

**Version 4 also brings** the second form of g and a slider for ink traps, so slices 1 and 1c get smaller. When this item is done, their files say what is left.

**The letters are drawn outside of this repo,** in the letters stream, and measured against the proportions of many open families. We match proportions, never outlines. No name of another typeface is in the app.

**What the app must change for it, first:** the heights are fixed numbers today in the rows of the spacing (`src/font/build.ts`, `src/engine/spacing-table.ts`: from -268 to 792 and from -220 to 760) and in the writer (`src/font/ttf.ts`). They must come from the plan of the setting. The line height of the file follows the heights.

**Test:** the swap is proved as before: the same settings give equal files in the stream and here. No ink outside of the rows that the spacing sees, at both ends of each height. Random settings with the new sliders. Two lines of text do not touch at the line height of the file.

**Serves:** `docs/idea.md` headings 4 and 7.
