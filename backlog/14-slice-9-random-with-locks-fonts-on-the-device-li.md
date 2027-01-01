---
id: 14-slice-9-random-with-locks-fonts-on-the-device-li
type: code
size: M
state: done
blocked_by: [03-design]
touches: src/ui/, src/main.ts, tests/
needs_pedro:
place: C-cloud
model:
done_when: more than one font stays on the device after the browser is closed, and a link opens the same setting on another device, and the gate is green
claim:
closed: 2027-01-01
---

# Slice 9a: many fonts on the device, and a link

**Built on 27 December 2026 (FN-7); nothing is left to build here.** "Done when" is met. `src/ui/device.ts` keeps the fonts, `src/ui/link.ts` makes and reads the links, `src/ui/links.json` holds the real links of each version. A link in the Android app is `backlog/45`.

**After it, a person can** keep their fonts, come back to them, and send one to somebody.

No account. The link holds all slider values, one bit for each box, a version, a number for the wear and two characters that check it, and nothing else: not the name of the font, and not the text. Decision `0002` says what may never change in it.

**Test:** 20,000 random links open the same setting, boxes too; links of an older version, kept in the repo as data, still open; a font is there after a restart of the browser; a full or refused storage says so and loses nothing on the page.

**Serves:** `docs/idea.md` heading 4, keep and share.

**Closed, 1 January 2027.** `src/ui/device.ts` and `src/ui/link.ts` are on main with their tests. It was built without slice 3, so it does not wait for `backlog/08` any more.
