---
id: 43-the-speed-test-near-its-limit
type: code
size: S
state: done
blocked_by: []
touches: tests/page.spec.mjs, src/engine/, src/font/
needs_pedro:
place: C-cloud
model:
done_when: the step on its way to Creatrio stays well under the 250 ms of the test on a slow container, with the limit as it is
claim:
---

# The speed test is near its limit
"The letters follow the finger, with a processor four times slower" in `tests/page.spec.mjs` is red on a slow container, also on `main` with no change. Seen in FN-2, 27 December 2026, on a container with nothing else to do: half of the steps from Test 1 to Creatrio took 263 ms, and 257 ms on `6c3ac9d`; the limit is 250. The two other parts of the test took 65 to 68 ms and 143 to 144 ms.

Later on the same day the container was slower: 349 and 368 ms on the page before the new look, 336 ms with it, one after the other.

The limit stays. Find what the step on its way to a drawn style does two times, or make it do less while a finger moves.

**Done (FN-43).** In each step with only Width moving, the way to a drawn style did four things again:
- It drew letters of the style heavier or lighter again: the memory held one stem for each letter, and a letter can ask for more than one in a step.
- It priced the same pair of places of two outlines about 8 times, for each start that it tried.
- It measured the kerning in the first of the two spacings, where nobody reads it, and drew some base letters more than one time.
- It measured the outlines of the style again, which had not changed.

Numbers and proof: `docs/record.md`, "The step on its way to a style". The limit and the test are as they were.
