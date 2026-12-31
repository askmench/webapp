# Read what Mench holds and write on it in the same few words, wherever the code does either

Whenever a file asks the database or writes to it.

`const mench = require('./interactions')`, whose first lines list all of them:

`const [u] = await mench.entities(q, { named: handle }, 'id, handle, creator');` finds one by its handle, capitals aside.
`const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, type: INCLUDE, alone: true }, 'u.id, u.name, l.value', UNDER('l'), 200);` gives what stands under a list.
`const id = await mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: u.id, replaces: had && had.id });` writes one. A change names the interaction it takes the place of.
`await mench.takeBack(run, site.id, me.id, rows.map(r => r.id));` takes several back at once.
`await mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: field, entity_out: u.id, value }, …]);` says several facts as they are from now on, each a link of its own: what stands already is left alone, what differs takes its place, and one with `off: true` is taken back.

- A rule of another module stands under `if`, and names its values by name: `if: GRANTED('p', ':me', me.id), given: { me: me.id }`. The last is who reads, by their number: whom they stand with is worked out once for a request that reads (`ready` in `spaces.js`), and the question takes it from there.
- What joins tables by more than what a link names, adds up over several, or walks a tree stays in SQL. `node tools/interactions.js --rest` lists each, and why.
- `node tools/interactions.js` finds what is written out and need not be, and `interactions.test.js` fails where there is one. `--write` says it anew by itself. After a merge that met another change in a question, keep your side of it and run that.
- A test that stands in for the database reads both forms with `tools/standin.js`: `links.filter(fits(sql, args))`, `writes(sql, args, c => …)`.

#ReadAndWriteMenchInTheSameWords @Skills @MENCH @OpenSource
