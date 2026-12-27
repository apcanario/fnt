# fnt: the answers for the forms of Google Play

Play Console: **Monitor and improve > Policy and programs > App content**. The words of a form can differ from these; the facts stay the same.

| Form | Answer |
|---|---|
| Privacy policy | `https://apcanario.github.io/fnt/privacy.html` |
| Ads | **No**, the app has no ads |
| App access | **All functionality is available** without special access (no login) |
| Target audience and content | **18 and over** only (proposal, as for rlx) |
| Data safety: does the app collect or share any of the required user data types? | **No** |
| Data safety, if it asks more | Nothing is sent, so nothing is encrypted on its way; nothing is kept by me, so there is nothing to delete |
| Advertising ID | **No** |
| Government app | **No** |
| Financial features | **None** of these |
| Health | **None** of these |
| News app, if asked | **No** |
| Permissions | None is needed |
| Type, price | App, **Free**, no purchases in the app |
| Category | **Art & Design** (the other choice: Productivity) |
| Tags | those that Play offers and that fit (art, design, fonts) |
| Contact e-mail (public) | `pedro.canario.92@gmail.com`, the address on the other privacy pages |

**Target age.** Each age group under 18 brings more rules, and a group under 13 brings the Families policy. The age group is not the content rating: the rating stays "for everyone". Leave **Restrict Minor Access** without a tick. The other choice is 13 and over.

## Content rating (IARC)
**Content rating > Start**: your e-mail address, category **All other app types**.

| Question | Answer |
|---|---|
| Violence, fear | No |
| Sexuality, nudity | No |
| Bad language | No |
| Drugs, alcohol, tobacco | No |
| Gambling, or a game like it | No |
| Users can talk, or see content of others in the app | No. A file goes out only when the person saves or shares it |
| Shares the place of the user | No |
| Sells digital goods | No |
| Is a web browser or a search engine | No |

A tool for letters. The text is typed by the person and stays on the phone. Expected: the lowest rating in each region (PEGI 3, ESRB Everyone).

## The proof, from the code (26 December 2026; what is stored: 27 December 2026)

| Claim | How it was checked |
|---|---|
| No request in the code | A search of `src/`, `lib/`, `engines/` and `index.html` for each way to make one (`fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, an address with http): none. `sw.js` fetches files of the same site only, and does not run in the Android app |
| No request in use | `shots.mjs` says so when the page asks another host for anything. Nine pictures, by `npm run store`: nothing |
| What is stored | The fonts of the person in `localStorage` (`src/ui/device.ts`, since 27 December 2026): name, setting, and the letters marked wrong. No database, no cookie. `remember()` in `src/main.ts` puts the same and the text into the memory of the tab (`history.state`), which ends with it. Nothing of it is sent; a copied link has the setting behind its `#`, which a browser does not send to a server. The Android app has the font file in its cache while it saves; before Android 10 a copy stays there after the share sheet, until the first save that is a day later |

Look at this again each time a library or a permission is added. It was read from the code and seen in a browser. Of the Android app the APK was read on 27 December 2026 (PL-20): it asks the phone for `INTERNET` and nothing else (a second right in it is the app's own, from androidx, and gives nothing), and has `allowBackup="false"`. It was not seen on a phone.
