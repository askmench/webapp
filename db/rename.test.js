// A database made under the older names is given those of today, and is then what a new one is (db/rename.js).
// Run: node db/rename.test.js, and with a scratch database in MENCH_TEST_PG (it is emptied) on one too. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { rename, today, text: said } = require('./rename'), { SCHEMA, under } = require('./keep');

assert.deepStrictEqual(['users', 'posts_mh', 'user_in', 'post_out', 'users_pkey', 'links_of_post', 'links_user_post', 'chains_user_in_mh', 'chains_type'].map(today), ['entities', 'intents_mh', 'entity_in', 'intent_out', 'entities_pkey', 'links_of_intent', 'links_entity_intent', 'chains_entity_in_mh', 'chains_type']);
assert.strictEqual(said("SELECT user_in, u.handle FROM mench.users u WHERE current_user = 'x' AND 'no such user' <> ''"), "SELECT entity_in, u.handle FROM mench.entities u WHERE current_user = 'x' AND 'no such entity' <> ''");
const before = s => [[/entities/g, 'users'], [/Entities/g, 'Users'], [/intents/g, 'posts'], [/entity/g, 'user'], [/intent/g, 'post']].reduce((t, [a, b]) => t.replace(a, b), s);

(async () => {
  // one that has the names of today is asked one question and left alone
  let asked = 0; assert.strictEqual(await rename({ query: async () => { asked++; return { rows: [{ old: false }] }; }, connect: async () => { throw new Error('nothing to do'); } }), null); assert.strictEqual(asked, 1);
  // a table another query holds is waited for, and anything else is said
  const held = (codes, at = []) => ({ at, query: async () => ({ rows: [{ old: true }] }), connect: async () => ({ release() {}, query: async sql => { at.push(sql.split(' ')[0]); if (/relkind = 'r'/.test(sql) && codes.length) throw Object.assign(new Error('held'), { code: codes.shift() }); return { rows: [] }; } }) });
  const once = held(['55P03']); await rename(once, () => {}, { pause: 1 }); assert.deepStrictEqual([once.at.filter(w => w === 'BEGIN').length, once.at.filter(w => w === 'ROLLBACK').length, once.at[once.at.length - 1]], [2, 1, 'COMMIT']);
  await assert.rejects(rename(held(['42501']), () => {}, { pause: 1 }), /held/); await assert.rejects(rename(held(['55P03', '55P03']), () => {}, { pause: 1, tries: 2 }), /held/);

  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('rename: passed (no scratch database: nothing was renamed)');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, text = fs.readFileSync(SCHEMA, 'utf8'), first = fs.readFileSync(path.join(__dirname, 'first.sql'), 'utf8');
  // everything the database is made of, by its name
  const made = async () => ({ columns: await q(`SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'mench' ORDER BY table_name, ordinal_position`), indexes: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'mench' ORDER BY 2`),
    rules: await q(`SELECT c.relname, k.conname, pg_get_constraintdef(k.oid) AS def FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' ORDER BY 1, 2`), triggers: await q(`SELECT tgname, tgrelid::regclass::text AS at FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1, 2`),
    functions: await q(`SELECT p.proname, pg_get_function_arguments(p.oid) AS takes, pg_get_function_result(p.oid) AS gives, p.prosrc, p.provolatile, p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND l.lanname IN ('sql', 'plpgsql') ORDER BY 1`),
    views: await q(`SELECT viewname, definition FROM pg_views WHERE schemaname = 'mench' ORDER BY 1`) });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(before(text)); await q(under(before(text), 'mh', before(text))); await q('DROP FUNCTION mench.compare_mh'); await q(`CREATE FUNCTION mench.named_mh(p_user bigint) RETURNS text LANGUAGE sql AS 'SELECT handle FROM mench.users_mh WHERE id = p_user'`); await q(before(first));
    const [{ id: ann }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Ann\n\nAnn') AS id`), [{ id: tea }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#MakeTea\nMake tea') AS id`, [ann]);
    await q(`SELECT mench.append(12274, $1, 4230, p_user_in => 12273, p_user_out => 13550)`, [ann]); await assert.rejects(q(`SELECT mench.append(12274, $1, 12274, p_entity_in => $1)`, [ann]));
    const rows = async (...tables) => { const out = []; for (const t of tables) out.push((await q(`SELECT * FROM mench.${t} ORDER BY id`)).map(r => Object.values(r).map(String))); return out; }, had = await rows('chains', 'users', 'posts', 'links');

    const said = [], done = await rename(pool, l => said.push(l));
    assert.deepStrictEqual(done.tables, ['intents', 'intents_mh', 'entities', 'entities_mh']); assert.strictEqual(done.columns, 16); assert.strictEqual(said.length, 1);
    assert.deepStrictEqual(await rows('chains', 'entities', 'intents', 'links'), had, 'every row is where it was, and says what it said');
    await q(`SELECT mench.append(12274, $1, 12273, p_intent_in => $2, p_voids => $2, p_value => E'#MakeTea\nMake green tea')`, [ann, tea]); assert.strictEqual((await q(`SELECT body FROM mench.intents WHERE id = $1`, [tea]))[0].body, 'Make green tea');
    assert.deepStrictEqual((await q('SELECT cache, held = same AND lacks + extra + differ = 0 AS right FROM mench.compare()')).filter(r => !r.right), []);
    assert.strictEqual(await rename(pool), null, 'and never a second time');
    await q(`INSERT INTO mench.entities_mh (id, version, creator, handle) VALUES (5, 5, 5, 'Five')`); assert.strictEqual((await q('SELECT mench.named_mh(p_entity => 5) AS is'))[0].is, 'Five', 'a function of a fork does what it did, under the names of today'); await q('DELETE FROM mench.entities_mh; DROP FUNCTION mench.named_mh');
    const is = await made();
    await q('DROP SCHEMA mench CASCADE'); await q(text); await q(under(text, 'mh')); await q('DROP FUNCTION mench.compare_mh'); const should = await made();
    for (const k of Object.keys(should)) assert.deepStrictEqual(is[k], should[k], k + ': as a database made today has them');
    console.log('rename: passed, on a scratch database too');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
