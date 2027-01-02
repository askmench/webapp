// AI apps: a member's own connection to an AI, and the answers it gives on Mench.
//
// The AI apps are the entities Mench lists under @AIApps. A member connects one with an API key of their own: a connection is an entity
// that stands under the app, and what it holds of its key lies locked (apps/3900164.aimodels.js, sitekey.js). Following an app is a thing apart.
//
// When a member publishes an intent that references an AI app they are connected to (or one exact model of it, by the entity
// that stands for that model), the server asks that AI with the member's key. The AI is shown the intent as it reads, the
// photos and videos it holds, and the entities and intents on Mench that bear on it, and is told the Mench protocol: what an
// intent is, how an intent refers to entities and intents, and which kinds of link it may write. It answers in that protocol, and
// its answer is published as intents written by the entity that stands for the exact model:
//
//   a lead intent     the answer in a line and a few sentences: a public reply to the intent that asked, which leads on to
//   idea intents      one intent per idea, each about a single thing, referring to the entities and intents it draws on
//
// So every AI's answer to the same intent has the same shape, and the answers can be read, walked and compared side by side.
// The answer keeps the intent's own limits: each of its intents carries the same restrictions as the intent that asked, and
// names the member who asked with an "Admin Entity" link, so they can read what was answered for them. The key is used
// for nothing else, is never sent to a browser, and is never logged.
'use strict';
const mench = require('../interactions');
const often = require('../often'), Mench = require('../engine/mench');
const together = require('../together');
const { made } = require('../memory');
const { firstId } = require('../listed');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
// where nobody says who reads what (a test with no database): an answer is everybody's, and no intent is told
const OPEN_TO_ALL = { everyone: async () => ({ open: true }), tells: async () => new Set(), limitsOf: async () => new Map(), due: async () => [] };
const spaces = require('../spaces');                      // who opens a space, and which spaces are above one
const { BORN, idsOf } = require('../born');                      // entities this file knows by name are found by the handles they were born with
const stream = require('./3467924.stream');                            // an answer read while its maker writes it
const { costOf, tally, SAID, PAYS, ASKS, SAYS } = require('./3895805.tally');          // what an answer took and what that cost, and the lines that say who asked and who paid
const webpages = require('./7722709');                        // the pages of the web an answer cites, each an entity it references
const misses = require('./3467924.misses');      // which AI models have stopped answering a member
const retirement = require('./3895802.retired');      // the models their makers shut down, and who answers in their place
const standard = require('./7880038'), { AI_LINKS } = standard;                      // what an answer is made of: the one standard for every model
const arenaRules = require('./7694832');      // Model Arena: what a model is told when an intent asks for a review or a consensus
// What a model is told stands in no file: each instruction is a skill on Mench, read from memory by the hashtag it was
// born with (skills.js). What is said here is what each has to hold: the values this file fills in, and the names it reads
// the reply by.
const skill = require('../skills').reads({
  AnswerInEntitiesAndIntents: { needs: 'ai, model, member, kinds, entity kinds, mention, reply, opposing, next', may: 'most ideas, most entities, most references, pictures, videos, least seconds, most seconds, usual seconds',
    holds: ['"language"', '"kind"', '"title"', '"summary"', '"entities"', '"name"', '"maker"', '"is"', '"says"', '"ideas"', '"text"', '"about"', '"under"', '"writing"', '"pictures"', '"videos"', '"prompt"', '"caption"', '"idea"', '"seconds"'] },
  ShowANoteWithWhatItReferences: { needs: 'role, review, intent, member, words, thread, tree, together, loop, files, entities, connections', may: 'tree shows, by' },
  ShowAConversationFromItsFirstNote: { lists: { intents: 'intent, by, answers?, you?, short?, gap?, hidden?, words, parts?, about?', 'intents.ideas': 'idea, says', 'intents.proposals?': 'says, done?, refused?, declined?, waits?, passed?, came?' }, may: 'files' },
  GoOnWithAConversation: { may: 'about' }, 
  TellTheTalksBeforeThisOne: { needs: 'member', lists: { talks: 'day, last, words, answer?' } },
  MakeOnlyWhatAReplyAsksFor: { needs: 'made', may: 'pictures, videos', holds: ['"from"', '"change"', '"extend"'] },
  SayWhatAnAICannotSee: { lines: { photo: '', 'photo by address': '', 'photo not shown': '', 'voice note': '', video: '', 'video too large': '', 'video not read': '', 'video in frames': 'length?, count, times', 'video not shown': '', 'intent met again': 'place', 'intent limited': '', 'intent shows': 'files' } },
  SearchTheWebForWhatIsCurrent: {}, OpenThePagesAnIntentNames: {}, RunCodeToBeExact: {},
  AnswerTheWayANoteAsks: { may: 'member', lists: { asks: 'name, says' } },
  MakeWhatANoteDescribes: { needs: 'words', may: 'before, video, tree' }
});
const { aloneIn } = require('./10430366'), { holds } = require('../rights');      // the entities that stand alone on a line of an intent; and what somebody was given
const route = require('./5705432'), harness = require('./5705434'), failures = require('./5706136'), outbound = require('../outbound'), guardRules = require('./5706500'), ranking = require('./5710276'), replying = require('./3467924.replies'), { ASKING } = replying, { RANK_RULE } = require('./5706584'), commands = require('./7661794'), talks = require('./7723776.conversation');      // the harness: @Auto's rules, and the entities a member's choices are kept under

const MAKES = { allphotoagents: 'image', allvideoagents: 'video' };      // the two agents that make instead of answering, by the handles they were born with
const ID = require('../ids'), { AI_APPS, DATA_SINGLE: SINGLE, TOP_MODELS: ALL, INCLUDE, ENTITY, REMOVAL, GRANT, REPLY, NEXT, LISTED_INTENT: LISTED } = ID;
const EVERY = 'allmodels', MENTION_KIND = 'mentions', N = Number;
const PLACED = [INCLUDE, ID.PIN_ENTITY];
// How each AI maker is asked, and what comes back (apps/3467924.makers.js)
const { MEDIA, MB, SECONDS, ALLOWS, has, GENERIC, LATEST, EACH, plusUsed, wait, askWhole, SERVICES, planOf, clock, compatible, ownAddress } = require('./3467924.makers');

/* An answer a restart cut off. What the server that stops leaves at the intent of an answer still with its maker is the kind of
   trouble a link of @FailedAnswer says (apps/5706136.js):
     `again`      it is asked once more by the server that follows (cutRuns, askAgain, in the module below);
     `againloop`  the same, for an answer a loop's run asked for: it is asked again as that loop asks it (server.js, answersDue);
     `restart`    it is not asked again.
   These two rules need no database, so they stand here, where a test reads them (apps/3467924.again.test.js). */
