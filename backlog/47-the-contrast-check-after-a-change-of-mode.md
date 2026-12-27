---
id: 47-the-contrast-check-after-a-change-of-mode
type: code
size: S
state: ready
blocked_by: []
touches: src/app.css, tests/page.spec.mjs
needs_pedro:
place: C-cloud
model:
done_when: the cause is known, and the rule pack test "/ dark" is green 24 times of 24 in a container, with no rule silenced
claim:
---

# The contrast check after a change of mode is red now and then
The rule pack test "/ dark" is red now and then, on `main` too: "contrast [320 scheme]", the heading "Which letters are wrong?" is #f2f1ee on #f5f4f0. That is the text of the dark mode on the ground of the light one. Seen in FN-43, 27 December 2026: red 4 of 12 times on `4eb70db` and 3 of 12 on the branch, two copies beside each other with two workers each. One gate run in the container was red by it.

Not proved, the first place to look: `section.far` has `content-visibility: auto`. A part that is out of view may keep its old colours when the mode changes, until it is drawn again. Then a person never sees it, and only the check reads it. Look at the page before that is believed.

To repeat it: `npx playwright test --trace off --repeat-each=12 -g "/ dark"`.
