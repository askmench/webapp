// History (apps/3445693.js): what is live and what is archived, which together are every interaction there is. Run: node apps/3445693.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG, which is emptied. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), mench = require('../interactions'), ID = require('../ids'), { STATE } = require('./3445693');

(async () => {
  assert.deepStrictEqual(Object.keys(STATE), ['live', 'archived']);
  if (!process.env.MENCH_TEST_PG) return console.log('history: tested without a database');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (text, args) => (await pool.query(text, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const me = ID.ENTITY, write = (type, what) => mench.write(q, me, me, type, what).then(Number), entity = (handle, more = {}) => write(ID.ENTITY, { value: mench.entityOf({ handle }), ...more });
    const fruit = await entity('Fruit'), pear = await entity('Pear'), plum = await entity('Plum'), again = await entity('Pears', { entity_in: pear, replaces: pear });
    const first = await write(ID.INCLUDE, { entity_in: fruit, entity_out: pear }), moved = await write(ID.INCLUDE, { entity_in: fruit, entity_out: pear, num: 2, replaces: first }), gone = await write(ID.INCLUDE, { entity_in: fruit, entity_out: plum });
    await mench.takeBack(q, me, me, gone); const intent = await write(ID.INTENT, { value: '#Eat\nEat a pear' }), said = await write(ID.INTENT, { intent_in: intent, value: '#Eat\nEat two pears', replaces: intent }), [removal] = await q('SELECT max(id) AS id FROM mench.interactions WHERE entity_type = $1', [ID.REMOVAL]);
    const of = async state => (await q(`SELECT c.id FROM mench.interactions c WHERE ${STATE[state]} ORDER BY c.id`)).map(r => Number(r.id)), live = await of('live'), archived = await of('archived'), all = (await q('SELECT id FROM mench.interactions ORDER BY id')).map(r => Number(r.id));
    assert.deepStrictEqual([...live, ...archived].sort((a, b) => a - b), all, 'every interaction is one of the two, and none is both');
    for (const [id, what] of [[fruit, 'an entity as it was written'], [again, 'its newest version'], [moved, 'a link'], [said, 'what an intent says now']]) assert.ok(live.includes(id), what);
    for (const [id, what] of [[pear, 'an earlier version'], [first, 'a link that was changed'], [gone, 'one that was removed'], [Number(removal.id), 'the removal itself'], [intent, 'what an intent said before']]) assert.ok(archived.includes(id), what);
    const [n] = await q('SELECT (SELECT count(*) FROM mench.active_entities) + (SELECT count(*) FROM mench.active_intents) + (SELECT count(*) FROM mench.active_links) AS live'); assert.strictEqual(live.length, Number(n.live), 'as many as Stats counts');
    console.log('history: passed, on a scratch database too');
  } finally { await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
