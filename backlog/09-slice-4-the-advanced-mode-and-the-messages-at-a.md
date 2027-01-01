---
id: 09-slice-4-the-advanced-mode-and-the-messages-at-a
type: code
size: M
state: ready
blocked_by: [03-design, 08-slice-3-writer-and-export]
touches: src/engine/sliders.ts, src/ui/, src/main.ts, src/app.css, index.html
needs_pedro:
place: C-cloud
model:
done_when: the advanced mode shows its sliders in groups, two new ones work (vertical strokes, horizontal strokes), and each limit names its slider in both directions, and the gate is green
claim:
---

# Slice 4a: the advanced mode

**After it, a person can** switch between the simple mode with 8 sliders and the advanced mode, and find each slider in its group.

**It runs beside 5a and 6a:** it changes the sliders and the page, not the writer and not the part that saves.

**There already in the simple page, to move into the groups:** serif thickness, serif curve, aperture, the four heights, the widths of the capitals, form of a, form of g, ink traps. The decorative controls, sliders and boxes, are a group of their own.

**Contrast and Horizontal strokes are one value seen from two sides.** The setting keeps Vertical and Horizontal strokes. The simple Contrast leaves Vertical at 100 and lowers Horizontal. When the level strokes are the thicker ones, Contrast stands at 0 and says "reversed in advanced".

**At a limit:** the slider stops, shows its free range and names the slider that blocks it. When that one is in the advanced mode, a button opens it.

**Test:** random settings with all sliders; for each rule: when A stops because of B, then B stops because of A. On the page at 360 px: each slider can be reached and moved with a thumb. At 1280 px the sliders and the text stand side by side.

**Serves:** `docs/idea.md` heading 4, the controls and the limits.

**State, 1 January 2027, half built.** There: a fold "More sliders" on the page of fnt, and groups in a build with another theme (`src/ui/rows.ts`). The sliders and the text stand side by side on a desktop (DT-2). No slider stops another one since letters 10, so "At a limit" and its test wait for a limit that stops. Left: the two sliders for vertical and horizontal strokes, and the groups on the page of fnt.
