---
id: 40-the-deploy-installs-the-font-checker
type: code
size: S
state: done
blocked_by: []
touches: .github/workflows/pages.yml
needs_pedro:
place: C-cloud
model:
done_when: the job build of the deploy workflow installs requirements.txt before the tests, with one new line and no other change in a guarded file
claim:
closed: 2026-12-26
---

# The deploy installs the font checker

FN-DEPLOY. "Deploy to GitHub Pages" was red from pull request 30 on, so the live page stayed old. That pull request brought `tests/styles.test.mjs` into `npm test`. Its 20 tests need the OpenType Sanitizer from `requirements.txt`. The gate installs it, and the deploy workflow did not.

After the merge: the run on main must be green, and the live page must be the new one. A pull request cannot show that, because the workflow does not run on pull requests.

Not repaired here: in the deploy run of pull request 31 one more test was red, `src/engine/serifs.test.ts`, "a letter has the same number of points at each place of Serifs". It ran out of its 5 seconds. It was green in the next run with the same code, so it depends on how fast the runner is. If the deploy is red after the merge, look there first.

Repaired on 27 December (FN-27): that test drew 69,000 letters in one go, and is six tests now, one for each setting, each with the same 5 seconds.
