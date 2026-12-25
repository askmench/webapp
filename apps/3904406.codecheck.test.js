// node apps/3904406.codecheck.test.js: what a run of the code check's loop logs from its report
'use strict';
const assert = require('assert'), test = require('node:test');
const check = require('./3904406.codecheck'), loops = require('./3904406');
const { news } = check;
const NOW = Date.parse('2026-12-27T14:00:00Z'), ago = hours => new Date(NOW - hours * 3600000).toISOString();
const report = (...runs) => ({ runs });
const changed = (hours, ...changes) => ({ at: ago(hours), result: 'changed', changes: changes.map(([commit, says]) => ({ commit, says })) });
const logged = (data, before) => loops.outcome({ more: [news(data, before, NOW)] });

test('what is new is logged: the changes, each with its commit, and what was left to decide', () => {
  const o = logged(report({ ...changed(3, ['1a2b3c4', 'The menus of X are read from the ledger']), left: ['whether the texts of the site become intents'] }));
  assert.strictEqual(o.state, 'found');
  assert.strictEqual(o.value, 'changed the code: The menus of X are read from the ledger (1a2b3c4). Not done: left for you to decide: whether the texts of the site become intents');
});

test('what an earlier view says is not logged again, and a check that found nothing is a blank view', () => {
  const data = report({ at: ago(3), result: 'nothing' }, { ...changed(27, ['1a2b3c4', 'A']), left: ['B'] });
  const first = logged(data, '');
  assert.strictEqual(first.value, 'changed the code: A (1a2b3c4). Not done: left for you to decide: B');
  const again = logged(data, first.value);
  assert.deepStrictEqual([again.state, again.value], ['none', null]);
  assert.strictEqual(logged(report({ at: ago(2), result: 'nothing' })).state, 'none');
});

test('a check that did not run, or did not finish, is never read as nothing new', () => {
  assert.strictEqual(logged(report()).value, 'the code check has not reported yet');
  assert.strictEqual(logged(null).state, 'trouble');
  const late = logged(report({ at: ago(31), result: 'nothing' }));
  assert.deepStrictEqual([late.state, late.value], ['trouble', 'the code check has not reported since 2026-12-26']);
  assert.strictEqual(logged(report({ at: ago(2), result: 'failed', why: 'the tests failed before any change' })).value, 'the last code check did not finish: the tests failed before any change');
  assert.strictEqual(logged(report({ at: ago(2), result: 'failed' })).value, 'the last code check did not finish: no reason was given');
});

test('a report older than two weeks is not logged, and what a line holds is one line', () => {
  const o = logged(report({ at: ago(2), result: 'nothing' }, changed(15 * 24, ['0000000', 'old'])));
  assert.strictEqual(o.state, 'none');
  assert.strictEqual(logged(report(changed(1, ['abc', 'two\n  lines']))).value, 'changed the code: two lines (abc)');
});

test('the report is read from the address on the loop\'s reference to @CodeCheck, after what earlier runs said', async () => {
  const asked = [], value = 'https://raw.githubusercontent.com/askmench/webapp/code-check-log/runs.json';
  const idOf = async handle => handle === 'CodeCheck' ? 9 : 7;
  const q = async (sql, args) => /intent_in = \$1/.test(sql) ? (args[0] === 5 && args[1] === 9 ? [{ value: value + ' and words' }] : []) : /intent_out = \$1/.test(sql) ? [{ value: 'changed the code: A (1a2b3c4)' }] : [];
  const run = check({ q, idOf, ask: async url => { asked.push(url); return { status: 200, data: report(changed(1, ['1a2b3c4', 'A'], ['5d6e7f8', 'B'])) }; } });
  const got = await run.loopRun({ intent: 5 }, NOW);
  assert.deepStrictEqual([asked, got], [[value], { found: ['changed the code: B (5d6e7f8)'], trouble: [] }]);
  assert.deepStrictEqual((await run.loopRun({ intent: 6 }, NOW)).trouble, ['the code check has no address to read its report from']);
  const broken = check({ q, idOf, ask: async () => ({ status: 404, data: null }) });
  assert.deepStrictEqual((await broken.loopRun({ intent: 5 }, NOW)).trouble, ['the report of the code check could not be read (404)']);
});
