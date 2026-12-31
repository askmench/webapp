# Say what an app does in an intent of its own, in words a member knows

Whenever an app is made, or what a member can do in one changes.

What each app does, in full, is said on mench.com and not in the repository: an intent for each, titled by what it is for, in the tree https://mench.com/SeeWhatEachAppDoes. The first lines of `apps/<id>.md` say its address (`layout.test.js`).

- When a change of the code makes a line of it untrue, or adds what a member can do, the intent says so the same day: edit it on mench.com, or lay `{ intent: 'ItsHashtag', was, now }` in `tray.js` under `changes`, and it is written with the push.
- A new app gets one laid under `intents`: `{ key, title, words, refs: ['TheApp'], after: 'TheGroupItStandsIn' }`. Say what it shows, what one can do in it, who may, and what it keeps, a line for each: no name of a file, of a table or of a function.
- An entity that would make the intent act (a task, one to start, a loop, a skill, a domain, an AI model, a command to one) is written in braces with its sign, `{@todo}`: its handle of the day, and no reference.

#SayWhatAnAppDoesInAnIntent @Skills @MENCH @Marketplace
