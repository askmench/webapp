# A branch begun before everything on Mench was called an interaction

What Mench is, in full: https://mench.com/about

On 29 December 2026, at 8:35 pm in Vancouver, chains became interactions: in the database (`mench.interactions`, and `replaces` for `voids`), in the
addresses the page asks, and in nearly every line of the code (`18c4c372` on `main`). `tointeractions.js` brings a branch begun before that onto today's `main`.

```bash
git fetch origin main interactions-for-branches
git rebase 78073b63                      # the last commit before the change: your own work stands on it, in the older words
npm install
mkdir -p /tmp/interactions && git archive origin/interactions-for-branches | tar -x -C /tmp/interactions
node /tmp/interactions/tointeractions.js # half a minute
```

It says `78073b63` in the new words, and your branch too. What is different between the two is your own work: that becomes one commit on today's
`main`, on a new branch named as yours with `-interactions` behind it. Your own branch is left as it is. Where `main` has changed the same line
since, git asks you to choose, as in any cherry-pick.

Then read your own diff once, for two things the script leaves to you:

- **A text of the site or of `tray.js`** that says one of the older words stays as you typed it. Say Mench, an interaction, a removal or archived.
- **What the script made of "void"** in your comments: it takes the place of another (`replaces`), or it takes it away (a removal).

And check it: `npm test && node tools/words.js && npm run types`. `layout.test.js` names every line that still has an older word.

To be deleted once every such branch is on `main`.
