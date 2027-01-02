// App 3541686 on mench.com: Messages (@Messages).
// The chats members have with each other and with an AI: intents limited to the same few people, read as conversations.
'use strict';
const mench = require('../interactions'), spaces = require('../spaces'), zones = require('../zones');
const born = require('../born'), mail = require('./7817864'), pub = require('../publish'), skills = require('../skills'), { CHOICE, ANSWERS } = require('../readers'), { SAID } = require('./3895805.tally'), kept = require('./7704290'), cron = require('./3904406.cron'), { unsaid } = require('./5699954'), { wordsAlone } = require('./44403.names');
const Sx = require('../say');
const { LISTED_INTENT } = require('../ids');
const MAY = require('../numbers')({ text: 'CharactersInAMessage', people: 'MembersInAChat', files: 'FilesInAMessage', goesOn: ['HoursATalkGoesOn', 3600000], earlier: 'EarlierTalksTold', shown: 'CharactersOfAMessageInTheList' }), N = Number;

module.exports = ({ after, CARD, GRANTED, goes = null, greet = null, rooms = null, names = null, LIMITS, NAMED, OPEN, T, ai, api, made, pathOf, pool, present, q,
  quiet, reach, social, writeTo }) => {
  // Direct and group messages. A message is an intent limited with ;@ (Includes Any) to the members of its chat, its author among
  // them, and to nobody else: no other limit on it. A chat is every such intent that names the same members, in the order they were
  // written. The ;@ lines are the intent's own, written on Mench like any reference; the page does not show them inside a
  // message. Like every intent with a limit, a message is kept to its readers: only its author, the members it names and the site's
  // administrators read its words, and its hashtag is made at random. An AI that a member of the chat asked keeps the chat's
  // limits, so its answer is in the chat too.
  // Two people who have a space in common write to each other there: beside the two, whoever runs that space reads it, so it is limited to the space too and references
  // @OnlyWhoRunsTheSpace. That line says who else reads it and names nobody of the chat: `who` are the people, `under` the space.
  // `among`: a question whose answers are the only intents asked about, so that not every message of a member is gathered to tell which of a few are one
  async function messageSql(me, among = '') {
    const versions = await aiVersionIds();
    return { sql: `WITH mine AS (SELECT DISTINCT intent_in AS id FROM mench.active_links WHERE entity_type = ${NAMED} AND entity_in = $1 AND intent_in IS NOT NULL AND entity_out IS NULL AND intent_out IS NULL${among ? ` AND intent_in IN (${among})` : ''}),
      ${SETS('mine')}, ${MSGS}`, args: [me.id, versions, LIMITS.filter(t => t !== NAMED)] };
  }
  // whom each of these intents (`from`, a list of `id`) is limited to with ;@: the people of its chat, and the space whose runners read it beside them; then the messages among them
  const SETS = from => { const p = spaces.held(), runs = N(p.ids.onlywhorunstheteam) || 0, beside = `x.entity_in = ANY('{${[...p.byId.keys()].join(',')}}'::bigint[]) AND EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = m.id AND r.entity_in = ${runs} AND r.entity_out IS NULL AND r.intent_out IS NULL)`;
    return `sets AS (SELECT m.id, array_agg(DISTINCT x.entity_in ORDER BY x.entity_in) FILTER (WHERE NOT (${beside})) AS who, (array_agg(x.entity_in ORDER BY x.id) FILTER (WHERE ${beside}))[1] AS under FROM ${from} m JOIN mench.active_links x ON x.intent_in = m.id AND x.entity_type = ${NAMED} AND x.entity_in IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL GROUP BY m.id)`; };
  const MSGS = `msgs AS (SELECT s.id, s.who, s.under FROM sets s JOIN mench.active_intents p ON p.id = s.id WHERE cardinality(s.who) >= 2 AND (p.entity_creator = ANY(s.who) OR p.entity_creator = ANY($2::bigint[]))
        AND NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = s.id AND o.entity_type = ANY($3::bigint[])) AND NOT ${CHOICE('p')})`;
  /* What two people, or a few, of these spaces wrote to each other for whoever runs one of them to read too (`places`: spaces the member runs): the messages, as `messageSql` gives
     them, that the member is not in */
  async function besideSql(me, places) {
    const runs = N(spaces.held().ids.onlywhorunstheteam) || 0;
    return { sql: `WITH theirs AS (SELECT DISTINCT r.intent_in AS id FROM mench.active_links r JOIN mench.active_links l ON l.intent_in = r.intent_in AND l.entity_type = ${NAMED} AND l.entity_in = ANY($4::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL WHERE r.entity_in = ${runs} AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL),
      ${SETS('theirs')}, ${MSGS}`, args: [me.id, await aiVersionIds(), LIMITS.filter(t => t !== NAMED), places], if: `under = ANY($4::bigint[]) AND NOT ($1::bigint = ANY(who))` };
  }
  async function messageEntities(ids) {
    return new Map((ids.length ? await mench.entities(q, { id: ids }, 'id, handle, name, cover') : []).map(u => [Number(u.id), { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }]));
  }
  // the member's chats, the latest first, each with its members and its latest message as it reads
  async function conversations(site, me) {
    if (!me) return null;
    const m = await api.messageSql(me);
    const chats = await q(`${m.sql} SELECT s.who, max(s.id) AS last, count(*)::int AS n, bool_or(p.entity_creator = $1) AS wrote, (array_agg(p.entity_creator ORDER BY p.id))[1] AS starter
      FROM msgs s JOIN mench.active_intents p ON p.id = s.id GROUP BY s.who ORDER BY max(s.id) DESC LIMIT 200`, m.args);
    // a request: a chat someone the member does not follow began, that the member has not answered and whose starter
    // they have not accepted. It waits apart from the rest until they accept, answer, or follow.
    const welcome = await api.welcomeFrom(me);
    const asked = c => !c.wrote && Number(c.starter) !== me.id && !welcome.has(Number(c.starter));
    const people = await api.messageEntities([...new Set(chats.flatMap(c => c.who.map(Number)))]);
    const lasts = chats.length ? await mench.intents(q, { id: chats.map(c => c.last) }, CARD) : [];
    const cards = new Map((await present(lasts)).map(c => [String(c.id), c]));
    const aiApps = new Set((await api.aiSets()).map(x => x.app.id));
    return { ai: await api.aiThreads(me), chats: chats.filter(c => !(c.who.length === 2 && c.who.map(Number).some(id => aiApps.has(id)))).map(c => { const who = c.who.map(Number), last = cards.get(String(c.last)), others = who.filter(id => id !== me.id).map(id => people.get(id)).filter(Boolean);
      return { key: others.map(x => x.handle).sort((a, b) => a.localeCompare(b)).join('+'), with: others, count: c.n, request: asked(c) || undefined,
        last: last ? { hashtag: last.hashtag, by: last.author.handle, time: last.time, text: messageText(last), files: (last.files || []).length } : null }; }) };
  }
  // A member's conversation with an AI app: every intent of theirs that asks it (references the app or one of its versions,
  // or replies to an intent it wrote) and every answer it wrote to an intent of theirs, private or public, as one thread. A
  // message that also names another person belongs to that chat instead. Translations are not talk.
  // The AI models, and the agents, each with whom an intent of a member's names to ask it.
  // `ids`: the app and every model its lists hold or ever held (its versions, what it makes pictures and video with); a model is its maker's, and of a service that is only a route to it (`via`)
  const aiSets = () => made('the AI models and their versions', async () => {
    const all = (await ai.apps()).filter(a => a.service), lists = await ai.everListed(all.map(a => a.id)), has = new Set(all.map(a => Number(a.id))), own = new Map();
    for (const a of [...all].sort((x, y) => !!x.service.open - !!y.service.open)) own.set(a.id, lists.get(Number(a.id)).own.filter(id => !has.has(id) && has.add(id)));
    const models = all.map(a => ({ app: { id: a.id, handle: a.handle, name: a.name, cover: a.cover || '' }, ids: [a.id, ...own.get(a.id)], via: lists.get(Number(a.id)).via })), ids = models.flatMap(s => s.ids.map(N));
    // an agent (apps/7694826.js) is talked with as a model is: what it is asked, and what any model answers as it, stays with it
    return [...models, ...(ai.agents ? await ai.agents.faces() : []).filter(a => !has.has(a.id)).map(a => ({ app: a, ids: [a.id], via: ids, agent: true }))];
  });
  // An intent that references an AI model or an agent and asks it nothing: a skill, which references what it is about, those of the engine and those that say what an agent is, a guide to connecting an agent (apps/3467947.js),
  // which references @PartialAccess or @FullAccess, and a rule, which has @Rules on a line of its own (apps/10430366.js). All are written in their writer's name. As a condition on `p`, the intent's number
  async function asksNothing(p) {
    const skill = N(await born.idOf(q, 'Skill').catch(() => 0)) || 0, guides = Object.values(await born.idsOf(q, ['PartialAccess', 'FullAccess']).catch(() => ({}))).map(Number).filter(Boolean), rule = N(await born.idOf(q, 'RulesThatAreSkills').catch(() => 0)) || 0;
    return `(${p} = ANY('{${skills.all().join(',')}}'::bigint[]) OR EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = ${p} AND (g.entity_in = ANY('{${guides.join(',')}}'::bigint[]) OR (g.entity_in = ${skill} AND coalesce(g.value, '') = '')) AND g.entity_out IS NULL AND g.intent_out IS NULL)
      OR EXISTS (SELECT 1 FROM mench.active_links g JOIN mench.active_intents r ON r.id = g.intent_in WHERE g.intent_in = ${p} AND g.entity_in = ${rule} AND g.entity_out IS NULL AND g.intent_out IS NULL AND r.body ~ '(^|\n)[ \t]*@${rule}[ \t\r]*(\n|$)'))`;
  }
  // Two intents of which one answers the other: `one`, each with what it answers ('in') or what answers it ('out'), called `other`. Looked up intent by intent (OFFSET 0): left to itself the database takes the replies on Mench for
  // a tenth of what they are, and reads them all
  const ANSWERED = (one, way, other) => `mench.active_intents ${one} CROSS JOIN LATERAL (SELECT k.${way === 'in' ? 'intent_out' : 'intent_in'} AS id FROM mench.active_links k WHERE k.intent_${way} = ${one}.id AND k.entity_type = ANY($3::bigint[]) AND k.entity_in IS NULL OFFSET 0) l JOIN mench.active_intents ${other} ON ${other}.id = l.id`;
  // The intents of a member's talk with AI apps, with the AI entity each is to or from: what they asked (an intent of theirs that
  // references an app or a version, or answers an intent one wrote) and what was answered them. Read from the links, by
  // index, for every app at once. An intent that names another person with ;@ belongs to that chat instead; translations are not talk.
  // What an agent said to them by itself is of that talk too: an intent the agent wrote ($6: the agents), kept to them (apps/7694826.greet.js).
  // `few`: the member wrote fewer intents than AI models did, so it goes by theirs; else by those of the models
  const aiPairsSql = few => `WITH asks AS (
        SELECT l.intent_in AS id, l.entity_in AS who, NULL::bigint AS to_id FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in AND p.entity_creator = $1
          WHERE l.entity_in = ANY($2::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL
        UNION SELECT p.id, o.entity_creator, o.id FROM ${few ? ANSWERED('p', 'in', 'o') : ANSWERED('o', 'out', 'p')} WHERE p.entity_creator = $1 AND o.entity_creator = ANY($2::bigint[])),
      answers AS (SELECT r.id, r.entity_creator AS who, o.id AS to_id FROM ${few ? ANSWERED('o', 'out', 'r') : ANSWERED('r', 'in', 'o')} WHERE o.entity_creator = $1 AND r.entity_creator = ANY($2::bigint[])
          AND NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = r.id AND t.entity_in = $5 AND t.entity_out IS NULL AND t.intent_out IS NULL)),
      pairs AS (SELECT id, who, to_id, true AS mine FROM asks UNION SELECT id, who, to_id, false FROM answers
          UNION SELECT p.id, p.entity_creator, NULL, false FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in AND p.entity_creator = ANY($6::bigint[]) WHERE l.entity_type = $4 AND l.entity_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL)
    SELECT x.id, x.who, x.to_id AS to, x.mine FROM pairs x WHERE NOT EXISTS (SELECT 1 FROM mench.active_links n WHERE n.intent_in = x.id AND n.entity_type = $4 AND n.entity_in <> $1 AND n.entity_out IS NULL AND n.intent_out IS NULL AND NOT (n.entity_in = ANY($2::bigint[])) OFFSET 0)
      AND (SELECT count(DISTINCT n.entity_in) FROM mench.active_links n WHERE n.intent_in = x.id AND n.entity_type = $4 AND n.entity_in <> $1 AND n.entity_out IS NULL AND n.intent_out IS NULL) < 2`;      // (what is kept to several agents is a conversation of several)
  /** Which of these intents are loops (apps/3904406.js): what Loops asks by itself, and nobody at that moment @param {number[]} ids */
  async function loopsAmong(ids) { const of = ids.length ? N(await born.idOf(q, 'loops')) || 0 : 0; return new Set((of ? await mench.links(q, { intent_in: ids, entity_in: of, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') <> ''` }, 'DISTINCT l.intent_in') : []).map(r => N(r.intent_in))); }
  /** { sets, byApp: Map(app → { ids: every intent of that talk, mine: the last they asked, theirs: the last it answered them, first, last: the newest of all }) }.
      What a loop asked an AI model, and what came of it, is no talk with that model: it stands with Loops, a line for each run (3541686.actions.js). An agent's own loops bring their work to the talk with it, where
      the member goes on from it: that is there (`ran`), and is nothing it answered them */
  async function aiPairs(me) {
    const sets = await api.aiSets(), all = sets.flatMap(x => x.ids), appOf = new Map();
    for (const x of sets) for (const id of x.ids) appOf.set(Number(id), x);
    if (!all.length) return { sets, byApp: new Map() };
    const [n] = await q(`SELECT (SELECT count(*) FROM (SELECT 1 FROM mench.active_intents WHERE entity_creator = $1 LIMIT 5000) m)::int AS mine, (SELECT count(*) FROM (SELECT 1 FROM mench.active_intents WHERE entity_creator = ANY($2::bigint[]) LIMIT 5000) t)::int AS theirs`, [me.id, all]);
    const rows = await q(api.aiPairsSql(!!n && n.mine <= n.theirs) + ` AND NOT (x.mine AND ${await api.asksNothing('x.id')})`, [me.id, all, ANSWERS, NAMED, (await born.idOf(q, 'Translation')) || 0, sets.filter(s => s.agent).map(s => N(s.app.id))]);
    const loops = await loopsAmong([...new Set(rows.flatMap(r => [r.mine ? N(r.id) : 0, N(r.to)]).filter(Boolean))]);
    // in the order they were written, each stands with the maker it is to or from. What was asked through a route (`via`) stays with it: the answer a maker's model gave there, and what is said to that answer
    const byApp = new Map(), at = new Map();
    for (const r of rows.map(r => ({ ...r, id: Number(r.id), who: Number(r.who) })).sort((a, b) => a.id - b.id)) {
      const own = appOf.get(r.who), on = r.to ? [...at.get(Number(r.to)) || []] : [], set = on.length && !on.includes(own) && on.find(s => s.via.includes(r.who)) || own, ran = loops.has(r.mine ? r.id : N(r.to));
      if (!at.has(r.id)) at.set(r.id, new Set()); at.get(r.id).add(set); if (ran && !set.agent) continue;
      let x = byApp.get(set.app.id); if (!x) byApp.set(set.app.id, x = { ids: new Set(), mine: 0, theirs: 0, first: r.id, last: 0, ran: new Set() }); x.ids.add(r.id); x.last = r.id; if (ran) x.ran.add(r.id); else x[r.mine ? 'mine' : 'theirs'] = r.id;
    }
    return { sets, byApp };
  }
  async function aiThreads(me) {
    const { sets, byApp } = await api.aiPairs(me), out = [];
    for (const set of sets) { const x = byApp.get(set.app.id); if (x) out.push({ set, last: Math.max(x.mine, x.theirs), n: x.ids.size }); }
    if (!out.length) return [];
    const cards = new Map((await present(await mench.intents(q, { id: out.map(x => x.last) }, CARD))).map(c => [String(c.id), c]));
    return out.map(x => { const c = cards.get(String(x.last)); return { app: x.set.app, count: x.n, last: c ? { hashtag: c.hashtag, by: c.author.handle, time: c.time, text: messageText(c), files: (c.files || []).length } : null }; });
  }
  // An AI model's answer taken apart: what was said, and what it says of itself line by line under its words (what it took, how it was answered): { text, how: [[handle, name, what it says]] }.
  // `own`: the entities it says such a thing with (apps/3467924.js, quietOfAnswers), by the handle and the name each has today
  const ofItself = () => made('the names of what an answer says of itself', async () => new Map((await mench.entities(q, { id: [...await ai.quietOfAnswers()] }, `handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [String(u.handle).toLowerCase(), u.name]))).catch(() => new Map());
  const apart = (own, text) => { const how = [], left = String(text || '').split('\n').filter(l => { const m = /^@([A-Za-z0-9_]+) +(\S.*)$/.exec(l.trim()), name = m && (own.get(m[1].toLowerCase()) || (SAID.of(m[2]) ? m[1] : '')); if (name) how.push([m[1], name, SAID.name(SAID.of(m[2])) || m[2]]); return !name; }); return how.length ? { text: left.join('\n').replace(/\s+$/, ''), how } : { text }; };
  // of these intents, the loops: Map(id → { text: without the line that says when it runs, runs: { cron, often } })
  async function loopsIn(cards) {
    const id = cards.some(c => /@\w+(?:[ \t]+[\d*,/-]+){5}/.test(c.text || '')) ? await born.idOf(q, 'loops') : 0, [u] = id ? await mench.entities(q, { id }, 'handle') : [], out = new Map(); if (!u) return out;
    for (const c of cards) { const at = kept.runsAt(c.text, [u.handle, 'Loops']); if (at) out.set(c.id, { text: String(c.text).split('\n').filter((l, i) => i !== at.line).join('\n').trim(), runs: { cron: at.spec.text, often: cron.often(at.spec) } }); }
    return out;
  }
  /* These messages, as a conversation shows them, the oldest first: { id, hashtag, time, by, title, text, how, known, files, closed, mine, task, reactions, answers, asked, public }.
     `who`: whom the member talks with, by their numbers; `kind`: what they are (3541686.own.js) */
  async function messagesIn(me, ids, who, kind) {
    if (!ids.length) return [];
    const rows = await mench.intents(q, { id: ids, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open`, 'p.id'), open = new Map(rows.map(r => [String(r.id), !!r.open])), cards = await present(rows);
    const todo = await born.idOf(q, 'todo'), tasky = new Set(todo ? (await mench.links(q, { intent_in: ids, entity_in: todo, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => String(r.intent_in)) : []);      // a task sent to the chat: opened in the task app
    const reacts = await api.reactionsOf(rows.map(r => r.id), me);
    // what each message answers: a +# line that names another message, shown above it as a quote
    const answers = new Map(), links = await mench.links(q, { intent_in: ids, entity_type: T.reply, intent_out: mench.SOME, entity_in: mench.NONE }, 'l.intent_in, l.intent_out', 'l.intent_out');      // (of several, the last is the one it stands under)
    const here = new Map(cards.map(c => [String(c.id), c])), need = [...new Set(links.map(l => String(l.intent_out)).filter(id => !here.has(id)))];
    for (const c of need.length ? await present(await q(`SELECT ${CARD} FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) AND (p.entity_creator = $2 OR ${OPEN.replace('$L', '$3')} OR ${GRANTED('p', me.id)})`, [need, me.id, LIMITS])) : []) here.set(String(c.id), c);
    for (const l of links) { const c = here.get(String(l.intent_out)); if (c && !c.closed) answers.set(String(l.intent_in), { hashtag: c.hashtag, by: c.author.handle, name: c.author.name || c.author.handle, text: messageText(c).replace(/^[+]#[A-Za-z0-9]+\s*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 140) || ((c.files || []).length ? Sx('SayAPhotoOrAVideo', "A photo or a video") : '') }); }
    const sets = await api.aiSets(), bots = kind === 'ai' ? null : new Set(sets.flatMap(s => s.ids.map(N))), wrote = bots ? cards.filter(c => bots.has(c.author.id)) : [], own = kind === 'ai' || wrote.length ? await ofItself() : null, as = kind === 'ai' && (sets.find(s => s.agent && N(s.app.id) === N(who[0])) || {}).app, said = new Map(own ? (bots ? wrote : cards.filter(c => c.author.id !== me.id)).map(c => [c.id, apart(own, c.text)]) : []);
    const each = await spokenBy(wrote.map(c => N(c.id)), sets), asOf = c => (c.author.id === me.id ? null : as || each.get(N(c.id)) || null);      // (among several people and agents each answer says which agent it was written as)
    const model = c => (asOf(c) && c.author.id !== N(asOf(c).id) ? [[c.author.handle, Sx('SayWrittenBy', "Written by"), c.author.name || c.author.handle]] : []);      // (what a model answered as an agent is the agent's, and how it was answered says which model that was)
    const runs = kind === 'ai' ? await loopsIn(cards.filter(c => c.author.id === me.id)) : new Map();
    const once = c => { const text = runs.has(c.id) ? runs.get(c.id).text : said.has(c.id) ? said.get(c.id).text : c.text; return kind === 'ai' || said.has(c.id) ? unsaid(text, c.asked) : text; };      // (what it proposes has a card of its own under its words, and is not said twice)
    return cards.map(c => ({ id: Number(c.id), hashtag: c.hashtag, time: c.time, by: asOf(c) ? { ...c.author, ...asOf(c) } : c.author, title: c.title, head: c.head, text: unmarked(once(c)), how: said.has(c.id) ? [...model(c), ...(said.get(c.id).how || []).filter(([h]) => !asOf(c) || h.toLowerCase() !== asOf(c).handle.toLowerCase())] : undefined, known: c.known, files: c.files, closed: c.closed, mine: c.author.id === me.id || undefined, task: tasky.has(String(c.id)) || undefined,
      reactions: reacts.get(String(c.id)), answers: answers.get(String(c.id)), runs: (runs.get(c.id) || {}).runs, asked: (kind !== 'ai' && !said.has(c.id)) || !c.asked ? undefined : asOf(c) ? c.asked.map(a => ({ ...a, by: { handle: asOf(c).handle, name: asOf(c).name } })) : c.asked, found: kind === 'ai' || said.has(c.id) ? c.found : undefined, waits: c.waits, public: open.get(String(c.id)) || undefined }));
  }
  /** Who answers this member here. An AI model they connected with a key of their own: true. For an agent, whoever answers as it for them: { name, spaces }, where `spaces` says whose shared key it is. Nothing where nobody does @param {any} me @param {number} app */
  const connectedTo = async (me, app) => ((await api.aiSets()).some(s => s.agent && N(s.app.id) === N(app)) ? ai.agents.ready(me, app).catch(() => null) : !!(await ai.mine(me).catch(() => [])).find(a => Number(a.id) === Number(app)));
  // What an agent is for, and what somebody could begin with, for a conversation with it: { about, asks }. On a site whose agent it is, what somebody like them could ask it first
  const agentSays = async (site, me, id) => { const [says, first] = await Promise.all([ai.agents.says(me, id).catch(() => null), greet ? greet().asks(site, me, id).catch(() => []) : []]); return says && first.length ? { ...says, asks: first } : says; };
  // What is written to an AI model or an agent within some hours of the last word there goes on from it: the hashtags of what the new one answers, so that it is told what was said (apps/7723776.conversation.js). The last
  // word of what the two said to each other comes first, and after it what loops of an agent brought since, each a talk of its own. None where it begins anew
  async function lastSaid(me, agent, had = null) {      // had: that talk, where whoever asks has read it ({ ids, ran }, aiPairs)
    const x = had || (await api.aiPairs(me)).byApp.get(N(agent)); if (!x) return [];
    const ran = a => `EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = ${a} AND w.entity_in = :loops AND w.entity_out IS NULL AND w.intent_out IS NULL AND coalesce(w.value, '') <> '')`;
    const rows = (await mench.intents(q, { with: { c: 'id' }, id: [...x.ids].sort((a, b) => b - a).slice(0, 40), if: 'c.time > now() - make_interval(secs => :secs)', given: { secs: Math.round(MAY.goesOn / 1000), loops: N(await born.idOf(q, 'loops')) || 0, answers: ANSWERS, me: me.id } },
      `p.id, p.hashtag, p.entity_creator = :me AS mine, (${ran('p.id')} OR EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_type = ANY(:answers) AND a.intent_out IS NOT NULL AND ${ran('a.intent_out')})) AS loop`)).sort((a, b) => N(b.id) - N(a.id));
    const talk = rows.find(r => !r.loop), since = rows.filter(r => r.loop && !r.mine && (!talk || N(r.id) > N(talk.id))).slice(0, 3).reverse(); return [...(talk ? [talk] : []), ...since].map(r => r.hashtag);
  }
  /* The talks of a member with an AI model or an agent, the newest first: each from a message that answers nothing of theirs to the last word said on it: [{ first, last, ids }]. What a loop brought begins none */
  async function talksOf(me, app, had = null) {
    const x = had || (await api.aiPairs(me)).byApp.get(N(app)), ids = x ? [...x.ids].filter(id => !x.ran.has(id)).sort((a, b) => a - b) : []; if (!ids.length) return [];
    const over = new Map((await mench.links(q, { intent_in: ids, intent_out: ids, entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.id')).map(l => [N(l.intent_in), N(l.intent_out)])), root = new Map(), out = new Map();
    for (const id of ids) { const up = over.get(id), at = up && up < id && root.get(up) || id; root.set(id, at); (out.get(at) || out.set(at, []).get(at)).push(id); }      // (what is answered was written before its answer)
    return [...out].map(([first, all]) => ({ first, last: all[all.length - 1], ids: all })).sort((a, b) => b.last - a.last);
  }
  /* Of these intents, those that were asked off the record, and those that name one of `away`, which whoever asks pressed away: no other talk is told of them (apps/7723776.goesby.js) */
  async function unheard(me, app, ids, away = []) {
    const off = N(await born.idOf(q, 'OffTheRecord')) || 0, shut = [off, ...away.map(N).filter(id => id !== N(me.id) && id !== N(app))].filter(Boolean); if (!ids.length || !shut.length) return new Set();
    return new Set((await mench.links(q, { intent_in: ids, intent_out: mench.NONE, if: '(l.entity_in = ANY(:shut::bigint[]) AND l.entity_out IS NULL) OR (l.entity_type = :listed AND l.entity_out = :off AND l.entity_in = :me)', given: { shut, listed: LISTED_INTENT, off, me: me.id } }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)));
  }
  const brief = c => messageText(c).replace(/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+\s*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, MAY.shown);
  /** What an AI model or an agent is told of the talks a member had before this one: with it, and where `others` says so with every other AI model and agent they wrote to in Messages. The newest first, so many in all
      (@EarlierTalksToldToAnAI): [{ day, words, last: the hashtag of its last word, ids: what of it is told, own: it was with this one, answer: how it answered then; or whom: the name of the other one, theirs: how that one answered }].
      `at`: the message that asks, which has to be written to it in Messages; `over`: what it is told whole already; `away`: what whoever asks wants it told nothing of. What was asked off the record is told to none of them (unheard)
      @param {any} me @param {number} app @param {{ at: number, over: number[], away?: number[], others?: boolean }} now */
  async function earlierTalks(me, app, { at, over, away = [], others = false }) {
    if (!(await mench.links(q, { intent_in: N(at), entity_in: N(app), entity_type: NAMED, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length) return [];
    const told = new Set([N(at), ...over.map(N)]), pairs = others ? (await api.aiPairs(me)).byApp : null, whom = [N(app), ...(pairs ? [...pairs.keys()].map(N).filter(id => id !== N(app)) : [])];
    const had = (await Promise.all(whom.map(async id => (await talksOf(me, id, (pairs && pairs.get(id)) || null)).map(t => ({ ...t, with: id }))))).flat().filter(t => t.first < N(at) && !t.ids.some(id => told.has(id))).sort((a, b) => b.last - a.last);
    const not = await unheard(me, app, had.flatMap(t => t.ids), away), all = had.filter(t => !t.ids.some(id => not.has(id))).slice(0, MAY.earlier); if (!all.length) return [];
    const names = new Map(all.some(t => t.with !== N(app)) ? (await mench.entities(q, { id: [...new Set(all.map(t => t.with))] }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), String(u.name)]) : []);
    const cards = new Map((await present(await mench.intents(q, { id: [...new Set(all.flatMap(t => [t.first, t.ids[1] || 0, t.last]).filter(Boolean))] }, CARD))).map(c => [N(c.id), c]));
    const days = new Map(await Promise.all([...cards].map(async ([id, c]) => /** @type {[number, string]} */ ([id, await zones.today(q, 0, new Date(c.time).getTime())]))));
    return all.map(t => {
      const [a, b, z] = [t.first, t.ids[1], t.last].map(id => cards.get(N(id))), own = t.with === N(app), said = b && !b.closed && b.author.id !== me.id ? brief({ ...b, text: '' }) : ''; if (!a || !z || a.closed || z.closed || !(own || names.get(t.with))) return null;
      return { day: days.get(N(t.last)), words: brief(a), answer: own ? said : '', ...(own ? { own: true } : { whom: names.get(t.with), theirs: said }), last: z.hashtag, ids: [...new Set([t.first, t.ids[1] || t.first, t.last])] };
    }).filter(x => x && x.words);
  }
  /** What a message to an AI model or an agent goes on from, for the line over the box: { from: the first words of that talk, none where it begins anew, earlier: of how many talks before it a line is told }. Nothing where
      they never talked @param {any} me @param {number} app @param {any} had */
  async function goesOn(me, app, had) {
    const all = await talksOf(me, app, had), [tag] = all.length ? await lastSaid(me, app, had) : [], [p] = tag ? await mench.intents(q, { named: tag }, 'p.id') : [], on = p && all.find(t => t.ids.includes(N(p.id))); if (!all.length) return undefined;
    const not = await unheard(me, app, all.flatMap(t => t.ids)), [a] = on ? await present(await mench.intents(q, { id: on.first }, CARD)) : []; return { from: a && !a.closed ? brief(a) : undefined, earlier: Math.min(MAY.earlier, all.filter(t => t !== on && !t.ids.some(id => not.has(id))).length) };
  }
  const handlesOf = to => [...new Set((Array.isArray(to) ? to : String(to || '').split('+')).map(h => String(h).replace(/^@/, '').trim()).filter(Boolean).map(h => h.toLowerCase()))];
  /** Which agent wrote each of these answers, where a model answered as one: Map(its number → the agent) @param {number[]} ids @param {any[] | null} [sets] */
  async function spokenBy(ids, sets = null) { const faces = new Map((ids.length ? sets || await api.aiSets() : []).filter(s => s.agent).map(s => [N(s.app.id), s.app])); return new Map(faces.size ? (await mench.links(q, { intent_in: ids, entity_in: [...faces.keys()], entity_out: mench.NONE, intent_out: mench.NONE, if: SAID.is('l.value', 'agent') }, 'l.intent_in, l.entity_in')).map(l => [N(l.intent_in), faces.get(N(l.entity_in))]) : []); }
  /** Which agents will answer what is being written to these few, for the line over the box: { ok, agents: [{ handle, name, why }] } (apps/3541686.rooms.js) @param {any} me @param {any} body */
  async function speaks(me, body) {
    const to = handlesOf(body && body.to), re = String((body && body.reply) || '').replace(/^#/, ''), others = rooms && me && to.length > 1 && to.length < MAY.people ? (await mench.entities(q, { named: to }, 'id, handle')).filter(f => N(f.id) !== me.id) : [], [said = null] = /^[A-Za-z0-9]{1,55}$/.test(re) ? await mench.intents(q, { named: re }, 'p.id, p.hashtag') : [];
    const r = others.length > 1 ? await rooms.speaks(me, others, String((body && body.text) || '').slice(0, MAY.text), said) : null; return { ok: true, agents: r ? r.agents.map(({ id, ...a }) => a) : [] };
  }
  /** The agents a message of a conversation of several asked: [{ handle, name }] @param {any} id */
  async function askedThere(id) { const r = await ai.agents.inRoom(id).catch(() => null), faces = r && r.speak.length ? (await api.aiSets()).filter(s => s.agent && r.speak.includes(N(s.app.id))) : []; return faces.map(s => ({ handle: s.app.handle, name: s.app.name })); }
  /* What the words of a message name with no @ before it, where that is sure: the lines that say so, each '@handle "the words"', as the page writes what is ticked under a box (page/meant.js). The page finds them while
     a message is written, and an Enter is faster than that: so they are found once more as it is sent, by the same rule and by no AI model (apps/44403.names.js). `kept`: the project it is written in; `alone`: nobody but
     its writer reads it, where every home of theirs is found by its nickname; `plain`: the words its writer said are words. What the words reference already is not found again, and somebody who would be told is never
     named so: that is asked, under the box. Nothing for what comes through an API key or from a loop */
  async function namedBy(me, words, { kept = [], alone = false, plain = [] } = {}) {
    const find = names && names(); if (!find || !me || !String(words || '').trim()) return [];
    const had = (await pub.parse(q, words)).refs.filter(r => r.sign === '@' && r.node).map(r => N(r.node.id)), no = new Set((Array.isArray(plain) ? plain : []).map(w => String(w).toLowerCase()));
    return (await find.found(me, words, had, kept, alone)).filter(x => x.on && x.of[0] && !x.of[0].tells && !no.has(String(x.says).toLowerCase())).map(x => '@' + x.of[0].h + ' "' + String(x.says).replace(/"/g, '') + '"');
  }
  // a message: the words and files as typed, then a ;@ line for every member of the chat, the sender first. Published as
  // any intent is (it carries a limit, so only its chat reads it), with no language added: a chat says nothing it need not say.
  async function sendMessage(site, me, body) {
    const to = handlesOf(body.to);
    if (!to.length) throw new pub.Say(Sx('SayChooseWhoTheMessageIsFor', "Choose who the {message} is for"));
    if (to.length >= MAY.people) throw new pub.Say(Sx('SayAConversationHoldsMembersAtMost0b1c', "{A conversation} holds {} {members} at most", MAY.people));
    const at = f => to.indexOf(f.handle.toLowerCase()), found = (await mench.entities(q, { named: to }, 'id, handle')).sort((a, b) => at(a) - at(b));      // in the order they were named
    const missing = to.filter(h => !found.some(f => f.handle.toLowerCase() === h));
    if (missing.length) throw new pub.Say(Sx('SayIsNotOnMench6z7s', "@{} is not on {Mench}", (missing[0])));
    const away = await social.hidden(me);
    const shut = found.find(f => away.has(Number(f.id)));
    if (shut) throw new pub.Say(Sx('SayYouCannotMessageOneOfYouHasMutedOrBlockedThe3y9p', "You cannot message @{}: one of you has muted or blocked the other", shut.handle));
    const files = (Array.isArray(body.files) ? body.files : []).map(h => String(h).replace(/^@/, '')).filter(h => /^[A-Za-z0-9]{1,60}$/.test(h)).slice(0, MAY.files);
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim() && !files.length) throw new pub.Say(Sx('SayWriteSomethingOrAddAPhotoOrAVideo61uw', "Write something, or add a photo or a video"));
    if (words.length > MAY.text) throw new pub.Say(Sx('SayThatIsTooLongForOneMessageCharactersAtMost68xa', "That is too long for one {message}: {} characters at most", MAY.text.toLocaleString('en-US')));
    // in the group of a space it is for its people, and not for who signed up on its site; between two people of a space whoever runs it reads it too (`space`: which one, where they have several in common)
    const others = found.filter(f => N(f.id) !== me.id), p = await spaces.now(), group = others.find(f => p.byId.has(N(f.id))), beside = !group && others.length === 1 ? sharedOf(p, me, others[0].id, body.space) : null;
    if (group && others.length > 1) throw new pub.Say(Sx('SayAMessageIsForPeopleOrForOneSpace7n41', "{A message} is for people, or for one {space}"));
    if (group && !spaces.groups(p, me.id).includes(N(group.id))) throw new pub.Say(Sx('SayOnlyWhoeverIsInWritesThere8ldf', "Only whoever is in {} writes there", p.byId.get(N(group.id)).name));
    const members = [me.handle, ...others.map(f => f.handle), ...(beside ? [beside.handle] : [])], stop = group ? p.marks.folk : beside ? p.marks.own : '';
    const model = others.length === 1 && !group ? (await api.aiSets()).find(s => N(s.app.id) === N(others[0].id)) : null;      // an AI model or an agent, who reads no email
    // an answer to one message of this chat: a +# line naming it, which the chat shows as a quote above the answer
    let answer = '', said = null;
    const re = String(body.reply || '').replace(/^#/, '');
    if (/^[A-Za-z0-9]{1,55}$/.test(re)) { [said = null] = await mench.intents(q, { named: re, if: `(p.entity_creator = :me OR ${GRANTED('p', me.id)}${model ? ' OR ' + OPEN.replace('$L', ':limits') : ''})`, given: { me: me.id, ...(model ? { limits: LIMITS } : {}) } }, 'p.id, p.hashtag'); if (said) answer = '+#' + said.hashtag; }      // (what an AI model answered may be open to everybody)
    else if (model && body.anew !== true) answer = (await lastSaid(me, others[0].id)).map(t => '+#' + t).join('\n');      // (anew: its writer begins another talk, and nothing of the last one goes along)
    // in a conversation with agents and with others, whoever of the agents is to answer is named by the message, on a line of its own (apps/3541686.rooms.js). `quiet`: those its writer said no to
    const room = rooms && !group && others.length > 1 ? await rooms.speaks(me, others, words, said) : null, quiet = new Set((Array.isArray(body.quiet) ? body.quiet : []).map(h => String(h).replace(/^@/, '').toLowerCase())); if (room && room.after) answer = '+#' + room.after.hashtag;
    const asked = room ? room.agents.filter(a => a.why !== 'named' && !quiet.has(a.handle.toLowerCase())).map(a => '@' + a.handle) : [];
    // (what its words name with no @ is its link too: a failure to find that keeps no message from going)
    const meant = await namedBy(me, words, { kept: group ? [N(group.id)] : beside ? [N(beside.id)] : [], alone: !!model || !others.length, plain: body.named }).catch(e => { console.error('[message] the names in a message of member ' + me.id + ' were not found: ' + String(e && e.message).slice(0, 160)); return []; });
    const text = [words.trim() ? words : '', ...meant, ...files.map(h => '@' + h), ...asked, answer, ...members.map(h => ';@' + h), stop].filter(Boolean).join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text, language: 'en', closed: true }); if (body.goes && goes) await goes.keep(site, me, done.id, body.goes);      // (what an AI model is to be told nothing of, before it is asked: apps/7723776.goesby.js)
    const { AskTheAIItNames: asks } = await after('WhenAMessageIsSent', { site, me, done, words, files: files.length, to: others.length === 1 && !group && !model ? others[0] : undefined });      // to: a direct message reaches the other member by email too
    if (asks) done.asks = asks;      // an AI model it names answers it, as it does an intent
    return done;
  }
  /* What a question to one AI model or agent would be written as, for whoever shows before it is sent what it goes by: { text, goes }, or null where that is none of them. `goes`: what stood for the last question there where this one goes on from nothing:
     what its writer pressed away holds until they put it back, and what they added for as long as a talk goes on */
  async function drafted(me, body) {
    const to = handlesOf(body.to), sets = to.length === 1 ? await api.aiSets() : [], face = sets.find(s => String(s.app.handle).toLowerCase() === to[0]); if (!face || !me) return null;
    const re = String(body.reply || '').replace(/^#/, ''), after = /^[A-Za-z0-9]{1,55}$/.test(re) ? [re] : body.anew === true ? [] : await lastSaid(me, face.app.id), words = pub.clean(String(body.text || '')).slice(0, MAY.text).replace(/\s+$/, '');
    const text = [words, ...await namedBy(me, words, { alone: true, plain: body.named }).catch(() => []), ...after.map(t => '+#' + t), ';@' + me.handle, ';@' + face.app.handle].filter(Boolean).join('\n');      // (with what its words name with no @, as it will be sent)
    if (body.goes || after.length || !goes) return { text };
    const x = (await api.aiPairs(me)).byApp.get(N(face.app.id)), [last] = x ? await mench.intents(q, { with: { c: 'id' }, id: [...x.ids], 'p.entity_creator': me.id }, 'p.id, c.time', 'p.id DESC', 1) : []; if (!last) return { text };
    const ids = [N(last.id), ...(await goes.above(last.id))], off = [...(await goes.away(me, ids)).keys()], adds = Date.now() - new Date(last.time).getTime() < MAY.goesOn ? await goes.added(me, ids) : [], at = new Map((off.length || adds.length ? await mench.entities(q, { id: [...off, ...adds] }, 'id, handle') : []).map(u => [N(u.id), u.handle])), names = l => l.map(id => at.get(id)).filter(Boolean);
    return { text, goes: { off: names(off), adds: names(adds.filter(id => !off.includes(id))) } };
  }
  // The space two people write to each other in: the one named, where they have it in common, otherwise the first they have. Null where they have none
  const sharedOf = (p, me, who, handle = '') => { const all = spaces.beside(p, me.id, N(who)).map(id => p.byId.get(id)), want = handle ? spaces.find(p, handle) : null; return all.find(t => t === want) || all[0] || null; };
  // A direct message, sent on to the member it is for (one who may not be written to is refused before this, when either has
  // muted or blocked the other). The words leave Mench here: an email is read wherever the member reads their mail.
  async function emailMessage(site, by, to, words, files) {
    const n = mail.notice({ site: site.name, by, words: wordsAlone(words), files, origin: 'https://' + site.host, messages: await pathOf('Messages') });
    const no = await writeTo(to.id, { kind: 'messages', subject: n.subject, text: n.text, site });
    console.log('[message] member ' + to.id + (no ? ' was not sent the message by email: ' + reach.WHY[no] : ' was sent the message by email'));
  }
  // A message's words as its chat shows them: the lines that only say who it is for (;@member) are left out, and those that say for which of its words an entity stands.
  const messageText = c => String(c.text || '') === '' && !c.title ? '' : wordsAlone(unmarked([c.title, c.text].filter(x => x !== undefined && x !== null && x !== '').join('\n')).split('\n').filter(l => !/^\s*;@[A-Za-z0-9_]+\s*$/.test(l)).join('\n')).trim();
  // The same without the line that says how far it goes in a space: @OnlyItsPeople in its group, @OnlyWhoRunsTheSpace between two people
  const unmarked = text => { const { folk, own } = spaces.held().marks, lines = new Set([folk, own].filter(Boolean).map(l => l.toLowerCase())); return !lines.size ? String(text || '') : String(text || '').split('\n').filter(l => !lines.has(l.trim().toLowerCase())).join('\n'); };
  // The entities that stand for AI versions, whose answers in a chat belong to it
  const aiVersionIds = async () => (await api.aiSets()).flatMap(s => s.ids.slice(1));
  // what keeps an agent that answers with an AI model it was given from answering this member now, or ''
  const whyNot = (me, id) => ai.agents.whyNot(me, id).catch(() => '');
  return { conversations, speaks, askedThere, spokenBy, drafted, sendMessage, emailMessage, messageSql, besideSql, sharedOf, messageEntities, messageText, messagesIn, ofItself, apart, connectedTo, whyNot, agentSays, aiThreads, earlierTalks, goesOn, aiPairs, aiPairsSql, aiSets, asksNothing };
};
