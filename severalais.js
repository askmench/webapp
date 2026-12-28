// Several AI models at one intent: a team (@AITeam), a workflow (@AIWorkflow), a ranking (@AIRanking). What Mench is, in full: https://mench.com/about
'use strict';
/* Each is a run: more than one answer, asked in turn or at once, and what comes of them together. One answer is ai.js's, and is asked for here as anybody asks for it
   (answer). The rules of a ranking, which read no ledger, are rank.js. */
const mench = require('./ledger');
const Sx = require('./say');
const ledgerOrder = require('./ledgerorder');
const { idsOf } = require('./born'), harness = require('./harness'), ranking = require('./rank'), route = require('./apps/5705432');
const { BILLED, ASKS } = require('./tally'), { ALLOWS } = require('./aimakers'), { INCLUDE, PIN_ENTITY, NEXT, REPLY } = require('./ids');
const HOUR = require('./numbers')({ answers: 'AIAnswersAnHour' }), PLACED = [INCLUDE, PIN_ENTITY], MENTION_KIND = 'mentions', N = Number;
const skill = require('./skills').reads({
  ListTheThingsToRank: { may: 'others, asked, most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"', '"title"', '"summary"'] },
  GatherTheFactsToRankBy: { needs: 'things', may: 'others, asked, count, facts length', holds: ['"things"', '"handle"', '"facts"', '"ranked"'], both: true },
  RankTheSameThings: { needs: 'things', may: 'list', holds: ['"ranks"'], both: true },
  SumUpEveryRanking: { may: 'orders, count, list', lists: { things: 'handle, place?, name?, facts?, mean?, ranks', said: 'by, intent?, words' }, both: true },
  DrawATeamsAnswersTogether: { lists: { parts: 'n?, part, title?, by, answer, words' }, may: 'missing, total' },
  DoOneStepOfAWorkflow: { needs: 'words', may: 'workflow, title, member, total, n, step', lists: { done: 'n?, step?, title?, by?, answer, words' } }
});
// A ranking (rank.js): what the model that goes first, each model that ranks, and the one that sums up are told beyond the rules of every answer
const sized = () => ({ 'most things': ranking.MOST.things, 'name length': ranking.MOST.name, 'facts length': ranking.MOST.facts });
const RANK_RULE = {
  // (where the writer chose the things before publishing, the intent references them already: they are the set, and the model that goes first only says what the intent tells of each)
  list: r => r.given ? skill.both('GatherTheFactsToRankBy', { ...sized(), asked: r.asked, others: r.asked > 1, count: r.given.length }).system : skill('ListTheThingsToRank', { ...sized(), asked: r.asked, others: r.asked > 1 }),
  rank: () => skill.both('RankTheSameThings', {}).system, sum: () => skill.both('SumUpEveryRanking', {}).system };
