## How work runs here (router, from the vault system/pipeline/router.md)
1. Read `.agent/profile.toml`, then `docs/NEXT.md`. Pedro's `Notes:` line and carried items come first.
2. Before you start, say in one line where the task should run (`system/pipeline/places.md` in the vault). If it can run cheaper with the same quality, say so and give the line to paste there.
3. Class the request: type `code`, `text` or `data` (default: the profile's `type`); size `trivial`, `row`, `bundle` or `product`.
4. Say in one line which stages will run. The list is in the vault's `system/pipeline/manifest.toml`: the type's stages, less the ones its size drops.
5. Open a stage file (`system/pipeline/stages/<stage>.md` in the vault) only when that stage starts. Do not read them all.
6. Ask one question only when the type is unclear. Otherwise decide and write one `Ruling:` line.
7. No "done" without fresh output of the profile's commands. Agents never run `commands.full`.
8. End each session: write `docs/NEXT.md` in the hand-off shape of `stages/record.md`. Every hand-off names the next step, its place and its model.
9. All text for Pedro follows the Minto Pyramid Principle: the main point first, then at most three points that do not overlap, then the proof under each.

The process is defined in the vault, `system/pipeline/`. This repo holds only what is special to it.

# fnt — rules of this repo

Make a whole Latin typeface with sliders, and export it as font files

The text above this heading belongs to the shared process (toolkit `template/`). The vault is the private repo with that process: a session that needs a stage file has it attached. Write this product's own rules below; an update keeps them.

## Stack
TypeScript, Vite, no framework: native elements in `index.html`, code and CSS in `src/`. Types only (`erasableSyntaxOnly`): no `enum`, no `namespace`.
- `lib/` (what a control does), `engines/`: copies from `apcanario/toolkit` with a lock. Never edit them: `npm test` finds it. How to take one more or a newer one: `template/README.md` there, "A new app".
- A file that the page loads by its address goes in `public/`. All else is imported. What is in neither way is not in the build.
- Logic goes in files with no page in them, with a test beside it: `src/<name>.test.ts`.

- `src/engine/`: from the sliders to outlines and spacing. `letters.ts` draws and can be replaced whole: it gives `plan(values)` and `draw(character, plan)`, see `types.ts`. The sliders and their limits are data in `sliders.ts`.
- `src/engine/shape.ts`: the styles of the slider Shape and Intensity, `morph.ts` the way from one outline to another, `shapes/` the drawings. How: `docs/shape/engine.md`.
- `src/font/`: from a setting to a TTF: `build` for the live page, `fontFile` for a file that a person saves (it loads `paper`). `src/ui/` and `src/main.ts`: the page.
- `src/look.ts`: what a theme of another home can say; `src/ui/rows.ts` and `rows.css`: the named places it gets; `tools/themed.mjs`: the build. How: `docs/themes.md`. The page of fnt must stay equal.
- `src/ui/device.ts`: the fonts that stay on the device, one record each. `src/ui/link.ts`: the link to a font. Its list only grows at its end, and `src/ui/links.json` never changes a line: `docs/decisions/0002-the-link.md`.
- `src/engine/traps.ts`: the ink traps. The letters come from a stream outside of this repo: take them as a swap, and prove it with equal font files (`docs/record.md`).
- `android/`, `capacitor.config.json`, `src/native.ts`: the Android app and its Save. How, and what is open: `docs/play/README.md`. After a change of `public/icon.svg`: `node tools/launcher.mjs`. In a browser nothing may change: `docs/plans/pl-20/same.mjs` compares two builds.
- After a change of a letter or a limit: `src/engine/hold.ts` tries random settings and counts parts, holes and ink. It cannot see an ugly letter: look at the page too. `GATE_TIER=full npx vitest run --reporter=default src/engine` tries 402 settings, in about 170 seconds.

## Commands
- One time in a new clone: `npm ci`, and `pip install -r requirements.txt` (the OpenType Sanitizer, for the test of the saved font).
- `npm run dev`: the page while you work, with no build.
- `npm run types`: the type check.
- `npm test`: the unit tests, and the locks of the copies.
- `npm run build`: writes `dist/`.
- `npm run check`: types, tests, build, and the rule pack on the built page (both themes, five widths), then a reload with no network.
- `npm run build:android`: `dist/`, and it into `android/`; then Gradle makes the APK.
- `sh scripts/guard/verify.sh`: what the check `gate` runs on a pull request.

## Product rules
- The files that the template owns are named in `toolkit/template/README.md`. Do not edit them here.
- Each session writes its row in `docs/record.md` at its end: the times, the checks, the pushes, what went wrong. The repo is public: no session id, no name of a private repo.
