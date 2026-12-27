---
id: 48-two-blocks-are-cut-at-the-margins
type: code
size: S
state: ready
blocked_by: []
touches: src/app.css
needs_pedro: Shall the light sample and the ten letters go from edge to edge, as on the right?
place: C-cloud
model:
done_when: Pedro has said yes or no; on a yes the rule section.far is out of src/app.css, and the class out of index.html
claim:
---

# Two blocks are cut at the margins
"As a page" and "Which letters are wrong?" are cut 16 px at the left and at the right, since the look of FN-2: the words of the light half touch its edge, and the first and the last of the ten boxes are narrower, so their letters stand off the middle. All other bars go from edge to edge, as `design/README.md` says. It came from `content-visibility`, which also cuts what stands out of a section. FN-47 took that out and kept the cut with `contain: paint`, because its pictures had to stay the same.

Picture, 390 px: left as it is, right without the cut: `docs/pictures/edges-cut-or-whole.png`.

## For Pedro
1. Device: phone
2. App: the browser, https://github.com/apcanario/fnt/blob/main/docs/pictures/edges-cut-or-whole.png
3. Button: none. Look at the picture
4. Paste: "edge to edge", or "leave it", in a session on fnt
5. You see: the sample page and the ten letters two times, left as they are now, right from edge to edge
6. Minutes: about 1
