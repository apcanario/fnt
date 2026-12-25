---
id: 30-pedro-writes-the-words-of-decorative-letters
type: text
size: S
state: done
blocked_by: []
touches: src/ui/deco-group.ts, tests/
needs_pedro: Which words do you want in the group Decorative letters?
place: C-cloud
model:
done_when: each of the six texts below has a yes or another text from Pedro, the page shows it, and no word is cut at 360 and 390 px
claim:
closed: 2026-12-25
---

# Pedro writes the words of Decorative letters

**Closed for now, 25 December 2026.** Asked if the draft words stay for now, Pedro said: "Keep them for now". So they stay on the page as they are, still as a draft. When he wants other words, open a new item with the list below.

Six texts on the page are placeholders. They are a proposal. The other words of the group did not change: the names of the boxes, "The boxes change capitals only.", "Set Serifs to 0", "Letter by letter", "All plain". He can change them at the same time.

1. The title: "Decorative letters"
2. The box for one word: "Mix plain and changed letters in one word"
3. Its small line: "Type small letters for the plain ones and capitals for the changed ones"
4. The small line while no other box is ticked: "Now tick a box as well, or every letter just stays plain"
5. With serifs: "These only work without serifs."
6. Under the text, when no letter of a box is in it: "None of these are in your text yet, so type a capital U V W Y."

The copied line under "Your result" says "plain and changed in one word" for number 2. It is not in the group and did not change. When number 2 gets its words, choose if this one follows (`src/engine/deco.ts`, `sayDeco`).

## For Pedro
Device: phone
App: the browser, https://apcanario.github.io/fnt/
Button: scroll to Decorative letters, and tick boxes
Paste: the numbers from this item and your words, in a session on fnt
You see: your words on the page after the next deploy
Minutes: about 5
