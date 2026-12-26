---
id: 38-the-installed-name-is-ks-fnt
type: code
size: S
state: done
blocked_by: []
touches: public/manifest.webmanifest, docs/play/, tests/shell.test.mjs
needs_pedro:
place: C-cloud
model:
done_when: the name under the icon after installing is KS FNT, the title of the store listing starts with it and has at most 30 characters, a test holds both, and the browser sees the same app as before
claim:
closed: 2026-12-26
---

# The installed name is KS FNT

KS-NAME. Pedro, 26 December: "All app names now carry KS before the name when installed standalone". KS stands for Kuro Suite.

The name is in `public/manifest.webmanifest` (`name` and `short_name`) and in the title in `docs/play/listing.md`. The tab, the page, the package name, the address and the kept settings say fnt as before. There is no Android project yet: `docs/play/README.md` names the `appName` for it.

The manifest has no `id`, so the browser takes the start address as the id. `start_url` and `scope` did not change, so an installed app stays the same one.
