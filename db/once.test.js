// What is done to the database once (db/once.js): what rests leaves the caches, a second ledger goes, and what stands twice word for word is taken out of
// the chains. On a real ledger, in the scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied). Run: node db/once.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), once = require('./once'), { under } = require('./keep');
const N = Number, sql = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), EMAILED = 29399, TEXTED = 27676, SITE = 12274;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, one = async (text, ...args) => (await q(text, args))[0];
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f));
    const add = async (by, type, c = {}) => N((await one(`SELECT mench.append_via(0, $1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_voids => $10, p_id => $11, p_time => $12) AS id`,
      SITE, by, type, c.ui ?? null, c.uo ?? null, c.pi ?? null, c.po ?? null, c.num ?? null, c.v ?? null, c.voids ?? null, c.id ?? null, c.time ?? null)).id);
    for (const [id, h] of [[EMAILED, 'Emailed'], [TEXTED, 'Messaged']]) { await add(SITE, 12274, { id, v: '@' + h + '\n\n' + h }); await add(SITE, 4230, { ui: 31777, uo: id }); } await q(`SELECT setval('mench.chains_id_seq', 5000000)`);
    const ann = await add(SITE, 12274, { v: '@Ann\n\nAnn' }), note = await add(ann, 12273, { v: '#News\nWhat is new' }), at = '2024-05-01T10:00:00.123456Z';
    const right = async () => (await q('SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0')).map(r => r.cache), stats = async () => [(await one('SELECT stats FROM mench.entities WHERE id = $1', ann)).stats, (await one('SELECT stats FROM mench.intents WHERE id = $1', note)).stats];
    const live = async () => N((await one('SELECT count(*) AS n FROM mench.links WHERE type = ANY($1)', [EMAILED, TEXTED])).n), chains = async () => N((await one('SELECT count(*) AS n FROM mench.chains')).n);

    // a link that rests is written on the ledger, and in no cache and no count; taken back, nothing else changes
    const first = await add(ann, EMAILED, { ui: ann, pi: note, time: at }); assert.deepStrictEqual([await live(), await stats(), await right()], [0, [{}, {}], []]); const back = await add(ann, TEXTED, { ui: ann, uo: SITE }); await add(ann, 44395, { voids: back }); assert.deepStrictEqual([await live(), await right()], [0, []]);

    // a database from before: they are in the caches and counted. The second one of each says what the first says; one a moment later does not, and one that something voids is left
    const twice = [await add(ann, EMAILED, { ui: ann, pi: note, time: at }), await add(ann, EMAILED, { ui: ann, pi: note, time: at })], later = await add(ann, EMAILED, { ui: ann, pi: note, time: '2024-05-01T10:00:00.123457Z' }), texts = [await add(ann, TEXTED, { ui: ann, uo: SITE, time: at }), await add(ann, TEXTED, { ui: ann, uo: SITE, time: at })];
    const voided = await add(ann, EMAILED, { ui: ann, pi: note, time: at }); await add(ann, 44395, { voids: voided }); const plain = [await add(ann, 1309378, { ui: ann, pi: note, time: at }).catch(() => 0)]; assert.ok(plain);
    await q(`INSERT INTO mench.links SELECT id, type, creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.chains c WHERE mench.rests(type) AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id)`); await q('SELECT mench.recount()');
    assert.deepStrictEqual([await live(), await stats()], [6, [{ [TEXTED]: 2 }, { [EMAILED]: 4 }]]);

    // a second ledger beside this one, on which nothing was written since
    await q(under(sql('schema.sql'), 'mh')); await q(`INSERT INTO mench.chains_mh (id, time, domain, creator, type, value, entity_in, app) VALUES (12274, '2026-12-14T10:00:00Z', 12274, 12274, 12274, '@Mench', 12274, 0)`);
    const named = async () => N((await one(`SELECT (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname ~ '_mh') + (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname ~ '_mh$') AS n`)).n); assert.ok(await named() > 20);

    // no locked copy yet: what stands twice stays
    const lines = [], log = x => lines.push(x), before = await chains(); let r = await once(pool, { last: async () => 0, log });
    assert.deepStrictEqual([r.rest, r.second.chains, r.second.tables, r.copies.gone, await live(), await stats(), await right(), await named(), await chains()], [6, 1, 4, 0, 0, [{}, {}], [], 0, before]); assert.strictEqual(lines.length, 2);
    // a copy that holds the first of the two alone, then one that holds them all
    r = await once(pool, { last: async () => twice[0], log }); assert.deepStrictEqual(r.copies, { gone: 1, of: 1 }); r = await once(pool, { last: async () => 1e12, log }); assert.deepStrictEqual([r.rest, r.second, r.copies], [0, null, { gone: 2, of: 2 }]);
    assert.deepStrictEqual((await q('SELECT id FROM mench.chains WHERE id = ANY($1::bigint[]) ORDER BY id', [[first, ...twice, later, ...texts, voided]])).map(x => N(x.id)), [first, later, texts[0], voided]); assert.strictEqual(await chains(), before - 3);
    await assert.rejects(q('DELETE FROM mench.chains WHERE id = $1', [first]), /append-only/, 'and the chains are guarded as before'); assert.deepStrictEqual(await right(), []); r = await once(pool, { last: async () => 1e12, log }); assert.deepStrictEqual([r.rest, r.second, r.copies.gone, lines.length], [0, null, 0, 4]);

    // one that was written on since stays
    await q(under(sql('schema.sql'), 'mh')); await q(`INSERT INTO mench.chains_mh (id, time, domain, creator, type, value, entity_in, app) VALUES (12274, '2026-12-20T10:00:00Z', 12274, 12274, 12274, '@Mench', 12274, 0)`); assert.match((await once.second(pool)).stays, /2026-12-20/);
    await q('SELECT mench.rebuild()'); assert.deepStrictEqual([await live(), await right()], [0, []]); console.log('once: what rests, what stands twice and a second ledger: all passed');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e); process.exitCode = 1; }); else console.log('once: name a scratch database in MENCH_TEST_PG to run this test');
