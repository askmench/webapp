// App 7694826 on mench.com: Agents (@CustomAgents). The agents everybody may ask: which there are, and what each is linked to.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that stands in one of the groups under @AgentGroups is everybody's: whoever is signed in writes to it in Messages, or names it in an intent, and it answers with an AI model of theirs, as that member and with no more
   than they may open. Nothing but Mench says what it is:

     the agent      an entity: its name, its picture and what it is for
     its group      the entity it stands under, which stands under @AgentGroups. The first of a group leads it
     its intents    as many as it needs. Each references the agent and @Skill, each on a line of its own with nothing behind it, and says one part of how it works. What such an intent names is what the agent works with, and the line
                    that names it says what for: "@Reservations who arrives and who leaves". So an app is named, another agent, an entity of any kind; a category of the apps, a group of agents or an industry, which names whatever stands
                    in it ("@AppsForHospitality the tools they have connected", "@CleaningAgents whatever a cleaning needs"); and an intent it leads to (#Hashtag) is a skill the agent has as well
     what to ask    each line of them that references @YouCouldAsk is a question somebody could begin with ("@YouCouldAsk Who arrives today?"): its page and a conversation with it offer them
     a loop         one of those intents that says when it would run, in plain words that start nothing: "@Loops 0 15 * * *" with a sign in it that keeps it from being a reference. A member starts it for themselves, with one press

   The same links lead back: from an app to the agents that work with it, from an agent to whoever asks it. What an agent may open is read from them and from nothing else (`reach`), so whoever wants it to work with one thing more
   writes that into an intent of its own. A member's own intent that references it so holds for that member alone.

   Whose words are its own: whoever runs Mench, the site itself and whoever made the entity (`makers`). What anybody else writes to it asks it something.
   One a member made is everybody's once somebody who may put it in a group (apps/6287.adds.js): as it stood then, with the name, the picture, the description and the intents it had. What its maker changes afterwards is theirs alone until
   it is put there again, so nobody is led by words nobody said yes to. */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { UNDER, LEADS } = require('../listorder');
const Sx = require('../say');
const { INCLUDE, MENTION, NEXT, ENTITY } = require('../ids');
const N = Number, ALWAYS = 9e15, LIST = 'AgentGroups', KINDS = ['Skill', 'Skills'], ASK = 'YouCouldAsk', SHELVES = ['ConnectorGroups', 'AppKinds', 'AppIndustries', LIST];

/* q         asks the database
   wrote(id) who wrote for an agent besides whoever made it, each with the last interaction of theirs that is its own: Map(who → until) (apps/7694826.makers.js)
   makers    whose words are an agent's own, besides whoever made it: [ids];  LIMITS: the types of link that keep an intent to some */
module.exports = ({ q, makers = async () => [], LIMITS = [], wrote = async () => new Map() }) => {
  // The groups, in Mench's order, and the agents in each, in theirs: { groups: [{ id, handle, name, cover, about }], of: Map(an agent's id → it) }. Read from memory
  const held = () => made('the agents everybody may ask, in their groups', async () => {
    const root = N(await born.idOf(q, LIST)) || 0, under = async (of, more = '') => (of.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: of, entity_type: INCLUDE, alone: true }, `l.entity_in AS at, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about${more}`, UNDER('l')) : []);
    const groups = (root ? await under([root]) : []).map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about })), of = new Map(), rows = await under(groups.map(g => g.id), `, l.id AS since, u.version, u.entity_creator AS creator, (SELECT w.handle FROM mench.active_entities w WHERE w.id = u.entity_creator) AS maker`), ours = new Set((await makers()).map(N));
    // (one a member made and changed since: as it stood when it was put there)
    for (const r of rows.filter(r => !ours.has(N(r.creator)) && N(r.version) > N(r.since))) { const [was] = await mench.interactions(q, { entity_type: ENTITY, entity_in: N(r.id), if: 'c.id <= :since', given: { since: N(r.since) } }, 'value', 'id DESC', 1), [, cover = '', name = '', ...about] = String((was || {}).value || '').split('\n'); Object.assign(r, { cover, name: name || r.handle, about: about.join('\n'), changed: true }); }
    for (const g of groups) { const its = rows.filter(r => N(r.at) === g.id && !of.has(N(r.id))); its.forEach((r, i) => of.set(N(r.id), { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: r.maker || '', makerId: N(r.creator), group: g.id, first: !i, store: true, since: ours.has(N(r.creator)) ? undefined : N(r.since), changed: r.changed })); }
    return { groups, of };
  });
  // What stands in each category of the apps, in each group of agents, and in each industry, which holds any of these and single apps: Map(its id → { apps: [ids], links: whether it is one of connectors, agents: whether it is a group of agents })
  const shelves = () => made('what stands in each category of the apps', async () => {
    const at = await born.idsOf(q, SHELVES), [links, views, trades, crews] = SHELVES.map(h => N(at[h.toLowerCase()]) || 0), under = async of => (of.length ? (await mench.links(q, { entity_in: of, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_in AS at, l.entity_out AS id')).map(r => ({ at: N(r.at), id: N(r.id) })) : []);
    const tops = await under([links, views, trades, crews].filter(Boolean)), out = new Map(); for (const t of tops) out.set(t.id, { apps: [], links: t.at === links || (out.get(t.id) || {}).links === true, agents: t.at === crews || (out.get(t.id) || {}).agents === true }); const rows = await under([...out.keys()]), trade = new Set(tops.filter(t => t.at === trades).map(t => t.id));
    for (const r of rows) if (!trade.has(r.at)) out.get(r.at).apps.push(r.id);
    for (const r of rows) if (trade.has(r.at)) { const its = out.get(r.at), held = out.get(r.id); its.apps.push(...(held ? held.apps : [r.id])); if (held && held.links) its.links = true; } return out;
  });
  /** Those of these entities that are a category, a group of agents or an industry, each with what stands in it: Map(id → { apps, links, agents }) @param {number[]} ids */
  const within = async ids => { const all = await shelves(); return new Map(ids.filter(id => all.has(N(id))).map(id => [N(id), all.get(N(id))])); };
  const kinds = async () => { const at = await born.idsOf(q, KINDS); return KINDS.map(h => N(at[h.toLowerCase()])).filter(Boolean); };
  // a link by which an intent references an entity by itself, with nothing behind it
  const PLAIN = a => `${a}.entity_type = ${MENTION} AND ${a}.intent_in IS NOT NULL AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL AND coalesce(${a}.value, '') = ''`;
  const ALONE = a => `${a}.entity_in IS NOT NULL AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;

  /* What the intents of these agents are, name and lead to: Map(an agent's id → { own: [the ids of its intents: those that lead to the others, then the others, the oldest first], names: [{ id: an entity, says: what for }],
     skills: [the ids of the intents they lead to], asks: [what somebody could ask it] }). What for is as the first of them that says it has it, so what the agent's leading intent says goes before a step of it.
     Theirs are what `by` wrote, for everybody to read, and what whoever makes the agent did, until it was put in its group; with `me`, what that member wrote of the agent for themselves too */
  async function linked(agents, { me = 0 } = {}) {
    const out = new Map(agents.map(a => [a.id, { own: [], names: [], skills: [], asks: [] }])); if (!agents.length) return out;
    const crews = (await Promise.all(agents.map(async a => [...await wrote(a.id)].map(([who, until]) => [a.id, who, until])))).flat(), kind = await kinds(), ask = N(await born.idOf(q, ASK)) || 0, by = (await makers()).map(N).filter(Boolean), self = new Set([...kind, ...agents.length === 1 ? [agents[0].id] : []]);
    const rows = await q(`WITH own AS (SELECT DISTINCT a.entity_in AS agent, a.intent_in AS id FROM unnest($1::bigint[], $6::bigint[], $7::bigint[]) AS g(agent, maker, since) JOIN mench.active_links a ON a.entity_in = g.agent WHERE ${PLAIN('a')}
        AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = a.intent_in AND k.entity_in = ANY($2::bigint[]) AND ${PLAIN('k')} OFFSET 0)
        AND EXISTS (SELECT 1 FROM mench.active_intents p WHERE p.id = a.intent_in AND (p.entity_creator = $5 OR ((p.entity_creator = ANY($3::bigint[]) OR (p.entity_creator = g.maker AND p.version <= g.since) OR EXISTS (SELECT 1 FROM unnest($8::bigint[], $9::bigint[], $10::bigint[]) AS w(agent, who, until) WHERE w.agent = g.agent AND w.who = p.entity_creator AND p.version <= least(w.until, g.since))) AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($4::bigint[]))))))
      SELECT own.agent, own.id, l.entity_type AS type, l.entity_in, l.intent_out, l.value FROM own LEFT JOIN mench.active_links l ON l.intent_in = own.id AND ((${ALONE('l')} AND NOT l.entity_type = ANY($4::bigint[])) OR (l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL)) ORDER BY EXISTS (SELECT 1 FROM own o JOIN mench.active_links n ON n.intent_in = o.id AND n.intent_out = own.id AND n.entity_type = ${NEXT} WHERE o.agent = own.agent AND o.id <> own.id), own.id, ${LEADS('l')}`, [agents.map(a => a.id), kind, by, LIMITS, N(me) || 0, agents.map(a => N(a.makerId) || 0), agents.map(a => a.since || ALWAYS), ...[0, 1, 2].map(i => crews.map(c => c[i]))]);
    for (const r of rows) { const x = out.get(N(r.agent)); if (!x.own.includes(N(r.id))) x.own.push(N(r.id));
      if (r.intent_out) { if (!x.skills.includes(N(r.intent_out))) x.skills.push(N(r.intent_out)); continue; }
      const id = N(r.entity_in), says = String(r.value || '').trim(); if (!id || self.has(id) || id === N(r.agent)) continue; if (id === ask) { if (says && !x.asks.includes(says)) x.asks.push(says); continue; } const had = x.names.find(y => y.id === id); if (!had) x.names.push({ id, says }); else if (!had.says) had.says = says; }
    for (const x of out.values()) x.skills = x.skills.filter(id => !x.own.includes(id));
    return out;
  }
  // The same of every agent there is, for the pages that show who works with what
  const every = () => made('what every agent works with', async () => linked([...(await held()).of.values()]), { of: [], behind: true });
  const holds = (all, id) => new Set([...all].filter(([, x]) => x.apps.includes(N(id))).map(([s]) => s));
  /** The categories and the industries an app, a connector or an agent stands in @param {number} id @returns {Promise<Set<number>>} */
  const holding = async id => holds(await shelves(), id);
  /** The agents whose intents name one of these entities, or a category or an industry it stands in, with what each says it uses it for: [{ ...agent, says }]. Those that name the first of them come first, and of these those that name
      it by itself @param {...number} ids */
  const working = async (...ids) => {
    const [{ of }, map, all] = await Promise.all([held(), every(), shelves()]), out = new Map();
    for (const id of ids.map(N)) { const at = holds(all, id); for (const its of [y => y.id === id, y => at.has(y.id)]) for (const [a, x] of map) { const n = out.has(a) || !of.has(a) ? null : x.names.find(its); if (n) out.set(a, { ...of.get(a), says: n.says }); } }
    return [...out.values()];
  };
  /** Which of these entities stand in Marketplace: an app, a connector, an agent everybody may ask, and a category or an industry of them @param {number[]} ids @returns {Promise<Set<number>>} */
  const listed = async ids => { const all = await shelves(), on = new Set([...all].flatMap(([id, x]) => [id, ...x.apps])); return new Set(ids.map(N).filter(id => on.has(id))); };
  /** The intents of these agents that name nothing besides the agent, so that nobody sees what they need: { n: how many intents there are, bare: [hashtags] } */
  const bare = async () => {
    const own = [...new Set([...await every()].flatMap(([, x]) => x.own))], kind = await kinds(); if (!own.length) return { n: 0, bare: [] };
    return { n: own.length, bare: (await mench.intents(q, { id: own, if: `(SELECT count(DISTINCT l.entity_in) FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ${MENTION} AND ${ALONE('l')} AND NOT l.entity_in = ANY(:kind::bigint[])) < 2`, given: { kind } }, 'p.hashtag', 'p.id')).map(r => r.hashtag) };
  };
  /** How many intents each agent has that are its own: Map(id → n) */
  const counts = async () => new Map([...await every()].map(([id, x]) => [id, x.own.length]));
  // the agent somebody names, with its sign or without
  const find = async handle => { const want = String(handle || '').trim().replace(/^@/, '').toLowerCase(); return [...(await held()).of.values()].find(a => a.handle.toLowerCase() === want || a.name.toLowerCase() === want) || null; };
  // what is said of an agent in the lists: the first sentence of what it is for
  const short = a => String(a.about || '').split('\n')[0];
  return { held, linked, every, working, holding, listed, bare, counts, find, within, short, notThere: () => Sx('SayThereIsNoSuchAgent', "There is no such {agent}") };
};
module.exports.LIST = LIST;
