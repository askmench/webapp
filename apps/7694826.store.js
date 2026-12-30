// App 7694826 on mench.com: Agents (@CustomAgents). The agents everybody may ask: which there are, and what each is linked to.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that stands in one of the groups under @AgentGroups is everybody's: whoever is signed in writes to it in Messages, or names it in an intent, and it answers with an AI model of theirs, as that member and with no more
   than they may open. Nothing but Mench says what it is:

     the agent      an entity: its name, its picture and what it is for
     its group      the entity it stands under, which stands under @AgentGroups. The first of a group leads it
     its intents    as many as it needs. Each references the agent and @Skill, each on a line of its own with nothing behind it, and says one part of how it works. What such an intent names is what the agent works with, and the line
                    that names it says what for: "@Reservations who arrives and who leaves". So an app is named, another agent, an entity of any kind; and an intent it leads to (#Hashtag) is a skill the agent has as well
     what to ask    each line of them that references @YouCouldAsk is a question somebody could begin with ("@YouCouldAsk Who arrives today?"): its page and a conversation with it offer them
     a loop         one of those intents that says when it would run, in plain words that start nothing: "@Loops 0 15 * * *" with a sign in it that keeps it from being a reference. A member starts it for themselves, with one press

   The same links lead back: from an app to the agents that work with it, from an agent to whoever asks it. What an agent may open is read from them and from nothing else (`reach`), so whoever wants it to work with one thing more
   writes that into an intent of its own. A member's own intent that references it so holds for that member alone.

   Whose words are its own: whoever runs Mench, the site itself and whoever made the entity (`makers`). What anybody else writes to it asks it something. */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { UNDER, LEADS } = require('../listorder');
const Sx = require('../say');
const { INCLUDE, MENTION, NEXT } = require('../ids');
const N = Number, LIST = 'AgentGroups', KINDS = ['Skill', 'Skills'], ASK = 'YouCouldAsk', SOON = 20000;

/* q         asks the database
   makers    whose words are an agent's own, besides whoever made it: [ids];  LIMITS: the types of link that keep an intent to some */
module.exports = ({ q, makers = async () => [], LIMITS = [], now = Date.now }) => {
  // The groups, in Mench's order, and the agents in each, in theirs: { groups: [{ id, handle, name, cover, about }], of: Map(an agent's id → it) }. Read from memory
  const held = () => made('the agents everybody may ask, in their groups', async () => {
    const root = N(await born.idOf(q, LIST)) || 0, under = async (of, more = '') => (of.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: of, type: INCLUDE, alone: true }, `l.entity_in AS at, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about${more}`, UNDER('l')) : []);
    const groups = (root ? await under([root]) : []).map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about })), of = new Map(), rows = await under(groups.map(g => g.id), `, u.creator, (SELECT w.handle FROM mench.entities w WHERE w.id = u.creator) AS maker`);
    for (const g of groups) { const its = rows.filter(r => N(r.at) === g.id && !of.has(N(r.id))); its.forEach((r, i) => of.set(N(r.id), { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: r.maker || '', makerId: N(r.creator), group: g.id, first: !i, store: true })); }
    return { groups, of };
  });
  const kinds = async () => { const at = await born.idsOf(q, KINDS); return KINDS.map(h => N(at[h.toLowerCase()])).filter(Boolean); };
  // a link by which an intent references an entity by itself, with nothing behind it
  const PLAIN = a => `${a}.type = ${MENTION} AND ${a}.intent_in IS NOT NULL AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL AND coalesce(${a}.value, '') = ''`;
  const ALONE = a => `${a}.entity_in IS NOT NULL AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;

  /* What the intents of these agents are, name and lead to: Map(an agent's id → { own: [the ids of its intents, the oldest first], names: [{ id: an entity, says: what for }], skills: [the ids of the intents they lead to],
     asks: [what somebody could ask it] }).
     Theirs are what `by` wrote, for everybody to read; with `me`, what that member wrote of the agent for themselves too */
  async function linked(agents, { me = 0 } = {}) {
    const out = new Map(agents.map(a => [a.id, { own: [], names: [], skills: [], asks: [] }])); if (!agents.length) return out;
    const kind = await kinds(), ask = N(await born.idOf(q, ASK)) || 0, by = [...new Set([...(await makers()).map(N), ...agents.map(a => N(a.makerId))])].filter(Boolean), self = new Set([...kind, ...agents.length === 1 ? [agents[0].id] : []]);
    const rows = await q(`WITH own AS (SELECT DISTINCT a.entity_in AS agent, a.intent_in AS id FROM mench.links a WHERE a.entity_in = ANY($1::bigint[]) AND ${PLAIN('a')}
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = a.intent_in AND k.entity_in = ANY($2::bigint[]) AND ${PLAIN('k')} OFFSET 0)
        AND EXISTS (SELECT 1 FROM mench.intents p WHERE p.id = a.intent_in AND (p.creator = $5 OR (p.creator = ANY($3::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.intent_in = p.id AND x.type = ANY($4::bigint[]))))))
      SELECT own.agent, own.id, l.type, l.entity_in, l.intent_out, l.value FROM own LEFT JOIN mench.links l ON l.intent_in = own.id AND ((${ALONE('l')} AND NOT l.type = ANY($4::bigint[])) OR (l.type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL)) ORDER BY own.id, ${LEADS('l')}`, [agents.map(a => a.id), kind, by, LIMITS, N(me) || 0]);
    for (const r of rows) { const x = out.get(N(r.agent)); if (!x.own.includes(N(r.id))) x.own.push(N(r.id));
      if (r.intent_out) { if (!x.skills.includes(N(r.intent_out))) x.skills.push(N(r.intent_out)); continue; }
      const id = N(r.entity_in), says = String(r.value || '').trim(); if (!id || self.has(id) || id === N(r.agent)) continue; if (id === ask) { if (says && !x.asks.includes(says)) x.asks.push(says); continue; } const had = x.names.find(y => y.id === id); if (!had) x.names.push({ id, says }); else if (!had.says) had.says = says; }
    for (const x of out.values()) x.skills = x.skills.filter(id => !x.own.includes(id));
    return out;
  }
  // The same of every agent there is, for the pages that show who works with what: read again every so often, behind whoever asks
  let all = null, busy = null;
  const every = async () => { if (all && now() - all.at < SOON) return all.of; busy = busy || (async () => { const { of } = await held(), got = await linked([...of.values()]); all = { at: now(), of: got }; return got; })().finally(() => { busy = null; }); return all ? all.of : busy; };
  const forget = () => { all = null; };
  /** The agents whose intents name this entity, with what each says it uses it for: [{ ...agent, says }] @param {number} id */
  const working = async id => { const [{ of }, map] = await Promise.all([held(), every()]), out = []; for (const [a, x] of map) { const n = x.names.find(y => y.id === N(id)); if (n && of.has(a)) out.push({ ...of.get(a), says: n.says }); } return out; };
  /** How many intents each agent has that are its own: Map(id → n) */
  const counts = async () => new Map([...await every()].map(([id, x]) => [id, x.own.length]));
  // the agent somebody names, with its sign or without
  const find = async handle => { const want = String(handle || '').trim().replace(/^@/, '').toLowerCase(); return [...(await held()).of.values()].find(a => a.handle.toLowerCase() === want || a.name.toLowerCase() === want) || null; };
  // what is said of an agent in the lists: the first sentence of what it is for
  const short = a => String(a.about || '').split('\n')[0];
  return { held, linked, every, working, counts, find, short, forget, notThere: () => Sx('SayThereIsNoSuchAgent', "There is no such {agent}") };
};
module.exports.LIST = LIST;
