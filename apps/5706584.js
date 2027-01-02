// Several AI models at one intent: a team (@AITeam), a step of a workflow (apps/5706747.js), a ranking (@AIRanking). What Mench is, in full: https://mench.com/about
'use strict';
/* Each is a run: more than one answer, asked in turn or at once, and what comes of them together. One answer is apps/3467924.js's, and is asked for here as anybody asks for it
   (answer). The rules of a ranking, which reads nothing of Mench, are apps/5710276.js. */
const mench = require('../interactions');
const Sx = require('../say');
const listOrder = require('../listorder');
const { idsOf } = require('../born'), harness = require('./5705434'), ranking = require('./5710276'), route = require('./5705432');
const { SAID, ASKS } = require('./3895805.tally'), { ALLOWS } = require('./3467924.makers'), { INCLUDE, PIN_ENTITY, NEXT, REPLY, LISTED_INTENT: LISTED } = require('../ids');
const HOUR = require('../numbers')({ answers: 'AIAnswersAnHour' }), PLACED = [INCLUDE, PIN_ENTITY], MENTION_KIND = 'mentions', N = Number;
const skill = require('../skills').reads({
  ListTheThingsToRank: { may: 'others, asked, most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"', '"title"', '"summary"'] },
  GatherTheFactsToRankBy: { needs: 'things', may: 'others, asked, count, facts length', holds: ['"things"', '"handle"', '"facts"', '"ranked"'], both: true },
  RankTheSameThings: { needs: 'things', may: 'list', holds: ['"ranks"'], both: true },
  SumUpEveryRanking: { may: 'orders, count, list', lists: { things: 'handle, place?, name?, facts?, mean?, ranks', said: 'by, intent?, words' }, both: true },
  DrawATeamsAnswersTogether: { lists: { parts: 'n?, part, title?, by, answer, words' }, may: 'missing, total' }
});
// A ranking (apps/5710276.js): what the model that goes first, each model that ranks, and the one that sums up are told beyond the rules of every answer
const sized = () => ({ 'most things': ranking.MOST.things, 'name length': ranking.MOST.name, 'facts length': ranking.MOST.facts });
const RANK_RULE = {
  // (where the writer chose the things before publishing, the intent references them already: they are the set, and the model that goes first only says what the intent tells of each)
  list: r => r.given ? skill.both('GatherTheFactsToRankBy', { ...sized(), asked: r.asked, others: r.asked > 1, count: r.given.length }).system : skill('ListTheThingsToRank', { ...sized(), asked: r.asked, others: r.asked > 1 }),
  rank: () => skill.both('RankTheSameThings', {}).system, sum: () => skill.both('SumUpEveryRanking', {}).system };
