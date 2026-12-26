# Road sign
- Weak letters: "&", "y", "4": & is too round for the style.
- Letters that switch at 50: none.
- `rest`: `{ shape: 100, xh: 50, cap: 64 }`. Tried at Intensity 30, 49, 51, 60, 80 and 100: no part and no white is lost in the letters that grow.
- `least` and `most` are set by eye, inside the range where no part breaks.
- After the stem is moved, unite the outlines again: small folds come at sharp inner corners.
- `word` in the meta file is the width of the space.
- Not checked: shape.test.ts, a real font file, kerning, the lowest Spacing, a real phone.
