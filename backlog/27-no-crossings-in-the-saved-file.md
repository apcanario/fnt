---
id: 27-no-crossings-in-the-saved-file
type: code
size: M
state: done
blocked_by: [25-letters-version-4-proportions]
touches: src/font/, src/main.ts, package.json, tests/
needs_pedro:
place: C-cloud
model:
done_when: no outline in a saved file crosses another one or itself, with Corners and Old print on, and the page still saves with no network
claim:
closed: 2026-12-24
---

# No crossings in the saved file

**The fault:** Corners and Old print work after the overlaps are gone, and they make new crossings (56 of 1,200 random letters). The OpenType Sanitizer accepts such a file, but a program can show a white spot there.

**The repair:** decision `0001`: `paper` takes the overlaps away as the last step, for the saved file only. The page loads it when a person saves.

It is a repair of the test page, so it does not wait for a pass. It must be there before slice 3 is shown.

**Test:** a search for crossings in the saved outlines, in the fixed settings and in random ones with Corners and Old print on: red on the code of today, green after it. The ink of each letter before and after. The time to save, and saving with no network.

**Serves:** `docs/idea.md` heading 4, export.

**Built.** 1 of 7,680 random letters still has a crossing: a needle whose two sides pass each other by less than half a unit of the file. See decision `0001`.
