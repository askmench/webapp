/* What was told of the test cases that fail stands on Mench, each part of it a link of its own (apps/3904955.told.js). */
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), { INCLUDE, REMOVAL } = require('../ids'), born = require('../born');
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
const APP = 1, TOLD = 2, AGAIN = 3, HOME = 9, CASES = [{ id: 21, handle: 'TestJoin' }, { id: 22, handle: 'TestPay' }];
const world = (ids = { testcases: APP, testcasestold: TOLD, testcasestoldagain: AGAIN }) => { const links = []; let at = 100; born.idsOf = async () => ids;
  const q = async (sql, a = []) => writes(sql, a, c => { const i = links.findIndex(l => l.id === Number(c.replaces)); if (i >= 0) links.splice(i, 1); if (c.type !== REMOVAL) links.push({ id: ++at, entity_in: null, entity_out: null, intent_in: null, intent_out: null, num: null, value: null, ...c }); return at; }) || (/active_entities/.test(sql) ? CASES.filter(fits(sql, a)) : links.filter(fits(sql, a)));
  return { links, says: () => links.map(l => [l.entity_in, l.entity_out, l.num || 0, l.value || '']).sort((x, y) => x[0] - y[0] || x[1] - y[1]), ...require('./3904955.told')({ q, home: () => HOME }) }; };
(async () => {
  const since = Date.parse('2026-12-31T10:00:00.000Z');
  await test('since when and how many, and each case that failed, are links of their own, and read back by the next server', async () => {
    const w = world(); assert.strictEqual(await w.read(), null); await w.keep({ since, count: 2, grew: false }, ['TestJoin', 'TestPay']);
    assert.deepStrictEqual(w.says(), [[TOLD, HOME, 2, '2026-12-31T10:00:00.000Z'], [TOLD, 21, 0, ''], [TOLD, 22, 0, '']]); assert.ok(w.links.every(l => l.type === INCLUDE)); assert.deepStrictEqual(await w.read(), { since, count: 2, grew: false });
  });
  await test('one that passes again goes, that it grew is said beside it, and all of it is taken back once all is well', async () => {
    const w = world(); await w.keep({ since, count: 1, grew: false }, ['TestJoin']); await w.keep({ since, count: 1, grew: true }, ['TestPay']); assert.deepStrictEqual(w.says(), [[TOLD, HOME, 1, '2026-12-31T10:00:00.000Z'], [TOLD, 22, 0, ''], [AGAIN, HOME, 0, '']]); assert.strictEqual((await w.read()).grew, true);
    await w.keep(null, ['TestPay']); assert.deepStrictEqual(w.links, []); assert.strictEqual(await w.read(), null);
  });
  await test('one value from before is read, and a Mench that lacks the lists says nothing', async () => {
    const w = world(); w.links.push({ id: 5, type: INCLUDE, entity_in: TOLD, entity_out: HOME, intent_in: null, intent_out: null, num: null, value: '2026-12-31T10:00:00.000Z 4 1\n@TestJoin' }); assert.strictEqual((await w.read()).since, since); await w.keep(null, []); assert.deepStrictEqual(w.links, []);
    const none = world({ testcases: APP }); assert.deepStrictEqual([await none.read(), await none.keep({ since, count: 1, grew: false }, [])], [null, 0]);
  });
  console.log('what was told of the test cases: ' + n + ' tests passed');
})();
