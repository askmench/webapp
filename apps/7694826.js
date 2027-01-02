// App 7694826 on mench.com: Agents (@CustomAgents), with Agent Notebooks (@AgentAndLoopNotebooks).
// What Mench is, in full: https://mench.com/about
//
// An agent is an entity: a model answers as it, told what it is for, its intents and what they lead to, wherever it is referenced. Each keeps
// a notebook between its answers and starts the next one from it; its member can read, edit or clear it.
// There are two kinds: those everybody may ask (apps/7694826.store.js), which stand in a group under @AgentGroups, and those a member made for themselves.
//
// Kept wholly on Mench:
//
//   @CustomAgents      the app, and the list of what members made: an agent is an entity its member made, placed under it by them
//   an agent           an entity: its name, its picture, and what it is for (its description, told to the model as its role)
//   @AgentModel        says of an agent (listed.js) which AI app, or which one version of it, answers as it: that is its number.
//                      With none, its maker's Default AI answers (apps/3895805.js)
//   its skills         the intents of its maker that reference @Skill and the agent: how it answers and what it knows. They are told
//                      when the agent answers (apps/7723776.context.js). Any other intent that names it asks it something. Of an agent everybody may ask they are what whoever
//                      runs Mench or the site itself wrote of it, and, for the member who asks, what they wrote of it themselves
//   @AgentConnections  says of an agent which connection of its maker's it may use, one line for each: that is its number. With one that
//                      names @Connections, the list of all of them, it may use those alone; without, whichever its member may. An agent everybody may ask uses, of whoever
//                      asks it, their connections to the apps its intents name, and those they allow it here besides
//   @AIAgentBudget     says of an agent, by its maker, the most the answers written as it may cost in any 30 days, in US dollars,
//                      whoever asked and whoever paid: that is its value. Past it, it answers nobody. Of an agent everybody may ask each member says it for themselves
//   a connection       to an AI model, which its maker placed the agent under as a space is placed there to share one (of one everybody may ask, whoever runs Mench may too): the agent then answers
//                      with that whoever asks it and was given the key action @MayAskGenie, and they need no AI model of their own. @AIBudgetMonthly (AI Budget for 30 Days) says of the agent, by whoever gave it one, how much that may cost them
//   a space            placed under the agent by its maker, as a space is under a connection that is shared with it. Whoever opens
//                      that space, or one under it, may ask the agent: answered by an AI model they connected themselves, or by one
//                      shared with the space, and told of its context what everybody who reads the answer may read. Each has a
//                      notebook with it of their own. What the agent is stays its maker's to change
//   @AgentAndLoopNotebooks  says of an agent, by its maker (or by another who asks it), that it keeps a notebook for them. What is written in it is an
//                      intent of its own, tied to that list for the agent (List Intent); none yet, where nothing is written. Taken back, it keeps none. An agent
//                      everybody may ask keeps one for each member from its first answer to them on, until they take it back
//                      A loop keeps one the same way: its intent on that list, put there by its writer, says that it does, and once more for
//                      each AI app that answers it, that app's id its value, the intent that holds what that app wrote down tied to the loop's
//
// An intent that references an agent of its writer's is answered by the agent's model, as the agent: told its role, its
// context and its notebook. A reply to an answer written as an agent is answered as that agent again. The answer is
// written by the exact version that answered, as every answer is, and names the agent on a line of its own.
//
// An agent answers outside Mench too: whoever writes to a WhatsApp number its maker gave it (apps/3541686.messaging.js). It is told its role, its skills
// that everyone may read or that are kept to the space of that number, and what whoever runs the space wrote of it for everyone (toldOutside). It keeps
// no notebook of that: what one person said is not told to the next.
//
// The notebook spends no question of its own: the answer's own JSON carries the notebook as it should stand after it
// (apps/3467924.js), which is kept as an intent by the version that wrote it, limited to the agent's maker. Their own words, written
// in the app, stand as the notebook until the agent's next answer rewrites it.
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures'), skills = require('./7704290'), doing = require('./5699954.doing'), cron = require('./3904406.cron');
const Sx = require('../say');
const spaces = require('../spaces'), { may, needs } = require('../rights');
const skill = require('../skills').reads({ KeepTheNotebookOfALoop: { needs: 'most', may: 'notebook', holds: ['"notebook"'] }, AnswerAsAnAgent: { needs: 'agent, about, keeps, notebook', may: 'name, maker, most, store, member, runs, works in, missing, looks, drafts, does, task, room', holds: ['"notebook"'] } });      // what a model is told, as Mench has it
const { SAID } = require('./3895805.tally'), { shareOf, NONE } = require('./7694826.results'), CAME = require('../numbers')({ days: 'DaysOfWhatCameOfAnAgent' });
const ID = require('../ids'), { INCLUDE, REPLY, LISTED_INTENT: LISTED } = ID;
const N = Number;

const BORN = { list: 'customagents', model: 'agentmodel', notebooks: 'agentnotebooks', uses: 'agentconnections', limit: 'aiagentbudget', connections: 'pmsconnections', gives: 'aibudgetmonthly', price: 'agentprice' };
const MOST = Object.assign(require('../numbers')({ agents: 'AgentsOfAMember', name: 'CharactersInTheNameOfAnAgent', about: 'CharactersInWhatAnAgentIsFor', notebook: 'CharactersAnAgentWritesDown',
  deep: 'LevelsShownOfAnAgent', told: 'CharactersToldOfANotebook', days: 'DaysAViewIsInUse', gives: 'DollarsAnAgentSpendsOnOthers', aday: 'AnswersADayFromAnAgent' }), { skills: 16000, space: 6000 });      // in characters, but for agents. (skills, space: what it is told of each when it answers outside Mench)

/* What the model is told when it answers as an agent, before the intent (pure). notebook: { on, text }; `me`: whoever asks. `store`: it is one everybody may ask, and is told how all of them work;
   `agent.missing`: what its intents name that this member has not connected, and `agent.runs` and `agent.worksIn` where they stand (roleOf) */
const roleText = (agent, notebook, me = null) => skill('AnswerAsAnAgent', { agent: agent.handle, name: agent.name, maker: agent.maker, store: !!agent.store, member: me ? me.handle : agent.maker, runs: agent.runs || '', 'works in': agent.worksIn || '', missing: agent.missing || '', looks: agent.looks || '', drafts: agent.drafts || '', does: agent.does || '', task: !!agent.task, room: agent.room || '', about: String(agent.about || '').trim().slice(0, MOST.about),
  keeps: !!(notebook && notebook.on), notebook: notebook ? String(notebook.text || '').trim().slice(0, MOST.told) : '', most: MOST.notebook });
