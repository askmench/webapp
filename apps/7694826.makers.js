// App 7694826 on mench.com: Agents (@CustomAgents). Who makes an agent together.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever made an agent is its first maker. A maker names another, who is placed under the agent as whoever runs a project is placed under that (spaces.js, ROLE). From then on they share the work: each changes what the agent is and whatever
   guides it that one of them wrote, says yes or no to what others propose for it (apps/7775451.offers.js), and names another. Whoever was named can leave. With whom the agent is shared, what it may spend, which AI model answers as it and that
   it is no more stay with whoever made it.

   A name counts where a maker wrote it, or whoever runs Mench, of an agent everybody may ask: so nobody makes themselves one. What a maker wrote of the agent is the agent's, and stays so once they have left, as it stood that day: what they make of it afterwards is theirs alone. */
const mench = require('../interactions'), { made } = require('../memory'), together = require('../together'), { ROLE } = require('../spaces');
const Sx = require('../say');
const { INCLUDE, MENTION } = require('../ids');
const N = Number, EVER = 9e15, MOST = require('../numbers')({ makers: 'MakersOfAnAgent' });

/** From when to when each made an agent, whoever made it first for good: [{ who, from, until }]. rows: what was ever said of who makes it, in its order: [{ id, who, by, ended: the interaction that took it back, or 0 }]; ours: whoever runs Mench, where
    everybody may ask it. Pure @param {number} first @param {any[]} rows @param {Set<number>} [ours] */
function spansOf(first, rows, ours = new Set()) {
  const out = [{ who: first, from: 0, until: EVER }];
  for (const r of rows) if (r.who !== first && (ours.has(r.by) || out.some(s => s.who === r.by && s.from < r.id && r.id <= s.until))) out.push({ who: r.who, from: r.id, until: r.ended || EVER });
  return out;
}

/* q, pool        the database;  every()   the numbers of all agents;  open()   those everybody may ask, a Set;  ours()   whoever runs Mench, and the site itself: [ids];  kinds()   what makes an intent a goal, a rule, a skill or a loop (apps/7723776.guides.js)
   real(ids)      which of these are members: a Set;  away(me)   whom this member blocked or muted, and who did them: a Set
   told(id, agent, me)   somebody was named a maker */
