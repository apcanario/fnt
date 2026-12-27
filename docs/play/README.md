# fnt on Google Play

Everything that the store page needs, and what is missing. State of 27 December 2026.

| What | Where | State |
|---|---|---|
| Name, short and full description, alt texts | `listing.md` | draft |
| Icon | `icon-512.png` | there: Pedro chose it on 26 December 2026. `npm run icons` makes it from `public/icon.svg` |
| Feature graphic | `feature-graphic-1024x500.png` | there |
| Pictures | `phone/`, `tablet-7/`, `tablet-10/` | there, 26 December 2026: 5 for phones (1080 x 1920), 2 for 7 inch (1296 x 2304), 2 for 10 inch (1620 x 2880) |
| Answers for the forms | `forms.md` | there |
| Privacy page | `public/privacy.html` | https://apcanario.github.io/fnt/privacy.html, live. The last line of the app links to it |
| Package name | `capacitor.config.json` and `android/app/` | `com.apcanario.fnt`, **proposed, Pedro's yes is open**. It can change until the first upload to Play and never after it. All places: `git grep -l com.apcanario.fnt`, and the folders `java/com/apcanario/fnt`; `tests/android.test.mjs` says when one was forgotten |
| Android project | `android/`, `capacitor.config.json` | there, see below; not seen on a real phone |
| Signed bundle | | **missing**: it needs the four secrets (point 7) and a release |

The icon, the banner and the pictures again: `npm run store`, about a minute. `tests/shell.test.mjs` holds the limits of Google. The frame is the same in all apps: its numbers stand at the top of `shots.mjs`. Phone pictures are 9:16: Play refuses a side that is more than twice the other, so 1080 x 2400 would not go in.

## Missing
- The privacy page can say two things more, when its text is next read: a saved font stays in Downloads when the app is removed, and before Android 10 the app keeps a copy of a shared font for a day or until the next save after it.
- **This page is still the letter test.** The pictures show only the parts that stay: the sliders, the decorative letters and the page of text. The page of the app comes later (`backlog/03`, `backlog/09`); after it the pictures are made again, and the text is read again. I would not upload fnt before that.
- The fonts stay on the phone since FN-7 (`backlog/14`). The listing does not say it yet. A link to a font opens in the browser and not in the app: `backlog/45`.

## The Android project
**Guarded, his yes is open:** `.github/workflows/apk.yml` and the lines `android` and `build` of `[release]` in `.agent/profile.toml`. Files under `.github/` and `.agent/` need a pull request with the label `guard-change`.

The page of `dist/` in a web view (Capacitor 8.6.3), as in `apcanario/rstr`. To make the APK (Java 21, Android SDK 36, `ANDROID_HOME`):

```
npm ci
npm run build:android                                    # dist/, and it into android/
cd android && ./gradlew testDebugUnitTest assembleDebug  # app/build/outputs/apk/debug/app-debug.apk
```

| Point | Where |
|---|---|
| 1. Packages; Back | `package.json`; `MainActivity.java`, below |
| 2. `appId`, `appName` `ks fnt`, background | `capacitor.config.json`, `android/app/src/main/res/values/` |
| 3. Target 36, Android 7 at least; the version from `package.json`, the code from `VERSION_CODE` | `android/variables.gradle`, `android/app/build.gradle` |
| 4. Icons: forms from `public/icon.svg`, one file for all sizes; the round form at 80 %; one colour for themed icons | `node tools/launcher.mjs` writes them into `android/app/src/main/res/` |
| 5. The release path knows the project | `[release]` in `.agent/profile.toml`, below |
| 6. The test APK | `.github/workflows/apk.yml`, below |
| 7. The four secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, the upload key that the other apps have | **open, the owner's**: step 1 below |
| 8. No backup, so nothing goes into the Google account of the person | `AndroidManifest.xml`, `allowBackup="false"` |
| 9. Save TTF | `OutPlugin.java` and `OutFiles.java`, and `src/native.ts` on the page |
| 10. No `INTERNET` permission | **open**: it is still there, as Capacitor writes it. Take it out when one install has shown that the app starts without it: nothing in the app needs it |

- **Save TTF** puts the file into Downloads, and the page says the name that it has there (Android writes "(1)" behind a name that is taken). Before Android 10 that takes a permission for all files, which the app does not ask for: there Save opens the share sheet, and the page says "Choose where ... goes".
- **A file that is not whole** never leaves the app: a piece that is not the next one, and a file with another number of bytes, are refused, and the page says "The file was not saved. Is the phone full?".
- **An app round the page that has no plugin `Out`** gets the download link of a browser. The page cannot know if that app has downloads, so it says "Look for ... in your downloads" and not that the file is there.
- **The service worker** (`tools/sw.js`) does not run in an app. All files are in the APK, and a copy of them in the web view could show the page of an older one. In a browser it works as before.
- **Back** leaves the privacy page for the page with its setting, as in a browser. On the first page it leaves the app (`MainActivity.java`). The page changes its memory in place (`history.replaceState`), so no change of a slider is a step for Back.
- **The bars of Android** have light signs, on a phone in light mode too (`SystemBars` in `capacitor.config.json`, `styles.xml`). The page is light there, so it draws a dark frame under the bars (`body::after` in `src/app.css`). The header of the page begins under the status bar (`src/app.css`), with numbers that only the app sets, so in a browser nothing moves.
- **The release path** starts only with a branch `release/v...` (`scripts/release/release.py open`). With that pull request open, `release.yml` starts the app on an emulator. Its merge makes the tag and the release, and signs the bundle when the four secrets are there. When one is missing, the release is made, the bundle is not signed, and the run names the missing secret.

Picture, made in a browser with a stand-in for the app: `docs/pictures/pl-20-android.jpg`.

### The test APK
Each push to `main` that changes the app makes one, after the merge of the row that brought it (PL-20): https://github.com/apcanario/fnt/actions/workflows/apk.yml, the last run, at the bottom `fnt-debug-apk`, a zip with the APK, kept for 30 days. **Run workflow** on the same page makes one by hand. It needs a login at GitHub. Each run signs with a debug key of its own, because no key file stands in this repo: **remove the app from the phone before you install the next one**.

**On the phone:** the icon and the name under it (`ks fnt`); the start in flight mode; move a slider, Save TTF, then the Files app, Downloads; Save TTF again: the name with (1); Privacy policy, Back: the same setting; Back again: you leave the app; the header under the clock, in light mode too, and with the phone on its side.

## Pedro's steps, when the bundle is there
1. **Secrets.** https://github.com/apcanario/fnt/settings/secrets/actions, the four names above.
2. **Create the app.** https://play.google.com/console, *Create app*: the name, English (United Kingdom), **App**, **Free**, accept the declarations.
3. **Listing.** *Grow users > Store presence > Store listings*: paste `listing.md`, add the pictures. *Store settings*: category, tags, contact e-mail.
4. **Forms.** *Monitor and improve > Policy and programs > App content*: copy `forms.md`.
5. **Bundle.** https://github.com/apcanario/fnt/actions, the last run of `release`, at the bottom `release-aab`. *Test and release > Testing > Closed testing > Create new release > Upload*, and accept Play App Signing.
6. **Testers.** At least 12, in for 14 days without a break (https://support.google.com/googleplay/android-developer/answer/14151465). One list can serve all apps, at the same time.
7. **Production.** *Dashboard > Apply for production*.

**Not checked:** the screens of the Console (a button can have another name), the questions of the rating form, the app on a real phone.
