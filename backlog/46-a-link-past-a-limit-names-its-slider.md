---
id: 46-a-link-past-a-limit-names-its-slider
type: code
size: S
state: dropped
blocked_by: []
touches: src/ui/link.ts, src/main.ts
needs_pedro:
place: C-cloud
model:
done_when: once a limit is narrower than a link, a link with a number past the end of a slider opens as it is, and the page names the slider
claim:
closed: 2027-01-01
---

# A link past a limit names its slider

Rule 5 of docs/decisions/0002-the-link.md. A link opens as it is today, also past an end. The page does not say so: no limit is narrower than a link yet. Build it with the first limit that gets narrower.

**Dropped, 1 January 2027.** No limit is narrower than a link, so there is nothing to build. The rule stays in `docs/decisions/0002-the-link.md`, rule 5: who makes a limit narrower builds it then.