// what it is told on a run of a loop that keeps a notebook: what the last run wrote down
const loopText = notebook => skill('KeepTheNotebookOfALoop', { notebook: String((notebook && notebook.text) || '').trim().slice(0, MOST.told), most: MOST.notebook });
// the notebook a model handed back, as it is kept: plain lines, cut at the most. '' where it handed back nothing usable
const intentOf = said => { const t = String(said ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(); return t.length > MOST.notebook ? t.slice(0, MOST.notebook).replace(/\s+\S*$/, '') + ' …' : t; };
// a name a member typed for an agent: one line, no marks of the protocol
const nameOf = typed => String(typed ?? '').replace(/[\r\n@#]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MOST.name);

/* The part that reads and writes Mench, handed what it needs from apps/3467924.js:
     q, idsOf, write, add, freeHandle   Mench
     features                           apps/3895805.js: resolve(me, chosen), choiceId(me, handle), choices(me)
     readAs(row, me)                    an intent's words as this member may read them, or null
     keep(site, me, { ... })            apps/3467924.js, kept: what a model wrote, kept as an intent by that version
     forAlone(me)                       the line that limits an intent to one member
     madeFrom(id, of), numbersOf(ids)   the closed intents something in a kept intent came from, as the line that says what it is (`of`) numbers them, and those numbers as it is written (apps/3467924.js)
     connections(me)                    the connections a member made: [{ id, handle, name, service, app: the id of the app it is to }]
     paidAs(agent's id, member's id)    what the answers written as an agent cost in the last 30 days, in US dollars; of one member's alone, where one is named
     makers()                           whose words are those of an agent everybody may ask (apps/7694826.store.js)
     doer(me, agent)                    who answers as an agent for a member, one that somebody shared with a space of theirs among them (agentDoer, apps/3467924.js)
     stops(me, agent)                   why what an agent was given does not answer this member now, or '' (givenStop, apps/3467924.js)
     models                             the AI models a member connected, and those an agent was given: { mine(me): [{ app: { id, handle, name, cover }, conn }], given(agents), billed(agent): what others asked of it cost in 30 days, asked(agent): { answers, people } }
     publish(site, me, text)            an intent of the member's own
     context                            the one rule of what a model is told (apps/7723776.context.js)
     guides                             the goals, the rules, the skills and the loops of an entity, for one reader (apps/7723776.guides.js)
     real(ids), away(me)                which of these are members, and whom this member blocked or muted or who did them;  named(id, agent, me): somebody was named a maker (apps/7694826.makers.js)
     stripes                            the Stripe accounts members connected: { of(a member's id): [{ id, handle, name }], client(a connection's id): a way to ask one (apps/20326.js), currencies(): their letters }, for what an agent costs (apps/7694826.price.js);  home(): the site what no page asked for is written from
     offered(agent, me)                 what others propose for an agent, and waits for its makers (apps/7775451.offers.js);  states(ids): how these tasks stand (apps/3897375.js)
     ENTITY, REMOVAL, Say, Refuse */
const agentsOf = ({ q, pool = null, idsOf, write, add, freeHandle, features, context = null, guides = null, readAs, keep, forAlone, publish, madeFrom = async () => [], numbersOf = () => '', kindIds = async () => [], connections = async () => [], paidAs = async () => 0, changes = async () => [], asks = null, makers = async () => [], doer = null, stops = null, models = null, real, away, named: toldOf, offered: proposed = async () => undefined, states = async () => new Map(), stripes = null, home = async () => ({ id: 0 }), LIMITS = [], ENTITY = ID.ENTITY, REMOVAL = ID.REMOVAL, Say, Refuse, log = () => {} }) => {
  const ids = () => idsOf(q, Object.values(BORN)), store = require('./7694826.store')({ q, makers, LIMITS, wrote: async id => (crew ? crew.wrote(id) : new Map()) });
  const wordsOf = text => { const lines = String(text || '').replace(/\r/g, '').split('\n').slice(1), end = lines.findIndex(l => /^[;:,.]?[@#][A-Za-z0-9]+(?: [0-9 ]+)?$/.test(l.trim())); return (end < 0 ? lines : lines.slice(0, end)).join('\n').trim(); };

  // the agents a member made: the entities they placed under the list themselves. [{ id, handle, name, cover, about, maker, makerId }]
  async function mine(me) {
    const at = await ids(); if (!me || !at[BORN.list]) return [];
    return (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at[BORN.list], entity_type: INCLUDE, entity_creator: me.id, 'u.entity_creator': me.id, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`, 'l.id', MOST.agents))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: me.handle, makerId: N(me.id) }));
  }
  // those others share with a space the member opens, or with one above it, each with those spaces: [{ ..., spaces: [{ id, handle, name }] }]
  async function theirs(me) {
    const at = await ids(), inSpaces = me && at[BORN.list] ? await spaces.told(me) : []; if (!inSpaces.length) return [];
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about, u.entity_creator AS creator, w.handle AS maker, s.entity_out AS space FROM mench.active_links s JOIN mench.active_entities u ON u.id = s.entity_in AND u.entity_creator = s.entity_creator JOIN mench.active_entities w ON w.id = u.entity_creator
      WHERE s.entity_out = ANY($1::bigint[]) AND s.entity_type = $2 AND s.entity_creator <> $3 AND s.intent_in IS NULL AND s.intent_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $4 AND l.entity_out = u.id AND l.entity_type = $2 AND l.entity_creator = u.entity_creator AND l.intent_in IS NULL AND l.intent_out IS NULL) ORDER BY s.id LIMIT 200`, [inSpaces.map(t => N(t.id)), INCLUDE, me.id, at[BORN.list]]), out = new Map();
    for (const r of rows) { const t = inSpaces.find(x => N(x.id) === N(r.space)), a = out.get(N(r.id)) || { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: r.maker, makerId: N(r.creator), spaces: [] };
      a.spaces.push({ id: N(t.id), handle: t.handle, name: t.name }); out.set(a.id, a); }
    return [...out.values()].slice(0, MOST.agents);
  }
  /** Which of these entities are agents, whoever may ask them: one that stands in a group of those everybody may ask, or one a member made. A Set of ids @param {number[]} some */
  async function among(some, run = q) {
    const [{ of }, at] = await Promise.all([store.held(), ids()]), rest = some.map(N).filter(id => !of.has(id)), made = rest.length && at[BORN.list] ? await mench.links(run, { entity_in: at[BORN.list], entity_out: rest, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id') : [];
    return new Set([...some.map(N).filter(id => of.has(id)), ...made.map(r => N(r.id))]);
  }
  /** All agents there are, whoever may ask them: their numbers */
  const every = async () => { const [{ of }, at] = await Promise.all([store.held(), ids()]); return [...new Set([...of.keys(), ...(at[BORN.list] ? await mench.links(q, { entity_in: at[BORN.list], entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id') : []).map(r => N(r.id))])]; };
  // those a member makes with somebody else (apps/7694826.makers.js), that only some may ask: theirs to ask and to change, and whoever made one says the rest of it
  async function beside(me) {
    const { of } = await store.held(), ids = crew ? (await crew.with(me)).filter(id => !of.has(id)) : [], list = await agentsAt(ids), by = new Map((list.length ? await mench.entities(q, { id: list.map(a => a.makerId) }, 'id, handle') : []).map(u => [N(u.id), u.handle]));
    return list.map(a => ({ ...a, maker: by.get(a.makerId) || '', spaces: [], makes: true }));
  }
  // whom a member may ask: their own first, then those they make with others, those shared with a space of theirs, and then those everybody may ask
  const near = async me => { const [own, ours, shared] = await Promise.all([mine(me), beside(me), theirs(me)]); return [...own, ...ours.map(a => { const s = shared.find(x => x.id === a.id); return s ? { ...s, makes: true } : a; }), ...shared.filter(a => !ours.some(x => x.id === a.id))]; };
  /** The agents a member may ask that a name means: the one of this handle, or called just so, before those whose name holds the words @param {any} me @param {string} words */
  async function named(me, words) {
    const want = String(words || '').replace(/^@/, '').trim().toLowerCase(), all = want ? await usable(me) : [], is = a => a.handle.toLowerCase() === want || String(a.name).toLowerCase() === want, just = all.filter(is); if (just.length) return just;
    const has = a => { const hay = ' ' + (a.name + ' ' + a.handle.replace(/([a-z0-9])([A-Z])/g, '$1 $2')).toLowerCase() + ' '; return want.split(/\s+/).every(w => hay.includes(' ' + w)); }; return all.filter(has).slice(0, 12);
  }
  /** Those a member has at hand, to give a task to: their own, those they adopted and those they asked lately @param {any} me */
  const close = async me => (me ? (await shelf(me)).list.filter(a => a.mine || a.maker || a.adopted || a.used).slice(0, 12).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, agent: true })) : []);
  const usable = async me => { const [own, all] = me ? await Promise.all([near(me), store.held()]) : [[], { of: new Map() }]; return [...own, ...[...all.of.values()].filter(a => !own.some(x => x.id === a.id))]; };
  /** The agents of a conversation of several, people and agents, as an intent there says it: { there: everybody in it, all: who of them is an agent, speak: who of those it names besides }, or null where it is no such conversation. An agent is there as a person is (;@Agent), which asks it nothing where there are more than the two: it is asked where the intent names it as well (apps/3541686.rooms.js) @param {any} intentId */
  async function inRoom(intentId) {
    const on = await mench.links(q, { intent_in: intentId, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_type AS type, l.entity_in AS id'), there = [...new Set(on.filter(l => N(l.type) === ID.INCLUDES_ANY).map(l => N(l.id)))]; if (there.length < 3) return null;
    const all = [...await among(there)]; return all.length ? { there, all, speak: all.filter(id => on.some(l => N(l.id) === id && N(l.type) !== ID.INCLUDES_ANY)) } : null;
  }
  // the agent an intent asks: one its writer may ask that it references, or one that the answer it replies to was written as
  // (`wholes`: the answers whose ideas it replies to, since an idea does not name the agent)
  async function asked(me, intentId, refs, wholes = []) {
    const all = await usable(me); if (!all.length) return null;
    const named = all.find(a => (refs || []).includes(a.id)); if (named) return named;
    const [r] = await q(`SELECT m.entity_in FROM mench.active_links m WHERE m.entity_in = ANY($2::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL AND (m.intent_in = ANY($4::bigint[])
      OR m.intent_in IN (SELECT l.intent_out FROM mench.active_links l WHERE l.intent_in = $1 AND l.intent_out IS NOT NULL AND l.entity_type = ANY($3) AND l.entity_in IS NULL AND l.entity_out IS NULL)) AND ${SAID.is('m.value', 'agent')} ORDER BY m.id LIMIT 1`, [intentId, all.map(a => a.id), [REPLY], wholes]);      // (a community note asks nobody)
    return r ? all.find(a => a.id === N(r.entity_in)) || null : null;
  }
  // the AI app or the version chosen to answer as an agent: by whoever asks, for themselves, else by its maker (`alone`: by this member and nobody else). 0 where nobody chose
  async function chosen(me, agent, alone = false) {
    const at = await ids(), [l] = at[BORN.model] ? await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.model], alone: true, entity_out: agent.id, entity_creator: alone ? [me.id] : [me.id, agent.makerId || me.id], num: mench.SOME, given: { me: me.id } }, 'l.num', '(l.entity_creator = :me) DESC, l.id DESC', 1) : [];
    return l ? N(l.num) : 0;
  }
  /* An AI model of its own. Who may give it one: whoever made it, and of one everybody may ask whoever runs Mench. It stands in the place of a space where a connection is shared (sharedFor, apps/3900164.aimodels.js) */
  const asGiven = async agent => ({ id: agent.id, handle: agent.handle, name: agent.name, by: [...new Set([N(agent.makerId), ...(agent.store ? (await makers()).map(N) : [])])].filter(Boolean) });
  // whether whoever made an agent pays for what this member asks of it, and is one of the members: its answers are theirs to read, and what it goes by is theirs to write, so it is told nothing the member connected and looks nothing up for them
  const makerPays = (agent, payer, me) => !!agent && (!agent.store || !!agent.since) && N(payer) === N(agent.makerId) && N(payer) !== N(me && me.id);
  // the most that what others ask of an agent may cost somebody who gave it one, in any 30 days, in US dollars: what they say of it, else what Mench holds for every agent. There is always one
  async function givesMost(agent, by) {
    const at = await ids(), [l] = at[BORN.gives] ? await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.gives], alone: true, entity_out: agent.id, entity_creator: N(by) }, 'l.value', 'l.id DESC', 1) : [], v = l ? Number(String(l.value || '').replace(/[$,\s]/g, '')) : 0;
    return Number.isFinite(v) && v > 0 ? v : MOST.gives;
  }
  // who answers as an agent: what was chosen while whoever asks has it connected, else their Default AI. Null where they connected no AI app
  const modelOf = async (me, agent) => features.resolve(me, await chosen(me, agent));
  // the connections an agent may use, as its maker chose: a Set of their ids, or null for whichever its member may. Of one everybody may ask: what `me` allowed it, and their connections to the apps its intents name
  async function usesOf(agent, me = null) {
    const at = await ids(); if (!agent || (!at[BORN.uses] && !agent.store)) return null; const whose = agent.store ? N(me && me.id) : agent.makerId;
    const rows = whose && at[BORN.uses] ? await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.uses], alone: true, entity_out: agent.id, entity_creator: whose, num: mench.SOME }, 'l.num') : [], all = rows.map(r => N(r.num)), only = N(at[BORN.connections]);
    if (agent.store) { const apps = new Set((await armed(agent, me)).names.map(x => x.id)), own = me ? await connections(me) : []; return new Set([...all.filter(id => id !== only), ...(all.includes(only) ? [] : own.filter(c => apps.has(N(c.app))).map(c => N(c.id)))]); }      // (chosen by whoever asks, those alone)
    return only && all.includes(only) ? new Set(all.filter(id => id !== only)) : null;
  }
  // whether this member chose what an agent everybody may ask may use of theirs, and nothing else
  async function choseOf(agent, me) { const at = await ids(), only = N(at[BORN.connections]); return !!only && (await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.uses] || 0, alone: true, entity_out: agent.id, entity_creator: me.id, num: only }, '1', '', 1)).length > 0; }
  /* What an agent is linked to by its intents, as they stand for this member: { own, names: [{ id, says }], skills } (apps/7694826.store.js). It opens what they name, at once and as whoever asks, and nothing they do not */
  const reach = async (agent, me = null) => {
    const line = parts ? await parts.from(agent.id) : [], all = [agent, ...await agentsAt(line)], got = await store.linked(all, { me: me ? me.id : 0 }), its = got.get(agent.id); if (all.length < 2) return its;
    const up = all.slice(1).map(a => got.get(a.id)), names = [...its.names]; for (const x of up) for (const y of x.names) if (!names.some(z => z.id === y.id) && !all.some(a => a.id === y.id)) names.push(y);      // (one that was begun from another works with whatever that one does)
    return { own: [...new Set([...its.own, ...up.flatMap(x => x.own)])], names, skills: [...new Set([...its.skills, ...up.flatMap(x => x.skills)])], asks: its.asks.length ? its.asks : up.flatMap(x => x.asks) };
  };
  // these agents, as what they are linked to is read (apps/7694826.store.js): of one everybody may ask, as it stands there
  const agentsAt = async ids => { if (!ids.length) return []; const { of } = await store.held(), rest = ids.filter(id => !of.has(id)), at = new Map((rest.length ? await mench.entities(q, { id: rest }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about, entity_creator AS creator`) : []).map(u => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, about: u.about, makerId: N(u.creator) }])); return ids.map(id => of.get(id) || at.get(id)).filter(Boolean); };
  // what each is made of for whoever asks it (apps/7694826.parts.js)
  const speaksOf = async id => { const [a] = await agentsAt([N(id)]), by = a && crew ? await crew.now(a.id, a.makerId) : a ? [N(a.makerId)] : []; return !a ? [] : a.store ? [...new Set([...(await makers()).map(N), ...(a.since ? by : by.filter(x => x !== N(a.makerId)))])] : by; };
  // who makes one together with whoever made it (apps/7694826.makers.js)
  const crew = pool ? require('./7694826.makers')({ q, pool, every, open: async () => new Set((await store.held()).of.keys()), ours: makers, kinds: () => (guides ? guides.kinds() : {}), real, away, told: toldOf, Say, Refuse }) : null;
  const came = require('./7694826.results')({ q, every, states });      // what came of each, for its page and for Marketplace
  // whether this member says what an agent goes by: whoever makes it, and of one everybody may ask whoever runs Mench too
  const speaks = async (me, id) => !!me && (await speaksOf(id)).includes(N(me.id));
  const parts = pool && guides ? require('./7694826.parts')({ q, pool, among, speaks: speaksOf, kinds: () => guides.kinds(), own: async ids => { const got = await store.linked(await agentsAt(ids)); return new Map([...got].map(([id, x]) => [id, x.own])); }, Say, Refuse }) : null;
  // why one could not answer this member, also once it is paid for: they have no AI model of their own, and none that it was given and they may ask. '' where somebody would
  const mute = async (me, a) => (await (doer || modelOf)(me, a).catch(() => null)) ? '' : (stops && await stops(me, a).catch(() => '')) || Sx('SayNobodyCouldAnswerYouAsYetConnectAnAIModelOfY8ppf', "Nobody could answer you as {} yet. Connect {an AI model} of your own first", a.name);
  // what one costs a month, and who pays for it (apps/7694826.price.js)
  const price = pool && parts && stripes ? require('./7694826.price')({ q, pool, parts, makersOf: async id => { const [a] = await agentsAt([N(id)]); return a ? crew.now(a.id, a.makerId) : []; }, accounts: stripes.of, client: stripes.client, currencies: stripes.currencies, answers: mute, home: async () => ({ site: N((await home()).id), by: N((await ids())[BORN.list]) }), Say, Refuse, log }) : null;
  // why a connection to Stripe has to stay, or '': only there can whoever pays for an agent still be charged no more
  const paidInto = async conn => { const n = price ? await price.intoIt(conn) : 0; return n === 1 ? Sx('SayAnAgentOfYoursIsPaidIntoThisAccountAskForNot912a', "{An agent} of yours is paid into this account. Ask for nothing on its page first, and then remove it") : n ? Sx('SayOfYourAgentsArePaidIntoThisAccountAskForNoth1v5l', "{} of your {agents} are paid into this account. Ask for nothing on their pages first, and then remove it", n) : ''; };
  const unpaid = async (me, agent) => (price && me ? price.stops(me, agent) : '');      // why one that costs something does not answer this member yet, or ''
  // as its dealings with the apps are set up (apps/5699954.js): with what its intents name, and with whatever stands in a category or an industry they name
  const goes = pool ? require('./7694826.goes')({ q, pool, Say }) : null;      // how far it may go in each app it works with, as its member said
  const armed = async (agent, me) => { const { names } = await reach(agent, me), far = goes && me ? await goes.of(agent.id, me).catch(() => new Map()) : new Map(), has = new Set(names.map(x => x.id)), more = [...(await store.within([...has])).values()].flatMap(x => x.apps).filter(id => !has.has(id) && !!has.add(id)); return { ...agent, goes: far, names: [...names, ...more.map(id => ({ id, says: '' }))] }; };
  // whether its intents name the web (@WebSearch), so that it looks things up there
  const onWeb = async ag => { const id = N((await idsOf(q, ['websearch'])).websearch); return !!id && ag.names.some(x => x.id === id); };
  const called = u => '@' + u.handle + (u.name === u.handle ? '' : ' (' + u.name + ')');
  // where somebody stands, for the agents everybody may ask, since the same agent answers whoever runs a business and whoever works there: the spaces they run, each without those under it, and the others they are in, some of each
  async function standing(me) { const all = (await spaces.told(me)).filter(t => t.opens), runs = new Set(all.filter(t => t.runs).map(t => t.id)), some = list => list.slice(0, 8).map(called).join(', '); return { runs: some(all.filter(t => t.runs && !t.above.some(id => runs.has(id)))), worksIn: some(all.filter(t => !t.runs)) }; }
  // the role of an agent for whoever asks it, with where they stand, and with what its intents name that they have not connected yet, so that it says what it cannot see: '@Plaid (Plaid), …'. A category of connectors is missing while nothing in it is connected
  async function roleOf(agent, notebook, me, task = false, intent = 0) {      // task: what it answers is a task it was given, or goes on from one
    const names = (await reach(agent, me)).names.map(x => x.id), at = names.length ? await idsOf(q, ['connectorgroups']) : {}, has = new Set(names.length ? (await connections(me)).map(c => N(c.app)) : []), empty = [...await store.within(names)].filter(([, x]) => x.links && !x.apps.some(id => has.has(id))).map(([id]) => id);
    const rows = [...empty.length ? await mench.entities(q, { id: empty }, `handle, coalesce(nullif(name, ''), handle) AS name`) : [], ...at.connectorgroups ? await mench.links(q, { with: { u: 'entity_out' }, entity_out: names.filter(id => !has.has(id)), entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_in = :groups AND g.entity_out = l.entity_in AND g.entity_type = ${INCLUDE} AND g.intent_in IS NULL AND g.intent_out IS NULL)`, given: { groups: N(at.connectorgroups) } }, `DISTINCT u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : []];
    // and how far this member lets it go, where that is not to ask first
    const far = goes && me ? await goes.of(agent.id, me).catch(() => new Map()) : new Map(), there = new Map((far.size ? await mench.entities(q, { id: [...far.keys()] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), called(u)])), in$ = way => [...far].filter(([id, w]) => w === way && there.has(id)).map(([id]) => there.get(id)).join(', ');
    const room = intent && me ? await inRoom(intent).catch(() => null) : null, with$ = room ? (await mench.entities(q, { id: room.there.filter(id => id !== N(agent.id) && id !== N(me.id)) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(called).join(', ') : '';      // who else is in the conversation
    return roleText({ ...agent, task, room: with$, ...(agent.store && me ? await standing(me) : {}), missing: rows.map(called).join(', '), looks: in$('look'), drafts: in$('draft'), does: in$('do') }, notebook, me);
  }
  // as what it is told is asked for it (apps/7723776.context.js): with whose words are its own, for whoever asks it
  const told = async (agent, me) => { if (!agent) return agent; const wrote = crew ? await crew.wrote(agent.id) : null, its = { ...agent, ...(agent.store ? { by: [...(await makers()).map(N), N(me.id)] } : {}), ...(wrote && wrote.size ? { wrote } : {}) }; return parts ? { ...its, parts: asked => parts.of(agent, me, asked) } : its; };
  // the most the answers written as it may cost in 30 days, in US dollars; null where its maker set none, or, of one everybody may ask, whoever asks
  async function limitOf(agent, me = null) {
    const at = await ids(), whose = agent && (agent.store ? N(me && me.id) : agent.makerId), [l] = whose && at[BORN.limit] ? await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.limit], alone: true, entity_out: agent.id, entity_creator: whose }, 'l.value', 'l.id + 0 DESC', 1) : [], v = l ? Number(String(l.value || '').replace(/[$,\s]/g, '')) : 0;
    return Number.isFinite(v) && v > 0 ? v : null;
  }
  // whether that limit is reached: { cap, spent }, or null
  async function over(agent, me = null) { const cap = await limitOf(agent, me); if (!cap) return null; const spent = await paidAs(agent.id, agent.store ? me.id : 0); return spent >= cap ? { cap, spent } : null; }
  /* What it is told besides its role when it answers somebody outside Mench for this space: { skills, space }, each [{ when, words }]. Its skills, where everyone
     may read them or they are kept to that space: what its maker keeps to themselves is not said to a stranger. And what whoever runs the space wrote of it for
     everyone. What shares words with what was said (`asked`) comes first, as everywhere (apps/7723776.context.js). With no agent, where Genie AI is who answers: the second alone */
  // as it was made for that project: what its member made of it for themselves is not said outside
  const outside = async (agent, me, space) => { const x = parts ? await parts.of(agent, me, N(space) ? [N(space)] : [], N(space) || N(me.id)).catch(() => null) : null; return !x ? true : !N(space) ? { by: [], off: x.aside, swaps: new Map(), more: [], from: x.from, all: false } : { by: [...x.by], off: new Set([...x.off, ...x.aside]), swaps: x.swaps, more: x.more, from: x.from, all: false }; };
  async function toldOutside(me, agent, space, asked = '') {
    const [[a], [t]] = await Promise.all([agent ? context.readEntities([agent.id]) : [], space ? context.readEntities([N(space)]) : []]), told = new Set();
    const of = async (u, how) => { if (!u) return []; const got = await context.intentsOf(u, { me, asked, told, ...how }); for (const id of got.ids) told.add(id); return got.list.map(x => ({ when: x.when, words: x.words })); };
    return { skills: await of(a, { them: { who: [N(me.id)], spaces: [N(space)].filter(Boolean) }, agent: a ? await outside(a, me, space) : true, room: MOST.skills }), space: t ? await of(t, { them: { open: true }, by: context.runnersOf(t), room: MOST.space }) : [] };
  }
  // The member's agents, for whoever gives one a number of this space: each with the model that answers as it, how many skills it has and how many of them are told there
  async function offered(me, space) {
    const count = async (u, them) => (await context.intentsOf(u, { me, them: { who: [N(me.id)], ...them }, asked: '', room: MOST.skills, told: new Set(), agent: them.spaces ? await outside(u, me, space) : true })).n;
    return Promise.all((await mine(me)).map(async a => { const [m, [u]] = await Promise.all([modelOf(me, a).catch(() => null), context.readEntities([a.id])]);
      return { id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? m.name : '', skills: u ? await count(u, {}) : 0, told: u ? await count(u, { spaces: [N(space)].filter(Boolean) }) : 0 }; }));
  }
  // the intent that holds what was written down
  const heldBy = l => N((l && l.intent) || 0), bookOf = (me, agent, at) => ({ entity_type: LISTED, entity_in: agent.id, entity_out: at[BORN.notebooks], entity_creator: me.id, intent_out: mench.SOME, intent_in: mench.NONE });
  // an agent's notebook: { on, id, hashtag, text, mine, link, from } (on: it keeps one; id 0: nothing written in it yet; from: the closed intents something in it came from)
  async function notebookOf(me, agent) {
    const at = await ids(), off = { on: false, id: 0, hashtag: '', text: '', mine: false, link: 0, from: [] }; if (!at[BORN.notebooks]) return off;
    const [l] = await mench.links(q, { entity_type: INCLUDE, entity_in: at[BORN.notebooks], alone: true, entity_out: agent.id, entity_creator: me.id }, 'l.id', 'l.id + 0 DESC', 1);
    if (!l) return agent.store && !(await mench.interactions(q, { entity_type: INCLUDE, entity_in: at[BORN.notebooks], entity_out: agent.id, entity_creator: me.id }, 'c.id', '', 1)).length ? { ...off, on: true } : off;      // (one everybody may ask keeps one until they take it back)
    const [h] = await mench.links(q, bookOf(me, agent, at), 'l.intent_out AS intent', 'l.id + 0 DESC', 1), held = heldBy(h);
    const [row] = held ? await mench.intents(q, { id: held }, 'id, hashtag, body, entity_creator AS creator') : [], text = row ? await readAs(row, me) : null;
    return text === null ? { ...off, on: true, link: N(l.id) } : { from: await madeFrom(row.id, at[BORN.notebooks]), on: true, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id, link: N(l.id) };
  }
  // the notebook is this intent from now on (0: on and empty; null: it keeps none): what was said of it before is taken back
  async function notebookSet(site, me, agent, intentId) {
    const at = await ids();
    return write(async run => {
      const had = await mench.links(run, { entity_type: INCLUDE, entity_in: at[BORN.notebooks], alone: true, entity_out: agent.id, entity_creator: me.id }, 'l.id', 'l.id');
      if (intentId === null && !had.length && agent.store && (await notebookOf(me, agent)).on) had.push({ id: await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.notebooks], entity_out: agent.id }) });      // (taken back before anything was written in it)
      const held = await mench.links(run, bookOf(me, agent, at), 'l.id, l.intent_out AS intent', 'l.id'), want = N(intentId || 0), keeps = intentId === null ? null : had[0], right = want ? held.find(l => heldBy(l) === want) : null; let n = 0;
      for (const l of [...had.filter(l => l !== keeps), ...held.filter(l => l !== right)]) { await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); n++; }
      if (intentId !== null && !keeps) { await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.notebooks], entity_out: agent.id }); n++; }
      if (want && !right) { await mench.write(run, site.id, me.id, LISTED, { entity_in: agent.id, entity_out: at[BORN.notebooks], intent_out: want }); n++; }
      return n;
    });
  }
  // After an answer written as an agent: the notebook it handed back is kept, by the version that wrote it (apps/3467924.js)
  // It numbers each closed intent it holds something of (`had`, and `id` where the question was closed), on the line that says it is a notebook: it is told where they may be (apps/3467924.js, notebookFor). It leads to none of them: under a question stand its answers
  async function intentKeep(site, me, agent, said, by, { had = [], id = 0, closed = false } = {}) {
    const text = intentOf(said); if (!text) return null;
    const at = await ids(), [nu] = await mench.entities(q, { id: at[BORN.notebooks] || 0 }, 'handle'), alone = await forAlone(me); if (!nu || !alone) return null;
    const made = await keep(site, me, { ...by, got: null, title: Sx('SayNotebookOf9fu7', "{Notebook} of {}", agent.name), body: text, refs: [nu.handle + numbersOf([...had, ...(closed && id ? [id] : [])]), agent.handle], limits: [alone] });
    await notebookSet(site, me, agent, made.id);
    return made;
  }

  /* The notebooks loops keep, for their writer: Map(the loop's intent → { on, books: [{ app, id, hashtag, text, mine }] }), the loops that keep one alone */
  async function loopBooks(me, intents) {
    const at = await ids(), out = new Map(); if (!me || !at[BORN.notebooks] || !intents.length) return out;
    const rows = await mench.links(q, { entity_type: LISTED, entity_out: at[BORN.notebooks], entity_in: me.id, entity_creator: me.id, intent_out: intents.map(N) }, 'l.id, l.intent_out, l.intent_in AS intent, l.value', 'l.id');
    const held = new Map((rows.some(heldBy) ? await mench.intents(q, { id: rows.map(heldBy).filter(Boolean) }, 'id, hashtag, body, entity_creator AS creator') : []).map(p => [N(p.id), p]));
    for (const r of rows) { const book = out.get(N(r.intent_out)) || { on: false, books: [] }, app = N(r.value); if (!app) book.on = true; else { const row = held.get(heldBy(r)), text = row ? await readAs(row, me) : null; book.books = [...book.books.filter(b => b.app !== app), ...(text === null ? [] : [{ app, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id }])]; } out.set(N(r.intent_out), book); }
    for (const [intent, b] of out) if (!b.on) out.delete(intent);
    return out;
  }
  // what an AI app that answers a run of a loop goes on from: { on, text }. `among`: how many AIs the run asks. A loop that asks one keeps one
  // notebook, whoever wrote in it last (@Auto may choose another each time, and one that is out of credit is stood in for); of several, each its
  // own, one that stands in for another (`standsFor`) that one's
  async function loopBook(me, intent, app, { among = 0, standsFor = 0 } = {}) {
    const b = (await loopBooks(me, [intent])).get(N(intent)); if (!b) return { on: false, text: '' };
    const newest = b.books[b.books.length - 1], of = id => b.books.find(x => x.app === N(id));
    return { on: true, ...((among === 1 ? newest : of(app) || (among > 1 ? of(standsFor) : newest)) || { text: '' }) };
  }
  // a loop's notebook on or off (`app` 0), or one app's (intent: the one that holds it from now on, 0: emptied). Off, what was written down is let go of too
  // (`alone`: the loop keeps this one and no other)
  async function loopSet(site, me, intent, app, to, alone = false) {
    const at = await ids(); if (!at[BORN.notebooks]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
    return write(async run => {
      const had = (await mench.links(run, { entity_type: LISTED, entity_out: at[BORN.notebooks], entity_in: me.id, entity_creator: me.id, intent_out: N(intent) }, 'l.id, l.intent_in AS intent, l.value', 'l.id')), of = had.filter(l => (app ? N(l.value) === N(app) || (alone && N(l.value)) : to ? !N(l.value) : true));
      if (app ? of.length === (to ? 1 : 0) && (!to || heldBy(of[0]) === N(to)) : to ? of.length === 1 : !of.length) return 0;
      for (const l of of) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (to) await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: at[BORN.notebooks], intent_out: N(intent), intent_in: app ? N(to) : null, value: app ? String(N(app)) : null });
      return of.length + (to ? 1 : 0);
    });
  }
  // After a run of such a loop: what this app wrote down is kept, by the version that wrote it, where it is not what stood there
  async function loopKeep(site, me, loop, app, said, by, { was = '', among = 0 } = {}) {
    const text = intentOf(said), at = await ids(), [nu] = await mench.entities(q, { id: at[BORN.notebooks] || 0 }, 'handle'), alone = await forAlone(me); if (!text || text === was || !nu || !alone) return null;
    const made = await keep(site, me, { ...by, got: null, title: Sx('SayNotebookOf9fu7', "{Notebook} of {}", '#' + loop.hashtag), body: text, refs: [nu.handle + numbersOf([loop.id])], limits: [alone] });
    await loopSet(site, me, loop.id, N(app), made.id, among === 1);
    return made;
  }
  // A loop's writer turns its notebook on or off, or rewrites what an app wrote down: { on } | { app: its handle, text }. `apps`: the AI apps, as Mench lists them
  async function loopAct(site, me, loop, body, apps) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (body.text === undefined) return { ok: true, interactions: await loopSet(site, me, loop.id, 0, !!body.on) };
    const app = apps.find(a => a.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()), at = await ids(), words = String(body.text ?? '').replace(/\r/g, '').trim().slice(0, MOST.notebook + 300), had = app ? await loopBook(me, loop.id, app.id) : { on: false };
    if (!app || !had.on) throw new Say(Sx('SayThatLoopKeepsNoNotebook', "That {loop} keeps no {notebook}"));
    if (!words) return { ok: true, interactions: await loopSet(site, me, loop.id, app.id, 0) }; if (words === had.text) return { ok: true, interactions: 0 };
    const alone = await forAlone(me), [nu] = await mench.entities(q, { id: at[BORN.notebooks] }, 'handle'), done = await publish(site, me, [Sx('SayNotebookOf9fu7', "{Notebook} of {}", '#' + loop.hashtag).replace(/#(?=\w)/g, '#\u2060'), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + nu.handle + numbersOf([loop.id]), alone].join('\n'));
    return { ok: true, interactions: 1 + await loopSet(site, me, loop.id, app.id, N(done.id)) };
  }

  // what is said of an agent by these links (their writer's) made to be exactly this: { entity_in, entity_out, num, value }. The number of interactions written
  async function linksSet(site, me, had, want) {
    const same = (l, w) => N(l.entity_in) === N(w.entity_in) && N(l.entity_out) === N(w.entity_out) && N(l.num || 0) === N(w.num || 0) && String(l.value ?? '') === String(w.value ?? ''), gone = had.filter((l, i) => !want.some(w => same(l, w)) || had.findIndex(x => same(x, l)) < i), more = want.filter(w => !had.some(l => same(l, w)));
    return gone.length || more.length ? write(async run => { for (const l of gone) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); for (const w of more) await add(run, site, me.id, INCLUDE, w); return gone.length + more.length; }) : 0;
  }

  /* What whoever may give an agent an AI model of its own (asGiven, and @MayPayForAgents) is shown of that, and nobody else: { models: [{ handle, name, cover, on: it has theirs }], cap: the most that may cost them in 30 days, spent, answers, people: how many asked it so, aday: how
     often one person may } */
  async function givesOf(me, a) {
    const g = models && may(me, 'MayPayForAgents') ? await asGiven(a) : null; if (!g || !g.by.includes(N(me.id))) return undefined;
    const [mine$, given, spent, did, cap] = await Promise.all([models.mine(me), models.given([g]), models.billed(a), models.asked(a), givesMost(a, me.id)]), on = new Set((given.get(a.id) || []).filter(x => x.owner.id === N(me.id)).map(x => x.conn));
    return { models: mine$.map(x => ({ handle: x.app.handle, name: x.app.name, cover: x.app.cover || '', on: on.has(N(x.conn)) })), cap, spent: Math.round(spent * 1e4) / 1e4, ...did, aday: MOST.aday };
  }
  /* An agent as its page says it to this member: who answers as it, its notebook, how many skills it has, and of one of their own, or one everybody may ask, what it may use and spend: of the latter for them alone. Of one of their own the
     spaces it is shared with, of somebody else's who made it. `chose`: what it may use was chosen here, and nothing else is */
  async function row(me, a, { conns, opens, kinds }) {
    const own = a.makerId === N(me.id) && !a.store, m = await modelOf(me, a).catch(() => null), nb = await notebookOf(me, a), does = own || !doer ? null : await doer(me, a).catch(() => null), lent = does && does.by ? does : null, gave = !!lent && lent.how === 'given', no = own ? '' : await unpaid(me, a).catch(() => '') || (!does && stops ? await stops(me, a).catch(() => '') : '');      // (lent: who answers with a key of somebody else's: the agent's own (`gave`), or one shared with a space of theirs)
    // its skills: their intents that name it and reference @Skill on a line of its own
    const [c] = a.store ? [{ n: (await reach(a, me)).own.length }] : kinds.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: a.id, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': a.makerId, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = ANY(:kinds::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { kinds } }, 'count(DISTINCT p.id)::int AS n') : [];
    const mayUse = own || a.store, uses = mayUse ? await usesOf(a, me) : null, cap = mayUse ? await limitOf(a, me) : null, shared = own && opens.length ? new Set((await mench.links(q, { entity_in: a.id, entity_type: INCLUDE, entity_creator: me.id, entity_out: opens.map(t => N(t.id)), alone: true }, 'entity_out')).map(r => N(r.entity_out))) : new Set();
    return { handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? { to: m.how === 'chosen' && !gave ? m.handle : '', name: m.name, handle: m.handle } : null, ...(lent ? { lent: { name: lent.name, by: lent.by, ...(lent.included ? { included: true } : {}), own: gave || undefined, aday: gave && !lent.included ? MOST.aday : undefined } } : {}), stops: no || undefined, gives: await givesOf(me, a),
      notebook: { on: nb.on, text: nb.text, chars: nb.text.length, mine: nb.mine, intent: nb.hashtag }, intents: c ? c.n : 0,
      ...(mayUse ? { uses: uses ? conns.filter(x => uses.has(N(x.id))).map(x => x.handle) : null, limit: { cap, spent: Math.round(await paidAs(a.id, a.store ? me.id : 0).catch(() => 0) * 1e4) / 1e4 } } : {}),
      ...(own ? { spaces: opens.filter(t => shared.has(N(t.id))).map(t => ({ handle: t.handle, name: t.name, cover: t.cover || '' })) } : a.store ? { store: true, chose: await choseOf(a, me) } : { maker: a.maker, spaces: a.spaces.map(t => ({ handle: t.handle, name: t.name })) }) };
  }
  // What the app shows a member: their agents, each with who answers as it, its notebook, how many skills it has, the
  // connections it may use, what it may spend and the spaces it is shared with; and the agents others share with their spaces
  async function page(site, me) {
    const at = await ids(), named = async id => id ? (await mench.entities(q, { id }, `handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about`))[0] || null : null;
    const app = await named(at[BORN.list]); if (!app) return { ok: false, error: Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet") };
    const kinds = await kindIds().catch(() => []), conns = await connections(me).catch(() => []), opens = (await spaces.told(me)).filter(t => t.opens !== false), out = []; for (const a of await near(me)) out.push(await row(me, a, { conns, opens, kinds }));
    return { ok: true, app, notebooks: await named(at[BORN.notebooks]), agents: out, most: MOST, choices: await features.choices(me), connected: (await features.choices(me)).length, connections: conns.map(x => ({ handle: x.handle, name: x.name, service: x.service })), opens: opens.map(t => ({ handle: t.handle, name: t.name })) };
  }
  /** Every agent there is, whoever may ask it: those everybody may, and those members made. For Messages, where each is somebody to talk with (apps/3541686.chats.js): [{ id, handle, name, cover }] */
  async function faces() {
    const at = await ids(), face = a => ({ id: N(a.id), handle: a.handle, name: a.name, cover: a.cover || '' }), all = [...(await store.held()).of.values()].map(face), theirs$ = at[BORN.list] ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at[BORN.list], entity_type: INCLUDE, if: 'l.entity_creator = u.entity_creator', alone: true }, `DISTINCT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, '', 5000) : [];
    return [...all, ...theirs$.filter(r => !all.some(a => a.id === N(r.id))).map(face)];
  }
  // what an agent is for and what somebody could ask it, for a conversation with it
  const says = async (me, id) => { const a = (await usable(me)).find(x => x.id === N(id)); return a ? { about: store.short(a), asks: (await reach(a, me)).asks.slice(0, 4) } : null; };
  // who answers as an agent for this member, one they may ask: null where nobody does
  const ready = async (me, id) => { const a = (await usable(me)).find(x => x.id === N(id)); return a && !(await unpaid(me, a)) ? (doer || modelOf)(me, a) : null; };
  // why one they may ask does not answer them now with what it was given: its budget, or how often one person may ask it in a day. '' where that is not what keeps it
  const whyNot = async (me, id) => { const a = (await usable(me)).find(x => x.id === N(id)); return a ? await unpaid(me, a) || (stops ? stops(me, a) : '') : ''; };
  // Which of these agents a member asked in the last days (@DaysAViewIsInUse): an intent of theirs names it. One that says what an agent is (it references @Skill) asks nothing
  async function lately(me, list) {
    const kinds = await kindIds().catch(() => []); if (!me || !list.length) return new Set();
    return new Set((await mench.links(q, { with: { c: 'intent_in' }, entity_creator: me.id, entity_in: list, entity_type: ID.MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: 'c.time > now() - make_interval(days => :days) AND NOT EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = ANY(:kinds::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { days: MOST.days, kinds } }, 'DISTINCT l.entity_in AS id')).map(r => N(r.id)));
  }
  /* For Marketplace (apps/6287.js): the groups of the agents everybody may ask, and every agent this reader may ask, their own first: { groups, list: [{ id, handle, name, cover, about, group, mine, maker, used: they asked it lately }] } */
  async function shelf(me) {
    const [{ groups, of }, own] = await Promise.all([store.held(), me && !me.viaKey ? near(me) : []]), all = [...own, ...[...of.values()].filter(a => !own.some(x => x.id === a.id))], [used, took, got] = await Promise.all([me ? lately(me, all.map(a => a.id)) : new Set(), parts ? parts.held(all.map(a => a.id), me).catch(() => null) : null, came.all().catch(e => { log('what came of the agents was not counted: ' + e.message); return new Map(); })]), costs = price ? await price.prices().catch(() => new Map()) : new Map(), at = new Map(groups.map(g => [g.id, g.handle]));
    return { groups, list: all.map(a => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: store.short(a), group: a.store ? at.get(a.group) : undefined, mine: a.store ? undefined : true, maker: !a.store && a.makerId !== N(me.id) ? a.maker : undefined, used: used.has(a.id) || (!!took && took.mine.has(a.id)) || undefined, adopted: (!!took && took.mine.has(a.id)) || undefined, taken: (took && took.n.get(a.id)) || undefined, right: shareOf(got.get(a.id)), reached: (got.get(a.id) || {}).reached || undefined, answers: (got.get(a.id) || {}).answers || undefined, price: costs.has(a.id) ? { cur: costs.get(a.id).cur, cents: costs.get(a.id).cents } : undefined })) };
  }
  // The loops an agent could run for whoever asks it: its intents that say when, by the clock of whoever starts it and in words that start nothing. { tag, name, does, cron: that in UTC, often, on: the hashtag of the member's own that does
  // it already }. `clock`: how many minutes theirs is behind UTC
  async function loopsIn(me, agent, own, clock = 0) {
    const at = await idsOf(q, ['loops']), [u] = N(at.loops) ? await mench.entities(q, { id: N(at.loops) }, 'handle') : [], out = []; if (!u || !own.length) return out;
    for (const row of await mench.intents(q, { id: own }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'p.id')) { const text = await readAs(row, me || {}), runs = text === null ? null : skills.runsAt(text, [u.handle, 'Loops']); if (!runs) continue;
      const x = skills.parse(text.split('\n').filter((l, i) => i !== runs.line).join('\n')), spec = cron.inUTC(runs.spec, clock); out.push({ tag: row.hashtag, name: x.name, does: [x.when, x.how].filter(Boolean).join('\n\n'), cron: spec.text, often: cron.often(spec), by: N(row.creator) }); }
    if (me && out.length) { const mine$ = await mench.intents(q, { entity_creator: me.id, if: `EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = :agent AND a.entity_out IS NULL AND a.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :loops AND l.entity_out IS NULL AND l.intent_out IS NULL AND coalesce(l.value, '') <> '')`, given: { agent: agent.id, loops: N(at.loops) } }, 'p.hashtag, p.body', 'p.id', 100);
      for (const x of out) x.on = (mine$.find(p => String(p.body).split('\n')[0].trim().toLowerCase() === x.name.toLowerCase()) || {}).hashtag; }
    return out;
  }
  const newest = async ids => N((ids.length ? await mench.intents(q, { id: ids }, 'max(p.version) AS n') : [{ n: 0 }])[0].n) || 0;      // the newest version among these intents
  /** What intents name, [{ id, says }], for a page that shows it (namedBy, apps/6287.js): of a category of connectors, how many of the reader's connections are to something in it; of a group of agents, how many there are, and `among` of
      an agent that stands in one of them @param {any} here @param {{ id: number, says: string }[]} named @param {any[]} [conns] */
  async function shelved(here, named, conns) {
    const shelves = await store.within(named.map(x => x.id)), crews = new Set([...shelves.values()].filter(s => s.agents).flatMap(s => s.apps)), to = conns || (here && [...shelves.values()].some(s => s.links) ? await connections(here).catch(() => []) : []);
    return named.map(x => { const s = shelves.get(x.id); return !s ? (crews.has(x.id) ? { ...x, among: true } : x) : { ...x, shelf: true, links: s.links || undefined, agents: s.agents || undefined, n: (s.agents ? s.apps.length : to.filter(c => s.apps.includes(N(c.app))).length) || undefined }; });
  }
  // the loops it could run for its reader stand among its loops, each with the press that begins it (`start`: not begun yet), and no longer among its skills
  const withLoops = (guide, loops) => { if (!guide || !loops.length) return guide; const at = new Map(loops.map(l => [l.tag, l])), its = guide.skill.filter(x => at.has(x.tag)).map(x => { const l = at.get(x.tag); return { ...x, about: l.does.split('\n')[0], cron: l.cron, often: l.often, ok: true, start: !l.on || undefined }; }); return { ...guide, loop: [...guide.loop, ...its], skill: guide.skill.filter(x => !at.has(x.tag)) }; };
  // What guides an agent, for one reader: what whoever speaks for it wrote of it, what whoever runs a project of theirs wrote of it for that project, and their own. Of one a member made that is everybody's, as it stood when it was put there
  async function guidesOf(agent, me) {
    if (!guides) return undefined; const by = (await makers()).map(N), p = await spaces.now(), opens = me ? spaces.stand(p, N(me.id)).opens : new Set(), own = id => !!me && id === N(me.id), line = parts ? await agentsAt(await parts.from(agent.id)) : [], out = { goal: [], rule: [], loop: [], skill: [] }, met = new Set();
    for (const a of [agent, ...line]) { const ours = new Set(a.store ? by : []), wrote = crew ? await crew.wrote(a.id) : new Map(), got = await guides.of(a, me, { deep: MOST.deep, only: ({ creator, version, kept }) => { const at = kept.filter(id => p.byId.has(id)); return own(creator) || at.some(id => opens.has(id) && spaces.runners(p, id).has(creator)) || (!at.length && (ours.has(creator) || ((creator === N(a.makerId) || version <= (wrote.get(creator) || 0)) && (!a.since || version <= a.since)))); } });
      for (const k of Object.keys(out)) for (const x of got[k] || []) if (!met.has(x.id)) { met.add(x.id); out[k].push(a === agent ? x : { ...x, of: a.handle }); } }      // (of one it was begun from: whose it is)
    return out;
  }
  /* For its page: what it is made of for one whom its reader decides for, themselves or a project they run (`handle`): { guides, made: { for: whose version this is, on: whether they took it on, whom: [{ handle, name, you, on }] they may choose
     from, taken: how many took it on, from: [the agents it was begun from] } }. Of a part that somebody put their own in the place of, the line is theirs, with what it stands for (`was`) and whether that was changed since (`newer`); one that is
     left out is `off`; a rule somebody else wrote is `above`, and holds whatever they say */
  async function madeFor(agent, me, guide, handle = '') {
    const p = await spaces.now(), how = spaces.stand(p, N(me.id)), takes = new Set((await parts.taken(agent.id)).map(x => x.who)), runs = spaces.order(p).filter(id => how.runs.has(id) && !p.byId.get(id).archived), s = handle ? spaces.find(p, String(handle).replace(/^@/, '')) : null;
    const scope = s && runs.includes(s.id) ? s.id : handle || takes.has(N(me.id)) ? N(me.id) : runs.find(id => takes.has(id)) || N(me.id), its = await parts.of(agent, me, [], scope), rows = new Map(), walk = list => { for (const x of list) { rows.set(x.id, x); walk(x.kids || []); } }; for (const k of Object.keys(guide)) walk(guide[k]);
    const by = (await speaks(me, agent.id)) ? new Set([...(await speaksOf(agent.id)), ...(crew ? (await crew.wrote(agent.id)).keys() : [])]) : new Set();      // (whose parts its reader may change: they make it with them)
    const stand = new Set([...its.swaps.values()].map(x => x.id)), others = new Set((its.rows || []).filter(r => (r.part && r.kind !== 'rule') || r.at !== scope).map(r => r.id)), shape = (x, kind) => { const now = its.swaps.get(x.id), mine = now && rows.get(now.id), kids = (x.kids || []).map(k => shape(k, kind));
      return { ...(mine ? { ...mine, was: { tag: x.tag, title: x.title, by: x.by }, newer: x.version > now.seen || undefined } : x), part: x.tag, off: its.off.has(x.id) || undefined, may: (!x.mine && by.has(x.creator)) || undefined, above: (kind === 'rule' && !x.mine && !by.has(x.creator)) || undefined, kids: kids.length ? kids : undefined }; };
    const out = Object.fromEntries(Object.entries(guide).map(([k, list]) => [k, list.filter(x => !stand.has(x.id) && !(others.has(x.id) && x.id !== (its.swaps.get(x.id) || {}).id)).map(x => shape(x, k))])), from = await agentsAt(its.from);
    return { guides: out, made: { for: scope === N(me.id) ? me.handle : p.byId.get(scope).handle, on: takes.has(scope), taken: takes.size, whom: [{ handle: me.handle, name: me.name || me.handle, you: true, on: takes.has(N(me.id)) }, ...runs.map(id => ({ handle: p.byId.get(id).handle, name: p.byId.get(id).name, on: takes.has(id) }))], from: from.length ? from.map(a => ({ handle: a.handle, name: a.name })) : undefined } };
  }
  // what came of it, with how many adopted it: undefined where there is nothing to tell yet
  async function cameOf(id) { const [r, n] = await Promise.all([came.of(id).catch(() => NONE), parts ? parts.held([id], null).then(x => x.n.get(id) || 0).catch(() => 0) : 0]); return n || Object.values(r).some(Boolean) ? { ...r, adopted: n, days: CAME.days, share: shareOf(r) } : undefined; }
  // who makes it, whoever made it first before the others, and whether this member says what it goes by: for its page
  async function crewOf(agent, me) {
    const ids = crew ? await crew.now(agent.id, agent.makerId) : [N(agent.makerId)], by = new Map((await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
    return { makers: ids.filter(id => by.has(id)).map((id, i) => ({ ...by.get(id), first: !i || undefined, you: (!!me && id === N(me.id)) || undefined })), ...(me && ids.includes(N(me.id)) ? { makes: true } : {}), ...((await speaks(me, agent.id)) ? { speaks: true } : {}) };
  }
  /* For the page of one agent (apps/6287.js, one): what its intents name, each with what for, the loops it could run, and, signed in, who answers as it for this member, its notebook, and what it may use and spend. null where there is no such agent for them */
  async function one(me, id, clock = 0, whose = '') {      // whose: for whom it is shown, the reader or a project they run (madeFor)
    const here = me && !me.viaKey ? me : null, agent = (await usable(here)).find(a => a.id === N(id)) || (await store.held()).of.get(N(id)) || null; if (!agent) return null;
    const { names: named, own, asks } = await reach(agent, here), [loops, conns, guide] = await Promise.all([loopsIn(here, agent, own, clock), here ? connections(here).catch(() => []) : [], guidesOf(agent, here).catch(e => { log('what guides agent ' + agent.id + ' was not read: ' + e.message); return undefined; })]), names = await shelved(here, named, conns);
    const whole$ = guide ? withLoops(guide, loops) : null, guide$ = !whole$ ? {} : here && parts ? await madeFor(agent, here, whole$, whose) : { guides: whole$ }; const makes$ = { ...(await crewOf(agent, here)), results: await cameOf(agent.id) }, scope = !price || !here ? 0 : N((spaces.find(await spaces.now(), (guide$.made || {}).for || '') || {}).id) || N(here.id), costs = price ? await price.page(here, agent, scope).catch(e => { log('what agent ' + agent.id + ' costs was not read: ' + e.message); return undefined; }) : undefined; if (costs) makes$.price = costs; if (!here) return { store: !!agent.store, names, loops, asks, ...guide$, ...makes$ };
    const proposals = await proposed(agent, here, makes$.speaks).catch(e => { log('what is proposed for agent ' + agent.id + ' was not read: ' + e.message); return undefined; });
    const far = goes ? await goes.of(agent.id, here).catch(() => new Map()) : new Map(), can = goes ? await changes(here, await armed(agent, here), await usesOf(agent, here)).catch(e => { log('what agent ' + agent.id + ' can change was not read: ' + e.message); return []; }) : [];
    const opens = agent.makerId === N(here.id) ? (await spaces.told(here)).filter(t => t.opens !== false) : [], choices = await features.choices(here), all = agent.store || agent.makerId !== N(here.id) ? null : await store.held(), there = all && all.of.get(agent.id), late = there && there.since && (there.changed || (await newest(own)) > there.since);
    // (offered: how one they made themselves stands for everybody. `there`, or `changed` since somebody said yes to it)
    return { store: !!agent.store, names, loops, asks, ...guide$, ...makes$, proposals, offered: there ? { state: late ? 'changed' : 'there', group: (all.groups.find(g => g.id === there.group) || {}).handle } : undefined, ...(await row(here, agent, { conns, opens, kinds: await kindIds().catch(() => []) })), choices, connected: choices.length, goes: can.length ? can.map(({ id, ...x }) => ({ ...x, way: far.get(id) || 'ask' })) : undefined, connections: conns.map(x => ({ handle: x.handle, name: x.name, service: x.service })), opens: opens.map(t => ({ handle: t.handle, name: t.name })), most: MOST };
  }
  const found = (all, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(); return all.find(x => x.handle.toLowerCase() === want) || null; };
  const own = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(), a = (await mine(me)).find(x => x.handle.toLowerCase() === want); if (!a) throw new Say(Sx('SayThatIsNotAnAgentOfYours', "That is not {an agent} of yours")); return a; };
  // What a member does: { do: 'new', name, about, to } | { do: 'model', agent, to } | { do: 'notebook', agent, on } | { do: 'intents', agent, text } | { do: 'remove', agent, confirmed }
  //   | { do: 'uses', agent, only, connections: [handles] } | { do: 'limit', agent, value } | { do: 'space', agent, space, on }
  //   | { do: 'gives', agent, model: an AI model they connected, on } | { do: 'givesmost', agent, value }, for whoever may give it one (asGiven). An agent somebody else shares: its model and its notebook, for themselves. One everybody may ask: what it may use
  //   and spend too, each member for themselves alone. { do: 'maker', agent, who: a handle, on }: somebody who makes it too, or no longer does. { do: 'loop', agent, loop: the hashtag of one it could run, clock: how many minutes their clock is behind UTC } starts it for whoever asks
  // (back: the whole address of an agent's page for somebody, which Stripe leads back to. What one costs: apps/7694826.price.js)
  async function act(site, me, body, back = async () => '') {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), does = String(body && body.do || '');
    if (!at[BORN.list] || !at[BORN.model]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
    const toId = async typed => { const t = String(typed ?? '').replace(/^@/, '').trim(); if (!t) return 0; const id = await features.choiceId(me, t); if (!id) throw new Say(Sx('SayChooseAnAIModelYouHaveConnectedOrOneOfItsVer9xhv', "Choose {an AI model} you have connected, or one of its {versions}")); return id; };
    const setModel = async (run, agentId, to) => { const had = await mench.links(run, { entity_type: INCLUDE, entity_in: at[BORN.model], alone: true, entity_out: agentId, entity_creator: me.id }, 'l.id, l.num', 'l.id');
      if (to ? had.length === 1 && N(had[0].num) === to : !had.length) return 0;
      for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (to) await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.model], entity_out: agentId, num: to });
      return had.length + (to ? 1 : 0); };
    if (does === 'new') {
      needs(me, 'MayMakeAgents'); const name = nameOf(body.name), about = String(body.about ?? '').replace(/\r/g, '').trim().slice(0, MOST.about), to = await toId(body.to);
      if (name.length < 2) throw new Say(Sx('SayGiveTheAgentAName', "Give the {agent} a name"));
      const origin = body.from ? found(await usable(me), body.from) : null; if (body.from && !origin) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}"));
      if ((await mine(me)).length >= MOST.agents) throw new Say(Sx('SayYouHaveAgentsTheMostOneMemberKeepsRemoveOneF0ts3', "You have {} {agents}, the most one {member} keeps: remove one first", MOST.agents));
      const made = await write(async run => {
        const handle = await freeHandle(run, name);
        const id = await add(run, site, me.id, ENTITY, { value: '@' + handle + '\n' + picture('PictureOfAnAgent') + '\n' + name + (about ? '\n' + about : '') });
        await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.list], entity_out: id });
        if (to) await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.model], entity_out: id, num: to });
        if (origin) await add(run, site, me.id, ID.FOLLOW, { entity_in: origin.id, entity_out: id });      // (begun from another: it follows it, and goes by whatever that one goes by)
        return { id, handle };
      });
      log('member ' + me.id + ' made an agent (entity ' + made.id + ')');
      return { ok: true, agent: made.handle };
    }
    // which of what guides it disagree: asked of a model of their own, at their press (apps/7694826.disagree.js)
    if (does === 'disagree') { if (!disagree) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet")); return disagree.find(site, me, { agent: body.agent, whose: body.for, to: body.to }); }
    // taken on, a part left out or taken in again, and theirs kept in the place of one that was changed since (apps/7694826.parts.js)
    if (price && ['price', 'pay', 'paid', 'stoppay', 'goonpay'].includes(does)) { const a = found(await usable(me), body.agent); if (!a) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}")); return price.act(site, me, a, body, back); }
    if (['adopt', 'part', 'keep'].includes(does)) {
      const a = found(await usable(me), body.agent); if (!a) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}")); const costs = price && does === 'adopt' ? (await price.prices()).get(a.id) : null;
      if (costs) { const w = await parts.whom(me, body.for), how = await price.covered(a.id, costs, [w.id]); if (body.on ? !how : how === 'paid') throw new Say(body.on ? await price.says(a.name, costs) : Sx('SayItIsPaidForStopPayingFirst3oin', "It is paid for. Stop paying first")); } if (!parts) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
      const idOf = async tag => { const [x] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id'); if (!x) throw new Say(Sx('SayThatPartIsNoLongerThere', "That part is no longer there")); return N(x.id); };
      const n = does === 'adopt' ? await parts.adopt(site, me, a, body.for, !!body.on) : does === 'part' ? await parts.leave(site, me, a, body.for, await idOf(body.part), !!body.out) : (await parts.keep(site, me, await idOf(body.own), await idOf(body.part)), 1);
      log('member ' + me.id + ' ' + { adopt: body.on ? 'took on' : 'let go of', part: body.out ? 'left a part out of' : 'took a part in again of', keep: 'kept their own in' }[does] + ' agent ' + a.id); return { ok: true, agent: a.handle, interactions: n };
    }
    // one more who makes it, or one who does no longer (apps/7694826.makers.js)
    if (does === 'maker') {
      const a = found(await usable(me), body.agent); if (!a || !crew) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}"));
      const n = await crew.name(site, me, a, body.who, !!body.on); if (n) log('member ' + me.id + (body.on ? ' named' : ' took out') + ' a maker of agent ' + a.id); return { ok: true, agent: a.handle, interactions: n };
    }
    const any = found(await usable(me), body.agent), gives = ['gives', 'givesmost'].includes(does) && !!any && (await asGiven(any)).by.includes(N(me.id)), agent = any && (['model', 'notebook', 'intents', 'loop', 'goes'].includes(does) || (any.store && ['uses', 'limit'].includes(does)) || gives) ? any : await own(me, body.agent);
    const says = async (what, of) => await mench.links(q, { entity_type: INCLUDE, entity_in: what, alone: true, entity_out: of, entity_creator: me.id }, 'l.id, l.entity_in, l.entity_out, l.num, l.value', 'l.id');      // what they said of it
    if (does === 'uses') {                                   // the connections it may use: whichever its member may, or those chosen and no others
      if (!at[BORN.uses] || !at[BORN.connections]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
      const want = new Set((Array.isArray(body.connections) ? body.connections : []).map(h => String(h).replace(/^@/, '').toLowerCase())), chose = body.only ? (await connections(me)).filter(c => want.has(String(c.handle).toLowerCase())) : [];
      return { ok: true, agent: agent.handle, interactions: await linksSet(site, me, await says(at[BORN.uses], agent.id), !body.only ? [] : [N(at[BORN.connections]), ...chose.map(c => N(c.id))].map(num => ({ entity_in: at[BORN.uses], entity_out: agent.id, num }))) };
    }
    if (does === 'limit') {
      if (!at[BORN.limit]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
      const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), v = typed === '' ? null : Number(typed); if (v !== null && !(Number.isFinite(v) && v > 0 && v < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
      return { ok: true, agent: agent.handle, interactions: await linksSet(site, me, await says(at[BORN.limit], agent.id), v === null ? [] : [{ entity_in: at[BORN.limit], entity_out: agent.id, value: String(Math.round(v * 100) / 100) }]) };
    }
    if (gives) needs(me, 'MayPayForAgents');
    if (gives && does === 'gives') {                         // an AI model of theirs, for whoever asks it: the agent stands under that connection, or no longer does
      const c = (await models.mine(me)).find(x => x.app.handle.toLowerCase() === String(body.model || '').replace(/^@/, '').toLowerCase()); if (!c) throw new Say(Sx('SayConnectThatAIModelFirst5o7h', "Connect that {AI model} first"));
      const n = await linksSet(site, me, await says(c.conn, agent.id), body.on ? [{ entity_in: c.conn, entity_out: agent.id }] : []); if (n) log('member ' + me.id + (body.on ? ' gives' : ' no longer gives') + ' agent ' + agent.id + ' their connection to @' + c.app.handle);
      return { ok: true, agent: agent.handle, interactions: n };
    }
    if (gives) {                                              // the most that may cost them in 30 days. Emptied, it is what Mench holds for every agent
      const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), v = typed === '' ? null : Number(typed); if (v !== null && !(Number.isFinite(v) && v > 0 && v < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
      return { ok: true, agent: agent.handle, interactions: await linksSet(site, me, await says(at[BORN.gives], agent.id), v === null ? [] : [{ entity_in: at[BORN.gives], entity_out: agent.id, value: String(Math.round(v * 100) / 100) }]) };
    }
    if (does === 'space') {                                   // a space they are in: its members may ask the agent
      const t = spaces.find(await spaces.now(), body.space), opens = t && (await spaces.told(me)).some(x => N(x.id) === N(t.id) && x.opens !== false); if (!opens) throw new Say(Sx('SayShareAnAgentWithASpaceYouAreIn', "Share {an agent} with {a space} you are in"));
      return { ok: true, agent: agent.handle, interactions: await linksSet(site, me, await says(agent.id, N(t.id)), body.on ? [{ entity_in: agent.id, entity_out: N(t.id) }] : []) };
    }
    if (does === 'loop') {                                    // one of the loops it could run, begun as a loop of the member's own: this agent does it, and they alone read what comes of it. It leads to the one it goes by where whoever runs Mench wrote that, or they themselves: what is made better there is what runs. Words of anybody else are written as they were read
      const { own: its } = await reach(agent, me), x = (await loopsIn(me, agent, its, body.clock)).find(l => l.tag.toLowerCase() === String(body.loop || '').replace(/^#/, '').toLowerCase()); if (!x) throw new Say(Sx('SayThatIsNoLoopOfThisAgent', "That is no {loop} of this {agent}")); if (x.on) return { ok: true, agent: agent.handle, loop: x.on, interactions: 0 };
      const [u] = await mench.entities(q, { id: N((await idsOf(q, ['loops'])).loops) || 0 }, 'handle'), done = await publish(site, me, doing.loopText({ name: x.name, does: [N(me.id), ...(await makers()).map(N)].includes(x.by) ? '#' + x.tag : x.does, when: x.cron, loops: u.handle, agent: agent.handle, me: me.handle })); log('member ' + me.id + ' started a loop of agent ' + agent.id);
      return { ok: true, agent: agent.handle, loop: done.hashtag, interactions: done.interactions || 1 };
    }
    if (does === 'goes') {                                    // how far it may go in one app: whoever asks it says so for themselves (apps/7694826.goes.js)
      if (!goes) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet")); const to = (await changes(me, await armed(agent, me), await usesOf(agent, me))).find(x => x.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()); if (!to) throw new Say(Sx('SayItChangesNothingThere', "It changes nothing there"));
      return { ok: true, agent: agent.handle, interactions: await goes.set(site, me, agent.id, to.id, String(body.to || ''), to.outside) };
    }
    if (does === 'model') return { ok: true, agent: agent.handle, interactions: await write(async run => setModel(run, agent.id, await toId(body.to))) };
    if (does === 'notebook') return { ok: true, agent: agent.handle, interactions: body.on ? ((await notebookOf(me, agent)).on ? 0 : await notebookSet(site, me, agent, 0)) : await notebookSet(site, me, agent, null) };
    if (does === 'intents') {                                  // their own words become the notebook; emptied, it is on and empty
      const words = String(body.text ?? '').replace(/\r/g, '').trim().slice(0, MOST.notebook + 300), nb = await notebookOf(me, agent);
      if (!words) return { ok: true, agent: agent.handle, interactions: await notebookSet(site, me, agent, 0) };
      if (nb.on && nb.id && words === nb.text) return { ok: true, agent: agent.handle, interactions: 0 };
      const alone = await forAlone(me), [nu] = await mench.entities(q, { id: at[BORN.notebooks] || 0 }, 'handle'); if (!alone || !nu) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
      const done = await publish(site, me, [Sx('SayNotebookOf9fu7', "{Notebook} of {}", agent.name), words.split('\n').map(l => (/^[;:,.=]?[@#]/.test(l.trim()) ? '· ' + l.trim() : l)).join('\n'), '@' + nu.handle + numbersOf(nb.from), '@' + agent.handle, alone].join('\n'));
      return { ok: true, agent: agent.handle, interactions: 1 + await notebookSet(site, me, agent, N(done.id)) };
    }
    if (does === 'remove') {
      if (!body.confirmed) { const n = price ? await price.payers(agent.id) : 0; return { ok: false, ask: [Sx('SayRemoveTheAgentIntentsThatReferenceItAreThenA8rbp', "Remove the {agent} {}? {Intents} that reference it are then answered by nobody as it. Its {entity}, its {notebook} and the {intents} that name it stay on {Mench}.", agent.name), ...(n ? [price.leave(n)] : [])].join(' ') }; }
      if (price) await price.free(agent.id);      // (who pays for it is charged no more: where Stripe cannot be told, it stays)
      const n = await write(async run => { const had = await mench.links(run, { entity_in: at[BORN.list], entity_out: agent.id, entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'id');
        for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); return had.length; });
      return { ok: true, agent: agent.handle, interactions: n, removed: true };
    }
    throw new Say(Sx('SayThatIsNotSomethingAnAgentDoesHere', "That is not something {an agent} does here"));
  }
  // everything that guides an agent, in full, as it answers this member or a project they run: { agent, parts: [{ kind, tag, title, words, by }] }, the rules first. What is off is left out
  async function written(me, handle, whose = '') {
    const a = found(await usable(me), handle); if (!a || !parts) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}")); const { guides: g } = await madeFor(a, me, await guidesOf(a, me), whose), flat = [], walk = (list, kind) => { for (const x of list || []) { if (!x.off && !flat.some(y => y.id === x.id)) flat.push({ id: x.id, kind, tag: x.tag, title: x.title, by: x.by }); walk(x.kids, kind); } };
    for (const k of ['rule', 'skill', 'goal', 'loop']) walk(g[k], k); const rows = new Map((flat.length ? await mench.intents(q, { id: flat.map(x => x.id), body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator') : []).map(r => [N(r.id), r])), out = [];
    for (const x of flat) { const r = rows.get(x.id), t = r ? await readAs(r, me) : null; if (t) out.push({ kind: x.kind, tag: x.tag, title: x.title, by: x.by, words: t.split('\n').slice(1).filter(l => !/^[ \t]*[+;:!?.,=|_~^*]?[@#][\w]+[ \t]*$/.test(l)).join('\n').trim() }); }
    return { agent: a, parts: out };
  }
  const disagree = asks ? require('./7694826.disagree')({ ai: asks, parts: written, Say, Refuse, log }) : null;
  /* A part of an agent, as somebody begins to change it for themselves or for a project they run: { text: its words with what it references, and the lines that put it in the place of the part, for the writing window }; and, where theirs stands there
     already, both as they read: { own: { tag, text }, now: { tag, text } } */
  async function partOf(me, { agent: handle, part, whose = '', own = '' }) {
    const a = found(await usable(me), handle), read = async tag => { const [r] = await mench.intents(q, { named: String(tag || '').replace(/^#/, ''), body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator'), text = r ? await readAs(r, me) : null; if (text === null || text === undefined) throw new Say(Sx('SayThatPartIsNoLongerThere', "That part is no longer there")); return { tag: r.hashtag, text: String(text).replace(/\r/g, '') }; };
    if (!a || !parts) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}")); const x = await read(part), w = await parts.whom(me, whose), p = await spaces.now(), kept = x.text.split('\n').filter(l => !/^\s*[;:]@/.test(l)).join('\n').trimEnd();
    return { ok: true, text: kept + '\n!#' + x.tag + '\n;@' + (w.you ? me.handle : p.byId.get(w.id).handle), ...(own ? { own: await read(own), now: x } : {}) };
  }
  const count = async me => (await mine(me)).length;
  /* The agents that answer whoever asks them with an AI model they were given, for the menu of the New window (server.js, aiList): those whoever runs Mench made, in the order they stand in. One a member made is found in Marketplace and by
     its handle, since a model its maker gives it is no reason to stand in everybody's window. [{ id, handle, name, cover, about }] */
  const answering = async (most = 6) => { const all = models ? [...(await store.held()).of.values()].filter(a => !a.since) : [], given = all.length ? await models.given(await Promise.all(all.map(asGiven))) : new Map(); return all.filter(a => given.has(a.id)).slice(0, most).map(a => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: store.short(a) })); };
  return { unpaid, paidInto, crew, speaks, speaksOf, shelf, one, shelved, lately, faces, ready, whyNot, says, asGiven, givesMost, makerPays, answering, store, reach, armed, onWeb, roleOf, told, near, toldOutside, offered, mine, usable, named, close, among, inRoom, every, asked, chosen, modelOf, usesOf, limitOf, over, notebookOf, intentKeep, loopBooks, loopBook, loopKeep, loopAct, page, act, count, partOf };
};

module.exports = Object.assign(agentsOf, { BORN, MOST, roleText, loopText, intentOf, nameOf });
