---
id: 15-the-nightly-full-run
type: code
size: S
state: ready
blocked_by: []
touches: .github/, .agent/profile.toml
needs_pedro: What does GitHub write on the page of the run that did not start?
place: C-cloud
model:
done_when: a run started by hand is green (the first goal, a full run each night with more random settings than a pull request, is reached since 25 December 2026)
claim:
---

# The nightly full run

**What it gives:** faults that a small number of random settings does not find.

**There already:** the random tests take 201 settings when `GATE_TIER` is `full`, and 24 on a pull request or by hand. The full tests take about 75 seconds on four processors, and their log names each letter that does not hold together.

**The night run:** `.github/workflows/full-nightly.yml`, written by the template. It starts at 03:30 UTC each day, and by hand. When it fails, or takes more than 10 minutes, it opens or updates one issue, "Full run failed".

**What GitHub did, 24 to 26 December 2026:**
- By the clock it works, two days of two. Run 2, 25 December, 10:58 UTC: green in 8 minutes, 42 unit tests, on `84d7c26`, so without letters 10c and the rest of the keyboard.
- Run 4 (`51934913014`), 26 December, 10:30 UTC: green in 5 minutes and 19 seconds, on `5736ef9`, with letters 10c and all 167 characters. 52 of 52 unit tests in 158 seconds, 30 of 30 page tests, the release part. Random settings inside the old limits: 201, and 4 letters do not hold together, inside the limit of the test.
- By hand it does not. On 24 December at 19:34 and on 25 December at 21:52 UTC, `workflow_dispatch` on main was taken by GitHub (HTTP 204), and the run ended after 1 and 2 seconds with "startup_failure" and no job. The second one came after Pedro said that he had allowed the event. The API gives no reason; the page of the run can show one. So the cause is not known.
- So run 4 does not repair run 3 (`51853376902`): the clock started run 4, and a person started run 3. Since run 3 nobody has tried by hand.
- GitHub starts the run about 7 hours after the time in the file (03:30 UTC).

**In its place:** the full set ran in a cloud container on that main, `006a59f`: the numbers are in `docs/record.md`, "His setting, and the full set".

**Since then, by the clock, read on 1 January 2027:** green on 27, 28, 30 and 31 December. Red on 29 December (`52511116982`): the page test `/ dark` saw the screen change between two pictures 600 ms apart, with less motion asked for. It was green in the two runs after it, and the cause is not known. Nobody has tried by hand again.

**Left to do:** the reason why a start by hand fails, then one run by hand.

**Test:** one run started by hand is green, and its log names the number of settings.

## For Pedro
Device: phone or computer
App: the browser, https://github.com/apcanario/fnt/actions/runs/51853376902
Button: none. Read the message on the page
Paste: the message, in a session on fnt
You see: the run "Full nightly gate", with "Startup failure"
Minutes: about 1
