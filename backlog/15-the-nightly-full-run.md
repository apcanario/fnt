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
done_when: the full run starts each night on GitHub and takes more random settings than a pull request
claim:
---

# The nightly full run

**What it gives:** faults that a small number of random settings does not find.

**There already:** the random tests take 201 settings when `GATE_TIER` is `full`, and 24 on a pull request or by hand. The full tests take about 75 seconds on four processors, and their log names each letter that does not hold together.

**The night run:** `.github/workflows/full-nightly.yml`, written by the template. It starts at 03:30 UTC each day, and by hand. When it fails, or takes more than 10 minutes, it opens or updates one issue, "Full run failed".

**What GitHub did, 25 December 2026:**
- By the clock it works. The run of 10:58 UTC was green in 8 minutes: 42 tests, the page and the release part. It tested `84d7c26`, so without letters 10c and the rest of the keyboard.
- By hand it does not. On 24 December at 19:34 and on 25 December at 21:52 UTC, `workflow_dispatch` on main was taken by GitHub (HTTP 204), and the run ended after 1 and 2 seconds with "startup_failure" and no job. The second one came after Pedro said that he had allowed the event. The API gives no reason; the page of the run can show one. So the cause is not known.
- The run of 26 December, about 11:00 UTC, takes the main of today by itself.

**In its place:** the full set ran in a cloud container on that main, `006a59f`: the numbers are in `docs/record.md`, "His setting, and the full set".

**Left to do:** the reason why a start by hand fails, then one run by hand.

**Test:** one run started by hand is green, and its log names the number of settings.

## For Pedro
Device: phone or computer
App: the browser, https://github.com/apcanario/fnt/actions/runs/51853376902
Button: none. Read the message on the page
Paste: the message, in a session on fnt
You see: the run "Full nightly gate", with "Startup failure"
Minutes: about 1
