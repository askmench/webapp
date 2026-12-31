// The tables of what is active, made when their columns were called creator and type, take the names of today, and are then what a new database has (db/rename.js).
// Run: node db/rename.test.js, and with a scratch database in MENCH_TEST_PG (it is emptied) on one too. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { rename, older } = require('./rename'), { SCHEMA } = require('./keep');

(async () => {
  // one that has the names of today is asked what it holds, and left alone
  const asked = [], nothing = { query: async sql => { asked.push(sql); return { rows: [] }; }, connect: async () => { throw new Error('nothing to do'); } };
  assert.strictEqual(await rename(nothing), null); assert.strictEqual(await older(nothing), null); assert.ok(asked.length === 2 && asked.every(sql => /^SELECT/.test(sql)));
  // everything is sent as one text, and tried again while somebody holds what it needs. Anything else is said
  const held = (codes, at = []) => { const says = sql => ({ rows: /attgenerated = ''/.test(sql) ? [{ name: 'active_entities', has: ['creator'] }, { name: 'active_links', has: ['type', 'creator'] }] : /server_version_num/.test(sql) ? [{ is: true }] : [] }); return { at, query: async sql => says(sql), connect: async () => ({ release() {}, query: async sql => { at.push(sql); if (/^BEGIN/.test(sql) && codes.length) { const code = codes.shift(); if (code) throw Object.assign(new Error('held'), { code }); } return says(sql); } }) }; };
  const twice = held(['55P03', '40P01']); assert.deepStrictEqual(await rename(twice, () => {}, { pause: 1 }), ['active_links', 'active_entities']); const sent = twice.at.filter(sql => /^(BEGIN|ROLLBACK)/.test(sql)).map(sql => sql.split(';\n')[0]); assert.deepStrictEqual(sent, ['BEGIN', 'ROLLBACK', 'BEGIN', 'ROLLBACK', 'BEGIN']);
  const text = twice.at.find(sql => /^BEGIN/.test(sql)); assert.ok(text.indexOf('pg_advisory_xact_lock(64167)') < text.indexOf('LOCK TABLE mench."active_links"') && text.indexOf('LOCK TABLE mench."active_links"') < text.indexOf('LOCK TABLE mench."active_entities"') && text.indexOf('LOCK TABLE mench."active_entities"') < text.indexOf('RENAME COLUMN') && /;\nCOMMIT$/.test(text));
  assert.ok(/CREATE OR REPLACE FUNCTION mench\.project\(/.test(text) && /ADD COLUMN type bigint GENERATED ALWAYS AS \(entity_type\) VIRTUAL, ADD COLUMN creator bigint/.test(text));
  await assert.rejects(rename(held(['42501']), () => {}, { pause: 1 }), /held/); await assert.rejects(rename(held(['55P03', '55P03']), () => {}, { pause: 1, tries: 2 }), /held/);

  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('rename: passed (no scratch database: nothing was renamed)');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 6 }), q = async (sql, args) => (await pool.query(sql, args)).rows, schema = fs.readFileSync(SCHEMA, 'utf8'), first = fs.readFileSync(path.join(__dirname, 'first.sql'), 'utf8');
  // everything the database is made of, by its name
  const made = async () => ({ columns: await q(`SELECT table_name, column_name, data_type, is_nullable, is_generated FROM information_schema.columns WHERE table_schema = 'mench' ORDER BY table_name, ordinal_position`), indexes: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'mench' ORDER BY 1, 2`),
    rules: await q(`SELECT c.relname, k.conname, pg_get_constraintdef(k.oid) AS def FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' ORDER BY 1, 2`),
    functions: await q(`SELECT p.proname, pg_get_function_arguments(p.oid) AS takes, p.prosrc, p.provolatile FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND l.lanname IN ('sql', 'plpgsql') ORDER BY 1, 2`) });
  let reader = null;
  try {
    const [{ both }] = await q(`SELECT current_setting('server_version_num')::int >= 180000 AS both`); await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(schema); await q(first); const should = await made();
    const [{ id: ann }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Ann\\n\\nAnn') AS id`), [{ id: tea }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#MakeTea\\nMake tea') AS id`, [ann]), [{ id: tie }] = await q(`SELECT mench.append(12274, $1, 4230, p_entity_in => $1, p_entity_out => 13550) AS id`, [ann]);
    const rows = async () => { const out = []; for (const t of ['active_entities', 'active_intents', 'active_links']) out.push((await q(`SELECT * FROM mench.${t} ORDER BY id`)).map(r => Object.entries(r).filter(([k]) => !/^(type|creator)$/.test(k)).map(([, x]) => JSON.stringify(x)))); return out; }, had = await rows();
    // as the tables were made before: the older names, and what holds a column to a value called as PostgreSQL called it then
    for (const [t, all] of [['active_links', ['type', 'creator']], ['active_intents', ['creator']], ['active_entities', ['creator']]]) for (const c of all) { await q(`ALTER TABLE mench.${t} RENAME COLUMN entity_${c} TO ${c}`); if (both) await q(`ALTER TABLE mench.${t} RENAME CONSTRAINT ${t}_entity_${c}_not_null TO ${t.slice(7)}_${c}_not_null`); }
    await q('ALTER INDEX mench.active_intents_entity_creator RENAME TO active_intents_creator'); await assert.rejects(q(`SELECT mench.append(12274, $1, 12273, p_value => E'#Bread\\nBake bread') AS id`, [ann]), { code: '42703' });

    // a question under way is waited for; two servers that start at once share the work
    const lines = [], say = l => lines.push(l); reader = await pool.connect(); await reader.query('BEGIN'); await reader.query('SELECT 1 FROM mench.active_intents LIMIT 1'); const going = Promise.all([rename(pool, say, { pause: 100 }), rename(pool, say, { pause: 100 })]); going.catch(() => {});
    for (let n = 0; n < 100 && !lines.length; n++) await new Promise(r => setTimeout(r, 50)); assert.ok(lines.length === 1 && /after that \(1\)$/.test(lines[0]), lines.join('; ')); assert.strictEqual((await q('SELECT creator FROM mench.active_links WHERE id = $1', [tie]))[0].creator, ann, 'and whoever asks meanwhile is answered');
    await reader.query('COMMIT'); assert.deepStrictEqual((await going).filter(Boolean), [['active_links', 'active_intents', 'active_entities']]); assert.strictEqual(await rename(pool), null, 'and never a second time'); assert.deepStrictEqual(await rows(), had, 'every row is where it was, and says what it said');

    // the server before this one goes on by the older names, and this one by today's, for a few minutes
    if (both) {
      assert.deepStrictEqual(await q('SELECT l.type, l.creator, p.creator AS wrote, u.creator AS made FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_in JOIN mench.active_intents p ON p.id = $1 WHERE l.type = 4230 AND l.creator = $2', [tea, ann]), [{ type: '4230', creator: ann, wrote: ann, made: '12274' }]);
      const left = await older(pool, say); assert.ok(left > 590000 && left <= 600000, String(left)); for (const t of ['active_links', 'active_intents', 'active_entities']) await q(`COMMENT ON COLUMN mench.${t}.${t === 'active_links' ? 'type' : 'creator'} IS '2026-01-01T00:00:00.000Z'`);
      assert.strictEqual(await older(pool, say), null); assert.match(lines.at(-1), /taken away$/); await assert.rejects(q('SELECT type FROM mench.active_links LIMIT 1'), { code: '42703' });
    }
    assert.strictEqual(await older(pool), null); const is = await made(); for (const k of Object.keys(should)) assert.deepStrictEqual(is[k], should[k], k + ': as a database made today has them');
    const [{ id: bread }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#Bread\\nBake bread') AS id`, [ann]); await q(`SELECT mench.append(12274, $1, 44395, p_replaces => $2)`, [ann, bread]); assert.deepStrictEqual((await q('SELECT cache FROM mench.compare() WHERE NOT (held = same AND lacks + extra + differ = 0)')), []);
    console.log('rename: passed, on a scratch database too' + (both ? '' : ' (from PostgreSQL 18 on the older names answer for a few minutes)'));
  } finally { if (reader) reader.release(true); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
