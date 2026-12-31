# For a branch begun before 30 December 2026, 10:30 pm

Four columns of `mench.interactions` name an entity, and say so in their names, in the database and in every SQL text of the code: `domain`, `creator`, `type` and `app` are `entity_domain`, `entity_creator`, `entity_type` and `entity_app`. So it is in the words of the code too: `mench.interactions(q, { entity_type: INCLUDE }, 'c.entity_creator')`. The three tables of what is active keep their `type` and `creator`, and `mench.write` and `mench.append` are called as before.

Work that is not pushed yet, on a branch that still says the older names:

```
git fetch origin main '+refs/heads/entity-columns-for-branches:refs/remotes/origin/entity-columns-for-branches'
mkdir -p /tmp/columns && git archive origin/entity-columns-for-branches | tar -x -C /tmp/columns
node /tmp/columns/onmain.js        # in the repository, with everything committed and npm install done
```

It puts your own work, in the names of today, on a branch of its own on top of today's main, and leaves your branch as it is. It also knows the names the three tables got the same evening. Work that is only begun: `ACORN=$PWD/node_modules/acorn node /tmp/columns/tocolumns.js .` says the names in the files of the folder you are in; run twice, it changes nothing the second time. A piece of a question whose table stands somewhere else it leaves as it is: `npm test` and the database say where one is left.

What Mench is, in full: https://mench.com/about
