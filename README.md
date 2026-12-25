# A branch begun before intents and entities

What Mench is, in full: https://mench.com/about

On 24 December 2026, at 6:02 pm in Vancouver, notes became intents and sources entities: on the ledger, in the database, in the API and in
nearly every line of the code (`f7f4139` on `main`, with what followed). `tointents.js` brings a branch begun before that onto today's `main`.

```bash
git fetch origin main intents-for-branches
git rebase aa306ed                       # the last commit before the change: your own work stands on it, in the older words
npm install
mkdir -p /tmp/intents && git archive origin/intents-for-branches | tar -x -C /tmp/intents
node /tmp/intents/tointents.js           # a quarter of a minute
```

It says `aa306ed` in the new words, and your branch too. What is different between the two is your own work: that becomes one commit on today's
`main`, on a new branch named as yours with `-intents` behind it. Your own branch is left as it is. Where `main` has changed the same line
since, git asks you to choose, as in any cherry-pick.

Then read your own diff once, for two things the script leaves to you:

- **A name of your own that says `note`, `notes`, `source` or `sources`** in a new file stays as you typed it, since it may mean something else
  (a note on a booking). Where it is an intent or an entity, say so.
- **A sentence that is plain without the word.** The button says New, and a menu says Delete: see "What Mench calls a thing" in AGENTS.md.

And check it: `npm test && node tools/words.js && npm run types`.

To be deleted once every such branch is on `main`.
