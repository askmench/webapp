// Tests for apps/5706136.js: what is said of an answer that did not come, or is still on its way, is a link for each thing. With MENCH_TEST_PG, the name of a scratch database, on a Mench. Run: node apps/5706136.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), N = Number;
const F = require('./5706136'), { WHY } = require('./5705434'), born = require('../born'), mench = require('../interactions'), ID = require('../ids'), { saysFor } = require('../listed');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e)); process.exitCode = 1; } };

(async () => {
  await test('what stopped it is an entity, by its number, and nothing else is in that value', () => {
    assert.strictEqual(F.whySays('busy'), WHY.busy); assert.strictEqual(F.whySays('something no entity stands for'), WHY.error); assert.ok(/^@\d+$/.test(F.whySays('error')));
    assert.strictEqual(F.modelSays(' claude fable 5 '), 'claudefable5'); assert.deepStrictEqual(F.tookSays({ input: 3200.4, output: 16000, cost: 0.66561234 }), { input: 3200, output: 16000, cost: 0.665612 }); assert.deepStrictEqual([F.tookSays(null), F.tookSays({ input: 4 })], [{}, { input: 4, output: 0, cost: null }]);
  });
  await test('a row is read as its links say it', () => {
    const row = (value, more = {}) => ({ value, model: null, asks: null, input: null, output: null, cost: null, masked: null, limited: null, ...more }), none = { model: '', asks: 0, took: null, masked: '', limited: false };
    assert.deepStrictEqual(F.read(row(WHY.error, { model: 'm-1', input: '3200', output: '0', cost: '0.5' })), { ...none, model: 'm-1', why: 'error', took: { input: 3200, output: 0, cost: 0.5 } });
    assert.deepStrictEqual(F.read(row(WHY.trial, { input: '40', output: '12' })).took, { input: 40, output: 12, cost: null }, 'no price for it'); assert.deepStrictEqual(F.read(row(WHY.waits, { asks: '12' })), { ...none, why: 'waits', asks: 12 }); assert.deepStrictEqual(F.read(row('its-name', { limited: '' })).limited, true);
  });
  if (process.env.MENCH_TEST_PG) await test('on a Mench: written, read, counted and taken back, with all that is said of it', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
      const site = ID.ENTITY, U = {}, entity = async h => (U[h] = await mench.write(q, site, site, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) })), intent = async h => (U[h] = await mench.write(q, site, U.Me, ID.INTENT, { value: '#' + h + '\n' + h }));
      for (const h of ['FailedAnswer', 'BatchRun', 'Me', 'Payer', 'Luna', 'Astra']) await entity(h); await intent('Kettle'); await intent('Teapot');
      const list = U.FailedAnswer, rows = async (who, where = {}) => (await mench.links(q, { with: { c: 'id' }, if: saysFor('l', ':list', ':me'), ...where, given: { list, me: who, ...await F.given(q) } }, 'l.id, l.num AS app, l.intent_out AS intent, l.value, c.time, ' + F.SAID, 'l.id')).map(r => ({ link: N(r.id), app: N(r.app), intent: N(r.intent), ...F.read(r) })), all = async () => N((await mench.links(q, {}, 'count(*) AS n'))[0].n), from = await all();
      // before its lists are there, only what stopped it is said
      const early = await F.note(q, site, U.Me, { list, who: U.Me, intent: U.Kettle, app: U.Luna, value: F.whySays('busy'), says: { model: 'luna' } }); assert.deepStrictEqual((await rows(U.Me)).map(r => [r.why, r.model]), [['busy', '']]); await F.drop(q, site, U.Me, [early]); assert.strictEqual(await all(), from);
      for (const h of Object.values(F.BESIDE)) await entity(h); born.forget();
      // two models of one app at one intent, each with its own; one that no intent asked; and what somebody else's key paid
      const a = await F.note(q, site, U.Me, { list, who: U.Me, intent: U.Kettle, app: U.Luna, value: F.whySays('empty'), says: { model: 'luna', ...F.tookSays({ input: 900, output: 0, cost: 0.001 }) } }), b = await F.note(q, site, U.Me, { list, who: U.Me, intent: U.Kettle, app: U.Luna, value: F.whySays('credit'), says: { model: 'terra' } });
      await F.note(q, site, U.Me, { list, who: U.Me, app: U.Astra, value: F.whySays('trial'), says: { model: 'astra', ...F.tookSays({ input: 40, output: 12, cost: null }) } }); await F.note(q, site, U.Me, { list, who: U.Payer, intent: U.Kettle, app: U.Luna, value: F.whySays('lent'), says: { model: 'luna', ...F.tookSays({ input: 5, output: 6, cost: 0.2 }) } });
      assert.deepStrictEqual((await rows(U.Me)).map(r => [r.app, r.intent, r.why, r.model, r.took]), [[U.Luna, U.Kettle, 'empty', 'luna', { input: 900, output: 0, cost: 0.001 }], [U.Luna, U.Kettle, 'credit', 'terra', null], [U.Astra, 0, 'trial', 'astra', { input: 40, output: 12, cost: null }]]);
      assert.deepStrictEqual((await rows(U.Payer)).map(r => [r.why, r.took.cost]), [['lent', 0.2]]); assert.ok((await mench.links(q, { entity_out: list }, 'value')).every(l => /^@\d+$/.test(l.value)), 'one thing in each value');
      // how often each model did not answer, counted by the database
      const counted = await mench.links(q, { intent_in: mench.NONE, if: saysFor('l', ':list', ':me'), by: '1, 2', given: { list, me: U.Me, ...await F.given(q) } }, `l.num AS app, ${F.MODEL} AS model, count(*)::int AS n`, '2'); assert.deepStrictEqual(counted.map(r => [N(r.app), r.model, r.n]), [[U.Astra, 'astra', 1], [U.Luna, 'luna', 1], [U.Luna, 'terra', 1]]);
      await F.drop(q, site, U.Me, [a]); assert.deepStrictEqual((await rows(U.Me)).map(r => r.model), ['terra', 'astra']); assert.strictEqual(N((await mench.links(q, { num: a }, 'count(*) AS n'))[0].n), 0, 'nothing of it is left'); await F.drop(q, site, U.Me, [b]);
      // one at a batch service
      const batch = await F.note(q, site, U.Me, { list: U.BatchRun, who: U.Me, intent: U.Teapot, app: U.Luna, value: 'batch_1', says: { model: 'luna', masked: 'mark', limited: true } }); let [r] = await mench.links(q, { id: batch, given: await F.given(q) }, 'l.value, ' + F.SAID); assert.deepStrictEqual([r.value, r.model, r.masked, r.limited, r.cost], ['batch_1', 'luna', 'mark', '', null]); await F.drop(q, site, U.Me, [batch]);
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
  });
  console.log(process.exitCode ? 'failed answers: some tests failed' : 'failed answers: ' + passed + ' tests passed');
})();
