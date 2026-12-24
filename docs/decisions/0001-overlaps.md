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

### Consequences

* Good, because a saved font has no crossing, and no letter with sharp corners by accident.
* Good, because the page loads `paper` only when a person saves.
* Bad, because the same letter goes through two programs. The test of `backlog/27` compares their ink and looks for crossings.
* It can be undone in one file. If `paper` fails on a letter, the file takes our own outline and the test names the letter.
