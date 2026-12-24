---
id: 22-slice-6c-the-other-formats
type: code
size: M
state: ready
blocked_by: [11-slice-6-weights-slant-names-zip-other-formats]
touches: src/font/, src/ui/, tests/
needs_pedro:
place: C-cloud
model:
done_when: OTF, WOFF and WOFF2 can be saved beside TTF, with the kerning in each, and the gate is green
claim:
---

# Slice 6c: the other formats

**After it, a person can** take a small file for a website, or an OTF for a program that wants one.

The page loads a packer only when a person asks for its format, and it works with no network.

**The known risk:** the free package that writes OTF loses the kerning. Our own table of the kerning goes into the file after it; the research tested this way.

**Test:** the sanitizer on each format; one word with a kerned pair has the same width in all four, in the browser; saving with no network.

**Serves:** `docs/idea.md` heading 4, export; heading 11, which formats.
