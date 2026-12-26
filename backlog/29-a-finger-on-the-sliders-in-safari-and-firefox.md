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

**Not checked:** the slider holds the touch while the finger goes across (`noThrow` in `lib/strokes.js`), so that the next tap counts. In Chromium a finger that starts across and then goes up still scrolls the page. Safari and Firefox can decide the whole touch from its first move: then the page would stay still, and the small slide would be kept.

**From the library, done 26 December 2026:** the slider uses the side form of `noThrow` (`lib/strokes.js`), and the attribute `data-slides` is gone. The test in the two browsers is still open.

**Test:** the touch test of `tests/page.spec.mjs` in WebKit and Firefox, or by hand on an iPhone.