module.exports = ({ q, readers, openBody, pub, filesOf, log, pms, pool, things, settings, OPEN, GRANTED, LIMITS, budgetOf, harnessOf, turnOf, guardOf, treeOf, toldFor, toldAgent, shapeOf,
  askedBy, picksOf, candidates, keepOf, failedAt, titles, POLICY, answer, last, apps, held, latest, manySays, write, add, protocol, standsNow, marks,
  spacesFor, sharedFor, asked, writersOf, fields, spentSays, agents, askedOf, included }) => {
  const { Say } = pub;
  // A key shared with a space answers only while two budgets hold: its owner's own (everything their keys pay for) and
  // the space's (everything billed to it), each read from that entity's @AIHarness profile. '' when it may answer, else what to say.
  // An agent that was given one (`by`, apps/7694826.js) has a budget as a space has, and always one; and one person gets so many answers of it a day, so that nobody uses it up for everybody else.
  async function sharedStop(h, f, me = null) {
    if (!h || !h.shared) return '';
    if (h.shared.included) return await included.stop(h) || ((await budgetOf(h.shared.owner, f, await harnessOf(h.shared.owner))).state === 'spent' ? harness.givenOwnerSays(h.shared.space.name) : '');      // (the AI that is in what Genie costs: apps/5733853.included.js)
    const { owner, space } = h.shared, agent = !!space.by, bo = await budgetOf(owner, f, await harnessOf(owner)), bw = await budgetOf(space, f, agent ? { month: await agents.givesMost(space, owner.id) } : await harnessOf(space), false, SAID.all('billed'));
    if (bw.state === 'spent') return agent ? harness.givenSpentSays(space.name, bw) : harness.sharedSpentSays(space.name, bw);
    if (bo.state === 'spent') return agent ? harness.givenOwnerSays(space.name) : harness.sharedOwnerSays(space.name);
    return agent && me && me.id !== owner.id && (await askedOf(space.id, me.id)).answers >= agents.MOST.aday ? harness.givenDaySays(space.name, agents.MOST.aday) : '';
  }

  /* ---------- a team: @AITeam ----------
     An intent that references @AITeam and leads to other intents is worked on by a team. Each intent it leads to is a part,
     answered in a reply by the model the rules choose for that part (apps/5705432.js, by the member's own choice of routing and
     their budget for one answer): a light part goes to a low cost model, a heavy one to a strong one. Then the intent
     itself is answered with every part's answer in view: by the AI app the intent names beside @AITeam, or the model the
     rules choose. Nothing is asked of a model to split the work or to choose who does what: the parts are the intents the
     member's intent leads to, and the choosing is the router's. Every answer says what it took and that it is a team's,
     on its own intent, so the whole run is read back from Mench like any other. */
  // the parts of an intent: the intents it leads to that everybody who reads the answer may read, in its order (to: the intent the answer goes to, where a reply set a workflow off)
  async function teamParts(me, p, to = p) {
    const rows = await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', listOrder.LEADS('l'), 60), may = await readers.tells(await readers.everyone({ id: to.id }), [p.id, ...rows.map(r => r.id)]);
    if (to !== p && !may.has(N(p.id))) return [];
    const out = [];
    for (const r of rows.filter(x => may.has(N(x.id))).slice(0, ALLOWS.parts)) { const body = await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (body !== null && body !== undefined) out.push({ id: N(r.id), hashtag: r.hashtag, body: String(body), creator: N(r.creator) }); }
    return out;
  }
  async function teamRun(site, me, p, { m, keep, set, f, parts, leads, teamApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const g = await guardOf(me, spaces), began = Date.now(), total = parts.length, box = () => (code ? { code: true } : {});
    // what one intent weighs and is taken to cost, as wake works it out for the intent that was published
    const shapeFor = async (intent, kept) => {
      const tree = await treeOf(me, intent, await readers.everyone({ id: intent.id })), names = await pub.lookup(q, [intent.body], []), files = [...(await filesOf(intent.id)).slice(0, 12), ...tree.files];
      const text = pub.named(String(intent.body || ''), names).trim(), told = await toldFor(me, intent, text, g, { also: tree.ids });
      const s = shapeOf(me, text, { tree, files, thread: 0, through: false, extra: Math.min(told.chars, 60000), asks: await askedBy(p.id, intent.id) });
      if (code) s.need.code = true;
      return { tree, s };
    };
    const pick = async (intent, kept, skip) => { const { tree, s } = await shapeFor(intent, kept), mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(intent.hashtag)) : null;
      const r = route.choose(await candidates(me, f, skip, shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      return { tree, s, r }; };
    // 1. the parts, at once: each by the model the rules choose for it
    const rootName = '#' + p.hashtag;
    await Promise.all(parts.map(async (part, i) => {
      const kept = await keepOf(part.id, m); if (kept === null) return;
      if (!may()) return;
      const { tree, s, r } = await pick(part, kept, new Set());
      if (!r || !r.pick) { if (r && r.capped) await failedAt(site, me, part.id, teamApp.id, '', harness.BORN.answerCap); return; }
      if (await sharedStop(r.pick.h, f)) { await failedAt(site, me, part.id, r.pick.the.id, r.pick.h.model, harness.BORN.spent); return; }
      const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]];
      await answer(site, me, part, r.pick.the, r.pick.h, { m, keep: kept, tree, via: { auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label), team: harness.teamPartSays(i + 1, total, rootName), fallback: set.fallback, policy: r.policy, ...box(r.pick.the) } })
        .catch(e => log('[ai] part ' + (i + 1) + ' of the team for #' + p.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)));
    }));
    // 2. what each part came to: the newest answer an AI wrote to it for this member since the team began
    const done = [];
    for (const [i, part] of parts.entries()) {
      const [a] = await mench.links(q, { with: { p: 'intent_in', u: 'p.entity_creator', c: 'p.id' }, intent_out: part.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'c.time': { from: new Date(began - 2000) }, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))', given: { me: me.id, asks: ASKS() } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, u.handle, u.name', 'p.id + 0 DESC', 1);
      if (!a) continue;
      const names = await pub.lookup(q, [a.body, part.body], []), words = pub.named(String(a.body || ''), names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();      // its words, without the lines that reference
      done.push({ n: i + 1, part, id: N(a.id), hashtag: a.hashtag, by: a.handle, name: a.name || a.handle, words: words.slice(0, 3500), title: (pub.named(String(part.body || ''), names).split('\n').find(l => l.trim()) || '').slice(0, 140) });
    }
    if (!done.length) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: harness.teamNoneSays(total) }); log('[ai] the team for #' + p.hashtag + ' answered none of its ' + total + ' parts, for member ' + me.id); return; }
    const said = skill('DrawATeamsAnswersTogether', { parts: done.map(d => ({ n: d.n, part: d.part.hashtag, title: d.title, by: d.by, answer: d.hashtag, words: d.words })), missing: total - done.length, total });
    const team = harness.teamLeadSays(done.length, total, [...new Set(done.map(d => d.name))].join(', ')), view = { teamSaid: said, teamIds: done.map(d => d.id), team };
    // 3. the intent itself: by the apps it names beside @AITeam, or the model the rules choose for it
    if (leads.length) { for (const r of leads) { if (!may() || await sharedStop(r.h, f)) continue; await answer(site, me, p, r.app, r.h, { m, keep, via: { ...view, fallback: set.fallback && leads.length === 1, policy: set.policy, ...box(r.app) } }).catch(e => log('[ai] the lead of the team for #' + p.hashtag + ' did not answer: ' + String(e && e.message || e).slice(0, 160))); } }
    else {
      const { tree, s, r } = await pick(p, keep, new Set());
      if (!r || !r.pick) { last.set(me.id + ':' + teamApp.id, { ok: false, at: Date.now(), error: r && r.capped ? harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '') : harness.noneSays(teamApp.handle), ...(r && r.capped ? { guard: true } : {}) }); return; }
      const label = (await titles([POLICY[r.policy]]))[POLICY[r.policy]];
      if (may() && !(await sharedStop(r.pick.h, f))) await answer(site, me, p, r.pick.the, r.pick.h, { m, keep, tree, via: { ...view, auto: harness.autoSays(r, s.w, r.pick.name, s.tree, label), fallback: set.fallback, policy: r.policy, ...box(r.pick.the) } });
    }
    log('[ai] the team for #' + p.hashtag + ' answered ' + done.length + ' of ' + total + ' parts and the intent itself, for member ' + me.id);
  }

  /* ---------- a step of a workflow that asks (apps/5706747.js) ---------- */
  // the AI apps an intent names that this member can ask, each with the model that answers for them: [{ app, h }]. A version it names answers as itself
  async function leadsOf(me, intentId, shared) {
    const all = await apps(), rows = await mench.links(q, { intent_in: intentId, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in'), refs = new Set(rows.map(r => N(r.entity_in))), as = await writersOf([...refs], all), out = [];
    for (const a of all) { const v = as.find(x => x.app === a.id && x.id !== a.id && x.kind === 'chat'); if (!a.service || !(refs.has(a.id) || v)) continue; const h = (shared && shared.get(a.id)) || await held(q, me, a.id); if (h) out.push({ app: a, h: { key: h.key, model: v && !refs.has(a.id) ? v.model : await latest(me, a, h), conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } }); }
    return out;
  }
  // whether an intent references @CodeSandbox (a workflow that does: every run of it may run code, whatever set it off)
  const namesBox = async intentId => { const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox]; return !!id && (await mench.links(q, { intent_in: intentId, entity_in: id, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0; };
  // One step, answered in a reply to the intent that set the run off: by the AI app or the version the step names, else the one the workflow names beside @AIWorkflow, else the model the rules
  // choose for this step (by what it is and the AI commands it references). { came: the answer } or { why: in words }.   also: what it is told of the workflow and the steps before it
  async function flowStep(site, me, { run, w, input, step, words, also, refs, except, ids, says, n, may }) {
    const m = await marks(), set = await harnessOf(me, input.id), f = await fields(), b = await budgetOf(me, f, set), keep = await keepOf(input.id, m); if (b.state === 'spent') return { why: await spentSays(b) };
    if (keep === null) return { why: Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeepS4i4m', "This {intent} carries a limit an answer could not keep, so nothing was asked") };
    if (!may()) return { why: manySays() };
    const spaces = await spacesFor(me, w.id), shared = me.viaKey || me.viaLoop ? new Map() : await sharedFor(me, spaces), code = await namesBox(w.id) || await namesBox(input.id), box = code ? { code: true } : {}, own = await leadsOf(me, step.id, shared), leads = own.length ? own : await leadsOf(me, w.id, shared);
    let app = null, h = null, auto = '', policy = set.policy;
    if (leads.length) ({ app, h } = leads[0]);
    else {
      const told = await toldFor(me, input, pub.named(String(input.body || ''), await pub.lookup(q, [input.body], [])).trim(), await guardOf(me, spaces)), s = shapeOf(me, words + '\n' + String(input.body || ''), { tree: null, files: [], thread: 1, through: false, extra: Math.min(told.chars, 60000) + also.length, asks: await askedBy(w.id, step.id) });
      const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(step.hashtag)) : null;
      if (code) s.need.code = true;
      const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
      if (!r || !r.pick) return { why: r && r.capped ? harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '') : harness.noneSays('Auto') };
      app = r.pick.the; h = r.pick.h; policy = r.policy; auto = harness.autoSays(r, s.w, r.pick.name, 0, (await titles([POLICY[r.policy]]))[POLICY[r.policy]]);
    }
    const stopped = await sharedStop(h, f); if (stopped) return { why: stopped };
    const came = await answer(site, me, input, app, h, { m, keep, via: { teamSaid: also, teamIds: ids, flow: says, run, actIntent: step, stepWords: words, stepRefs: refs, stepExcept: except, ...(auto ? { auto } : {}), fallback: set.fallback, policy, ...box } }).catch(e => { log('[ai] a step of the workflow #' + w.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)); return null; });
    return came ? { came } : { why: harness.flowStopSays(n) };
  }

  // A2A agents (apps/5707369.a2aout.js): an intent that names an agent its writer connected is sent to that agent, and what the
  // agent answers is an intent like any answer. No AI app is asked for it, and no token is spent.
  const agentsOut = pms ? require('./5707369.a2aout')({ q, pool, pub, pms, idsOf, log, write: work => write(work), add: (...a) => add(...a), protocol: (...a) => protocol(...a), keepOf: (...a) => keepOf(...a), standsNow: (...a) => standsNow(...a), marks: () => marks(),
    guardOf: (...a) => guardOf(...a), spacesFor: (...a) => spacesFor(...a), failedAt: (...a) => failedAt(...a), mayAsk: me => asked(me.id, HOUR.answers), openBody, told: (...a) => toldAgent(...a) }) : null;
  /* ---------- a ranking: @AIRanking ----------
     Where several models rank the same eight products, one of them goes first and makes the eight entities on Mench: were each to
     do it at the same time, one vacuum would come to be several entities.
     An intent that references @AIRanking is answered in order (apps/5710276.js says what each intent holds). That reference is the one
     thing that asks for a ranking. "This arbitrary assignment of logic is frowned upon within the Mench protocol because
     everything needs to be defined by either a Mench entity or an intent ... every time that special entity is referenced, the
     entity can expect the results to be ranked in a certain way."
       1. one model goes first and lists the things. Each becomes an entity, made once, or is found again;
       2. every model asked ranks those same entities, at once: its answer ends with a line for each, the entity and its place;
       3. the model that went first answers the intent itself with every order in view, the places by average under it.
     Who goes first: the AI app or the model the intent names itself, first in its own order; else the app its writer
     chose as @AIOrchestrator in their @AIHarness profile, when it is one of those asked; else the best scored of the
     models asked. None of it is decided by a model, and each intent of the run says what it took, like any answer.
     Where the model that goes first finds no set of things in the intent, what it wrote is its own answer, and the rest
     answer the intent as any intent is answered: nothing was spent to find out. */
  /* What an answer names, each as the entity it is (apps/7880057.js): { list: [{ handle, name, says }], in its order, about(name): the same of the one an idea
     speaks of }. A name that is no entity keeps its words: somebody, or what an intent only some may read asks about (`make`). `own`: are its own lines
     written? If not, only what its ideas speak of is looked for */
  async function namesOf(site, me, by, plan, { asked, make, never, own }) {
    const same = things ? require('./7880057').same : n => n, told = own ? plan.entities : [], abouts = [...new Set(plan.ideas.map(x => x.about).filter(Boolean))], all = [...told, ...abouts.map(name => ({ name, find: true }))]; if (!all.length) return { list: [], about: () => [] };
    const shut = new Set([...never, ...await noNames()]), got = things ? await write(run => things.settle(run, site, { by: by.id, me, names: all, asked, make, never: shut, fine })).catch(e => { log('[ai] what an answer names was not looked up: ' + String(e && e.message || e).slice(0, 160)); return []; }) : [];
    const line = (x, i) => ({ handle: got[i] ? got[i].handle : '', name: x.name, says: x.says || '' }), list = told.map(line);
    return { list: list.filter((x, i) => !x.handle || list.findIndex(y => y.handle === x.handle) === i), about: name => { if (!name) return []; const i = all.findIndex((x, i) => got[i] && same(x.name) === same(name)); return [{ handle: i < 0 ? '' : got[i].handle, name, says: '' }]; } };
  }
  // The things an intent references already: the entities it names that stand under @RankedThings or are of a kind (@EntityKinds), in its own order.
  // Its writer chose them before publishing (readDraft, draftThings), or wrote their handles. Two or more are the set a
  // ranking of that intent is of: every one of them and no other, so nothing is listed anew and nothing is made.
  async function thingsIn(p) {
    const list = (await idsOf(q, [harness.BORN.things]))[harness.BORN.things];
    if (!list) return [];
    return (await mench.links(q, { with: { u: 'entity_in' }, intent_in: p.id, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links t WHERE t.entity_in = ANY(:x::bigint[]) AND t.entity_out = u.id AND t.entity_type = ANY(:placed) AND t.intent_in IS NULL AND t.intent_out IS NULL)', by: 'u.id, u.handle, u.name', given: { x: [list, ...(things ? (await things.kinds()).filter(k => !k.hand).map(k => k.id) : [])], placed: PLACED } }, 'u.id, u.handle, u.name, min(l.num) AS at', '4 NULLS LAST, u.id', ranking.MOST.things * 2)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle }));
  }
  // What an AI model's words do not reference by a name: what changes what the site does with an intent, and the entities that say who is asked (@AllAIAgents, @AIRanking and the like). `fine`: the AI models themselves, which they may
  const noNames = async () => new Set([...await settings(), ...(await apps()).filter(a => !a.service).map(a => a.id)]);
  const fine = async ids => { const all = await apps(), own = new Set(all.filter(a => a.service).map(a => a.id)); return new Set([...ids.filter(id => own.has(N(id))), ...(await writersOf(ids, all)).map(w => w.id)]); };
  // The things of a list, each as an entity: found again, or made (apps/7880057.js), written by the model that listed it. Somebody the intent
  // references itself may be ranked too. Under the writer lock, so two lists written at the same moment never make the same thing twice.
  async function thingsMade(site, me, by, p, list) {
    const at = await idsOf(q, [harness.BORN.things]), under = at[harness.BORN.things];
    if (!under || !things) return null;
    // (`p` is null for an intent still being written, read before it is published: nothing is referenced by an intent yet)
    const never = new Set([...await noNames(), N(me.id)]), names = list.map(t => ({ name: t.name, handle: t.handle, is: t.about }));
    return write(async run => {
      const got = await things.settle(run, site, { by: by.id, me, names, asked: p ? [N(p.id)] : [], never, fine, people: 'named', under }), out = [];
      if (got.full) throw new Say(Sx('SayThatIsALotOfNewThingsToRankInOneHourTryAgain2d7n', "That is a lot of new things to rank in one hour. Try again a little later"));
      got.forEach((u, i) => { if (u && !out.some(x => x.id === u.id)) out.push({ ...u, facts: list[i].facts }); });
      const made = out.filter(x => x.made).length; return { things: out, made, found: out.length - made };
    });
  }
  // The table of a ranking, read from Mench (apps/5710276.js). For an intent: the list among its replies (the newest reply that
  // references @RankedThings), the things it lists (the entities it references between @RankedThings and @AIRanking, each
  // with the rest of its line), and every later reply that gives two or more of those things a place: a column each,
  // the newest of each writer, a person's as much as a model's. Only the replies this reader may open. Null where the
  // intent has no list.
  // the two entities a ranking is read by, found by the handles they were born with
  async function rankIds() {
    const at = await idsOf(q, [harness.BORN.things, harness.BORN.rank]);
    return at[harness.BORN.things] && at[harness.BORN.rank] ? { things: at[harness.BORN.things], rank: at[harness.BORN.rank] } : null;
  }
  async function rankingOf(me, intentId) {
    const ids = await rankIds();
    if (!ids) return null;
    const mine = me ? me.id : 0;
    const [has] = await q(`SELECT 1 AS n FROM mench.active_links l JOIN mench.active_links k ON k.intent_in = l.intent_in AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL
      WHERE l.intent_out = $1 AND l.entity_type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL LIMIT 1`, [intentId, REPLY, ids.things]);
    if (!has) return null;
    const replies = await q(`SELECT a.id, a.hashtag, a.entity_creator AS creator, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.active_links l JOIN mench.active_intents a ON a.id = l.intent_in JOIN mench.active_entities u ON u.id = a.entity_creator
      WHERE l.intent_out = $1 AND l.entity_type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL
        AND ((${OPEN.replace('$L', '$3').replace(/p\.id/g, 'a.id')}) OR a.entity_creator = $4 OR ${GRANTED('a', '$4', mine)})
      ORDER BY a.id`, [intentId, REPLY, LIMITS, mine]);
    if (!replies.length) return null;
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id);
    const refs = await mench.links(q, { intent_in: replies.map(r => r.id), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: kinds }, 'l.intent_in, l.entity_in, l.value', `l.intent_in, ${listOrder.LEADS('l')}`);
    const of = id => refs.filter(r => N(r.intent_in) === N(id)), lists = replies.filter(r => of(r.id).some(x => N(x.entity_in) === ids.things));
    const L = lists[lists.length - 1];
    if (!L) return null;
    const lr = of(L.id), from = lr.findIndex(x => N(x.entity_in) === ids.things), to = lr.findIndex((x, i) => i > from && N(x.entity_in) === ids.rank);
    if (to <= from) return null;                             // a list is closed by @AIRanking: without it, where the things end cannot be told
    const facts = new Map();
    for (const x of lr.slice(from + 1, to)) if (!facts.has(N(x.entity_in))) facts.set(N(x.entity_in), String(x.value || ''));
    if (facts.size < 2) return null;
    const entities = new Map((await mench.entities(q, { id: [...facts.keys()] }, `id, handle, name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), u]));
    const things = [...facts.keys()].filter(id => entities.has(id)).map(id => { const u = entities.get(id); return { id, handle: u.handle, name: u.name || u.handle, cover: u.cover, facts: facts.get(id) }; });
    const who = r => ({ id: N(r.id), hashtag: r.hashtag, by: N(r.creator), handle: r.handle, name: r.name || r.handle, cover: r.cover });
    const cols = new Map();
    let sum = null;
    for (const r of replies) {
      if (N(r.id) <= N(L.id)) continue;
      const ranks = new Map(), mine$ = of(r.id);
      for (const x of mine$) { const n = ranking.placeOf(x.value); if (n !== null && facts.has(N(x.entity_in))) ranks.set(N(x.entity_in), n); }      // the last line an intent gives a thing is its place
      if (ranks.size > 1) { cols.delete(N(r.creator)); cols.set(N(r.creator), { ...who(r), ranks }); }
      else if (N(r.creator) === N(L.creator) && mine$.some(x => N(x.entity_in) === ids.rank) && mine$.filter(x => facts.has(N(x.entity_in))).length > 1) sum = who(r);
    }
    const columns = [...cols.values()].sort((a, b) => a.id - b.id);
    return { intent: N(intentId), list: who(L), sum, columns, things: ranking.tableOf(things, columns) };
  }
  // The same, as a page is given it. An intent that is part of a ranking (the list, an order, the sum-up) shows the table of
  // the intent it answers, and says which intent that is.
  async function rankingFor(me, intentId) {
    let t = await rankingOf(me, intentId), of = '';
    if (!t) {
      const ids = await rankIds();
      if (!ids) return null;
      const [up] = await mench.links(q, { with: { p: 'intent_out' }, intent_in: intentId, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = :intentId AND k.entity_in = ANY(:x::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { intentId, x: [ids.things, ids.rank] } }, 'p.id, p.hashtag', 'l.id', 1);
      t = up ? await rankingOf(me, up.id) : null;
      if (!t || ![t.list.id, ...(t.sum ? [t.sum.id] : []), ...t.columns.map(c => c.id)].includes(N(intentId))) return null;
      of = up.hashtag;
    }
    const one = c => ({ hashtag: c.hashtag, handle: c.handle, name: c.name, cover: c.cover, ...(c.id === N(intentId) ? { here: true } : {}) });
    return { ...(of ? { of } : {}), list: one(t.list), ...(t.sum ? { sum: one(t.sum) } : {}), columns: t.columns.map(one),
      things: t.things.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, facts: x.facts, ranks: x.ranks, count: x.count, mean: x.mean === null ? null : ranking.meanSays(x.mean), place: x.place })) };
  }
  // who goes first: { r: the one of those asked, why: 'only' | 'named' | 'chosen' | 'best', next: the rest of those asked, best scored first }
  // (the scores are those All Models adds up from Mench; of equals, and where nothing is scored, the first asked comes first)
  async function rankLead(me, f, ready, firstNamed, set, shared) {
    if (ready.length === 1) return { r: ready[0], why: 'only', next: [] };
    const cands = await candidates(me, f, new Set(), shared).catch(() => []), scoreOf = r => { const c = cands.find(x => x.app === r.app.id && x.h.model === r.h.model); return c && c.score !== null && c.score !== undefined ? N(c.score) : -1; };
    const byScore = ready.map((r, i) => ({ r, s: scoreOf(r), i })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.r), chosen = set.lead ? ready.find(x => x.app.id === set.lead) : null;
    const r = firstNamed || chosen || byScore[0];
    return { r, why: firstNamed ? 'named' : chosen ? 'chosen' : 'best', next: byScore.filter(x => x !== r) };
  }
  async function rankRun(site, me, p, { m, keep, set, f, ready, firstNamed, tree, together, shared, turn = turnOf(me) }) {
    const lead = await rankLead(me, f, ready, firstNamed, set, shared);
    const field = lead.why === 'chosen' ? (await titles([harness.BORN.lead]))[harness.BORN.lead] || '' : '';
    // whether one of those asked may be: the intent's turn in the hour (one for the whole ranking), and a shared key's own
    // budgets. A model that is not asked is said so, once, where its member looks: nobody is passed over without a word
    const told = new Set();
    const may = async r => {
      if (!turn()) { if (!told.has(r)) { told.add(r); last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: manySays() }); } return false; }
      const no = await sharedStop(r.h, f); if (!no) return true;
      if (!told.has(r)) { told.add(r); last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: no, budget: true }); await failedAt(site, me, p.id, r.app.id, r.h.model, harness.BORN.spent); }
      return false;
    };
    const ask = (r, via, t = tree) => answer(site, me, p, r.app, r.h, { m, keep, tree: t, via: { ...(r.via || {}), ...via, fallback: false, policy: r.policy || set.policy, together } })
      .catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: Sx('SayTheAnswerCouldNotBeWritten', "The answer could not be written") }); log('[ai] a ranking of #' + p.hashtag + ': @' + r.app.handle + ' did not answer: ' + String(e && e.message || e).slice(0, 200)); return null; });
    // 1. the list: one model reads the intent and names the things, each an entity. Where the one that goes first does not
    //    answer (its credit, its key, its service), the next best scored of those asked goes first in its place
    const down = new Set(), chosen = await thingsIn(p).catch(() => []), given = chosen.length > 1 ? chosen : null;
    const thing = t => '@' + t.handle + ' (' + t.name + ')' + (t.facts ? ': ' + t.facts : '');
    const givenSaid = given ? { teamSaid: skill.both('GatherTheFactsToRankBy', { things: given.map(t => '@' + t.handle + ' (' + t.name + ')').join('\n') }).text } : {};
    let list = null, first = null;
    for (const r of [lead.r, ...lead.next]) {
      if (!(await may(r))) continue;
      first = r;
      list = await ask(r, { rank: { step: 'list', why: r === lead.r ? lead.why : 'next', asked: ready.length, field, given }, ...givenSaid });
      if (list) break;
      down.add(r);
    }
    const things = list && list.things && list.things.length > 1 ? list.things : null, up = ready.filter(r => !down.has(r));
    if (!things) {      // nothing to rank, and what it wrote is its own answer; or nobody answered. The rest answer the intent as any intent is answered
      await Promise.all(up.filter(r => r !== first).map(async r => { if (await may(r)) await ask(r, {}); }));
      log('[ai] #' + p.hashtag + ' was asked as a ranking and ' + (list ? 'holds no set of things to rank' : 'none of the models asked listed its things') + ': answered as any intent, for member ' + me.id);
      return;
    }
    // 2. every model asked ranks the same things, at once
    const said = skill.both('RankTheSameThings', { list: list.hashtag, things: things.map(thing).join('\n') }).text;
    await Promise.all(up.map(async r => { if (await may(r)) await ask(r, { rank: { step: 'rank', things, list: list.hashtag }, teamSaid: said, teamIds: [N(list.id)] }); }));
    // 3. the sum-up: the model that listed answers the intent itself, with every order in view. With one order or none there is nothing to sum up
    const t = await rankingOf(me, p.id).catch(() => null);
    if (!t || t.columns.length < 2) { log('[ai] the ranking of #' + p.hashtag + ' has ' + (t ? t.columns.length : 0) + ' orders: nothing to sum up, for member ' + me.id); return; }
    const bodies = new Map((await mench.intents(q, { id: t.columns.map(c => c.id) }, 'id, body')).map(r => [N(r.id), String(r.body || '')]));
    const names = await pub.lookup(q, [...bodies.values()], []);
    const wordsOf = id => pub.named(bodies.get(id) || '', names).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2500);      // its words, without the lines that reference
    const sums = skill.both('SumUpEveryRanking', { orders: t.columns.length, count: t.things.length, list: list.hashtag,
      things: t.things.map(x => ({ place: x.place, handle: x.handle, name: x.name, facts: x.facts, mean: x.mean === null ? '' : ranking.meanSays(x.mean), ranks: t.columns.map((c, i) => x.ranks[i] === null ? '' : c.name + ' ' + x.ranks[i]).filter(Boolean).join(', ') })),
      said: t.columns.map(c => ({ by: c.name, intent: c.hashtag, words: wordsOf(c.id) })) }).text;
    if (await may(first)) await ask(first, { rank: { step: 'sum', table: t, list: list.hashtag }, teamSaid: sums, teamIds: [N(list.id), ...t.columns.map(c => c.id)] }, null);
    log('[ai] the ranking of #' + p.hashtag + ': ' + things.length + ' things listed in #' + list.hashtag + ', ' + t.columns.length + ' of ' + ready.length + ' models gave an order, for member ' + me.id);
  }
  return { sharedStop, teamParts, teamRun, flowStep, namesBox, agentsOut, namesOf, noNames, thingsMade, rankingOf, rankingFor, rankRun };
};
Object.assign(module.exports, { sized, RANK_RULE });
