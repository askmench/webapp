# For a branch begun before 30 December 2026, 9 pm

The three tables of what is active got their names: `mench.entities`, `mench.intents` and `mench.links` are `mench.active_entities`, `mench.active_intents` and `mench.active_links`, in the database and in every SQL text of the code. `mench.interactions` stays. The words of the code stay too: `mench.entities(q, …)`, `mench.intents(…)`, `mench.links(…)`.

Work that is not pushed yet, on a branch that still says the older names:

```
git fetch origin main active-tables-for-branches
mkdir -p /tmp/active && git archive origin/active-tables-for-branches | tar -x -C /tmp/active
node /tmp/active/onmain.js        # in the repository, with everything committed and npm install done
```

It puts your own work, in the names of today, on a branch of its own on top of today's main, and leaves your branch as it is. Work that is only begun: `node /tmp/active/toactive.js .` says the names in the files of the folder you are in; run twice, it changes nothing the second time.

What Mench is, in full: https://mench.com/about
