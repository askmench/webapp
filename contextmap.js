'use strict';
// Context management, as one thing on the ledger (Shervin, 15 December 2026).
//
// 8:59 am: "Mench becomes an ultimate middle app that can coordinate and manage context in the best possible way ...
// establish Mench as the ultimate kind of AI coordinator, an AI manager, an AI context distributor". He then chose twelve
// of twenty ideas, in two forms answered before 10:00 am.
// 10:02 am: "All these features within context management should be added to the About page under the Context section and
// collectively referenced to communicate with the whole world how Mench helps everyone better manage their context with
// all the top AI models they choose to engage with. Make sure to use the Mench protocol throughout consistently."
//
// On the ledger:
//
//     @ContextManagement  ->  a stage, num 1 .. 5        Build, Assemble, Run, Test, Share, in that order
//     a stage             ->  a feature, num 1 .. n       a user: one the ledger had already (AI Memory, My Data, Auto),
//                                                         or one of the twelve chosen, written here
//     @ContextBeingBuilt  ->  a feature                   it is not live yet. Taken off this list the day it ships
//
// So a feature is a user, a stage is the list of its features, and the whole is one user that references them all.
// Nothing on the About page names a feature: the page reads this list, and what is live is what is not under
// @ContextBeingBuilt. A feature renamed, moved to another stage or added on the ledger follows on the page.
const born = require('./born');
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');

const INCLUDE = 4230, N = Number;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const HEAD = 'ContextManagement', BUILDING = 'ContextBeingBuilt';

module.exports = ({ q }) => {
  // the whole of it, read from the ledger: { handle, name, cover, about, building: {handle, name}, stages: [{ ..., items: [{ ..., building }] }] }
  const read = () => made('the map of context', async () => {
    const ids = await born.idsOf(q, [HEAD, BUILDING]), head = N(ids[HEAD.toLowerCase()]) || 0, hold = N(ids[BUILDING.toLowerCase()]) || 0;
    if (!head) return null;
    const one = async id => (await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = $1`, [id]))[0];
    const under = id => q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [id, INCLUDE]);
    const shape = r => ({ handle: r.handle, name: r.name, cover: r.cover, about: r.about });
    const h = await one(head), b = hold ? await one(hold) : null, waits = new Set(hold ? (await under(hold)).map(r => N(r.id)) : []);
    const stages = [];
    for (const s of await under(head)) stages.push({ ...shape(s), items: (await under(N(s.id))).map(r => ({ ...shape(r), building: waits.has(N(r.id)) })) });
    return { ...shape(h), building: b ? shape(b) : null, stages };
  });
  return { HEAD, BUILDING, read };
};
