'use strict';
// The messages of a thread: each answers the first one, and the number on that link is the second it was sent (listorder.js, WHEN). With a scratch
// PostgreSQL database named in MENCH_TEST_PG: which is the newest, and what stands above a message.  What Mench is, in full: https://mench.com/about
const fs = require('fs'), path = require('path'), assert = require('assert'), { NEWEST, sent } = require('./listorder'), { up } = require('./apps/7723776.conversation'), Mench = require('./engine/mench.js');

// written in the text of a message, "+#Thread 1766690400.52188": after a #reference only a moment is its value, and other words stay words
const names = { entities: new Map(), intents: new Map([[5, { id: 5 }]]), entity: () => null, intent: () => null }, value = line => Mench.read(names, line).refs[0].value;
assert.deepStrictEqual([value('+#5 1766690400.52188'), value('+#5 1766690400'), value('+#5 I agree'), value('+#5 12.5'), value('see +#5 1766690400')], ['1766690400.52188', '1766690400', null, null, null]);
assert.deepStrictEqual([sent('1766690400.52188'), sent('1766690400'), sent('12.5'), sent(null)], [1766690400, 1766690400, 0, 0]);

(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('thread: tested without a database');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (text, args) => (await pool.query(text, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    // a thread begun by 1000, brought in by the connection 7: three messages, the last of which was written before one sent earlier; then an answer a member
    // wrote to the first, and one a stranger made to look like the newest message
    const T = 1766690400, link = (id, by, from, to, num) => q('INSERT INTO mench.active_links (id, entity_type, entity_creator, intent_in, intent_out, num) VALUES ($1, 31834, $2, $3, $4, $5)', [id, by, from, to, num]);
    await link(1, 7, 1001, 1000, T + 60); await link(2, 7, 1003, 1000, T + 300); await link(3, 7, 1002, 1000, T + 120); await link(4, 9, 1004, 1000, 3); await link(5, 9, 1005, 1000, T + 900); await link(6, 9, 1006, 1003, 2);
    const newest = async (head, by) => Number((await q(`SELECT ${NEWEST('$1', '$2')} AS id`, [head, by]))[0].id) || 0;
    assert.deepStrictEqual([await newest(1000, [7]), await newest(1000, [7, 9]), await newest(1003, [7])], [1003, 1005, 0], 'the reply with the highest number, of those the connection wrote');
    const above = async id => (await up(q, id)).map(x => x.id);
    assert.deepStrictEqual([await above(1003), await above(1001), await above(1004), await above(1006)], [[1002, 1001, 1000], [1000], [1000], [1003, 1002, 1001, 1000]], 'above a message stands the one sent before it, down to the first; above any other answer, what it answers');
    console.log('thread: tested on a database');
  } finally { await pool.end(); }
})().catch(e => { console.error('FAILED: ' + (e && e.message)); process.exitCode = 1; });
