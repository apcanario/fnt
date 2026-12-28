---
id: 48-two-blocks-are-cut-at-the-margins
type: code
size: S
state: done
blocked_by: []
touches: src/app.css
needs_pedro:
place: C-cloud
model:
done_when: Pedro has said yes or no; on a yes the rule section.far is out of src/app.css, and the class out of index.html
claim:
closed: 2026-12-28
---

# Two blocks are cut at the margins
"As a page" and "Which letters are wrong?" are cut 16 px at the left and at the right, since the look of FN-2: the words of the light half touch its edge, and the first and the last of the ten boxes are narrower, so their letters stand off the middle. All other bars go from edge to edge, as `design/README.md` says. It came from `content-visibility`, which also cuts what stands out of a section. FN-47 took that out and kept the cut with `contain: paint`, because its pictures had to stay the same.

Picture, 390 px: left as it is, right without the cut: `docs/pictures/edges-cut-or-whole.png`.

**Done (FN-48).** Pedro said yes on 28 December 2026: edge to edge. The rule and the class are out, and a test holds it at 320, 390 and 768 px. The speed test is green with the same limit, and the first view takes the same time within 0 to 8 ms: `docs/record.md`, "FN-48". Pictures: `docs/pictures/fn48-phone-390.png`, `fn48-desktop-1024.png`, `fn48-desktop-1440.png`.
