---
id: 45-a-link-opens-in-the-android-app
type: code
size: S
state: ready
blocked_by: [42-the-android-project]
touches: android/, src/main.ts
needs_pedro:
place: C-cloud
model:
done_when: a link to a font, tapped on a phone with the app, opens the font in the app, and with no app in the browser as today
claim:
---

# A link opens in the Android app

Found in FN-7. The app copies a link to the public page, https://apcanario.github.io/fnt/#font=..., so whoever gets it can open it in a browser. In the app itself no link can be opened: it has no address line, and Android sends the link to the browser. The font is then in the browser, not in the app. An App Link needs a file at the root of apcanario.github.io, which is another repo, and the key that signs the app.
