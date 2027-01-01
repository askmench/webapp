// AI commands (apps/7661794.js), and what an intent says over its writer's settings (apps/5705434.js, settings). What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, which settings those are is read from a real database.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./7661794'), H = require('./5705434'), M = require('./7748583');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n ' + (e && e.message)); process.exitCode = 1; } };
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ai = src('apps/3467924.js');
// an id for everything a member may choose, by the handle it was born with
const ids = Object.fromEntries([...H.CHOSEN, ...Object.keys(H.TWINS)].map((h, i) => [h, 100 + i])), ref = (h, value = '') => ({ entity_in: ids[h], value });
const cmds = [{ id: 1, born: 'deepthinking', handle: 'DeepThinking', name: 'Deep Thinking', asks: 'deep', of: 90, command: true, beside: true }, { id: 2, born: 'quickanswer', handle: 'QuickAnswer', name: 'Quick Answer', asks: 'quick', of: 90, command: true, beside: true },
  { id: 3, born: 'videolength', handle: 'VideoLength', name: 'Video Length', command: true, beside: true }, { id: 4, born: 'stepbystep', handle: 'StepByStep', name: 'Step by Step', command: true, beside: true },
  { id: 5, born: 'aibudgetanswer', handle: 'MaxCost', name: 'Max Cost per Answer', command: true, beside: true }, { id: 6, born: 'emailanswer', handle: 'EmailAnswer', name: 'Email the Answer', command: true, beside: true, emails: true },
  { id: 7, born: 'batch', handle: 'Batch', name: 'Batch', command: true, batch: true }, { id: 8, born: 'airanking', handle: 'AIRanking', name: 'AI Ranking', command: true, rank: true }];

