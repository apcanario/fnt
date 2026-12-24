# Who takes the overlaps away

## Context and Problem Statement

A letter is drawn from parts that overlap. The live page needs one outline for Corners and Old print, many times in a second. A saved file needs one outline for each letter, and it must be right each time. Our own code (`src/engine/union.ts`) came with the letter test. `docs/idea.md` names `paper`, a free package (MIT).

Measured on 24 December 2026, version 3 of the letters, random settings inside the limits:

| | Our own code | `paper` 0.17.0 |
|---|---|---|
| Time for one letter (2,880 letters) | 0.3 ms | 1.3 ms |
| Largest change of the ink (the same, and one more run) | 1.8 % | 0.1 % |
| No result (35,200 letters) | 17 letters | not run on all; right on those 17 |
| Size | in the page | 312 kB more |

## Considered Options

* Our own code everywhere, and nothing more: the simplest.
* `paper` everywhere.
* Our own code for the live page, `paper` for the saved file.

## Decision Outcome

Chosen option: "Our own code for the live page, `paper` for the saved file", because the page needs the speed and the file needs the certainty. It keeps what `docs/idea.md` says.

**`paper` runs last,** after Corners and Old print. In 1,200 random letters there was no crossing after our own code, and 56 after corners and wear.

**Built on 24 December 2026** (`src/font/join.ts`), with ink traps on too: 183 of 7,680 random letters had a crossing before, 1 after; the ink changes by 0.3 % at most; about 4 ms for a letter, 0.3 seconds for a font. The one is a needle in a G whose two sides pass each other by less than half a unit of the file. `paper` alone was not enough: half of the crossings came back when the points went to the grid of the file. So edges shorter than 1.5 units go, each letter is searched again before it is written, and joined again when it still crosses.

### Consequences

* Good, because a saved font has no crossing, and no letter with sharp corners by accident.
* Good, because the page runs `paper` only when a person saves. But the offline shell fetches it at the first visit (108 kB packed), or saving would not work with no network.
* Bad, because the same letter goes through two programs. The test of `backlog/27` compares their ink and looks for crossings.
* It can be undone in one file. If `paper` gives nothing for a letter, the file takes our own outline.
