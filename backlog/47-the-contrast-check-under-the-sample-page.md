---
id: 47-the-contrast-check-under-the-sample-page
type: code
size: S
state: done
blocked_by: []
touches: src/app.css
needs_pedro:
place: C-cloud
model:
done_when: the rule pack test "/ dark" is green 24 times of 24 in a container, with no rule silenced
claim:
---

# The contrast check under the sample page is red now and then
The rule pack test "/ dark" is red now and then, on `main` too: "contrast [320 scheme]", the heading "Which letters are wrong?" is #f2f1ee on #f5f4f0. Seen in FN-43, 27 December 2026: red 4 of 12 times on `4eb70db` and 3 of 12 on the branch in a container, and in both gate runs of pull request 44. It stops the gate for every row.

**What is known.** The mode does not change in this test. #f5f4f0 is also the ground of `.light`, the light half of "As a page", which stands over that heading. `section.far` has `content-visibility: auto` and a guessed height of 560 px; at 320 px the real one is 703. With `content-visibility: auto` taken out, in a copy, the test was green 24 times of 24.

**Likely, not proved:** while the section is not drawn, the check reads its light half at the real height, over the heading that stands at the guessed one.

**To do:** a height for narrow screens that is the real one, or no `content-visibility` there. Then measure what the first view costs, and see that a tap at the end of the page still hits.

To repeat it: `npx playwright test --trace off --workers=2 --repeat-each=12 -g "/ dark"`.

**Done (FN-47, pull request 45).** The page has no guessed heights any more: `docs/record.md`.