module.exports = ({ q, readers, openBody, pub, filesOf, log, pms, pool, things, settings, OPEN, GRANTED, LIMITS, budgetOf, harnessOf, turnOf, guardOf, treeOf, toldFor, shapeOf,
  askedBy, picksOf, candidates, keepOf, failedAt, titles, POLICY, answer, last, apps, held, latest, manySays, write, add, protocol, standsNow, marks,
  spacesFor, asked, writersOf }) => {
  const { Say } = pub;
  // A key shared with a space answers only while two budgets hold: its owner's own (everything their keys pay for) and
  // the space's (everything billed to it), each read from that entity's @AIHarness profile. '' when it may answer, else what to say.
  async function sharedStop(h, f) {
    if (!h || !h.shared) return '';
    const { owner, space } = h.shared;
    const bo = await budgetOf(owner, f, await harnessOf(owner)), bw = await budgetOf(space, f, await harnessOf(space), false, [BILLED]);
    if (bw.state === 'spent') return harness.sharedSpentSays(space.name, bw);
    if (bo.state === 'spent') return harness.sharedOwnerSays(space.name);
    return '';
  }

  /* ---------- a team: @AITeam ----------
     An intent that references @AITeam and leads to other intents is worked on by a team. Each intent it leads to is a part,
     answered in a reply by the model the rules choose for that part (apps/5705432.js, by the member's own choice of routing and
     their budget for one answer): a light part goes to a low cost model, a heavy one to a strong one. Then the intent
     itself is answered with every part's answer in view: by the AI app the intent names beside @AITeam, or the model the
     rules choose. Nothing is asked of a model to split the work or to choose who does what: the parts are the intents the
     member's intent leads to, and the choosing is the router's. Every answer says what it took and that it is a team's,
     on its own intent, so the whole run is read back from the ledger like any other. */
  // the parts of an intent: the intents it leads to that everybody who reads the answer may read, in its order (to: the intent the answer goes to, where a reply set a workflow off)
  async function teamParts(me, p, to = p) {
    const rows = await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id, p.hashtag, p.body, p.creator', ledgerOrder.LEADS('l'), 60), may = await readers.tells(await readers.everyone({ id: to.id }), [p.id, ...rows.map(r => r.id)]);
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
      const [a] = await mench.links(q, { with: { p: 'intent_in', u: 'p.creator', c: 'p.id' }, intent_out: part.id, type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'c.time': { from: new Date(began - 2000) }, if: 'EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))', given: { me: me.id, asks: ASKS } }, 'p.id, p.hashtag, p.body, p.creator, u.handle, u.name', 'p.id + 0 DESC', 1);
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

  /* ---------- a workflow: @AIWorkflow ----------
     An intent that references @AIWorkflow and leads to other intents is a workflow: the intents it leads to are its steps.
     A run does them in order. Each step is answered in a reply to the intent that set the run off (the workflow itself,
     or a reply its writer wrote to it: on the site, or through the API, which is how something outside Mench calls
     it), with the answers of the steps before it in view. A step is answered by the AI app the workflow names beside
     @AIWorkflow, or the model the rules choose for that step. It ends at the first step that is not answered.
     What sets one off: publishing it; its @Loops schedule, as any loop; and every reply of its writer to it. Nothing
     is asked of a model to decide what a run does: the steps are intents, their order is the ledger's. A step that names a
     connection of its member reads through it, and proposes changes for approval, only in a run a person started
     signed in on the site: never in one a loop, an agent or an API key set off (as for every answer).
     Each run is a link of the hidden type @WorkflowRun at the workflow: the member at the intent, its number the minute
     it began, its value what set it off and how far it came. */
  // the workflow an intent replies to, when both are this member's: { id, hashtag, body, creator } or null
  async function flowAbove(me, intentId, flowId) {
    const [w] = await mench.links(q, { with: { p: 'intent_out' }, intent_in: intentId, type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.creator': me.id, if: `EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = :flowId AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { flowId } }, 'p.id, p.hashtag, p.body, p.creator', 'l.id', 1);
    if (!w) return null;
    const body = await openBody({ id: w.id, body: w.body, creator: w.creator }, me);
    return body === null || body === undefined ? null : { id: N(w.id), hashtag: w.hashtag, body: String(body), creator: N(w.creator) };
  }
  // the AI apps an intent names that this member can ask, each with the model that answers for them: [{ app, h }]
  async function leadsOf(me, intentId, shared) {
    const all = await apps(), refs = new Set((await mench.links(q, { intent_in: intentId, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in')).map(r => N(r.entity_in))), out = [];
    for (const a of all) { if (!a.service || !refs.has(a.id)) continue; const h = (shared && shared.get(a.id)) || await held(q, me, a.id); if (h) out.push({ app: a, h: { key: h.key, model: await latest(me, a, h), conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) } }); }
    return out;
  }
  const flowing = new Set();                                 // the runs under way: one intent sets off one run at a time
  // whether an intent references @CodeSandbox (a workflow that does: every run of it may run code, whatever set it off)
  const namesBox = async intentId => { const id = (await idsOf(q, [harness.BORN.sandbox]))[harness.BORN.sandbox]; return !!id && (await mench.links(q, { intent_in: intentId, entity_in: id, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0; };
  async function flowRun(site, me, w, input, { m, set, f, steps, flowApp, spaces = [], shared = null, code = false, may = turnOf(me) }) {
    const key = me.id + ':' + input.id; if (flowing.has(key)) return; flowing.add(key);
    const box = () => (code ? { code: true } : {});
    const minute = Math.floor(Date.now() / 60000), total = steps.length, own = input.id === w.id, done = [];
    let why = '';
    try {
      const g = await guardOf(me, spaces), keep = await keepOf(input.id, m), leads = await leadsOf(me, w.id, shared);
      if (keep === null) { why = Sx('SayThisIntentCarriesALimitAnAnswerCouldNotKeepS4i4m', "This {intent} carries a limit an answer could not keep, so nothing was asked"); return; }
      const names = await pub.lookup(q, [w.body, ...steps.map(x => x.body)], []), wTitle = (pub.named(String(w.body || ''), names).split('\n').find(l => l.trim()) || '').slice(0, 140);
      for (const [i, step] of steps.entries()) {
        if (!may()) { why = manySays(); break; }
        const words = pub.named(String(step.body || ''), names).trim(), title = (words.split('\n').find(l => l.trim()) || '').slice(0, 140), began = Date.now();
        // what this step is told: the workflow, its own words, and what the steps before it came to
        const also = skill('DoOneStepOfAWorkflow', { workflow: w.hashtag, title: wTitle, member: me.handle, total, n: i + 1, step: step.hashtag, words: words.slice(0, 6000), done: done.map(d => ({ n: d.n, step: d.step.hashtag, title: d.title, by: d.by, answer: d.hashtag, words: d.words })) });
        // who answers it: the app the workflow names, or the model the rules choose for this step (by what it is and the AI commands it references)
        let app = null, h = null, auto = '', policy = set.policy;
        if (leads.length) ({ app, h } = leads[0]);
        else {
          const told = await toldFor(me, input, pub.named(String(input.body || ''), await pub.lookup(q, [input.body], [])).trim(), g), s = shapeOf(me, words + '\n' + String(input.body || ''), { tree: null, files: [], thread: 1, through: false, extra: Math.min(told.chars, 60000) + also.length, asks: await askedBy(w.id, step.id) });
          const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(step.hashtag)) : null;
          if (code) s.need.code = true;
          const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
          if (!r || !r.pick) { if (r && r.capped) await failedAt(site, me, input.id, flowApp.id, '', harness.BORN.answerCap); why = harness.flowStopSays(i + 1); break; }
          app = r.pick.the; h = r.pick.h; policy = r.policy; auto = harness.autoSays(r, s.w, r.pick.name, 0, (await titles([POLICY[r.policy]]))[POLICY[r.policy]]);
        }
        if (await sharedStop(h, f)) { await failedAt(site, me, input.id, app.id, h.model, harness.BORN.spent); why = harness.flowStopSays(i + 1); break; }
        await answer(site, me, input, app, h, { m, keep, via: { teamSaid: also, teamIds: done.map(d => d.id), flow: harness.flowStepSays(i + 1, total, title, '#' + w.hashtag), actIntent: step, ...(auto ? { auto } : {}), fallback: set.fallback, policy, ...box(app) } })
          .catch(e => log('[ai] step ' + (i + 1) + ' of the workflow #' + w.hashtag + ' was not answered: ' + String(e && e.message || e).slice(0, 160)));
        // what it came to: the newest answer an AI wrote to the intent that set the run off, for this member, since this step began
        const [a] = await mench.links(q, { with: { p: 'intent_in', u: 'p.creator', c: 'p.id' }, intent_out: input.id, type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'c.time': { from: new Date(began - 2000) }, if: 'EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks))', given: { me: me.id, asks: ASKS } }, 'p.id, p.hashtag, p.body, u.handle', 'p.id + 0 DESC', 1);
        if (!a) { why = harness.flowStopSays(i + 1); break; }
        const an = await pub.lookup(q, [a.body], []), text = pub.named(String(a.body || ''), an).split('\n').filter(l => !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?:[ \t]|$)/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
        done.push({ n: i + 1, step, id: N(a.id), hashtag: a.hashtag, by: a.handle, title, words: text.slice(0, 3500) });
      }
    } catch (e) { why = why || Sx('SayItCouldNotBeRun0nh6', "it could not be run"); log('[ai] the workflow #' + w.hashtag + ' failed for member ' + me.id + ': ' + String(e && e.message || e).slice(0, 200)); }
    finally {
      flowing.delete(key);
      const type = (await idsOf(q, [harness.BORN.flowRun]).catch(() => ({})))[harness.BORN.flowRun], says = harness.flowRunSays('#' + input.hashtag, own, done.length, total, why);
      if (type) await mench.write(q, site.id, me.id, type, { entity_in: me.id, intent_out: w.id, num: minute, value: says }).catch(e => log('[ai] a run of the workflow #' + w.hashtag + ' was not noted: ' + String(e && e.message).slice(0, 120)));
      last.set(me.id + ':' + flowApp.id, done.length === total ? { ok: true, at: Date.now(), intent: input.hashtag } : { ok: false, at: Date.now(), error: says });
      log('[ai] the workflow #' + w.hashtag + ' ran for member ' + me.id + (own ? '' : ', set off by #' + input.hashtag) + ': ' + done.length + ' of ' + total + ' steps answered');
    }
  }
  // A workflow as its page says it: how many steps, and for its writer its latest runs: { steps, runs: [{ at, says }] } or null when the intent is none
  async function flowOf(me, intentId) {
    const B = harness.BORN, at = await idsOf(q, [B.flow, B.flowRun]); if (!at[B.flow]) return null;
    const [is] = await mench.intents(q, { id: intentId, if: `EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = p.id AND k.entity_in = :x AND k.entity_out IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') = '')`, given: { x: at[B.flow] } }, `p.creator, (SELECT count(*)::int FROM mench.links n WHERE n.intent_in = p.id AND n.type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL) AS steps`);
    if (!is || !is.steps) return null;
    const mine = !!me && N(is.creator) === me.id;
    const runs = mine && at[B.flowRun] ? (await mench.links(q, { with: { c: 'id' }, type: at[B.flowRun], intent_out: intentId, entity_in: me.id }, 'l.value, c.time', 'l.id DESC', 5)).map(r => ({ at: r.time, says: String(r.value || '') })) : [];
    return { steps: Math.min(N(is.steps), ALLOWS.parts), mine, runs };
  }

  // A2A agents (apps/5707369.a2aout.js): an intent that names an agent its writer connected is sent to that agent, and what the
  // agent answers is an intent like any answer. No AI app is asked for it, and no token is spent.
  const agentsOut = pms ? require('./apps/5707369.a2aout')({ q, pool, pub, pms, idsOf, log, write: work => write(work), add: (...a) => add(...a), protocol: (...a) => protocol(...a), keepOf: (...a) => keepOf(...a), standsNow: (...a) => standsNow(...a), marks: () => marks(),
    guardOf: (...a) => guardOf(...a), spacesFor: (...a) => spacesFor(...a), failedAt: (...a) => failedAt(...a), mayAsk: me => asked(me.id, HOUR.answers), openBody }) : null;
  /* ---------- a ranking: @AIRanking ----------
     "Because all these different models are trying to rank the same eight products, one of them would first go and
     create these eight products on the Mench chain as entities... What we don't want to happen is that they each go and,
     at the same time, create different entities for the same vacuum."
     An intent that references @AIRanking is answered in order (rank.js says what each intent holds). That reference is the one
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
  /* What an answer names, each as the entity it is (things.js): { list: [{ handle, name, says }], in its order, about(name): the same of the one an idea
     speaks of }. A name that is no entity keeps its words: somebody, or what an intent only some may read asks about (`make`). `own`: are its own lines
     written? If not, only what its ideas speak of is looked for */
  async function namesOf(site, me, by, plan, { asked, make, never, own }) {
    const same = things ? require('./things').same : n => n, told = own ? plan.entities : [], abouts = [...new Set(plan.ideas.map(x => x.about).filter(Boolean))], all = [...told, ...abouts.map(name => ({ name, find: true }))]; if (!all.length) return { list: [], about: () => [] };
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
    return (await mench.links(q, { with: { u: 'entity_in' }, intent_in: p.id, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.links t WHERE t.entity_in = ANY(:x::bigint[]) AND t.entity_out = u.id AND t.type = ANY(:placed) AND t.intent_in IS NULL AND t.intent_out IS NULL)', by: 'u.id, u.handle, u.name', given: { x: [list, ...(things ? (await things.kinds()).filter(k => !k.hand).map(k => k.id) : [])], placed: PLACED } }, 'u.id, u.handle, u.name, min(l.num) AS at', '4 NULLS LAST, u.id', ranking.MOST.things * 2)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle }));
  }
  // What an AI model's words do not reference by a name: what changes what the site does with an intent, and the entities that say who is asked (@AllAIAgents, @AIRanking and the like). `fine`: the AI models themselves, which they may
  const noNames = async () => new Set([...await settings(), ...(await apps()).filter(a => !a.service).map(a => a.id)]);
  const fine = async ids => { const all = await apps(), own = new Set(all.filter(a => a.service).map(a => a.id)); return new Set([...ids.filter(id => own.has(N(id))), ...(await writersOf(ids, all)).map(w => w.id)]); };
  // The things of a list, each as an entity: found again, or made (things.js), written by the model that listed it. Somebody the intent
  // references itself may be ranked too. Under the ledger's writer lock, so two lists written at the same moment never make the same thing twice.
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
  // The table of a ranking, read from the ledger (rank.js). For an intent: the list among its replies (the newest reply that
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
    const [has] = await q(`SELECT 1 AS n FROM mench.links l JOIN mench.links k ON k.intent_in = l.intent_in AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL
      WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL LIMIT 1`, [intentId, REPLY, ids.things]);
    if (!has) return null;
    const replies = await q(`SELECT a.id, a.hashtag, a.creator, u.handle, u.name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.intents a ON a.id = l.intent_in JOIN mench.entities u ON u.id = a.creator
      WHERE l.intent_out = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL
        AND ((${OPEN.replace('$L', '$3').replace(/p\.id/g, 'a.id')}) OR a.creator = $4 OR ${GRANTED('a', '$4')})
      ORDER BY a.id`, [intentId, REPLY, LIMITS, mine]);
    if (!replies.length) return null;
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id);
    const refs = await mench.links(q, { intent_in: replies.map(r => r.id), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, type: kinds }, 'l.intent_in, l.entity_in, l.value', `l.intent_in, ${ledgerOrder.LEADS('l')}`);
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
      const [up] = await mench.links(q, { with: { p: 'intent_out' }, intent_in: intentId, type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.links k WHERE k.intent_in = :intentId AND k.entity_in = ANY(:x::bigint[]) AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { intentId, x: [ids.things, ids.rank] } }, 'p.id, p.hashtag', 'l.id', 1);
      t = up ? await rankingOf(me, up.id) : null;
      if (!t || ![t.list.id, ...(t.sum ? [t.sum.id] : []), ...t.columns.map(c => c.id)].includes(N(intentId))) return null;
      of = up.hashtag;
    }
    const one = c => ({ hashtag: c.hashtag, handle: c.handle, name: c.name, cover: c.cover, ...(c.id === N(intentId) ? { here: true } : {}) });
    return { ...(of ? { of } : {}), list: one(t.list), ...(t.sum ? { sum: one(t.sum) } : {}), columns: t.columns.map(one),
      things: t.things.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, facts: x.facts, ranks: x.ranks, count: x.count, mean: x.mean === null ? null : ranking.meanSays(x.mean), place: x.place })) };
  }
  // who goes first: { r: the one of those asked, why: 'only' | 'named' | 'chosen' | 'best', next: the rest of those asked, best scored first }
  // (the scores are those All Models adds up from the ledger; of equals, and where nothing is scored, the first asked comes first)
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
  return { sharedStop, teamParts, teamRun, flowAbove, namesBox, flowRun, flowOf, agentsOut, namesOf, noNames, thingsMade, rankingOf, rankingFor, rankRun };
};
Object.assign(module.exports, { sized, RANK_RULE });
