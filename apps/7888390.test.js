'use strict';
const { SAID } = require('./3895805.tally');      // what stands beside whoever asked
// A job (apps/7888390.js): what it may cost and how it stands, and, on a real database, its plan, its steps one after the other, a stop, a word on the way, the limit and a server that stops
const test = require('node:test'), assert = require('node:assert');
const J = require('./7888390');

if (process.env.MENCH_TEST_PG) test('on a real database: nothing before a yes, then each step once, and the end once', () => whole(process.env.MENCH_TEST_PG));

test('what a link says of a job: the most it may cost, and why it waits', () => {
  assert.deepStrictEqual(['3', '0.5 you stopped it', '', null, 'none'].map(J.valueOf), [{ limit: 3, why: '' }, { limit: 0.5, why: 'you stopped it' }, { limit: 0, why: '' }, { limit: 0, why: '' }, { limit: 0, why: '' }]);
});
test('the next step is taken to cost what the dearest did, and twice the plan before the first; the offer holds the whole job', () => {
  assert.strictEqual(J.nextCost([], 0.03), 0.06); assert.strictEqual(J.nextCost([0.02, 0.4, 0.1], 0.03), 0.4);
  assert.strictEqual(J.offer(0.03, 3), 2); assert.strictEqual(J.offer(0.5, 5), 9);
});