const CUT = { again: 'again', loop: 'againloop', over: 'restart' };      // one not taken up soon (ALLOWS.again) is not asked again: its writer has moved on
const STOPPED = 'stopped', WAITS = 'waits';      // what stands at a loop for a model it left out because that has stopped answering (apps/3467924.misses.js), and at an intent that asks so many that its writer says yes to the price first
// Which of the three one answer under way gets. a: { me, intent, once, plain } as answer() keeps it; rerun: the intents of the
// loops whose run this stop cut off.
//   An answer of its own to an intent is asked again, once. The orders of a ranking, the parts of a team, an answer
//   on its way to a batch or back from one, and one that stood in for another belong to a run that is not taken up in the
//   middle (a step of a job or of a workflow is asked again by whoever goes on with it: apps/7888390.js, apps/5706747.js); an intent written through a key is its program's to send again; and an answer already asked
//   again is not asked a third time.
//   An answer a loop asked for is asked again where the loop's run had ended. Where the run itself is cut off, the server
//   that follows makes the whole run again, and that run asks; and one whose run told its agent what cannot be told a
//   second time (me.loopOnce) is left.
const cutModel = failures.modelSays;      // a model as it is noted: without a space
// The answers still on their way, of those asked: one that Mench intents as not given since it was asked is over, though this server
// may be busy yet with what follows (another app in its place). A page that read the intent of it reads no more of it, so it is told so at once.
// `asked`: { app, model, since }; `rows`: the intents, { app, value, model, time }. The two clocks may differ by a quarter of a second
const stillComing = (asked, rows) => asked.filter(x => !rows.some(r => N(r.app) === x.app && failures.read(r).model === cutModel(x.model) && new Date(r.time) >= x.since - 250));
// A loop is a skill as well (it references @Skill), and a skill asks nobody when it is written or edited. The loop's own turn asks whom it names
const ownTurn = (me, intent) => !!(me && me.viaLoop && me.loopTag && intent && me.loopTag === intent.hashtag);
const cutKind = (a, rerun = new Set()) => a.once || !a.plain ? CUT.over : !a.me.viaLoop ? CUT.again : a.me.loopOnce || !a.me.loopTag || rerun.has(N(a.intent.id)) ? CUT.over : CUT.loop;
// The intents to take up, as runs: one for a member, an intent and a kind (a loop's intent published by hand is answered as any
// intent is, so one intent can have a run of each). rows: { id, member, intent, app, value, model, domain, time, hashtag }, oldest first.
// → [{ member, site, intent, hashtag, loop, asks: [{ link, app, model, late }], twice: [the links that intent one of them a second time] }]
const cutGroups = (rows, now = Date.now()) => {
  const runs = new Map();
  for (const r of rows) { const { model, why: kind } = failures.read(r);
    if ((kind !== CUT.again && kind !== CUT.loop) || !model) continue;      // (an intent that names no model is no answer to ask)
    const loop = kind === CUT.loop, k = r.member + ':' + r.intent + ':' + loop;
    if (!runs.has(k)) runs.set(k, { member: N(r.member), site: N(r.domain), intent: N(r.intent), hashtag: r.hashtag, loop, asks: [] });
    const run = runs.get(k);
    if (!run.asks.some(a => a.app === N(r.app) && a.model === model)) run.asks.push({ link: N(r.id), app: N(r.app), model, late: now - new Date(r.time).getTime() > ALLOWS.again });
    else run.twice = [...(run.twice || []), N(r.id)]; }
  return [...runs.values()];
};
const BUDGET = require('../numbers')({ near: ['PercentOfABudgetThatIsNear', 0.01] });
const HOUR = require('../numbers')({ answers: 'AIAnswersAnHour', talks: 'AssistantAnswersAnHour' }), HOLDS = require('../numbers')({ batch: ['HoursABatchIsWaitedFor', 3600000], failed: ['DaysWhatFailedIsShown', 86400000], done: ['HoursWhatIsDoneIsShown', 3600000] }), { numberOf } = require('../numbers');
const SLOW = 300;      // a part of what At Work asks here that takes longer, in milliseconds, is said in the server's log
const typeOf = ext => ext ? 'image/' + String(ext).toLowerCase().replace(/^jpg$/, 'jpeg') : '';      // a kind of picture by the end of its file's name
module.exports = ({ pool, q, keys = async () => null, pub, things = null, LIMITS, OPEN, GRANTED = () => 'false', readers = OPEN_TO_ALL, media, filesOf, filesAmong = async () => new Map(), context, guides = null, settings, keepFile, bodies = async rows => new Map(rows.map(r => [String(r.id), r.body])), files: filesIn = async () => new Map(), openBody = async row => row.body, acts = null, works = {}, pms = null, freeHandle, webPages = null, scores = null, admins = () => [], apart = async () => ({ met: new Set() }), log = () => {}, alert = null, answered = null, writePool = null, home = () => ({ id: 1 }), tell = null, claims = null, suggested = async () => '', byWhom = async () => [], leadsFound = null, lawFound = null, talksBefore = null, declined = null, learned = null, handed = null, crewed = {} }) => {      // declined: what whoever asks said no to before (apps/5699954.declined.js); learned: what they say that is worth remembering (apps/7723776.learned.js); handed: the tasks given to agents (apps/3897375.agents.js); crewed: what the agents are told of who makes them and of what is proposed for them (real, away, named, offered: apps/7694826.js); context: what an intent brings with it, and what an answer is told (apps/7723776.context.js); bodies, files: the words of many intents as one member reads them, and what each of them shows; webPages: the pages of the web as entities (apps/7722709.js); alert(site, me, rows): a spend alert, emailed (server.js); writePool: the connections answers are written through (below, wpool)
  const { Say, Refuse } = pub;
  // AI Features (apps/3895805.js): what a member's connected AI does for them by itself, each an entity under @AIFeatures that says
  // of the member who does it for them
  const previewRules = require('./7724804');             // what a draft references, and the sizes of what it brings: what is said of an answer before it is asked for
  // Agents with Agent Notebooks (apps/7694826.js): an entity answers as an agent, with a model, a context and a notebook of its own
  const agentRules = require('./7694826'), consulting = require('./7694826.consult'), proposing = require('./5699954');
  const agents = agentRules({ q, pool, idsOf, madeFrom: (id, of) => madeFrom(id, of), numbersOf: ids => numbersOf(ids), write: work => write(work), add: (...a) => add(...a), freeHandle, features: { resolve: (...a) => features.resolve(...a), choiceId: (...a) => features.choiceId(...a), choices: (...a) => features.choices(...a) },
    readAs: (row, me) => readAs(row, me), keep: (site, me, o) => kept(site, me, o), forAlone: me => forAlone(me), kindIds: () => contextKinds(), publish: (site, me, text) => pub.publish(pool, q, { site, me, text }), ENTITY, REMOVAL, Say, Refuse,
    paidAs: (id, me) => paidAs(id, me), changes: async (me, ag, uses) => (acts ? acts.changes(me, ag, uses) : []), asks: { aside: (...a) => aside(...a), resolveModel: async (me, typed) => features.resolve(me, typed ? await features.choiceId(me, typed) : 0) }, doer: (me, ag) => agentDoer(me, ag, false), stops: (me, ag) => whyNobody(me, ag), context, guides, makers: byWhom, LIMITS, home: async () => home(), ...crewed, log: line => log('[agents] ' + line),
    models: { mine: async me => { const all = await apps(); return (await connections(q, me)).map(c => ({ app: all.find(a => a.id === c.app), conn: c.id })).filter(x => x.app); }, given: list => givenTo(list), asked: a => askedOf(a.id), billed: async a => (await budgetOf(a, await fields(), { month: 0 }, true, SAID.all('billed'))).spent.month },
    connections: async me => (acts && typeof pms.overview === 'function' ? (await pms.overview(me)).filter(c => c.own && c.ready).map(c => ({ id: c.id, handle: c.handle, name: c.name, service: c.service, app: c.app })) : []) });
  // The AI that is in what Genie costs: for whoever has none of their own, in a company Genie works for (apps/5733853.included.js)
  const included = require('./5733853.included')({ q, pool, makers: byWhom, sharedFor: (...a) => sharedFor(...a), given: list => givenTo(list), paid: (company, member) => paidAs(company, member), mine: async me => { const all = await apps(); return (await connections(q, me)).map(c => ({ app: all.find(a => a.id === c.app), conn: c.id })).filter(x => x.app); }, Say, Refuse, log: line => log('[ai] ' + line) });
  // Who an answer is billed to: what its intent names of a space, a listing or an owner, and the space whose shared key answers, so that its budget counts whatever its people ask with that key
  const billedTo = async (id, h) => { const to = await billedOf(id).catch(() => []), of = h && h.shared && h.shared.space; return of && !to.some(b => b.id === of.id) ? [...to, of] : to; };
  /* Who answers as an agent for this member, the first of these that can:
       chosen   an AI model they connected, and chose for this agent
       given    one the agent was given by whoever made it (asGiven, apps/7694826.js), which answers whoever asks and was given the key action @MayAskGenie (rights.js): nobody needs one of their own for it, or spends any of it. While what it may cost in 30 days is not used up, nor how
                often one person may ask it in a day (givenStop), and where neither of the two blocked the other. Whoever gives it one asks with their own, as ever
       default  their Default AI
       included the one that is in what Genie costs, where Genie works for a project of theirs (apps/5733853.included.js). It alone does their loops and their tasks too: nobody reads what it answers but those it is for
       shared   where they connected none, one that somebody shared with a space (sharedFor): for an agent somebody else made, a space that one is shared with; for one everybody may ask, a space the member is in, or one above it, the
                nearest first. Then the space's budgets hold (sharedStop)
     Where whoever pays for others did not choose the model the rules do (apps/5705432.js): the lowest cost one that is good enough for a usual question, so that it is not the dearest they pay for.
     { app, model, how, handle, name, spaces, h, by }: `h` is the connection an agent was given, `by` who pays for others, as a reader is told, `spaces` whose shared key it is; or null where nobody does */
  async function agentDoer(me, ag, ask = true) {      // ask: which models the key offers is asked of its maker where that is not known yet. Not for a page that only says who would answer
    const own = await agents.modelOf(me, ag); if (!me || me.viaKey || (own && (me.viaLoop || (own.how === 'chosen' && await agents.chosen(me, ag, true))))) return own; if (me.viaLoop) return inPrice(me, ag, ask);
    const all = await apps(), theirs = await givenTo$(me, ag), asks = !theirs.size || await asksAtTheirs(me), given = asks ? theirs : new Map(); if (given.size && !(await givenStop(me, ag, given))) { const d = await among(me, given, await agents.chosen({ id: ag.makerId }, ag, true), all, ask); if (d) return { ...d, how: 'given', h: given.get(d.app.id), by: given.get(d.app.id).shared.owner.name }; }
    if (own) return own; { const d = await inPrice(me, ag, ask); if (d) return d; } if (!asks) return null;             // (nor through a space somebody shares theirs with)
    const near = ag.store ? await spaces.told(me) : ag.spaces || [], at = near.map(t => ({ id: N(t.id), handle: t.handle, name: t.name })), shared = at.length ? await sharedFor(me, at) : new Map(); if (!shared.size) return null;
    const d = await among(me, shared, await agents.chosen(me, ag), all, ask); return d && { ...d, how: 'shared', spaces: [shared.get(d.app.id).shared.space], by: shared.get(d.app.id).shared.space.name };
  }
  // the AI that is in what Genie costs, as the agents everybody may ask: for their loops and their tasks too. Null where there is none, or the company has used it up
  async function inPrice(me, ag, ask) {
    const its = ag.store ? await included.of(me) : new Map(); if (!its.size) return null; const d = await among(me, its, await agents.chosen({ id: ag.makerId }, ag, true), await apps(), ask), h = d && its.get(d.app.id);
    return h && !(await sharedStop(h, await fields(), me)) ? { ...d, how: 'given', h, by: h.shared.owner.name, included: true } : null;
  }
  const usedUp = async me => { const f = await fields(); for (const h of (await included.of(me)).values()) { const no = await sharedStop(h, f, me); if (no) return no; } return ''; };      // (why it answers them no more just now, where there is one)
  // what an agent was given, by whoever does not ask it themselves and is on speaking terms with this member: as sharedFor hands it over. Whoever was not given the key action @MayAskGenie (rights.js) spends nobody else's: they ask with an AI model of their own
  const asksAtTheirs = me => holds(me, 'MayAskGenie'), givenNow = async (me, ag) => { const got = await givenTo$(me, ag); return got.size && await asksAtTheirs(me) ? got : new Map(); };
  async function givenTo$(me, ag) { const got = await sharedFor(me, [await agents.asGiven(ag)]); if (!got.size) return got; const { met } = await apart(me); return new Map([...got].filter(([, c]) => c.shared.owner.id !== N(me.id) && !met.has(c.shared.owner.id))); }
  // why what it was given does not answer them now, or ''
  const givenStop = async (me, ag, given = null) => { if (!given && !(await asksAtTheirs(me)) && (await givenTo$(me, ag)).size) return Sx('SayOnlyMembersWhoWereGivenThatMayAskSuperpowers033s', "Only {members} who were given that may ask @{}. {Superpowers} says who they are", ag.handle); const f = await fields(); let no = ''; for (const h of (given || await givenNow(me, ag)).values()) { no = await sharedStop(h, f, me); if (!no) return ''; } return no; };
  // which of these connections of others answers, and with which of its models: the AI app or the version that was chosen (`to`), where it is among them, else what the rules choose
  async function among(me, shared, to, all, ask) {
    // (what was chosen is an AI app, or one version of it: the app that lists it, and the name its maker gives the model)
    const [of] = to && !shared.has(to) ? await q(`SELECT lv.entity_in AS app, lu.value AS model FROM mench.active_links lu JOIN mench.active_entities v ON v.id = lu.entity_in AND ${BORN('v')} LIKE '%versions' JOIN mench.active_links lv ON lv.entity_out = v.id AND lv.entity_type = lu.entity_type AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.entity_out = $1 AND lu.entity_type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL LIMIT 1`, [to, INCLUDE]) : [], id = shared.has(to) ? to : of && shared.has(N(of.app)) ? N(of.app) : 0;
    // (where each of them failed this member a moment ago, one is asked all the same, and still the one the rules choose)
    const by = async again => { const r = route.choose((await candidates(me, await fields(), new Set(), shared, ask, again)).filter(c => c.h.shared), { weight: 'standard', est: route.estimate('standard', 0) }); return r && r.pick; }, pick = id ? null : await by() || await by(true);
    const app = all.find(a => a.id === (id || (pick ? pick.app : [...shared.keys()][0]))); if (!app) return null; const m = of && N(of.app) === id ? String(of.model || '') : pick ? pick.h.model : '', can = m && ask ? await offered(me, app, shared.get(app.id).key) : null;      // (one the key can no longer use: the app answers with the newest it can)
    return { app, model: can && !has(can, m) ? '' : m, handle: app.handle, name: app.name };
  }
  // what is said to whoever asks an agent that nobody answers as
  const whyNobody = async (me, ag) => (me && !me.viaKey && !me.viaLoop && await givenStop(me, ag).catch(() => '')) || (me && ag.store && !(await agents.modelOf(me, ag).catch(() => null)) && await usedUp(me).catch(() => '')) || '';      // ('' where nothing is known of it but that there is none)
  const nobodySays = async (me, ag) => await whyNobody(me, ag) || Sx('SayHasNoModelToAnswerWithConnectAnAIModelWithYo8qdr', "@{} has no {model} to answer with: connect {an AI model} with your own key first", ag.handle);
  const featuresOf = require('./3895805');
  const features = featuresOf({ q, idsOf, write: work => write(work), add: (...a) => add(...a), apps: () => apps(), connections: me => connections(q, me), versions: app => versions(app), auto: (me, share) => autoPick(me, share, { ask: false }), looks: me => lookerOf(me), did: (me, ids) => didBy(me, ids), lends: async (me, born) => await included.does(born) && (await included.of(me)).size > 0, REMOVAL, Say, Refuse });
  // the line that limits an intent to one member (;@Handle, as a private intent is written), or '' on a Mench that has no such
  // type of link: what an AI made of a member's draft is never kept where others could read it
  const forAlone = async me => { const mark = me && me.handle ? (await marks()).mark(ID.INCLUDES_ANY) : ''; return mark ? mark + me.handle : ''; };      // ('' where it cannot be said whose it is: then nothing is asked, and nothing stands open to everyone)
  // what a new connection says of the member's default AI: { name (Default AI's own), now: { handle, name }, mine (this app is it), first (it became so by being the first) }
  async function defaultSays(me, app) {
    const d = await features.defaultOf(me).catch(() => null), [u] = await mench.entities(q, { id: (await idsOf(q, ['defaultai'])).defaultai || 0 }, 'name, handle');
    return d && u ? { name: u.name || u.handle, handle: u.handle, now: { handle: d.handle, name: d.name }, mine: d.app.id === app.id, first: d.how === 'first' } : undefined;
  }
  // who does a feature for a member, with the key and the model it is asked with: { app, h: { key, model, conn }, how } or null.
  // A version they chose that their key can no longer use is done by its app, with the model it answers with today.
  async function featureDoer(me, born, size = {}) {
    const d = await features.doerOf(me, born); if (!d) return inPriceDoes(me, born, size);
    if (d.how === 'auto') return autoPick(me, d.share, size);
    const h = await held(q, me, d.app.id); if (!h) return null;
    const can = d.model ? await offered(me, d.app, h.key) : null;
    return { app: d.app, h: { key: h.key, model: d.model && (!can || has(can, d.model)) ? d.model : await latest(me, d.app, h), conn: h.conn }, how: d.how };
  }
  // ...or, for whoever turned it on and has no AI model of their own, the one that is in what Genie costs (apps/5733853.included.js): { app, h, name, cost, how }, or { stop: why } where their company has used it up. `space`: the company it is for, where that is known
  async function inPriceDoes(me, born, { space = 0, ...size } = {}) {
    const share = await features.wants(me, born); if (!share || !(await included.does(born))) return null; const its = await included.of(me, space); if (!its.size) return null;
    const d = await autoPick(me, share, { ...size, shared: its }); if (!d) return null; const stop = await sharedStop(d.h, await fields(), me); return stop ? { stop } : { ...d, how: 'included' };
  }
  // Who does a feature its member left to @Auto: by its rules (apps/5705432.js), the lowest cost of the models their keys offer
  // that is good enough for it: `share`, of the best of them. { app, h, name, cost: what one use is taken to cost } or null where none can.
  // `ask` false (AI Settings, which only says who it would be): no maker is asked what a key offers, so the page does not wait for six of them
  // `shared`: of these connections of somebody else, and no other
  async function autoPick(me, share, { chars = 0, files = 0, videos = 0, ask = true, shared = null } = {}) {
    const f = await fields(), set = await harnessOf(me);
    const r = route.choose((await candidates(me, f, new Set(), shared, ask)).filter(c => !shared || c.h.shared), { policy: set.policy === 'lowest' ? 'lowest' : 'balanced', weight: share, need: route.needs({}, { videos }), est: route.estimate(share, chars, files), cap: set.answer });
    return r && r.pick ? { app: r.pick.the, h: r.pick.h, name: r.pick.name, cost: r.cost, how: 'auto' } : null;
  }
  // What each of these features did for a member in the last 30 days, from the intents it left: Map(the feature's id → { times, cost: US dollars, last })
  async function didBy(me, ids) {
    const f = await fields(), usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, out = new Map(); if (!ids.length) return out;
    for (const r of await q(`SELECT k.entity_in AS feature, count(*)::int AS times, max(c.time) AS last, coalesce(sum(n.v), 0)::float8 AS cost
        FROM mench.active_links k JOIN mench.active_links a ON a.intent_in = k.intent_in AND a.entity_in = $1 AND a.entity_out IS NULL AND a.intent_out IS NULL AND a.value = ANY($2) JOIN mench.interactions c ON c.id = k.intent_in
          LEFT JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.active_links l WHERE l.intent_in = k.intent_in AND l.entity_in = $4 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = ANY($3::bigint[]) AND k.intent_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND c.time >= now() - interval '30 days' GROUP BY 1`, [me.id, PAYS(), ids, usd ? usd.id : 0])) out.set(N(r.feature), { times: N(r.times), cost: Math.round(N(r.cost) * 1e6) / 1e6, last: r.last });
    return out;
  }
  const RULES = new Set([...Object.values(harness.BORN), ...Object.values(guardRules.BORN), CUT.again, CUT.loop, STOPPED, WAITS, 'trial', 'lent']);      // what held an answer back that is no trouble: its member's own limit or rule, a restart after which it is asked again, a loop that leaves out what has stopped answering; and what is no answer: a trial, what another's key paid
  /* What came of the answers asked for in the last hours, by everybody (Mench Tests, apps/3904955.journeys.js): `came`, how many seconds
     after its intent each arrived (null where the intent is older than that: a loop's, or a reply further down), and `missed`, each with what stopped it as Mench has it (credit, busy, key, error ...). What a
     member's own limit or rule held back is neither: it did what they asked of it. */
  async function lately(hours = 24) {
    const [from] = await mench.interactions(q, { if: 'time > now() - make_interval(hours => :hours)', given: { hours } }, 'id', 'time', 1); if (!from) return { came: [], missed: [] };
    const came = await q(`SELECT DISTINCT ON (k.intent_in) CASE WHEN r.intent_out >= $1 THEN extract(epoch FROM a.time - n.time)::float8 END AS after FROM mench.active_links k JOIN mench.active_links r ON r.intent_in = k.intent_in AND r.entity_type = $3 AND r.intent_out IS NOT NULL
      JOIN mench.interactions a ON a.id = k.intent_in JOIN mench.interactions n ON n.id = r.intent_out WHERE k.id >= $1 AND k.value = ANY($2) AND k.entity_out IS NULL AND k.intent_out IS NULL`, [from.id, PAYS(), REPLY]);
    const list = (await idsOf(q, [harness.BORN.failed]).catch(() => ({})))[harness.BORN.failed];
    const missed = list ? await mench.links(q, { with: { c: 'id' }, 'c.time': { over: new Date(Date.now() - hours * 3600000) }, if: `(l.entity_type = ${LISTED} AND l.entity_out = :list OR l.entity_type = ${INCLUDE} AND l.entity_in = :list AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL)`, given: { list } }, 'l.value') : [];
    return { came: came.map(r => (r.after === null ? null : N(r.after))), missed: missed.map(r => ({ kind: harness.WHY.of(r.value) })).filter(m => !RULES.has(m.kind)) };
  }
  // Guardrails (apps/5706500.js): what a member set in their @AIGuardrails profile, and the masks of one answer. Read before
  // anything is sent for them. Where it cannot be read nothing is sent: a rule is not skipped.
  const guard = guardRules({ q, idsOf, PLACED, log });
  // (a space keeps to what the spaces above it set)
  const guardOf = async (me, named = []) => { const set = await guard.of(me, [...new Set(named.flatMap(w => [w.id, ...spaces.above(spaces.held(), w.id)]))]); return { set, mask: guardRules.masker({ kinds: set.kinds, words: set.words }), field: k => (set.entities[k] || {}).name || '', born: k => guardRules.BORN[k] }; };
  // An intent an app was asked and did not answer, or a rule stopped, stands on the list @FailedAnswer (listed.js), put there for the member.
  // `took`: { used, cost }, what its service had counted by then, which its member pays for as for any answer. Where the key was
  // another's, shared with the space the intent is for, what it took stands on a link of theirs (`payer`), since they pay for it.
  // With no intent (`intentId` 0) it is a question no intent asked (a new model tried, a reading for an AI feature), and said of the member
  const failedAt = async (site, me, intentId, appId, model, kind, took = null, payer = 0) => { try { const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!list) return;
    const said = took && took.used ? { input: took.used.input, output: took.used.output, cost: took.cost } : null, lent = !!said && !!payer && payer !== me.id;
    await write(async run => { for (const [who, why, took$] of [[me.id, kind, lent ? null : said], ...(lent ? [[payer, 'lent', said]] : [])])
      await failures.note(run, site.id, me.id, { list, who, intent: intentId, app: appId, value: failures.whySays(why), says: { ...(kind === WAITS ? { asks: model } : { model: failures.modelSays(model) }), ...failures.tookSays(took$) } }); });
    } catch (e) { log('[ai] what stopped an answer to intent ' + intentId + ' was not noted: ' + String(e && e.message).slice(0, 120)); } };
  // Is this a model its maker offers no more? Asked only where it answered that it knows no such model: its list of models costs
  // nothing. { instead } says the same model as it is offered now, where a free or cheaper form of it is what ended
  const withdrawn = async (app, key, model, got) => { if (!got || got.how !== 'status 404' || !app.service.models) return null;
    const list = await app.service.models(key).catch(() => null), all = (list && !list.error && list.models) || []; if (!all.length || has(all, model)) return null;
    const plain = String(model).replace(/:[a-z]+$/i, ''); return { instead: plain !== model && all.includes(plain) ? plain : '' }; };
  // What one use of a version cost in US dollars: as its service said, or at Mench's prices. Null where it has no price there
  const costNow = async (f, id, u, app = 0) => { if (!u || !f || !f.usd) return null; if (u.cost !== undefined) return u.cost;
    const p = await priceOf(f, id), s = u.searches ? await priceOf(f, app) : null, c = p && p.currency === N(f.usd.id) ? costOf(p, { ...u, searches: 0 }) : null; return c === null ? null : c + (s && s.search ? s.search * u.searches : 0); };
  const last = new Map();                                    // member:app → how the latest answer went that this server asked for, for the member's own eyes. How the ones before it went is read from Mench (wentWrong, apps/3900164.aimodels.js)
  // answers an hour for one member: each intent that was answered counts once, by whichever models
  const asked = often(Infinity, { of: q => q(`SELECT k.entity_in AS who, extract(epoch FROM min(c.time)) * 1000 AS at FROM mench.interactions c JOIN mench.active_links k ON k.id = c.id JOIN mench.active_links r ON r.intent_in = k.intent_in AND r.entity_type = ${REPLY} AND r.intent_out IS NOT NULL
    WHERE c.time > now() - interval '1 hour' AND k.entity_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($1) GROUP BY k.entity_in, r.intent_out ORDER BY 2`, [ASKS()]) });
  const tries = often();                                     // keys tried an hour for one member: a wrong key is not guessed at
  const picking = often();                                   // answers picked as the best, or let go, an hour for one member
  // An intent is one question, however many models it is asked of. The limit is 60 questions an hour for one member, and
  // counted once for every model asked, an intent that names every version (44) would take 44 of the 60. So everything one
  // intent sets off (each model, each part of a team, each step of a workflow, each order of a ranking) asks through one
  // turn, counted once. What it costs is held by the member's budgets, as it always was.
  const turnOf = me => harness.turn(() => asked(me.id, HOUR.answers));
  const manySays = () => Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later");

  /* What Mench says of each AI maker, in the fields of the profile every AI app takes (@AIAppProfile): app id → { address, own, where, inline, total, formats }
       address   where it is spoken to (@AIEndpoint), or own: each member gives the address of their own (@AIEndpointOwn)
       where     the page where a key of it is made (@AIKeyPage)
       inline    the largest picture it is sent, and total, the most all the pictures and videos of one question may come to, in bytes. What nothing is said of is the usual (numbers.js)
       formats   the kinds of picture it reads (@AIPictureKinds), where that is not every kind */
  const makers = () => made('what each AI maker takes', async () => {
    const B = harness.BORN, FIELD = { [B.endpoint]: 'address', [B.endpointOwn]: 'own', [B.keyPage]: 'where', [B.largestPicture]: 'inline', [B.largestQuestion]: 'total', [B.pictureKinds]: 'formats' };
    const at = new Map(Object.entries(await idsOf(q, Object.keys(FIELD))).map(([h, id]) => [N(id), FIELD[h]])), by = new Map();
    if (at.size) for (const r of await mench.links(q, { entity_in: [...at.keys()], entity_type: PLACED, alone: true }, 'entity_in, entity_out, value', 'id')) {
      const said = String(r.value || '').split('\n')[0].trim(), field = at.get(N(r.entity_in)), one = by.get(N(r.entity_out)) || {}; by.set(N(r.entity_out), one);
      const is = field === 'own' ? true : field === 'address' ? outbound.endpoint(said) : field === 'where' ? (/^https:\/\/[^\s"<>]+$/i.test(said) ? said : null)
        : field === 'formats' ? said.toLowerCase().split(/[\s,]+/).filter(Boolean).map(k => typeOf(k.replace(/^image\//, ''))) : numberOf(said) ? numberOf(said) * MB : null;
      if (is && (!Array.isArray(is) || is.length)) one[field] = is;
    }
    return by;
  });
  // The AI apps whose makers answer in batches (@Batch): app id → the share of its list price a batch costs, read from
  // the value of the link that places the app under @Batch ("50%").
  const batchOf = () => made('the batches of the AI apps', async () => {
    const id = (await idsOf(q, [harness.BORN.batch]))[harness.BORN.batch], by = new Map();
    if (id) for (const r of await mench.links(q, { entity_in: id, entity_type: PLACED, alone: true }, 'entity_out, value', 'id')) {
      const m = /^\s*(\d{1,3}(?:\.\d+)?)\s*%/.exec(String(r.value || '')), share = m ? N(m[1]) / 100 : NaN;
      if (share > 0 && share <= 1) by.set(N(r.entity_out), share);
    }
    return by;
  });
  // The code sandbox: the apps placed under @CodeSandbox on Mench whose service here knows how to ask for its maker's
  // sandbox.
  const sandboxOf = () => made('the code sandboxes', async () => {
    const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox], by = new Set();
    if (id) for (const r of await mench.links(q, { entity_in: id, entity_type: PLACED, alone: true }, 'entity_out')) by.add(N(r.entity_out));
    return by;
  });
  // The list of AI commands (apps/5705434.js): the entity @AIApps holds that was born @AICommands. The entities under it are what an
  // intent references beside its AI apps to change how they answer. Found by its birth.
  const commandsId = async () => N((await idsOf(q, [harness.BORN.commands]))[harness.BORN.commands]) || 0;
  // The AI apps as Mench lists them, in its order, with whether this code can speak to each. After them, the AI
  // commands in their own order (`command`): a command is no app, and what each does is known by the handle it was born
  // with, as it was while they stood among the apps. The list of commands itself is neither, and is left out. An entity
  // Mench places under both is said once, as the list of apps has it.
  // `beside`: a command that only says something beside an AI app (how heavy the intent is, what the model must be able
  // to do, how it is to answer, that a loop's answer is emailed). It is no AI app, so wherever AI apps are listed to be
  // connected, followed or asked (All Agents, Connectors, who to follow, the Agent Card) it is no entry of the list, and a
  // message or a ranking that names it alone names no AI app. A command this code knows nothing of is one: an entity placed
  // under @AICommands whose skill says what the model is told (apps/7661794.js). In an intent with no AI beside it, the writer's
  // Default AI answers.
  // `of`: the list of which one holds at a time, that Mench places the command under (@AIAnswerLength): of two of them
  // in an intent, the one written last
  async function listsOfOne(ids) {
    const by = new Map(ids.map(id => [id, 0])), effort = (await idsOf(q, ['aireasoningeffort'])).aireasoningeffort || 0;
    for (const r of ids.length ? await q(`SELECT l.entity_out AS id, min(l.entity_in) AS list FROM mench.active_links l JOIN mench.active_links s ON s.entity_in = $3 AND s.entity_out = l.entity_in AND s.entity_type = $2 AND s.intent_in IS NULL AND s.intent_out IS NULL
        WHERE l.entity_out = ANY($1::bigint[]) AND l.entity_type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL GROUP BY 1`, [ids, INCLUDE, SINGLE]) : []) by.set(N(r.id), N(r.list));
    for (const [born, id] of Object.entries(await idsOf(q, Object.keys(harness.TWINS)))) if (effort && by.has(N(id))) by.set(N(id), N(effort));      // Deep Thinking and Quick Answer are two of the efforts, by an older name (TWINS)
    return by;
  }
  const apps = async () => (await made('the AI apps', appsRead)).map(a => ({ ...a }));
  async function appsRead() {
    const says = await makers(), given = (u, s) => s.address ? compatible(u.name || u.handle, s.address) : s.own ? ownAddress(u.name || u.handle) : null;
    const serves = u => { const s = says.get(N(u.id)) || {}, { address, own, ...takes } = s, svc = SERVICES[N(u.id)] || SERVICES[u.born] || given(u, s); return svc ? { ...svc, ...takes } : null; };      // how it is asked, and what Mench says it takes
    const list = await commandsId(), seen = new Set();
    const rows = (await mench.links(q, { with: { u: 'entity_out' }, entity_type: INCLUDE, entity_in: [AI_APPS, list].filter(Boolean), 'u.id': { not: list }, alone: true, given: { list } }, `u.id, u.handle, ${BORN('u')} AS born, u.name, u.cover, u.bio, (l.entity_in = :list) AS command`, `(l.entity_in = :list), ${listOrder.UNDER('l')}`))
      .filter(u => !seen.has(N(u.id)) && seen.add(N(u.id))), one = await listsOfOne(rows.filter(u => u.command).map(u => N(u.id)));
    const starts = new Set([harness.BORN.batch, harness.BORN.team, harness.BORN.flow, harness.BORN.sandbox, harness.BORN.rank, harness.BORN.auto, EVERY, 'defaultai', ...Object.keys(MAKES)]);      // what does something by itself, or has a flag of its own
    return rows.map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '', command: u.command === true || undefined, asks: harness.ASKS[u.born] || arenaRules.ASKS[u.born] || undefined, emails: u.born === harness.BORN.emails || undefined, beside: !!(harness.ASKS[u.born] || arenaRules.ASKS[u.born]) || u.born === harness.BORN.emails || (u.command === true && !starts.has(u.born) && N(u.id) !== ALL && !SERVICES[N(u.id)] && !SERVICES[u.born]) || undefined, of: (u.command === true && one.get(N(u.id))) || undefined, all: N(u.id) === ALL || undefined, every: u.born === EVERY || undefined, makes: MAKES[u.born] || undefined, auto: u.born === harness.BORN.auto || undefined, dflt: u.born === 'defaultai' || undefined, batch: u.born === harness.BORN.batch || undefined, team: u.born === harness.BORN.team || undefined, flow: u.born === harness.BORN.flow || undefined, sandbox: u.born === harness.BORN.sandbox || undefined, rank: u.born === harness.BORN.rank || undefined, born: u.born, service: serves(u) }));
  }
  // The versions of an app, as Mench lists them: the entities under its list of versions (the entity under the app whose
  // handle ends in "Versions"), in the list's order, newest first. Each answers as one model: the model id is the value of
  // the link that lists it, or, for a version written as a model first answered, its name.
  //   listedOn   every one an app's list holds ('chat': its versions; 'image', 'video'), the ones their makers shut down among them: what those wrote is still an AI's
  //   versions, mediaOf   the ones it can be asked as today. One that took the place of others says which (`was`), so that whoever chose one of those is answered by it
  const retired = retirement({ q, write: work => write(work) });
  const listedOn = async (app, kind = 'chat') => (await made('the ' + kind + ' models of ' + app.id, () => kind === 'chat' ? versionsRead(app) : mediaRead(app, kind))).map(v => ({ ...v }));
  async function inUse(app, kind) {
    const list = await listedOn(app, kind), off = await retired.off(), was = id => [...off].filter(([, to]) => to === id).map(([old]) => old);
    return off.size ? list.filter(v => !off.has(v.id)).map(v => { const old = was(v.id); return old.length ? { ...v, was: old } : v; }) : list;
  }
  const versions = app => inUse(app, 'chat'), mediaOf = (app, kind) => inUse(app, kind);
  //   everListed   for several apps at once, what the lists of each hold or ever held, of every kind, and the models of other makers it is a route to: Map(app → { own, via }). What a model wrote is
  //                still its maker's once it was taken off the list
  const LISTS = v => `(${BORN(v)} LIKE '%versions' OR ${BORN(v)} LIKE '%imagemodels' OR ${BORN(v)} LIKE '%videomodels')`;      // an app's lists of models, by the handles they were born with
  async function everListed(ids) {
    const out = new Map(ids.map(id => [N(id), { own: [], via: [] }])); if (!ids.length) return out;
    for (const r of await q(`SELECT DISTINCT lv.entity_in AS app, c.entity_in AS list, c.entity_out AS id, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = c.entity_in AND l.entity_out = c.entity_out AND l.entity_type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL) AS listed
        FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out JOIN mench.interactions c ON c.entity_in = v.id AND c.entity_type = $2 AND c.entity_out IS NOT NULL AND c.intent_in IS NULL AND c.intent_out IS NULL
        WHERE lv.entity_in = ANY($1::bigint[]) AND lv.entity_type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${LISTS('v')}`, [ids, INCLUDE])) out.get(N(r.app)).own.push(N(r.id));
    for (const r of await mench.links(q, { entity_out: ids, entity_type: ID.FOLLOW, alone: true }, 'entity_out AS app, entity_in AS id')) out.get(N(r.app)).via.push(N(r.id));
    return out;
  }
  async function versionsRead(app) {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out
      JOIN mench.active_links lu ON lu.entity_in = v.id AND lu.entity_type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.active_entities u ON u.id = lu.entity_out
      WHERE lv.entity_in = $1 AND lv.entity_type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lv.id, ${listOrder.UNDER('lu')}`, [app.id, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', model: String(u.model || '') })).filter(v => v.model && !GENERIC(v.model));
  }
  // The models an app makes pictures or video with, as Mench lists them: the entities under its list of image or video
  // models (@GrokImageModels, @GeminiAIVideoModels...), best first, each with its model id as the value of the link that lists it.
  async function mediaRead(app, kind) {
    return (await q(`SELECT u.id, u.handle, u.name, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out
      JOIN mench.active_links lu ON lu.entity_in = v.id AND lu.entity_type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.active_entities u ON u.id = lu.entity_out
      WHERE lv.entity_in = $1 AND lv.entity_type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id, ${listOrder.UNDER('lu')}`, [app.id, INCLUDE, kind === 'video' ? '%videomodels' : '%imagemodels']))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, model: String(u.model || '') })).filter(v => v.model);
  }
  /* Who hears a reply to this intent, for the window of a reply, which says it before anything is written (apps/44403.page.window.js).
       by       the AI that answers it, because it wrote the intent or the answer the intent is an idea of: null where a person did, or
                where the member has not connected it (`not`: that AI, and of an agent why it does not answer them now). The agent, where the answer was written as one
       others   the AIs that answered the same question for this member, each one press away
       off      the member chose that a reply asks only what it references
       intents    how many intents of the conversation the one that answers is told */
  const handleOf = async born => { const id = (await idsOf(q, [born]))[born], [u] = id ? await mench.entities(q, { id }, 'handle') : []; return u ? u.handle : ''; };
  async function whoHears(me, id) {
    if (!me || !me.id || me.viaKey) return null; const conns = await connections(q, me);
    const over = await talk.up(id, 60), whole = over[0] && over[0].how === 'holds' ? over[0].id : 0, at = whole || N(id), all = await apps();
    const [p] = await mench.intents(q, { id: N(id) }, 'entity_creator AS creator'); if (!p) return null;
    const face = async ids => (ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }));
    const plan = replying.plans([N(p.creator)], [...await writersOf([N(p.creator)], all), ...all.filter(a => a.service && a.id === N(p.creator)).map(a => ({ id: a.id, handle: a.handle, name: a.name, app: a.id, kind: 'chat', model: '', listed: true }))]);
    const theirs = await sharedFor(me, await spacesFor(me, at)), on = appId => conns.some(c => c.app === N(appId)) || theirs.has(N(appId));
    const w = plan.find(x => on(x.app)) || plan[0] || null, agent = w ? await agents.asked(me, 0, [], [N(id), at]).catch(() => null) : null; if (!agent && !conns.length && !theirs.size) return null;
    const can = agent ? !!(await agentDoer(me, agent, false).catch(() => null)) : !!w && on(w.app);      // (an agent answers with whichever model answers as it for this member, and not the one that wrote the intent)
    const [who] = agent ? [agent] : w ? await face([w.how === 'version' ? w.as || w.id : w.app]) : [], small = u => ({ handle: u.handle, name: u.name, cover: u.cover });
    // the question: what the answer answers; or this very intent, where a person wrote it
    const asked = w ? N((over[whole ? 1 : 0] || {}).id) : N(id);
    const rows = asked ? await mench.links(q, { with: { p: 'intent_in' }, intent_out: asked, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.id': { not: at }, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))', given: { me: me.id, asks: ASKS() } }, 'DISTINCT p.entity_creator AS creator') : [];
    const wrote = await writersOf(rows.map(r => N(r.creator)).filter(x => x !== N(p.creator)), all), others = [];
    for (const v of wrote) if (v.kind === 'chat' && v.listed && !others.some(o => o.id === v.id) && on(v.app)) others.push(v);
    return { by: can && who ? small(who) : null, not: w && !can && who ? { ...small(who), why: agent ? await nobodySays(me, agent) : undefined } : undefined, others: (await face(others.slice(0, 12).map(o => o.id))).map(small), none: await handleOf(harness.BORN.followUpsOff), off: !(await harnessOf(me)).followUps || undefined, intents: Math.min(talks.MOST.intents, over.filter(r => r.how !== 'holds').length + 1) };
  }
  // What Mench says of the writers of intents that are replied to (apps/3467924.replies.js): every list of an AI app that holds, or
  // ever held, one of them. Read from the interactions, which keep a place that was taken back since: a version its app has
  // taken off its list still wrote its intents, and a reply to one of them is still a reply to that app. `listed`: on that
  // list today. `model`: the value of its newest place there, or its name, as the lists themselves have it.
  async function writersOf(ids, all) {
    const of = (all || []).filter(a => a.service).map(a => a.id);
    if (!ids.length || !of.length) return [];
    const rows = (await q(`SELECT DISTINCT ON (c.entity_out, c.entity_in) c.entity_out AS id, u.handle, u.name, lv.entity_in AS app, ${BORN('v')} AS list, coalesce(nullif(c.value, ''), u.name) AS model,
        EXISTS (SELECT 1 FROM mench.active_links lu WHERE lu.entity_in = c.entity_in AND lu.entity_out = c.entity_out AND lu.entity_type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL) AS listed
      FROM mench.interactions c JOIN mench.active_entities u ON u.id = c.entity_out JOIN mench.active_entities v ON v.id = c.entity_in
      JOIN mench.active_links lv ON lv.entity_out = v.id AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE c.entity_type = $3 AND c.entity_out = ANY($1::bigint[]) AND lv.entity_in = ANY($2::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL
        AND ${LISTS('v')}
      ORDER BY c.entity_out, c.entity_in, c.id DESC`, [ids, of, INCLUDE]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), kind: /imagemodels$/.test(String(r.list)) ? 'image' : /videomodels$/.test(String(r.list)) ? 'video' : 'chat', model: String(r.model || ''), listed: r.listed === true }));
    // one its maker shut down is asked as the model that took its place (`as`), and as its app where none did
    const off = await retired.off(); if (!rows.some(r => off.has(r.id))) return rows;
    return Promise.all(rows.map(async r => { if (!off.has(r.id)) return r; const to = (await inUse(all.find(a => a.id === r.app), r.kind)).find(v => v.id === off.get(r.id)); return to ? { ...r, model: to.model, was: r.model, listed: true, as: to.id } : { ...r, listed: false }; }));
  }
  /* The models an intent names (rows of { id, name: its model id, app }) as they are asked today: one its maker shut down as the one that took
     its place, and where Mench names none as the one its app answers with */
  async function asNow(named, all) {
    const off = await retired.off(); if (!named.some(v => off.has(N(v.id)))) return named;
    return Promise.all(named.map(async v => { if (!off.has(N(v.id))) return v; const to = (await versions(all.find(a => a.id === N(v.app)))).find(x => x.id === off.get(N(v.id))); return { ...v, name: to ? to.model : LATEST, gone: true, by: to ? to.name : '' }; }));
  }
  // a member's connections to AI models: made, tried, shared with a space, ended (Connectors)
  const { offered, latest, add, connections, held, spacesAmong, spacesFor, sharedFor, givenTo, shares, share, billedOf, peopleLines, payerOf, stoppedFor, wentWrong,
    state, tryIt, stateOf, write, connect, models, setModel, disconnect, plainId, twinAmong, routeFollows, offeredBy, PLAIN, iconOf, icons, modelsAmong, modelsUnder,
    broughtBy, titleOf, twinOf, modelEntity } = require('./3900164.aimodels')({ q, log, home, pool, keys, freeHandle, readers, filesAmong, pub, versions, apps, writersOf, features, last, fields: (...a) => fields(...a), costNow, failedAt,
    tries, defaultSays, listedOn, retired, treeOf: (...a) => treeOf(...a), talk: { read: (...a) => talk.read(...a) } });
  // the models a maker lists, and the new ones among them (All Models)
  const edits = require('./3467924.edits')({ q, pub, LIMITS, readers, apps: () => apps(), writersOf: (...a) => writersOf(...a), marks: () => marks(), keepOf: (...a) => keepOf(...a), half: async () => N((await bornAs('halfanswer') || {}).id) || 0, write: work => write(work) });
  const { arrange, newOnes, nameOf, listOf, settle, discover, marks } = require('./3895802.find')({ q, log, pub, retired, listedOn, apps, fields: (...a) => fields(...a), write, iconOf, twinAmong, PLAIN, tryIt, held, last });

  // What the intent shows, made into what this AI can take: photos as bytes (made smaller where they are too large, and
  // where ffmpeg is here), or by their address; a video as it is for a service that watches video, and otherwise as
  // frames of it. Whatever cannot be shown is said in words, so the AI knows it is there.
  // A file is read once for every model that is shown it at the same moment, and made smaller once: an intent asked of every
  // version of every app used to fetch its photo once for each of them. What was read is kept a minute, unless it is
  // large (a video), which is let go as soon as those waiting for it have it.
  const fileMemo = new Map();                                // 'read:<address>:<most>' or 'small:<address>' → { at, got }
  const fileOnce = (key, work) => {
    const now = Date.now();
    for (const [k, v] of fileMemo) if (now - v.at > 60000) fileMemo.delete(k);
    let v = fileMemo.get(key);
    if (!v) {
      v = { at: now, got: Promise.resolve().then(work) }; fileMemo.set(key, v);
      const mine = v;
      mine.got.then(r => { const size = Buffer.isBuffer(r) ? r.length : r && r.bytes ? r.bytes.length : 0; if (!r || size > 32 * MB) { if (fileMemo.get(key) === mine) fileMemo.delete(key); } }, () => { if (fileMemo.get(key) === mine) fileMemo.delete(key); });
    }
    return v.got;
  };
  const seen = (f, as, values = {}) => '@' + f.handle + ': ' + skill.line('SayWhatAnAICannotSee', as, values);      // what a file is to the model: attached, or why it is not
  const unseen = (f, as) => seen(f, as) + (f.shows ? ': ' + f.shows : '');      // (one that is not attached is told by what it shows, where a line says that: apps/3904406.shows.js)
  async function seeable(svc, key, files, most = 12, taken = 0) {      // taken: the bytes other files of the same question took before
    const parts = [], said = [];
    let spent = taken;
    const largest = svc.inline || ALLOWS.picture, room = n => spent + n <= (svc.total || ALLOWS.question);
    const photo = (f, got, bytes, type) => {
      if (bytes && bytes.length <= largest && room(bytes.length) && (!svc.formats || svc.formats.includes(type))) { spent += bytes.length; parts.push({ image: true, type, b64: bytes.toString('base64') }); said.push(seen(f, 'photo')); return true; }
      return false;
    };
    for (const f of files.slice(0, most)) {
      if (f.kind === 'photo') {
        const got = await fileOnce('read:' + f.url + ':' + 25 * MB, () => media.read(f.url, 25 * MB));
        if (got && got.bytes && photo(f, got, got.bytes, got.type)) continue;
        if (got && got.bytes) { const small = await fileOnce('small:' + f.url, () => media.shrink(got.bytes, got.ext)); if (small && photo(f, got, small, 'image/jpeg')) continue; }
        if (svc.url && /^https:\/\//.test(f.url) && (!svc.formats || svc.formats.includes(typeOf((/\.([a-z]{3,4})(\?|$)/i.exec(f.url) || [])[1])))) { parts.push({ image: true, url: f.url }); said.push(seen(f, 'photo by address')); continue; }
        said.push(unseen(f, 'photo not shown'));
        continue;
      }
      if (f.kind === 'audio') { said.push(seen(f, 'voice note')); continue; }
      if (f.kind === 'document') continue;      // (a PDF is named in the text, and what is in it is not handed on)
      // a video
      const got = await fileOnce('read:' + f.url + ':' + 100 * MB, () => media.read(f.url, 100 * MB));
      if (!got || !got.bytes) { said.push(unseen(f, got && got.big ? 'video too large' : 'video not read')); continue; }
      if (svc.video) {
        if (room(got.bytes.length)) { spent += got.bytes.length; parts.push({ video: true, type: got.type, b64: got.bytes.toString('base64') }); said.push(seen(f, 'video')); continue; }
        const uri = svc.upload ? await svc.upload(key, got.bytes, got.type, f.handle) : null;
        if (uri) { parts.push({ video: true, type: got.type, uri }); said.push(seen(f, 'video')); continue; }
      }
      const shots = await media.frames(got.bytes, got.ext, 6);
      if (shots) {
        const kept = [];
        for (const fr of shots.frames) if (fr.bytes.length <= largest && room(fr.bytes.length)) { spent += fr.bytes.length; parts.push({ image: true, type: 'image/jpeg', b64: fr.bytes.toString('base64') }); kept.push(clock(fr.at)); }
        if (kept.length) { said.push(seen(f, 'video in frames', { length: clock(shots.length), count: kept.length, times: kept.join(', ') })); continue; }
      }
      said.push(unseen(f, 'video not shown'));
    }
    return { parts, said, spent };
  }

  // The answer's words, made safe to publish: a reference stays a reference only when it names an entity or an intent that is
  // there, that the answer may point to, with a kind of link it may write. Anything else is kept as words: a zero-width
  // space after the @ or # stops it being read as a reference, so it neither links to anyone nor makes a new intent.
  async function protocol(text, ok, budget) {
    const TOKEN = new RegExp(String.raw`(^|[^A-Za-z0-9_\u200b])(?:(${Mench.OPEN})|([-+!?:;.,|=_~^*]))?([@#])(${Mench.NAME})`, 'gu');      // (as the grammar finds one, and after any sign at all: engine/mench.js)
    const found = [...String(text).matchAll(TOKEN)];
    const handles = [...new Set(found.filter(m => m[4] === '@').map(m => m[5].toLowerCase()))], tags = [...new Set(found.filter(m => m[4] === '#').map(m => m[5].toLowerCase()))];
    const entities = new Map((handles.length ? await mench.entities(q, { named: handles }, 'id, handle') : []).map(r => [r.handle.toLowerCase(), r]));
    const intents = new Map((tags.length ? await mench.intents(q, { named: tags, given: { limits: LIMITS } }, `p.id, p.hashtag, (${OPEN.replace('$L', ':limits')}) AS open`) : []).map(r => [r.hashtag.toLowerCase(), r]));
    return String(text).replace(TOKEN, (all, lead, open = '', prefix = '', sign, name) => {
      const mark = prefix + sign, low = name.toLowerCase(), hit = sign === '@' ? entities.get(low) : intents.get(low);
      // the reply to the intent it answers is the lead's alone, written by this code: an idea that replies to it too would be a
      // second answer in its replies (#LearnMenchPlatform)
      const again = sign === '#' && hit && ok.answered && N(hit.id) === ok.answered && mark === ok.reply;
      const fine = !/^\d+$/.test(name) && hit && !again && ok.marks.has(mark) && (sign === '@' ? !ok.settings.has(N(hit.id)) : (hit.open || ok.intents.has(N(hit.id)))) && budget.left-- > 0;
      return lead + open + (fine ? mark + (sign === '@' ? hit.handle : hit.hashtag) : mark + '​' + name);
    });
  }

  // An intent was published. If it references AI apps its author is connected to, or one exact model of such an app (the
  // entity that stands for it, under the app's "Versions"), each is asked, and each answer is published in the Mench
  // protocol (see the top of this file). Nothing is awaited by the reader: the answers arrive when they are written.
  // Returns at once the handles that will answer.
  // The limits an answer must keep: every restriction on the intent that asked, written as the intent writes it. Null when one
  // of them cannot be written again, and then nothing is answered.
  // `me`: whoever asks, where that may be somebody else than its writer, who reads the answer too: named where the limits leave them out
  async function keepOf(intentId, m, me) {
    const limits = await mench.links(q, { with: { 'u?': 'entity_in', 'p?': 'intent_out' }, intent_in: intentId, entity_type: LIMITS }, 'l.entity_type AS type, l.value, u.handle, p.hashtag', 'l.id');
    const keep = limits.map(l => { const mark = m.mark(N(l.type)), name = l.handle || l.hashtag; return mark && name && mark.endsWith(l.handle ? '@' : '#') ? mark + name + (l.value ? ' ' + String(l.value).replace(/\s+/g, ' ').slice(0, 400) : '') : null; });
    if (keep.includes(null) || (keep.length && !m.mark(GRANT))) return null;
    const [p] = keep.length && me ? await mench.intents(q, { id: intentId }, 'entity_creator AS creator') : [], by = p && N(p.creator) !== N(me.id) ? (await readers.of({ id: N(intentId), creator: N(p.creator) }, me)).find(x => x.id === N(p.creator)) : null; if (by && !keep.includes(by.line)) keep.push(by.line);
    const stop = keep.length ? await spaces.stops(q, intentId) : ''; if (stop) keep.push(stop);      // a task of a space answered: the answer goes no further than the task
    return keep;
  }
  // The intent as it stands when an answer to it is written, which can be minutes after it was asked. Its limits: one limited
  // meanwhile was answered in the open, since they were read before the model was asked. And its hashtag: a reply to a name
  // nobody has any more makes a new, empty intent of that name, so an intent removed or renamed while a model was answering came
  // back as one. An intent that is gone is answered to whoever asked alone: they paid for it, and it is counted. So is one that was
  // given other readers meanwhile, where the model was told an intent one of them may not read (`told`; `past`: a batch says so itself).
  async function standsNow(p, me, m, { told = {}, past = false } = {}) {
    const [row] = await mench.intents(q, { id: p.id }, 'hashtag'), alone = [m.mark(ID.INCLUDES_ANY) + me.handle], keep = row ? await keepOf(p.id, m, me) : alone;
    return { hashtag: row ? row.hashtag : '', keep: keep === null || past || (row && !(await allMay(p, told))) ? alone : keep };
  }
  /* May everybody who reads the answer to this intent read each of these: `asked`, what its writer put into the question themselves (the
     conversation it goes on, the intents it leads to), and `beside`, what is told besides (their context, pins, an agent's notebook), which
     whoever's key pays (`pays`) reads with the answer too? */
  async function allMay(p, { asked = [], beside = [], pays = 0 }) {
    for (const [ids, also] of [[asked, []], [beside, [pays].filter(Boolean)]]) { const want = [...new Set(ids.map(N))].filter(Boolean); if (want.length && (await readers.tells(await readers.everyone({ id: p.id, also }), want)).size < want.length) return false; }
    return true;
  }
  // a loop as it is named today, for the same reason: '' once it is gone
  const loopNow = async me => (me.viaLoop && me.loopTag ? ((await mench.intents(q, { named: me.loopTag }, 'hashtag'))[0] || {}).hashtag || '' : '');

  async function wake(site, me, intent, opts = {}) {      // opts.sure: its writer has seen what it costs to ask so many, and said yes
    const sure = opts.sure ? { sure: true } : {}, room = intent && !intent.added ? await agents.inRoom(intent.id).catch(() => null) : null, out = await wakeApps(site, me, intent, { ...sure, ...(room ? { leave: room.all } : {}) });
    // in a conversation of several people and agents each agent the message names answers by itself, and the others there are asked nothing (apps/3541686.rooms.js)
    for (const id of room ? room.speak : []) { if (out.stopped || out.waits) break; const one = await wakeApps(site, me, intent, { ...sure, only: id, leave: room.all }); out.push(...one.filter(h => !out.includes(h))); for (const k of ['held', 'batched']) if (one[k] && one[k].length) out[k] = [...(out[k] || []), ...one[k]]; for (const k of ['stopped', 'waits']) if (one[k]) out[k] = one[k]; }
    if (!agentsOut || out.stopped || out.waits) return out;               // an intent one of its writer's own rules kept from every AI goes to no agent either
    let more = null; try { more = await agentsOut.wake(site, me, intent); } catch (e) { log('[a2a] the agents #' + (intent && intent.hashtag) + ' names were not asked: ' + String(e && e.message || e).slice(0, 200)); }
    if (!more || (!more.length && !more.held.length && !more.stopped)) return out;
    const all = [...new Set([...out, ...more])]; all.batched = out.batched || [];
    if (more.stopped) all.stopped = more.stopped;
    const unasked = [...(out.held || []), ...more.held];    // an AI a reply could not ask (wakeApps), an agent an intent names that was not sent it
    if (unasked.length) all.held = unasked;
    return all;
  }
  async function wakeApps(site, me, intent, opts = {}) {      // opts.again: [{ app, model }], the answers a restart cut off (askAgain), or with `hand` the ones that did not come, asked once more by their member (askOnceMore): only they are asked
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), all = await apps();
    // An edited intent asks only what the edit added: `intent.added`, the entities and intents it did not reference before
    // (publish.js). A new intent has no `added` and asks everything it references, as before.
    const only = intent && intent.added ? { entities: (intent.added.entities || []).map(N), intents: (intent.added.intents || []).map(N) } : null;
    const leave = opts.leave || (opts.again ? await agents.inRoom(intent.id).then(r => r && r.all.filter(id => !r.speak.includes(id)), () => null) : null);      // the agents of a conversation of several that this question is not for: each that is named there is asked by itself (`opts.only`), and where a restart cut it off, whoever was named
    const every = (await mench.links(q, { intent_in: intent.id, entity_in: mench.SOME, entity_type: kinds, entity_out: mench.NONE }, 'DISTINCT entity_in')).map(r => N(r.entity_in)), refs = every.filter(id => (opts.only ? id === opts.only : !(leave || []).includes(id)) && (!only || only.entities.includes(id)));
    if (refs.length && !ownTurn(me, intent) && await tellsAI(every)) return [];      // a skill names an agent, a command or a model because it is about it: it asks nobody, unless it is a loop and this is its turn
    const guide = refs.length ? await guideIn(every, async () => aloneIn(((await mench.intents(q, { id: intent.id }, 'body'))[0] || {}).body)) : null; if (guide && guide.rule) return []; if (guide) for (const id of guide.of) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); }
    // A reply to an intent an AI wrote is asked of that AI as if it were referenced: the version that wrote it, or the app. As
    // with any reference, only when the member who replies has that AI connected with their own key. `replied`: the writers
    // the intent does not reference itself, so that every one of them that is an AI's entity is asked (apps/3467924.replies.js).
    const replied = [];
    for (const r of await mench.links(q, { with: { p: 'intent_out' }, intent_in: intent.id, entity_type: ASKING, entity_in: mench.NONE, entity_out: mench.NONE, if: '(:x::bigint[] IS NULL OR l.intent_out = ANY(:x::bigint[]))', given: { x: only ? only.intents : null } }, 'DISTINCT p.entity_creator AS creator'))
      if (!leave && !refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }      // (there each message answers the one before it, whoever that is of)
    // @AIFollowUps (apps/5705434.js): where the member chose so, or the reply says so itself, it asks only what it references, as any
    // intent does. Their choices are read only where a reply is in play. (An answer asked again after a restart is the question it
    // was.)
    let followUps = true;
    if (replied.length && !opts.again) { const c = await harnessOf(me, intent.id).catch(() => null), version = every.includes(N((await idsOf(q, ['AIEdit'])).aiedit));      // (a new version of the intent it answers, offered to its writer, is no question)
      if (version || (c && !c.followUps)) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; } }
    // what they say to a job that is under way, or waits, is told to its next step, and asks nobody by itself (apps/7888390.js)
    const toJob = replied.length > 0 && !opts.again && await job.hears(me, intent.id).catch(() => false); if (toJob) { for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; }
    // @AIWorkflow (apps/5706747.js): a reply its writer writes to a workflow of theirs sets off a run on that reply; an edit, only where it made the intent that reply. What a step of
    // a workflow made sets off none: two that answer each other would never end
    const flowApp = me.viaFlow ? null : all.find(a => a.flow), above0 = flowApp && (!only || only.intents.length) ? await flow.above(me, intent.id) : null, above = above0 && (!only || only.intents.includes(N(above0.id))) ? above0 : null;
    if (!refs.length && !above) return Object.assign([], toJob ? { toJob } : {});
    const [p] = await mench.intents(q, { with: { c: 'version' }, id: intent.id }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, c.entity_creator AS hand');
    if (!p || (N(p.creator) !== me.id && !(only && N(p.hand) === me.id) && !opts.again && !opts.sure)) return [];      // whoever wrote it asks, and whoever may change it and added the AI model to it, each with their own key (asked again, it is the question it was: askAgain, askOnceMore)
    p.body = await openBody(p, me);                                                  // a limited intent (a message, say) is read only by those it is for
    if (p.body === null) return [];
    // which models: an app referenced by its own entity answers with the model the member chose; a model referenced by the
    // entity that stands for it answers as that model; @AllAIAgents asks every app the member has connected
    const named = await asNow(await q(`SELECT u.id, coalesce(nullif(lu.value, ''), u.name) AS name, lv.entity_in AS app FROM mench.active_links lu JOIN mench.active_entities u ON u.id = lu.entity_out JOIN mench.active_entities v ON v.id = lu.entity_in
      JOIN mench.active_links lv ON lv.entity_out = v.id AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.entity_type = $3 AND lu.entity_out = ANY($1) AND lv.entity_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.intent_in IS NULL AND lu.intent_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]), all);
    const want = new Map();                                  // app id → the models asked of it: LATEST, EACH, or a model id
    const add = (appId, model) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); };
    const each = all.some(a => a.every && refs.includes(a.id));
    // @AIRanking (apps/5710276.js): referenced with no AI app beside it, every app its writer connected ranks, as with @AllAIAgents
    const rankApp = all.find(a => a.rank), ranksNamed = !!rankApp && refs.includes(rankApp.id);
    // (a command that only says something beside an AI app, as @DeepThinking does, is no AI app beside it: apps/5710276.js, alone)
    const everyone = refs.includes(ALL) || (ranksNamed && ranking.alone(all, refs, rankApp.id, named.length));
    for (const a of all) if (a.service) {
      if (refs.includes(a.id) || everyone) add(a.id, LATEST);
      if (each) add(a.id, EACH);
    }
    // (an app the intent names itself answers with the model its member chose: the version whose answer it replies to, as each message to an AI model does in Messages, is not asked beside it)
    for (const v of named) if (replied.includes(N(v.id)) && every.includes(N(v.app)) && !each) replied.splice(replied.indexOf(N(v.id)), 1); else add(N(v.app), String(v.name));
    // @DefaultAI (apps/3895805.js): the member's default answers, as if the intent had referenced it by its own name: the AI
    // app (with the model it answers with today) or the one version they chose
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const d = await features.defaultOf(me).catch(() => null);
        if (d) { add(d.app.id, d.model || LATEST); last.set(me.id + ':' + dfltApp.id, { ok: true, at: Date.now(), intent: p.hashtag }); }
        else last.set(me.id + ':' + dfltApp.id, { ok: false, at: Date.now(), error: Sx('SayYouHaveNoDefaultAIModelYetConnectAnAIModelWi36jw', "You have no default {AI model} yet: connect {an AI model} with your own key and it becomes your default") }); } }
    // Model Arena (apps/7694832.js): an intent that references @AIReview or @AIConsensus asks the AI apps beside it to review or to
    // sum up. The version whose answer it replies to is not asked for that (it would review itself) unless its app is
    // referenced; with no AI app beside the command, the member's Default AI is asked
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) {
      for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } }
      replied.length = 0;
      if (!want.size) { const d = await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    }
    // Agents (apps/7694826.js): an intent that references an agent of its writer's, or replies to an answer written as one, is
    // answered by the agent's model, as the agent: told what it is for, the context that names it, and its notebook
    let agentAsked = null, agentNamed = false, agentNot = null;      // (agentNot: the agent nobody answers as, with why)
    { const ag0 = opts.leave && !opts.only ? null : await agents.asked(me, intent.id, refs, leave ? [] : await wholesOf([intent.id])).catch(e => { log('[ai] the agents of member ' + me.id + ' could not be read: ' + String(e && e.message).slice(0, 160)); return null; });
      const ag$ = ag0 && (followUps || refs.includes(ag0.id)) ? ag0 : null, early = ag$ && handed && refs.includes(ag$.id) ? await handed.waits(intent.id, ag$.id).catch(() => '') : '', ag = early ? null : ag$;      // (a reply to an agent's answer is a follow-up too. A task it is given whose time has not come, or that is done, is not begun: apps/3897375.agents.js)
      agentNamed = !!ag$;
      if (ag) { const d = await agentDoer(me, ag).catch(() => null);
        // a reply to an answer written as the agent is the agent's to answer: the version that wrote that answer is not asked beside it
        if (!refs.includes(ag.id) || replied.length) { for (const v of named) if (replied.includes(N(v.id))) { const set = want.get(N(v.app)); if (set) { set.delete(String(v.name)); if (!set.size) want.delete(N(v.app)); } } replied.length = 0; }
        if (d) { if (d.how !== 'given') add(d.app.id, d.model || LATEST); agentAsked = { agent: ag, app: d.app.id, model: d.model || '', spaces: d.how === 'given' ? [] : d.spaces || ag.spaces || [], h: d.h }; last.set(me.id + ':' + ag.id, { ok: true, at: Date.now(), intent: p.hashtag }); }      // (`h`: a connection the agent was given answers as the agent and nothing else: another AI model the intent names is asked with its writer's own)
        else { agentNot = { handle: ag.handle, why: await nobodySays(me, ag) }; last.set(me.id + ':' + ag.id, { ok: false, at: Date.now(), error: agentNot.why }); } } }
    // A command with no AI beside it: the writer's Default AI answers, as if the intent had named it. By everything the intent
    // references and answers: one that names or answers an AI, or an agent, is theirs, and a command an edit adds to such an
    // intent asks nobody a second time
    if (!want.size && !agentNamed && !above && commands.alone(all, every) && refs.some(id => all.some(a => a.command && a.id === id))) {
      const others = [...every, ...replied].filter(id => !all.some(a => a.id === id));
      const theirs = (await writersOf(others, all)).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false) || (!!only && !!(await agents.asked(me, intent.id, every, await wholesOf([intent.id])).catch(() => null)));
      const d = theirs ? null : await features.defaultOf(me).catch(() => null); if (d) add(d.app.id, d.model || LATEST); }
    // Shared keys: an intent that names a space of its writer's is answered with the connections shared with that
    // space, for the apps they cover; with the writer's own for the rest
    const spaces = await spacesFor(me, p.id); if (agentAsked) for (const t of agentAsked.spaces) if (!spaces.some(w => w.id === t.id)) spaces.push(t);      // (an agent others share: the spaces it is shared with are named with it. One everybody may ask: the one whose shared key answers)
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    if (me.viaKey || me.viaLoop) for (const [k, c] of shared) if (c.shared.owner.id !== me.id) shared.delete(k);      // somebody else's key answers what a person wrote signed in on the site: never a loop, an agent or an API key of theirs
    // The writers of the intents this one replies to (apps/3467924.replies.js). A version its app lists today is asked already, as
    // `named` has it; its model is kept here so that where the member's key can no longer use it the app still answers.
    // A version its app lists no more is answered by its app, and so is a model that only makes pictures or video: the app reads
    // the reply first, with what was made in front of it, and makes another only where the reply asks for one (else "Thanks"
    // under a video makes a new video). And where the member has not connected that AI's app, they are told so as the intent is
    // published (`held`), never left with nothing.
    const unasked = agentNot ? [agentNot] : [], again = new Map(), answered = new Set();
    {
      // (should Mench not be read here, the reply is asked as it was before this: whoever `named` has is asked)
      const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(e => { log('[ai] who wrote the intents #' + p.hashtag + ' replies to could not be read: ' + String(e && e.message || e).slice(0, 160)); return []; })) : [];
      const reached = new Set(), missed = [];
      for (const w of wrote) {
        const app = all.find(a => a.id === w.app);
        if (!app || !app.service) continue;
        if (!(await heldX(app.id))) { missed.push({ w, app }); continue; }
        reached.add(w.id); answered.add(app.id);
        if (w.how === 'version') { if (!again.has(app.id)) again.set(app.id, new Set()); again.get(app.id).add(w.model); }
        else if (w.how !== 'make' || !all.some(a => a.makes && refs.includes(a.id))) add(app.id, LATEST);      // (a reply that asks every agent of a kind for one is answered by them)
      }
      // a writer none of whose apps the member has connected: said once, by the app to connect
      for (const { w, app } of missed) if (!reached.has(w.id) && !unasked.some(x => x.handle === w.handle)) unasked.push({ handle: w.handle, why: Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your {reply}", app.name) });
    }
    const out0 = list => { if (unasked.length) list.held = unasked; return list; };      // what is handed back says who could not be asked, whoever else was
    // @AllPhotoAgents and @AllVideoAgents: every connected app that makes pictures (or video) makes one from the intent
    const makers = [];
    for (const kind of ['image', 'video']) {
      const agent = all.find(a => a.makes === kind && refs.includes(a.id)); if (!agent) continue;
      let any = false;
      for (const a of all) if (a.service && (kind === 'video' ? a.service.films : a.service.draws)) { const h = await heldX(a.id); if (h) { makers.push({ app: a, h, kind, agent }); any = true; } }
      last.set(me.id + ':' + agent.id, any ? { ok: true, at: Date.now(), intent: p.hashtag } : { ok: false, at: Date.now(), error: kind === 'video' ? Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesVideo7h51', "None of the {AI models} you have connected makes video") : Sx('SayNoneOfTheAIModelsYouHaveConnectedMakesPictur5r8e', "None of the {AI models} you have connected makes pictures") });
    }
    const ready = [];
    for (const [appId, asks] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await heldX(appId) : null;
      if (!h) continue;
      const can = await offered(me, app, h.key), list = new Set();
      for (const m of asks) {
        if (m === LATEST) list.add(await latest(me, app, h));
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); (vs.length ? vs : [await latest(me, app, h)]).forEach(x => list.add(x)); }
        else if (can && !has(can, m) && again.has(appId) && again.get(appId).has(m)) list.add(await latest(me, app, h));      // the version that wrote the intent replied to is no longer the key's to use: its app answers the reply
        else if (can && !has(can, m)) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SayYourKeyCannotUseSoItWasNotAsked6895', "Your {} key cannot use {}, so it was not asked", app.service.who, m) });
        else list.add(m);
      }
      // an app referenced by its own entity may be stood in for by another when it cannot answer (@AIFallback), and so may the
      // version a reply is to, so that a conversation goes on; an exact version an intent names, and everyone asked at once, may not
      for (const model of list) ready.push({ app, h: { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) }, direct: list.size === 1 && ((refs.includes(app.id) && asks.has(LATEST)) || answered.has(app.id)) });
    }
    // the agent, with what it was given (`given`): whoever asks names an agent and no model, so another that can answers in its place where this one does not. It answers as the agent and does nothing else: it leads no team, ranks nothing and waits for no batch
    if (agentAsked && agentAsked.h) { const { h } = agentAsked, app = all.find(a => a.id === agentAsked.app); ready.push({ app, h: { key: h.key, model: agentAsked.model || await latest(me, app, h), conn: h.conn, shared: h.shared }, direct: true, given: true }); }
    // @AITeam: the intents this one leads to are its parts (teamRun). In an intent that leads nowhere it is one model, chosen as @Auto chooses.
    const boxApp = all.find(a => a.sandbox && refs.includes(a.id));      // @CodeSandbox: the answer may run code in its maker's own sandbox
    const teamApp = all.find(a => a.team && refs.includes(a.id)), parts = teamApp ? await teamParts(me, p) : [];
    // @Auto: one model answers, chosen by fixed rules (apps/5705432.js). The sandbox referenced alone, with no AI app, team, workflow
    // or picture beside it, is the same: one model that can run code, chosen as @Auto chooses.
    const auto = all.find(a => a.auto && refs.includes(a.id)) || (teamApp && !parts.length && !ready.length ? teamApp : undefined)
      || (boxApp && !ready.length && !makers.length && !teamApp && !(flowApp && (refs.includes(flowApp.id) || above)) ? boxApp : undefined);
    // what an edit puts back and answered these very words before is not asked, and not paid, again (apps/3467924.edits.js)
    const done = (only || opts.sure) && !opts.again && (ready.length || makers.length || auto || teamApp) ? await edits.answered(p, all) : [], said = (app, h) => done.some(d => d.app === app.id && (d.model === h.model || d.was === h.model || (want.get(app.id) || new Set()).has(LATEST)));
    if (done.length) {
      const again$ = [...ready.filter(r => !r.given && said(r.app, r.h)), ...makers.filter(k => done.some(d => d.app === k.app.id && d.kind === k.kind))], whole = auto && !ready.length && done.some(d => d.whole) ? auto : null;
      for (const r of again$) { const list = r.kind ? makers : ready; list.splice(list.indexOf(r), 1); } for (const a of new Set([...again$.map(r => r.agent || r.app), ...(whole ? [whole] : [])])) unasked.push({ handle: a.handle, why: Sx('SayItAnsweredTheseVeryWordsAlreadyChangeThemAnd3s8m', "it answered these very words already. Change them, and it is asked again") });
      if (whole) return out0([]);
    }
    if (ready.length > 1 || (auto && ready.length)) for (const r of ready) r.direct = false;      // apps asked together are each asked for their own answer: none of them is stood in for
    if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    // the limits the answer must keep: every restriction on the intent that asked, written as the intent writes it
    const m = await marks(), keep = await keepOf(p.id, m, me);
    if (keep === null) {     // a limit this code cannot write again is not dropped: nothing is answered rather than more than the intent allows
      for (const r of [...ready, ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeepS4i4m', "This {intent} carries a limit an answer could not keep, so nothing was asked") });
      return [];
    }
    // Guardrails (apps/5706500.js): an intent that holds a word its writer never sends is sent to no AI. Said at once to whoever
    // published it (the page shows `stopped`), noted at the intent, and nothing is spent. The intents it answers and leads
    // to are checked when each answer is prepared.
    const g = await guardOf(me, spaces);
    { const names = await pub.lookup(q, [p.body], []), word = g.set.never.length ? guardRules.holds(pub.named(String(p.body || ''), names), g.set.never) : '';
      if (word) {
        const stopped = [...ready, ...makers, ...(auto ? [{ app: auto, h: { model: '' } }] : [])];
        for (const r of stopped) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: harness.neverSays(r.app.service ? r.app.service.who : r.app.name, word, g.field('never')), guard: true });
        for (const r of stopped.slice(0, 6)) await failedAt(site, me, p.id, r.app.id, (r.h && r.h.model) || '', g.born('never'));
        log('[ai] nothing was asked for #' + p.hashtag + ': it holds a word member ' + me.id + ' never sends to an AI');
        const out = []; out.batched = []; out.stopped = { field: g.field('never'), word };
        return out;
      } }
    /* The harness. The member's budgets come first: once one is spent nothing is asked, or, where they chose so, the
       lowest cost model answers alone. Then @Auto: the rules choose one model among every version the member's keys can
       use. What is decided here is handed to the answer, which says it on its own intent. */
    const set = await harnessOf(me, p.id), f = await fields(), b = await budgetOf(me, f, set);      // (what the intent says of a setting itself holds over their own)
    // What the member chose for every intent of theirs (apps/5705434.js)
    if (!opts.again) {
      // a value a command of the intent cannot be read by ("@MaxCost ten cents"): nobody is asked, rather than asked without it
      { const unread = (await askedBy(p.id)).unread; if (unread.length) { for (const u of unread) unasked.push({ handle: u.handle, why: commands.unreadSays(u) });
        log('[ai] nothing was asked for #' + p.hashtag + ': the value of @' + unread[0].handle + ' could not be read'); return out0([]); } }
      // @WhatMayAskMyAI and @AIQuietHours: an intent written by a loop, through a key or by an agent asks nothing where its member
      // chose so, or inside the hours they keep quiet. Said on each app it names, and noted at the intent like any rule of theirs.
      const no = harness.mayAsk(set, me);
      if (no) {
        const field = (await titles([no]))[no] || '', why = no === harness.BORN.quiet ? harness.quietSays(field, (harness.quietOf(set.quiet) || {}).says) : harness.askedBySays(field, !!me.viaLoop);
        const stopped = [...ready, ...makers, ...(auto ? [{ app: auto, h: { model: '' } }] : []), ...(teamApp && parts.length ? [{ app: teamApp, h: { model: '' } }] : []), ...(flowApp && (refs.includes(flowApp.id) || above) ? [{ app: flowApp, h: { model: '' } }] : [])];
        for (const r of stopped) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: why, guard: true });
        for (const r of stopped.slice(0, 6)) await failedAt(site, me, p.id, r.app.id, (r.h && r.h.model) || '', no);
        log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' chose that an intent written this way, or at this hour, asks no AI app');
        return [];
      }
      // @AIPicturesAndVideo: no video, or neither picture nor video, is made, whatever the intent references. Whoever published is told.
      if (set.media !== 'all' && makers.length) {
        const field = (await titles([harness.BORN.media]))[harness.BORN.media] || '';
        for (let i = makers.length - 1; i >= 0; i--) { const k = makers[i]; if (k.kind !== 'video' && set.media !== 'none') continue;
          makers.splice(i, 1); const who = k.agent || k.app; last.set(me.id + ':' + who.id, { ok: false, at: Date.now(), error: harness.mediaSays(field, k.kind === 'video'), guard: true });
          if (!unasked.some(x => x.handle === who.handle)) unasked.push({ handle: who.handle, why: harness.mediaSays(field, k.kind === 'video') }); }
      }
      // @AIMaxModels: the most models one intent is answered by. The best scored among those it asks answer (the score All
      // Models gives each version); the rest are not asked, and whoever published is told how many were.
      if (set.maxModels && ready.length > set.maxModels) {
        const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
        const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
        ready.length = 0; ready.push(...cut.kept);
        const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await mench.entities(q, { id: f0 }, 'handle') : [];
        unasked.push({ handle: u ? u.handle : 'AIMaxModels', why: harness.mostSays(field, cut.kept.length, of, !!set.inIntent.maxModels) });
        log('[ai] #' + p.hashtag + ' asks ' + of + ' models and ' + cut.kept.length + ' answer: the most member ' + me.id + ' chose for one intent');
      }
      if (!ready.length && !makers.length && !auto && !(teamApp && parts.length) && !(flowApp && (refs.includes(flowApp.id) || above))) return out0([]);
    }
    const gave = b.state === 'spent' ? ready.filter(r => r.given) : [];      // (their own budget is spent, and none of it goes to an agent that was given an AI model)
    if (b.state === 'spent' && set.over === 'stop') {
      for (const r of [...ready.filter(x => !x.given), ...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: await spentSays(b), budget: true });
      if (!gave.length) { log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has spent their AI budget for ' + (b.which === 'day' ? '24 hours' : b.which === 'week' ? '7 days' : '30 days')); return []; }
    }
    const may = opts.again && !opts.hand ? () => true : turnOf(me);        // this intent's turn among its writer's questions of the hour: one, whatever it sets off (asked again after a restart, it is the question it was)
    let tree = null;
    const shape = async () => {
      const them = await readers.everyone({ id: p.id, also: [me.id] }); tree = await treeOf(me, p, them);
      const names = await pub.lookup(q, [p.body], []), files = [...(await filesOf(p.id)).slice(0, 12), ...tree.files];
      const over = await talkOver(me, p, them), heard = talks.fit(over.intents);
      const through = acts && !me.viaKey && !me.viaLoop ? (await acts.named(me, p.id).catch(() => [])).length > 0 : false;
      const text = pub.named(String(p.body || ''), names).trim(), told = await toldFor(me, p, text, g, { said: saidIn(heard), also: [...over.ids, ...tree.ids], over: over.ids });      // what it will be told is part of what it costs
      const s = shapeOf(me, text, { tree, files: [...over.intents.flatMap(n => n.files), ...files], thread: over.depth, through, extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });
      if (boxApp) s.need.code = true;                         // the intent asks for the sandbox: kept to the models that can run code, where one can
      return s;
    };
    // Asked again (askAgain): only an answer of its own to this intent was noted as one to ask again. An intent that sets off a
    // workflow, a team or a ranking has none, and none of those is started a second time; nor is a picture or a video made again,
    // unless its member asks for it (askOnceMore), and then only one that did not come.
    if (opts.again && ((flowApp && (refs.includes(flowApp.id) || above)) || (teamApp && parts.length) || (ranksNamed && !me.viaKey && !me.viaLoop))) return out0([]);
    if (opts.again) for (const r of makers.splice(0)) { const lost = opts.hand ? opts.again.filter(a => N(a.app) === r.app.id).map(a => cutModel(a.model)) : [], list = lost.length ? await listedOn(r.app, r.kind) : []; if (lost.some(x => !x || x === '-' || list.some(v => cutModel(v.model) === x))) makers.push(r); }
    // a workflow: the intent itself is one (it references @AIWorkflow and leads to its steps), or it replies to one of its writer's. One that makes, sends or changes something is not run by being published
    { const isFlow = flowApp && refs.includes(flowApp.id), w = isFlow ? { id: N(p.id), hashtag: p.hashtag, body: String(p.body), creator: me.id } : above, steps = w ? await teamParts(me, w, p) : [], say = (ok, error) => last.set(me.id + ':' + flowApp.id, { ok, at: Date.now(), ...(error ? { error } : { intent: p.hashtag }) });
      if (w && steps.length && b.state !== 'spent') {
        if (isFlow && !me.viaLoop && await flow.acts(me, w, w)) { const why = harness.flowWaitsSays(); say(false, why); unasked.push({ handle: flowApp.handle, why }); return out0([]); }
        if (!may()) { say(false, manySays()); return []; }
        say(true); await flow.start(site, me, w, isFlow ? w : { id: N(p.id), hashtag: p.hashtag, body: String(p.body), creator: me.id }, may);
        const out = [flowApp.handle]; out.batched = []; return out;
      } }
    if (flowApp && refs.includes(flowApp.id) && !ready.length && !auto && !(teamApp && parts.length)) { last.set(me.id + ':' + flowApp.id, { ok: false, at: Date.now(), error: harness.flowNoneSays(flowApp.handle) }); return []; }      // a workflow with no steps does nothing, and says why
    if (teamApp && parts.length && b.state !== 'spent') {    // a team: its parts are answered, then the intent itself with them in view. Whoever published does not wait
      if (!may()) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: manySays() }); return []; }
      last.set(me.id + ':' + teamApp.id, { ok: true, at: Date.now(), intent: p.hashtag });
      teamRun(site, me, p, { m, keep, set, f, parts, leads: ready.filter(r => !r.given).slice(0, 2), teamApp, spaces, shared, code: !!boxApp, may }).catch(e => { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the team for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      const out = [teamApp.handle]; out.batched = []; return out;
    }
    if (b.state === 'spent') {                               // spent, and they chose to go on with the lowest cost model: it answers alone, and no picture or video is made
      const s = await shape(), r0 = set.over === 'stop' || ready.length + makers.length === gave.length && !auto ? null : route.choose(await candidates(me, f, new Set(), shared), { policy: 'lowest', weight: s.w.weight, need: s.need, est: s.est, cap: set.answer }), r = r0 && r0.pick ? r0 : null;
      const told = await spentSays(b);
      for (const x of [...makers, ...(auto ? [{ app: auto }] : [])]) last.set(me.id + ':' + x.app.id, r && x.app.auto ? { ok: true, at: Date.now(), intent: p.hashtag } : { ok: false, at: Date.now(), error: told, budget: true });
      for (const x of ready) if (!r && !x.given) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: told, budget: true });
      ready.length = 0; makers.length = 0; ready.push(...gave);
      if (r) ready.push({ app: r.pick.the, h: r.pick.h, via: { over: { b, name: r.pick.name } }, direct: true, policy: 'lowest' });      // and where that one cannot answer, the next lowest cost does (@AIFallback)
    } else if (auto) {
      const s = await shape(), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(p.hashtag)) : null;      // My Picks: the answers this member picked as best, for intents of this kind where there are any
      const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      if (!r) last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.noneSays(auto.handle) });
      else if (!r.pick) {      // every model would cost more than the member allows for one answer (@AIBudgetAnswer)
        last.set(me.id + ':' + auto.id, { ok: false, at: Date.now(), error: harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''), guard: true });
        if (!opts.again || opts.hand) await failedAt(site, me, p.id, auto.id, '', harness.BORN.answerCap);      // (asked again, what is left is noted once, by askAgain)
      } else {
        last.set(me.id + ':' + auto.id, { ok: true, at: Date.now(), intent: p.hashtag });
        const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]], via = { auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label) }, same = ready.find(x => x.app.id === r.pick.app && x.h.model === r.pick.h.model);
        if (same) { same.via = via; same.direct = true; } else ready.push({ app: r.pick.the, h: r.pick.h, via, direct: true });
        if (!opts.again) log('[ai] @' + auto.handle + ' chose ' + r.pick.name + ' for #' + p.hashtag + ' (' + r.policy + ', ' + s.w.weight + ', ' + r.within + ' of ' + r.among + '), asked by member ' + me.id);
      }
    }
    // A loop leaves out what has stopped answering its writer (apps/3467924.misses.js) until a day has passed, so nothing is asked in vain at every run. Where another may answer in
    // its place, that one is asked at once. What was left out is noted at the loop once, for as long as it lasts, and the run says so
    if (me.viaLoop && !opts.again) for (const r of ready.slice()) {
      const x = r.h.shared ? null : misses.among(await stoppedFor(me), r.app.id, r.h.model); if (misses.dueAgain(x)) continue;
      const i = ready.indexOf(r), s0 = set.fallback && r.direct ? await shape() : null;
      const to = s0 ? route.choose((await candidates(me, f, new Set(ready.map(y => y.app.id)), shared)).filter(c => !c.stopped), { policy: r.policy || set.policy, weight: s0.w.weight, need: s0.need, est: s0.est, cap: set.answer }) : null;
      if (to && to.pick) ready[i] = { app: to.pick.the, h: to.pick.h, direct: true, via: { ...(r.via || {}), fell: { from: await titleOf(r.app, r.h.model), trouble: x.why } } };
      else {
        ready.splice(i, 1); unasked.push({ handle: r.app.handle, stopped: true, why: Sx('SayNotAskedItDidNotAnswerTheLastTimes6ztf', "not asked: it did not answer the last {} times", x.times) });
        const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed];
        if (!(await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: list, entity_in: me.id, intent_out: p.id, num: r.app.id, if: harness.WHY.at('l.value', STOPPED) + ' AND ' + firstId('c') + ' > :last', given: { last: x.last } }, '1', '', 1)).length) await failedAt(site, me, p.id, r.app.id, r.h.model, STOPPED);
      }
      log('[ai] the loop #' + p.hashtag + ' of member ' + me.id + ' leaves out @' + r.app.handle + ', which did not answer the last ' + x.times + ' times (' + x.why + ')' + (to && to.pick ? ': @' + to.pick.the.handle + ' answers in its place' : ''));
    }
    if (!ready.length && !makers.length) return out0([]);
    // More models at once than are asked without a yes: none is asked before their writer has seen the price and said so on the site (askOnceMore). It stands at the
    // intent until then, with how many. A loop's writer said so when they published it, and once is asked again what a restart cut off
    { const many = ready.length + makers.length; if (many > ALLOWS.many && !opts.sure && !opts.again && !me.viaLoop) {
      await failedAt(site, me, p.id, (ready[0] || makers[0]).app.id, many, WAITS); log('[ai] #' + p.hashtag + ' asks ' + many + ' models: they wait until member ' + me.id + ' says yes');
      const out = []; out.batched = []; out.waits = many; return out0(out); } }
    // @Batch: an intent that can wait is sent to the batch service of each maker that has one, for less, and answered when the
    // batch comes back (batchLook). An app whose maker has none is asked now, as always. @AIBatchForLoops: where the member
    // chose so, what a loop of theirs asks at each run goes through a batch as if the loop referenced @Batch. Not a loop that
    // emails its answer (@EmailAnswer): its email is sent as the run ends. Nor one whose agent reads through connections: a batch cannot go round after round.
    const batchLoop = !!(set.batchLoops && me.viaLoop && !opts.again) && !refs.includes((await idsOf(q, ['emailanswer']).catch(() => ({}))).emailanswer || -1) && !(agentAsked && ((await agents.usesOf(agentAsked.agent, me).catch(() => null)) || new Set()).size);
    const batchApp = all.find(a => a.batch && refs.includes(a.id)) || (batchLoop ? all.find(a => a.batch) : undefined), shares = batchApp ? await batchOf() : new Map(), batched = [];
    // @AIRanking (apps/5710276.js): an intent that references it is answered in order: one model lists the things as entities, every model
    // ranks those same entities, and the one that listed sums up (rankRun). The reference is what asks, and nothing else does: no
    // word of the intent is read for it. Not a limited intent, one written through a key or a loop, one that waits in a batch, or
    // once a budget is spent: each of those is answered as any intent is.
    const ranked = ranksNamed && ready.some(r => !r.given) && !keep.length && !me.viaKey && !me.viaLoop && !batchApp && b.state !== 'spent'; if (ranked) for (const r of ready.filter(x => x.given)) ready.splice(ready.indexOf(r), 1);
    if (batchApp) for (const r of ready) if (!r.given && shares.has(r.app.id) && r.app.service.batch && !(r.via && r.via.over)) { r.via = { ...(r.via || {}), batch: shares.get(r.app.id) }; r.direct = false; batched.push(r.app.handle); }
    // @CodeSandbox: the intent asks for the sandbox. Each app that answers it, the one that stands in for another included,
    // may run code where its maker has a sandbox (answerNow); one whose maker has none answers as always, and its answer
    // says so.
    if (boxApp) for (const r of ready) r.via = { ...(r.via || {}), code: true };
    // the model that answers as an agent is told so (answerNow): one of those asked, the agent's own
    if (agentAsked) { const r = agentAsked.h ? ready.find(x => x.given) : ready.find(x => x.app.id === agentAsked.app && (!agentAsked.model || x.h.model === agentAsked.model)) || ready.find(x => x.app.id === agentAsked.app); if (r) r.via = { ...(r.via || {}), agent: agentAsked.agent }; }
    const together = new Set(ready.map(r => r.app.id));          // the apps this intent is asked of: none of them stands in for another
    if (ranked) {
      if (!may()) { for (const x of [{ app: rankApp }, ...ready]) last.set(me.id + ':' + x.app.id, { ok: false, at: Date.now(), error: manySays() }); log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has asked 60 questions within the hour'); }
      else {
        // the AI app or the model the intent names itself, first in its own order: it goes first
        const order = await mench.links(q, { intent_in: p.id, entity_in: [...new Set([...ready.map(r => r.app.id), ...named.map(v => N(v.id))])], entity_out: mench.NONE, intent_out: mench.NONE, by: '1' }, 'entity_in, min(num) AS at', '2 NULLS LAST, 1');
        let firstNamed = null;
        for (const o of order) { const id = N(o.entity_in), v = named.find(x => N(x.id) === id); firstNamed = (v ? ready.find(r => r.app.id === N(v.app) && r.h.model === String(v.name)) : ready.find(r => r.app.id === id)) || null; if (firstNamed) break; }
        last.set(me.id + ':' + rankApp.id, { ok: true, at: Date.now(), intent: p.hashtag });
        rankRun(site, me, p, { m, keep, set, f, ready, firstNamed, tree, together, shared, turn: may })
          .catch(e => { last.set(me.id + ':' + rankApp.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] the ranking of #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
      }
    }
    // asked again: of those this intent asks, only the ones a restart cut off, each as it was asked then (the same app and
    // model; what @Auto chose then is what its rules choose now). One that is no longer among them is not asked.
    if (opts.again) { const cut = new Set(opts.again.map(a => N(a.app) + ':' + cutModel(a.model))), these = ready.filter(r => cut.has(r.app.id + ':' + cutModel(r.h.model)) || (r.given && opts.again.some(a => N(a.app) === r.app.id)) || (r.via && r.via.auto && auto && opts.again.some(a => N(a.app) === auto.id)));
      ready.length = 0; for (const r of these) ready.push({ ...r, via: { ...(r.via || {}), again: !opts.hand } }); }
    if (!ranked && (ready.length || makers.length) && !may()) log('[ai] nothing was asked for #' + p.hashtag + ': member ' + me.id + ' has asked 60 questions within the hour');
    let went = 0;
    for (const r of ranked ? [] : ready) {
      if (!may()) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); continue; }
      { const no = await sharedStop(r.h, f, me); if (no) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); await failedAt(site, me, p.id, r.app.id, r.h.model, harness.BORN.spent); continue; } }
      went++;
      answer(site, me, p, r.app, r.h, { m, keep, tree, via: { ...(r.via || {}), fallback: set.fallback && !!r.direct, policy: r.policy || set.policy, together } }).catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] answering #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    for (const r of makers) {
      { const no = await sharedStop(r.h, f); if (no) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); continue; } }
      if (!may()) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); continue; }
      make(site, me, p, r.app, r.h, r.kind, { m, keep, agent: r.agent }).catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: r.kind === 'video' ? Sx('SayTheVideoCouldNotBeWritten', "The video could not be written") : Sx('SayThePictureCouldNotBeWritten', "The picture could not be written") }); log('[ai] making a ' + r.kind + ' for #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    const out = [...new Set([...(ranked ? [rankApp.handle] : []), ...[...ready, ...makers].map(r => r.app.handle)])];
    out.batched = [...new Set(batched)];                    // those of them whose answer comes when its batch does
    if (opts.again) { out.again = ready.map(r => r.app.id + ':' + cutModel(r.h.model)); out.went = went; }      // which of the answers cut off were taken up (asked again, or noted here with what kept them from it), and how many were asked
    return out0(out);
  }
  // what answers took and cost, and the budgets and limits their member set (AI Settings)
  const { measured, fields, priceOf, spent, traces, firstToStand, hiddenCounts, split, standing, picksAll, pickBest, harnessOf, refsIn, flying, paidBy,
    titles, POLICY, spentSays, budgetOf, limitsOf, paidEach, paidAs, paidFor, paidForEach, askedOf, agentPast, overLimit, setLimit, budget, ratings, sameModel, picksOf, perToken } = require('./3895805.costs')({ q, log, scores, pub, apps, agentRules, listedOn, picking, write, add, agents, guard, connections, features, versions, plainId });
  // What each model's answers took, by its last ones on Mench, whoever asked (apps/5705432.js, took)
  const tookLately = async f => (!f.input || !f.output ? new Map() : made('what the last answers of each model took', async () => { const rows = await q(`SELECT i.entity_creator AS model, max(l.value) FILTER (WHERE l.entity_in = $1) AS input, max(l.value) FILTER (WHERE l.entity_in = $2) AS output
        FROM (SELECT intent_in, entity_in, value FROM mench.active_links WHERE entity_in = ANY(ARRAY[$1, $2]::bigint[]) AND intent_in IS NOT NULL AND value ~ '^[0-9]+$' ORDER BY id DESC LIMIT 6000) l JOIN mench.active_intents i ON i.id = l.intent_in GROUP BY i.entity_creator, l.intent_in ORDER BY l.intent_in DESC`, [N(f.input.id), N(f.output.id)]);
      return route.took(rows.map(r => ({ ...r, model: N(r.model) })), ALLOWS.lately); }, { of: [f.input.id, f.output.id], behind: true }).catch(e => { log('[ai] what the last answers took could not be read: ' + (e && e.name)); return new Map(); }));
  // a version's list price as the rules read it, with what its answers take (an answer is costed at the price of that moment, priceOf)
  const listPrice = (f, id) => made('what ' + N(id) + ' costs, with what its answers take', async () => {
    const p = await priceOf(f, id), usd = f.usd ? N(f.usd.id) : 0;
    return p && p.input !== undefined && p.output !== undefined && p.currency === usd ? { input: p.input, output: p.output, per: await perToken(f, id), ...(await tookLately(f)).get(N(id)) } : null;
  });
  // Every model a member's keys can answer with: for each AI app they connected, the versions Mench lists that the
  // key can use, each with its price and score. An app that refused a moment ago (its credit, its key) is left out
  // until that clears, unless `again` asks for those too; `skip`: apps left out besides.
  // `shared`: the connections shared with a space the intent names (sharedFor): each stands in place of the member's own for its app
  async function candidates(me, f, skip = new Set(), shared = null, ask = true, again = false) {
    const all = await apps(), by = await ratings(), out = [], boxed = await sandboxOf();
    const conns = shared && shared.size ? [...shared.values(), ...(await connections(q, me)).filter(c => !shared.has(c.app))] : await connections(q, me);
    // the limits the member set on one app or one model (AI Settings): one past its limit is not among those chosen from. A key shared with them answers under its space's budgets
    const stops = await stoppedFor(me), lim = await limitsOf(me), each = lim.apps.size || lim.models.size ? await paidEach(me, f) : null, past = (map, spent, id) => !!(each && id && map.get(id) && (spent.get(id) || 0) >= map.get(id));
    if (ask) await Promise.all(conns.map(c => { const app = all.find(a => a.id === c.app); return app && app.service && !skip.has(app.id) ? offered(me, app, c.key) : null; }));      // every maker at once: one after the other, a first question waited for the sum of them
    for (const c of conns) {
      const app = all.find(a => a.id === c.app);
      if (!app || !app.service || skip.has(app.id)) continue;
      if (!c.shared && past(lim.apps, each ? each.apps : null, app.id)) continue;
      const l = last.get(me.id + ':' + app.id) || (again ? null : await wentWrong(me, app, c.model));
      if (!again && l && !l.ok && l.trouble && Date.now() - l.at < 600000) continue;
      const can = await offered(me, app, c.key, ask), vs = (await versions(app)).filter(v => !can || has(can, v.model));
      // a key whose models Mench does not list answers with the one its member chose; a service Mench does not mirror offers that one beside the versions that have answered
      if (c.model && !vs.some(v => v.model === c.model) && (!vs.length || app.service.open)) vs.push({ id: 0, handle: '', name: c.model, model: c.model });
      for (const v of vs) if (c.shared || !past(lim.models, each ? each.models : null, N(v.id)))
        out.push({ id: app.id + ':' + v.model, app: app.id, the: app, stopped: !c.shared && !!misses.among(stops, app.id, v.model), h: { key: c.key, model: v.model, conn: c.id, ...(c.shared ? { shared: c.shared } : {}) }, name: v.name || v.model, price: v.id ? await listPrice(f, v.id) : null,
          score: v.handle && by.has(v.handle.toLowerCase()) ? by.get(v.handle.toLowerCase()) : app.service.open ? await sameModel(all, v.model) : null, video: !!app.service.video, draws: !!app.service.draws, films: !!app.service.films, web: !!app.service.web, code: !!app.service.code && boxed.has(app.id) });
    }
    return out.some(x => !x.stopped) ? out.filter(x => !x.stopped) : out;      // one that has stopped answering is chosen only where there is no other (apps/3467924.misses.js)
  }
  // several AI models at one intent: a team, a workflow, a ranking (apps/5706584.js)
  const { sharedStop, teamParts, teamRun, flowStep, namesBox, agentsOut, namesOf, noNames, thingsMade, rankingOf, rankingFor, rankRun } = require('./5706584')({ q, readers, openBody, pub, filesOf, log, pms, pool, things, settings, OPEN, GRANTED, LIMITS, budgetOf, harnessOf, turnOf, guardOf,
    treeOf: (...a) => treeOf(...a), toldFor, toldAgent, shapeOf, askedBy, picksOf, candidates, keepOf, failedAt, titles, POLICY, answer, last, apps, held, latest,
    manySays, write, add, protocol, standsNow, marks, spacesFor, sharedFor, asked, writersOf, fields, spentSays, agents: { MOST: agentRules.MOST, givesMost: (a, by) => agents.givesMost(a, by) }, askedOf, included });
  // What the rules are told of an intent: its words as they read, what it and its tree show, the tree it starts, the thread
  // it answers, and whether it acts through a connection. { w: { weight, why }, need, est, tree }
  // `extra`: the characters of what the intent brings of its entities (apps/7723776.context.js). They are part of what is sent, so they count
  // toward what the answer is taken to cost; how heavy the intent is, is the intent's own.
  // `asks`: what the intent asks of the model that answers it, said by the AI commands it references (askedBy). No word of
  // the intent is read for it.
  function shapeOf(me, text, { tree = null, files = [], thread = 0, through = false, extra = 0, asks = {} }) {
    const videos = files.filter(x => x.kind === 'video').length, chars = String(text).length + (tree ? tree.text.length : 0);
    const w = route.weigh({ text, chars, files: files.length, videos, tree: tree ? tree.intents : 0, thread, acts: through, deep: !!asks.deep, quick: !!asks.quick });
    if ((w.why === 'deep' || w.why === 'quick') && asks.names && asks.names[w.why]) w.by = asks.names[w.why];      // the command, by the name Mench gives it today
    return { w, need: route.needs(asks, { videos }), est: route.estimate(w.weight, chars + (N(extra) || 0), files.length), tree: tree ? tree.intents : 0 };
  }
  // What an intent that references @AIReview or @AIConsensus is told before its own words (apps/7694832.js): '' where it asks for
  // neither, or where there is nothing to review or to weigh (it is then answered as any intent is). A review is of the
  // answer the intent replies to; a consensus is of the answers given to the intent it replies to, or to the intent that one answered.
  // Only answers written for this member are read, each as they may read it. A reply to one idea of an answer is about that answer.
  async function arenaTold(me, p, them, told = []) {
    const asks = await askedBy(p.id); if (!asks.review && !asks.consensus) return '';
    const forMe = `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = b.id AND k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2))`;
    const over = await talk.up(p.id, 4), at = over[1] && over[1].how === 'holds' ? 1 : 0, ids = [over[at], over[at + 1]].filter(Boolean).map(r => r.id);
    const near = ids.length ? await q(`SELECT b.id, b.hashtag, u.handle, ${forMe} AS answer FROM mench.active_intents b JOIN mench.active_entities u ON u.id = b.entity_creator WHERE b.id = ANY($3::bigint[])`, [me.id, ASKS(), ids]) : [], up = near.find(r => N(r.id) === ids[0]);
    if (!up) return '';
    if (asks.consensus) {
      const asked = (up.answer && near.find(r => N(r.id) === ids[1])) || up;
      const rows = await q(`SELECT b.id, b.hashtag, b.body, b.entity_creator AS creator, u.handle FROM mench.active_links r JOIN mench.active_intents b ON b.id = r.intent_in JOIN mench.active_entities u ON u.id = b.entity_creator
        WHERE r.intent_out = $3 AND r.entity_type = $4 AND r.entity_in IS NULL AND r.entity_out IS NULL AND ${forMe} AND b.id <> $5 ORDER BY b.id LIMIT $6`, [me.id, ASKS(), asked.id, REPLY, p.id, arenaRules.MOST.answers]), may = await readers.tells(them, rows.map(r => r.id)), list = []; told.push(...may);
      for (const r of rows) if (may.has(N(r.id))) { const words = await readAs(r, me); if (words !== null) list.push({ hashtag: r.hashtag, by: r.handle, text: arenaRules.wordsOf(words) }); }
      if (list.length >= 2) return arenaRules.consensusText(asked.hashtag, list);
    }
    return asks.review && up.answer ? arenaRules.reviewText({ hashtag: up.hashtag, by: up.handle }) : '';
  }
  // What these intents ask of the model that answers them: the AI commands they reference (apps/5705434.js ASKS), each by what
  // apps/5705432.js is told of it. { deep, quick, web, draws, films, names: { deep: 'Deep Thinking', ... } }. A part of a team
  // and a step of a workflow are asked what their own intent references and what the intent above them does.
  async function askedBy(...intents) {
    const ids = [...new Set(intents.map(x => N(x)).filter(Boolean))], cmds = ids.length ? (await apps()).filter(a => a.command) : [];
    return commands.read(cmds, cmds.length ? await refsIn(ids, cmds.map(a => a.id)) : []);
  }
  // What the model that answers is told because of the commands an intent references: each says what the skill that references
  // it says (skills.js, about), with the value the intent gives it. A command with no such skill is told nothing. `app`: the
  // app that answers, since what it can do decides part of what it is told
  const askedSays = (asked, app, me, { web = !!(app.service && app.service.web) } = {}) => (asked.all || []).map(c => ({ id: c.id, handle: c.handle, name: c.name, says: skill.about(c.id, { value: c.born === 'videolength' ? asked.seconds || '' : c.value, member: me.handle,
    pictures: app.service && app.service.draws ? 1 : '', videos: app.service && app.service.films ? 1 : '', web: web ? 1 : '' }) })).filter(x => x.says);
  const askedRule = (list, me) => (list.length ? skill('AnswerTheWayANoteAsks', { member: me.handle, asks: list.map(x => ({ name: x.name, says: x.says })) }) : '');
  // the answers whose ideas these intents reply to: an agent, say, is named on the answer and not on each of its ideas
  const wholesOf = async (intents, from = false) => { const out = []; for (const id of intents) { const over = await talk.up(id, 2 + standard.MOST.deep).catch(() => []); let i = from ? 0 : 1; while (over[i + 1] && over[i + 1].how === 'holds') i++; const r = over[i]; if (r && r.how === 'holds') out.push(r.id); } return out; };
  // Whether an intent is a skill, what a model is told: whatever it references is what it is about, so it asks nobody
  const contextKinds = async () => [N((await idsOf(q, ['skill'])).skill)].filter(Boolean);
  // an entity by the handle it was born with, as it is called today
  const bornAs = async h => { const id = (await idsOf(q, [h]))[h], [u] = id ? await mench.entities(q, { id }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []; return u ? { ...u, id: N(u.id) } : null; };
  const tellsAI = async refs => { const kinds = await contextKinds(); return (refs || []).some(id => kinds.includes(N(id))); };
  // ...and whether it is a rule or a goal, said on a line of its own: a rule asks nobody, and what a goal names so is what it is a goal of (an agent, a home), and is asked nothing. { rule, of: [ids] }, or null. `alone`: gives the entities that stand alone on a line of it
  const guideIn = async (refs, alone) => { const at = await idsOf(q, ['goals', 'rulesthatareskills']), goal = N(at.goals), rule = N(at.rulesthatareskills), has = id => !!id && refs.some(x => N(x) === id); if (!has(goal) && !has(rule)) return null;
    const own = await alone(); return rule && own.includes(rule) ? { rule: true, of: [] } : goal && own.includes(goal) ? { rule: false, of: own } : null; };
  // What an intent brings of the entities it references (apps/7723776.context.js), and its member's connections in a line each: read once for the choosing
  // and for every model one intent asks. What holds a word its member never sends is left out (apps/5706500.js)
  const NOTHING = { text: '', ids: [], told: [], entities: [], intents: 0, chars: 0, line: null };
  function toldFor(me, p, text, g, { said = '', agent = null, also = [], over = [], except = [], pays = me.id, whole = false, app = 0 } = {}) {      // app: the AI model that answers, whose own rules it is told; whole: a batch, which opens nothing as it answers; except: the entities it names that say who is asked, and not what it is about; said: the words of the conversation above it, and of the answers it weighs; agent: the agent that answers; also: the other intents the answer is told; over: those above it in the conversation; pays: whose key pays, who reads it too
    return context.hasRules(app).then(its => made('what an intent brings with it: ' + [me.id, p.id, agent ? agent.id : 0, pays, said.length, whole ? 1 : 0, its ? app : 0].join(':'), async () => {
      const shut = await context.away(me, [p.id, ...over]), record = !shut.has(N(me.id));      // (pressed away over the box, themselves among it: asked off the record, apps/7723776.goesby.js)
      const never = g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null, them = await readers.everyone({ id: p.id, also: [pays] });
      const ag = await agents.told(agent, me), got = await context.of({ me, p, text, said, them, also, over, except, goes: { off: new Set(shut.keys()) }, model: its ? app : 0, agent: ag && !whole && record && (await opensFor(me, p.id, { them, agent, pays })) ? { ...ag, titles: true } : ag, depth: (await harnessOf(me, p.id)).depth, skip: never }), line = !record || agents.makerPays(agent, pays, me) ? null : await lineFor(me, { them, spaces: await spacesFor(me, p.id), agent, never });      // (what they connected is no business of whoever made an agent and pays for it)
      return { ...got, line, chars: got.chars + (line ? line.chars : 0) };
    }, { of: null })).catch(e => { log('[ai] what #' + p.hashtag + ' brings with it could not be read: ' + String(e && e.message).slice(0, 160)); return NOTHING; });
  }
  // What an intent names, as an agent outside Mench is told it (apps/5707369.a2aout.js): as far as its member chose for that agent, and only what everybody who reads the answer may read. The entities it references and the intents it leads to;
  // nothing of the conversation, of whoever asks or of what always holds for them, and nothing of an AI model or agent it names to be asked
  async function toldAgent(me, p, { level, agents: asks$, never }) {
    const them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them);
    const named = await context.of({ me, p, them, depth: level, also: tree.ids, asker: false, except: [...asks$, ...(await apps()).map(a => a.id)], skip: never });
    return [named.text, tree.text].filter(Boolean).join('\n\n');
  }
  // whether an agent can open an intent of its own as it answers (apps/5699954.pages.js, read): where its member alone reads the answer, and whoever pays for it, and their settings let an AI model act. A loop is told all of it at once
  const opensFor = async (me, intent, { them, agent, pays = me.id }) => !!acts && !me.viaKey && !me.viaLoop && !them.open && them.who.every(id => [N(me.id), N(pays)].includes(N(id))) && !agents.makerPays(agent, pays, me) && (await harnessOf(me, intent).catch(() => ({ actions: 'off' }))).actions !== 'off';
  // the connections its member made, a line each, as an answer read by `them` is told them (connectionsLine)
  async function lineFor(me, { them, spaces, agent = null, never = null }) {
    const line = await connectionsLine({ me, spaces, alone: !them.open && them.who.length === 1 && them.who[0] === N(me.id), among: agent ? await agents.usesOf(agent, me) : null }).catch(e => { log('[connections] a line could not be made: ' + String(e && e.message).slice(0, 160)); return null; });
    return line && line.text && !(never && never(line.text)) ? line : null;
  }

  // The kinds an answer is made in (apps/7880038.js, apps/7880057.js), as Mench lists them: { ideas, entities }
  const kindsNow = async () => ({ ideas: await standard.kindsOf(q), entities: things ? (await things.kinds()).filter(k => !k.hand) : [] });
  // The protocol, as the AI is told it: live from Mench's own names for each kind of link, of intent and of entity.
  function rules(app, model, me, m, kinds, seconds = 0) {     // seconds: how long the intent asks a video to be (@VideoLength)
    const kind = id => { const x = m.of(id); return x ? x.name + (x.about ? ': ' + x.about : '') : ''; };
    const link = id => m.mark(id) + 'name   ' + kind(id);
    return skill('AnswerInEntitiesAndIntents', { ai: app.name, model, member: me.handle, kinds: standard.kindsSay(kinds.ideas), 'entity kinds': standard.kindsSay(kinds.entities), 'most ideas': standard.MOST.ideas, 'most entities': standard.MOST.entities, 'most references': MEDIA.refs, mention: link(AI_LINKS[0]), reply: link(REPLY), opposing: link(AI_LINKS[3]), next: link(NEXT),
      pictures: app.service.draws ? MEDIA.pictures : '', videos: app.service.films ? MEDIA.videos : '', 'least seconds': seconds || SECONDS.least, 'most seconds': seconds || SECONDS.most, 'usual seconds': seconds || SECONDS.usual });
  }

  // An agent's notebook, where everybody who reads the answer may read each closed intent something in it came from. Otherwise it is neither told nor written.
  // An intent that was taken back since says no more who may read it: what is left of it is told where the agent's member alone reads the answer and pays for it. Without that, an agent would forget all it knows with one question that is deleted
  const notebookFor = async (p, me, agent, pays) => {
    const n = await agents.notebookOf(me, agent).catch(() => null); if (!n || !n.from.length) return n;
    const there = new Set((await mench.intents(q, { id: n.from }, 'id')).map(r => N(r.id))), from = n.from.filter(id => there.has(id));
    if (from.length < n.from.length) { const them = await readers.everyone({ id: p.id, also: [pays].filter(Boolean) }); if (them.open || them.far || them.who.some(w => w !== N(me.id))) return null; }
    return await allMay(p, { beside: from, pays }) ? { ...n, from } : null;
  };
  // The whole tree an intent starts, however deep: what its writer means is in the whole of it (apps/7723776.context.js). What an AI is shown, its answer may
  // tell, so an intent that not everybody who reads the answer may read (`them`: readers.js) is named by its hashtag alone
  const treeOf = (me, p, them, more) => context.tree(me, p, them, more), TREE = require('./7723776.context').MOST;

  // One answer. `tree`: the tree the intent starts, where it was read already. `via`: what the harness decided for this
  // answer (@Auto's reason, a budget that is spent) and may still decide (whether another app answers when this one cannot).
  // What an answer is taken to cost counts against its member's budgets while it is being written.
  // The answers under way: each from the moment it is asked for until it is written or given up. A deploy stops the old
  // server while some may still be with their makers: the server waits for them (server.js, SIGTERM), and one that is
  // still not back when it must go is noted at its intent (cutShort), so its writer sees which of those asked is missing.
  const underWay = new Set();
  // Answers take turns (harness.turns). An intent asked of every version has some forty answers at once. Six of them at a time
  // read what they are told (the intent's tree, their member's context, the files), and the intents they write are written two at
  // a time, through connections kept for that (server.js), so the pages keep theirs. Nothing is held while a model answers:
  // the turn to read is given back before it is asked. An answer in line is under way like any other, so a server asked to
  // stop waits for it or notes it (cutShort).
  // (what a restart leaves at the intent of an answer it cut off, and which answer gets what: CUT and cutKind, above the module)
  const reading = harness.turns(() => ALLOWS.readers), writing = harness.turns(() => ALLOWS.writers);
  const wpool = writePool || pool, wq = writePool && writePool !== pool ? async (sql, args) => (await writePool.query(sql, args)).rows : q;
  const turnsNow = () => ({ reading: { busy: reading.busy(), waiting: reading.waiting(), longest: reading.longest() }, writing: { busy: writing.busy(), waiting: writing.waiting(), longest: writing.longest() } });
  // Nothing is both written and noted: an answer noted here is asked again, so one that came back while its intent was being
  // written would be answered twice. From the moment a server begins to intent, no answer writes an intent (writeOne); an intent
  // being written at that moment is let through first, a second and a half at the most; and an answer whose own intent is on
  // Mench (air.written) stands, whatever of its bookkeeping the stop cuts.
  const halt = { at: 0, writing: 0 };
  const cutShort = async ({ loops = [] } = {}) => {      // loops: the intents of the loops whose run this stop cut off (server.js)
    halt.at = Date.now();
    for (let i = 0; i < 30 && halt.writing > 0; i++) await new Promise(r => setTimeout(r, 50));
    const seen = new Set(), left = [...underWay].filter(a => { if (a.job || a.run || (a.air && a.air.written)) return false;      // (a step of a job or a workflow is asked again by whoever goes on with it: apps/7888390.js, apps/5706747.js)
      const k = a.intent.id + ':' + a.app.id + ':' + a.model; if (seen.has(k)) return false; seen.add(k); return true; });
    const rerun = new Set(loops.map(N));
    await Promise.all(left.map(a => failedAt(a.site, a.me, a.intent.id, a.app.id, a.model, cutKind(a, rerun))));
    return left.length;
  };
  async function answer(site, me, p, app, h, opts) {
    const via = (opts && opts.via) || {};
    const air = { cost: 0, ids: [me.id] }, mine = { site, me, intent: p, app, model: h.model, air, at: Date.now(), once: !!via.again, fell: !!via.fell, check: !!via.check, job: via.job || 0, run: via.run || 0, plain: !(via.check || via.rank || via.flow || via.team || via.teamSaid || via.batch || via.got || via.fell || via.tried || me.viaKey) };      // (an intent written through a key is its program's to send again)
    underWay.add(mine);
    // the member's own wait between an intent and its answer (@AIResponseDelay): 5, 10 or 30 seconds, or none. Once for an
    // intent: an app that stands in for one that could not answer, the further parts of a team or a workflow, and an answer
    // asked again after a restart do not wait again
    if (!via.fell && !via.tried && !via.flow && !via.team && !via.teamSaid && !via.again) { const set = await harnessOf(me, p.id).catch(() => null); if (set && set.delay > 0) await new Promise(r => setTimeout(r, Math.min(30, set.delay) * 1000)); }
    air.read = await reading.take();      // its turn to read what it is told: given back in answerNow before its model is asked, or here where it ends sooner
    try { return await answerNow(site, me, p, app, h, opts, air); }
    // an answer that could not be prepared or written (Mench was busy, say) is noted at its intent as one its maker
    // did not give is, so its writer sees which of those asked is missing; what the member is told otherwise is its own intent
    catch (e) { if (!(e instanceof Say)) await failedAt(site, me, p.id, app.id, h.model, 'error'); throw e; }
    finally { air.read(); underWay.delete(mine); for (const id of air.ids) { if (air.cost) { const left = (flying.get(id) || 0) - air.cost; if (left > 1e-9) flying.set(id, left); else flying.delete(id); } } }
  }
  /* Asked again after a restart. A deploy stops the old server; an answer still with its maker after the
     22 seconds it waits is noted at its intent (cutShort). Until now that intent was all: the answer was never asked again, and
     main is pushed to dozens of times a day. Now an intent that ends in `again` is taken up by the server that follows, within the
     minute (server.js, the background job @JobAnswersAgain): the intent is taken back and the answer is asked once more, with its
     member's own key, as the intent asks it today. Asked once: cut off a second time, it is noted as `restart` and left. An
     answer a loop asked for is asked again too, where the loop's run had ended: `againloop` (a run that was itself cut off is
     made again whole by the loop clock, and asks its answers then). No email is sent a second time. */
  // the answers to ask again, one run for a member and an intent: { member, site, intent, hashtag, loop, asks: [{ link, app, model, late }] }
  // (loop: a loop's run asked for them. A loop's intent published by hand is answered as any intent is, so one intent can have a run of each)
  async function cutRuns() {
    const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!list) return [];
    const rows = await mench.links(q, { with: { c: 'id', p: 'intent_out' }, entity_type: LISTED, entity_out: list, entity_in: mench.SOME, intent_in: mench.NONE, if: harness.WHY.at('l.value', CUT.again, CUT.loop), given: await failures.given(q) }, `l.id, l.entity_in AS member, l.intent_out AS intent, l.num AS app, l.value, ${failures.MODEL} AS model, c.entity_domain AS domain, c.time, p.hashtag`, 'l.id', 400);
    return cutGroups(rows);
  }
  // One run of them. Each intent is taken back first, so nothing is asked twice whatever happens next. Then what was cut off
  // is asked once more (wakeApps, `again`). One that came too late, or that the intent no longer asks (its app is no longer
  // connected, its key no longer has the model, a budget is spent meanwhile), is noted as a restart left it: `restart`.
  // A loop's answers are asked as its run asked them: `me` is the loop's writer as that run made it (server.js, answersDue).
  // leave: nothing of this run is asked (its loop is paused or is no longer a loop): each is noted as a restart left it.
  async function askAgain(site, me, run, { leave = '' } = {}) {
    await write(wr => failures.drop(wr, site.id, me.id, [...run.asks.map(a => a.link), ...(run.twice || [])]));
    const now = leave ? [] : run.asks.filter(a => !a.late);
    let taken = new Set(), went = 0;
    if (now.length) try { const out = await wakeApps(site, me, { id: run.intent, hashtag: run.hashtag }, { again: now.map(a => ({ app: a.app, model: a.model })) }); taken = new Set(out.again || []); went = out.went || 0; }
      catch (e) { log('[ai] the answers to #' + run.hashtag + ' that a restart cut off were not asked again: ' + String(e && e.message || e).slice(0, 160)); }
    const left = run.asks.filter(a => !taken.has(a.app + ':' + cutModel(a.model))), not = run.asks.length - went;
    for (const a of left) await failedAt(site, me, run.intent, a.app, a.model, CUT.over);
    log('[ai] #' + run.hashtag + ', cut off by a restart: ' + (went ? went + (went === 1 ? ' answer is' : ' answers are') + ' asked again' : 'nothing is asked again')
      + (not ? '; ' + not + (not === 1 ? ' is' : ' are') + ' left as not answered' + (leave ? ' (' + leave + ')' : now.length < run.asks.length ? ' (noted more than half an hour ago)' : '') : '') + ', for member ' + me.id);
    return { asked: went, left: not };
  }
  // A job (apps/7888390.js): work a model plans, its member says yes to, and it does step by step
  const jobs$ = require('./7888390'), job = jobs$({ q, pub, Say, Refuse, idsOf, add, claims, tell, ASKS, fields, marks, write: work => write(work), log: line => log('[ai] ' + line), answer: (...a) => answer(...a), answeredFor: (...a) => answeredFor(...a), apps: () => apps(), writersOf: (...a) => writersOf(...a), titleOf: (...a) => titleOf(...a),
    keepOf: (...a) => keepOf(...a), openBody: (...a) => openBody(...a), harnessOf: (...a) => harnessOf(...a), wordsOf: arenaRules.wordsOf, agentFor: (me, plan) => agents.asked(me, 0, [], [plan]).catch(() => null), halted: () => !!halt.at,
    heldFor: async (me, app, intent, model) => { const h = (await sharedFor(me, await spacesFor(me, intent))).get(app.id) || await held(q, me, app.id); return h ? { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } : null; } });
  // A workflow (apps/5706747.js): steps done in order, by an AI model, by the site or by a person
  const flow = require('./5706747')({ q, pub, Say, Refuse, idsOf, claims, tell, last, works, turnOf, write: work => write(work), log: line => log('[ai] ' + line), openBody: (...a) => openBody(...a), stepsIn: teamParts, ask: flowStep, wordsOf: arenaRules.wordsOf, halted: () => !!halt.at,
    namesAI: async ids => (await apps()).some(a => !a.flow && ids.includes(N(a.id))) || (await modelsAmong(ids)).length > 0 });
  const keyOf = a => a.app.id + ':' + a.model + ':' + a.at;      // one answer under way
  // Whoever asked is told what came of it on the phone or computer they chose (apps/3541686.phone.js): not where they read along at that moment, nor of each part of a run they set off. What waits for
  // their yes is told of a loop's answer too
  const hears = (me, p, via, air, { waits = false, ...what }) => { if (!tell || me.viaKey || (!waits && (me.viaLoop || via.flow || via.team || via.teamSaid || (via.rank && via.rank.step !== 'sum'))) || Date.now() - (air.looked || 0) < 5000) return;
    Promise.resolve().then(() => tell(me, { tag: (waits ? 'w' : 'i') + p.id, ...what })).catch(e => log('[ai] member ' + me.id + ' was not told of an answer on their phone: ' + String(e && e.message).slice(0, 160))); };
  // The answers to an intent that are being written at this moment, as far as each has come, for whoever asked for them and nobody else: [{ key, secs, title, text, ideas } or { key, secs, held }].
  // Read from memory alone: an open page asks every second
  function writingOf(me, id) {
    const now = []; if (me && me.id && !me.viaKey) for (const a of underWay) { if (a.me.id !== me.id || (N(a.intent.id) !== N(id) && !job.places(a.job).includes(N(id))) || (a.air && a.air.written)) continue;
      if (a.air) a.air.looked = Date.now();      // they read along
      now.push({ key: keyOf(a), secs: Math.round((Date.now() - a.at) / 1000), ...((a.air && a.air.said && a.air.shows && a.air.shows()) || {}) }); }
    return { now, ...(me && me.id && !me.viaKey && [job.reads(me, id), flow.reads(me, id)].some(Boolean) ? { job: true } : {}) };      // job: one is under way there, or a run of a workflow, so there is more to come
  }
  /* What stands at an intent for whoever wrote it, said under it on its page:
       coming   the answers on their way: { handle, name, cover, model, since, fell: does it answer in the place of one that could not }
       lost     the AIs asked in the last week that did not answer, and why: a kind of trouble, or the rule of their member's
                own that stopped it, as failedAt intents it. Not said any more once that app has answered, or another in its place.
                `again`: can it be asked again by hand? One a restart cut off is asked again by itself (askAgain), and not while
                another answers in its place
       waits    it asks so many models that its writer says yes to the price first: { models, cost, at }
       halves   the answers that broke off and wait for its reader's word: [{ id, hashtag, name, here: this is its own page }]
       jobs     the plans of a job, and how each stands (apps/7888390.js)
       flows    the newest run of a workflow this intent set off (apps/5706747.js) */
  const standingAt = async (me, id, site = home()) => (await standingOn(me, [id], site)).get(N(id));
  // the same for several intents at once: Map(intent → what stands there), each that has something
  async function standingOn(me, ids, site = home(), { plans = true } = {}) {
    const out = new Map(), want = [...new Set((ids || []).map(N))].filter(Boolean); if (!me || !me.id || me.viaKey || !want.length) return out;
    // (each app and model is looked up once: several intents, and several askings of one, name the same)
    const once = of => { const had = new Map(); return (appId, model) => { const k = N(appId) + ' ' + model; if (!had.has(k)) had.set(k, of(N(appId), model)); return had.get(k); }; };
    const all = await apps(), face = once(async (appId, model) => { const a = all.find(x => x.id === appId); return a ? { app: a.id, handle: a.handle, name: a.service && model && model !== '-' ? await titleOf(a, model).catch(() => a.name) : a.name, cover: a.cover || '', model } : null; });
    const asks = new Map(want.map(id => [id, []])), [jobs, flows, didNot, half, said] = await Promise.all([plans ? job.atIntents(me, want) : new Map(), plans ? flow.atIntents(site, me, want) : new Map(), idsOf(q, [harness.BORN.failed]).then(at => at[harness.BORN.failed]), bornAs('halfanswer'), failures.given(q)]);
    for (const a of underWay) if (a.me.id === me.id && !(a.air && a.air.written)) for (const id of new Set([N(a.intent.id), ...job.places(a.job)].filter(x => asks.has(x)))) { const f = await face(a.app.id, a.model); if (f) asks.get(id).push({ ...f, key: keyOf(a), since: a.at, fell: !!a.fell, check: a.check || undefined }); }
    const missed$ = didNot ? mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: didNot, entity_in: me.id, intent_out: want, intent_in: mench.NONE, 'c.time': { over: new Date(Date.now() - ALLOWS.lost) }, given: said }, firstId('c') + ' AS id, l.intent_out AS intent, l.num AS app, l.value, c.time, ' + failures.saidOf('model', 'asks'), '1 DESC', 600) : [];
    // the answers that broke off and wait for its reader's word, at the intent they answer and on their own page
    const broke$ = half ? q(`SELECT a.id, a.hashtag, x.at, coalesce(nullif(u.name, ''), u.handle) AS name, (SELECT c.time FROM mench.interactions c WHERE c.id = a.id) AS time FROM (SELECT unnest($1::bigint[]) AS id, unnest($1::bigint[]) AS at UNION SELECT r.intent_in, r.intent_out FROM mench.active_links r WHERE r.intent_out = ANY($1::bigint[]) AND r.entity_type = $2 AND r.entity_in IS NULL AND r.entity_out IS NULL) x
      JOIN mench.active_intents a ON a.id = x.id JOIN mench.active_entities u ON u.id = a.entity_creator WHERE a.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = a.id AND h.entity_in = $3 AND h.entity_out IS NULL AND h.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = a.id AND k.entity_in = $4 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($5)) ORDER BY a.id LIMIT 60`, [want, REPLY, half.id, me.id, ASKS()]) : [];
    const [missed, broke] = await Promise.all([missed$, broke$]);
    const f = missed.length ? await fields() : null, came$ = missed.length ? await mench.links(q, { with: { p: 'intent_in' }, intent_out: [...new Set(missed.map(r => N(r.intent)))], entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.id': { over: N(missed[missed.length - 1].id) }, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))', given: { me: me.id, asks: ASKS(), x: f.fell ? N(f.fell.id) : 0 } }, 'p.id, p.entity_creator AS creator, l.intent_out AS intent, EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = :x AND s.entity_out IS NULL AND s.intent_out IS NULL) AS stands') : [];
    const by = new Map((came$.length ? await writersOf([...new Set(came$.map(a => N(a.creator)))], all) : []).map(w => [w.id, w])), kindOf = once(async (appId, model) => { const a = all.find(x => x.id === appId); if (a && model && model !== '-') for (const kind of ['image', 'video']) if ((await listedOn(a, kind)).some(v => cutModel(v.model) === model)) return kind; return 'chat'; });
    const came = (a, appId, kind) => a.stands || (by.has(N(a.creator)) ? by.get(N(a.creator)).app === appId && by.get(N(a.creator)).kind === kind : N(a.creator) === appId);
    for (const id of want) {
      const rows = missed.filter(r => N(r.intent) === id).slice(0, 60), after = came$.filter(a => N(a.intent) === id), lost = [], coming = stillComing(asks.get(id), rows);
      for (const r of rows) { const { model, why } = failures.read(r); if (why === WAITS) continue;
        const kind = await kindOf(r.app, model);
        if (lost.some(x => x.app === N(r.app) && x.model === model) || coming.some(x => x.app === N(r.app)) || after.some(a => N(a.id) > N(r.id) && came(a, N(r.app), kind))) continue;
        const a = await face(r.app, model); if (a) lost.push({ ...a, why, at: r.time, again: why !== CUT.again && why !== CUT.loop && !coming.some(x => x.fell) }); }
      // what waits for its writer's yes: how many it asks, and what that is taken to cost, reckoned as it was before it was published
      const wait = rows.find(r => harness.WHY.of(r.value) === WAITS), [p] = wait ? await mench.intents(q, { id, entity_creator: me.id }, 'body') : [];
      const read = p ? await openBody({ id, body: p.body }, me) : null, pre = read ? await previewDraft(site, me, { text: pub.named(String(read), await pub.lookup(q, [read], [])) }).catch(() => null) : null;
      const waits = wait ? { models: failures.read(wait).asks, cost: pre ? pre.asks.reduce((t, x) => t + (x.stop ? 0 : N(x.cost) || 0), 0) : 0, at: wait.time } : undefined, list = broke.filter(x => N(x.at) === id);
      const halves = list.length ? list.map(x => ({ id: N(x.id), hashtag: x.hashtag, name: x.name, at: new Date(x.time).getTime(), here: N(x.id) === id || undefined })) : undefined;
      const its = (jobs.get(id) || []), left = lost.filter(x => !job.isIts(its, x));      // (what a job was to end with is said by the job)
      if (coming.length || left.length || waits || halves || its.length || flows.has(id)) out.set(id, { coming, lost: left, waits, halves, jobs: its.length ? its.map(job.shown) : undefined, flows: flows.get(id) });
    }
    return out;
  }
  /* What AI models do for a member, for At Work (apps/7887041.js): { now, waits, failed, done }, each a line { kind, intent: the one that asked, name: the model, at } and what its
     kind needs: the answers on their way or at a maker's batch service, those that wait for the member's word, those that did not come and those that came lately */
  async function workOf(me, { failed = HOLDS.failed, done = HOLDS.done } = {}) {
    const out = { now: [], waits: [], failed: [], done: [] }, named = await idsOf(q, [harness.BORN.failed, jobs$.BORN.job, harness.BORN.flow]), didNot = named[harness.BORN.failed], half = await bornAs('halfanswer'), all = await apps();
    // what it is made of is asked side by side, and what of it takes long is said in the server's log, by what it is and never whose
    const part = async (what, read) => { const at = Date.now(); try { return await read(); } finally { const ms = Date.now() - at; if (ms > SLOW) log('[work] ' + what + ' took ' + ms + ' ms'); } };
    const [own, stood, away, came] = await Promise.all([part('AI jobs', () => Promise.all([job.work(me), flow.work(home(), me, done)])),
      part('AI misses', async () => {
        const [missed, broke] = await Promise.all([didNot ? mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: didNot, entity_in: me.id, intent_in: mench.NONE, intent_out: mench.SOME, 'c.time': { over: new Date(Date.now() - failed) }, by: '1' }, 'l.intent_out AS intent, max(l.id) AS id', '2 DESC', 40) : [],
          half ? q(`SELECT DISTINCT r.intent_out AS intent FROM mench.active_links h JOIN mench.active_links r ON r.intent_in = h.intent_in AND r.entity_type = $2 AND r.intent_out IS NOT NULL AND r.entity_in IS NULL AND r.entity_out IS NULL
            WHERE h.entity_in = $1 AND h.entity_out IS NULL AND h.intent_out IS NULL AND h.intent_in IS NOT NULL LIMIT 200`, [half.id, REPLY]) : []]);      // (of whoever they are for: `standingOn` asks whose each is)
        const ofJobs = await job.stepsAmong(missed.map(r => N(r.intent)));      // (what did not come of a job is said by the job)
        return standingOn(me, [...[...underWay].filter(a => a.me.id === me.id && !a.job && !a.run).map(a => N(a.intent.id)), ...missed.map(r => N(r.intent)).filter(i => !ofJobs.has(i)), ...broke.map(r => N(r.intent))], home(), { plans: missed.length > 0 }); }),
      part('AI batches', batchRuns),
      // what came: the newest that say this member asked for them, and then what each of these is. One that broke off waits; the plan, the steps and the end of a job are said by the job
      part('AI answers', async () => {
        const [from] = done ? await mench.interactions(q, { time: { over: new Date(Date.now() - done) } }, 'id', 'time', 1) : []; if (!from) return [];
        const ids = (await mench.links(q, { entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE, intent_in: { from: N(from.id) }, id: { from: N(from.id) }, value: ASKS() }, 'DISTINCT l.intent_in AS id', '1 DESC', 200)).map(r => N(r.id));
        return ids.length ? mench.links(q, { with: { p: 'intent_in', u: 'p.entity_creator', c: 'p.id' }, intent_in: ids, entity_type: REPLY, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = l.intent_in AND h.entity_in = ANY(:not::bigint[]) AND h.entity_out IS NULL AND h.intent_out IS NULL)', given: { not: [half && half.id, named[jobs$.BORN.job], named[harness.BORN.flow]].filter(Boolean) } },
          "DISTINCT ON (l.intent_in) l.intent_in AS id, l.intent_out AS intent, coalesce(nullif(u.name, ''), u.handle) AS name, c.time", 'l.intent_in DESC, l.id', 60) : []; })]);
    for (const lines$ of own) for (const [to, lines] of Object.entries(lines$)) out[to].push(...lines);
    for (const [intent, s] of stood) {
      for (const x of s.coming) out.now.push({ kind: x.check ? 'check' : 'answer', intent, name: x.name, at: x.since });
      for (const x of s.lost) out.failed.push({ kind: 'answer', intent, name: x.name, at: new Date(x.at).getTime(), why: x.why, again: x.again || undefined });
      if (s.waits) out.waits.push({ kind: 'price', intent, models: s.waits.models, cost: s.waits.cost, at: new Date(s.waits.at).getTime() });
      for (const x of s.halves || []) out.waits.push({ kind: 'half', intent, answer: x.id, name: x.name, at: x.at });
    }
    for (const r of away) if (r.member === me.id) { const a = all.find(x => x.id === r.app); out.now.push({ kind: 'batch', intent: r.intent, name: a ? await titleOf(a, r.model).catch(() => a.name) : '', at: r.since }); }
    for (const r of came) out.done.push({ kind: 'answer', intent: N(r.intent), answer: N(r.id), name: r.name, at: new Date(r.time).getTime() });
    return out;
  }
  /* An answer that broke off and did not go on is written for whoever asked alone (@HalfAnswer), and they say what becomes of it. Published, it is read by whoever reads the intent
     it answers, and says that it is not whole. Dropped, it is taken back with every idea written with it, and stands at that intent as one that did not come, with what it took. */
  async function settleHalf(site, me, tag, keep) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const half = await bornAs('halfanswer'), cut = await bornAs('answercutshort'), m = await marks(), none = () => new Say(Sx('SayThatAnswerDoesNotWaitForYourWordAnyMore', "That answer does not wait for your word any more"));
    const [p] = half && cut ? await mench.intents(q, { named: String(tag || '').replace(/^#/, ''), body: mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = p.id AND h.entity_in = :half AND h.entity_out IS NULL AND h.intent_out IS NULL)', given: { half: half.id } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version') : [];
    if (!p || !(await answeredFor(me, [N(p.id)])).has(N(p.id))) throw none();
    const [r] = await mench.links(q, { intent_in: p.id, entity_type: REPLY, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out AS id', 'l.id', 1), asked = r ? N(r.id) : 0;
    const all = [p];      // with every idea written with it: what it leads to, by the same model, written after the question and before the answer
    for (const x of all) for (const k of await mench.links(q, { with: { p: 'intent_out' }, intent_in: x.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE, 'p.body': mench.SOME, 'p.entity_creator': p.creator, 'p.id': { under: p.id }, if: 'p.id > :asked', given: { asked } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version')) if (!all.some(y => N(y.id) === N(k.id))) all.push(k);
    if (keep) {
      const now = asked ? await keepOf(asked, m, me) : null, grant = m.mark(GRANT), alone = m.mark(ID.INCLUDES_ANY) + me.handle; if (!now) throw none();
      const said = l => (l.trim() === alone ? now : !now.length && l.startsWith(grant) && ['asked', 'shared', 'paid'].includes(SAID.of(l.trim().split(/ +/).slice(1).join(' '))) ? [m.mark(AI_LINKS[0]) + l.slice(grant.length)] : l.startsWith('@' + half.handle + ' ') ? ['@' + cut.handle + ' ' + Sx('SayItBrokeOffBeforeItsEndThisIsAsFarAsItGoes8hls', "it broke off before its end: this is as far as it goes")] : [l]);
      const words = []; for (const x of all) { const body = await openBody(x, me); if (body === null || body === undefined) throw none(); words.push(pub.named(String(body), await pub.lookup(q, [String(body)], [])).split('\n').flatMap(said).join('\n')); }
      await write(async run => { for (const [i, x] of all.entries()) await pub.writeOne(run, { site, me: { id: me.id, admin: true }, text: words[i], edit: x.id, trusted: true }); });
      return { ok: true, intent: p.hashtag };
    }
    const f = await fields(), usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, [w] = await writersOf([N(p.creator)], await apps()), of = id => (id ? N((took.find(t => N(t.entity_in) === N(id)) || {}).value || 0) : 0);
    const took = await mench.links(q, { intent_in: p.id, entity_in: [f.input, f.output, usd].filter(Boolean).map(x => N(x.id)), entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in, value');
    await write(async run => { for (const x of all.reverse()) { for (const l of await mench.links(run, { if: '(intent_in = :x OR intent_out = :x)', given: { x: x.id } }, 'id')) await add(run, site, me.id, REMOVAL, { replaces: l.id }); await add(run, site, me.id, REMOVAL, { replaces: x.version }); } });
    if (asked && w) await failedAt(site, me, asked, w.app, w.was || w.model, 'short', { used: { input: of(f.input && f.input.id), output: of(f.output && f.output.id) }, cost: usd ? of(usd.id) : null });
    return { ok: true, to: asked ? ((await mench.intents(q, { id: asked }, 'hashtag'))[0] || {}).hashtag : undefined };
  }
  /* Check This Answer (apps/7694832.js): one press of whoever an answer was written for has a model of another maker check it. It is shown the question and the whole
     answer as any model is, is told to look for what is wrong, and writes what it finds under the answer, for whoever reads that. Chosen by the rules @Auto goes by, among
     the models of theirs that can look things up, where there is one. { by: { name, handle }, cost: what it is taken to cost } */
  async function checkAnswer(site, me, tag) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const none = () => new Say(Sx('SayThatIsNotAnAnswerAnAIModelWroteForYou5t5c', "That is not an answer {an AI model} wrote for you")), all = await apps(), review = all.find(a => a.asks === 'review');
    const [p] = await mench.intents(q, { with: { u: 'entity_creator' }, named: String(tag || '').replace(/^#/, ''), body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, u.handle AS by');
    if (!p || !review || !(await answeredFor(me, [N(p.id)])).has(N(p.id))) throw none();
    const [w] = await writersOf([N(p.creator)], all); if (!w) throw none();
    if ([...underWay].some(a => a.check && a.me.id === me.id && N(a.intent.id) === N(p.id))) throw new Say(Sx('SayItIsBeingCheckedAlready', "It is being checked already"));
    p.body = await openBody(p, me); if (p.body === null) throw none();
    const maker = arenaRules.makerOf(all.find(a => a.id === w.app), w.was || w.model), set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set); if (b.state === 'spent') throw new Say(await spentSays(b));
    const others = (await candidates(me, f)).filter(c => arenaRules.makerOf(c.the, c.h.model) !== maker);
    if (!others.length) throw new Say(Sx('SayNoneOfYourAIModelsIsOfAnotherMakerConnectOne6mzc', "None of your {AI models} is of another maker: connect one first, and it checks what this one says"));
    const m = await marks(), keep = await keepOf(p.id, m), them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them); if (keep === null) throw none();
    const est = shapeOf(me, String(p.body), { tree, files: tree.files, thread: 1, through: false, extra: 4000, asks: {} }).est, r = route.choose(others, { policy: set.policy === 'picks' ? 'balanced' : set.policy, weight: 'heavy', need: { web: true }, est, cap: set.answer });
    if (!r) throw none(); if (!r.pick) throw new Say(harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''));
    if (!turnOf(me)()) throw new Say(manySays());
    answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { check: { handle: review.handle, by: p.by, maker }, fallback: set.fallback, policy: r.policy } }).catch(e => log('[ai] checking #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)));
    return { ok: true, by: { handle: r.pick.the.handle, name: r.pick.name }, cost: r.cost || undefined };
  }
  // The checks of an answer, as its reader may open them: [{ hashtag, title, by: { handle, name }, wrong: [{ says: the words of the answer, title, hashtag }] }]
  async function checksOf(me, id) {
    const all = await apps(), review = all.find(a => a.asks === 'review'); if (!review) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in', u: 'p.entity_creator' }, intent_out: N(id), entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.body': mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :review AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { review: review.id } }, `p.id, p.hashtag, p.body, p.entity_creator AS creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'p.id DESC', 6); if (!rows.length) return [];
    const wrote = new Set((await writersOf(rows.map(r => N(r.creator)), all)).map(w => w.id)), out = [];
    for (const r of rows.filter(x => wrote.has(N(x.creator)))) { const words = await readAs(r, me).catch(() => null); if (words === null) continue;
      const ideas = await mench.links(q, { with: { p: 'intent_out' }, intent_in: r.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE, 'p.body': mench.SOME, 'p.entity_creator': r.creator }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', listOrder.LEADS('l'), 40), wrong = [];      // what it wrote itself: an intent of somebody's it leads to is what it draws on
      for (const i of ideas) { const t = await readAs(i, me).catch(() => null), says = t === null ? '' : arenaRules.quoteOf(t); if (t !== null) wrong.push({ says, title: String(t).split('\n')[0].slice(0, 200), hashtag: i.hashtag }); }
      out.push({ hashtag: r.hashtag, title: String(words).split('\n')[0].slice(0, 200), by: { handle: r.handle, name: r.name }, wrong }); }
    return out;
  }
  // Those that did not answer, asked once more by whoever wrote the intent: one question of theirs, as the intent asks it today
  async function askOnceMore(site, me, tag, sure) {      // sure: yes or no to what waits for one
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id, hashtag, entity_creator AS creator');
    const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed], asked = p && N(p.creator) !== me.id && list ? (await mench.links(q, { entity_type: LISTED, entity_out: list, entity_in: me.id, intent_out: p.id }, '1', '', 1)).length : 0;      // (or asked them on somebody else's, which they may change)
    if (!p || (N(p.creator) !== me.id && !asked)) throw new Say(Sx('SayOnlyWhoWroteAnIntentAsksItsAIModelsAgain3yt0', "Only who wrote {an intent} asks its {AI models} again"));
    if (sure !== undefined) {
      const rows = list ? await mench.links(q, { entity_type: LISTED, entity_out: list, entity_in: me.id, intent_out: p.id, if: harness.WHY.at('l.value', WAITS) }, 'id') : [];
      await write(run => failures.drop(run, site.id, me.id, rows.map(r => r.id)));
      const out = sure === true && rows.length ? await wake(site, me, { id: N(p.id), hashtag: p.hashtag }, { sure: true }) : []; return { ok: true, asks: [...out], held: out.held || [], stopped: out.stopped || undefined };
    }
    const lost = ((await standingAt(me, p.id)) || { lost: [] }).lost.filter(x => x.again); if (!lost.length) return { ok: true, asks: [] };
    const out = await wakeApps(site, me, { id: N(p.id), hashtag: p.hashtag }, { again: lost.map(x => ({ app: x.app, model: x.model })), hand: true });
    return { ok: true, asks: [...out], held: out.held || [], stopped: out.stopped || undefined };
  }
  /* The conversation an intent is a reply in (apps/7723776.conversation.js): what every answer is told of it, whoever answers.
       talkOver   the intents above an intent, as its writer may read them, kept twenty seconds: the choosing and each of the answers of one intent ask for the same
       talkTold   what of it this app is told: { whole (is all of it told as it was written), chars, text (its words, for a guardrail to read), intents, left, say(files) } */
  const quietOfAnswers = () => made('what an answer says of itself', async () => { const f = await fields(), at = await idsOf(q, ['context', harness.BORN.line, 'SaidBy', ...Object.values(guardRules.BORN)]);
    return new Set([...await settings(), ...measured(f), ...Object.values(at), ...(await apps()).filter(a => a.command).map(a => a.id)].map(N)); });
  const talk = talks({ q, pub, readers, bodies, files: filesIn, down: (...a) => context.down(...a), quiet: quietOfAnswers, says: SAYS });
  const talkOver = (me, p, them) => made('what was said over ' + p.id + ', as ' + me.id + ' reads it', async () => proposedIn(me, them, await talk.read(me, p.id, { them })), { of: null });
  // with what became of each change an answer of it proposed, so that whoever goes on knows. That is its member's to know: said where nobody else reads the answer
  async function proposedIn(me, them, t) {
    const alone = !them.open && them.who.length === 1 && them.who[0] === N(me.id), by = acts && alone && t.ids.length ? await acts.asked(me, t.ids).catch(() => new Map()) : new Map(); if (!by.size) return t;
    return { ...t, intents: t.intents.map(n => { const its = by.get(N(n.id)); return its ? { ...n, words: proposing.unsaid(n.words, its), proposals: proposing.became(its) } : n; }) };
  }
  const saidIn = f => f.intents.map(n => [n.hashtag, n.words, ...n.ideas.map(x => x.words)].join('\n')).join('\n');      // the words of a conversation, as far as it is told (talks.fit)
  async function talkTold(app, t) {
    const own = app ? new Set([app.id, ...(await listedOn(app).catch(() => [])).map(v => v.id)]) : new Set(), f = talks.fit(t.intents);
    const intents = f.intents.map(n => ({ intent: n.hashtag, by: n.by, answers: n.answers, you: own.has(n.creator), short: n.short, gap: (n.gap || 0) + (n === f.intents[1] ? t.passed : 0), hidden: n.hidden, words: n.words, parts: n.ideas.length, about: n.idea, ideas: n.ideas.map(x => ({ idea: x.hashtag, says: x.words })), proposals: n.proposals || [] }));
    return { ...f, left: f.left + t.passed, whole: f.whole && !t.passed, text: saidIn(f), say: files => (intents.length ? skill('ShowAConversationFromItsFirstNote', { intents, files: (files || []).map(x => '- ' + x).join('\n') }) : '') };
  }
  // of these pictures and videos, the ones an AI made: their entity was written by a version of an AI app, or by the app itself. Only those are changed or gone on from: a photo a member took is not
  async function madeIn(files) {
    if (!files.length) return [];
    const by = new Map((await mench.entities(q, { named: files.map(f => f.handle.toLowerCase()) }, 'lower(handle) AS h, entity_creator AS creator')).map(r => [r.h, N(r.creator)])), all = await apps(), wrote = new Set((await writersOf([...new Set(by.values())], all)).map(w => w.id).concat(all.filter(a => a.service).map(a => a.id)));
    return files.filter(f => wrote.has(by.get(f.handle.toLowerCase())));
  }
  // the conversation an intent is in, by the links alone: the ids from the intent up to its first intent (the last of them)
  const pathUp = async intentId => [N(intentId), ...(await talk.up(intentId, talks.MOST.up)).map(r => r.id)];
  const readAs = async (row, me) => { const body = row ? await openBody({ id: row.id, body: row.body, creator: row.creator }, me) : null; return body === null || body === undefined ? null : pub.named(String(body), await pub.lookup(q, [body], [])).trim(); };
  // An intent an AI wrote of others for its member alone (an agent's notebook) numbers each closed intent it holds something of, on the line that says what it is
  // (`of`): it is told where every one of them may be, whoever may read the intent itself. One written before that led to them
  const madeFrom = async (id, of = 0) => (await q(`SELECT intent_out AS id FROM mench.active_links WHERE intent_in = $1 AND entity_type = ${NEXT} AND intent_out IS NOT NULL AND entity_in IS NULL AND entity_out IS NULL
    UNION SELECT x::bigint FROM mench.active_links l CROSS JOIN LATERAL regexp_split_to_table(btrim(l.value), ' +') AS x WHERE l.intent_in = $1 AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value ~ '^[0-9 ]*[0-9][0-9 ]*$'`, [id, N(of)])).map(r => N(r.id));
  const numbersOf = ids => [...new Set(ids.map(N))].filter(Boolean).slice(-40).map(id => ' ' + id).join('');
  async function answerNow(site, me, p, app, h, { m, keep, tree: read = null, via = {} }, air) {
    let limited = keep.length > 0; const them = await readers.everyone({ id: p.id, also: [me.id] }), kinds = await kindsNow();      // everybody who reads the answer: what it is told, each of them may read
    // whoever's key pays reads it as well: that counts for what is told beside the question. `spoken`: what of either kind was told, asked about once more as the answer is written (allMay)
    const payer = payerOf(me, h), reads = h.shared && h.shared.included ? me.id : payer, besides = reads === me.id ? them : await readers.everyone({ id: p.id, also: [me.id, reads] }), spoken = { asked: [], beside: [], pays: reads };      // (reads: whoever pays can read what they paid for, but for the AI that is in what Genie costs)
    // the question: the intent as its reader sees it, the intents it answers (oldest first), what it shows, and what on Mench bears on it
    const names = await pub.lookup(q, [p.body], []), say = body => pub.named(String(body || ''), names).trim();
    const talk = await talkOver(me, p, them), heard = await talkTold(app, talk), threadIds = new Set([N(p.id), ...talk.ids]);      // the conversation the intent is a reply in, from its first intent on (apps/7723776.conversation.js)
    const offAsk = await job.asks(me, p.id, via, via.check ? {} : await askedBy(p.id).catch(() => ({})), async () => (await apps()).find(a => a.command && a.born === jobs$.BORN.job));      // (what is checked is an answer: what it says of itself asks nothing)
    const tree = read || await treeOf(me, p, them, via.stepRefs);                   // every intent this one leads on to, to the end, and those a step of a workflow names
    spoken.asked.push(...talk.ids, ...tree.ids);
    for (const id of tree.ids) threadIds.add(id);
    // Guardrails (apps/5706500.js): an intent that holds a word its member never sends, or answers or leads to an intent that does, is
    // sent to no AI. A batch that is coming back was sent before: its answer is written.
    const spaces = await spacesFor(me, p.id); if (h.shared && !spaces.some(t => t.id === h.shared.space.id)) spaces.push(h.shared.space);      // (whose shared key answers, whether or not the intent names it)
    const g = await guardOf(me, spaces), never = t => (g.set.never.length ? guardRules.holds(t, g.set.never) : '');
    // who an answer is for (a space, a listing, an owner the intent names), and whose key pays: the member's own, or one shared with a space
    const billed = await billedTo(p.id, h);
    air.ids = [...new Set([payer, ...(h.shared ? [h.shared.space.id, h.shared.space.id + ':' + payer] : [])])];
    { const word = via.got ? '' : never(say(p.body) + '\n' + heard.text + '\n' + (tree.text || '') + '\n' + (via.teamSaid || ''));
      if (word) {
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, g.born('never'));
        log('[ai] #' + p.hashtag + ' was not sent to @' + app.handle + ' for member ' + me.id + ': it holds a word they never send');
        return;
      } }
    // (the sum-up of a ranking is sent no photo or video: each model read what the intent shows for its own order)
    const files = via.rank && via.rank.step === 'sum' ? [] : [...(await filesOf(p.id)).slice(0, 12), ...tree.files], before = talk.intents.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle));
    // what the conversation showed is shown again, before what the intent itself shows: the photo a first question was about, and the picture or the video a reply is about
    const seenAgain = await seeable(app.service, h.key, before, talks.MOST.files), shown = await seeable(app.service, h.key, files, 12 + TREE.treeFiles, seenAgain.spent);
    // answered as an agent (apps/7694826.js): what it is for and its notebook go before the intent, and the agent is an entity the intent references
    const shut = await context.away(me, [p.id, ...talk.ids]).catch(() => new Map()), record = !shut.has(N(me.id));      // off the record: nothing of whoever asks is told, and nothing is looked up as them (apps/7723776.goesby.js)
    const agent = via.agent || null, notebook = agent && record ? await notebookFor(p, me, agent, payer) : null, task = agent && handed ? await handed.of(p.id, agent.id).catch(() => 0) : 0, role = agent ? await agents.roleOf(agent, notebook, me, !!task, p.id) : '';      // (task: one it was given, which this intent is or goes on from)
    // Model Arena (apps/7694832.js): an intent that references @AIReview or @AIConsensus is told what that asks, and for a consensus the answers to weigh
    const arenaSaid = via.check ? arenaRules.checkText({ hashtag: p.hashtag, by: via.check.by }) : await arenaTold(me, p, them, spoken.asked).catch(e => { log('[ai] what a review or a consensus is told could not be read: ' + String(e && e.message).slice(0, 160)); return ''; });
    if (arenaSaid && !via.got) { const word = never(arenaSaid); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    if (role && !via.got) { const word = never(role); if (word) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, word, g.field('never')), guard: true }); await failedAt(site, me, p.id, app.id, h.model, g.born('never')); return; } }
    // a run of a loop whose writer turned its notebook on: this app is told what it wrote down on the last one, where no agent's notebook is told (apps/7694826.js)
    const noted = me.viaLoop && me.loopTag && String(p.hashtag).toLowerCase() === String(me.loopTag).toLowerCase() && !(notebook && notebook.on) && !via.rank && !via.flow && !via.team && !via.teamSaid ? await agents.loopBook(me, p.id, app.id, { among: via.together ? via.together.size : 0, standsFor: [...(via.tried || [])][0] }).catch(() => null) : null;
    const book = noted && noted.on ? { ...noted, text: never(noted.text) ? '' : noted.text } : null;
    // whom it finds is handed over beside its answer, where an agent that looks for leads answers, or the intent names them (apps/5699101.found.js)
    const alone = !via.rank && !via.check && !via.flow && !via.team && !via.teamSaid, hands = leadsFound && alone ? await leadsFound.told(me, { agent, intent: N(p.id) }).catch(() => '') : '';
    // the talks its member had with it before this one, a line for each: where a message in Messages asks it, and they alone read the answer (apps/3541686.chats.js, earlierTalks). One that holds a word they never send is left out
    const forMe = x => !x.open && x.who.length === 1 && x.who[0] === N(me.id), past = talksBefore && record && alone && !me.viaLoop && !me.viaKey && forMe(besides) ? (await talksBefore(me, agent ? agent.id : app.id, { at: N(p.id), over: talk.ids, away: [...shut.keys()] }).catch(e => { log('[ai] the talks before #' + p.hashtag + ' could not be read: ' + String(e && e.message).slice(0, 160)); return []; })).filter(t => !never(t.words + '\n' + t.answer)) : [];
    const earlier = past.length ? skill('TellTheTalksBeforeThisOne', { member: me.handle, talks: past }) : ''; spoken.beside.push(...past.flatMap(t => t.ids));
    // what they said no to before, whichever model proposed it, and that what is worth remembering of what they say is handed over beside the answer: both where they alone read it. (An agent proposes what it learned by an action of its own)
    const chose = await harnessOf(me, via.check ? 0 : p.id).catch(() => ({})), theirsAlone = record && alone && !me.viaKey && forMe(besides);
    const refused = declined && theirsAlone ? await declined.told(me, { asked: say(p.body), above: heard.text, keep: t => !never(t) }).catch(e => { log('[ai] what member ' + me.id + ' declined before could not be read: ' + String(e && e.message).slice(0, 160)); return ''; }) : '';
    const learns = learned && theirsAlone && !agent && !me.viaLoop && !via.batch && chose.learns !== false ? await learned.told(me).catch(() => '') : '';
    // and what changed in the law, where an agent that watches it answers (apps/9347229.found.js)
    const law = lawFound && alone ? await lawFound.told(me, { agent, intent: N(p.id) }).catch(e => { log('[ai] what the law is could not be told: ' + String(e && e.message).slice(0, 160)); return ''; }) : '';
    // a step of a workflow brings what it names too: it is one more intent that stands above the answer, and its words choose with the rest
    const step = via.flow && via.actIntent ? [via.actIntent.id] : [];
    const told = await toldFor(me, p, say(p.body), g, { said: [heard.text, arenaSaid, via.stepWords].filter(Boolean).join('\n'), agent, also: [...talk.ids, ...tree.ids, ...step], over: [...talk.ids, ...step], except: via.stepExcept, pays: payer, whole: !!via.batch, app: N(app.id) });      // the entities it references, and what Mench holds of each (apps/7723776.context.js)
    spoken.beside.push(...told.ids, ...(notebook ? notebook.from : []));
    for (const id of told.ids) threadIds.add(id);
    for (const id of via.teamIds || []) threadIds.add(id);      // a team's lead may point to each part's answer
    const question = skill('ShowANoteWithWhatItReferences', { role, review: arenaSaid, intent: p.hashtag, by: via.check ? via.check.by : '', member: me.handle, words: say(via.check ? talks.own(p.body, { quiet: await quietOfAnswers(), says: SAYS }) : p.body).slice(0, 8000), thread: heard.say(seenAgain.said), tree: tree.text, together: via.teamSaid || '',
      loop: [me.loopTold, book ? agentRules.loopText(book) : '', hands, law, earlier, refused, learns].filter(Boolean).join('\n\n'),      // a loop's run: Mench's numbers where its writer may read them, and what Mench does with the answer (server.js, loopRun)
      files: shown.said.map(x => '- ' + x).join('\n'), 'tree shows': tree.files.length > 0, entities: told.text, connections: told.line ? told.line.text : '' });
    // The apps its writer connected, when the intent names one (apps/5699954.js): the model may read through the connection at once,
    // in rounds, and propose what would change something, which its member approves on the answer. Only for an intent a person
    // wrote signed in on the site: one written through an API key, an agent or a loop is answered as any intent is, and told
    // nothing of the connection. What every round took is added up: the member's key paid for each.
    const by = await modelEntity(site, app, h.model, h.key);
    // the web, at their own key's cost: whatever its maker lets it look up, or no more than the pages the question names (`opens`)
    const web = !!(app.service && app.service.web && !via.batch), opens = !!(app.service && app.service.opens && !via.batch && /https?:\/\//.test(question));
    // its maker's own sandbox, where the intent references @CodeSandbox and Mench places the app under it: any member's, at
    // their own key's cost
    const code = !!(via.code && app.service && app.service.code && !via.batch && (await sandboxOf()).has(app.id));
    let through = null;
    // what the member chose for every answer (apps/5705434.js): how long, how hard a model thinks, how long it is waited for,
    // whether it is asked once more, and what it may do through a connection (@AIActions)
    const asking = harness.asking(chose), askedList = via.rank ? [] : askedSays(offAsk, app, me, { web }), askedToldRule = askedRule(askedList, me);      // and what the intent itself asks: its commands
    // (told their connections, @AIConnectionsLine: in an intent its writer alone reads, a connection it does not name may be opened; and an app of Mench the intent names is looked into by whoever connected nothing too)
    // (a loop changes nothing through a connection, and reads through the ones an agent it asks works with alone; what its member can look up on Mench itself it may read, where its intent names the app)
    // (an agent looks into the apps its own intents name, and may ask another agent: apps/7694826.consult.js)
    // (it looks things up where its member alone reads the answer. Whoever pays for one of an agent everybody may ask reads it too, as the conversation says where they write: what is looked up for them is not held back for that)
    let consults = null;
    // (one whose maker pays, a member, opens nothing of whoever asks it: what it looked up would be theirs to steer and to read)
    if (acts && record && !me.viaKey && !via.batch && !via.check && chose.actions !== 'off' && !agents.makerPays(agent, payer, me)) { try {
      const ag = agent ? await agents.armed(agent, me) : null, how = { site, alone: !!me.viaLoop, model: by.handle, signs: Sx('SayProposedByOnMenchAskedBy7rmd', "Proposed by {} on {Mench}, asked by {}", by.name || by.handle, me.name || me.handle), readOnly: chose.actions === 'read', everybody: !!besides.open,
        open: (ag && (ag.store || ag.names.length)) || chose.line ? { mench: past.length > 0, reads: forMe(besides) || (!!agent && !!agent.store && !!h.shared && forMe(them)) } : null }, acting = { intent: via.actIntent || p, how };
      consults = ag ? consulting({ me, agent: ag, agents, acts, acting, through: () => through, never, log, planOf: text => planOf(text, kinds.ideas), plusUsed, masks: { out: t => g.mask.out(t), back: t => (g.mask.on ? g.mask.back(t) : t), backIn: x => (g.mask.on ? g.mask.backIn(x) : x) }, past: x => agentPast(x, me).catch(() => ''),
        notebook: x => notebookFor(p, me, x, payer), told: async (x, words) => { const got = await toldFor(me, p, words, g, { said: words, agent: x, pays: payer, app: N(app.id) }); spoken.beside.push(...got.ids); return got; }, rules: rules(app, h.model, me, m, kinds),
        question: more => skill('ShowANoteWithWhatItReferences', { review: '', intent: p.hashtag, by: '', member: me.handle, thread: '', tree: '', together: '', loop: '', files: '', 'tree shows': false, ...more }), ask: (system, parts, cache) => askWhole(app.service, h.key, h.model, system, parts, { cache, ...asking }) }) : null;
      through = await acts.acting(me, acting.intent, { ...how, among: agent ? await agents.usesOf(agent, me) : null, agent: ag, asked: say(p.body), consult: consults && consults.consult, web: !!ag && web && await agents.onWeb(ag) }); } catch (e) { through = null; log('[ai] the connections #' + p.hashtag + ' names could not be read: ' + String(e && e.message).slice(0, 160)); } }
    // what this answer is taken to cost, at this version's price, counts against the member's budgets until it is written
    const f = await fields(), shape = shapeOf(me, say(p.body), { tree, files: [...before, ...files], thread: talk.depth, through: !!(through && through.conns), extra: Math.min(told.chars, 60000) + heard.chars, asks: await askedBy(p.id) });      // (how heavy an intent is, is said by the connections it names: one a model may open besides does not make it heavier)
    // what an agent costs, and the limit its maker set on it: unpaid or past that, it answers nobody
    if (!via.got && agent) { const past = await agentPast(agent, me).catch(() => null); if (past) {
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: past, guard: true }); await failedAt(site, me, p.id, app.id, h.model, await agents.unpaid(me, agent).catch(() => '') ? agentRules.BORN.price : agentRules.BORN.limit);
      log('[ai] #' + p.hashtag + ' was not answered as agent ' + agent.id + ': unpaid, or past the limit its maker set'); return; } }
    // the member's limit on this app or this model (AI Settings): past it, neither is asked, and they are told (their own key: a shared one answers under its space's budgets)
    if (!via.got && !h.shared) { const over = await overLimit(me, f, app.id, by.id);
      if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget;
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.limitSays(over.kind === 'app' ? app.name : await titleOf(app, h.model), over.spent, over.cap, (await titles([born]))[born] || ''), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, born);
        log('[ai] #' + p.hashtag + ' was not asked of @' + app.handle + ' for member ' + me.id + ': past their limit on the ' + over.kind);
        return; } }
    { const at = await listPrice(f, by.id), cost = route.costOf(at, shape.est), own = via.got ? null : h.shared ? (await harnessOf(h.shared.space)).answer : chose.answer, noted = !!(chose.inIntent && chose.inIntent.answer), cap = via.got ? null : h.shared && noted ? Math.min(own || Infinity, chose.answer) : own;      // a shared key answers under its space's budget for one answer, and under what the intent itself says where that is less
      if (via.job && cost && cost > via.left) { via.past = cost; return; }      // more than the job has left of what its member allowed: it waits for their word (apps/7888390.js)
      // the member's budget for one answer (@AIBudgetAnswer): a model that would cost more is not asked
      if (cap && cost && cost > cap) {
        last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: harness.capSays(await titleOf(app, h.model), cost, cap, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '', noted && cap === chose.answer), guard: true });
        await failedAt(site, me, p.id, app.id, h.model, harness.BORN.answerCap);
        log('[ai] #' + p.hashtag + ' was not asked of @' + app.handle + ' for member ' + me.id + ': over their budget for one answer');
        return;
      }
      if (agent) air.ids = [...new Set([...air.ids, agent.store ? agent.id + ':' + me.id : agent.id])];                        // what is in the air counts against the agent's limit too
      if (cost) { air.cost = cost; for (const id of air.ids) flying.set(id, (flying.get(id) || 0) + cost); } }
    // the masks (apps/5706500.js): what is sent holds a stand-in for what the member masks; what comes back has each put back
    const sending = g.mask.out(question);
    // a reply is told to go on with its conversation; and where that holds a picture or a video an AI made, by an app that makes them, to make another only where the reply asks for one
    const makes = app.service.draws || app.service.films ? await madeIn(before) : [], goOn = [talk.depth && !via.rank && !via.check && skill('GoOnWithAConversation', { about: (talk.intents[talk.intents.length - 1] || {}).idea }),
      makes.length && !via.rank && !via.check && skill('MakeOnlyWhatAReplyAsksFor', { made: makes.map(f => '@' + f.handle).join(', '), pictures: app.service.draws ? MEDIA.pictures : '', videos: app.service.films ? MEDIA.videos : '' })];
    // @Batch: the question goes to the maker's batch service, and the intent stands on the list @BatchRun (listed.js) while it is there: put
    // there for the member, its number the app, its value the maker's name for the batch, and beside it the model and what
    // it was sent with (apps/5706136.js). The answer is written when the batch comes back, by this same function, handed what came back (via.got).
    if (via.batch && !via.got) {
      const list = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun];
      const sent = list && app.service.batch ? await app.service.batch.submit(h.key, h.model, [rules(app, h.model, me, m, kinds, offAsk.seconds), ...goOn, harness.lengthRule(chose.length), askedToldRule].filter(Boolean).join('\n\n'), [{ text: sending }, ...seenAgain.parts, ...shown.parts]) : { error: Sx('SayCannotBeSentABatchFromHereYet0vtz', "{} cannot be sent {a batch} from here yet", app.service.who) };
      const shut = [...(await readers.limitsOf([...spoken.asked, ...spoken.beside])).values()].some(Boolean);      // told an intent not everyone may read: said, for the answer to go by when it is written
      if (sent.error) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: sent.error, ...(sent.trouble ? { trouble: sent.trouble } : {}) }); log('[ai] #' + p.hashtag + ' was not sent to the batch service of ' + app.service.who + ' for member ' + me.id); return; }
      await write(run => failures.note(run, site.id, me.id, { list, who: me.id, intent: p.id, app: app.id, value: sent.id, says: { model: h.model, masked: g.mask.mark(), limited: shut } }));
      last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), batch: true, note: harness.sentSays(app.service.who) });
      log('[ai] #' + p.hashtag + ' was sent to the batch service of ' + app.service.who + ' (' + h.model + '), for member ' + me.id);
      return;
    }
    let got = null, spent = null, lost = null, rounds = 0, retried = false;      // lost: what a first asking took that came to nothing
    air.read();      // what it is told is read: its turn goes to the next answer in line, and none is held while its maker answers
    const began = Date.now();
    // what it says so far, as whoever asked may read it while it is written (writingOf): whole sentences, the masks put back, and nothing of it once it holds a word they never want
    // in an answer. A ranking is written in a shape of its own, and what an answer asks a connection for is no part of it
    if (!via.got && !via.rank) air.shows = () => { const v = standard.soFar(air.said), so = v && g.mask.on ? g.mask.backIn(v) : v, word = so && g.set.neverAnswer.length ? guardRules.holds([so.title, so.text, ...so.ideas.flatMap(x => [x.title, x.text])].join('\n'), g.set.neverAnswer) : ''; return word ? { held: word } : so; };
    for (;;) {
      air.said = '';
      // an answer that acts is asked round after round: the rules and the question stay the same and are marked for the
      // maker's cache (where it keeps one on request), and what each round of actions found follows as a part of its own
      const since = through ? through.turns(t => g.mask.out(t)) : [], fixed = [{ text: sending }, ...seenAgain.parts, ...shown.parts];
      if (through) fixed[fixed.length - 1] = { ...fixed[fixed.length - 1], cache: true };      // the mark goes on the last part that stays the same, so what the intent shows is kept with it
      // The web and its member's apps are never read in one answer: a page that takes a model over would have it carry off what it reads
      // in them. Whichever comes first closes the other: a connection the intent names from the start, the web from the first look on
      const onWeb = (web || opens) && !(through && through.holds());
      const askIt = () => askWhole(app.service, h.key, h.model, [rules(app, h.model, me, m, kinds, offAsk.seconds), ...goOn, web && !onWeb && skill.line('KeepTheWebAndAppsApart', 'apps first', { member: me.handle }), code && skill('RunCodeToBeExact'), via.rank && !via.got && RANK_RULE[via.rank.step](via.rank), !via.rank && harness.lengthRule(chose.length), askedToldRule, through && g.mask.out(through.rules)].filter(Boolean).join('\n\n'), [...fixed, ...since], { web: onWeb && web && skill('SearchTheWebForWhatIsCurrent'), opens: onWeb && opens && skill('OpenThePagesAnIntentNames'), cache: !!through, code, ...asking, ...(air.shows ? { hears: t => { air.said = t; } } : {}) });
      got = via.got ? via.got : await askIt();
      // @AIRetry: an app that could not be reached, took too long or took no more requests just then is asked once more,
      // once for an answer, and never once something was read through a connection
      if (!via.got && chose.retry && !retried && !spent && !rounds && harness.retries(got)) {
        retried = true; log('[ai] @' + app.handle + ' is asked once more for #' + p.hashtag + ', for member ' + me.id + ': ' + (got.how || 'no answer'));
        lost = got.used || null; air.said = ''; await wait(harness.RETRY_WAIT); got = await askIt();
      }
      if (!through) break;
      if (got.web) through.shut();
      if (got.error) {      // it stopped part way: what the rounds before it took is still said, on an answer that says so
        if (spent) spent = plusUsed(spent, got.used);
        if (spent) got = { text: JSON.stringify({ title: Sx('SayStoppedAnsweringBeforeItHadFinished995z', "{} stopped answering before it had finished", app.service.who), summary: Sx('SayItReadThroughYourConnectionForRoundsAndThenS42mm', "It read through your {connection} for {} rounds and then stopped answering: {}. Nothing was changed. Ask again.", rounds, String(got.error).slice(0, 300)) }), used: null };
        break;
      }
      if (got.used) spent = plusUsed(spent, got.used);
      const wants = through.wants(got.text);
      if (!wants) break;
      rounds++;
      await through.round(g.mask.on ? g.mask.backIn(wants) : wants);
      { const more = consults && consults.took(); if (more) spent = plusUsed(spent, more); }      // (another agent was asked in it)
    }
    if (through && spent && !got.error) got.used = spent;
    if (lost) got.used = plusUsed(lost, got.used);
    const seconds = via.got ? 0 : Math.max(0.1, Math.round((Date.now() - began) / 100) / 10);      // how long the answer took to come, every round included; a batch says its own wait
    // where an app was asked and did not answer, the intent stands on the list @FailedAnswer for the member: its number the app,
    // its value the kind of trouble, and the model and what it took beside it. Never the service's own words
    const failed = async kind => failedAt(site, me, p.id, app.id, h.model, kind, got.used ? { used: got.used, cost: await costNow(f, by.id, got.used, app.id).catch(() => null) } : null, payer);
    const called = () => titleOf(app, h.model);      // what this version is called on Mench
    if (got.error) {
      const gone = await withdrawn(app, h.key, h.model, got);
      if (gone) got.error = gone.instead ? Sx('SayNoLongerOffersItOffersChooseItOrAnotherModel24w3', "{} no longer offers {}. It offers {}: choose it, or another {model}, for this {connection}", app.service.who, h.model, gone.instead) : Sx('SayNoLongerOffersChooseAnotherModelForThisConne83gz', "{} no longer offers {}. Choose another {model} for this {connection}", app.service.who, h.model);
      last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: got.error, ...(got.trouble ? { trouble: got.trouble } : {}) }); log('[ai] @' + app.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id + (gone ? ': its model is offered no more' : got.how ? ': ' + got.how : ''));
      await failed(gone ? 'gone' : got.trouble || 'error');
      // @AIFallback: another app the member connected answers in its place, the one the rules choose among the rest. Not
      // once something was read through a connection, and not in place of an app the same intent asks anyway.
      // An agent that was given several goes on with another of those first, and then with one of whoever asks
      if (via.fallback && !spent) {
        const lent = me.viaKey || me.viaLoop ? null : await sharedFor(me, spaces), gave = c => !!(c && c.shared && c.shared.space.by), near = agent && lent && [...lent.values()].some(gave) ? await givenNow(me, agent) : null; if (near) for (const [k, c] of lent) if (gave(c) && !near.has(k)) lent.delete(k);
        const tried = new Set([...(via.tried || []), app.id]), all = (await candidates(me, f, new Set([...tried, ...(via.together || [])]), lent)).filter(c => !via.check || arenaRules.makerOf(c.the, c.h.model) !== via.check.maker), its = gave(h) ? all.filter(c => gave(c.h)) : all;
        const r = route.choose(its.length ? its : all, { policy: via.policy || 'balanced', weight: shape.w.weight, need: via.check ? { ...shape.need, web: true } : shape.need, est: shape.est, cap: chose.answer });
        if (r && r.pick && !(await sharedStop(r.pick.h, f, me))) {
          log('[ai] @' + r.pick.the.handle + ' (' + r.pick.name + ') answers #' + p.hashtag + ' in place of @' + app.handle + ', for member ' + me.id);
          return answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...via, tried, fell: via.fell || { from: await called(), trouble: got.trouble || '' } } });
        }
      }
      hears(me, p, via, air, { title: Sx('SayDidNotAnswer50me', "{} did not answer", await called()), body: String(say(p.body) || '').split('\n')[0].slice(0, 200), to: '/' + p.hashtag });
      return;
    }
    let plan = planOf(got.text, kinds.ideas);
    if (!plan.kind && !via.rank && plan.entities.length > 1 && (offAsk.all || []).some(c => c.born === harness.BORN.rank)) plan.kind = kinds.ideas.find(k => k.ranked) || null;      // asked to rank, and it said no kind: what it names stands the best first all the same
    // (the marks of the pages it cites stay where it speaks: a name has none, nor what is said beside one, nor a text its reader takes along)
    for (const x of plan.entities) for (const k of ['name', 'maker', 'is', 'says']) x[k] = webpages.placed(x[k]);
    for (const x of plan.ideas) x.about = webpages.placed(x.about);
    plan.writing = webpages.placed(plan.writing);
    if (!plan.title && !plan.summary) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", app.service.who) }); await failed('empty'); return; }
    // Guardrails (apps/5706500.js). The masks: each stand-in for an address, a number or a word is put back, so the answer reads
    // as if nothing was hidden. For a batch only when what would be masked now is what was masked when it was sent (the
    // mark on its link): otherwise its stand-ins stay, since which stood for what can no longer be said for sure.
    if (g.mask.on && (!via.got || (via.mark || '') === g.mask.mark())) plan = g.mask.backIn(plan);
    // An answer that holds a word its member never wants in one is held back: in its place the answer says which word.
    // What it took is counted as for any answer, and nothing it asked to be drawn is made.
    let held = '';
    if (g.set.neverAnswer.length) {
      held = guardRules.holds(webpages.placed(standard.wordsOf(plan)), g.set.neverAnswer);
      if (held) { plan = { ...plan, kind: null, title: harness.heldTitle(await called()), summary: harness.heldSays(held, g.field('neverAnswer')), writing: '', table: null, entities: [], ideas: [], pictures: [], videos: [], leads: [], laws: [], remember: [] }; log('[ai] an answer of @' + app.handle + ' to #' + p.hashtag + ' was held back for member ' + me.id + ': it holds a word they never want in one'); }
    }

    // from here on the answer is written: to the intent as it stands now, under the limits it has now
    const stands = await standsNow(p, me, m, { told: via.got ? {} : spoken, past: via.past });
    // An answer that broke off and did not go on, where whoever asked is there to say what becomes of it: they alone read it until they do (settleHalf)
    const half = got.short && !me.viaLoop && !me.viaKey && !via.rank && !via.flow && !via.team && !via.teamSaid && !via.batch && !via.check ? await bornAs('halfanswer') : null;
    keep = half ? [m.mark(ID.INCLUDES_ANY) + me.handle] : stands.keep; limited = keep.length > 0;

    // A ranking (apps/5710276.js). The model that goes first lists the things: each is made an entity, or found again, before a word
    // is written, and its intent is the list alone. A model that ranks has its order written under its answer, a line for
    // each thing: the entity, a space, its place. The sum-up has the places by average written under it. An answer that
    // was held back writes none of it.
    const rk = via.rank && !held && f.rank && f.things ? via.rank : null;
    const readBack = webpages.placed(g.mask.on && (!via.got || (via.mark || '') === g.mask.mark()) ? g.mask.back(String(got.text || '')) : got.text);
    let rankList = null, rankLines = [];
    if (rk && rk.step === 'list') {
      const things = rk.given ? [] : ranking.thingsOf(readBack);
      // (things the intent references already are the set: what the model wrote says what the intent tells of each, and nothing is made)
      if (rk.given) { const all = ranking.factsFor(readBack, rk.given), things = all.filter(t => t.ranked !== false); rankList = { things, made: 0, found: things.length, left: all.filter(t => t.ranked === false) }; }      // (an entity the intent references beside its things, the shop that sells them say, is left out of the set)
      if (things.length > 1) {
        try { rankList = await thingsMade(site, me, by, p, things); } catch (e) { rankList = null; if (e instanceof Say) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: e.message }); log('[ai] the things #' + p.hashtag + ' asks to rank were not put on Mench: ' + String(e && e.message || e).slice(0, 160)); }
        if (rankList && rankList.things.length < 2) rankList = null;
      }
      if (rankList) {
        plan = { ...plan, ideas: [], pictures: [], videos: [] };
        rankLines = ['@' + f.things.handle + ' ' + harness.rankListSays(rankList.things.length, rankList.made, rankList.found), ...rankList.things.map(t => '@' + t.handle + (t.facts ? ' ' + t.facts : '')),
          '@' + f.rank.handle + ' ' + harness.rankLeadSays(rk.why, await called(), rk.why === 'chosen' ? rk.field : rk.asked),
          ...(rankList.left || []).map(t => '@' + t.handle + ' ' + harness.rankLeftSays())];      // (after @AIRanking, which closes the list: an entity left out is referenced, and is not one of its things)
      } else rankLines = ['@' + f.rank.handle + ' ' + harness.rankNothingSays()];
    } else if (rk && rk.step === 'rank') {
      const order = ranking.ranksOf(readBack, rk.things.map(t => t.handle), Object.fromEntries(rk.things.map(t => [t.handle, t.name])));
      rankLines = order.length > 1 ? [...order.map(x => '@' + x.handle + ' ' + x.n), '@' + f.rank.handle + ' ' + harness.rankSays(order.length, rk.things.length, rk.list)] : ['@' + f.rank.handle + ' ' + harness.rankNoneSays(rk.list)];
    } else if (rk && rk.step === 'sum') {
      const placed = rk.table.things.filter(t => t.place !== null);
      rankLines = [...placed.map(t => '@' + t.handle + ' ' + harness.rankPlaceSays(t.place, placed.length, ranking.meanSays(t.mean), t.count)), '@' + f.rank.handle + ' ' + harness.rankSumSays(rk.table.columns.length, rk.table.things.length, rk.list)];
    }
    // what the answer may point to: the entities and intents it was shown, and those that are open to everyone
    // (the entities an answer is measured by are the platform's to reference, not the AI's: in its own words they stay words)
    const mine = measured(f);
    for (const u of Object.values(g.set.entities)) mine.push(u.id);
    for (const u of billed) mine.push(u.id);
    const ok = { marks: new Set(AI_LINKS.map(id => m.mark(id)).filter(Boolean)), settings: new Set([...await settings(), ...mine]), intents: threadIds, answered: N(p.id), reply: m.mark(REPLY) };
    // a line of the model's that only says it replies to the intent it answers says nothing a reader needs: the lead replies to it
    const wiring = new RegExp('^[ \\t]*[-+!?:;.,|=_~^*]?#' + p.hashtag + '[ \\t]*$', 'gim'), unwired = t => String(t || '').replace(wiring, '').replace(/^\n+/, '');
    // Every intent of the answer names the member who asked, so each can be traced on its own wherever it is met. On a
    // limited answer that line is an Admin Entity link, which is also what lets the member read it; and every intent keeps
    // the limits of the intent that asked.
    const ask = peopleLines(me, h, limited, m), rest = keep.join('\n');
    // Every intent written in a run a loop set off answers that loop in a public reply, wherever else it stands: an idea of
    // the answer, or an answer to a step of the loop's tree
    const loopTag = await loopNow(me), loopBack = loopTag ? m.mark(REPLY) + loopTag : '';
    // The pages of the web the answer stands on (apps/7722709.js). An intent of it that cites one references it there, or under its title, and one
    // Mench does not hold yet is written as an entity in the same change
    const pages = held ? [] : (got.pages || []).length ? got.pages : webpages.stands(got.text, got.opened || []), standsOn = new Set();
    for (const [rows, link] of [[plan.leads, 'link'], [plan.laws, 'page']]) for (const x of rows || []) { const [from] = webpages.cited(Object.values(x).join('\n')); for (const k of Object.keys(x)) x[k] = webpages.placed(x[k]); if (!x[link] && from && pages[from - 1]) x[link] = pages[from - 1].url; }      // (the page it has one from is where that one was found)
    const withPages = full => async run => { const cites = webpages.cited(full), at = new Map((webPages ? await webPages.write(run, site, by.id, cites.map(n => pages[n - 1]).filter(Boolean), { looked: true }) : []).map(x => [x.url, x.handle]));
      return webpages.placed(full, n => { const x = pages[n - 1]; return !x ? '' : at.has(x.url) ? '@' + at.get(x.url) : x.url; }); };
    const writeOne = async (title, text, is, tail, more) => {      // is: the lines that say what it is and what it names (standard.linesOf)
      const budget = { left: MEDIA.refs };
      const cites = webpages.cited(text), under = webpages.cited(title).filter(n => !cites.includes(n)); for (const n of [...cites, ...under]) standsOn.add(n);
      const head = webpages.placed(await protocol(unwired(title), ok, { left: 0 })).replace(/\n/g, ' '), body = [await protocol(unwired(text), ok, budget), under.map(n => '⟦' + n + '⟧').join('')].filter(Boolean).join('\n');
      const back = loopBack && !String(tail || '').toLowerCase().split('\n').includes(loopBack.toLowerCase()) ? loopBack : '';
      // one that suggests a skill or a loop says so by a reference, once, and waits for a yes (apps/7704290.js). An answer written in the run of a loop only says that loop's times again
      const said = loopTag ? '' : await suggested(text).catch(() => ''), offers = body.split('\n').some(l => l.trim().toLowerCase() === said.toLowerCase()) ? '' : said;
      const full = [head, body, offers, is, tail, back, ask, rest, more].filter(x => x && x.trim()).join('\n');
      // Two versions asked the same thing often title an idea alike, and both look for a free hashtag at the same moment:
      // the one that finds it taken by the time it writes looks again.
      const base = pub.intentTag(head + '\n' + body, head).base;
      for (let turn = 0; ; turn++) {
        try { return await writing.run(async () => {
          if (halt.at) return new Promise(() => {});      // the server is stopping and has begun to note what is still out (cutShort): this answer is noted with the rest and asked again, never written as well
          halt.writing++;
          try { return await pub.publish(wpool, wq, { site, me: { id: by.id, admin: false }, text: full, first: pages.length ? withPages(full) : undefined, hashtag: limited ? undefined : await pub.freeTag(wq, base), language: plan.language || undefined }); } finally { halt.writing--; } }); }      // a limited answer is named at random, as a limited intent is: a hashtag made from its title would tell what was asked      // its language is referenced when it is not English
        catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
      }
    };
    // The pictures and video it asked for: made with the member's own key by the service's own models (the first on the
    // app's list of image or video models on Mench that the key can use), kept like a member's file, and written on
    // Mench as an entity of its own by this version. Each is referenced on a line of its own in the intent it belongs to,
    // its caption the rest of the line, so it shows to everyone who can read that intent. What each is taken to cost is
    // added to the answer's: the model that made it is priced on Mench (@ImagePrice a picture, @VideoPrice a
    // second, or by the token for a picture model priced that way, from the tokens the service reported).
    // what the text costs a million tokens: the version's prices, and for an answer that came through a batch the share of them its maker charges for one
    const listed = await priceOf(f, by.id), cut = via.batch && via.got ? via.batch : 1;
    const textPrice = listed && cut !== 1 ? { ...listed, ...Object.fromEntries(['input', 'output', 'cached', 'wrote'].filter(k => listed[k] !== undefined).map(k => [k, listed[k] * cut])) } : listed;
    const many = plan.ideas.length > 1 || plan.ideas.some(x => x.kind), pics = new Map(), drawn = [], spentOn = [], missed = [];      // pics: idea index (-1 the lead) → the lines that reference its pictures and video
    const wanted = [...plan.pictures.map(x => ({ ...x, kind: 'image' })), ...(plan.videos || []).map(x => ({ ...x, kind: 'video' }))], chosen = {};
    const go = [];
    // @AIPicturesAndVideo: where the member chose that no video, or neither, is made, what the answer asked for is not made, and it says so
    const mediaField = chose.media && chose.media !== 'all' && wanted.length ? (await titles([harness.BORN.media]).catch(() => ({})))[harness.BORN.media] || '' : '';
    for (const x of wanted) {
      const film = x.kind === 'video', can = film ? app.service.films : app.service.draws;
      if (chose.media === 'none' || (chose.media === 'pictures' && film)) { missed.push(harness.mediaSays(mediaField, film).replace(/\.$/, '')); continue; }
      if (!can || !keepFile) { missed.push(film ? Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", app.service.who) : Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", app.service.who)); continue; }
      if (!chosen[x.kind]) {
        const list = await mediaOf(app, x.kind);
        let model = ''; try { model = await app.service.pickMedia(h.key, x.kind, list.map(v => v.model)); } catch (e) { model = ''; }
        const entity = list.find(v => v.model === model) || null;
        chosen[x.kind] = { model, entity, price: entity ? await priceOf(f, entity.id) : null };
      }
      const c = chosen[x.kind];
      if (!c.model) { missed.push(film ? Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no {model} that makes video", app.service.who) : Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", app.service.who)); continue; }
      go.push({ ...x, ...c });
    }
    const results = await Promise.all(go.map(async x => {
      // one that changes a picture or a video of the conversation, or goes on from it, is handed that very one
      const from = x.from ? makes.find(f => f.handle.toLowerCase() === x.from.toLowerCase()) : null, src = from ? await fileOnce('read:' + from.url + ':' + 100 * MB, () => media.read(from.url, 100 * MB)).catch(() => null) : null;
      const of = src && src.bytes ? { kind: from.kind, bytes: src.bytes, type: src.type, change: g.mask.out(x.change), extend: g.mask.out(x.extend) } : null;
      let r = null;
      try { r = x.kind === 'video' ? await app.service.film(h.key, g.mask.out(x.prompt), x.model, offAsk.seconds || x.seconds, of) : await app.service.draw(h.key, g.mask.out(x.prompt), x.model, of); } catch (e) { r = null; }
      if (!r || !r.bytes) return { ...x, error: (r && r.error) || (x.kind === 'video' ? Sx('SayTheVideoCouldNotBeMade', "The video could not be made") : Sx('SayThePictureCouldNotBeMade', "The picture could not be made")) };
      // what it cost is counted once it is made, kept or not: the member's key paid for it
      const use = x.kind === 'video' ? { seconds: Math.round(N(r.seconds) * 10) / 10 } : r.used ? { ...r.used, images: 1 } : { images: 1 };
      const as = r.model === x.model ? null : (await listedOn(app, x.kind)).find(v => v.model === r.model);      // (another of its maker's models did it: at that one's price)
      spentOn.push({ kind: x.kind, use, price: r.model === x.model ? x.price : as ? await priceOf(f, as.id) : null });
      try { return { ...x, file: await keepFile(site, by, r.bytes, limited) }; } catch (e) { return { ...x, error: x.kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept") }; }
    }));
    for (const x of results) {
      if (!x.file) { missed.push(x.error); log('[ai] a ' + x.kind + ' for an answer to #' + p.hashtag + ' was not made: ' + x.error); continue; }
      const at = many && x.idea >= 0 && x.idea < plan.ideas.length ? x.idea : -1;
      pics.set(at, [...(pics.get(at) || []), '@' + x.file.handle + (x.caption ? ' ' + webpages.placed(x.caption) : '')]); drawn.push(x);
    }
    const picsOf = at => (pics.get(at) || []).join('\n');
    const things$ = await namesOf(site, me, by, plan, { asked: [N(p.id), ...(via.teamIds || [])], make: !limited, never: ok.settings, own: !rk });      // (a ranking writes its own lines for its things)
    // An idea is an intent of its own and leads on to those that belong to it, and the lead to the rest, in order; the deepest are written first. One idea of no kind is the answer itself
    const made = [], ideas = standard.treeOf(plan.ideas), top = [], leads = list => list.map(x => m.mark(NEXT) + x.hashtag).join('\n');
    const writeIdea = async i => { const x = plan.ideas[i], [first, ...more] = x.text.split('\n'), under = []; for (const k of ideas.under.get(i) || []) under.push(await writeIdea(k));
      const done = await writeOne(x.title || first, x.title ? x.text : more.join('\n'), standard.linesOf(x.kind, things$.about(x.about)), leads(under), picsOf(i)); made.push(done); return done; };
    if (many) for (const i of ideas.top) top.push(await writeIdea(i));
    const only = !many && plan.ideas[0] ? plan.ideas[0] : null;
    const leadText = [plan.summary, plan.writing, standard.tableSays(plan.table), only && only.text !== plan.summary ? (only.title && only.title !== plan.title ? only.title + '\n' : '') + only.text : ''].filter(Boolean).join('\n\n');
    const tail = [stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', via.end ? m.mark(REPLY) + via.end : '', leads(top)].filter(Boolean).join('\n');      // (what came of a job replies to its plan too: apps/7888390.js)
    // the lead ends with what the whole answer took: the tokens the service counted, and their cost where the version is priced
    if (got.used && got.used.searches) { const p = await priceOf(f, app.id); spentOn.push({ kind: 'search', use: { searches: got.used.searches }, price: p && p.search !== undefined ? p : null }); }
    let took = [];
    try { took = tally(f, { used: got.used, price: textPrice }, spentOn); } catch (e) { log('[ai] what an answer to #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // what it proposed through a connection: a line of the lead for each, which references @PMSActions; kept, a private value, once the lead is written
    const proposes = through && through.proposed() ? await through.lines().catch(() => []) : [];
    // What the harness decided for this answer, said on it as an intent says anything: a reference with its reason after it.
    // @Auto with why this model was chosen; @AIFallback with what it stands in for; a budget that is spent, or one this
    // answer took past @PercentOfABudgetThatIsNear. Each is a mention with a value on Mench, like the counts above them.
    const said = [];
    try {
      if (via.auto && f.auto) said.push('@' + f.auto.handle + ' ' + via.auto);
      if (via.check) said.push('@' + via.check.handle + ' ' + Sx('SayAskedForWithOnePress9u4n', "asked for with one press"));      // by this it is known as a check
      if (via.team && f.team) said.push('@' + f.team.handle + ' ' + via.team);
      if (via.flow && f.flow) said.push('@' + f.flow.handle + ' ' + via.flow);
      if (via.part) said.push(via.part);      // which step of which plan it is (apps/7888390.js)
      if (via.fell && f.fell) said.push('@' + f.fell.handle + ' ' + harness.fellSays(via.fell.from, via.fell.trouble, await called()));
      if (half) said.push('@' + half.handle + ' ' + Sx('SayItBrokeOffBeforeItsEndOnlyYouReadItUntilYouP6nn6', "it broke off before its end: only you read it, until you publish it or drop it"));
      else if (got.on || got.short) { const cu = await bornAs('answercutshort'); if (cu) said.push('@' + cu.handle + ' ' + (got.short ? Sx('SayItBrokeOffBeforeItsEndThisIsAsFarAsItGoes8hls', "it broke off before its end: this is as far as it goes") : Sx('SayItBrokeOffAndWentOnFromItsOwnLastWord2475', "it broke off and went on from its own last word"))); }
      if (seconds > 0 && f.time) said.push('@' + f.time.handle + ' ' + seconds);
      if (rounds > 0 && f.rounds) said.push('@' + f.rounds.handle + ' ' + rounds);
      if (got.used && got.used.runs && f.runs) said.push('@' + f.runs.handle + ' ' + got.used.runs);      // how many times it ran code in its maker's sandbox
      if (via.code && !code && f.sandbox) said.push('@' + f.sandbox.handle + ' ' + (via.batch ? harness.sandboxBatchSays() : harness.sandboxNoneSays(app.service.who || app.name)));
      if (told.intents || told.entities.length > 1) { const cu = await bornAs('context'); if (cu) said.push('@' + cu.handle + ' ' + Sx('SayIntentsOfEntities62fb', "{} {intents} of {} {entities}", told.intents, told.entities.length)); }      // what it was told of the entities the intent references
      if (told.line && told.line.n) { const lf = (await idsOf(q, [harness.BORN.line]))[harness.BORN.line], [lu] = lf ? await mench.entities(q, { id: lf }, 'handle') : []; if (lu) said.push('@' + lu.handle + ' ' + told.line.n); }      // told its member's connections, in a line for each: how many, said as every kind told is (which ones is theirs to see, in Entities)
      if (agent) said.push('@' + agent.handle + ' ' + SAID.agent);      // an answer written as an agent names it: a reply to it is answered as the agent again
      for (const c of (offAsk.all || []).filter(x => !via.rank && (x.of || askedList.some(y => y.id === x.id)))) said.push('@' + c.handle + ' ' + Sx('SayAnsweredThisWayBecauseTheIntentAsksForIt87id', "answered this way because the {intent} asks for it"));      // what the intent asked of the answer is said on it: whoever reads an answer that only argues against knows that it was asked to
      for (const u of billed) said.push('@' + u.handle + ' ' + SAID.billed);      // who this answer is for: what AI Usage splits costs by
      { const what = guard.masked(g.set, g.mask.counts()); if (what && g.set.entities.mask) said.push('@' + g.set.entities.mask.handle + ' ' + harness.maskSays(app.service.who, what)); }
      if (held && g.set.entities.neverAnswer) said.push('@' + g.set.entities.neverAnswer.handle + ' ' + harness.heldLine(held));
      if (via.batch && via.got && f.batch) said.push('@' + f.batch.handle + ' ' + harness.batchSays(app.service.who, via.batch, Date.now() - (via.since || Date.now())));
      if (via.over && f.overCap) said.push('@' + f.overCap.handle + ' ' + harness.overSays(via.over.b, await called()));
      const set = await harnessOf(me);
      const lim = payer === me.id ? await limitsOf(me) : null, limited = !!lim && (!!lim.apps.get(app.id) || !!lim.models.get(N(by.id)));
      if (!via.over && payer === me.id && (set.day || set.week || set.month || limited)) {
        const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, line = usd ? took.find(t => t.startsWith('@' + usd.handle + ' ')) : null, cost = line ? N(line.slice(usd.handle.length + 2)) || 0 : 0;
        const before = await paidBy(me, f);
        for (const [k, cap, to] of [['day', set.day, f.dayCap], ['week', set.week, f.weekCap], ['month', set.month, f.monthCap]]) if (cap && to && cost > 0 && before[k] < cap * BUDGET.near && before[k] + cost >= cap * BUDGET.near) said.push('@' + to.handle + ' ' + harness.nearSays(k, before[k] + cost, cap));
        // spend alerts (@AISpendAlerts; AI Settings): an email for each share the member chose that this answer passed, of a budget or of a limit on this app or this model
        if (cost > 0 && set.alerts && set.alerts.length && alert) {
          const each = limited ? await paidEach(me, f) : null, rows = [];
          const passed = (what, which, was, cap) => { for (const share of set.alerts) if (cap && was < cap * share && was + cost >= cap * share) rows.push({ what, which, share, spent: was + cost, cap }); };
          const name = async u => u ? ((await mench.entities(q, { id: u.id }, 'name'))[0] || {}).name || u.handle : '';
          for (const [k, cap, to] of [['day', set.day, f.dayCap], ['week', set.week, f.weekCap], ['month', set.month, f.monthCap]]) if (cap && to) passed(await name(to), k, before[k], cap);
          if (each && lim.apps.get(app.id)) passed(app.name, 'month', each.apps.get(app.id) || 0, lim.apps.get(app.id));
          if (each && lim.models.get(N(by.id))) passed(await titleOf(app, h.model), 'month', each.models.get(N(by.id)) || 0, lim.models.get(N(by.id)));
          if (rows.length) { rows.sort((x, y) => y.share - x.share); Promise.resolve(alert(site, me, rows)).catch(e => log('[ai] the spend alert for member ' + me.id + ' was not sent: ' + String(e && e.message).slice(0, 160))); }
        }
      }
    } catch (e) { log('[ai] what the harness decided for an answer to #' + p.hashtag + ' could not be said: ' + String(e && e.message).slice(0, 160)); }
    for (const n of webpages.cited(plan.title + '\n' + leadText)) standsOn.add(n);
    const unsaid = pages.map((x, i) => i + 1).filter(n => !standsOn.has(n)).slice(0, webpages.MOST.end).map(n => '⟦' + n + '⟧').join('\n');      // cited in none of the words that are kept: named after them
    const done = await writeOne(plan.title || plan.summary.split('\n')[0], [leadText, unsaid].filter(Boolean).join('\n\n'), standard.linesOf(plan.kind, things$.list), tail, [picsOf(-1), ...proposes, ...rankLines, ...took, ...said].filter(Boolean).join('\n'));
    air.written = true;      // the answer stands on Mench: a server that stops from here on does not note it as cut off (cutShort)
    // what it was told is noted at each of those intents and entities, with the characters told and what they cost at this model's input price
    // where that is in US dollars (apps/7723776.js, toldAt). An answer stands whether or not this is written
    // What it read through a connection is part of it: kept for the member who asked (apps/5699954.js), unless they chose that nothing is
    const looked = through && chose.keeps !== false ? await write(run => through.kept(run, site, String(plan.title || plan.summary || '').split('\n')[0])).catch(e => { log('[ai] what #' + done.hashtag + ' read through a connection could not be kept: ' + String(e && e.message).slice(0, 160)); return []; }) : [];
    try { const usd = f.usd && textPrice && textPrice.input !== undefined && textPrice.currency === N(f.usd.id); await context.toldAt(site, me, done, [...told.told, ...looked], usd ? textPrice.input : null); }
    catch (e) { log('[ai] what #' + done.hashtag + ' was told could not be noted: ' + String(e && e.message).slice(0, 160)); }
    // an agent that keeps a notebook: the one this answer handed back stands from now on, kept as an intent by the version that wrote it
    if (book && plan.notebook) agents.loopKeep(site, me, { id: N(p.id), hashtag: p.hashtag }, app.id, webpages.placed(plan.notebook), { app, h, model: h.model }, { was: book.text, among: via.together ? via.together.size : 0 }).catch(e => log('[ai] the notebook of loop #' + p.hashtag + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    if (agent && notebook && notebook.on && plan.notebook) agents.intentKeep(site, me, agent, webpages.placed(plan.notebook), { app, h, model: h.model }, { had: notebook.from, id: p.id, closed: limited }).catch(e => log('[ai] the notebook of @' + agent.handle + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    // whom it found waits for whoever asked, and nobody else is told of them (apps/5699101.found.js)
    if (hands && !half && (plan.leads || []).length) await leadsFound.keep(site, me, { answer: N(done.id), asked: N(p.id), by: agent ? agent.id : by.id, rows: plan.leads }).catch(e => log('[ai] whom #' + done.hashtag + ' found could not be kept: ' + String(e && e.message).slice(0, 160)));
    if (law && !half && (plan.laws || []).length) await lawFound.keep(site, me, { answer: { id: N(done.id), hashtag: done.hashtag }, by: N(by.id), rows: plan.laws }).catch(e => log('[ai] what #' + done.hashtag + ' found in the law could not be kept: ' + String(e && e.message).slice(0, 160)));
    // @AIAnswerNotifications: where the member chose so, one email for an intent of theirs that is answered: the first answer to stand. Not
    // a run of a loop, a part of a team or a workflow, or a ranking. Never waited for by the answer.
    if (chose.email && answered && !me.viaLoop && !via.check && !via.rank && !via.flow && !via.team && (via.end || (!via.teamSaid && await firstToStand(me, p.id, done.id).catch(() => true))))
      Promise.resolve(titleOf(app, h.model)).then(who => answered(site, me, { answer: done.hashtag, title: String(plan.title || '').slice(0, 200), by: who })).catch(e => log('[ai] member ' + me.id + ' was not emailed of an answer: ' + String(e && e.message).slice(0, 160)));
    const left = proposes.length ? await through.keep(by, done) : 0;
    if (learns && !half && (plan.remember || []).length) await learned.keep(site, me, { answer: N(done.id), by: N(by.id), rows: plan.remember }).catch(e => log('[ai] what #' + done.hashtag + ' named to remember could not be kept: ' + String(e && e.message).slice(0, 160)));
    if (task && !half) await handed.answered(site, me, { task, agent, finished: plan.finished === true, waits: left > 0 }).catch(e => log('[ai] task ' + task + ' of agent ' + agent.id + ' was not set after its answer: ' + String(e && e.message).slice(0, 160)));
    { const who = await called(), waits = !!half || proposes.length > 0; hears(me, p, via, air, { waits, title: half ? Sx('SayBrokeOffPublishWhatCameOfItOrDropIt1xs9', "{} broke off: publish what came of it, or drop it", who) : proposes.length ? Sx('SayProposesAChangeWhichWaitsForYourYes1d78', "{} proposes a change, which waits for your yes", who) : Sx('SayAnswered6ay1', "{} answered", who), body: String(plan.title || '').slice(0, 200), to: '/' + done.hashtag }); }
    if (rankList) done.things = rankList.things;            // the list of a ranking hands its things to the run (rankRun)
    last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), intent: done.hashtag, ideas: made.length, shaped: plan.shaped, used: got.used || undefined,
      pictures: drawn.filter(x => x.kind === 'image').length || undefined, videos: drawn.filter(x => x.kind === 'video').length || undefined, missed: [...new Set(missed)].join('. ') || undefined });
    log('[ai] @' + by.handle + ' answered #' + p.hashtag + ' as #' + done.hashtag + ' with ' + made.length + ' idea intents' + (limited ? ', keeping its ' + keep.length + ' limits' : '') + (shown.parts.length ? ', having seen ' + shown.parts.length + ' pictures or videos' : '') + (tree.intents ? ', shown the ' + tree.intents + ' intents of its tree' : '') + ', asked by member ' + me.id);
    return done;
  }

  // @AllPhotoAgents and @AllVideoAgents. The intent itself says what to make: its words, without the lines that only reference
  // entities or intents. Each connected app that makes pictures (or video) makes one with the member's own key, by the first model on
  // the app's list of image (or video) models on Mench that the key can use, as an answer's own pictures are made. Each
  // writes one reply, by the entity that stands for that model (by the app itself when Mench does not list the model): the
  // words it was made from as its title, the picture or video on a line of its own, the member who asked, the limits of the intent
  // that asked, and what it took.
  // `agent`: @AllPhotoAgents or @AllVideoAgents, which the intent references. Where the intent is a reply, what it answers goes with
  // it: "draw this" under an idea says nothing by itself. (A reply to a picture or a video an AI made is answered like any
  // other, by the app that made it, which makes another where the reply asks for one: answerNow.)
  // Under way like an answer is, and noted at the intent where nothing comes of it, so its writer sees which is missing and can
  // ask for it once more. One a restart cuts off is not made again by itself: it may have been made and paid for already.
  async function make(site, me, p, app, h, kind, more) {
    const mine = { site, me, intent: p, app, model: '', at: Date.now(), once: true, plain: false }; underWay.add(mine);
    try { return await makeNow(site, me, p, app, h, kind, more, mine); } catch (e) { await failedAt(site, me, p.id, app.id, mine.model, 'error'); throw e; } finally { underWay.delete(mine); }
  }
  async function makeNow(site, me, p, app, h, kind, { m, keep, agent = null }, mine) {
    let limited = keep.length > 0; const what = kind === 'video' ? 'video' : 'picture', k = me.id + ':' + app.id;
    const fail = async (error, trouble) => { last.set(k, { ok: false, at: Date.now(), error, ...(trouble ? { trouble } : {}) }); await failedAt(site, me, p.id, app.id, mine.model, trouble || 'error'); log('[ai] @' + app.handle + ' made no ' + what + ' for #' + p.hashtag + ', asked by member ' + me.id + ': ' + error); };
    // an intent's own words: without the agent it asks, and without the lines that only reference
    const saidIn = async body => pub.named(String(body || ''), await pub.lookup(q, [body], [])).replace(agent ? new RegExp('[^\\sA-Za-z0-9@#]{0,3}@' + agent.handle + '(?![A-Za-z0-9])', 'gi') : /$^/, ' ').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(l => l && !/^(?:[^\sA-Za-z0-9@#]{0,3}[@#][A-Za-z0-9]+\s*)+(?:"[^"]*")?$/.test(l)).join('\n').slice(0, 3000).trim();
    const words = await saidIn(p.body);
    if (!words) return fail(kind === 'video' ? Sx('SaySayInTheIntentWhatTheVideoShouldShow', "Say in the {intent} what the video should show") : Sx('SaySayInTheIntentWhatThePictureShouldShow', "Say in the {intent} what the picture should show"));
    const them = await readers.everyone({ id: p.id }), tree = await treeOf(me, p, them), above = await talkOver(me, p, them), over = talks.fit(above.intents.slice(-1)).intents[0], about = over && !over.hidden ? [over.words, ...over.ideas.filter(x => !over.idea || x.hashtag === over.idea).map(x => x.words)].join('\n\n').slice(0, 1500) : '';
    const g = await guardOf(me, await spacesFor(me, p.id));
    // each entity it names is told by its card: what it is and its fields. A model that draws takes few words, so nothing more is told of them, and nothing of the AI models, agents and commands it names: they say who is asked and how, not what to draw
    const cards = await context.of({ me, p, them, over: above.ids, cards: true, depth: 1, except: (await apps()).map(a => a.id), skip: g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null })
      .catch(e => { log('[ai] what #' + p.hashtag + ' names could not be read: ' + String(e && e.message).slice(0, 160)); return { text: '', ids: [], told: [] }; });
    const words0 = skill('MakeWhatANoteDescribes', { words: words.slice(0, tree.text || about || cards.text ? 1500 : 3000), video: kind === 'video', tree: [about, cards.text, tree.text].filter(Boolean).join('\n\n') }).slice(0, 3000);      // what goes with it, as far as a model that makes pictures takes words
    // Guardrails (apps/5706500.js): the words a picture is made from are sent to a model too
    const barred = g.set.never.length ? guardRules.holds(words0, g.set.never) : '';
    if (barred) { await failedAt(site, me, p.id, app.id, '', g.born('never')); last.set(k, { ok: false, at: Date.now(), error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true }); return; }
    const prompt = g.mask.out(words0);
    if (!keepFile) return fail(kind === 'video' ? Sx('SayDoesNotMakeVideoHere8tgv', "{} does not make video here", app.service.who) : Sx('SayDoesNotMakePicturesHere033w', "{} does not make pictures here", app.service.who));
    const list = await mediaOf(app, kind);
    let model = ''; try { model = await app.service.pickMedia(h.key, kind, list.map(v => v.model)); } catch (e) { model = ''; }
    mine.model = model;
    if (!model) return fail(kind === 'video' ? Sx('SayYourKeyOffersNoModelThatMakesVideo9wf9', "Your {} key offers no {model} that makes video", app.service.who) : Sx('SayYourKeyOffersNoModelThatMakesPictures3tf0', "Your {} key offers no {model} that makes pictures", app.service.who));
    const entity = list.find(v => v.model === model) || null, f = await fields(), price = entity ? await priceOf(f, entity.id) : null;
    const seconds = kind === 'video' ? (await askedBy(p.id).catch(() => ({}))).seconds : 0;      // how long the intent asks it to be (@VideoLength)
    let r = null; try { r = kind === 'video' ? await app.service.film(h.key, prompt, model, seconds) : await app.service.draw(h.key, prompt, model); } catch (e) { r = null; }
    if (!r || !r.bytes) return fail((r && r.error) || (kind === 'video' ? Sx('SayTheVideoCouldNotBeMade', "The video could not be made") : Sx('SayThePictureCouldNotBeMade', "The picture could not be made")), r && r.trouble);
    // what it cost is counted once it is made, kept or not: the member's key paid for it
    const use = kind === 'video' ? { seconds: Math.round(N(r.seconds) * 10) / 10 } : r.used ? { ...r.used, images: 1 } : { images: 1 };
    const by = entity ? { id: entity.id, handle: entity.handle } : { id: app.id, handle: app.handle };
    const stands = await standsNow(p, me, m, { told: { asked: [...tree.ids, ...above.ids], beside: cards.ids } }); keep = stands.keep; limited = keep.length > 0;      // under the limits the intent has now, and to the name it has now
    let file = null; try { file = await keepFile(site, by, r.bytes, limited); } catch (e) { file = null; }
    if (!file) return fail(kind === 'video' ? Sx('SayTheVideoWasMadeButCouldNotBeKept', "The video was made but could not be kept") : Sx('SayThePictureWasMadeButCouldNotBeKept', "The picture was made but could not be kept"));
    let took = []; try { took = tally(f, { used: null, price: null }, [{ kind, use, price: r.model === model ? price : null }]); } catch (e) { log('[ai] what a ' + what + ' for #' + p.hashtag + ' took could not be worked out: ' + e.message); }
    // the title is the member's own words, written by the model's entity: a reference in them stays words
    const ok = { marks: new Set(), settings: new Set(), intents: new Set() };
    const head = (await protocol(words.split('\n')[0].slice(0, 140), ok, { left: 0 })).replace(/\n/g, ' ').trim() || (kind === 'video' ? Sx('SayAVideo', "A video") : Sx('SayAPicture', "A picture"));
    const ask = peopleLines(me, h, limited, m), billed = await billedTo(p.id, h);
    const full = [head, '@' + file.handle, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', ask, keep.join('\n'), ...took, ...billed.map(u => '@' + u.handle + ' ' + SAID.billed)].filter(x => x && x.trim()).join('\n');
    const base = pub.intentTag(head, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, base) }); }      // a limited reply is named at random, as a limited intent is: its hashtag tells nothing of its words
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    if (cards.told.length) await context.toldAt(site, me, done, cards.told).catch(e => log('[ai] what #' + done.hashtag + ' was told could not be noted: ' + e.message));
    last.set(k, { ok: true, at: Date.now(), intent: done.hashtag, ideas: 0, shaped: true, pictures: kind === 'image' ? 1 : undefined, videos: kind === 'video' ? 1 : undefined });
    log('[ai] @' + by.handle + ' made a ' + what + ' for #' + p.hashtag + ' as #' + done.hashtag + (limited ? ', keeping its ' + keep.length + ' limits' : '') + ', asked by member ' + me.id);
    return done;
  }
  // an intent in another language (apps/3287.translate.js)
  const { mine, translationsOf, translate } = require('./3287.translate')({ q, pub, OPEN, LIMITS, settings, pool, log, apps, held, asked, harnessOf, budgetOf, fields, spentSays, latest, marks, guardOf, protocol, modelEntity, priceOf,
    standsNow });

  // Something an AI app makes about a conversation a connection brought in, at a member's press : asked of the member's own AI
  // app with their own key (Mench pays for no AI, and nothing that runs by itself calls this), within their budget and their
  // guardrails. What it made is kept as an intent by the version that made it, limited as the conversation is (`limits`: the lines
  // that limit it, such as ;@ and the connection), so whoever reads the conversation reads it too and nobody pays for the same
  // one twice; it names the member who asked and ends with what it took.
  // `refs`: handles the intent references (what it is: @ConversationSummary, @Translation, a language). No @handle or
  // #hashtag the model writes becomes a link. { text, hashtag, by: { handle, name } }
  // (`model`: the version to ask, where the caller has one, else the one the app answers with; `may`: the count this use is
  // taken from, where it is not one of the member's questions of the hour; `title` may be made from what came back)
  // (`more`: further lines of references the caller knows are sound, each an entity of Mench with what the intent says of it:
  // what a reading of Genie AI's was asked, the skill it went by, the intent it goes on from. Made by the caller, never by the model)
  // (`web`: it may look things up and open pages before it answers, { searches, reads } of them at the most, or open those whose addresses stand in the question, where that is what its maker offers; `by`: the intent this is done for, whose own choices hold, such as how hard the model thinks)
  // (`lent`: the connection it is asked with, where the member has none of their own: the AI that is in what Genie costs)
  async function aside(site, me, { title, system, text, refs = [], limits = [], more = [], language = 'en', app: want = '', model: wanted = '', may = null, reshape = null, words = false, web = null, by = 0, lent = null }) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const connected = lent ? (await apps()).filter(a => a.id === N(lent.app)) : await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(want || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = lent || await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!(may ? may() : asked(me.id, HOUR.answers))) throw new Say(manySays());
    const set = await harnessOf(me, by); if (!lent) { const b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }      // (a budget of theirs is of their own AI models)
    const model = wanted || await latest(me, app, h);
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(text, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    let got = null; try { got = await askWhole(app.service, h.key, model, system, [{ text: g.mask.out(String(text).slice(0, 60000)) }], { ...(by ? harness.asking(set) : {}), ...(words ? { words } : {}), ...(web ? { [app.service.web ? 'web' : 'opens']: ' ', searches: web.searches, reads: web.reads } : {}) }); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    // what came to nothing is paid for as well: written down at the AI itself, since no intent holds it
    const nothing = async kind => { if (got.used) { const f = await fields(), by = (await versions(app)).find(v => v.model === model); await failedAt(site, me, 0, app.id, model, kind, { used: got.used, cost: by ? await costNow(f, by.id, got.used).catch(() => null) : null }); } };
    if (got.error) { await nothing(got.trouble || 'error'); throw new Say(got.error); }
    let said = String(got.text || '').replace(/\r/g, '').trim();
    if (g.mask.on) said = g.mask.back(said);
    if (!said) await nothing('empty');
    if (!said) throw new Say(Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", app.service.who));
    // what is kept may be the answer put in shape (a translation's messages, one after another): `reshape` says it, or that nothing usable came
    if (reshape) { said = String(reshape(said) || '').trim(); if (!said) await nothing('empty'); if (!said) throw new Say(Sx('SaySentBackAnAnswerThatCouldNotBeRead9zxf', "{} sent back an answer that could not be read", app.service.who)); }
    const done = await kept(site, me, { app, h, model, got, title: typeof title === 'function' ? title(said) : title, body: said, refs, limits, more: typeof more === 'function' ? more(said) : more, language });
    return { text: said, hashtag: done.hashtag, id: done.id, by: done.by, cost: done.cost };
  }
  // What one use of an AI made and took, kept as an intent by the version that did it: its title, its words, what it is
  // (`refs`), who asked, the lines that limit it, and what it took on lines of their own, so it is counted as any answer
  // is. { hashtag, id, by: { id, handle, name } }
  async function kept(site, me, { app, h, model, got, title, body, refs = [], limits = [], more = [], language = 'en' }) {
    const m = await marks(), f = await fields(), by = await modelEntity(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got && got.used ? tally(f, { used: got.used, price }, []) : [];
    const none = { marks: new Set(), settings: new Set(), intents: new Set() };
    const head = (await protocol(String(title || '').replace(/\n/g, ' ').slice(0, 140), none, { left: 0 })), words = await protocol(String(body || '').slice(0, 18000), none, { left: 0 });
    const full = [head, words, ...refs.map(r => m.mark(AI_LINKS[0]) + String(r).replace(/^@/, '')), peopleLines(me, h, true, m), ...(h && h.shared ? ['@' + h.shared.space.handle + ' ' + SAID.billed] : []), ...limits, ...(more || []).map(l => String(l).replace(/[\r\n]+/g, ' ')), ...took].filter(x => x && String(x).trim()).join('\n');
    const tagBase = pub.intentTag(head, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limits.length ? undefined : await pub.freeTag(q, tagBase), language }); }      // a limited one is named at random, as a limited intent is: a hashtag made from its title would tell what it is about
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    log('[ai] @' + by.handle + ' made #' + done.hashtag + ' (' + refs.join(', ') + '), asked by member ' + me.id);
    const c = got && got.used ? costOf(price, got.used) : null, usd = f.usd && c !== null && price && N(price.currency) === N(f.usd.id);
    return { hashtag: done.hashtag, id: N(done.id), by: { id: N(by.id), handle: by.handle, name: by.name || await titleOf(app, model).catch(() => '') || by.handle }, cost: usd ? c : undefined };      // (cost: in US dollars, where Mench prices the model in them)
  }

  /* Something written down from what the web says now, for a member who asked for it, by a model of theirs that looks things up, or, where nothing has to be (`web`), by the same one without: how an
     app is asked that somebody connects first (apps/3900164.builds.js). On their key, within their budgets and their guardrails, as an answer is. It is the best of theirs for its price, as for a heavy intent.
     `lookerOf`: who that is, { name, cost: what one such answer is taken to cost, with as many searches as are said }, or null where none of theirs can. `lookedUp`: { text: its words as they came, cost } or { error }. What it wrote and took is kept as an intent for
     that member alone. `as`: a feature of theirs it is done as (apps/3895805.js), such as for somebody else who has no AI model: then it is the model they chose there, where that one looks things up, and it is counted
     beside that feature */
  const LOOKS = require('../numbers')({ searches: 'WebSearchesForAConnector', reads: 'WebPagesReadForAConnector', room: 'TokensALongAnswerMayTake' });      // (room: its thinking counts with its words, and it thinks about every page it opens)
  async function lookerOf(me, { chars = 24000, searches = 0, ask = false, web = true, skip = new Set(), as = '' } = {}) {
    if (!me || !me.id) return null; const f = await fields(), set = await harnessOf(me), all = (await candidates(me, f, skip, null, ask)).filter(c => c.web); if (!all.length) return null;
    const does = as ? await features.doerOf(me, as) : null; if (as && !does) return null; const its = does && does.app ? all.filter(c => c.the.id === does.app.id && (!does.model || c.h.model === does.model)) : [];
    const r = route.choose(its.length ? its : all, { policy: 'balanced', weight: 'heavy', need: { web }, est: route.estimate('heavy', chars), cap: set.answer }); if (!r || !r.pick) return null;
    const each = searches ? await priceOf(f, r.pick.the.id) : null; return { app: r.pick.the, h: r.pick.h, name: r.pick.name, cost: each && each.search && N(r.cost) ? N(r.cost) + each.search * searches : r.cost };
  }
  async function lookedUp(site, me, { title, system, text, web = false, as = '' }, tried = new Set()) {
    const set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set); if (b.state === 'spent' && set.over === 'stop') return { error: await spentSays(b) };
    const d = await lookerOf(me, { chars: system.length + text.length, ask: true, skip: tried, as }); if (!d) return { error: Sx('SayNoneOfYourAIModelsCanLookThisUpJustNow1b1e', "None of your {AI models} can look this up just now.") }; if (!(await forAlone(me))) return { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", d.app.service.who) };
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(text, g.set.never) : ''; if (barred) return { error: harness.neverSays(d.app.service.who, barred, g.field('never')) };
    let got = null; try { got = await askWhole(d.app.service, d.h.key, d.h.model, system, [{ text: g.mask.out(text) }], { ...harness.asking(set), most: LOOKS.room, words: true, ms: ALLOWS.wait, ...(web ? { web: ' ', searches: LOOKS.searches, reads: LOOKS.reads } : {}) }); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", d.app.service.who) }; }
    const said = g.mask.back(String((got && (got.raw || got.text)) || '')).replace(/\r/g, '').trim(), by = got && got.used ? await modelEntity(site, d.app, d.h.model, d.h.key) : null, cost = by ? await costNow(f, by.id, got.used, d.app.id).catch(() => null) : null;
    if (!said) { if (got && got.used) await failedAt(site, me, 0, d.app.id, d.h.model, got.trouble || 'empty', { used: got.used, cost }); tried = new Set([...tried, d.app.id]); return tried.size < 3 && (await lookerOf(me, { skip: tried, as })) ? lookedUp(site, me, { title, system, text, web, as }, tried) : { error: (got && got.error) || Sx('SaySentBackAnEmptyAnswer6ylp', "{} sent back an empty answer", d.app.service.who), cost: N(cost) || 0 }; }      // (another of theirs is asked in its place)
    const [feature] = as ? await mench.entities(q, { id: (await idsOf(q, [as]))[as] || 0 }, 'handle') : []; await kept(site, me, { app: d.app, h: d.h, model: d.h.model, got, title, body: said, refs: feature ? [feature.handle] : [], limits: [await forAlone(me)] }).catch(e => log('[ai] what was written down for member ' + me.id + ' was not kept: ' + String(e && e.message).slice(0, 160)));
    return { text: said, cost: N(cost) || 0, by: d.name };
  }

  // One use of an AI feature of a member's (apps/3895805.js) by another app, asked of who does that feature for them with
  // their own key: Genie AI reading a guest's message (apps/7704294.js). null where nobody does it (turned off, or no AI
  // app connected); else what aside() hands back, with the app and the model that did it. What it made references the
  // feature, so it is listed and counted as that feature's. `born`: the handle the feature was born with.
  // (`own`: a question of the member's own, asked at their press. Where they have not chosen who does the feature, the AI
  // app they connected first answers it, as it answers any question of theirs: nothing that runs by itself passes this.)
  // (`space`: the company it is done for, which the AI that is in what Genie costs is billed to)
  async function feature(site, me, born, { own = false, space = 0, ...opts } = {}) {
    const key = String(born || '').toLowerCase();
    let d = me && me.id ? await featureDoer(me, key, { space }) : null; if (d && d.stop) throw new Say(d.stop);
    if (!d && own && me && me.id && !(await features.isOff(me, key).catch(() => true))) { const app = (await mine(me))[0], h = app ? await held(q, me, app.id) : null; if (h) d = { app, h: { key: h.key, model: await latest(me, app, h), conn: h.conn } }; }
    if (!d) return null;
    const fid = (await idsOf(q, [key]))[key], [fu] = fid ? await mench.entities(q, { id: fid }, 'handle') : [];
    if (!fu) return null;
    const made = await aside(site, me, { ...opts, app: d.app.handle, model: d.h.model, refs: [fu.handle, ...(opts.refs || [])], ...(d.h.shared ? { lent: { ...d.h, app: d.app.id } } : {}) });
    return { ...made, app: { handle: d.app.handle, name: d.app.name }, model: d.h.model };
  }
  // who would do a feature for a member, read from Mench alone: { name } or null where nobody would
  // (`own`: who would answer a question of the member's own: where they chose nobody, the AI app they connected first, or the one that is in what Genie costs, unless they turned the feature off)
  const featureBy = async (me, born, own = false) => {
    if (!me || !me.id) return null;
    const key = String(born || '').toLowerCase(), d = await features.doerOf(me, key).catch(() => null);
    if (d) { const by = d.app || (await apps()).find(a => a.auto); return by ? { name: by.name, handle: by.handle, on: true } : null; }      // (where @Auto is to choose, by its own name)
    const on = (await features.wants(me, key).catch(() => 0)) > 0; if ((!own && !on) || await features.isOff(me, key).catch(() => true)) return null;
    const app = (await mine(me))[0]; if (app) return own ? { name: app.name, handle: app.handle, on: false } : null;
    // (nobody of theirs: the AI that is in what Genie costs does it, once they turned it on. `stops`: why it does not just now)
    const its = await included.does(key).catch(() => false) ? await included.of(me) : new Map(), one = its.size ? await among(me, its, 0, await apps(), false) : null; return one ? { name: one.name, handle: one.handle, on, included: true, stops: await sharedStop(its.get(one.app.id), await fields(), me) || undefined } : null;
  };

  // One answer in a conversation a messaging connection carries on (apps/3541686.assistant.js: Genie AI or one of its member's agents answers a number). Asked of the model that answers as the agent (apps/7694826.js), with that member's own key: Mench pays for none.
  // Nothing is published here: the answer is handed back with the model's own entity and the lines that say as which agent, who asked and
  // what it took, and whoever sends it writes it as an intent of the thread it answers. Asked with no agent, for a member's own work (the reasons behind their ratings,
  // apps/3900252.ratingsread.js), the AI model `app` names answers, in the version `model`, or the first they connected; for Genie AI, whoever does that feature for the member (`feature`: its handle).
  // `work`: the intent this is the work of, such as a loop. What it says itself of how hard the model thinks holds, and what it asks is counted apart, so that guests are answered meanwhile.
  // `words`: it answers in words, a line each, and not in JSON, which some makers would hold it to otherwise.
  // `shows`: photos and videos it is to look at, each after its number, [{ no, file }]: with them the answer says which of them it could not be shown (`unseen`), and where that is all of them nobody is asked.
  //   { text, by: { id, handle, name }, model, app: { handle, name }, lines, cost: in US dollars, unseen } or { error }
  const talked = often();                                    // answers an hour for one member's assistant: a loop, or a flood, does not run a key dry
  async function converse(site, me, { agent = null, feature: born = '', space = 0, app: name = '', model: named = '', work = 0, system, text, shows = [], words = false }) {
    if (!me || !me.id) return { error: Sx('SayNoMemberToAskFor', "No {member} to ask for") };
    const key = agent ? '' : String(born || '').toLowerCase(), does = key ? await featureDoer(me, key, { space, chars: String(system || '').length + String(text || '').length }).catch(() => null) : null, want = String(name).replace(/^@/, '').toLowerCase();
    if (key && !does && await features.isOff(me, key).catch(() => true)) return { error: Sx('SayGenieGuestRepliesIsOffInAISettingsSoNobodyAn0lib', "{Genie Guest Replies} is off in {AI Settings}, so nobody answers"), gone: true };
    if (does && does.stop) return { error: does.stop, rest: true };
    const theirs = agent || does ? [] : await mine(me), chosen = agent ? await agents.modelOf(me, agent) : does ? { app: does.app, model: does.h.model } : { app: want ? theirs.find(a => a.handle.toLowerCase() === want) : theirs[0], model: named }, app = chosen ? chosen.app : null;
    if (!app) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The {AI model} the assistant answers with is not connected with its {member}'s own key any more"), gone: true };
    const h = does && does.h.shared ? does.h : await held(q, me, app.id);
    if (!h) return { error: Sx('SayTheAIModelTheAssistantAnswersWithIsNotConnec3yh0', "The {AI model} the assistant answers with is not connected with its {member}'s own key any more"), gone: true };
    if (!talked(work ? me.id + ' ' + work : me.id, HOUR.talks)) return { error: Sx('SayTheAssistantHasAnsweredTimesInTheLastHourItR8czo', "The assistant has answered {} times in the last hour: it rests until the hour is over", HOUR.talks), rest: true };
    if (agent) { const past = await agentPast(agent, me); if (past) return { error: past, rest: true }; }      // what its maker lets it cost is reached
    const set = await harnessOf(me, work); if (!h.shared) { const b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') return { error: await spentSays(b), rest: true }; }      // a budget that is spent rests the assistant too
    const model = chosen.model || await latest(me, app, h);
    // Guardrails (apps/5706500.js): the conversation is sent to a model, and its answer goes out to someone. A message that holds
    // a word its member never sends is not sent to the AI; what they mask is masked both ways; and an answer that holds
    // a word they never want in one is not sent on, though what it took is counted (`held`: the lines say so).
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(String(text || ''), g.set.never) : '';
    if (barred) return { error: harness.neverSays(app.service.who, barred, g.field('never')), guard: true };
    const parts = text ? [{ text: g.mask.out(String(text)) }] : [], unseen = []; let taken = 0; for (const x of shows) { const s = await seeable(app.service, h.key, [x.file], 1, taken); taken = s.spent; if (s.parts.length) parts.push({ text: x.no + ':' }, ...s.parts); else unseen.push(x.no); } if (shows.length && unseen.length === shows.length) return { text: '', unseen };
    let got = null; try { got = await askWhole(app.service, h.key, model, g.mask.out(String(system || '')), parts.length ? parts : [{ text: '' }], { ...(work ? harness.asking(set) : {}), ...(words ? { words } : {}) }); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (!got || got.error || !String(got.text || '').trim()) return { error: (got && got.error) || Sx('SaySentBackNothing9ia0', "{} sent back nothing", app.service.who) };
    got.text = g.mask.back(String(got.text));
    const kept = g.set.neverAnswer.length ? guardRules.holds(got.text, g.set.neverAnswer) : '';      // (not `held`: that is the function that reads the member's key, asked above)
    const by = await modelEntity(site, app, model, h.key), f = await fields(), price = await priceOf(f, by.id);
    const [asker] = await mench.entities(q, { id: me.id }, 'handle');
    const what = guard.masked(g.set, g.mask.counts());
    const lines = [...(agent ? ['@' + agent.handle] : []), ...(asker ? [peopleLines({ id: me.id, handle: asker.handle }, h, false, await marks())] : []), ...(h.shared ? ['@' + h.shared.space.handle + ' ' + SAID.billed] : []), ...(got.used ? tally(f, { used: got.used, price }, []) : []),
      ...(what && g.set.entities.mask ? ['@' + g.set.entities.mask.handle + ' ' + harness.maskSays(app.service.who, what)] : []), ...(kept && g.set.entities.neverAnswer ? ['@' + g.set.entities.neverAnswer.handle + ' ' + harness.heldLine(kept)] : [])];
    log('[ai] @' + by.handle + ' answered in a conversation of member ' + me.id + "'s assistant" + (got.used ? ': ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : '') + (kept ? '; held back by a rule of theirs' : ''));
    if (kept) return { error: harness.heldTalk(kept, g.field('neverAnswer')), guard: true, held: true, by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines };
    return { text: String(got.text).trim(), by: { id: by.id, handle: by.handle, name: model }, model, app: { handle: app.handle, name: app.name }, lines, cost: got.used ? N(await costNow(f, by.id, got.used).catch(() => 0)) || 0 : 0, ...(shows.length ? { unseen } : {}) };
  }
  // what an AI reads of a draft, and what an answer to it would be made of (New)
  const { readDraft, tagDraft, draftThings, connectionsLine, previewDraft } = require('./44403.ai')({ pub, q, filesAmong, log, things, OPEN, LIMITS, acts, readers, context, mine, features, featuresOf, guardOf, harnessOf, fields, budgetOf, featureDoer,
    seeable, modelEntity, noNames, forAlone, kept, apps, titleOf, twinOf, aside, thingsMade, sharedFor, previewRules, tellsAI, guideIn, asNow, agents, wholesOf, agentDoer, nobodySays,
    writersOf, agentsOut, spacesAmong, held, offered, latest, versions, candidates, titles, spentSays, broughtBy, talkTold, agentRules, lineFor, askedSays,
    askedRule, shapeOf, picksOf, listPrice, agentPast, overLimit });

  /* ---------- @Batch: the batches in flight, and what is done when one comes back ----------
     A batch in flight is its intent on the list @BatchRun (listed.js). The server looks at each once a minute
     (server.js, batchesDue): it asks the maker, with the member's own key, whether the batch has come back, which costs
     no tokens. When it has, the link is taken back under the writer lock, so two servers never answer one batch
     twice, and the answer is written as any answer is, at the batch's price. One that failed, or did not come back
     within so many hours (HOLDS.batch), is let go and its member told on the app. */
  async function batchRuns() {
    const list = (await idsOf(q, [harness.BORN.batchRun]))[harness.BORN.batchRun]; if (!list) return [];
    return (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: list, entity_in: mench.SOME, intent_out: mench.SOME, intent_in: mench.NONE, given: await failures.given(q) }, 'l.id, l.entity_in AS member, l.intent_out AS intent, l.num AS app, l.value, c.entity_domain AS domain, c.time, ' + failures.SAID, 'l.id', 200))
      .map(r => ({ shut: r.limited !== null, link: N(r.id), member: N(r.member), intent: N(r.intent), app: N(r.app), model: r.model || '', id: r.value || '', mark: r.masked || '', site: N(r.domain), since: new Date(r.time).getTime() }))
      .filter(r => r.model && /^[\w-]{3,200}$/.test(r.id));
  }
  // one batch looked at: 'answered', 'dropped', or '' while it is still away
  async function batchLook(site, me, run) {
    const app = (await apps()).find(a => a.id === run.app), k = me.id + ':' + run.app, who = (app && app.service && app.service.who) || (app ? app.name : Sx('SayItsMaker9rr0', "its maker"));
    const take = () => write(async wr => { const [still] = await mench.links(wr, { id: run.link }, 'id'); if (!still) return false; await failures.drop(wr, site.id, me.id, [run.link]); return true; });
    const drop = async why => { if (await take()) { last.set(k, { ok: false, at: Date.now(), error: harness.lostSays(who, why) });
      await failedAt(site, me, run.intent, run.app, run.model, 'batch');
      log('[ai] the batch of member ' + me.id + ' at ' + who + ' was let go (' + why + ')'); } return 'dropped'; };
    const h = app && app.service && app.service.batch ? await held(q, me, app.id) : null;
    if (!h) return drop('gone');
    const got = await app.service.batch.poll(h.key, run.id);
    if (got.pending) return Date.now() - run.since > HOLDS.batch ? drop('late') : '';
    if (got.error) return drop('failed');
    const [p] = await mench.intents(q, { id: run.intent }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version');
    if (!p) return drop('failed');                            // the intent is gone: nothing to answer
    p.body = await openBody(p, me);
    const m = await marks(), keep = p.body === null ? null : await keepOf(p.id, m, me);
    if (keep === null) return drop('failed');
    if (!(await take())) return '';                                                    // another server took it up a moment ago
    const share = (await batchOf()).get(app.id) || 1;
    await answer(site, me, p, app, { key: h.key, model: run.model, conn: h.conn }, { m, keep, via: { batch: share, got: { text: got.text, used: got.used, short: got.short }, since: run.since, mark: run.mark || '', past: run.shut && N(p.version) > run.link, code: await namesBox(p.id).catch(() => false) } });      // an intent that asked for the sandbox: its batched answer says it ran no code
    return 'answered';
  }
  // which of these intents are answers an AI wrote for this member (apps/7723776.js, apps/7694844.js)
  async function answeredFor(me, ids) { return new Set(ids.length ? (await mench.links(q, { intent_in: ids, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE, value: ASKS() }, 'DISTINCT l.intent_in')).map(r => N(r.intent_in)) : []); }
  return { notebooks: agents, notebookFor, included, paidFor, paidForEach, follow: edits.follow, lately, tagDraft, previewDraft, agents, agentDoer, quietOfAnswers, defaultOf: me => features.defaultOf(me), readAs, pathUp,
    // a member's guardrails, for what an app outside Mench is given (apps/7694841.js): what is never told, and what is masked
    guardFor: async me => { const g = await guardOf(me, []); return { never: g.set.never.length ? t => !!guardRules.holds(t, g.set.never) : null, mask: t => g.mask.out(String(t || '')) }; },
    depthOf: async me => (await harnessOf(me)).depth,        // how far what an intent of theirs references is followed (@ContextDepth; apps/7723776.context.js)
    // what a question in this intent brings of the entities it references, as an answer to it would be told, for everybody of `them` to read (apps/7723776.js)
    toldOf: async (me, id, text, them) => { const over = await talkOver(me, { id }, them), tree = await treeOf(me, { id }, them); return context.of({ me, p: { id }, text, said: saidIn(talks.fit(over.intents)), them, also: [...over.ids, ...tree.ids], over: over.ids, depth: (await harnessOf(me, id)).depth }); },
    // the conversation an intent goes on from, in the words an answer to it is told, for this member alone to read. '' where it answers nothing (apps/5699954.pages.js, read)
    saidBefore: async (me, tag) => { const them = { who: [N(me.id)] }, [p] = await mench.intents(q, { named: tag }, 'p.id'); return p ? (await talkTold(null, await proposedIn(me, them, await talk.read(me, N(p.id), { them })))).say([]) : ''; },
    connectionsFor: me => connectionsLine({ me, outside: true }),      // the connections line as an app outside Mench is given it (apps/7694841.js)
    answeredFor,
    resolveModel: async (me, typed) => features.resolve(me, typed ? await features.choiceId(me, typed) : 0), modelChoices: me => features.choices(me),      // who answers for a member: the app or version they name, else their Default AI (apps/7694817.js)
    stops: async me => { const all = await apps(); return Promise.all((await stoppedFor(me)).map(async x => ({ ...x, name: x.model ? await titleOf(all.find(a => a.id === x.app), x.model) : '' }))); },      // what has stopped answering a member, by name (apps/3467924.misses.js)
    whoHears, standingAt, workOf, job, flow, writingOf, settleHalf, checkAnswer, checksOf, askOnceMore, hiddenCounts, contextKinds, featureOnFor: born => features.onFor(born), setFeature: (...a) => features.set(...a), writingFeatures: me => features.writing(me), underWay: () => underWay.size + flow.going.size, cutShort, cutRuns, askAgain, turnsNow, setLimit, limitsOf, GENERIC, modelsAmong, modelsUnder, icons, iconOf, plainId, twinAmong, routeFollows, offeredBy, modelEntity, settle, listOf, readDraft, draftThings, AI_APPS, commandsId, askedBy, writersOf, GRANT, apps, versions, listedOn, everListed, retired, mediaOf, spent, budget, rankingOf, rankingFor, batchRuns, batchLook, agentRuns: async () => (agentsOut ? agentsOut.waiting() : []), agentLook: (site, me, run) => agentsOut.lookAt(site, me, run), traces, standing, split, share, shares, pickBest, picksAll, harnessOf, guard, mine, translate, translationsOf, aside, lookerOf, lookedUp, smallest: (me, chars, ask) => autoPick(me, 'light', { chars, ask }), keeps: async (me, p) => (await standsNow(p, me, await marks())).keep, feature, featureBy, state, stateOf, connect, models, setModel, disconnect, wake, planOf, converse, discover, newOnes, nameOf, arrange, SERVICES };
};
module.exports.CUT = CUT; module.exports.cutKind = cutKind; module.exports.ownTurn = ownTurn; module.exports.cutGroups = cutGroups; module.exports.stillComing = stillComing;      // an answer a restart cut off, and those still on their way (apps/3467924.again.test.js)
