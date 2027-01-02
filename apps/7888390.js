// @ts-check
// A job: work an AI model plans, its member says yes to, and it does step by step. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @AIJob is answered with a plan and nothing else: an answer like any other, whose ideas are the steps (what the model is told of that is the command's own
   skill, #PlanTheStepsBeforeDoingAny). It references @AIJob and replies to an intent of its member, and by that it is known as a plan. Nothing more is spent until they press Start,
   with the most the whole may cost.

   On Mench a job is what is there already, and one link:
     the plan         the answer, and the steps are the intents it leads to, in their order: whoever changes those changes the job
     a step           is done once an answer stands under it, written for this member. That answer says of itself which step it is, and what it took
     the last answer  replies to the question, as the plan does, and to the plan: by that it is known as what came of the job, and not as one more plan
     how it stands    the plan stands for its member on the list of the state (listed.js): waiting, under way, done, or called off. The number is the minute it began, the value the most it
                      may cost in US dollars. On none of them: the plan waits for a yes
     why it waits     the plan stands on @WhyAJobWaits too, and the value says it, for as long as it does
     what they say    what its member writes under the plan is told to every step that follows, and asks no model of its own until the job is done
   So a server that stops in the middle loses nothing but the step it was on, and leaves the job as it stands: under way. The next one reads where the job stands and goes on (`due`), and one server at a time runs a job (apps/6172865.claims.js).

   A step is told the conversation it stands in (the question, the plan), what came of the steps before it and what its member said since. It may look things up, read through the
   connections the question names, and propose changes there, which wait for a yes like any. Before each step what the job has cost is added up from Mench: where the next one may
   go past the limit, the job waits for a word. Once every step is done, the model that planned it answers the question from all of them. */
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const failures = require('./5706136');
const listOrder = require('../listorder');
const { NEXT, REPLY, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, MOST = require('../numbers')({ steps: 'StepsOfAJob', dollars: 'DollarsAJobStopsAt', days: ['DaysAPlanWaits', 86400000], words: 'CharactersOfAStepToldToTheNext' });
const skill = require('../skills').reads({
  DoOneStepOfAJob: { needs: 'plan, member, n, total', lists: { done: 'n, step, title, answer, words', said: 'words' } },
  AnswerOnceEveryStepIsDone: { needs: 'plan, member, total', lists: { done: 'n, step, title, answer, words', said: 'words' } } });
const BORN = { job: 'aijob', waits: 'atworkstateswaitsforyou', now: 'atworkstatesunderway', done: 'atworkstatesdone', closed: 'aijobleft', was: 'cancelled', failed: 'failedanswer', step: 'steptotake', why: 'whyajobwaits' };

/* ---------- pure ---------- */
/** the value of a job's link: { limit, why }, `why` where one from before says it there too @param {any} v */
const valueOf = v => { const m = /^(\d+(?:\.\d+)?)(?:\s+([\s\S]+))?$/.exec(String(v || '').trim()); return { limit: m ? N(m[1]) : 0, why: m && m[2] ? m[2] : '' }; };
/** What the next step is taken to cost: as much as the dearest so far, or, before the first, twice what the plan took @param {number[]} costs @param {number} plan */
const nextCost = (costs, plan) => (costs.length ? Math.max(...costs) : plan * 2);
/** an amount, never said smaller than it is @param {number} v */
const money = v => '$' + (Math.ceil(v * 100 - 1e-6) / 100).toFixed(2);
/** the most a job is offered to cost, before its member says otherwise @param {number} plan @param {number} steps */
const offer = (plan, steps) => Math.max(MOST.dollars, Math.ceil(plan * 3 * (steps + 1)));

/** @param {any} at what apps/3467924.js hands over: its own way to ask a model, and to read what it wrote */
module.exports = ({ q, write, add, idsOf, pub, Say, Refuse, claims = null, tell = null, log = () => {}, answer, answeredFor, ASKS, apps, writersOf, heldFor, keepOf, marks, openBody, fields, titleOf, harnessOf, wordsOf, agentFor, halted = () => false }) => {
  const going = new Map();                                   // the jobs this server runs: plan → { step: the intent it is on, stop: told to end after it }
  const at = async () => { const ids = await idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h]) || 0])); };
  const none = () => new Say(Sx('SayThatIsNoPlanOfYours', "That is no plan of yours"));
  const mine = me => { if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };

  const ONE = (/** @type {string} */ l) => `${l}.entity_in IS NULL AND ${l}.entity_out IS NULL`;      // a link between two intents
  // the intent x is a plan of this member's: it references @AIJob and replies to an intent of theirs, and to nobody else's (what came of a job replies to the plan too, and what came of a step to that step)
  const PLAN = (/** @type {string} */ x, /** @type {any} */ t, /** @type {any} */ me) => `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = ${x}.id AND k.entity_in = ${N(t.job)} AND k.entity_out IS NULL AND k.intent_out IS NULL)
      AND EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_intents o ON o.id = r.intent_out WHERE r.intent_in = ${x}.id AND r.entity_type = ${REPLY} AND ${ONE('r')} HAVING bool_and(o.entity_creator = ${N(me.id)}))`;
  // (a job that was left stands on a list of its own. Those left before it had one stand on the list of cancelled tasks still, and are read there: `was`)
  const states = (/** @type {any} */ t) => [t.waits, t.now, t.done, t.closed, t.was].filter(Boolean);
  const STANDS = (/** @type {any} */ t, /** @type {any} */ me, /** @type {string} */ plan) => `SELECT l.id, l.entity_out, l.num, l.value, (SELECT w.value FROM mench.active_links w WHERE w.entity_type = ${LISTED} AND w.entity_out = ${t.why || 0} AND w.intent_out = l.intent_out AND w.entity_in = l.entity_in AND w.intent_in IS NULL ORDER BY w.id + 0 DESC LIMIT 1) AS why
      FROM mench.active_links l WHERE l.entity_type = ${LISTED} AND l.entity_out IN (${states(t).join(', ')}) AND l.intent_out = ${plan} AND l.entity_in = ${N(me.id)} AND l.intent_in IS NULL ORDER BY l.id + 0 DESC LIMIT 1`;

  /** A job as it stands: { id, tag, name, model, app, state: 'plan' | 'now' | 'waits' | 'done' | 'closed', limit, why, spent, began, asked, steps: [{ id, hashtag, title, answer, at, cost, now, missed }], result }.
      Null where the intent is no plan written for this member @param {any} me @param {number} id */
  async function read(me, id) {
    const t = await at(); if (!t.job || !t.now || !me || !me.id) return null;
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, r.intent_out AS asked, o.hashtag AS question FROM mench.active_intents p JOIN mench.active_links r ON r.intent_in = p.id AND r.entity_type = ${REPLY} AND ${ONE('r')} JOIN mench.active_intents o ON o.id = r.intent_out AND o.entity_creator = ${N(me.id)}
      WHERE p.id = $1 AND p.body IS NOT NULL AND ${PLAN('p', t, me)} ORDER BY r.id LIMIT 1`, [N(id)]);
    if (!p || !(await answeredFor(me, [N(p.id)])).has(N(p.id))) return null;
    const [w] = await writersOf([N(p.creator)], await apps()); if (!w) return null;
    const led = await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, entity_type: NEXT, 'p.body': mench.SOME, if: ONE('l'), given: { step: t.step } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :step AND k.entity_out IS NULL AND k.intent_out IS NULL) AS step', listOrder.LEADS('l'));
    const steps = (led.some(s => s.step) ? led.filter(s => s.step) : led).slice(0, MOST.steps); if (!steps.length) return null;      // (what a plan holds besides its steps, a question say, is not one)
    const [run] = await q(STANDS(t, me, '$1'), [p.id]), is = run ? N(run.entity_out) : 0, state = !run ? 'plan' : is === t.now ? 'now' : is === t.done ? 'done' : is === t.waits ? 'waits' : 'closed';
    // the newest answer under each step and the one that came of them all, what each took, and what did not come since it began
    const FOR = `a.body IS NOT NULL AND a.entity_creator <> ${N(me.id)} AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = a.id AND w.entity_in = ${N(me.id)} AND w.entity_out IS NULL AND w.intent_out IS NULL AND w.value = ANY($2))`;
    const of = new Map((await q(`SELECT DISTINCT ON (r.intent_out) r.intent_out AS step, a.id, a.hashtag FROM mench.active_links r JOIN mench.active_intents a ON a.id = r.intent_in WHERE r.intent_out = ANY($1::bigint[]) AND r.entity_type = ${REPLY} AND ${ONE('r')} AND ${FOR} ORDER BY r.intent_out, a.id DESC`, [steps.map(s => s.id), ASKS()])).map(a => [N(a.step), a]));
    const [end] = await q(`SELECT a.id, a.hashtag FROM mench.active_links r JOIN mench.active_intents a ON a.id = r.intent_in WHERE r.intent_out = $1 AND r.entity_type = ${REPLY} AND ${ONE('r')} AND ${FOR} AND EXISTS (SELECT 1 FROM mench.active_links e WHERE e.intent_in = a.id AND e.entity_type = ${REPLY} AND e.intent_out = $3 AND ${ONE('e')}) ORDER BY a.id DESC LIMIT 1`, [p.asked, ASKS(), p.id]);
    const f = await fields(), usd = f.usd ? f.costs.find((/** @type {any} */ c) => c.currency.id === N(f.usd.id)) : null, answers = [...of.values(), ...(end ? [end] : [])];
    const paid = new Map(usd ? (await mench.links(q, { intent_in: [p.id, ...answers.map(a => a.id)], entity_in: usd.id, entity_out: mench.NONE, intent_out: mench.NONE, by: '1' }, 'intent_in, max(value) AS value')).map(r => [N(r.intent_in), N(r.value) || 0]) : []);
    const missed = t.failed && run ? (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: t.failed, entity_in: me.id, intent_out: [p.asked, ...steps.map(s => s.id)], intent_in: mench.NONE, if: 'c.time >= to_timestamp(:x)', given: { x: N(run.num) * 60, ...await failures.given(q) } }, 'l.intent_out AS intent, l.num AS app, l.value, c.time, ' + failures.SAID, 'l.id DESC'))
      .map(r => ({ intent: N(r.intent), app: N(r.app), at: new Date(r.time).getTime(), ...failures.read(r) })) : [];
    const names = await pub.lookup(q, [p.body, ...steps.map(s => s.body)], []), titled = async (/** @type {any} */ row) => { const body = await openBody(row, me); return body === null || body === undefined ? '#' + row.hashtag : (pub.named(String(body), names).split('\n').find((/** @type {string} */ l) => l.trim()) || '').slice(0, 200); };
    const here = going.get(N(p.id)), v = valueOf(run && run.value), plan = paid.get(N(p.id)) || 0, priced = paid.has(N(p.id)), costs = [...of.values()].filter(a => paid.has(N(a.id))).map(a => N(paid.get(N(a.id)))), next = nextCost(costs, plan), list = [];
    for (const s of steps) { const a = of.get(N(s.id)), m = a ? null : missed.find(x => x.intent === N(s.id) && x.app === w.app) || missed.find(x => x.intent === N(s.id)); list.push({ id: N(s.id), hashtag: s.hashtag, title: await titled(s), answer: a ? a.hashtag : undefined, at: a ? N(a.id) : 0, cost: a && paid.has(N(a.id)) ? N(paid.get(N(a.id))) : undefined, now: (here && here.step === N(s.id)) || undefined, missed: m ? m.why : undefined }); }
    const last = end || !list.every(s => s.answer) ? null : missed.find(x => x.intent === N(p.asked) && x.app === w.app);
    return { id: N(p.id), tag: p.hashtag, creator: N(p.creator), app: w.app, model: w.was || w.model, name: await titleOf((await apps()).find((/** @type {any} */ a) => a.id === w.app), w.was || w.model).catch(() => w.handle), asked: N(p.asked), question: p.question, state, link: run ? N(run.id) : 0, began: run ? N(run.num) * 60000 : 0,
      limit: v.limit || offer(plan, list.length), why: (run && run.why) || v.why, missed: last ? last.why : undefined, steps: list, result: end ? end.hashtag : undefined, stopping: (here && here.stop) || undefined, next, priced,
      // an answer whose cost is not known is taken to have cost what the next one is taken to
      spent: answers.reduce((sum, a) => sum + (paid.has(N(a.id)) ? N(paid.get(N(a.id))) : next), 0) + missed.reduce((sum, x) => sum + N((x.took || {}).cost || 0), 0) };
  }
  /** what a page is sent of it @param {any} j */
  const shown = j => j && { tag: j.tag, name: j.name, state: j.state, limit: j.limit, spent: Math.round(j.spent * 1e4) / 1e4, guess: j.result ? 0 : Math.round(j.next * (j.steps.length + 1 - j.steps.filter((/** @type {any} */ s) => s.answer).length) * 100) / 100, why: j.why || undefined, began: j.began || undefined, steps: j.steps.map((/** @type {any} */ { id, at, ...s }) => s), missed: j.missed, result: j.result, stopping: j.stopping, priced: j.priced };

  // How it stands from now on, in place of how it stood
  async function stands(site, me, j, state, limit, why = '') {
    const t = await at(), to = t[state] || (state === 'closed' && t.was); if (!to) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    return write(async run => { const [now] = await mench.links(run, { entity_type: LISTED, entity_out: states(t), intent_out: j.id, entity_in: me.id, intent_in: mench.NONE }, 'id', 'id + 0 DESC', 1); if (N((now || {}).id || 0) !== j.link) return 0;      // it changed meanwhile: whoever changed it holds
      if (t.why) await mench.facts(run, site.id, me.id, [{ type: LISTED, entity_in: me.id, entity_out: t.why, intent_out: j.id, value: why, off: !why }]);
      return mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: to, intent_out: j.id, num: Math.floor((j.began || Date.now()) / 60000), value: String(limit), replaces: j.link || null }); });
  }
  const told = (/** @type {any} */ me, /** @type {any} */ j, /** @type {string} */ title, body = '') => { if (tell && Date.now() - ((going.get(j.id) || {}).looked || 0) > 5000) Promise.resolve(tell(me, { title, body, to: '/' + j.tag, tag: 'job' + j.id })).catch(() => {}); };

  // What a step came to in words, for the steps after it: without the lines an answer ends with
  async function wordsAt(me, tag) { const [a] = await mench.intents(q, { named: tag }, 'id, hashtag, body, entity_creator AS creator'), body = a ? await openBody(a, me) : null; return body === null || body === undefined ? '' : wordsOf(pub.named(String(body), await pub.lookup(q, [body], []))).slice(0, MOST.words); }
  const titleAt = async (/** @type {any} */ me, /** @type {string} */ tag) => (await wordsAt(me, tag)).split('\n')[0].slice(0, 160);
  async function sofar(me, j) {
    const done = []; for (const [i, s] of j.steps.entries()) if (s.answer) done.push({ n: i + 1, step: s.hashtag, title: s.title, answer: s.answer, words: await wordsAt(me, s.answer) }); const ids = j.steps.filter((/** @type {any} */ s) => s.at).map((/** @type {any} */ s) => s.at);
    const said = []; for (const r of await mench.links(q, { with: { p: 'intent_in' }, intent_out: j.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': me.id, 'p.body': mench.SOME }, 'p.hashtag', 'p.id', 20)) { const words = await wordsAt(me, r.hashtag); if (words) said.push({ words }); }
    return { done, said, ids };
  }

  /** Does the steps that are left, one after the other, until the job is done, stopped or waits for a word @param {any} site @param {any} me @param {number} id */
  async function go(site, me, id) {
    const claim = 'job:' + id; if (going.has(N(id)) || (claims && !(await claims.take(claim).catch(() => false)))) return;
    const here = { me: me.id, asked: 0, step: 0, stop: false, looked: 0 }, tried = new Set(); let ended = ''; going.set(N(id), here);      // tried: nothing is asked twice in one go, whatever Mench says of it
    try {
      for (;;) {
        const j = halted() ? null : await read(me, id); if (!j || j.state !== 'now') return; here.asked = j.asked;
        const i = j.steps.findIndex(s => !s.answer), next = i < 0 ? null : j.steps[i], all = j.steps.length, says = (/** @type {string} */ what) => log('job #' + j.tag + ' of member ' + me.id + ' ' + what);
        const pause = async (/** @type {string} */ why) => { if (halted()) return; await stands(site, me, j, 'waits', j.limit, why); if (!here.stop) told(me, j, Sx('SayWaitsForYourWord7yt1', "{} waits for your word", j.name), why); says('waits after ' + j.steps.filter(s => s.answer).length + ' of ' + all + ' steps'); };
        const result = j.result || ended; if (result) { await stands(site, me, j, 'done', j.limit); told(me, j, Sx('SayIsDoneWithYourJob33bf', "{} is done with your job", j.name), await titleAt(me, result)); says('is done: ' + all + ' steps'); return; }
        if (here.stop) return void await pause(Sx('SayYouStoppedIt21a0', "you stopped it"));
        const past = (/** @type {number} */ cost) => Sx('SayTheNextStepMayCostWhichGoesPastWhatYouAllowe1pzj', "the next {step} may cost {}, which goes past what you allowed", money(cost)); if (j.spent + j.next > j.limit) return void await pause(past(j.next));
        const app = (await apps()).find((/** @type {any} */ a) => a.id === j.app), h = app && app.service ? await heldFor(me, app, j.asked, j.model) : null; if (!h) return void await pause(Sx('SayItsAIModelIsNotConnectedAnyMore5cki', "its {AI model} is not connected any more"));
        const m = await marks(), rowOf = async (/** @type {number} */ x) => { const [r] = await mench.intents(q, { id: x, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator, version'); if (r) r.body = await openBody(r, me); return r; };
        const keep = await keepOf(next ? next.id : j.asked, m), set = await harnessOf(me, j.asked), { done, said, ids } = await sofar(me, j), row = await rowOf(next ? next.id : j.asked), question = await rowOf(j.asked), [job] = await mench.entities(q, { id: (await at()).job }, 'handle');
        if (!row || !question || keep === null) return void await pause(Sx('SayAnIntentOfItIsGone1apy', "{an intent} of it is gone"));
        here.step = next ? next.id : 0;
        const what = { plan: j.tag, member: me.handle, total: all, done, said }, also = next ? skill('DoOneStepOfAJob', { ...what, n: i + 1 }) : skill('AnswerOnceEveryStepIsDone', what);
        // what the answer says of itself: which step of which plan it is, or that it came of them all. The last one replies to the plan as well as to the question
        const part = '@' + job.handle + ' ' + (next ? Sx('SayStepOfOf1fr4', "{Step} {} of {} of {}", i + 1, all, j.tag) : all === 1 ? Sx('SayFromTheOneStepOf12tv', "From the one {step} of {}", j.tag) : Sx('SayFromTheStepsOf0gp5', "From the {} {steps} of {}", all, j.tag));
        const via = { job: j.id, end: next ? '' : j.tag, part, left: j.limit - j.spent, past: 0, teamSaid: also, teamIds: ids, actIntent: question, agent: await agentFor(me, j.id), fallback: set.fallback, policy: set.policy };
        const why = () => via.past ? past(via.past) : next ? Sx('SayStepDidNotCome39rs', "{step} {} did not come", i + 1) : Sx('SayItsLastAnswerDidNotCome3jmt', "its last answer did not come"); if (tried.has(here.step)) return void await pause(why()); tried.add(here.step);
        const came = await answer(site, me, row, app, h, { m, keep, via }).catch((/** @type {any} */ e) => { log('a step of job #' + j.tag + ' was not done: ' + String((e && e.message) || e).slice(0, 160)); return null; });
        if (!came) return void await pause(why());
        if (!next) ended = came.hashtag;
      }
    } finally { going.delete(N(id)); if (claims) await claims.free(claim).catch(() => {}); }
  }
  const begin = (site, me, id) => go(site, me, id).catch(async e => { log('job ' + id + ' of member ' + me.id + ' broke off: ' + String((e && e.message) || e).slice(0, 200));
    const j = halted() ? null : await read(me, id).catch(() => null); if (j && j.state === 'now') await stands(site, me, j, 'waits', j.limit, Sx('SaySomethingWentWrongHere0nke', "something went wrong here")).catch(() => {}); });

  /** What its member says of it: start or go on (with the most it may cost), stop after the step it is on, or leave it @param {any} site @param {any} me @param {{ intent?: string, do?: string, limit?: any }} body */
  async function act(site, me, body) {
    mine(me); const [p] = await mench.intents(q, { named: String(body.intent || '').replace(/^#/, '') }, 'id'), j = p ? await read(me, N(p.id)) : null; if (!j) throw none();
    if (body.do === 'stop') { const here = going.get(j.id); if (j.state !== 'now') return { ok: true, job: shown(j) }; if (here) here.stop = true; else await stands(site, me, j, 'waits', j.limit, Sx('SayYouStoppedIt21a0', "you stopped it")); return { ok: true, job: shown({ ...j, stopping: !!here }) }; }
    if (body.do === 'leave') { if (j.state === 'now') throw new Say(Sx('SayStopItFirst', "Stop it first")); await stands(site, me, j, 'closed', j.limit); return { ok: true, job: shown(await read(me, j.id)) }; }
    const limit = Math.round(N(body.limit) * 100) / 100; if (!(limit > 0) || limit > 1000) throw new Say(Sx('SaySayTheMostItMayCostInUSDollarsSuchAs8vz4', "Say the most it may cost, in US dollars, such as {}", '2.00'));
    if (j.state === 'now' || j.state === 'done') return { ok: true, job: shown(j) };
    if (!j.priced) throw new Say(Sx('SayWhatCostsIsNotKnownHereSoNoLimitWouldHoldAsk644u', "What {} costs is not known here, so no limit would hold. Ask {a model} with a price", j.name || Sx('SayThisModel6awh', "this {model}")));
    if (limit < j.spent + j.next) throw new Say(Sx('SayTheNextStepAloneMayCostAllowMoreOrLeaveIt7kkc', "The next {step} alone may cost {}: allow more, or leave it", money(j.spent + j.next)));
    await stands(site, me, j, 'now', limit); log('job #' + j.tag + ' of member ' + me.id + (j.link ? ' goes on' : ' begins') + ', up to $' + limit); begin(site, me, j.id); return { ok: true, job: shown({ ...(await read(me, j.id)) }) };
  }
  /** The jobs at these intents, a plan's own and those under the question it answers: Map(intent → [each as it stands]) @param {any} me @param {number[]} ids */
  async function atIntents(me, ids) {
    const t = await at(), out = new Map(); if (!t.job || !t.now || !ids.length) return out;
    for (const r of await q(`SELECT x.id, x.at FROM (SELECT unnest($1::bigint[]) AS id, unnest($1::bigint[]) AS at UNION SELECT r.intent_in, r.intent_out FROM mench.active_links r WHERE r.intent_out = ANY($1::bigint[]) AND r.entity_type = ${REPLY} AND ${ONE('r')}) x JOIN mench.active_intents a ON a.id = x.id AND a.entity_creator <> ${N(me.id)}
      WHERE ${PLAN('a', t, me)} ORDER BY x.id LIMIT 40`, [ids])) { const j = await read(me, N(r.id)); if (j) out.set(N(r.at), [...(out.get(N(r.at)) || []), j]); }
    return out;
  }
  /** Did this answer that did not come belong to one of these jobs, as what they were to end with? The job says so itself @param {any[]} jobs @param {{ app: number, at: any }} x */
  const isIts = (jobs, x) => (jobs || []).some(j => j.began && j.app === x.app && new Date(x.at).getTime() >= j.began);
  /** The steps among these intents @param {number[]} ids */
  async function stepsAmong(ids) { const t = await at(); return new Set(!t.job || !ids.length ? [] : (await q(`SELECT DISTINCT l.intent_out AS id FROM mench.active_links l JOIN mench.active_links k ON k.intent_in = l.intent_in AND k.entity_in = $2 AND k.entity_out IS NULL AND k.intent_out IS NULL WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = ${NEXT} AND ${ONE('l')}`, [ids, t.job])).map(r => N(r.id))); }
  /** The jobs of a member, for At Work: { waits, now, done }, each a line { kind: 'job', answer: the plan, intent: the question, name, at, job } @param {any} me */
  async function work(me) {
    const t = await at(), /** @type {Record<string, any[]>} */ out = { waits: [], now: [], done: [] }; if (!t.job || !t.now) return out;
    // (a job that was left stands on the list its member's cancelled tasks stand on, which may be thousands: it is no line here, and not asked for)
    const stood = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_in: me.id, intent_out: mench.SOME, intent_in: mench.NONE, entity_out: [t.waits, t.now, t.done].filter(Boolean) }, 'DISTINCT ON (l.intent_out) l.intent_out AS id, l.entity_out AS state, c.time', 'l.intent_out, l.id DESC');
    // the plans that wait for a yes: written lately, and not taken the place of by a newer one, which answers what its member said of it
    const plans = await mench.links(q, { with: { p: 'intent_in', c: 'p.id' }, entity_in: t.job, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': { not: N(me.id) }, 'c.time': { over: new Date(Date.now() - MOST.days) }, if: `NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_out = p.id AND s.entity_type = ${LISTED} AND s.entity_out = ANY(:states::bigint[]) AND s.entity_in = ${N(me.id)} AND s.intent_in IS NULL) AND ${PLAN('p', t, me)} AND NOT EXISTS (SELECT 1 FROM mench.active_links a JOIN mench.active_intents i ON i.id = a.intent_in AND i.entity_creator = ${N(me.id)} JOIN mench.active_links b ON b.intent_out = i.id AND b.entity_type = ${REPLY} JOIN mench.active_links n ON n.intent_in = b.intent_in AND n.entity_in = :job AND n.entity_out IS NULL AND n.intent_out IS NULL WHERE a.intent_out = p.id AND a.entity_type = ${REPLY} AND ${ONE('a')})`, given: { states: states(t), job: t.job } }, 'p.id, c.time', 'p.id DESC', 40);
    for (const r of [...plans, ...stood.filter(x => [t.waits, t.now].includes(N(x.state)) || (N(x.state) === t.done && Date.now() - new Date(x.time).getTime() < 86400000))].slice(0, 40)) {
      const j = await read(me, N(r.id)); if (!j || j.state === 'closed') continue;
      (j.state === 'now' ? out.now : j.state === 'done' ? out.done : out.waits).push({ kind: 'job', answer: j.id, intent: j.asked, name: j.name, at: new Date(r.time).getTime(), job: shown(j) });
    }
    return out;
  }
  /** How the job stands whose plan this intent of the member's replies to: null where it replies to none, '' where nobody said yes to it @param {any} me @param {number} id */
  async function above(me, id) {
    const t = await at(); if (!t.job || !t.now) return null;
    const [p] = await q(`SELECT p.id FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out AND p.entity_creator <> ${N(me.id)} WHERE l.intent_in = $1 AND l.entity_type = ${REPLY} AND ${ONE('l')} AND ${PLAN('p', t, me)} LIMIT 1`, [N(id)]); if (!p) return null;
    const [run] = await q(STANDS(t, me, '$1'), [p.id]), is = run ? N(run.entity_out) : 0; return is === t.now ? 'now' : is === t.waits ? 'waits' : is === t.done ? 'done' : '';
  }
  /** Is an intent of this member's something they say to a job that is under way or waits? It is told to the next step, and asks nobody @param {any} me @param {number} id */
  const hears = async (me, id) => ['now', 'waits'].includes(String(await above(me, id)));
  /** The jobs that are under way and that no server runs: what a restart left. [{ member, site, plan }] */
  async function due() {
    const t = await at(); if (!t.now) return [];
    return (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: t.now, entity_in: mench.SOME, intent_out: mench.SOME, intent_in: mench.NONE }, 'l.entity_in AS member, l.intent_out AS plan, c.entity_domain AS site', 'l.id', 100)).map(r => ({ member: N(r.member), plan: N(r.plan), site: N(r.site) })).filter(r => !going.has(r.plan));
  }
  /* What the commands of an intent ask of an answer, where a job is in play. What is said to a plan nobody has said yes to asks for a plan again, whatever it references; and a step, or
     the answer once every step is done, is no plan. `asked`: what the intent asks (apps/7661794.js); `command`: gives @AIJob as a command */
  /** @param {any} me @param {number} id @param {any} via @param {any} asked @param {() => Promise<any>} command */
  async function asks(me, id, via, asked, command) {
    if (!asked.all) return asked; if (via.job) return { ...asked, all: asked.all.filter((/** @type {any} */ c) => c.born !== BORN.job) };
    if (via.check || via.rank || via.flow || via.teamSaid || asked.all.some((/** @type {any} */ c) => c.born === BORN.job) || (await above(me, id)) !== '') return asked;
    const c = await command(); return c ? { ...asked, all: [...asked.all, { id: c.id, born: c.born, handle: c.handle, name: c.name, value: '' }] } : asked;
  }
  /** Is a job under way here whose plan, or whose question, this intent is? Whoever asks reads along @param {any} me @param {number} id */
  function reads(me, id) { let on = false; for (const [plan, x] of going) if (x.me === me.id && (plan === N(id) || x.asked === N(id))) { x.looked = Date.now(); on = true; } return on; }
  /** the intents a step stands at besides its own: its plan and the question @param {number} plan */
  const places = plan => (plan ? [plan, (going.get(plan) || {}).asked].filter(Boolean) : []);
  return { read, shown, act, atIntents, isIts, stepsAmong, work, hears, asks, reads, places, due, begin, going };
};
Object.assign(module.exports, { valueOf, nextCost, offer, BORN });
