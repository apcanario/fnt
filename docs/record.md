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
| 2026-12-24 | The repo starts from the template (FNT-0) | 14:14 | open | | the app, the first page, the idea, the board, this record | the template command waited 3 minutes for a yes; see "Commands" | measured |

## Commands (FNT-0, in the container)
| Start | Command | Seconds | Result |
|---|---|---|---|
| 14:14:27 | the template command, first time | 9 | refused by the permission check of the session |
| 14:16:19 | the template command, second time | 6 | refused again; a yes from a person came before 14:17:38 |
| 14:17:38 | the template command, third time | 26.4 | green |
| in it | `npm install` | 20 | 43 packages |
| 14:18:55 | `npm run check` | 12.5 | green |
| 14:19:12 | `gate.py run --base HEAD` | 11.9 | green: types 0.4, unit 0.6, page 10.7, release 0.1 |
| 14:19:29 | `verify.sh --base origin/main` | 12.1 | green, with a note: `.gitleaks.toml` is in no list |
| 14:19:47 | `verify.sh --base origin/main` | 12.4 | green |

Red checks in the container: 0. Pull request 1 opened at about 14:20.

| Push | Commit | What |
|---|---|---|
| 14:16 | `06f86a8` | the idea, the board, the notes |
| 14:20 | `f78a1de` | the template, the first page |

## Jobs on GitHub
| Commit | Job | Created | Started | Completed | Wait, seconds | Run, seconds | Result |
|---|---|---|---|---|---|---|---|
| `f78a1de` | gate plan | 14:20:15 | 14:21:11 | | 56 | | stopped by the next push, which is the one with this record |

## Deploys
None yet. The first one comes with the first merge.

## What to improve
| What | Place |
|---|---|
| The template command needs a yes from a person in a cloud session. Say so in the guide, and get the yes before the session starts | toolkit `template/README.md`, "A new app" |
| The template writes the name of a private repo into a public product, in six files | toolkit `template/files/`: `AGENTS.md`, `.agent/profile.toml`, `backlog/02-plan.md`, `backlog/03-design.md`, `docs/NEXT.md` (and from them `docs/BACKLOG.md`) |
| `npm run shot` puts the pictures in `test-results/`, and the next test run empties that folder | toolkit `template/files/tools/shot.mjs` |
| `.gitleaks.toml` is in no list of the gate | toolkit `template/files/.agent/gate.toml` |
| The board writes the id of the session into a claimed item, by default | toolkit `board/board.py`, `claim` |
| The starter items for the plan and slice 1 stay when the product brings its own slices | toolkit `template/files/backlog/` |
| `npm install` is 20 of the 26 seconds of the template command | toolkit `template/tasks.py` |
| Questions come with buttons, not as a list to answer by text | the idea stage |
