// The versions of an intent: what others propose, for an intent or for an agent, and the yes or the no to it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever reads an intent can propose how it should read, and whoever may ask an agent what should guide it besides. What they propose is an intent of theirs, which references @ProposedChange with why, and is one of two:

     of an intent   the words as they should be. It answers the intent it is for (+#Intent), and is read by whoever reads that
     of an agent    one thing more that is to guide it, a goal, a rule, a skill or a loop, written as any of them is (apps/7723776.guides.js): with what it is, and the agent. It holds for whoever wrote it from the moment it is written, as
                    whatever somebody writes of an agent for themselves does, and for nobody else

   A sign before a name in its words names nothing until somebody said yes to it.

   Who says yes or no: whoever may change that intent, and whoever says what the agent goes by (apps/7694826.makers.js).
     yes            the intent has a new version in their name, with the words they took, all of them or part by part (apps/7723500.page.js). Of an agent the part is an intent of theirs from then on. Either says where it came from as every version does
                    (Choose, apps/7775451.js), so whoever had the idea is named with it (apps/7723776.guides.js, `also`), and what stood there before stays on Mench
     no             it stands on the list @DeclinedSkills, for the agent or for whoever said it, the version of it they read as the number of that link
   One that its writer changes after a no is asked for again. */
const mench = require('../interactions'), { made } = require('../memory'), together = require('../together'), V = require('./7775451');
const Sx = require('../say');
const { MENTION, LISTED_INTENT: LISTED } = require('../ids'), { ANSWERS } = require('../readers'), { aloneIn } = require('./10430366');
const { inert, outer, oneLine, whole } = require('./7663199');
const N = Number, BORN = { mark: 'ProposedChange', yes: 'ApprovedSkills', no: 'DeclinedSkills', part: 'PartOfAnArticle', source: 'WhereItSaysSo' };
const MOST = require('../numbers')({ why: 'CharactersInWhyAChangeIsProposed', open: 'ProposalsOfAMemberAtOnce', read: 'ProposalsRead', title: 'CharactersInATitleInContext' });
const titleOf = words => oneLine(String(words || '').split('\n')[0].replace(/[@#\u2060]/g, ''), MOST.title);

/** The words of one, without the line that makes it a proposal and says why. Pure @param {string} text @param {string} handle */
const without = (text, handle) => String(text || '').split('\n').filter(l => l.trim().split(/\s/)[0].toLowerCase() !== '@' + String(handle).toLowerCase()).join('\n');
/** How one stands: 'yes', 'no' or 'open'. Pure @param {{ version: number, took: any[], said: { yes: boolean, version: number }[] }} r */
function standsAs(r) { const last = r.said.filter(x => x.version === r.version).pop(); return r.took.length || (last && last.yes) ? 'yes' : last ? 'no' : 'open'; }

/* q, pool, pub       the database; Say, Refuse, and the names in a text
   versions           the versions of an intent (apps/7775451.js): what of it may be changed, by whom, and a new one saved
   readAs(row, me)    the words of an intent as this member may read them, or null
   write(site, me, body)   an intent written or changed as the member, through the door every one goes through
   kinds()            what makes an intent a goal, a rule, a skill or a loop: { goal: [ids], … }
   agents             { every(): the numbers of all of them, named(me, handle): one this member may ask, or null, speaks(me, id): whether they say what it goes by, makers(id): who does }
   editors(row)       who is told of what is proposed for an intent: [ids]
   parts              the parts of an article (apps/44348.articles.js): pages(text): the pages on the web it says something from, take(site, me, { article, words, sources }): one written there, as the one who says yes
   tell(id, what)     somebody's phone */
module.exports = ({ q, pool, pub, versions, readAs, write, kinds, agents, parts = null, editors = async row => [N(row.creator)], tell = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub, low = h => String(h || '').replace(/^[@#]/, '').trim().toLowerCase();
  const known = () => made('the entities of what is proposed', async () => { const at = await require('../born').idsOf(q, Object.values(BORN)), ids = Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])), us = ids.mark ? await mench.entities(q, { id: [ids.mark, ids.part, ids.source].filter(Boolean) }, 'id, handle') : [], name = id => (us.find(u => N(u.id) === id) || { handle: '' }).handle; return { ...ids, handle: name(ids.mark), names: { part: name(ids.part), source: name(ids.source) } }; });
  const ready = async () => { const k = await known(); if (!k.mark || !k.no) throw new Say(Sx('SayProposingAChangeIsNotReadyOnThisMenchYet7bm3', "Proposing a change is not ready on this {Mench} yet")); return k; };
  const signed = me => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };

  /* Everything that is proposed, the newest first: [{ id, version, tag, creator, body, why, to: the intent it is for, or 0, of: [the agents it is for, or whose part that intent is], kind, took: [{ by, at }] who took it and into which intent, said: [{ yes, by, version }] }] */
  const all = () => made('what is proposed', async () => {
    const k = await known(); if (!k.mark) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.mark, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, l.value AS why', 'p.id DESC', MOST.read), ids = [...new Set(rows.map(r => N(r.id)))]; if (!ids.length) return [];
    const [answers, took, said, every, k4] = await Promise.all([mench.links(q, { entity_type: ANSWERS, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.id'),
      mench.links(q, { entity_type: V.CHOSE, intent_out: ids, intent_in: mench.SOME, entity_in: mench.SOME, num: { over: 0 } }, 'l.intent_out, l.intent_in, l.entity_in', 'l.id'),
      mench.links(q, { entity_type: LISTED, entity_out: [k.yes, k.no].filter(Boolean), intent_in: ids, num: mench.SOME }, 'l.intent_in, l.entity_out, l.num, l.entity_creator AS by', 'l.id'), agents.every(), kinds()]);
    const to = new Map(); for (const a of answers) if (!to.has(N(a.intent_in))) to.set(N(a.intent_in), N(a.intent_out)); const isAgent = new Set(every.map(N)), flat = Object.entries(k4).flatMap(([kind, list]) => list.map(id => [N(id), kind])), of = new Map();
    for (const l of to.size && every.length ? await mench.links(q, { entity_type: MENTION, intent_in: [...new Set(to.values())], entity_in: every, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'DISTINCT l.intent_in, l.entity_in') : []) of.set(N(l.intent_in), [...(of.get(N(l.intent_in)) || []), N(l.entity_in)]);
    return [...new Map(rows.map(r => [N(r.id), r])).values()].map(r => { const id = N(r.id), at = to.get(id) || 0, alone = aloneIn(r.body), kind = flat.find(([x]) => alone.includes(x));
      return { id, version: N(r.version), tag: r.hashtag, creator: N(r.creator), body: r.body, why: String(r.why || ''), to: at, of: at ? of.get(at) || [] : alone.filter(x => isAgent.has(x)).slice(0, 1), kind: at ? (k.part && alone.includes(k.part) ? 'part' : '') : kind ? kind[1] : '',
        took: took.filter(t => N(t.intent_out) === id).map(t => ({ by: N(t.entity_in), at: N(t.intent_in) })), said: said.filter(s => N(s.intent_in) === id).map(s => ({ yes: N(s.entity_out) === k.yes, by: N(s.by), version: N(s.num) })) }; }).filter(r => r.to || (r.of.length && r.kind));
  }, { of: rows => rows.flatMap(r => [r.id, r.to || r.id]) });      // (one that is new names the entity of a proposal, which the question asks for by its number: memory.js)

  // the intents these are for, as they stand, and whether this member may say yes or no to each: Map(the proposal → { on: the intent's row, yours })
  async function places(rows, me) {
    const at = new Map((rows.some(r => r.to) ? await mench.intents(q, { id: [...new Set(rows.map(r => r.to).filter(Boolean))], body: mench.SOME }, 'id, version, hashtag, body, entity_creator AS creator') : []).map(p => [N(p.id), p])), may = new Map(), out = new Map();
    for (const r of rows) { const on = r.to ? at.get(r.to) : null; if (r.to && !on) continue; const key = r.to ? '#' + r.to : '@' + r.of[0]; if (!may.has(key)) may.set(key, !me || me.viaKey ? false : r.to ? await versions.owns(on, me) : await agents.speaks(me, r.of[0])); out.set(r.id, { on, yours: may.get(key) }); }
    return out;
  }
  /* These as a page shows them to one reader, who reads them and what they are for: [{ tag, version, title, words, why, by, time, to: { tag, title } or none, of: { handle, name } or none, kind, state, yours: they say yes or no to it, mine }] */
  async function shown(rows, me) {
    const k = await known(), at = await places(rows, me), some = rows.filter(r => at.has(r.id)), texts = new Map(); if (!some.length) return [];
    for (const r of some) { const on = at.get(r.id).on, [mine$, its] = [await readAs({ id: r.id, hashtag: r.tag, body: r.body, creator: r.creator }, me), on ? await readAs(on, me) : '']; if (mine$ !== null && mine$ !== undefined && its !== null && its !== undefined) texts.set(r.id, { sources: r.kind === 'part' ? sourcesIn(k, mine$) : undefined, words: outer(V.laid(without(mine$, k.handle)).words).trim(), to: on ? { tag: on.hashtag, title: titleOf(V.laid(its).words) || '#' + on.hashtag } : undefined }); }
    const who = new Map((await mench.entities(q, { id: [...new Set(some.flatMap(r => [r.creator, ...r.of]))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }])), names = await pub.lookup(q, some.map(r => r.why), []), time = new Map((await mench.interactions(q, { id: some.map(r => r.version) }, 'id, time')).map(c => [N(c.id), c.time]));
    return some.filter(r => texts.has(r.id) && who.has(r.creator)).map(r => { const t = texts.get(r.id), a = at.get(r.id), state = standsAs(r); return { tag: r.tag, version: r.version, title: titleOf(t.words), words: t.words, why: outer(pub.named(r.why, names)).trim(), by: who.get(r.creator), time: time.get(r.version), to: t.to, sources: t.sources, of: r.of.length && r.kind !== 'part' ? who.get(r.of[0]) : undefined, kind: r.kind || undefined, state, yours: (a.yours && state === 'open') || undefined, mine: (!!me && r.creator === N(me.id)) || undefined }; });
  }
  /** What waits for this member's yes or no, the oldest last @param {any} me */
  async function waiting(me) { if (!me || me.viaKey) return []; const open = (await all()).filter(r => standsAs(r) === 'open' && r.creator !== N(me.id)), at = open.length ? await places(open, me) : new Map(); return shown(open.filter(r => (at.get(r.id) || {}).yours), me); }
  /** What is proposed for one agent: to whoever says what it goes by what waits for them, to anybody else what they proposed themselves @param {any} agent @param {any} me @param {boolean} [speaks] */
  async function ofAgent(agent, me, speaks = false) { const its = (await all()).filter(r => r.of.includes(N(agent.id)) && (speaks ? standsAs(r) === 'open' : r.creator === N(me && me.id))).slice(0, 40); const list = its.length ? await shown(its, me) : []; return list.length ? list : undefined; }
  const openAt = async id => (await all()).filter(r => r.to === N(id) && standsAs(r) === 'open').length;      // how many wait for a yes or a no at one intent
  /** Which of these intents propose something, for their cards: Map(its number → as `shown` has it, without its words) @param {any} me @param {number[]} ids */
  async function among(me, ids) { const want = new Set(ids.map(N)), some = me ? (await all()).filter(r => want.has(r.id)) : []; return new Map((some.length ? await shown(some, me) : []).map(({ words, ...x }) => [some.find(r => r.tag === x.tag).id, x])); }
  /** The words an intent proposes, of its whole text as its reader has it, or null where it proposes nothing @param {any} id @param {string} text */
  const words = async (id, text) => ((await all()).some(r => r.id === N(id)) ? outer(V.laid(without(text, (await known()).handle)).words).trim() : null);

  // the pages on the web a part says something from, by the lines of it that name them
  const sourcesIn = (k, text) => (parts && k.names.source ? String(text || '').split('\n').filter(l => low(l.trim().split(/\s/)[0]) === low(k.names.source) && l.trim().startsWith('@')).flatMap(l => parts.pages(l)) : []);

  /* POST { do: 'propose', intent, text, why }: other words for an intent; { do: 'propose', agent, kind, text, why }: one thing more for an agent; or { do: 'propose', article, text, why }: one thing more that an article says */
  async function propose(site, me, body) {
    const k = await ready(), words = whole(body.text).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(), why = oneLine(body.why, MOST.why), mark = '@' + k.handle + (why ? ' ' + inert(why) : ''); if (words.length < 3) throw new Say(Sx('SayWriteHowItShouldRead', "Write how it should read"));
    const at = (text, test, whom, told) => send(site, me, text, test, whom, told);
    if (body.intent) {
      const n = await versions.intentOf(me, body.intent); if (n.mine) throw new Say(Sx('SayYouMayChangeThisIntentYourself', "You may change this {intent} yourself")); if (!n.words.trim()) throw new Say(Sx('SayThatIntentHasNoWordsToWorkOn', "That {intent} has no words to work on")); if (words === n.words.trim()) throw new Say(Sx('SayNothingIsChangedYet', "Nothing is changed yet"));
      return at([inert(words), '', mark, '+#' + n.row.hashtag].join('\n'), r => r.to === N(n.row.id), await editors(n.row), { title: Sx('SayProposesAChange3atn', "{} proposes a change", me.name || me.handle), body: titleOf(n.words) || '#' + n.row.hashtag });
    }
    if (body.article) {
      const [to] = await mench.intents(q, { named: low(body.article) }, 'id, hashtag, version, body, entity_creator AS creator'); if (!to || !k.part || (await readAs(to, me) ?? null) === null) throw new Say(Sx('SayThatArticleIsNoLongerThereOrIsNotOpenToYou41cm', "That article is no longer there, or is not open to you"));
      return at([words, '', '@' + k.names.part, mark, '+#' + to.hashtag].join('\n'), r => r.to === N(to.id) && r.kind === 'part', await editors(to), { title: Sx('SayProposesAPartOfAnArticle4r0v', "{} proposes a part of an article", me.name || me.handle), body: titleOf(words) });
    }
    const a = await agents.named(me, body.agent); if (!a) throw new Say(Sx('SayThereIsNoSuchAgent', "There is no such {agent}")); if (await agents.speaks(me, a.id)) throw new Say(Sx('SayYouMakeThisAgentAddItYourself4le5', "You make this {agent}: add it yourself"));
    const [kind] = (await kinds())[String(body.kind || '')] || [], [u] = kind ? await mench.entities(q, { id: N(kind) }, 'handle') : []; if (!u) throw new Say(Sx('SayChooseWhatItIs', "Choose what it is"));
    return at([inert(words), '', '@' + u.handle, '@' + a.handle, mark].join('\n'), r => !r.to && r.of.includes(N(a.id)), await agents.makers(a.id), { title: Sx('SayProposesSomethingFor7kfp', "{} proposes something for {}", me.name || me.handle, a.name), body: titleOf(words) });
  }
  async function send(site, me, text, same, whom, told) {
    const open = (await all()).filter(r => r.creator === N(me.id) && same(r) && standsAs(r) === 'open'); if (open.length >= MOST.open) throw new Say(Sx('SayOfYoursWaitForAnAnswerThereAlreadyChangeOneO9pss', "{} of yours wait for an answer there already. Change one of those, or wait", MOST.open));
    const done = await write(site, me, { text }); log('member ' + me.id + ' proposed #' + done.hashtag); for (const id of new Set(whom.map(N))) if (id && id !== N(me.id)) tell(id, { ...told, to: '/' + done.hashtag, tag: 'proposed' + done.id });
    return { ok: true, proposal: done.hashtag };
  }
  /* POST { do: 'decide', proposal, version, yes }: the yes or the no of whoever may say it, to the version they read */
  async function decide(site, me, body) {
    const k = await ready(), r = (await all()).find(x => x.tag.toLowerCase() === low(body.proposal)), a = r ? (await places([r], me)).get(r.id) : null, [x] = a ? await shown([r], me) : []; if (!x) throw new Say(Sx('SayThatIsNotThereToBeDecided', "That is not there to be decided"));
    if (!a.yours) throw new Refuse(r.to ? Sx('SayOnlyWhoeverMayChangeSaysYesOrNoToThis3dl5', "Only whoever may change #{} says yes or no to this", x.to.tag) : Sx('SayOnlyWhoeverMakesTheAgentSaysYesOrNoToThis', "Only whoever makes the {agent} says yes or no to this")); if (x.state !== 'open') throw new Say(Sx('SayThatWasDecidedAlready', "That was decided already")); if (N(body.version) !== r.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more"));
    let into = '';
    if (!body.yes) await say(site, me, k.no, r, r.to ? N(me.id) : r.of[0]);
    else if (r.kind === 'part') { const done = await parts.take(site, me, { article: a.on, words: x.words, sources: x.sources || [] }); into = done.hashtag; await from(site, me, done.id, r.id); }      // (its words and the pages it names, and no other line somebody put into it)
    else if (r.to) { const done = await versions.save(site, me, { intent: a.on.hashtag, version: a.on.version, text: x.words, from: [r.tag] }); into = a.on.hashtag; if (done.same && k.yes) await say(site, me, k.yes, r, N(me.id)); }
    else {
      // what it is and for which agent, as was proposed: no other line somebody put into it since goes with the yes
      const [what] = await mench.entities(q, { id: N(((await kinds())[r.kind] || [])[0]) }, 'handle'), done = await write(site, me, { text: [inert(x.words), '', '@' + what.handle, '@' + x.of.handle].join('\n') }); into = done.hashtag; await from(site, me, done.id, r.id);
    }
    log('member ' + me.id + ' said ' + (body.yes ? 'yes' : 'no') + ' to what #' + r.tag + ' proposes');
    if (r.creator !== N(me.id)) tell(r.creator, { title: body.yes ? Sx('SayYourProposalWasTaken', "Your proposal was taken") : Sx('SayYourProposalWasNotTaken', "Your proposal was not taken"), body: x.title, to: '/' + (into || r.tag), tag: 'proposed' + r.id });
    return { ok: true, into: into || undefined };
  }
  // where something came from: the proposal it was
  const from = async (site, me, id, proposal) => { const [now] = await mench.intents(q, { id: N(id) }, 'version'); await mench.write(q, site.id, N(me.id), V.CHOSE, { entity_in: N(me.id), intent_in: N(id), intent_out: proposal, num: now ? N(now.version) : N(id) }); };
  const say = (site, me, list, r, place) => together(pool, run => mench.write(run, site.id, N(me.id), LISTED, { entity_out: list, entity_in: place, intent_in: r.id, num: r.version }));
  /** What the window of a proposal opens with: the words of the intent as its reader has them @param {any} me @param {string} tag */
  async function begin(me, tag) { const n = await versions.intentOf(me, tag); return { ok: true, intent: n.row.hashtag, title: titleOf(n.words), words: n.words.trim(), mine: n.mine || undefined, most: { why: MOST.why } }; }
  async function act(site, me, body) {
    signed(me); const b = body && typeof body === 'object' ? body : {};
    if (b.do === 'propose') return propose(site, me, b); if (b.do === 'decide') return decide(site, me, b); throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { act, begin, waiting, ofAgent, among, openAt, words };
};
Object.assign(module.exports, { BORN, MOST, standsAs, without });
