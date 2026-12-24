---
id: 15-the-nightly-full-run
type: code
size: S
state: ready
blocked_by: []
touches: .github/, .agent/profile.toml
needs_pedro: Put the label guard-change on the pull request of this item.
place: C-cloud
model:
done_when: the full run starts each night on GitHub and takes more random settings than a pull request
claim:
---

# The nightly full run

**What it gives:** faults that a small number of random settings does not find.

**There already:** the random tests take 201 settings when `GATE_TIER` is `full`, and 24 on a pull request or by hand. The full tests take about 75 seconds on four processors, and their log names each letter that does not hold together.

**The night run:** `.github/workflows/full-nightly.yml`, written by the template. It starts at 03:30 UTC each day, and by hand. When it fails, or takes more than 10 minutes, it opens or updates one issue, "Full run failed".

**Left to do:** the label and the merge, then one run by hand.

**Test:** one run started by hand is green, and its log names the number of settings.

## For Pedro
Device: phone
App: GitHub
Button: the pull request of this item, Labels, guard-change
Paste: nothing
You see: the label on the pull request
Minutes: about 1
