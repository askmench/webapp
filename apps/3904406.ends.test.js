// When a loop ends by itself (apps/3904406.ends.js). With a scratch PostgreSQL database named in MENCH_TEST_PG also on a real one. Run: node apps/3904406.ends.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), Ends = require('./3904406.ends'), N = Number;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
(async () => {
  await test('it goes on while one thing it works toward is not done, and says which were done, or whose day is past, once all of them are', () => {
    const fix = { title: 'Fix the heater' }, fill = { title: 'Fill the homes' }; assert.strictEqual(Ends.why({ towards: [fix], most: 0, spent: 3 }), ''); assert.strictEqual(Ends.why({ towards: [{ ...fix, done: true }, fill] }), ''); assert.strictEqual(Ends.why({}), '', 'one that works toward nothing runs until it is paused');
    assert.strictEqual(Ends.why({ towards: [{ ...fix, done: true }, { ...fill, past: true }] }), 'it ended: “Fix the heater”, “Fill the homes” is done'); assert.strictEqual(Ends.why({ towards: [{ ...fill, past: true }] }), 'it ended: the day of “Fill the homes” is past');
  });
  await test('it ends at the amount its writer set, and never for one they did not', () => {
    assert.strictEqual(Ends.why({ most: 5, spent: 4.99 }), ''); assert.strictEqual(Ends.why({ most: 5, spent: 5.004 }), 'it ended: it has cost 5.00 US dollars, the most its writer set'); assert.strictEqual(Ends.why({ most: 0, spent: 900 }), '');
  });
  await test('the last day it holds is its last, whatever else stands there; and so is the day it was to be checked, until its writer says', () => {
    assert.strictEqual(Ends.why({ over: { day: '2027-03-01', asked: false }, most: 5, spent: 9 }), 'it ended: 2027-03-01 was the last day it held'); assert.strictEqual(Ends.why({ over: { day: '2027-03-01', asked: true } }), 'it ended: it was to be checked on 2027-03-01, and its writer has not said whether it still holds');
  });
  if (process.env.MENCH_TEST_PG) {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), mench = require('../interactions'), ID = require('../ids'); class Say extends Error {}
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
      const entity = async h => N((await q('SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id', ['@' + h + '\nfar fa-flag\n' + h]))[0].id), intent = async (by, tag) => N((await q('SELECT mench.append(12274, $1, $2, p_value => $3) AS id', [by, ID.INTENT, '#' + tag + '\n' + tag]))[0].id), bo = await entity('Bo'), list = await entity('LoopMayCost'); born.forget();
      const loop = await intent(bo, 'Ask'), fix = await intent(bo, 'Fix'), fill = await intent(bo, 'Fill'), read = await intent(bo, 'Read'), state = { fix: false, far: 0.4, pace: 'track', spent: 1.5 }, me = { id: bo, handle: 'Bo' }, site = { id: 12274 };
      const ends = Ends({ q, born, Say, under: async (who, ids) => new Map([[ids[0], [{ id: fix, task: true, done: state.fix }, { id: fill, task: true, done: false }, { id: read, done: false }]]]), goals: async () => [{ id: fill, far: state.far, pace: state.pace }], titles: async ids => new Map(ids.map(id => [id, { tag: 't' + id, title: id === fix ? 'Fix it' : 'Fill it' }])), spent: async () => state.spent });
      await test('what it works toward are the tasks and the goals it leads to, and no other step; a goal is done once it is reached', async () => {
        assert.deepStrictEqual((await ends.of(me, loop)).towards.map(t => [t.title, t.goal, t.far, t.done, t.past]), [['Fix it', undefined, undefined, undefined, undefined], ['Fill it', true, 0.4, undefined, undefined]]); assert.strictEqual(Ends.why(await ends.of(me, loop)), ''); state.fix = true; state.far = 1; assert.strictEqual(Ends.why(await ends.of(me, loop)), 'it ended: “Fix it”, “Fill it” is done'); state.fix = false;
      });
      await test('the most it may cost is the value of its place on the list, set once, changed and taken back by whoever wrote it', async () => {
        assert.deepStrictEqual([(await ends.of(me, loop)).most, await ends.set(site, me, loop, '1.25'), await ends.set(site, me, loop, 1.25), (await ends.of(me, loop)).most], [0, 1, 0, 1.25]); assert.strictEqual(Ends.why(await ends.of(me, loop)), 'it ended: it has cost 1.50 US dollars, the most its writer set');
        assert.strictEqual(await ends.set(site, me, loop, 3), 1); assert.strictEqual((await mench.links(q, { entity_type: ID.LISTED_INTENT, entity_out: list, intent_out: loop }, 'id')).length, 1); assert.deepStrictEqual([await ends.set(site, me, loop, ''), (await ends.of(me, loop)).most, await ends.set(site, me, loop, 0)], [1, 0, 0]); for (const bad of [-1, 'x', 1e9]) await assert.rejects(ends.set(site, me, loop, bad), Say);
      });
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); born.forget(); }
  }
  if (!process.exitCode) console.log('when a loop ends: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real one)'));
})();
