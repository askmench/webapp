# For a branch begun before 31 December 2026, in the evening

A column that names an entity begins with `entity_`, in all four tables of Mench, in every SQL text of the code and in the words of the code.

- `mench.interactions`: `entity_domain`, `entity_creator`, `entity_type`, `entity_app` (since 30 December).
- `mench.active_links`: `entity_type`, `entity_creator`; `mench.active_intents` and `mench.active_entities`: `entity_creator` (since 31 December). They were `type` and `creator`.
- So `mench.links(q, { entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'l.entity_out, l.entity_creator AS creator')`. A result keeps the short name the code reads.
- `mench.write`, `mench.writeAll` and `mench.append` are called as before: `{ type, entity_in, … }`.

Work that is not pushed yet, on a branch that still says the older names:

```
git fetch origin main '+refs/heads/entity-columns-for-branches:refs/remotes/origin/entity-columns-for-branches'
rm -rf /tmp/columns && mkdir -p /tmp/columns && git archive origin/entity-columns-for-branches | tar -x -C /tmp/columns
node /tmp/columns/onmain.js        # in the repository, with everything committed and npm install done
```

It puts your own work, in the names of today, on a branch of its own on top of today's main, and leaves your branch as it is. It also knows the names the three tables got on 30 December.

Work that is only begun: `for f in toentity patterns "lists"; do ACORN=$PWD/node_modules/acorn node /tmp/columns/$f.js . --write; done` says the names in the files of the folder you are in; run twice, it changes nothing the second time.

What it cannot see is said by `npm test` (`interactions.test.js` names each short name that is left beside a table, and the tests that write on a database name the rest). By hand, as a rule: conditions kept in a variable and spread into a question later (`const at = { type: LISTED, … }`), and a question inside another whose rows are asked for by the longer name outside.

What Mench is, in full: https://mench.com/about
