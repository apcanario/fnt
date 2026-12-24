# The record

What each step took, so that the process can improve. Times are UTC. A session writes its row at its end.
"Notes" in the source column: a person or a session wrote the time down, and nothing measured it.

## Steps
| Date | Step | Start | End | Minutes | What came out | What went wrong | Source |
|---|---|---|---|---|---|---|---|
| 2026-12-24 | The idea is dictated | about 13:35 | | | the idea in Pedro's words | | notes |
| 2026-12-24 | Research | 13:37 | 14:05 | 28 | 34 sliders; the claims tested with written font files | | notes |
| 2026-12-24 | Questions, two rounds | 13:41 | 13:58 | 17 | the scope | the first round was a list to answer by text, which was too much; the second had buttons | notes |
| 2026-12-24 | Go | 14:07 | 14:07 | 0 | yes to the start | | notes |
| 2026-12-24 | Test page of the letters, study of the letters, study of the spacing | 14:07 | open | | | | notes |
| 2026-12-24 | The repo is made | about 14:13 | about 14:13 | | the first commit | | notes |
| 2026-12-24 | The repo starts from the template (FNT-0) | 14:14 | open | | the app, the first page, the idea, the board, this record | the template command waited 3 minutes for a yes, and two sessions made the same start; see "Commands" | measured |
| 2026-12-24 | The letter test moves into the app (FNT-1, part 1) | 15:01 | 15:32 | 31 | the engine, the page and their tests in `src/`; then version 3 of the letters | see "The move" | measured |
| 2026-12-24 | The plan (FNT-1, part 2) | 15:32 | 17:05 | 13 of work | 20 slices, one repair, two decisions | see "The plan" | measured |

## Commands (FNT-0, in the container)
| Start | Command | Seconds | Result |
|---|---|---|---|
| 14:14:27 | the template command, first time | 9 | refused by the permission check of the session |
| 14:16:19 | the template command, second time | 6 | refused again; a yes from a person came before 14:17:38 |
| 14:17:38 | the template command, third time | 26.4 | green |
| in it | `npm install` | 20 | 43 packages |
| | the same start, made a second time by the session that leads the work | 24.1 | green, not used; `npm install` 18 of it |
| 14:18:55 | `npm run check` | 12.5 | green |
| 14:19:12 | `gate.py run --base HEAD` | 11.9 | green: types 0.4, unit 0.6, page 10.7, release 0.1 |
| 14:19:29 | `verify.sh --base origin/main` | 12.1 | green, with a note: `.gitleaks.toml` is in no list |
| 14:19:47 | `verify.sh --base origin/main` | 12.4 | green |

**How the template came in.** The permission check of the session refused the command two times. Pedro then allowed that one command, for one run. The leading session waited for the same permission, got it too, and made the same start: its `npm run check` took 12.7 seconds, green at the first try. So the work was done two times. The start in this repo is the one of this session.

Red checks in this session: 0. In the leading session: the first `verify.sh` was red after 4.3 seconds, because `VERIFY_CHROMIUM` was not set in that shell. gitleaks, actionlint and zizmor were not installed there or here. Pull request 1 opened at about 14:20.

| Push | Commit | What |
|---|---|---|
| 14:16 | `06f86a8` | the idea, the board, the notes |
| 14:20 | `f78a1de` | the template, the first page |
| 14:21 | `612294a` | this record |

## The move (FNT-1, part 1, in the container)
**Equal before and after.** The old code and the code here got the same settings.

| What | Compared | Different |
|---|---|---|
| Version 2 of the letters: outlines | 32,886 letters, 406 settings | 0 |
| Version 2: whole font files, byte for byte | 495 here, 2,187 more by the reviewer | 0 |
| Version 2: pictures of the page, five tests, at 390 and 1280 px | 10 pairs, 31.1 million pixels | 0 pixels |
| Version 3: whole font files | 378 | 0 |
| Version 3: pictures of the page, six tests, at 390 and 1280 px | 12 pairs, 40.8 million pixels | 0 pixels |

After the pictures, two things changed on purpose: lines of text are at most 34 em long (seen on wide screens only; the rule was in both pages for the pictures of version 3), and below 360 px the six buttons stand in two rows.

**The tests now, in `npm run check`.** 47 seconds in all, on four processors; before this change 12.5. The page tests run two at a time, so their seconds add up to more than the clock shows.

| Test | Seconds | What it does |
|---|---|---|
| Letters | 14 | 7 fixed settings, 18 of the darkest letters, 24 random settings, 80 letters each |
| Finger on the page | 20 | real touch events at 360, 390 and 430 px, keys, reload |
| Time of one slider step | 8 | a processor four times slower: half of the steps under 57 ms, with Old print 95 ms. The test is red at 250 ms, because the time depends on the machine |
| OpenType Sanitizer | 3 | saves each fixed test with the button of the page and checks the file; a damaged file is refused |
| Rule pack, offline | 18 | as before |

A wider run by hand, 140 random settings of version 3: no broken letter; the overlap code gave up on 5 of 11,200 letters (the ink is right then, the corners stay sharp).

