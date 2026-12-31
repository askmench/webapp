// What a connection brought in is taken away with it, where whoever removes it says so (3900164.leaves.js). On a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/3900164.leaves.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), mench = require('../interactions'), N = Number;
const { ENTITY, INTENT, INCLUDE, INCLUDES_ANY, MENTION, NEXT, REPLY, MENTIONS, IDEAS, EMAIL } = require('../ids'), LIMITS = [INCLUDES_ANY];

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const HOME = 2738, add = (by, type, says) => mench.write(q, HOME, by, type, says), entity = async (h, by = ENTITY, id = null) => N((await q(`SELECT mench.append(${HOME}, $1, ${ENTITY}, p_value => $2, p_id => $3) AS id`, [by, '@' + h + '\n\n' + h, id]))[0].id);
    const type = async (h, id, kind) => { await entity(h, ENTITY, id); await add(ENTITY, INCLUDE, { entity_in: kind, entity_out: id }); }, under = (by, list, x, value) => add(by, INCLUDE, { entity_in: list, entity_out: x, ...(value ? { value } : {}) });
    const intent = async (h, by, words) => N((await q(`SELECT mench.append(${HOME}, $1, ${INTENT}, p_value => $2) AS id`, [by, '#' + h + '\n' + words]))[0].id), says = (by, type, p, e, value) => add(by, type, { entity_in: e, intent_in: p, ...(value ? { value } : {}) });
    await entity('Mench', ENTITY, HOME); await type('Mention', MENTION, MENTIONS); await type('IncludesAny', INCLUDES_ANY, MENTIONS); await type('LeadsTo', NEXT, IDEAS); await type('Reply', REPLY, IDEAS); await entity('Email', ENTITY, EMAIL);
    const list = await entity('LeavesWithAllOfIt'), homes = await entity('Listings'), guests = await entity('Guests'), city = await entity('City'), ann = await entity('Ann'), other = await entity('Other', ann), conn = await entity('Conn', ann), elder = await entity('Elder', ann), at = { leaveswithallofit: list };
    const there = async id => (await q('SELECT 1 FROM mench.active_entities WHERE id = $1 UNION ALL SELECT 1 FROM mench.active_intents WHERE id = $1', [id])).length === 1, by = async id => N((await q('SELECT count(*) AS n FROM mench.active_links WHERE entity_creator = $1', [id]))[0].n);
    const same = async () => assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), [], 'the caches are what the interactions say');

    /* ---- what it brought in: two homes, one of which another connection has too; a guest, and one who signs in; two tags; a conversation. And what people wrote about them ---- */
    const made = async (h, kind, c = conn) => { const id = await entity(h, c); await under(c, c, id); if (kind) await under(c, kind, id, '7'); return id; };
    const kits = await made('Kits', homes), bay = await made('Bay', homes), eve = await made('Eve', guests), sam = await made('Sam', guests), pool$ = await made('PoolTag'), old = await made('OldTag'), before = await made('Before', homes, elder);
    for (const [x, v] of [[kits, 'Vancouver'], [bay, 'Vancouver'], [before, 'Whistler']]) await under(conn, city, x, v); await under(conn, conn, before); await under(conn, pool$, kits); await under(conn, old, kits); await under(conn, kits, eve);
    await under(other, other, bay); await under(other, city, bay, 'Tofino'); await under(other, pool$, bay); await under(sam, EMAIL, sam, 'x');
    const first = await intent('First', eve, 'Is there parking?'), second = await intent('Second', conn, 'Yes, there is.'); for (const p of [first, second]) await says(conn, INCLUDES_ANY, p, conn); await says(conn, MENTION, first, kits); await add(conn, REPLY, { intent_in: second, intent_out: first });
    const task = await intent('Task', ann, 'Clean it'), letter = await intent('Letter', ann, 'To whoever has the key'), answer = await intent('Answer', ann, 'I will be there at three.'); await says(ann, MENTION, task, kits); await says(ann, INCLUDES_ANY, letter, kits); await add(ann, REPLY, { intent_in: answer, intent_out: first });
    await same();

    const logs = [], leaves = require('./3900164.leaves')({ q, write: work => work(q), home: () => HOME, limits: LIMITS, kinds: async () => [homes, guests], rest: async () => {}, log: m => logs.push(m) });
    await add(ann, INCLUDE, { entity_in: list, entity_out: other, num: ann }); assert.deepStrictEqual([await leaves.marks(at), await leaves.go(at)], [[], 0], 'only what the site itself wrote there takes anything away'); assert.ok(await there(bay));
    assert.strictEqual(await leaves.weigh([conn, elder]), await by(conn) + await by(elder)); await leaves.begin(q, at, [conn, elder], ann); await leaves.begin(q, at, [conn, elder], ann); assert.deepStrictEqual((await leaves.marks(at)).map(m => [m.conn, m.by]), [[conn, ann], [elder, ann]], 'each once');

    const n = await leaves.go(at); assert.ok(n > 30); assert.deepStrictEqual(await leaves.marks(at), [], 'nothing of it is left, so it leaves the list'); assert.strictEqual(logs.length, 1);
    assert.deepStrictEqual(await Promise.all([kits, eve, old, before, first, second].map(there)), Array(6).fill(false), 'its homes, its guests, a tag nobody else uses, its conversation, and what the connection before it had');
    assert.deepStrictEqual(await Promise.all([bay, sam, pool$, conn, elder, other].map(there)), Array(6).fill(true), 'what another connection has too, who signs in, a tag another uses, and the connection itself');
    assert.deepStrictEqual(await Promise.all([task, letter, answer].map(there)), [true, true, true], 'what people wrote'); assert.deepStrictEqual((await q('SELECT entity_in::int AS e FROM mench.active_links WHERE intent_in = ANY($1::bigint[]) ORDER BY id', [[task, letter, answer]])).map(r => r.e), [kits], 'without the name of what is gone, and the letter is open to nobody it was not');
    const said = async (where, ids) => N((await q(`SELECT count(*) AS n FROM mench.interactions WHERE (${where}) AND value <> ''`, [ids]))[0].n); assert.deepStrictEqual([await said('intent_in = ANY($1::bigint[])', [first, second]), await said('entity_in = ANY($1::bigint[]) OR entity_out = ANY($1::bigint[])', [kits, eve, before])], [0, 0], 'no word of the conversation is left in any version of it, nor the name of a guest');
    assert.ok(await said('intent_in = ANY($1::bigint[])', [task, letter, answer]) >= 3 && await said('entity_in = ANY($1::bigint[])', [bay, sam]) >= 2, 'what stays says what it said');
    assert.deepStrictEqual([await by(conn), await by(elder)], [0, 0]); assert.deepStrictEqual((await q('SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [city, bay])).map(r => r.value), ['Tofino'], 'what the other connection says of the home they share stands');
    assert.deepStrictEqual((await q('SELECT DISTINCT entity_creator::int AS by FROM mench.interactions WHERE entity_in IS NULL AND intent_in IS NULL AND entity_out IS NULL ORDER BY 1')).map(r => r.by), [HOME, ann].sort((a, b) => a - b), 'taken back by whoever asked for it, and its place on the list by the site'); await same(); assert.strictEqual(await leaves.go(at), 0);
    console.log('what leaves with a connection: all passed');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e && e.stack || e); process.exit(1); }); else console.log('what leaves with a connection: not run (MENCH_TEST_PG names no database)');