module.exports = ({ q, pool, every, open = async () => new Set(), ours = async () => [], kinds = async () => ({}), real = async ids => new Set(ids), away = async () => new Set(), told = () => {}, Say, Refuse }) => {
  // the agents that somebody besides whoever made them makes, or once did: Map(its number → its spans)
  const all = () => made('who makes the agents that several people make', async () => {
    const ids = (await every()).map(N).sort((a, b) => a - b), by = new Map(); if (!ids.length) return by;
    for (const r of await mench.interactions(q, { entity_type: INCLUDE, entity_in: ids, entity_out: mench.SOME, alone: true, value: ROLE.all('admin') }, 'c.id, c.entity_in AS agent, c.entity_out AS who, c.entity_creator AS by, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS ended', 'c.id'))
      by.set(N(r.agent), [...(by.get(N(r.agent)) || []), { id: N(r.id), who: N(r.who), by: N(r.by), ended: N(r.ended) || 0 }]);
    const at = by.size ? await open() : new Set(), us = new Set(by.size ? (await ours()).map(N) : []), first = new Map((by.size ? await mench.entities(q, { id: [...by.keys()] }, 'id, entity_creator AS creator') : []).map(u => [N(u.id), N(u.creator)]));
    return new Map([...by].filter(([id]) => first.has(id)).map(([id, rows]) => [id, spansOf(first.get(id), rows, at.has(id) ? us : undefined)]));
  }, { of: m => [...m.keys()] });
  /** Who makes it today, whoever made it first: [ids] @param {number} id @param {number} first */
  const now = async (id, first) => { const s = (await all()).get(N(id)); return s ? [...new Set(s.filter(x => x.until === EVER).map(x => x.who))] : [N(first)].filter(Boolean); };
  /** Whoever wrote for it besides whoever made it, each with the last interaction of theirs that is the agent's: Map(who → until) @param {number} id @returns {Promise<Map<number, number>>} */
  const wrote = async id => { const out = new Map(); for (const x of ((await all()).get(N(id)) || []).slice(1)) out.set(x.who, Math.max(out.get(x.who) || 0, x.until)); return out; };
  /** Whether this member makes that agent with whoever made it @param {any} me @param {number} id */
  const makes = async (me, id) => !!me && ((await all()).get(N(id)) || []).some(x => x.who === N(me.id) && x.until === EVER);
  /** The agents a member makes that somebody else made: [ids] @param {any} me */
  const with$ = async me => (me ? [...await all()].filter(([, s]) => s[0].who !== N(me.id) && s.some(x => x.who === N(me.id) && x.until === EVER)).map(([id]) => id) : []);
  /** Whether an intent is part of an agent this member makes, and one of its makers wrote it: then they may change it. `run` asks the database @param {any} run @param {any} me @param {{ id: any, creator: any } | null} intent */
  async function part(run, me, intent) {
    const mine = me && intent ? [...await all()].filter(([, s]) => s.some(x => x.who === N(me.id) && x.until === EVER)) : []; if (!mine.length) return false; const at$ = await open(), us = new Set((await ours()).map(N)), by = N(intent.creator); for (let i = mine.length - 1; i >= 0; i--) if (!mine[i][1].some(x => x.who === by) && !(at$.has(mine[i][0]) && us.has(by))) mine.splice(i, 1); if (!mine.length) return false;
    const k = Object.values(await kinds()).flat(), ids = mine.map(([id]) => id), at = (await mench.links(run, { entity_type: MENTION, intent_in: N(intent.id), entity_in: [...ids, ...k], entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'l.entity_in')).map(l => N(l.entity_in));
    return at.some(id => ids.includes(id)) && at.some(id => k.includes(id));
  }
  /** One more maker, or one who is none from now on: how many interactions that took @param {any} site @param {any} me @param {{ id: number, makerId: number, name: string, handle: string }} agent @param {string} handle @param {boolean} on */
  async function name(site, me, agent, handle, on) {
    const list = await now(agent.id, agent.makerId); if (!list.includes(N(me.id)) && !((await open()).has(N(agent.id)) && (await ours()).map(N).includes(N(me.id)))) throw new Refuse(Sx('SayOnlyWhoeverMakesTheAgentSaysWhoElseDoes', "Only whoever makes the {agent} says who else does"));
    const [u] = await mench.entities(q, { named: String(handle || '').replace(/^@/, '').trim() }, 'id, handle'), id = u ? N(u.id) : 0; if (!id) throw new Say(Sx('SayThereIsNobodyByThatHandle', "There is nobody by that handle"));
    if (on ? list.includes(id) : !list.includes(id)) return 0;
    if (on) {
      if (!(await real([id])).has(id)) throw new Say(Sx('SayChooseAMember', "Choose {a member}")); if ((await away(me)).has(id)) throw new Say(Sx('SayYouCannotNameOneOfYouHasMutedOrBlockedTheOth1q6l', "You cannot name @{}: one of you has muted or blocked the other", u.handle));
      if (list.length >= MOST.makers) throw new Say(Sx('SayAnAgentHasMakersAtTheMost7h52', "{An agent} has {} makers at the most", MOST.makers));
      await together(pool, run => mench.write(run, site.id, N(me.id), INCLUDE, { entity_in: N(agent.id), entity_out: id, value: ROLE.admin })); told(id, agent, me); return 1;
    }
    if (id === list[0]) throw new Say(Sx('SayWhoeverMadeItStaysItsMaker', "Whoever made it stays its maker"));
    return together(pool, async run => mench.takeBack(run, site.id, N(me.id), (await mench.links(run, { entity_type: INCLUDE, entity_in: N(agent.id), entity_out: id, alone: true, value: ROLE.all('admin') }, 'l.id')).map(l => N(l.id))));
  }
  return { now, wrote, makes, with: with$, part, name };
};
Object.assign(module.exports, { spansOf, EVER });
