---
id: 29-a-finger-on-the-sliders-in-safari-and-firefox
type: code
size: S
state: ready
blocked_by: []
touches: src/ui/slider.ts, lib/, tests/
needs_pedro:
place: C-cloud
model:
done_when: a finger that starts across and then goes up is tested in Safari and in Firefox and scrolls the page as in Chromium, and the slider uses the side form of noThrow of the library
claim:
---

# A finger on the sliders in Safari and Firefox

**The question:** the slider holds the touch while the finger goes across (`noThrow` in `lib/strokes.js`), so that the next tap counts. In Chromium a finger that starts across and then goes up still scrolls the page. Safari and Firefox can decide the whole touch from its first move: then the page would stay still, and the small slide would be kept.

**From the library, done 26 December 2026:** the slider uses the side form of `noThrow` (`lib/strokes.js`), and the attribute `data-slides` is gone.

**Tried in WebKit, 26 December 2026.** WebKitGTK 2.52.6 from Ubuntu, with native touch events, at 390 px. It is the engine of Safari, but not Safari: on an iPhone other code decides between a scroll and a slide.

| The finger | Before | Now |
|---|---|---|
| goes across, to both ends too | the slider follows, the page stays, no jump at the first touch | the same |
| goes up or down | the page scrolls, the slider stays | the same |
| goes 10 to 14 px across, then up | the page stays still, and the small slide was kept (30 to 37) | the page stays still, the slider goes back to 30 |
| goes 20 px up, then across | the page scrolled and the slider moved too (30 to 60) | the page scrolls, the slider stays at 30 |
| slides quickly, then taps a button | 6 of 6 taps count | the same |

The cause: WebKitGTK sends no `pointercancel`, and the slider waited for it. Now the first 15 px of a finger decide in `src/ui/slider.ts`, as Chromium does. Chromium gives the same values as before. The test in `tests/page.spec.mjs` sends the events in the order of WebKit, and it is red on the old slider.

**Open:**
- **The page stays still in WebKit** after a small move across and then up. `noThrow` in `lib/strokes.js` holds the touch from 5 px. In a trial it waited for 15 px, and WebKit scrolled as Chromium does. This is a repair for the library, not for the copy here; the tap after a quick slide must be tested again with it, in Chromium too.
- **Firefox was not run.** The network settings of the container refuse `cdn.playwright.dev`, and Ubuntu has Firefox only as a snap.
- **No real phone:** an emulated touch is not a finger.

**Test:** the touch test of `tests/page.spec.mjs` in Firefox, and by hand on an iPhone.
