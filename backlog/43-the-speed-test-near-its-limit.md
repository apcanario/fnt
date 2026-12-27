---
id: 43-the-speed-test-near-its-limit
type: code
size: S
state: ready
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
