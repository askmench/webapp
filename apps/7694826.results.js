// App 7694826 on mench.com: Agents (@CustomAgents). What came of each agent, for whoever thinks of adopting it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. It is counted of what Mench holds anyway, of everybody together and of the last days (@DaysOfWhatCameOfAnAgent), and only the numbers are told, never whose they are:

     answers, people   what was answered as the agent, and for how many people
     decided, kept     of what it proposed to do, how much somebody decided, and how much of that they let it do. What is approved is done as it was written, so this is how often what it wrote went out unchanged
     tasks             the tasks it was given and finished (apps/3897375.agents.js)
     goals, reached    the goals that name it, whoever set them, and how many of them are finished (apps/9884069.js)

   How many adopted it stands with them on its page (apps/7694826.parts.js, held), and Marketplace puts its agents in an order by any of these (@AgentsOrder). */
const mench = require('../interactions'), { made } = require('../memory'), { idsOf } = require('../born');
const { SAID } = require('./3895805.tally'), { STANDS } = require('./5699954.kept'), { LISTED_INTENT: LISTED, ENTITY_INCLUDE: WORK, MENTION } = require('../ids');
const N = Number, MOST = require('../numbers')({ days: 'DaysOfWhatCameOfAnAgent', few: 'DecisionsBeforeAShareIsSaid' }), NONE = Object.freeze({ answers: 0, people: 0, decided: 0, kept: 0, tasks: 0, goals: 0, reached: 0 });

/** How many of a hundred went ahead as they were written, or undefined where too few were decided to say. Pure @param {{ decided: number, kept: number }} r @param {number} [few] */
const shareOf = (r, few = MOST.few) => (r && r.decided >= few ? Math.round(r.kept / r.decided * 100) : undefined);

/* q   the database;  every()   the numbers of all agents;  states(ids)   how these tasks stand: Map(id → { state }) */
module.exports = ({ q, every, states = async () => new Map() }) => {
  const all = () => made('what came of each agent', async () => {
    const ids = (await every()).map(N).sort((a, b) => a - b), out = new Map(ids.map(id => [id, { ...NONE }])); if (!ids.length) return out; const at = await idsOf(q, ['PMSActions', 'ActionStands', 'Goals', 'todo']);
    // (its answers: what they name it in, and what is read beside them)
    const names = { intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, answers = beside => ({ ...names, entity_in: ids, value: SAID.all('agent'), with: { c: 'intent_in', ...beside }, if: 'c.time > now() - make_interval(days => :days)', given: { days: MOST.days } });
    for (const r of await mench.links(q, { ...answers({ 'l2?': { ...names, on: { intent_in: 'intent_in' }, entity_in: mench.SOME, value: SAID.all('asked', 'shared') } }), by: '1' }, 'l.entity_in AS agent, count(DISTINCT l.intent_in)::int AS answers, count(DISTINCT l2.entity_in)::int AS people')) Object.assign(out.get(N(r.agent)), { answers: N(r.answers), people: N(r.people) });
    // what its member said first of each thing it proposed: a yes, or that it was done at once, or a no
    if (at.pmsactions && at.actionstands) for (const r of await mench.links(q, answers({ l2: { on: { intent_in: 'intent_in' }, entity_type: LISTED, entity_out: N(at.pmsactions) }, l3: { on: { intent_in: 'intent_in', entity_in: 'l2.entity_in', num: 'l2.num' }, entity_type: LISTED, entity_out: N(at.actionstands) } }),
      `DISTINCT ON (l.entity_in, l2.id) l.entity_in AS agent, ${STANDS.at('l3.value', 'declined')} AS no`, 'l.entity_in, l2.id, l3.id')) { const x = out.get(N(r.agent)); x.decided++; if (r.no === false) x.kept++; }
    // the tasks it has, and the goals that name it, each with how it stands
    const tasks = at.todo ? await mench.links(q, { entity_type: WORK, entity_in: ids, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.entity_in AS agent, l.intent_in AS id') : [], goals = at.goals ? await mench.links(q, { entity_type: MENTION, entity_in: ids, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE,
      if: `coalesce(l.value, '') = '' AND EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = l.intent_in AND g.entity_in = :goals AND g.entity_type = ${MENTION} AND g.entity_out IS NULL AND g.intent_out IS NULL AND coalesce(g.value, '') = '' OFFSET 0)`, given: { goals: N(at.goals) } }, 'DISTINCT l.entity_in AS agent, l.intent_in AS id') : [], how = await states([...new Set([...tasks, ...goals].map(r => N(r.id)))]), done = r => (how.get(N(r.id)) || {}).state === 'Finished';
    for (const r of tasks) if (done(r)) out.get(N(r.agent)).tasks++; for (const r of goals) { const x = out.get(N(r.agent)); x.goals++; if (done(r)) x.reached++; } return out;
  }, { of: [], behind: true });
  /** What came of one agent @param {number} id */
  const of = async id => (await all()).get(N(id)) || NONE;
  return { all, of };
};
Object.assign(module.exports, { shareOf, NONE });
