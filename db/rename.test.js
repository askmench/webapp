// A database made under the older names is given those of today, and is then what a new one is (db/rename.js).
// Run: node db/rename.test.js, and with a scratch database in MENCH_TEST_PG (it is emptied) on one too. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { rename, letGo, today, text: said } = require('./rename'), { SCHEMA, under } = require('./keep'), applayer = require('../applayer');

assert.deepStrictEqual(['chains', 'chains_mh', 'chains_voids', 'chains_pkey', 'chains_id_seq_mh', 'voids', 'links_of_intent'].map(today), ['interactions', 'interactions_mh', 'interactions_replaces', 'interactions_pkey', 'interactions_id_seq_mh', 'replaces', 'links_of_intent']);
assert.strictEqual(said("SELECT c.voids FROM mench.chains c WHERE p_voids = 1 AND p_chain = 2 RETURNS void 'chain % is gone'"), "SELECT c.replaces FROM mench.interactions c WHERE p_replaces = 1 AND p_interaction = 2 RETURNS void 'interaction % is gone'");
const before = s => [[/interactions_replaces/g, 'chains_voids'], [/p_interaction\b/g, 'p_chain'], [/interactions/g, 'chains'], [/\breplaces\b/g, 'voids'], [/p_replaces/g, 'p_voids']].reduce((t, [a, b]) => t.replace(a, b), s) ;

(async () => {
  // one that has the names of today is asked one question and left alone
  let asked = 0; assert.strictEqual(await rename({ query: async () => { asked++; return { rows: [{ kind: null }] }; }, connect: async () => { throw new Error('nothing to do'); } }), null); assert.strictEqual(asked, 1);
  // a table another query holds is waited for, and anything else is said
  const held = (codes, at = []) => ({ at, query: async () => ({ rows: [{ kind: 'r' }] }), connect: async () => ({ release() {}, query: async sql => { at.push(sql.split(' ')[0]); if (/relkind = 'r'/.test(sql) && codes.length) throw Object.assign(new Error('held'), { code: codes.shift() }); return { rows: [] }; } }) });
  const once = held(['55P03']); await rename(once, () => {}, { pause: 1 }); assert.deepStrictEqual([once.at.filter(w => w === 'BEGIN').length, once.at.filter(w => w === 'ROLLBACK').length, once.at[once.at.length - 1]], [2, 1, 'COMMIT']);
  await assert.rejects(rename(held(['42501']), () => {}, { pause: 1 }), /held/); await assert.rejects(rename(held(['55P03', '55P03']), () => {}, { pause: 1, tries: 2 }), /held/);

  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('rename: passed (no scratch database: nothing was renamed)');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, text = fs.readFileSync(SCHEMA, 'utf8'), first = fs.readFileSync(path.join(__dirname, 'first.sql'), 'utf8');
  // everything the database is made of, by its name
  const made = async () => ({ columns: await q(`SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'mench' ORDER BY table_name, ordinal_position`), indexes: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'mench' ORDER BY 1, 2`),
    rules: await q(`SELECT c.relname, k.conname, pg_get_constraintdef(k.oid) AS def FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' ORDER BY 1, 2`), triggers: await q(`SELECT tgname, tgrelid::regclass::text AS at FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1, 2`),
    functions: await q(`SELECT p.proname, pg_get_function_arguments(p.oid) AS takes, pg_get_function_result(p.oid) AS gives, p.prosrc, p.provolatile, p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND l.lanname IN ('sql', 'plpgsql') ORDER BY 1, 2`),
    others: await q(`SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind IN ('v', 'S') ORDER BY 1`) });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(before(text)); await q(under(before(text), 'mh', before(text))); await q('CREATE VIEW mench.ledger AS SELECT * FROM mench.chains'); await q(before(first));
    const [{ id: ann }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Ann\\n\\nAnn') AS id`), [{ id: tea }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#MakeTea\\nMake tea') AS id`, [ann]);
    await q(`SELECT mench.append(12274, $1, 12273, p_intent_in => $2, p_voids => $2, p_value => E'#MakeTea\\nMake green tea')`, [ann, tea]); await assert.rejects(q(`SELECT mench.append(12274, $1, 12274, p_replaces => $1)`, [ann]));
    const rows = async (...tables) => { const out = []; for (const t of tables) out.push((await q(`SELECT * FROM mench.${t} ORDER BY id`)).map(r => Object.values(r).map(String))); return out; }, had = await rows('chains', 'entities', 'intents', 'links');

    const lines = [], done = await rename(pool, l => lines.push(l));
    assert.deepStrictEqual(done.tables, ['interactions', 'interactions_mh']); assert.strictEqual(done.columns, 2); assert.strictEqual(lines.length, 1);
    assert.deepStrictEqual(await rows('interactions', 'entities', 'intents', 'links'), had, 'every row is where it was, and says what it said');
    // the server before this one goes on by the older names, and this one by today's, side by side: an app named as a plain number, or as a bigint
    const [{ id: old }] = await q(`SELECT mench.append_via(4230, $1, $2, $3, p_entity_in => $4, p_entity_out => $5) AS id`, [12274, ann, 4230, ann, 13550]), [last] = await q('SELECT app, voids FROM mench.chains WHERE id = $1', [old]); assert.deepStrictEqual([last.app, last.voids], ['4230', null]);
    await q(`SELECT mench.append_via(4230, $1, $2, 44395, p_voids => $3)`, [12274, ann, old]); assert.strictEqual((await q('SELECT 1 FROM mench.links WHERE id = $1', [old])).length, 0, 'and what it takes back is gone');
    const send = (sql, args) => q(applayer.stamp(sql, 4230), args), [{ id: now }] = await send(`SELECT mench.append($1, $2, 4230, p_entity_in => $3, p_entity_out => $4) AS id`, [12274, ann, ann, 13550]); await send(`SELECT mench.append($1, $2, $3, p_replaces => $4)`, [12274, ann, 44395, now]); await q(`SELECT mench.append($1, $2, 44395, p_replaces => $3)`, [12274, ann, tea]).catch(() => {});
    assert.strictEqual((await q('SELECT 1 FROM mench.links WHERE id = $1', [now])).length, 0); assert.strictEqual((await q('SELECT app FROM mench.interactions WHERE id = $1', [now]))[0].app, '4230');
    await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#MakeCoffee\\nMake coffee')`, [ann]);      // (with no app in hand)
    assert.deepStrictEqual((await q('SELECT cache, held = same AND lacks + extra + differ = 0 AS right FROM mench.compare()')).filter(r => !r.right), []);
    await letGo(pool); await letGo(pool); assert.strictEqual((await q(`SELECT to_regclass('mench.chains') AS is`))[0].is, null); await assert.rejects(q(`SELECT mench.append_via(4230, $1, $2, 44395, p_voids => $3)`, [12274, ann, old]));
    assert.strictEqual(await rename(pool), null, 'and never a second time');
    const is = await made();
    await q('DROP SCHEMA mench CASCADE'); await q(text); await q(under(text, 'mh')); const should = await made();
    for (const k of Object.keys(should)) assert.deepStrictEqual(is[k], should[k], k + ': as a database made today has them');
    // a start after the one that renamed takes the older names away, should they be there still
    await q('CREATE VIEW mench.chains AS SELECT id FROM mench.interactions'); assert.strictEqual(await rename(pool, l => lines.push(l)), null); assert.strictEqual((await q(`SELECT to_regclass('mench.chains') AS is`))[0].is, null); assert.match(lines.at(-1), /taken away/);
    console.log('rename: passed, on a scratch database too');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
