# Mench on a phone

The native apps of Mench for iPhone (Swift) and Android (Kotlin): one mother app in each language, and the app of each site made of it from what Mench says of that site.

What Mench is, in full: https://mench.com/about

This branch stands by itself: nothing of it is part of the website, whose code is on `main`. It is open under Apache-2.0 (`LICENSE`), so that anybody can offer an app made of it in a store. The website's code is under AGPL-3.0.

## What an app is

- **It holds a copy of Mench and nothing else**: a few intents and entities with the links between them, as rows of their own, and what was done on the phone and is still to be sent, each as the interaction it will be. The copy can be thrown away and made again.
- **Everything on its screens comes from Mench**: the apps in its menu and their order (the App Menu in Website Settings), the names, the pictures, the colors, every word it says, and the numbers it goes by, such as for how many days it shows its copy without a signal.
- **What somebody does on it holds at once**, with a signal or without, and is written on Mench as them as soon as the site is reached.

It speaks to its site alone, through the addresses that are said in `apps/3901682.phone.js` and explained in `apps/3901682.md` on `main`.

## Where things are

| Path | What is there |
|---|---|
| `iphone/app/`, `android/app/src/main/kotlin/` | The mother app in each language, file by file the same. `Mench` is what is read out of the copy, `Markdown` how the words of an intent are read (as `page/markdown.js` on `main` reads them), `Store` keeps the copy, `Site` speaks to the site, `Phone` is the app as it stands, `Look` how it looks, `Camera` and `Reminders` what they say. **A part of the app that is an app on Mench is named by its number**: `3897375` Tasks, `7929278` Operations, `3541686` Messages, `44172` Slide. **Every other app in the menu is a page the site makes** (`Pages`, and `apps/3901682.pages.js` on `main`), one that an intent says among them, so that another one shows without a newer version in the stores. What is changed in one language is changed in the other |
| `apps/<name>/` | The app of one site: `app.json` (its address, its name under the icon, its name in the stores, the colors its pictures in the stores stand on), `logo.svg` with what `tools/kit.sh` draws from it (the genie of Talk To Genie is the one of Noto Emoji, by Google, under Apache-2.0), and what `GET /api/phone/site` of that site answered: `site.json` and `words.json`. The app reads these anew from the site; they are what it shows before it has reached it. `store.json` is what the pictures of the stores say, as the store page of the app has it on Mench. There are three: Superhost Management's, Talk To Genie's, and Mench's own, which opens on Slide and needs no account |
| `shared/` | What both languages use: the free icons of Font Awesome |
| `trial/` | A stand-in for a site, with a made-up project. Nobody and no place in it is real |
| `tools/` | `iphone.sh` and `android.sh` build the app and walk through a whole day on it, `kit.sh` draws an icon in all its sizes, `seen.sh` puts the screens of a walk into the log, `frame.js` draws the pictures of the stores, `stores.js` makes the folders both stores are filled from |

## How it is tried

Every push to this branch builds both apps on GitHub's machines and walks through them there, four times (`.github/workflows/apps.yml`). The first is a day of somebody who cleans homes: signing in, a cleaning with its steps, photos and a report, the same without a signal, a message, something the site does not take, a free task that is taken, a reminder that rings with the app closed, the widget, the dark side, asking to be erased, and signing out. The second: what there is for whoever has no account, a new task, what guests write and what is answered, the pages of other apps, and a menu longer than the bar. The third: a list that waits for a yes or a no of each of its steps, the day's homes in their order, Genie, a report made from a task, an app that an intent says, and the look of a company. The fourth is Mench's own app: Slide, a tree that is gone through with no account, following, blocking and reporting. A commit whose message has the line `Only the walk: aDay, menchsOwn` is tried on those alone. The screens stand in the log of each job. What is read out of the copy has tests of its own: `iphone/tests/` and `android/app/src/test/`.

On a computer with Xcode: `tools/iphone.sh`, or `tools/iphone.sh apps/superhost`. With the Android tools: `node trial/site.js 8787`, then in `android/` `gradle assembleDebug`, or `gradle assembleRelease -Pkit=../apps/superhost`.

## An app for another site

1. Its site gets an App Menu on Mench: Website Settings, App Menu. A phone shows of it what is made for phones.
2. A folder in `apps/` with `app.json` and `logo.svg`, then `tools/kit.sh apps/<name>`, and the two files of `GET /api/phone/site`.
3. What the stores say of it is an intent on Mench that references Store Page (`@StorePage`) and its site on one line (`apps/3901682.stores.js` on `main`): its subtitle, its keywords, its description, what is new, and its pictures. The walk `forTheStores` takes the screens, in the log as `store-<name>-<phone>-<number>.jpeg`, and `tools/frame.js` draws the pictures of them. An administrator reads all of it and says yes to it there. Then `node tools/stores.js apps/<name> made/stores/<name>` makes the folders that fastlane fills both stores from. What waits for a yes goes nowhere.
4. Once it is in a store, the site says so on Mench, in App on iPhone and App on Android, and its links open the app.
