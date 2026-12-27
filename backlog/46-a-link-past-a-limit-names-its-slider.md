---
id: 46-a-link-past-a-limit-names-its-slider
type: code
size: S
state: ready
blocked_by: []
touches: src/ui/link.ts, src/main.ts
needs_pedro:
place: C-cloud
model:
done_when: once a limit is narrower than a link, a link with a number past the end of a slider opens as it is, and the page names the slider
claim:
---

# A link past a limit names its slider

Rule 5 of docs/decisions/0002-the-link.md. A link opens as it is today, also past an end. The page does not say so: no limit is narrower than a link yet. Build it with the first limit that gets narrower.
