// Tests for apps/3904955.protocol.js: what came last keeps to the protocol. Run: MENCH_TEST_PG=postgres://…/scratch node apps/3904955.protocol.test.js
// The cases are asked of a Mench made for it, first as it is, and then with what each has to find put into it past the one way there is to write.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { RUN } = require('./3904955.protocol');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
(async () => {
  await test('each says in numbers what it looked at', async () => {
    const x = { q: async sql => (/lag\(time\)/.test(sql) ? [{ n: 20000, ahead: 0, back: 0 }] : /pg_stat_user_tables/.test(sql) ? [{ name: 'active_links', live: 900, dead: 100 }] : /pg_stat_activity/.test(sql) ? [{ min: 2 }] : []) };
    for (const [h, run] of Object.entries(RUN)) { const r = await run(x); assert.ok(r.ok && /\d/.test(r.says), h + ': ' + r.says); }
    const full = await RUN.TestDatabaseTidy({ q: async sql => (/pg_stat_user_tables/.test(sql) ? [{ name: 'active_links', live: 1000, dead: 900 }, { name: 'interactions', live: 9000, dead: 10 }] : [{ min: 14 }]) }); assert.ok(!full.ok && /active_links \(900 \/ 1,900\)/.test(full.says) && /reading for 14 minutes/.test(full.says) && !/interactions \(/.test(full.says), full.says);
  });
  if (process.env.MENCH_TEST_PG) {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    await test('on a Mench as it is made nothing is found', async () => { for (const [h, run] of Object.entries(RUN)) { const r = await run({ q }); assert.ok(r.ok, h + ': ' + r.says); } });
    await test('a link whose end is gone is found, and named by its number', async () => {
      const [l] = await q('SELECT id, entity_out FROM mench.active_links WHERE entity_out IS NOT NULL ORDER BY id DESC LIMIT 1'), [u] = await q('DELETE FROM mench.active_entities WHERE id = $1 RETURNING *', [l.entity_out]); const r = await RUN.TestLinksLeadSomewhere({ q }); assert.ok(!r.ok && r.says.includes(String(l.id)), r.says); assert.ok(u);
    });
    await test('two that take the place of one, and a time that goes back, are found', async () => {
      const [c] = await q('SELECT * FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) >= 2 ORDER BY id DESC LIMIT 1'), more = (id, time, type = c.entity_type) => q('INSERT INTO mench.interactions (id, time, entity_domain, entity_creator, entity_type, entity_app, replaces) VALUES ($1, $2, $3, $4, $5, $6, $7)', [id, time, c.entity_domain, c.entity_creator, type, c.entity_app, c.id]), n = Number(c.id) + 1000;
      await more(n, new Date(Date.now() - 1000)); assert.ok((await RUN.TestReplacedOnce({ q })).ok); await more(n + 2, new Date(Date.now() - 1000), require('../ids').REMOVAL); assert.ok((await RUN.TestReplacedOnce({ q })).ok, 'what was changed once can still be blanked'); await more(n + 1, new Date(Date.now() - 600000)); const twice = await RUN.TestReplacedOnce({ q }); assert.ok(!twice.ok && twice.says.includes(String(c.id)), twice.says);
      const back = await RUN.TestTimeGoesOn({ q }); assert.ok(!back.ok && /and 1 an earlier one/.test(back.says), back.says);
    });
    await pool.end();
  }
  console.log('what keeps to the protocol: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})();
