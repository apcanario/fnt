---
id: 14-slice-9-random-with-locks-fonts-on-the-device-li
type: code
size: M
state: ready
blocked_by: [03-design, 08-slice-3-writer-and-export]
touches: src/ui/, src/main.ts, tests/
needs_pedro:
place: C-cloud
model:
done_when: more than one font stays on the device after the browser is closed, and a link opens the same setting on another device, and the gate is green
claim:
---

# Slice 9a: many fonts on the device, and a link

**After it, a person can** keep their fonts, come back to them, and send one to somebody.

No account. The link holds all slider values, one bit for each box, a version and a number for the wear, and nothing else. Decision `0002` says what may never change in it.

**Test:** 20,000 random links open the same setting, boxes too; links of an older version, kept in the repo as data, still open; a font is there after a restart of the browser; a full or refused storage says so and loses nothing on the page.

**Serves:** `docs/idea.md` heading 4, keep and share.
