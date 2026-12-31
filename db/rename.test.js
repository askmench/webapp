// A database made under older names, of the caches and of four columns of the interactions, is given those of today, and is then what a new one is (db/rename.js).
// Run: node db/rename.test.js, and with a scratch database in MENCH_TEST_PG (it is emptied) on one too. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { rename, older, today } = require('./rename'), { SCHEMA, under, parts } = require('./keep'), layer = require('../apps/6287.layer');

assert.strictEqual(today('SELECT l.id FROM mench.links l JOIN mench.entities_mh u ON u.id = l.entity_in, mench.interactions, mench.active_intents'), 'SELECT l.id FROM mench.active_links l JOIN mench.active_entities_mh u ON u.id = l.entity_in, mench.interactions, mench.active_intents');
const tables = s => s.replace(/\bactive_(entities|intents|links)/g, '$1'), before = s => tables(s).replace(/entity_(domain|creator|type|app)\b/g, '$1');      // the schema as it was

(async () => {
  // one that has the names of today is asked what it holds, and left alone
  const asked = [], nothing = { query: async sql => { asked.push(sql); return { rows: [] }; }, connect: async () => { throw new Error('nothing to do'); } };
  assert.strictEqual(await rename(nothing), null); assert.strictEqual(await older(nothing), null); assert.ok(asked.length === 5 && asked.every(sql => /^SELECT/.test(sql)));
  // one table in one transaction, held for less than the database lets two wait for each other. One that is being read is waited for, and anything else is said
  const says = sql => ({ rows: /attgenerated/.test(sql) ? [] : /relkind = 'r'/.test(sql) ? [{ name: 'entities' }, { name: 'links' }] : /deadlock_timeout/.test(sql) ? [{ ms: 500 }] : [] });
  const held = (codes, at = []) => ({ at, query: async sql => says(sql), connect: async () => ({ release() {}, query: async sql => { at.push(sql); if (/^LOCK TABLE/.test(sql) && codes.length) { const code = codes.shift(); if (code) throw Object.assign(new Error('held'), { code }); } return says(sql); } }) });
  const twice = held(['', '55P03']); await rename(twice, () => {}, { pause: 1 }); const steps = twice.at.filter(sql => /^(BEGIN|COMMIT|ROLLBACK|LOCK|SET LOCAL lock)/.test(sql)), one = ['BEGIN', "SET LOCAL lock_timeout = '400ms'", 'LOCK TABLE mench."entities" IN ACCESS EXCLUSIVE MODE', 'COMMIT'], two = one.map(x => x.replace('entities', 'links'));
  assert.deepStrictEqual(steps, [...one, ...two.slice(0, 3), 'ROLLBACK', ...two, 'BEGIN', 'COMMIT']);
  await assert.rejects(rename(held(['42501']), () => {}, { pause: 1 }), /held/); await assert.rejects(rename(held(['55P03', '55P03']), () => {}, { pause: 1, tries: 2 }), /held/);

  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('rename: passed (no scratch database: nothing was renamed)');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 8 }), q = async (sql, args) => (await pool.query(sql, args)).rows, text = fs.readFileSync(SCHEMA, 'utf8'), first = fs.readFileSync(path.join(__dirname, 'first.sql'), 'utf8');
  // everything the database is made of, by its name
  const made = async () => ({ columns: await q(`SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'mench' ORDER BY table_name, ordinal_position`), indexes: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'mench' ORDER BY 1, 2`),
    rules: await q(`SELECT c.relname, k.conname, pg_get_constraintdef(k.oid) AS def FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' ORDER BY 1, 2`), triggers: await q(`SELECT tgname, tgrelid::regclass::text AS at FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1, 2`),
    functions: await q(`SELECT p.proname, pg_get_function_arguments(p.oid) AS takes, pg_get_function_result(p.oid) AS gives, p.prosrc, p.provolatile, p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND l.lanname IN ('sql', 'plpgsql') ORDER BY 1, 2`),
    others: await q(`SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind IN ('v', 'S') ORDER BY 1`) });
  let reader = null;
  try {
    const [{ both }] = await q(`SELECT current_setting('server_version_num')::int >= 180000 AS both`); assert.ok(!/active_(entities|intents|links)|entity_(type|app)\b/.test(before(text)) && /CREATE TABLE mench\.links \(/.test(before(text)));
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(before(text)); await q(under(before(text), 'mh', before(text))); await q(first);
    const [{ id: ann }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Ann\\n\\nAnn') AS id`), [{ id: tea }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#MakeTea\\nMake tea') AS id`, [ann]), [{ id: under$ }] = await q(`SELECT mench.append(12274, $1, 4230, p_entity_in => $1, p_entity_out => 13550) AS id`, [ann]);
    await q(`SELECT mench.append(12274, $1, 12273, p_intent_in => $2, p_replaces => $2, p_value => E'#MakeTea\\nMake green tea')`, [ann, tea]);
    const rows = async (...tables) => { const out = []; for (const t of tables) out.push((await q(`SELECT * FROM mench.${t} ORDER BY id`)).map(r => Object.values(r).slice(0, 13).map(x => JSON.stringify(x)))); return out; }, had = await rows('interactions', 'entities', 'intents', 'links');

    // a question under way is waited for, and nobody is refused meanwhile: the two tables before it have their names of today, and are read and written by either name, by the functions as they were too
    const lines = []; reader = await pool.connect(); await reader.query('BEGIN'); await reader.query('SELECT 1 FROM mench.links LIMIT 1');
    const say = l => lines.push(l), going = Promise.all([rename(pool, say, { pause: 300 }), rename(pool, say, { pause: 300 })]);      // (two servers that start at once share the work)
    going.catch(() => {}); for (let n = 0; n < 100 && !lines.length; n++) await new Promise(r => setTimeout(r, 100)); assert.ok(lines.length && lines.every(l => l === 'the table links is being read, and takes its name of today after that (1)'), lines.join('; '));
    assert.deepStrictEqual((await reader.query('SELECT p.hashtag FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in LEFT JOIN mench.intents p ON p.id = l.intent_in WHERE l.id = $1', [under$])).rows, [{ hashtag: null }]);
    const [{ id: bo }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Bo\\n\\nBo') AS id`); await q(`SELECT mench.append(12274, 12274, 12274, p_entity_in => $1, p_replaces => $1, p_value => E'@Bob\\n\\nBob')`, [bo]); assert.strictEqual((await q('SELECT handle FROM mench.active_entities WHERE id = $1', [bo]))[0].handle, 'Bob');
    await q(`SELECT mench.append(12274, 12274, 44395, p_replaces => version) FROM mench.entities WHERE id = $1`, [bo]); assert.strictEqual((await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [bo])).length, 0); had[0] = (await rows('interactions'))[0];
    await reader.query('COMMIT'); const [one$, two$] = await going, done = { tables: [...one$.tables, ...two$.tables].sort() }; assert.deepStrictEqual(done.tables, ['active_entities', 'active_entities_mh', 'active_intents', 'active_intents_mh', 'active_links', 'active_links_mh']); assert.deepStrictEqual([...one$.columns, ...two$.columns], ['interactions', 'interactions_mh'], 'and the columns, once'); assert.deepStrictEqual(lines.filter(l => /columns of/.test(l)).map(l => l.replace(/, with .*/, '')), ['interactions', 'interactions_mh'].map(t => 'entity_domain, entity_creator, entity_type, entity_app are the names of the columns of ' + t + ' now'));
    assert.deepStrictEqual(await rows('interactions', 'active_entities', 'active_intents', 'active_links'), had, 'every row is where it was, and says what it said');

    // the server before this one goes on by the older names, and this one by today's, side by side
    assert.deepStrictEqual(await rows('interactions', 'entities', 'intents', 'links'), had); assert.strictEqual((await q('SELECT u.handle FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.id = $1 FOR UPDATE OF l', [under$]))[0].handle, 'Ann');
    const old = (await q(layer.stamp(`SELECT mench.append($1, $2, 4230, p_entity_in => $3, p_entity_out => $4) AS id`, 4230), [12274, ann, ann, 12274]))[0].id;
    for (const t of ['links', 'active_links']) assert.strictEqual((await q(`SELECT 1 FROM mench.${t} WHERE id = $1`, [old])).length, 1, t); await q(`SELECT mench.append($1, $2, 44395, p_replaces => $3)`, [12274, ann, old]);
    for (const t of ['links', 'active_links']) assert.strictEqual((await q(`SELECT 1 FROM mench.${t} WHERE id = $1`, [old])).length, 0, t + ': what was taken back is gone'); assert.deepStrictEqual((await q('SELECT stats FROM mench.entities WHERE id = $1', [ann]))[0].stats, { 4230: 1 });
    assert.deepStrictEqual((await q('SELECT cache, held = same AND lacks + extra + differ = 0 AS right FROM mench.compare()')).filter(r => !r.right), []); assert.strictEqual(await rename(pool), null, 'and never a second time');
    assert.strictEqual((await q(`SELECT count(*)::int AS n FROM pg_proc WHERE proname = 'append_turn'`))[0].n, both ? 1 : 0);
    if (both) assert.deepStrictEqual(await q('SELECT c.type, c.creator, c.domain, c.app FROM mench.interactions c WHERE c.type = $1 AND c.creator = $2 ORDER BY c.id DESC LIMIT 1', [4230, ann]), [{ type: '4230', creator: ann, domain: '12274', app: '4230' }], 'the columns answer to their older names too');
    // functions that still call the tables by their older names write through the views, and are set right
    for (const f of parts(tables(text)).functions) await q(f.sql); const [{ id: cy }] = await q(`SELECT mench.append(12274, 12274, 12274, p_value => E'@Cy\\n\\nCy') AS id`), [{ id: tie }] = await q(`SELECT mench.append(12274, $1, 4230, p_entity_in => $1, p_entity_out => $2, p_num => 3) AS id`, [cy, ann]), [{ id: note }] = await q(`SELECT mench.append(12274, $1, 12273, p_value => E'#SayHello\\nHello') AS id`, [cy]);
    await q(`SELECT mench.append(12274, $1, 4230, p_entity_in => $1, p_entity_out => $2, p_num => 4, p_replaces => $3)`, [cy, ann, tie]); await q(`SELECT mench.append(12274, $1, 44395, p_replaces => $2)`, [cy, note]);
    assert.deepStrictEqual((await q('SELECT cache, held = same AND lacks + extra + differ = 0 AS right FROM mench.compare()')).filter(r => !r.right), []); assert.deepStrictEqual((await q('SELECT num::int FROM mench.active_links WHERE entity_in = $1', [cy])), [{ num: 4 }]); assert.strictEqual((await q('SELECT 1 FROM mench.active_intents WHERE id = $1', [note])).length, 0);
    const again = await rename(pool); assert.ok(again && !again.tables.length && again.functions > 5); assert.strictEqual(await rename(pool), null);
    // for a day, and no longer
    const left = await older(pool, l => lines.push(l)); assert.ok(left > 86300000 && left <= 86400000, String(left)); assert.strictEqual((await q(`SELECT to_regclass('mench.links') AS is`))[0].is, 'mench.links');
    const over = async () => { for (const t of ['entities', 'intents', 'links']) await q(`COMMENT ON VIEW mench.${t} IS '2026-01-01T00:00:00.000Z'`); }; await over(); if (both) { const more = await older(pool, l => lines.push(l)); assert.ok(more > 86300000, 'each for a day of its own'); await q(`COMMENT ON COLUMN mench.interactions.domain IS '2026-01-01T00:00:00.000Z'`); }
    assert.strictEqual(await older(pool, l => lines.push(l)), null); assert.match(lines.at(-1), /taken away/); assert.strictEqual(await older(pool), null); assert.strictEqual((await q(`SELECT count(*)::int AS n FROM pg_proc WHERE proname = 'append_turn'`))[0].n, 0);
    for (const t of ['entities', 'intents', 'links']) assert.strictEqual((await q(`SELECT to_regclass($1) AS is`, ['mench.' + t]))[0].is, null);

    const is = await made(); await q('DROP SCHEMA mench CASCADE'); await q(text); await q(under(text, 'mh')); const should = await made();
    for (const k of Object.keys(should)) assert.deepStrictEqual(is[k], should[k], k + ': as a database made today has them');

    // nobody who writes is refused, whenever it is: neither who waits for their turn while the columns are renamed, nor while their older names go. The server before asks by those all the while
    if (both) {
      await q('DROP SCHEMA mench CASCADE'); await q(before(text)); await q(first); let on = true, n = 0; const [{ had }] = await q('SELECT count(*)::int AS had FROM mench.interactions'), kept = [];
      const write = async w => { while (on) { const [{ id: at }] = await q(`SELECT mench.append_via(0, 12274, 12274, 12274, p_value => $1) AS id`, [`@W${w}n${n}\n\nW`]); n++; if (w === 1) { await q('SELECT mench.append(12274, 12274, 44395, p_replaces => $1)', [at]); n++; } } };
      const ask = async () => { while (on) { const got = await q('SELECT c.type, c.creator FROM mench.interactions c WHERE c.type = 12274 ORDER BY c.id DESC LIMIT 1'); kept.push(got[0].type + got[0].creator); } }; let all = Promise.all([write(1), write(2), write(3), ask()]); all.catch(() => {});
      const some = () => new Promise(r => setTimeout(r, 120)); await some(); await rename(pool, () => {}, { pause: 60, day: 0 }); await some(); on = false; await all; assert.ok(kept.length > 5 && kept.every(x => x === '1227412274')); assert.strictEqual((await q('SELECT count(*)::int AS n FROM mench.interactions'))[0].n, had + n);
      on = true; all = Promise.all([write(4), write(5), write(1)]); all.catch(() => {}); await some(); assert.strictEqual(await older(pool, () => {}, { pause: 60 }), null); await some(); on = false; await all; assert.strictEqual((await q('SELECT count(*)::int AS n FROM mench.interactions'))[0].n, had + n);
      assert.deepStrictEqual((await q('SELECT cache FROM mench.compare() WHERE NOT (held = same AND lacks + extra + differ = 0)')), []); await assert.rejects(q('SELECT type FROM mench.interactions LIMIT 1'), { code: '42703' });
    }
    console.log('rename: passed, on a scratch database too' + (both ? '' : ' (from PostgreSQL 18 on the older names of the columns answer for a day)'));
  } finally { if (reader) reader.release(true); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
