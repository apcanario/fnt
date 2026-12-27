---
id: 42-the-android-project
type: code
size: M
state: done
blocked_by: []
touches: android/, capacitor.config.json, src/native.ts, src/main.ts, src/app.css, tools/launcher.mjs, .github/workflows/apk.yml, .agent/profile.toml, docs/play/
needs_pedro:
place: C-cloud
model:
done_when: a debug APK is built with the commands of its workflow and read; Save TTF goes through a plugin and is tested in Java and on the page; the page in a browser is the same, by picture and by font file
claim:
closed: 2026-12-27
---

# The Android project

PL-20. The project, the plugin that saves the font, the icons and the workflow for a test APK. What is there and how to get the APK: `docs/play/README.md`.

Open, and not in this row:
- Pedro's yes to the package name `com.apcanario.fnt`. It can change until the first upload to Play, and never after it.
- A real phone: the start, Save TTF, Back, the icon and the name under it. The list is in `docs/play/README.md`, "The test APK".
- The first run of the workflow `apk` on main.
- The four secrets for the signed bundle, and taking out `INTERNET` after one install.
