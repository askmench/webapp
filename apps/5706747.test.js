'use strict';
// A workflow (apps/5706747.js): what a step does and what it says, and, on a real database, its steps one after the other, a task, a message, a value, a yes, whose word a step is, and a server that stops
const test = require('node:test'), assert = require('node:assert');
const W = require('./5706747');

if (process.env.MENCH_TEST_PG) test('on a real database: each step once, what acts as its writer would, what waits until it is told, and nothing lost on the way', () => whole(process.env.MENCH_TEST_PG));

const kinds = new Map([[10, 'task'], [11, 'message'], [12, 'value'], [13, 'yes']]);
test('a step does what it references, whatever its words say: the first of them, and a yes beside it', () => {
  const as = t => { const s = W.readStep(t, kinds); return [s.does, s.waits, s.named.map(x => x.mark + x.id).join(), s.lines]; };
  assert.deepStrictEqual(as('Make a task of it and send a message'), ['ask', false, '', ['Make a task of it and send a message']]);
  assert.deepStrictEqual(as('Fix it\n@10 _@5 @6\n@7 2 17:00'), ['task', false, '_5,6', ['Fix it', '@7 2 17:00']]);
  assert.deepStrictEqual(as('Tell them\n@11 @5\n@13\nIt is ready'), ['message', true, '5', ['Tell them', 'It is ready']]);
  assert.deepStrictEqual(as('Tell the crew @11 @5 today\n@12 @8'), ['message', false, '5', ['Tell the crew @5 today']], 'inside a sentence the sentence stays, and of two the first is done');
  assert.deepStrictEqual(as('```\n@11 @5\n```'), ['ask', false, '', ['```', '@11 @5', '```']], 'what stands in code is as it is');
});
test('a reference to a step stands for what came of it: the whole on a line of its own, its title inside one, and the intent itself where it made one', () => {
  const came = new Map([[21, { title: 'The heater is broken', words: 'The heater is broken\nIn the bedroom' }], [22, { id: 90 }], [23, { title: '', words: '' }]]);
  assert.strictEqual(W.fill(['Fix this: #21', '', '#21', 'See #22', '#22', '+#22', '#23', '#99 stays'], came), 'Fix this: The heater is broken\n\nThe heater is broken\nIn the bedroom\nSee #90\n#90\n#90\n\n#99 stays');
  assert.deepStrictEqual(W.leadsIn(['a #21 b', '`#22`', '#21']), [21]);
});
test('a day is said as so many days after the run, or as it is', () => {
  assert.deepStrictEqual(['2', '0 9:30', '2027-01-05', '10 17:00', 'soon'].map(v => W.inDays(v, '2026-12-30')), ['2027-01-01', '2026-12-30 09:30', '2027-01-05', '2027-01-09 17:00', 'soon']);
});

