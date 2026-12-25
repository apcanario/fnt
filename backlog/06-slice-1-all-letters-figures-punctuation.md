---
id: 06-slice-1-all-letters-figures-punctuation
type: code
size: M
state: ready
blocked_by: [05-slice-0-the-letter-test]
touches: src/engine/, src/main.ts, tests/
needs_pedro:
place: C-cloud
model:
done_when: each of the 95 characters of a basic keyboard is drawn, Form of a and Form of g are sliders with two steps, and a fresh type reviewer calls at most one of the ten letters, and at most two of the new or repaired ones, wrong in each fixed setting, and the gate is green
claim:
---

# Slice 1: the rest of the keyboard

**Built on 25 December 2026; nothing is left to build here.** All of "done when" is met (`docs/record.md`, "Slice 1"). It started before the letter test was passed, on Pedro's yes. The item stays open because the board closes nothing behind an open test, and so slice 2 stays shut too. Close it when `backlog/05` is done.

**After it, a person can** type any key of an English keyboard and see a letter, not a box. They can choose the form of a and of g with a slider that has two stops. Today each form is two buttons.

**There already:** a to z, A to Z, 0 to 9, and 18 signs. **New:** `# $ % & * + < = > @ [ \ ] ^ _ { | } ~` and the backtick. The second form of g is there since version 4.

**Repair in the same slice:** the letters that the reviews called weak: those that are left after version 4.

**Test:** the random settings of `src/engine/hold.ts` with the new characters and both forms of g; in the page, all 95 characters give no "Not drawn yet". The type reviewer sees only pictures, does not know the settings, and judges the ten letters, the 20 new signs, the second g, and the letters that were repaired.

**Serves:** `docs/idea.md` heading 4, the typeface.
