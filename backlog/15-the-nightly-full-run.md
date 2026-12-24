---
id: 15-the-nightly-full-run
type: code
size: S
state: ready
blocked_by: [05-slice-0-the-letter-test]
touches: .github/, .agent/profile.toml
needs_pedro: Put the label guard-change on the pull request of this item.
place: C-cloud
model:
done_when: the full run starts each night on GitHub and takes more random settings than a pull request
claim:
---

# The nightly full run

**What it gives:** faults that a small number of random settings does not find.

It adds a workflow, so the pull request needs the label `guard-change` from a person. The random tests take the small count when `GATE_TIER` is `small`, and 200 settings in the full run.

**Test:** one run started by hand is green, and its log names the number of settings.

## For Pedro
Device: phone
App: GitHub
Button: the pull request of this item, Labels, guard-change
Paste: nothing
You see: the label on the pull request
Minutes: about 1
