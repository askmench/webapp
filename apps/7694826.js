// App 7694826 on mench.com: Custom Agents (@CustomAgents), with Agent Notebooks (@AgentAndLoopNotebooks).
// What Mench is, in full: https://mench.com/about
//
// An agent is an entity its member makes: a model, its instructions, skills and knowledge, referenced anywhere. Each keeps
// intents between runs and starts the next run from them; its member can read, edit or clear them.
//
// Kept wholly on Mench:
//
//   @CustomAgents      the app, and the list: an agent is an entity its member made, placed under it by them
//   an agent           an entity: its name, its picture, and what it is for (its description, told to the model as its role)
//   @AgentModel        says of an agent (listed.js) which AI app, or which one version of it, answers as it: that is its number.
//                      With none, its maker's Default AI answers (apps/3895805.js)
//   its skills         the intents of its maker that reference @Skill and the agent: how it answers and what it knows. They are told
//                      when the agent answers (apps/7723776.context.js). Any other intent that names it asks it something
//   @AgentConnections  says of an agent which connection of its maker's it may use, one line for each: that is its number. With one that
//                      names @Connections, the list of all of them, it may use those alone; without, whichever its member may
//   @AIAgentBudget     says of an agent, by its maker, the most the answers written as it may cost in any 30 days, in US dollars,
//                      whoever asked and whoever paid: that is its value. Past it, it answers nobody
//   a space            placed under the agent by its maker, as a space is under a connection that is shared with it. Whoever opens
//                      that space, or one under it, may ask the agent: answered by an AI model they connected themselves, or by one
//                      shared with the space, and told of its context what everybody who reads the answer may read. Each has a
//                      notebook with it of their own. What the agent is stays its maker's to change
//   @AgentAndLoopNotebooks  says of an agent, by its maker (or by another who asks it), that it keeps a notebook for them, its number the
//                      intent that holds it (none yet: no number). Taken back, it keeps none.
//                      A loop keeps one the same way: its intent on that list, put there by its writer, says that it does, and once more for
//                      each AI app that answers it, that app's id its value, which intent holds what that app wrote down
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
const mench = require('../interactions');
const Sx = require('../say');
const spaces = require('../spaces');
const skill = require('../skills').reads({ KeepTheNotebookOfALoop: { needs: 'most', may: 'notebook', holds: ['"notebook"'] }, AnswerAsAnAgent: { needs: 'agent, about, keeps, notebook', may: 'name, maker, most', holds: ['"notebook"'] } });      // what a model is told, as Mench has it
const ID = require('../ids'), { INCLUDE, REPLY, LISTED_INTENT: LISTED } = ID;
const N = Number;

const BORN = { list: 'customagents', model: 'agentmodel', notebooks: 'agentnotebooks', uses: 'agentconnections', limit: 'aiagentbudget', connections: 'pmsconnections' };
const MOST = Object.assign(require('../numbers')({ agents: 'AgentsOfAMember', name: 'CharactersInTheNameOfAnAgent', about: 'CharactersInWhatAnAgentIsFor', notebook: 'CharactersAnAgentWritesDown',
  told: 'CharactersToldOfANotebook' }), { skills: 16000, space: 6000 });      // in characters, but for agents. (skills, space: what it is told of each when it answers outside Mench)