async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), q = async (sql, args) => { n++; return (await pool.query(sql, args)).rows; }, N = Number, U = {}, P = {}; let n = 0;
  const entity = async h => (U[h] = N((await q(`SELECT mench.append(1, 1, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id));
  const append = async (by, type, c) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_intent_in => $4, p_intent_out => $5, p_value => $6) AS id`, [by, type, c.ui || null, c.pi || null, c.po || null, c.v || null]))[0].id);
  const intent = async (tag, body, by, { to = [], up = 0 } = {}) => { const id = P[tag] = await append(by, 12273, { v: '#' + tag + '\n' + body });
    for (const m of body.matchAll(/^@(\d+)(?: (.*))?$/gm)) await append(by, 31835, { ui: N(m[1]), pi: id, v: m[2] }); for (const x of to) await append(by, 31834, { pi: id, po: x }); if (up) await append(by, 4228, { pi: up, po: id }); return id; };
  const until = async f => { for (let i = 0; i < 400; i++) { const v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 5)); } throw new Error('it did not come'); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db/schema.sql'), 'utf8')); require('../born').forget(); require('../skills').stub();
    for (const h of ['Me', 'Else', 'Astra', 'AIJob', 'WorkflowRun', 'AtWorkStatesWaitsForYou', 'AtWorkStatesUnderWay', 'AtWorkStatesDone', 'Cancelled', 'AIJobLeft', 'FailedAnswer', 'StepToTake', 'OpenQuestion', 'USD', 'AICostUSD', 'WhyAJobWaits']) await entity(h);
    const ASK = SAID.asked, me = { id: U.Me, handle: 'Me' }, site = { id: 1 }, tail = cost => '\n@' + U.Me + ' ' + ASK + '\n@' + U.AICostUSD + ' ' + cost, asked = [], told = []; let fails = '', halted = false, hold = null;
    const plan = async (tag, steps) => { await intent('Ask' + tag, 'Find me cleaners\n@' + U.AIJob, U.Me); await intent(tag, 'A list of cleaners\n@' + U.AIJob + ' answered this way' + tail(0.1), U.Astra, { to: [P['Ask' + tag]] });
      for (const s of steps) await intent(tag + s, 'Do ' + s + '\n@' + U.StepToTake + '\n@' + U.Me + ' ' + ASK, U.Astra, { up: P[tag] }); await intent(tag + 'Why', 'How much may it cost?\n@' + U.OpenQuestion, U.Astra, { up: P[tag] }); return P[tag]; };
    const answer = async (s, m, row, app, h, { via }) => { asked.push({ on: row.hashtag, said: via.teamSaid, part: via.part, left: Math.round(via.left * 100) / 100 }); if (hold) await hold; if (fails === row.hashtag) return null;
      const tag = 'Re' + row.hashtag + asked.length; await intent(tag, 'Came of ' + row.hashtag + '\n' + via.part.replace('@AIJob', '@' + U.AIJob) + tail(0.3), U.Astra, { to: [row.id, ...(via.end ? [P[via.end]] : [])] }); return { hashtag: tag, title: tag }; };
    const make = () => J({ q, write: work => work(q), idsOf: require('../born').idsOf, pub: require('../publish'), Say: Error, Refuse: TypeError, tell: async (who, what) => told.push(what.title), answer, answeredFor: async (who, ids) => new Set(who.id === U.Me ? ids : []), ASKS: () => [ASK], apps: async () => [{ id: 7, service: {} }],
      writersOf: async ids => (ids[0] === U.Astra ? [{ app: 7, model: 'astra', handle: 'Astra' }] : []), heldFor: async () => ({ key: 'k', model: 'astra' }), keepOf: async () => [], marks: async () => ({}), openBody: async r => r.body, fields: async () => ({ usd: { id: U.USD }, costs: [{ id: U.AICostUSD, currency: { id: U.USD } }] }),
      titleOf: async () => 'Astra', harnessOf: async () => ({ fallback: [], policy: '' }), wordsOf: t => t, agentFor: async () => null, halted: () => halted });
    const job = make(), stands = async (tag, ...states) => until(async () => { const j = await job.read(me, P[tag]); return j && states.includes(j.state) && !job.going.size ? j : null; });
    // the plan: only its steps are steps, and nobody else has a word in it
    await plan('One', ['A', 'B']); let j = await job.read(me, P.One); assert.deepStrictEqual([j.state, j.steps.map(s => s.title), j.limit, j.spent, j.priced], ['plan', ['Do A', 'Do B'], 2, 0, true]); assert.strictEqual(await job.read({ id: U.Else }, P.One), null);
    assert.deepStrictEqual([...(await job.atIntents(me, [P.AskOne])).get(P.AskOne)].map(x => x.tag), ['One']); assert.deepStrictEqual((await job.work(me)).waits.map(x => x.answer), [P.One]); assert.strictEqual(await job.hears(me, P.AskOne), false);
    await assert.rejects(job.act(site, { ...me, viaKey: true }, { intent: 'One', do: 'start', limit: 3 }), TypeError); await assert.rejects(job.act(site, { id: U.Else }, { intent: 'One', do: 'start', limit: 3 })); await assert.rejects(job.act(site, me, { intent: 'One', do: 'start', limit: 0.1 })); assert.strictEqual(asked.length, 0, 'nothing is asked before a yes');
    // a yes: each step once, then the end, which replies to the plan and is no plan itself
    await job.act(site, me, { intent: 'One', do: 'start', limit: 3 }); j = await stands('One', 'done'); assert.deepStrictEqual(asked.map(a => a.on), ['OneA', 'OneB', 'AskOne']); assert.deepStrictEqual(asked.map(a => a.left), [3, 2.7, 2.4]); assert.match(asked[1].said, /Came of OneA/); assert.ok(!/Came of OneB/.test(asked[1].said) && /Came of OneB/.test(asked[2].said));
    assert.deepStrictEqual([j.spent.toFixed(1), j.result, told], ['0.9', 'ReAskOne3', ['Astra is done with your job']]); assert.strictEqual(await job.read(me, P.ReAskOne3), null); assert.deepStrictEqual((await job.work(me)).done.map(x => x.answer), [P.One]); await job.act(site, me, { intent: 'One', do: 'start', limit: 9 }); assert.strictEqual(asked.length, 3, 'a job that is done is not done again');
    // the limit: it waits before the step that may go past it, and goes on from there
    asked.length = 0; await plan('Two', ['A', 'B', 'C']); await job.act(site, me, { intent: 'Two', do: 'start', limit: 0.7 }); j = await stands('Two', 'waits'); assert.deepStrictEqual([asked.map(a => a.on), /\$0\.30/.test(j.why)], [['TwoA', 'TwoB'], true]); assert.ok(await (async () => { await intent('Word', 'Only with insurance', U.Me, { to: [P.Two] }); return job.hears(me, P.Word); })(), 'what is said to it is told to the next step');
    // why it waits is a link of its own, said while it waits and no longer
    const says = async tag => (await q('SELECT l.entity_out AS at, l.value FROM mench.active_links l WHERE l.intent_out = $1 AND l.entity_in = $2 AND l.entity_out = ANY($3) ORDER BY l.id', [P[tag], U.Me, [U.AtWorkStatesWaitsForYou, U.AtWorkStatesUnderWay, U.AtWorkStatesDone, U.WhyAJobWaits]])).map(l => [N(l.at), l.value]);
    assert.deepStrictEqual((await says('Two')).map(([at]) => at).sort(), [U.AtWorkStatesWaitsForYou, U.WhyAJobWaits].sort()); assert.deepStrictEqual((await says('Two')).find(([at]) => at === U.AtWorkStatesWaitsForYou)[1], '0.7'); assert.deepStrictEqual(await says('One'), [[U.AtWorkStatesDone, '3']]);
    fails = 'TwoC'; await job.act(site, me, { intent: 'Two', do: 'start', limit: 5 }); j = await stands('Two', 'waits'); assert.match(j.why, /3/); assert.match(asked[2].said, /Only with insurance/); assert.strictEqual(asked.length, 3, 'a step that did not come is not asked again by itself'); fails = ''; await job.act(site, me, { intent: 'Two', do: 'start', limit: 5 }); await stands('Two', 'done'); assert.deepStrictEqual(asked.map(a => a.on), ['TwoA', 'TwoB', 'TwoC', 'TwoC', 'AskTwo']);
    // a stop holds after the step it is on; a server that stops leaves the job under way, and the next one goes on
    asked.length = 0; await plan('Three', ['A', 'B']); let go; hold = new Promise(r => { go = r; }); await job.act(site, me, { intent: 'Three', do: 'start', limit: 5 }); await until(() => asked.length === 1); assert.strictEqual(job.reads(me, P.AskThree), true); assert.strictEqual(job.reads({ id: U.Else }, P.AskThree), false); assert.strictEqual((await job.act(site, me, { intent: 'Three', do: 'stop' })).job.stopping, true); await assert.rejects(job.act(site, me, { intent: 'Three', do: 'leave' })); go(); hold = null; await stands('Three', 'waits'); assert.strictEqual(asked.length, 1);
    halted = true; await job.act(site, me, { intent: 'Three', do: 'start', limit: 5 }); await until(() => !job.going.size); assert.strictEqual((await job.read(me, P.Three)).state, 'now'); halted = false; assert.deepStrictEqual((await job.due()).map(x => [x.member, x.plan]), [[U.Me, P.Three]]); await make().begin(site, me, P.Three); assert.deepStrictEqual([asked.map(a => a.on), (await job.read(me, P.Three)).state, (await job.due()).length], [['ThreeA', 'ThreeB', 'AskThree'], 'done', 0]);
    // left: called off, and said no more; what is said to a plan nobody said yes to asks for a plan again
    await plan('Four', ['A']); await intent('Other', 'Cheaper, please', U.Me, { to: [P.Four] }); const more = await job.asks(me, P.Other, {}, { all: [] }, async () => ({ id: U.AIJob, born: 'aijob', handle: 'AIJob', name: 'AI Job' })); assert.deepStrictEqual(more.all.map(c => c.born), ['aijob']); assert.deepStrictEqual((await job.asks(me, P.FourA, { job: P.Four }, { all: [{ born: 'aijob' }, { born: 'ailength' }] }, async () => null)).all.map(c => c.born), ['ailength'], 'a step is no plan');
    await job.act(site, me, { intent: 'Four', do: 'leave' }); assert.strictEqual((await job.read(me, P.Four)).state, 'closed'); assert.deepStrictEqual((await q('SELECT entity_out FROM mench.active_links WHERE entity_type = 3112531 AND intent_out = $1 AND entity_out = ANY($2::bigint[])', [P.Four, [U.AIJobLeft, U.Cancelled]])).map(r => N(r.entity_out)), [U.AIJobLeft], 'on the list of jobs that were left, and not among cancelled tasks'); assert.ok(!(await job.work(me)).waits.some(x => x.answer === P.Four)); assert.strictEqual(told.filter(t => /waits/.test(t)).length, 2, 'told where it waits by itself, and not of a stop of their own');
    // what somebody cancelled of their tasks stands on the list of the jobs they left: none of it is a job, and the page asks no more for it, however much there is
    n = 0; const was = await job.work(me), questions = n; for (let i = 0; i < 30; i++) await q('SELECT mench.append(1, $1, 3112531, p_entity_in => $1, p_entity_out => $2, p_intent_out => $3, p_num => 1)', [U.Me, U.Cancelled, await intent('Task' + i, 'Clean the loft', U.Me)]);
    n = 0; assert.deepStrictEqual(await job.work(me), was); assert.strictEqual(n, questions);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
