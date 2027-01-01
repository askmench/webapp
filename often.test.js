// How often somebody may do a thing (often.js). Run: node often.test.js
'use strict';
const assert = require('assert'), often = require('./often');
let t = 0; const may = often(2, { now: () => t });
assert.deepStrictEqual([may('a'), may('a'), may('a'), may('b')], [true, true, false, true], 'twice an hour, each for themselves');
t = 3599999; assert.strictEqual(may('a'), false); t = 3600000; assert.strictEqual(may('a'), true, 'an hour later again'); assert.deepStrictEqual(may.did('a'), [3600000]);
assert.strictEqual(may('a', 1), false, 'another most, this time'); assert.strictEqual(may('c', 10, 3), true); assert.strictEqual(may.did('c').length, 3, 'several at once');
may.back('c'); assert.strictEqual(may.did('c').length, 2, 'the last is not counted after all'); may.back('c'); may.back('c'); may.back('nobody'); assert.deepStrictEqual(may.did('c'), []); assert.ok(may('c') && may('c') && !may('c'));
const minute = often(1, { span: 60000, now: () => t }); assert.strictEqual(minute(1), true); t += 60000; assert.strictEqual(minute(1), true);
for (let i = 0; i < 6000; i++) may('x' + i); t += 3600000; may('y'); assert.deepStrictEqual(may.did('x1'), [], 'whoever did nothing within the hour is forgotten');
// what was done before this server was there, from what stands on Mench
if (process.env.MENCH_TEST_PG) (async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), mench = require('./interactions'), ID = require('./ids'), born = require('./born'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 1 }), q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE', []); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'), []); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`, []);
    const entity = async (/** @type {string} */ h) => mench.write(q, 12274, 12274, ID.ENTITY, { value: '@' + h + '\n\n' + h }), [ann, bo, talks, work] = [await entity('Ann'), await entity('Bo'), await entity('Messages'), await entity('tasks')];
    const does = async (/** @type {number} */ by, /** @type {number} */ app, /** @type {string} */ tag) => Number((await q('SELECT mench.append_via($1, 12274, $2, $3, p_value => $4) AS id', [app, by, ID.INTENT, '#' + tag + '\n' + tag]))[0].id);
    for (const [by, app, tag] of [[ann, talks, 'One'], [ann, talks, 'Two'], [ann, work, 'Three'], [bo, work, 'Four'], [ann, 0, 'Five']]) await does(/** @type {number} */ (by), /** @type {number} */ (app), /** @type {string} */ (tag));
    const one = (await mench.intents(q, { named: 'One' }, 'id, version'))[0]; await mench.write(q, 12274, ann, ID.INTENT, { intent_in: one.id, value: '#One\nOnce more', replaces: one.version });
    const messages = often(2, { of: { type: ID.INTENT, app: 'Messages', anew: false } }), others = often(9, { of: { type: ID.INTENT, not: ['Messages'] } }), fresh = often(9, { of: [{ type: ID.INTENT, app: 'Messages', as: who => who + ':message' }, { type: ID.INTENT, app: 'tasks', as: who => who + ':task' }] }), asked = often(9, { of: async () => [{ who: bo, at: Date.now() - 1000 }, { who: bo, at: Date.now() - 2 * 3600000 }] }), none = often(1);
    others(bo); others(bo); others(bo); assert.ok(await often.look(q, born.idsOf) >= 5);
    assert.deepStrictEqual([messages.did(ann).length, messages(ann), messages.did(bo).length, messages(bo)], [2, false, 0, true], 'two messages within the hour are two, and one that was changed is no third'); assert.deepStrictEqual([others.did(ann).length, others.did(bo).length], [1, 3], 'what this server has counted more of itself stands');
    assert.deepStrictEqual([fresh.did(ann + ':message').length, fresh.did(ann + ':task').length, asked.did(bo).length, none(ann)], [2, 1, 1, true]); await often.look(q, born.idsOf); assert.strictEqual(messages.did(ann).length, 2, 'read twice, nothing counts twice');
  } finally { born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE', []).catch(() => {}); await pool.end(); }
  console.log('often: and what was done before this server was there, as Mench has it');
})().catch(e => { console.error(e); process.exit(1); });
console.log('often: so many in an hour, each for themselves');
