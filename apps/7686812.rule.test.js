// Mass Edit Links: a change of many values said once, as a rule (7686812.rule.js), and by an AI model with each change listed before the yes (7686812.acts.js). Run: node --test apps/7686812.rule.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { readHow, readWhich, readRules, applied, worked, sayHow } = require('./7686812.rule'), pub = require('../publish');
const ROWS = [['Clean 1 Bedroom', '90'], ['Clean Studio', '100 CAD'], ['Clean Hourly', '45'], ['Deep Clean', '1,250.50'], ['By Agreement', 'ask'], ['New', '']].map(([title, value], i) => ({ n: i + 1, title, value }));
const made = text => Object.fromEntries(worked(readRules(text), ROWS).map(x => [x.n, x.to]));

test('a number with a sign is a change for every value, and only the number in it changes', () => {
  assert.deepStrictEqual(made('+5'), { 1: '95', 2: '105 CAD', 3: '50', 4: '1,255.50' }); assert.deepStrictEqual(made('-10%'), { 1: '81', 2: '90 CAD', 3: '40.5', 4: '1,125.45' });
  assert.deepStrictEqual(made('+7% ~5'), { 1: '95', 2: '105 CAD', 3: '50', 4: '1,340' }, 'one after another'); assert.deepStrictEqual(made('x2'), { 1: '180', 2: '200 CAD', 3: '90', 4: '2,501' });
  assert.deepStrictEqual(made('=100'), { 1: '100', 3: '100', 4: '100', 5: '100', 6: '100' }, 'a value without a number is given one, and what is so already is left out'); assert.deepStrictEqual(made('="ask first"')[5], 'ask first'); assert.strictEqual(made('=""')[1], '');
  for (const t of ['5', 'raise it by 5', '+5 dollars', '~0', '+', '', 'x5%']) assert.strictEqual(readHow(t), null, t); assert.strictEqual(applied('-3 °C', readHow('+5')), '2 °C');
  assert.deepStrictEqual([['87.50', '+5'], ['87.50', '+2.5'], ['95', '+7%'], ['1,250.50', '+10%'], ['$87.50 flat', '-10%'], ['12.345', '+1'], ['', '=95'], ['99.99', '+0.006']].map(([v, h]) => applied(v, readHow(h))), ['92.50', '90', '101.65', '1,375.55', '$78.75 flat', '13.345', '95', '100'], 'a price keeps its cents');
});

test('which ones: by words of the title, by the number, by their place, and all of it has to hold', () => {
  assert.deepStrictEqual(made('"1 bedroom", "studio" : +5'), { 1: '95', 2: '105 CAD' }); assert.deepStrictEqual(made('!"clean" : =1'), { 5: '1', 6: '1' }); assert.deepStrictEqual(made('"clean" & > 95 : +1'), { 2: '101 CAD', 4: '1,251.50' }); assert.deepStrictEqual(made('[1, 3] : =50'), { 1: '50', 3: '50' });
  assert.deepStrictEqual(made('"studio" : +10\n* : +5'), { 1: '95', 2: '110 CAD', 3: '50', 4: '1,255.50' }, 'the first line that holds'); assert.deepStrictEqual(made('= 45 : =50'), { 3: '50' }); assert.deepStrictEqual(made('"clean: weekly" : +5'), {}, 'a colon inside the words');
  for (const t of ['clean', '"clean" or "studio"', '> many', '']) assert.strictEqual(readWhich(t), null, t);
});

test('what a model answers is read line by line, and what is no rule changes nothing', () => {
  assert.deepStrictEqual(readRules('Here are the rules:\n- `"studio" : +10`\n- * : +5\n').map(r => r.line), ['"studio" : +10', '* : +5']); assert.deepStrictEqual(readRules('? Which of them do you mean: the templates'), []); assert.deepStrictEqual(readRules('All of them become 95'), []);
  assert.deepStrictEqual([readRules('[ "\\"2B\\": +10% ~5" ]'), readRules('```\n"studio" : +10\n* : +5\n```'), readRules('["\\"studio\\" : +10", "* : +5"]'), readRules('[1, 3] : =50')].map(l => l.map(r => r.line)), [['"2B": +10% ~5'], ['"studio" : +10', '* : +5'], ['"studio" : +10', '* : +5'], ['[1, 3] : =50']], 'some write the lines into a list, or between three backticks');
  assert.deepStrictEqual(['+5', '-10%', '+7% ~5', '=95', '="ask"', '=""', 'x2'].map(t => sayHow(readHow(t))), ['5 more', '10 percent less', '7 percent more, to the nearest 5', 'becomes “95”', 'becomes “ask”', 'is emptied', '2 times as much']);
});

test('an AI model lists each change before the yes, and does just that after it', async () => {
  const saved = [], all = ROWS.map(x => ({ intent: 'T' + x.n, title: x.title, k: 0, value: x.value })); let asked = null;
  const values = { work: async (site, me, of, o) => { asked = { of, ...o }; const r = readRules(o.rule); if (!r.length) throw new pub.Say('Write +5'); return { ok: true, of: all.length, changes: worked(r, all.map((x, i) => ({ ...x, n: i + 1 }))).map(({ intent, title, k, value, to }) => ({ intent, title, k, was: value, value: to })), says: sayHow(r[0].how) }; },
    save: async (site, me, of, { changes }) => { saved.push(...changes.map(c => [c.intent, c.was, c.value])); return { values: changes.length, skipped: [] }; } };
  const [does] = require('./7686812.acts')({ values, Say: pub.Say, Refuse: pub.Refuse }), me = { id: 1 }, site = { id: 2 }; assert.strictEqual(does.key, 'change_many_values');
  const p = await does.plan(null, { of: '@FixedPayoutCAD', how: '+5', which: '"1 bedroom", "studio"', of_kind: 'templates' }, { me, site }); assert.deepStrictEqual(asked, { of: 'FixedPayoutCAD', rule: '"1 bedroom", "studio" : +5', kind: 'template' });
  assert.deepStrictEqual([p.on, p.says, p.shows], ['@FixedPayoutCAD', 'Change 2 of the 6 values of @FixedPayoutCAD: each 5 more', [{ path: '@FixedPayoutCAD', what: 'change', lines: ['+Clean 1 Bedroom: 90 → 95', '+Clean Studio: 100 CAD → 105 CAD'] }]]); assert.deepStrictEqual(saved, [], 'nothing before the yes');
  const r = await does.run(null, p.with, { me, site }); assert.deepStrictEqual([r.said, r.address, saved], ['Changed 2 values', '/@FixedPayoutCAD', [['T1', '90', '95'], ['T2', '100 CAD', '105 CAD']]]);
  all[0].value = '80'; await assert.rejects(does.run(null, p.with, { me, site }), /changed meanwhile/); assert.strictEqual(saved.length, 2, 'what was listed is no longer so: nothing is changed');
  await assert.rejects(does.plan(null, { of: 'X', how: '+5', which: '"villa"' }, { me, site }), /None of its 6 values/); await assert.rejects(does.plan(null, { of: 'X', how: 'more' }, { me, site }), /Write \+5/);
});