test('what an intent says holds over its writer\'s settings, and the last of two that cannot both hold', () => {
  const mine = [ref('answerlengthlong'), ref('effortlow'), ref('aibudgetanswer', '0.50'), ref('aibudgetmonthly', '25')];
  const own = H.settings(ids, mine); assert.deepStrictEqual([own.length, own.effort, own.answer, own.month], ['long', 'low', 0.5, 25]);
  const said = H.settings(ids, mine, [ref('answerlengthshort')]); assert.strictEqual(said.length, 'short'); assert.strictEqual(said.effort, 'low', 'what the intent does not say stays as its writer set it');
  assert.strictEqual(H.settings(ids, mine, [ref('answerlengthshort'), ref('answerlengthlong')]).length, 'long');
  assert.strictEqual(H.settings(ids, mine, [ref('answerlengthstandard')]).length, 'standard', 'an intent can go back to what holds where nothing is chosen');
  assert.strictEqual(H.settings(ids, mine, [ref('deepthinking')]).effort, 'high', 'Deep Thinking is High, by an older name'); assert.strictEqual(H.settings(ids, [], [ref('deepthinking'), ref('quickanswer')]).effort, 'low');
});
test('a setting nobody chose is the choice of it that stands for that on Mench, and one a member chose is theirs', () => {
  const s = H.settings(ids, []); assert.deepStrictEqual([s.policy, s.fallback, s.over, s.delay, s.length, s.effort, s.timeout, s.retry, s.followUps, s.askedBy, s.actions, s.media, s.batchLoops, s.email, s.showCost, s.keeps, s.line, s.depth, s.alerts],
    ['balanced', true, 'stop', 0, 'standard', '', 0, false, true, 'all', 'connections', 'all', false, false, true, true, true, 2, []]);
  const holds = H.MAY.holds, put = (h, usual) => { holds.get(h).usual = usual; };
  put('retryoff', false); put('retryonce', true); put('costshown', false); put('costhidden', true);
  try { const now = H.settings(ids, []); assert.deepStrictEqual([now.retry, now.showCost], [true, false], 'another choice holds for whoever chose none');
    const own = H.settings(ids, [ref('retryoff'), ref('costshown')]); assert.deepStrictEqual([own.retry, own.showCost], [false, true], 'and for nobody who chose');
    assert.strictEqual(H.settings(ids, [], [ref('retryoff')]).retry, false, 'nor for an intent that says otherwise'); } finally { put('retryoff', true); put('retryonce', false); put('costshown', true); put('costhidden', false); }
});
test('a cost and a number of models: the intent\'s own, above or below its writer\'s', () => {
  const mine = [ref('aibudgetanswer', '0.50'), ref('aimaxmodels', '4')];
  const s = H.settings(ids, mine, [ref('aibudgetanswer', '2'), ref('aimaxmodels', '2 models')]); assert.deepStrictEqual([s.answer, s.maxModels, s.inIntent], [2, 2, { answer: 2, maxModels: 2 }]);
  assert.strictEqual(H.settings(ids, mine, [ref('aibudgetanswer', '')]).answer, 0.5, 'a mention with no value sets nothing');
  assert.deepStrictEqual(['0.10', '$2.50', 'US$ 3', '0.10.', '10 cents', 'ten', ''].map(v => H.amountOf('aibudgetanswer', v)), [0.1, 2.5, 3, 0.1, null, null, null], '"10 cents" is not ten dollars');
});
test('budgets, quiet hours, who may ask and the guardrails hold whatever an intent says', () => {
  const mine = [ref('aibudgetdaily', '1'), ref('askedbysiteonly'), ref('aiquiethours', '22:00-07:00')];
  const s = H.settings(ids, mine, [ref('aibudgetdaily', '100'), ref('budgetcheapest'), ref('aiquiethours', '01:00-02:00')]);
  assert.deepStrictEqual([s.day, s.over, s.askedBy, s.quiet], [1, 'stop', 'site', '22:00-07:00']);
});
test('an intent written through a key may only ask for less than its writer allows', () => {
  const mine = [ref('aibudgetanswer', '0.50'), ref('actionsreadonly'), ref('medianone')], key = { byKey: true };
  const more = H.settings(ids, mine, [ref('aibudgetanswer', '5'), ref('actionsasconnections'), ref('mediaall')], key); assert.deepStrictEqual([more.answer, more.actions, more.media], [0.5, 'read', 'none']);
  const less = H.settings(ids, mine, [ref('aibudgetanswer', '0.1'), ref('actionsoff')], key); assert.deepStrictEqual([less.answer, less.actions], [0.1, 'off']);
  assert.strictEqual(H.settings(ids, mine, [ref('actionsasconnections')]).actions, 'connections', 'written by hand, it says so for that intent');
  // a choice with a number allows as much as it says, whichever place it has; where a member chose nothing, the usual one is what they allow
  const depth = (own, said) => H.settings(ids, own.map(h => ref(h)), [ref(said)], key).depth;
  assert.deepStrictEqual([depth([], 'contextsources'), depth([], 'contextall'), depth(['contextall'], 'contextall'), depth(['contextsources'], 'contextnotes')], [1, 2, 3, 1]);
  assert.strictEqual(H.settings(ids, mine, [ref('answerlengthlong')], key).length, 'long', 'a setting that is not on the list of what may only be lowered is said as by anybody');
});
test('the commands of an intent, in the order it says them: the last of two that cannot both hold, and a value where one is written', () => {
  const a = C.read(cmds, [{ entity_in: 1 }, { entity_in: 4 }, { entity_in: 2 }, { entity_in: 3, value: '40' }]);
  assert.deepStrictEqual(a.all.map(x => x.handle), ['StepByStep', 'QuickAnswer', 'VideoLength']); assert.ok(a.quick && !a.deep); assert.deepStrictEqual([a.seconds, a.films, a.names.films], [15, true, 'Video Length']);
  assert.strictEqual(C.read(cmds, [{ entity_in: 3, value: '1' }]).seconds, 2); assert.strictEqual(C.read(cmds, [{ entity_in: 3 }]).seconds, undefined);
  assert.deepStrictEqual(C.read(cmds, [{ entity_in: 5, value: 'ten cents' }]).unread.map(x => x.handle), ['MaxCost']); assert.deepStrictEqual(C.read(cmds, [{ entity_in: 5 }]).unread, [], 'named inside a sentence it is only named');
  assert.deepStrictEqual(C.read([], []), { all: [], names: {}, handles: {}, unread: [] });
});
test('a command with no AI beside it is the Default AI\'s to answer', () => {
  const all = [...cmds, { id: 20, handle: 'Claude', service: {} }];
  assert.ok(C.alone(all, [4]) && C.alone(all, [4, 5, 999]) && C.alone(all, [7])); assert.ok(!C.alone(all, [4, 20]), 'an AI is named'); assert.ok(!C.alone(all, [8]), 'a ranking asks by itself'); assert.ok(!C.alone(all, [6]), 'where an answer goes asks for none'); assert.ok(!C.alone(all, [999]) && !C.alone(all, []));
});
test('a value left out is said before the intent is published', () => {
  const list = [{ k: 'aibudgetanswer', handle: 'MaxCost', kind: { name: 'Decimal', sample: 'US dollars' } }, { k: 'stepbystep', handle: 'StepByStep' }, { k: '', handle: 'AnswerIn', kind: { name: 'Text', sample: 'a language' } }], r = (name, value = '') => ({ sign: '@', name, value });
  assert.strictEqual(C.missing([r('MaxCost'), r('StepByStep')], list).length, 1); assert.strictEqual(C.missing([r('MaxCost', '0.10')], list).length, 0); assert.strictEqual(C.missing([r('MaxCost'), r('maxcost', '0.10')], list).length, 0, 'named in a sentence, and set on a line of its own');
  assert.ok(/a language/.test(C.missing([r('AnswerIn')], list)[0]), 'one Mench added says what it takes too');
});
test('a command that only changes what a model is told needs no code: what it is told is the skill that references it', () => {
  for (const h of ['StepByStep', 'ExplainSimply', 'ProsAndCons', 'DevilsAdvocate', 'AskMeFirst']) assert.ok(!new RegExp("'" + h + "'", 'i').test(ai), h + ' is named in apps/3467924.js');
  assert.ok(M.BARS.AICommandGroups.every(h => /^CommandsOf/.test(h)), 'the window knows the groups, and Mench says what stands in each');
});
// Which settings one intent may set, as Mench has them: a choice of one with its choices, an amount a member has set, and a setting taken off the list
async function onADatabase(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(src('db/' + f));
    const { INCLUDE, ENTITY, DATA_SINGLE } = require('../ids'), add = async (h, id = null) => Number((await q(`SELECT mench.append($1, $1, $1, p_id => $2, p_value => $3) AS id`, [ENTITY, id, '@' + h + '\n\n' + h]))[0].id);
    const put = (up, one, num = null, value = null) => q(`SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_num => $5, p_value => $6)`, [ENTITY, INCLUDE, up, one, num, value]);
    const single = await add('DataSingleChoice', DATA_SINGLE), [one, less, depth, cost, near, all, usual, ana] = await Promise.all(['WhatOneIntentMaySet', 'WhatAgentsMayOnlyLower', 'ContextDepth', 'AIBudgetAnswer', 'ContextSources', 'ContextAll', 'ContextNotes', 'ana'].map(h => add(h))), holds = await add('WhereNothingWasChosen');
    await put(single, depth); await put(one, depth, 1); await put(one, cost, 2); await put(less, cost, 1); await put(depth, near, 1, '8000'); await put(depth, usual, 2, '24000'); await put(holds, usual); await put(depth, all, 3, '100000');
    await put(cost, ana, null, '0.50'); await put(all, ana);      // what a member set for herself stands under the same entities
    const [profile, shows, shown, hidden] = await Promise.all(['AIHarness', 'AIShowCost', 'CostShown', 'CostHidden'].map(h => add(h))); await put(profile, shows, 1); await put(profile, depth, 2); await put(single, shows); await put(shows, shown, 1); await put(shows, hidden, 2); await put(holds, hidden);
    const may = await H.look(q);
    assert.deepStrictEqual([...may.of.values()].map(x => [x.field, x.born, x.allows, x.usual]), [['contextdepth', 'contextsources', 8000, false], ['contextdepth', 'contextnotes', 24000, true], ['contextdepth', 'contextall', 100000, false]]);
    assert.deepStrictEqual([may.amounts, [...may.less]], [['aibudgetanswer'], ['aibudgetanswer']], 'whoever set an amount is no choice of it'); assert.deepStrictEqual([...may.ids].sort((a, b) => a - b), [depth, cost, near, all, usual].sort((a, b) => a - b));
    assert.deepStrictEqual(['costshown', 'costhidden', 'contextnotes', 'contextall'].map(h => [h, may.holds.get(h).field, may.holds.get(h).usual]), [['costshown', 'aishowcost', false], ['costhidden', 'aishowcost', true], ['contextnotes', 'contextdepth', true], ['contextall', 'contextdepth', false]], 'a setting only a member may set is read with them, and which of its choices holds until one is chosen');
    const hers = r => H.settings({ costshown: shown, costhidden: hidden }, r); assert.deepStrictEqual([hers([]).showCost, hers([{ entity_in: shown }]).showCost], [false, true]);
    n++;
  } finally { await pool.end(); }
}
(process.env.MENCH_TEST_PG ? onADatabase(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => { if (!process.exitCode) console.log('commands: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real database)')); }, e => { console.error(e); process.exitCode = 1; });
