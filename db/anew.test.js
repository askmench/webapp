// The table of interactions, written anew beside itself while everybody goes on writing, and put in the place of the older one: it holds every row as it was, and is what a new database has (db/anew.js).
// Run: node db/anew.test.js, and with a scratch database in MENCH_TEST_PG (it is emptied) on one too. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { anew, made } = require('./anew'), { SCHEMA } = require('./keep'), ID = require('../ids');
const text = fs.readFileSync(SCHEMA, 'utf8'), { columns, triggers } = made(text);

// the schema as it was: the app of an interaction in the last of its columns
const line = /^ {2}entity_app +bigint[^\n]*\n(?: {40,}--[^\n]*\n)*/m.exec(text)[0], before = text.replace(line, '').replace(/^( {2}value +text,[^\n]*\n)(\n {2}CONSTRAINT interactions_shape)/m, (m, a, b) => a + line + b);
assert.deepStrictEqual([columns.slice(2, 6), columns.at(-1), triggers.length, made(before).columns.at(-1)], [['entity_domain', 'entity_creator', 'entity_type', 'entity_app'], 'value', 2, 'entity_app']);

(async () => {
  // one that has the order of today is asked three times, and left alone
  const asked = [], fine = { query: async (sql, args) => { asked.push(sql); return { rows: args[0] === 'mench.interactions' ? columns.map(name => ({ name })) : [] }; }, connect: async () => { throw new Error('nothing to do'); } };
  assert.strictEqual(await anew(fine), 'as it is'); assert.strictEqual(asked.length, 3); const lines = [], say = l => lines.push(l);
  assert.strictEqual(await anew({ ...fine, query: async (sql, args) => ({ rows: args[0] === 'mench.interactions' ? [{ name: 'id' }, { name: 'more' }] : [] }) }, say), 'later'); assert.match(lines.pop(), /has other columns/);

  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('anew: passed (no scratch database: no table was written)');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 12 }), q = async (sql, args) => (await pool.query(sql, args)).rows, first = fs.readFileSync(path.join(__dirname, 'first.sql'), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms));
  // everything the database is made of, by its name
  const all = async () => ({ columns: await q(`SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'mench' ORDER BY table_name, ordinal_position`), indexes: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'mench' ORDER BY 1, 2`),
    rules: await q(`SELECT c.relname, k.conname, pg_get_constraintdef(k.oid) AS def FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' ORDER BY 1, 2`), triggers: await q(`SELECT tgname, tgrelid::regclass::text AS at, pg_get_triggerdef(oid) AS def FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1, 2`),
    functions: await q(`SELECT p.proname, pg_get_function_arguments(p.oid) AS takes, p.prosrc FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND l.lanname IN ('sql', 'plpgsql') ORDER BY 1, 2`),
    others: await q(`SELECT c.relname, c.relkind, c.reloptions, obj_description(c.oid) AS says, pg_get_serial_sequence('mench.' || c.relname, 'id') AS numbers FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' ORDER BY 1`), owned: await q(`SELECT d.refobjid::regclass::text AS at FROM pg_depend d WHERE d.objid = 'mench.interactions_id_seq'::regclass AND d.deptype = 'a'`) });
  const rows = () => q(`SELECT ${columns.join(', ')} FROM mench.interactions ORDER BY id`);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(text); await q(first); const should = await all(); await q('DROP SCHEMA mench CASCADE'); await q(before); await q(first); assert.strictEqual((await q(`SELECT column_name AS n FROM information_schema.columns WHERE table_schema = 'mench' AND table_name = 'interactions' ORDER BY ordinal_position DESC LIMIT 1`))[0].n, 'entity_app');
    if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.MENCH])).length) await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@MENCH\\n\\nMENCH')`, [ID.MENCH]); await q(`SELECT setval('mench.interactions_id_seq', 5000000)`);
    const entity = async (h, site = 12274, more = '') => Number((await q(`SELECT mench.append_via(4230, $1, 12274, 12274, p_value => $2) AS id`, [site, '@' + h + '\n\n' + h + more]))[0].id), blank = v => q('SELECT mench.takedown($1, 12274, 44395)', [v]);
    await q(`SELECT mench.append_via(0, 12274, 12274, 12274, p_value => '@A' || n || E'\\n\\nA') FROM generate_series(1, 3000) n`); const ann = await entity('Ann', 0), bo = await entity('Bo', 12274, '\nA secret'), cy = await entity('Cy', 12274, '\nAnother');

    // the server ends in the middle of it, and the next goes on from there; a second one beside it finds it taken
    let parts = 0; const o = { part: 400, rest: 0, least: 1, pause: 40, keep: 0 }; assert.strictEqual(await anew(pool, say, { ...o, stopping: () => ++parts > 4 }), 'later'); const half = Number((await q('SELECT count(*) AS n FROM mench.interactions__anew'))[0].n); assert.ok(half >= 1600 && half < 2400, String(half));
    await blank(bo); await blank((await q('SELECT version FROM mench.active_entities WHERE id = $1', [ann]))[0].version);      // (one that is copied already, or not)
    // while everybody writes, blanks and asks, by functions that were called before
    let on = true; const wrote = [], had = [], write = async w => { for (let n = 0; on; n++) { const at = await entity(`W${w}n${n}`); wrote.push(at); if (n % 3 === 1) { await q('SELECT mench.append(12274, 12274, 44395, p_replaces => $1)', [at]); wrote.push(0); } if (n % 7 === 2) { await blank(at); wrote.push(0, 0); } } };
    const ask = async () => { while (on) had.push((await q('SELECT c.entity_type AS t, c.entity_app AS a FROM mench.interactions c WHERE c.entity_app = 4230 ORDER BY c.id DESC LIMIT 1'))[0]); }, going = Promise.all([write(1), write(2), write(3), write(4), ask(), ask()]); going.catch(() => {});
    const [one, two] = await Promise.all([anew(pool, say, o), wait(15).then(() => anew(pool, say, o))]); assert.deepStrictEqual([one, two].sort(), ['another', 'done'], lines.join('\n')); await blank(cy); await wait(60); on = false; await going;
    assert.ok(had.length > 5 && had.every(r => r.t === '12274' && r.a === '4230'), 'whoever asks meanwhile is answered'); assert.ok(lines.some(l => /stands in the place of the older one/.test(l)) && /it is dropped/.test(lines.at(-1)), lines.join('\n'));
    // every row is there, and says what it said, but for those that named no site
    const now = await rows(), by = new Map(now.map(r => [Number(r.id), r])); assert.ok(wrote.filter(Boolean).every(n => by.has(n))); assert.deepStrictEqual([by.get(ann).entity_domain, by.get(ann).entity_app, by.get(bo).value, by.get(cy).value], [String(ID.MENCH), '4230', null, null]);
    assert.ok(now.filter(r => r.value === null && r.entity_type === '12274').length > 3 && now.every((r, i) => !i || Number(r.id) > Number(now[i - 1].id))); assert.deepStrictEqual((await q('SELECT cache FROM mench.compare() WHERE NOT (held = same AND lacks + extra + differ = 0)')), []);
    await assert.rejects(q('DELETE FROM mench.interactions WHERE id = $1', [ann]), /append-only/); await assert.rejects(q(`UPDATE mench.interactions SET value = 'x' WHERE id = $1`, [ann]), /append-only/);
    const is = await all(); for (const k of Object.keys(should)) assert.deepStrictEqual(is[k], should[k], k + ': as a database made today has them'); assert.strictEqual(await anew(pool, say, o), 'as it is');

    // one that does not hold what the older one holds never takes its place
    await q('DROP SCHEMA mench CASCADE'); await q(before); await q(first); await q(`SELECT mench.append(12274, 12274, 12274, p_value => '@B' || n || E'\\n\\nB') FROM generate_series(1, 900) n`); parts = 0; assert.strictEqual(await anew(pool, say, { ...o, stopping: () => ++parts > 2 }), 'later');
    await q(`UPDATE mench.interactions__anew SET value = '@Other' WHERE id = (SELECT max(id) FROM mench.interactions__anew)`); assert.strictEqual(await anew(pool, say, o), 'later'); assert.match(lines.at(-1), /^\[anew\] 1 of \d+ interactions are not what they are/); assert.strictEqual((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n > 900, true);
    await q(`UPDATE mench.interactions__anew a SET value = NULL WHERE id = (SELECT id FROM mench.interactions__anew WHERE value IS NOT NULL ORDER BY id DESC OFFSET 5 LIMIT 1)`); assert.strictEqual(await anew(pool, say, o), 'later'); assert.match(lines.at(-1), /^\[anew\] 2 of/, 'nor one that says less, where nobody asked for it');
    // and where the disk has no room for it, it waits
    await q('DROP TABLE mench.interactions__anew'); assert.strictEqual(await anew(pool, say, { ...o, disk: 1000 }), 'later'); assert.match(lines.at(-1), /leave no room/);
    console.log('anew: passed, on a scratch database too');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