async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), q = async (sql, args) => { n++; return (await pool.query(sql, args)).rows; }, N = Number, U = {}, P = {}; let n = 0;
  const add = async (by, type, c) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_replaces => $9) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num || null, c.v || null, c.replaces || null]))[0].id);
  const entity = async (h, name = h) => (U[h] = await add(1, 12274, { v: '@' + h + '\n\n' + name })), of = t => t.replace(/([@#])([A-Z]\w*)/g, (all, s, n) => s + ((s === '@' ? U : P)[n] || n));
  const intent = async (tag, words, { by = U.Me, up = 0, to = 0 } = {}) => { const body = of(words), id = P[tag] = await add(by, 12273, { v: '#' + tag + '\n' + body });
    for (const m of body.matchAll(/(?:^|[ ])([_;=]?)@(\d+)(?: (.*))?$/gm)) await add(by, 31835, { ui: N(m[2]), pi: id, v: m[3] }); if (up) await add(by, 4228, { pi: up, po: id }); if (to) await add(by, 31834, { pi: id, po: to }); return id; };
  const until = async f => { for (let i = 0; i < 600; i++) { const v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 5)); } throw new Error('it did not come'); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db/schema.sql'), 'utf8')); require('../born').forget(); require('../skills').stub();
    for (const h of ['Me', 'Else', 'Ann', 'Crew', 'Luna', 'AIWorkflow', 'WorkflowRun', 'AtWorkStatesWaitsForYou', 'AtWorkStatesUnderWay', 'AtWorkStatesDone', 'Cancelled', 'WorkflowRunStopped', 'Loops', 'API', 'DueDate', 'StartAfter', 'WorkflowSteps', 'MakeATask', 'SendAMessage', 'ChangeAValue', 'WaitForAYes', 'Home', 'Fee', 'Todo']) await entity(h);
    for (const h of ['MakeATask', 'SendAMessage', 'ChangeAValue', 'WaitForAYes']) await add(1, 4230, { ui: U.WorkflowSteps, uo: U[h] }); await add(1, 4230, { ui: require('../ids').FORM_SETTINGS, uo: U.Fee });
    require('../spaces').stub([{ id: U.Crew, handle: 'Crew', name: 'Crew' }]); require('../zones').stub({ site: 'America/Vancouver' });
    const me = { id: U.Me, handle: 'Me' }, site = { id: 1 }, asked = [], made = [], told = [], values = new Map([[U.Home, '120']]), state = new Map(); let fails = false, halted = false, hold = null, pms, nth = 0;
    const works = {
      task: async (s, m, { text }) => { const id = await intent('Task' + ++nth, text.replace(/@([A-Z]\w*)/g, (a, h) => '@' + (U[h] || h)), { by: m.id }); state.set(id, 'Pending'); made.push({ id, by: m.id, flow: m.viaFlow, text }); return { id }; },
      message: async (s, m, { to, text }) => { const id = await intent('Message' + ++nth, text, { by: m.id }); made.push({ id, by: m.id, to: to.join(), text }); return { id }; },
      value: async (s, m, id, key, to) => { if (key !== U.Fee || !values.has(id)) return null; if (to === undefined) return { name: 'Fee', was: values.get(id), pms }; if (!/^\d+$/.test(to)) throw new Error('Fee is a number'); values.set(id, to); return { interactions: 1 }; },
      states: async ids => new Map(ids.filter(id => state.has(id)).map(id => [id, state.get(id)])) };
    const ask = async (s, m, o) => { asked.push({ step: o.step.hashtag, said: o.also, refs: o.refs, except: o.except, loop: !!m.viaLoop }); if (hold) await hold; if (fails) return { why: 'no key' }; const tag = 'Answer' + ++nth, id = await intent(tag, 'Heater ' + asked.length + ' is broken\nIt is @Else, says #One\n@' + U.Me + ' asked', { by: U.Luna, to: o.input.id }); return { came: { id, hashtag: tag } }; };
    const stepsIn = async (m, w) => (await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out WHERE l.intent_in = $1 AND l.entity_type = 4228 ORDER BY l.id`, [w.id])).map(r => ({ id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator) }));
    const make = () => W({ q, write: work => work(q), idsOf: require('../born').idsOf, pub: require('../publish'), Say: Error, Refuse: TypeError, log: process.env.SAY ? console.log : () => {}, tell: async (who, what) => told.push(what.title), openBody: async r => r.body, stepsIn, ask, namesAI: async ids => ids.includes(U.Luna), wordsOf: t => t.split('\n').filter(l => !/^@/.test(l)).join('\n').trim(), turnOf: () => () => true, works, halted: () => halted });
    const flow = make(), run = async (tag, input = tag, as = me) => flow.start(site, as, { id: P[tag], hashtag: tag, body: '', creator: U.Me }, { id: P[input], hashtag: input, body: '', creator: U.Me }), stands = async (id, ...states) => until(async () => { const r = await flow.read(me, id); return r && states.includes(r.state) && !flow.going.size ? r : null; });
    const flowOf = async (tag, steps) => { await intent(tag, 'Look after a home\n@AIWorkflow'); for (const [h, t, by] of steps) await intent(h, t, { up: P[tag], by: by ? U[by] : U.Me }); };

    // it asks, makes a task with what came of the question, and sends a message that names the task: each once, as its writer, and what the model wrote is only words
    await flowOf('One', [['Find', 'Find what is broken'], ['Fix', 'Fix: #Find\n@MakeATask @Ann _@Else @Crew\n#Find\n@DueDate 2'], ['Tell', 'Tell the crew\n;@Else\n@SendAMessage @Crew @Ann @Me\nThere is work: #Fix']]);
    let id = await run('One'), r = await stands(id, 'done'); assert.deepStrictEqual(asked.map(a => a.step), ['Find']); assert.strictEqual(made.length, 2); assert.strictEqual(made[0].flow, true, 'what a step makes sets off no workflow');
    const due = new Date(Date.parse(require('../zones').dayIn('America/Vancouver')) + 2 * 86400000).toISOString().slice(0, 10), lines = made[0].text.replace(/\u2060/g, '').split('\n'); assert.deepStrictEqual(lines.slice(0, 7), ['Fix: Heater 1 is broken', 'Heater 1 is broken', 'It is @Else, says #One', '@DueDate ' + due, '+@Ann', '_@Else', '@Crew'], 'given to whom it names, and _@ makes somebody its administrator'); assert.match(lines[7], /^@WorkflowRun Step 2 of 3 of the workflow Look after a home: Fix: #?Find/);
    assert.ok(made[0].text.includes('@\u2060Else') && made[0].text.includes('#\u2060One'), 'a name in what a model wrote is no reference'); assert.deepStrictEqual([made[1].by, made[1].to, made[1].text], [U.Me, 'Crew,Ann', 'There is work: #Task2']);
    assert.deepStrictEqual(r.steps.map(s => [s.does, s.made > 0, s.over]), [['ask', true, true], ['task', true, true], ['message', true, true]]); assert.strictEqual(await flow.read({ id: U.Else }, id), null, 'a run is its member\'s alone');
    const links = await q(`SELECT entity_creator AS creator, entity_in, entity_out, intent_in, intent_out, num FROM mench.active_links WHERE entity_type = 3112531 ORDER BY id`); assert.deepStrictEqual(links.map(l => [N(l.creator), N(l.entity_in), N(l.entity_out), N(l.intent_in), N(l.num)]), [[U.Me, U.Me, U.WorkflowRun, P.Find, id], [U.Me, U.Me, U.WorkflowRun, P.Fix, id], [U.Me, U.Me, U.WorkflowRun, P.Tell, id], [U.Me, U.Me, U.AtWorkStatesDone, P.One, id]]);

    // a yes: alone it shows what came so far, beside a message its words, which its member may change; and what is said twice is done once
    made.length = asked.length = 0; await flowOf('Two', [['Draft', 'Draft it @Luna\n@WaitForAYes'], ['Look', 'Is it right? #Draft\n@WaitForAYes'], ['Send', 'Send it\n@SendAMessage @Ann\n@WaitForAYes\n#Draft']]); id = await run('Two'); r = await stands(id, 'waits');
    assert.deepStrictEqual([r.steps.findIndex(s => !s.over), made.length, told.slice(-1)], [0, 0, ['A workflow waits for your yes']]); await assert.rejects(flow.act(site, { ...me, viaKey: true }, { run: id, do: 'yes' }), TypeError); await assert.rejects(flow.act(site, { id: U.Else }, { run: id, do: 'yes' }));
    await flow.act(site, me, { run: id, do: 'yes' }); await until(async () => { r = await flow.read(me, id); return r.state === 'waits' && r.steps[0].over && !flow.going.size; }); let shown = await flow.shown(site, me, r); assert.deepStrictEqual([shown.needs, shown.asks], ['yes', { words: 'Is it right? Heater 1 is broken' }]);
    await flow.act(site, me, { run: id, do: 'yes' }); await until(async () => { r = await flow.read(me, id); return r.state === 'waits' && r.steps[1].over && !flow.going.size; }); shown = await flow.shown(site, me, r); assert.strictEqual(shown.needs, 'message'); assert.deepStrictEqual(shown.asks.to.map(u => u.handle), ['Ann']); assert.match(shown.asks.words, /^Heater 1 is broken\nIt is @\u2060Else/); assert.strictEqual(made.length, 0);
    assert.deepStrictEqual((await flow.work(site, me)).waits.map(x => [x.kind, x.intent, x.flow.run]), [['flow', P.Two, id]]); await Promise.allSettled([1, 2, 3].map(() => flow.act(site, me, { run: id, do: 'yes' }))); r = await stands(id, 'done'); assert.strictEqual(made.length, 1, 'pressed three times, sent once'); await assert.rejects(flow.act(site, me, { run: id, do: 'yes' }));
    await flowOf('Nine', [['Write', 'Come at ten\n@SendAMessage @Ann\n@WaitForAYes']]); id = await run('Nine'); r = await stands(id, 'waits'); assert.strictEqual((await flow.shown(site, me, r)).asks.words, 'Come at ten', 'with nothing under it, the title is what is sent'); await flow.act(site, me, { run: id, do: 'yes', words: ' Come at noon ' }); await stands(id, 'done'); assert.strictEqual(made[1].text, 'Come at noon');

    // a value: of the entity its line names, or of the one the intent that set it off references; what a PMS keeps waits; no field is no change
    made.length = 0; await flowOf('Three', [['Set', 'Put the fee up\n@ChangeAValue @Home\n@Fee 150']]); r = await stands(await run('Three'), 'done'); assert.strictEqual(values.get(U.Home), '150'); assert.deepStrictEqual(r.steps[0].changed, [U.Fee, U.Home]);
    await flowOf('Four', [['Set4', 'Put it back\n@ChangeAValue\n@Fee 90']]); values.set(U.Me, '7'); await intent('Reply', '@Home is dear', { to: P.Four }); await add(U.Me, 1309378, { ui: U.Me, pi: P.Reply });      // (seen by its writer, who has that field too and is not referenced)
    assert.strictEqual((await flow.above(me, P.Reply)).id, P.Four); assert.strictEqual(await flow.above({ id: U.Else }, P.Reply), null); pms = true; id = await run('Four', 'Reply'); r = await stands(id, 'waits'); shown = await flow.shown(site, me, r);
    assert.deepStrictEqual([values.get(U.Home), shown.needs, shown.asks.changes.map(c => [c.name, c.label, c.was, c.to])], ['150', 'value', [['Home', 'Fee', '150', '90']]]); assert.deepStrictEqual([...(await flow.atIntents(site, me, [P.Reply, P.Four])).keys()], [P.Reply]); await flow.act(site, me, { run: id, do: 'yes' }); await stands(id, 'done'); assert.strictEqual(values.get(U.Home), '90'); pms = undefined;
    r = await stands(await run('Four'), 'waits'); assert.match(r.why, /names no entity with that field/);

    // a task that is waited for: the run goes on once it is finished, whoever finished it, and ends where it is cancelled
    await flowOf('Five', [['Clean', 'Clean it\n@MakeATask +@Ann\n@WaitForAYes'], ['After', 'Say how it went']]); asked.length = 0; id = await run('Five'); await until(() => flow.resting.has(id)); assert.deepStrictEqual([(await flow.due()).length, (await flow.read(me, id)).state, (await flow.shown(site, me, await flow.read(me, id))).rests], [0, 'now', true]);
    state.set(made[made.length - 1].id, 'Finished'); assert.deepStrictEqual((await flow.due()).map(x => [x.member, x.run]), [[U.Me, id]]); await flow.begin(site, me, id); r = await stands(id, 'done'); assert.match(asked[0].said, /Finished/);
    id = await run('Five'); await until(() => flow.resting.has(id)); state.set(made[made.length - 1].id, 'Cancelled'); await flow.begin(site, me, id); r = await stands(id, 'closed'); assert.match(r.why, /cancelled/); assert.deepStrictEqual((await q('SELECT entity_out FROM mench.active_links WHERE entity_type = 3112531 AND num = $1 AND entity_out = ANY($2::bigint[])', [id, [U.WorkflowRunStopped, U.Cancelled]])).map(x => N(x.entity_out)), [U.WorkflowRunStopped], 'on the list of runs that were stopped, and not among cancelled tasks');
    id = await run('Five'); await until(() => flow.resting.has(id)); await flow.act(site, me, { run: id, do: 'yes' }); await stands(id, 'done');      // its member says that it goes on without it

    // a step whose words somebody else wrote does nothing by itself, nor does any in a workflow somebody else changed
    made.length = 0; await flowOf('Six', [['Theirs', 'Pay them\n@MakeATask +@Else', 'Else']]); id = await run('Six'); r = await stands(id, 'waits'); assert.deepStrictEqual([made.length, r.steps[0].strange, (await flow.shown(site, me, r)).needs], [0, true, 'task']); await flow.act(site, me, { run: id, do: 'end' }); assert.strictEqual((await flow.read(me, id)).state, 'closed');
    await flowOf('Seven', [['Mine', 'Mine\n@MakeATask']]); await add(U.Else, 12273, { pi: P.Seven, v: '#Seven\n' + of('Look after a home\n@AIWorkflow'), replaces: P.Seven }); r = await stands(await run('Seven'), 'waits'); assert.strictEqual(made.length, 0);

    // a run a loop set off: it says so, reads through no connection, and ends where nobody is there to give a word; a newer one takes the place of what still waits
    await flowOf('Eight', [['Night', 'Look around'], ['Nod', 'Shall I?\n@WaitForAYes']]); asked.length = 0; const loop = { ...me, viaLoop: true }; id = await run('Eight', 'Eight', loop); r = await stands(id, 'waits'); assert.deepStrictEqual([r.by, asked[0].loop], [U.Loops, true]); const next = await run('Eight', 'Eight', loop); await stands(next, 'waits'); assert.match((await flow.read(me, id)).why, /newer/);
    fails = true; r = await stands(await run('Eight', 'Eight', loop), 'closed'); assert.strictEqual(r.why, 'no key'); id = await run('Eight'); r = await stands(id, 'waits'); assert.strictEqual(r.why, 'no key'); fails = false; await flow.act(site, me, { run: id, do: 'yes' }); await until(async () => { r = await flow.read(me, id); return r.state === 'waits' && !r.why; }); assert.deepStrictEqual(r.steps.map(s => s.over), [true, false], 'a yes to what did not come is no yes to the step after it');

    // a step brings what it references: an intent it names is handed on with it, and the entities that say what a step does are not anything it is about
    await intent('HouseRules', 'No smoking'); await flowOf('Ten', [['Weigh', 'Check it against #HouseRules']]); asked.length = 0; await stands(await run('Ten'), 'done');
    assert.deepStrictEqual([asked[0].refs, asked[0].except.slice().sort()], [[P.HouseRules], ['MakeATask', 'SendAMessage', 'ChangeAValue', 'WaitForAYes'].map(h => U[h]).sort()]);

    // a server that stops leaves the run under way, and the next one goes on from there: what was done is not done again
    asked.length = made.length = 0; let go; hold = new Promise(done => { go = done; }); id = await run('One'); await until(() => asked.length === 1); assert.strictEqual(flow.reads(me, P.One), true); halted = true; go(); await until(() => !flow.going.size); assert.strictEqual((await flow.read(me, id)).state, 'now'); halted = false; hold = null;
    const later = make(); assert.deepStrictEqual((await later.due()).map(x => x.run).filter(x => x === id), [id]); await later.begin(site, me, id); r = await until(async () => { const x = await later.read(me, id); return x.state === 'done' && x; }); assert.deepStrictEqual([asked.length, made.length, r.steps.every(s => s.over)], [1, 2, true]);

    // on its page: what each step does, and its latest runs; to anybody else, how many steps it has
    const card = await flow.card(site, me, P.Two); assert.deepStrictEqual([card.steps, card.does.map(s => s.does + (s.waits ? '+' : '')), card.runs.length], [3, ['ask+', 'yes+', 'message+'], 1]); assert.deepStrictEqual(await flow.card(site, { id: U.Else }, P.Two), { steps: 3, mine: undefined, does: undefined, runs: undefined }); assert.strictEqual(await flow.card(site, me, P.Draft), null);
    assert.deepStrictEqual([await flow.acts(me, { id: P.Two }, { id: P.Two }), await flow.acts(me, { id: P.Eight }, { id: P.Eight })], [true, false]); await flow.act(site, me, { intent: 'Three', do: 'run' }); await until(() => values.get(U.Home) === '150' && !flow.going.size); await assert.rejects(flow.act(site, me, { intent: 'Draft', do: 'run' }));
    // the steps of tasks that somebody cancelled stand on the list of the runs they stopped: none of them is a run, and the page asks no more for them, however many there are
    n = 0; const was = await flow.work(site, me), questions = n; assert.ok(was.done.length); for (let i = 0; i < 30; i++) await add(U.Me, 3112531, { ui: U.Me, uo: U.Cancelled, pi: P.One, po: await intent('Step' + i, 'Lock the door') });
    n = 0; assert.deepStrictEqual(await flow.work(site, me), was); assert.strictEqual(n, questions);
  } finally { require('../spaces').stub(); require('../zones').stub(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
