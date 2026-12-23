# A branch written before "space"

A team is called a space since 22 December 2026, on the ledger, on every screen and in the code (`f09f861` on `main`).
A branch that was begun before it still says team, project or workspace. `tospaces.js` changes it the same way `main` was
changed, so that only the branch's own work is left between the two. What Mench is, in full: https://mench.com/about

In a checkout of the branch, with everything committed:

```bash
git fetch origin main spaces-for-branches
git rebase 93b7b7e                                          # the last commit before the change
mkdir -p /tmp/spaces && git archive origin/spaces-for-branches | tar -x -C /tmp/spaces
node /tmp/spaces/tospaces.js .                              # changes the files where they lie
git add -A && git commit -m "in the new words"
git reset --soft f09f861 && git commit                      # the branch's own work, as one commit on the changed main
git rebase origin/main
npm test && node tools/words.js && npm run types
```

- A line that begins with `MISSED` names a passage of `main` your branch had changed: look at it by hand.
- Read your own diff for a team that is none of Mench's: "your team" in everyday words, the team users of a booking system,
  another company's teams, projects and workspaces, AI Team. The script knows those that were on `main`, not yours.
- A skill in `tray.js` fills in `{{space}}` now, and `skill('…', { space })` gives it.
- The handles sources were born with stay as they are in the code: `Workspaces`, `workspace`, `SubTeam`, `OnlyThisTeam`.

This branch can be deleted once every branch from before 22 December has gone to `main`.
