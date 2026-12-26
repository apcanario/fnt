---
id: 32-a-link-to-the-privacy-page
type: code
size: S
state: done
blocked_by: []
touches: index.html, src/app.css, public/privacy.html, tests/
needs_pedro:
place: C-cloud
model:
done_when: the page has one link, Privacy policy, to the published privacy page; it works by keyboard, is at least 44 px high, and has a test
claim:
closed: 2026-12-26
---

# A link to the privacy page

Google Play asks for a link to the privacy page inside the app (PL-8). The page has no settings, so the link is its last line. It opens `privacy.html` of the same build, so it also works with no network. The design stage (`backlog/03`) may give it another place and look.