/* What the model is told when it answers as an agent, before the intent (pure). notebook: { on, text } */
const roleText = (agent, notebook) => skill('AnswerAsAnAgent', { agent: agent.handle, name: agent.name, maker: agent.maker, about: String(agent.about || '').trim().slice(0, MOST.about),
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
     connections(me)                    the connections a member made: [{ id, handle, name, service }]
     paidAs(agent's id)                 what the answers written as an agent cost in the last 30 days, in US dollars
     publish(site, me, text)            an intent of the member's own
     context                            the one rule of what a model is told (apps/7723776.context.js)
     ENTITY, REMOVAL, Say, Refuse */
const agentsOf = ({ q, idsOf, write, add, freeHandle, features, context = null, readAs, keep, forAlone, publish, madeFrom = async () => [], numbersOf = () => '', kindIds = async () => [], connections = async () => [], paidAs = async () => 0, ENTITY = ID.ENTITY, REMOVAL = ID.REMOVAL, Say, Refuse, log = () => {} }) => {
  const ids = () => idsOf(q, Object.values(BORN));
  const wordsOf = text => { const lines = String(text || '').replace(/\r/g, '').split('\n').slice(1), end = lines.findIndex(l => /^[;:,.]?[@#][A-Za-z0-9]+(?: [0-9 ]+)?$/.test(l.trim())); return (end < 0 ? lines : lines.slice(0, end)).join('\n').trim(); };

  // the agents a member made: the entities they placed under the list themselves. [{ id, handle, name, cover, about, maker, makerId }]
  async function mine(me) {
    const at = await ids(); if (!me || !at[BORN.list]) return [];
    return (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at[BORN.list], type: INCLUDE, creator: me.id, 'u.creator': me.id, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`, 'l.id', MOST.agents))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: me.handle, makerId: N(me.id) }));
  }
  // those others share with a space the member opens, or with one above it, each with those spaces: [{ ..., spaces: [{ id, handle, name }] }]
  async function theirs(me) {
    const at = await ids(), inSpaces = me && at[BORN.list] ? await spaces.told(me) : []; if (!inSpaces.length) return [];
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about, u.creator, w.handle AS maker, s.entity_out AS space FROM mench.links s JOIN mench.entities u ON u.id = s.entity_in AND u.creator = s.creator JOIN mench.entities w ON w.id = u.creator
      WHERE s.entity_out = ANY($1::bigint[]) AND s.type = $2 AND s.creator <> $3 AND s.intent_in IS NULL AND s.intent_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links l WHERE l.entity_in = $4 AND l.entity_out = u.id AND l.type = $2 AND l.creator = u.creator AND l.intent_in IS NULL AND l.intent_out IS NULL) ORDER BY s.id LIMIT 200`, [inSpaces.map(t => N(t.id)), INCLUDE, me.id, at[BORN.list]]), out = new Map();
    for (const r of rows) { const t = inSpaces.find(x => N(x.id) === N(r.space)), a = out.get(N(r.id)) || { id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, maker: r.maker, makerId: N(r.creator), spaces: [] };
      a.spaces.push({ id: N(t.id), handle: t.handle, name: t.name }); out.set(a.id, a); }
    return [...out.values()].slice(0, MOST.agents);
  }
  // whom a member may ask: their own first
  const usable = async me => { const [own, shared] = await Promise.all([mine(me), theirs(me)]); return [...own, ...shared]; };
  // the agent an intent asks: one its writer may ask that it references, or one that the answer it replies to was written as
  // (`wholes`: the answers whose ideas it replies to, since an idea does not name the agent)
  async function asked(me, intentId, refs, wholes = []) {
    const all = await usable(me); if (!all.length) return null;
    const named = all.find(a => (refs || []).includes(a.id)); if (named) return named;
    const [r] = await q(`SELECT m.entity_in FROM mench.links m WHERE m.entity_in = ANY($2::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL AND (m.intent_in = ANY($4::bigint[])
      OR m.intent_in IN (SELECT l.intent_out FROM mench.links l WHERE l.intent_in = $1 AND l.intent_out IS NOT NULL AND l.type = ANY($3) AND l.entity_in IS NULL AND l.entity_out IS NULL)) ORDER BY m.id LIMIT 1`, [intentId, all.map(a => a.id), [REPLY], wholes]);      // (a community note asks nobody)
    return r ? all.find(a => a.id === N(r.entity_in)) || null : null;
  }
  // the AI app or the version chosen to answer as an agent: by whoever asks, for themselves, else by its maker. 0 where nobody chose
  async function chosen(me, agent) {
    const at = await ids(), [l] = at[BORN.model] ? await mench.links(q, { type: INCLUDE, entity_in: at[BORN.model], alone: true, entity_out: agent.id, creator: [me.id, agent.makerId || me.id], num: mench.SOME, given: { me: me.id } }, 'l.num', '(l.creator = :me) DESC, l.id DESC', 1) : [];
    return l ? N(l.num) : 0;
  }
  // who answers as an agent: what was chosen while whoever asks has it connected, else their Default AI. Null where they connected no AI app
  const modelOf = async (me, agent) => features.resolve(me, await chosen(me, agent));
  // the connections an agent may use, as its maker chose: a Set of their ids, or null for whichever its member may
  async function usesOf(agent) {
    const at = await ids(); if (!agent || !at[BORN.uses]) return null;
    const rows = await mench.links(q, { type: INCLUDE, entity_in: at[BORN.uses], alone: true, entity_out: agent.id, creator: agent.makerId, num: mench.SOME }, 'l.num'), all = rows.map(r => N(r.num)), only = N(at[BORN.connections]);
    return only && all.includes(only) ? new Set(all.filter(id => id !== only)) : null;
  }
  // the most the answers written as it may cost in 30 days, in US dollars; null where its maker set none
  async function limitOf(agent) {
    const at = await ids(), [l] = agent && at[BORN.limit] ? await mench.links(q, { type: INCLUDE, entity_in: at[BORN.limit], alone: true, entity_out: agent.id, creator: agent.makerId }, 'l.value', 'l.id + 0 DESC', 1) : [], v = l ? Number(String(l.value || '').replace(/[$,\s]/g, '')) : 0;
    return Number.isFinite(v) && v > 0 ? v : null;
  }
  // whether that limit is reached: { cap, spent }, or null
  async function over(agent) { const cap = await limitOf(agent); if (!cap) return null; const spent = await paidAs(agent.id); return spent >= cap ? { cap, spent } : null; }
  /* What it is told besides its role when it answers somebody outside Mench for this space: { skills, space }, each [{ when, words }]. Its skills, where everyone
     may read them or they are kept to that space: what its maker keeps to themselves is not said to a stranger. And what whoever runs the space wrote of it for
     everyone. What shares words with what was said (`asked`) comes first, as everywhere (apps/7723776.context.js). With no agent, where Genie AI is who answers: the second alone */
  async function toldOutside(me, agent, space, asked = '') {
    const [[a], [t]] = await Promise.all([agent ? context.readEntities([agent.id]) : [], space ? context.readEntities([N(space)]) : []]), told = new Set();
    const of = async (u, how) => { if (!u) return []; const got = await context.intentsOf(u, { me, asked, told, ...how }); for (const id of got.ids) told.add(id); return got.list.map(x => ({ when: x.when, words: x.words })); };
    return { skills: await of(a, { them: { who: [N(me.id)], spaces: [N(space)].filter(Boolean) }, agent: true, room: MOST.skills }), space: t ? await of(t, { them: { open: true }, by: context.runnersOf(t), room: MOST.space }) : [] };
  }
  // The member's agents, for whoever gives one a number of this space: each with the model that answers as it, how many skills it has and how many of them are told there
  async function offered(me, space) {
    const count = async (u, them) => (await context.intentsOf(u, { me, them: { who: [N(me.id)], ...them }, asked: '', room: MOST.skills, told: new Set(), agent: true })).n;
    return Promise.all((await mine(me)).map(async a => { const [m, [u]] = await Promise.all([modelOf(me, a).catch(() => null), context.readEntities([a.id])]);
      return { id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? m.name : '', skills: u ? await count(u, {}) : 0, told: u ? await count(u, { spaces: [N(space)].filter(Boolean) }) : 0 }; }));
  }
  // an agent's notebook: { on, id, hashtag, text, mine, link, from } (on: it keeps one; id 0: nothing written in it yet; from: the closed intents something in it came from)
  async function notebookOf(me, agent) {
    const at = await ids(), off = { on: false, id: 0, hashtag: '', text: '', mine: false, link: 0, from: [] }; if (!at[BORN.notebooks]) return off;
    const [l] = await mench.links(q, { type: INCLUDE, entity_in: at[BORN.notebooks], alone: true, entity_out: agent.id, creator: me.id }, 'l.id, l.num', 'l.id + 0 DESC', 1);
    if (!l) return off;
    const [row] = N(l.num) ? await mench.intents(q, { id: N(l.num) }, 'id, hashtag, body, creator') : [], text = row ? await readAs(row, me) : null;
    return text === null ? { ...off, on: true, link: N(l.id) } : { from: await madeFrom(row.id, at[BORN.notebooks]), on: true, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id, link: N(l.id) };
  }
  // the notebook is this intent from now on (0: on and empty; null: it keeps none): the link before it is replaced
  async function notebookSet(site, me, agent, intentId) {
    const at = await ids();
    return write(async run => {
      const had = await mench.links(run, { type: INCLUDE, entity_in: at[BORN.notebooks], alone: true, entity_out: agent.id, creator: me.id }, 'l.id, l.num', 'l.id');
      if (intentId === null ? !had.length : had.length === 1 && N(had[0].num || 0) === N(intentId || 0)) return 0;
      for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (intentId !== null) await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.notebooks], entity_out: agent.id, num: N(intentId) || null });
      return had.length + (intentId === null ? 0 : 1);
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
    const rows = await mench.links(q, { type: LISTED, entity_out: at[BORN.notebooks], entity_in: me.id, creator: me.id, intent_out: intents.map(N), intent_in: mench.NONE }, 'l.id, l.intent_out, l.num, l.value', 'l.id');
    const held = new Map((rows.some(r => N(r.num)) ? await mench.intents(q, { id: rows.map(r => N(r.num)).filter(Boolean) }, 'id, hashtag, body, creator') : []).map(p => [N(p.id), p]));
    for (const r of rows) { const book = out.get(N(r.intent_out)) || { on: false, books: [] }, app = N(r.value); if (!app) book.on = true; else { const row = held.get(N(r.num)), text = row ? await readAs(row, me) : null; book.books = [...book.books.filter(b => b.app !== app), ...(text === null ? [] : [{ app, id: N(row.id), hashtag: row.hashtag, text: wordsOf(text), mine: N(row.creator) === me.id }])]; } out.set(N(r.intent_out), book); }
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
      const had = (await mench.links(run, { type: LISTED, entity_out: at[BORN.notebooks], entity_in: me.id, creator: me.id, intent_out: N(intent), intent_in: mench.NONE }, 'l.id, l.num, l.value', 'l.id')), of = had.filter(l => (app ? N(l.value) === N(app) || (alone && N(l.value)) : to ? !N(l.value) : true));
      if (app ? of.length === (to ? 1 : 0) && (!to || N(of[0].num) === N(to)) : to ? of.length === 1 : !of.length) return 0;
      for (const l of of) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (to) await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: at[BORN.notebooks], intent_out: N(intent), num: app ? N(to) : null, value: app ? String(N(app)) : null });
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

  // What the app shows a member: their agents, each with who answers as it, its notebook, how many skills it has, the
  // connections it may use, what it may spend and the spaces it is shared with; and the agents others share with their spaces
  async function page(site, me) {
    const at = await ids(), named = async id => id ? (await mench.entities(q, { id }, `handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about`))[0] || null : null;
    const app = await named(at[BORN.list]); if (!app) return { ok: false, error: Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet") };
    const all = await usable(me), out = [], kinds = await kindIds().catch(() => []), conns = await connections(me).catch(() => []), opens = (await spaces.told(me)).filter(t => t.opens !== false);
    for (const a of all) {
      const own = a.makerId === N(me.id);
      const m = await modelOf(me, a).catch(() => null), nb = await notebookOf(me, a);
      // its skills: their intents that name it and reference @Skill on a line of its own
      const [c] = kinds.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: a.id, entity_out: mench.NONE, intent_out: mench.NONE, 'p.creator': a.makerId, if: `EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = ANY(:kinds::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { kinds } }, 'count(DISTINCT p.id)::int AS n') : [];
      const uses = own ? await usesOf(a) : null, cap = own ? await limitOf(a) : null, shared = own && opens.length ? new Set((await mench.links(q, { entity_in: a.id, type: INCLUDE, creator: me.id, entity_out: opens.map(t => N(t.id)), alone: true }, 'entity_out')).map(r => N(r.entity_out))) : new Set();
      out.push({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, model: m ? { to: m.how === 'chosen' ? m.handle : '', name: m.name, handle: m.handle } : null,
        notebook: { on: nb.on, text: nb.text, chars: nb.text.length, mine: nb.mine, intent: nb.hashtag }, intents: c ? c.n : 0,
        ...(own ? { uses: uses ? conns.filter(x => uses.has(N(x.id))).map(x => x.handle) : null, limit: { cap, spent: Math.round(await paidAs(a.id).catch(() => 0) * 1e4) / 1e4 }, spaces: opens.filter(t => shared.has(N(t.id))).map(t => ({ handle: t.handle, name: t.name, cover: t.cover || '' })) }
          : { maker: a.maker, spaces: a.spaces.map(t => ({ handle: t.handle, name: t.name })) }) });
    }
    return { ok: true, app, notebooks: await named(at[BORN.notebooks]), agents: out, most: MOST, choices: await features.choices(me), connected: (await features.choices(me)).length, connections: conns.map(x => ({ handle: x.handle, name: x.name, service: x.service })), opens: opens.map(t => ({ handle: t.handle, name: t.name })) };
  }
  const found = (all, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(); return all.find(x => x.handle.toLowerCase() === want) || null; };
  const own = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(), a = (await mine(me)).find(x => x.handle.toLowerCase() === want); if (!a) throw new Say(Sx('SayThatIsNotAnAgentOfYours', "That is not {an agent} of yours")); return a; };
  // What a member does: { do: 'new', name, about, to } | { do: 'model', agent, to } | { do: 'notebook', agent, on } | { do: 'intents', agent, text } | { do: 'remove', agent, confirmed }
  //   | { do: 'uses', agent, only, connections: [handles] } | { do: 'limit', agent, value } | { do: 'space', agent, space, on }. An agent somebody else shares: its model and its notebook, for themselves
  async function act(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), does = String(body && body.do || '');
    if (!at[BORN.list] || !at[BORN.model]) throw new Say(Sx('SayCustomAgentsIsNotReadyOnThisMenchYet6g81', "{Custom Agents} is not ready on this {Mench} yet"));
    const toId = async typed => { const t = String(typed ?? '').replace(/^@/, '').trim(); if (!t) return 0; const id = await features.choiceId(me, t); if (!id) throw new Say(Sx('SayChooseAnAIModelYouHaveConnectedOrOneOfItsVer9xhv', "Choose {an AI model} you have connected, or one of its {versions}")); return id; };
    const setModel = async (run, agentId, to) => { const had = await mench.links(run, { type: INCLUDE, entity_in: at[BORN.model], alone: true, entity_out: agentId, creator: me.id }, 'l.id, l.num', 'l.id');
      if (to ? had.length === 1 && N(had[0].num) === to : !had.length) return 0;
      for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (to) await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.model], entity_out: agentId, num: to });
      return had.length + (to ? 1 : 0); };
    if (does === 'new') {
      const name = nameOf(body.name), about = String(body.about ?? '').replace(/\r/g, '').trim().slice(0, MOST.about), to = await toId(body.to);
      if (name.length < 2) throw new Say(Sx('SayGiveTheAgentAName', "Give the {agent} a name"));
      if ((await mine(me)).length >= MOST.agents) throw new Say(Sx('SayYouHaveAgentsTheMostOneMemberKeepsRemoveOneF0ts3', "You have {} {agents}, the most one {member} keeps: remove one first", MOST.agents));
      const made = await write(async run => {
        const handle = await freeHandle(run, name);
        const id = await add(run, site, me.id, ENTITY, { value: '@' + handle + '\n' + 'far fa-user-gear' + '\n' + name + (about ? '\n' + about : '') });
        await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.list], entity_out: id });
        if (to) await add(run, site, me.id, INCLUDE, { entity_in: at[BORN.model], entity_out: id, num: to });
        return { id, handle };
      });
      log('member ' + me.id + ' made an agent (entity ' + made.id + ')');
      return { ok: true, agent: made.handle };
    }
    const agent = ['model', 'notebook', 'intents'].includes(does) ? found(await usable(me), body.agent) || await own(me, body.agent) : await own(me, body.agent);
    const says = async (what, of) => await mench.links(q, { type: INCLUDE, entity_in: what, alone: true, entity_out: of, creator: me.id }, 'l.id, l.entity_in, l.entity_out, l.num, l.value', 'l.id');      // what they said of it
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
    if (does === 'space') {                                   // a space they are in: its members may ask the agent
      const t = spaces.find(await spaces.now(), body.space), opens = t && (await spaces.told(me)).some(x => N(x.id) === N(t.id) && x.opens !== false); if (!opens) throw new Say(Sx('SayShareAnAgentWithASpaceYouAreIn', "Share {an agent} with {a space} you are in"));
      return { ok: true, agent: agent.handle, interactions: await linksSet(site, me, await says(agent.id, N(t.id)), body.on ? [{ entity_in: agent.id, entity_out: N(t.id) }] : []) };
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
      if (!body.confirmed) return { ok: false, ask: Sx('SayRemoveTheAgentIntentsThatReferenceItAreThenA8rbp', "Remove the {agent} {}? {Intents} that reference it are then answered by nobody as it. Its {entity}, its {notebook} and the {intents} that name it stay on {Mench}.", agent.name) };
      const n = await write(async run => { const had = await mench.links(run, { entity_in: at[BORN.list], entity_out: agent.id, type: INCLUDE, creator: me.id, alone: true }, 'id');
        for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); return had.length; });
      return { ok: true, agent: agent.handle, interactions: n, removed: true };
    }
    throw new Say(Sx('SayThatIsNotSomethingAnAgentDoesHere', "That is not something {an agent} does here"));
  }
  const count = async me => (await mine(me)).length;
  return { toldOutside, offered, mine, usable, asked, chosen, modelOf, usesOf, limitOf, over, notebookOf, intentKeep, loopBooks, loopBook, loopKeep, loopAct, page, act, count };
};

module.exports = Object.assign(agentsOf, { BORN, MOST, roleText, loopText, intentOf, nameOf });