**Red checks: 6 causes.** One was no fault of the code: the shell of the hook did not know the browser of the container. The others: lines too long on wide screens; a time limit of 5 seconds in the unit tests; an expected number in a new test; the overlap code, when the test became stricter; buttons of 38 px at 320 px, which the old test did not see.

**Review:** one fresh reviewer, 10 minutes, 9 findings, 3 of them to be repaired: a guard against an old memory of the tab was lost; two tests could not fail. Repaired: 8. Open: after a reload on a wide screen the page can stand 224 px lower than before.

**Done two times:** the types of `letters.ts`, because version 3 came while version 2 was in review. The second time took about 3 minutes, with the script of the first time.

**To improve:** the page test of a new product should find the browser of the container by itself (place: toolkit `verify/run.ts`, `verifyConfig`; here it is in `tests/page.spec.mjs`). `requirements.txt` was in no list of `.agent/gate.toml` until 24 December 2026, 17:15 UTC.

## The plan (FNT-1, part 2)
| Start | End | Minutes | What |
|---|---|---|---|
| 15:32 | 15:37 | 5 | the draft of the plan, outside the repo; overlap code against `paper` measured; one fresh review of 3 minutes with 20 findings, all taken in |
| 15:39 | 15:43 | 4 | new points of Pedro taken in: proportions first, decorative forms, large ink traps, the letters as a stream |
| 17:03 | 17:05 | 2 | two more changes of Pedro: the decorative controls are boxes where they are yes or no; their list comes from a map of the places of a letter, and no name is fixed before |

**Done two times:** parts of the plan, because the new points came after the review.

**To improve: the check `guard` did not start in this repo.** Each run ended as a failure at its start, because GitHub blocks the event `pull_request_target` in public repos by default since December. Pull request 2 was green at 15:33 and was merged at 17:13: 100 minutes of waiting for one setting of the repo. The first run after the change was green in 11 seconds. Place: the template, and the list of steps for a new product.

## Jobs on GitHub
| Commit | Job | Created | Started | Completed | Wait, seconds | Run, seconds | Result |
|---|---|---|---|---|---|---|---|
| `f78a1de` | gate plan | 14:20:15 | 14:21:11 | 14:21:19 | 56 | 8 | green; the next push stopped the rest of the run |
| `2a1681f` | gate plan | 15:31:46 | 15:31:53 | 15:31:59 | 7 | 6 | green |
| | gate part 1 (types) | 15:32:00 | 15:32:05 | 15:32:35 | 5 | 30 | green |
| | gate part 2 (unit) | 15:32:00 | 15:32:05 | 15:32:55 | 5 | 50 | green |
| | gate part 3 (page) | 15:32:00 | 15:32:06 | 15:33:10 | 6 | 64 | green |
| | gate part 4 (release) | 15:32:00 | 15:32:06 | 15:32:47 | 6 | 41 | green |
| | gate | 15:33:10 | 15:33:15 | 15:33:25 | 5 | 10 | green; 100 seconds from the push to green |
| | guard | 15:31:46 | | 15:31:46 | | | did not start, two times |
| | guard | 17:12:42 | | 17:12:53 | | 11 | green, after the change of the setting; the run, waiting included |

## Deploys
None yet. The first one comes with the first merge.

## What to improve
**1. To be fixed: a session cannot start a product by itself.** The template command has `--trust`, which runs `tasks.py`. A session may not do that alone, so a new product stops there and waits for a person. Place: toolkit `copier.yml` (`_tasks`), `template/tasks.py`, `template/README.md`. Three ways to repair it, none of them tried:
- **A workflow of the toolkit** makes the start and opens it as a pull request in the new repo. A person starts it with one button. It needs a token that can write in the new repo.
- **Two commands:** the copy with no tasks, then a separate command that a person can read and that installs the guard. The second command can be refused too, because it writes the rules of the repo.
- **The yes comes first:** the guide says to ask for it at the start, and only one session asks. The wait stays, but it is short, and no work is done two times.

Recommended: the workflow. The person stays in it with one button, no session waits, and the start can be read as a pull request.

**The other points**

| What | Place |
|---|---|
| The template writes the name of a private repo into a public product, in six files | toolkit `template/files/`: `AGENTS.md`, `.agent/profile.toml`, `backlog/02-plan.md`, `backlog/03-design.md`, `docs/NEXT.md` (and from them `docs/BACKLOG.md`) |
| The starter items and the next step name a model; the table of model names in the board is locked, so it stays | toolkit `template/files/backlog/`, `docs/NEXT.md`, `board/board.py` |
| `npm run shot` puts the pictures in `test-results/`, and the next test run empties that folder | toolkit `template/files/tools/shot.mjs` |
| `.gitleaks.toml` is in no list of the gate | toolkit `template/files/.agent/gate.toml` |
| The board writes the id of the session into a claimed item, by default | toolkit `board/board.py`, `claim` |
| The starter items for the plan and slice 1 stay when the product brings its own slices | toolkit `template/files/backlog/` |
| `npm install` is 20 of the 26 seconds of the template command | toolkit `template/tasks.py` |
| Questions come with buttons, not as a list to answer by text | the idea stage |
