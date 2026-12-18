// Tests for registry.unlist: users taken off a list as whoever asked; with a time, only a placement written before it,
// so it is done once (New User off the superpower of Ideation, Shervin, 18 December 2026, 2:29 am).
// Run: node registry.unlist.test.js, and with MENCH_TEST_PG naming a scratch database (e.g. "postgres:///mench_unlist")
// also through the real write path. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert');
const registry = require('./registry');
let n = 0;

(async () => {
  // a stand-in ledger: the time a list is given goes to the query as its fourth value, and none without one
  const asked = [];
  const pool = { connect: async () => ({ query: async (sql, args) => { if (!/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql)) asked.push({ sql, args }); return { rows: [] }; }, release() {} }) };
  await registry.unlist(pool, { domain: 2, creator: 2, lists: [['L', ['A'], null], ['L', ['B'], null, '2026-12-18T09:29:00Z']] });
  const finds = asked.filter(a => /FROM mench\.links l JOIN mench\.users g/.test(a.sql));
  assert.deepStrictEqual(finds.map(f => f.args[3]), [null, '2026-12-18T09:29:00Z']);
  assert.ok(/c\.time < \$4::timestamptz/.test(finds[0].sql), 'a placement is held against the time it was written');
  n++;

  // New User: taken off the superpower once, and no longer placed under it on a new ledger
  assert.ok(registry.UNLIST.some(([list, handles, by, before]) => list === 'SuperpowerOfIdeation' && handles.includes('NewSource') && by === 'Shervin' && before));
  assert.ok(!registry.PLACE.some(p => p[0] === 'SuperpowerOfIdeation' && p[1] === 'NewSource'));
  n++;

  if (process.env.MENCH_TEST_PG) await real(process.env.MENCH_TEST_PG);
})().catch(e => { console.error(e); process.exitCode = 1; })
  .then(() => { if (!process.exitCode) console.log('registry, unlist: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for the real write path)')); });

// On a scratch database: db/schema.sql, the users the registry writes with, and a placement from before he asked.
async function real(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path');
  const pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    await q(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));
    const add = async o => Number((await q(`SELECT mench.append(3, $1, $2, p_user_in => $3, p_user_out => $4, p_value => $5, p_id => $6, p_time => $7) AS id`,
      [o.by ?? 3, o.type, o.ui ?? null, o.uo ?? null, o.v ?? null, o.id ?? null, o.at ?? null]))[0].id);
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@users\\n@\\nUsers\\n')`);
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@posts\\n#\\nPosts\\n')`);
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@MENCH\\nM\\nMench\\n')`);
    const user = (h, id) => add({ type: 1, v: '@' + h + '\nx\n' + h + '\n', id });
    await user('Include', 4230); await user('chainvoid', 44395);
    const power = await user('SuperpowerOfIdeation'), app = await user('NewSource'), other = await user('NewIdea'), shervin = await user('Shervin');
    await add({ type: 4230, ui: power, uo: app, at: '2026-12-12T10:00:00Z' });
    await add({ type: 4230, ui: power, uo: other, at: '2026-12-12T10:00:00Z' });
    const under = async () => (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = 4230 ORDER BY user_out`, [power])).map(r => Number(r.user_out));
    const lists = [['SuperpowerOfIdeation', ['NewSource'], 'Shervin', '2026-12-18T09:29:00Z']];

    assert.deepStrictEqual(await registry.unlist(pool, { domain: 3, creator: 3, lists }), ['NewSource']);
    assert.deepStrictEqual(await under(), [other], 'New User off the superpower; the other app stays');
    const [v] = await q(`SELECT creator FROM mench.chains WHERE type = 44395 ORDER BY id DESC LIMIT 1`);
    assert.strictEqual(Number(v.creator), shervin, 'taken back as the one who asked');

    // placed under it again after he asked: the next start leaves it
    await add({ type: 4230, ui: power, uo: app });
    assert.deepStrictEqual(await registry.unlist(pool, { domain: 3, creator: 3, lists }), []);
    assert.deepStrictEqual(await under(), [app, other].sort((a, b) => a - b));
    n++;
  } finally { await pool.end(); }
}
