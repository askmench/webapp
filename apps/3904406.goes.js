// App 3904406 on mench.com: Loops (@Loops). For which space a loop does its work, and whom it gives the tasks it makes. What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that makes tasks says on lines of its own which space it is for (`;@Homes`, one its writer runs) and whom they are given to (`+@Bo`, a member each). One that names no space is for what its writer brought in themselves. */
const mench = require('../interactions'), given = require('../given'), spaces = require('../spaces');
const Sx = require('../say');
const N = Number;
/** { space: 0 where it names none, to: the members it gives its tasks to } or { not: why nothing can be done }. `refs`: the entities the loop references; `accounts(ids)`: those among them that are members
 *  @param {Mench.Query} q @param {any} me @param {{ intent: number }} loop @param {any[]} refs @param {(ids: number[]) => Promise<Set<number>>} accounts */
async function goes(q, me, loop, refs, accounts) {
  const p = await spaces.now(), named = refs.map(N).filter(id => p.byId.has(id)), runs = spaces.stand(p, N(me.id)).runs, space = named.find(id => runs.has(id)) || 0;
  if (named.length && !space) return { space: 0, to: [], not: Sx('SayIsNotASpaceYouRun5gkf', "@{} is not {a space} you run", p.byId.get(named[0]).handle) };
  const to = (await mench.links(q, { intent_in: loop.intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'DISTINCT l.entity_in')).map(l => N(l.entity_in)), some = await accounts(to);
  return { space, to: to.filter(id => some.has(id)), not: '' };
}
module.exports = goes;
