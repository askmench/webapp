# Read what Mench holds and write on it in the same few words, wherever the code does either

Whenever a file asks the database or writes to it.

`const mench = require('./interactions')`, whose first lines list all of them:

`const [u] = await mench.entities(q, { named: handle }, 'id, handle, entity_creator');` finds one by its handle, capitals aside.
`const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, 'u.id, u.name, l.value', UNDER('l'), 200);` gives what stands under a list.
`const rows = await mench.links(q, { with: { l2: { on: { intent_in: 'intent_in' }, entity_type: MENTION, entity_in: field } }, entity_in: list, entity_type: MENTION }, 'l.intent_in AS id, l2.value');` reads two lines of the same intents beside each other: `on` says which column of the one is which of the other, and the rest holds of that one.
`const id = await mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: u.id, replaces: had && had.id });` writes one. A change names the interaction it takes the place of.
`await mench.takeBack(run, site.id, me.id, rows.map(r => r.id));` takes several back at once.
`await mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: field, entity_out: u.id, value }, …]);` says several facts as they are from now on, each a link of its own: what stands already is left alone, what differs takes its place, and one with `off: true` is taken back.

- A rule of another module stands under `if`, and names its values by name: `if: GRANTED('p', ':me', me.id), given: { me: me.id }`. The last is who reads, by their number: whom they stand with is worked out once for a request that reads (`ready` in `spaces.js`), and the question takes it from there.
- Under `newest` stands how many of a table alone are taken before anything is read beside them: `{ entity_in: lists, newest: { most: 5, each: 'entity_in' } }` takes the five newest of each list. Several questions of one shape are asked at once by `mench.several`, and `mench.counts` gives numbers of one moment.
- What walks a tree, or asks something of what another question found, stays in SQL. `node tools/interactions.js --rest` lists each, and why.
- `node tools/interactions.js` finds what is written out and need not be, and `interactions.test.js` fails where there is one. `--write` says it anew by itself. After a merge that met another change in a question, keep your side of it and run that.
- A test that stands in for the database reads both forms with `tools/standin.js`: `links.filter(fits(sql, args))`, `writes(sql, args, c => …)`.

#ReadAndWriteMenchInTheSameWords @Skills @MENCH @OpenSource
