// What is done to the database once (db/once.js): what connections hold of their services is locked where it stands, and what stands twice word for word is counted.
// On a real ledger, in the scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied). Run: node db/once.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), once = require('./once'), sitekey = require('../sitekey'), ID = require('../ids');
const N = Number, sql = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), SITE = 12274;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, one = async (text, ...args) => (await q(text, args))[0];
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f));
    const add = async (by, type, c = {}) => N((await one(`SELECT mench.append_via(0, $1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8, p_id => $9, p_time => $10) AS id`,
      SITE, by, type, c.ui ?? null, c.uo ?? null, c.num ?? null, c.v ?? null, c.voids ?? null, c.id ?? null, c.time ?? null)).id), entity = async (h, id) => add(SITE, ID.ENTITY, { id, v: '@' + h + '\n\n' + h });
    await q(`SELECT setval('mench.chains_id_seq', 9000000)`); for (const [h, id] of [['TwilioAuthToken', ID.OLD_TWILIO_TOKEN], ['TwilioAccountSID', ID.OLD_TWILIO_SID]]) await entity(h, id);
    if (!(await one('SELECT 1 FROM mench.entities WHERE id = $1', ID.FOLLOW))) { await entity('Follow', ID.FOLLOW); await add(SITE, ID.INCLUDE, { ui: ID.FOLLOWS, uo: ID.FOLLOW }); }
    const list = await entity('PMSConnections'), form = await entity('PMSCredentials'), token = await entity('PMSAccessToken'), calls = await entity('PMSWebhook'), key = await entity('PMSAPIKey'), left = await entity('PMSTokenKey'), guesty = await entity('Guesty'), claude = await entity('Claude');
    for (const f of [token, key]) await add(SITE, ID.INCLUDE, { ui: form, uo: f }); await add(SITE, ID.VOID, { voids: await add(SITE, ID.INCLUDE, { ui: form, uo: left }) });      // one that stands under it no more
    const ann = await entity('Ann'), conn = await add(ann, ID.ENTITY, { v: '@AnnsGuesty\n\nAnn\'s Guesty' }), gone = await add(ann, ID.ENTITY, { v: '@AnnsOld\n\nAnn\'s Old' });
    await add(ann, ID.INCLUDE, { ui: list, uo: conn }); await add(ann, ID.VOID, { voids: await add(ann, ID.INCLUDE, { ui: list, uo: gone }) });
    const hold = async (field, whose, v, num) => ({ id: await add(ann, ID.INCLUDE, { ui: field, uo: whose, num, v }), whose, v }), kept = [await hold(key, conn, 'sk-live-1', 77), await hold(token, conn, '{"t":"tok","u":1}'), await hold(calls, conn, '{"secret":"whsec"}', 78), await hold(left, conn, 'an older field')];
    const old = [await hold(key, gone, 'sk-of-one-removed'), await hold(token, conn, '{"t":"before"}')]; for (const x of old) await add(ann, ID.VOID, { voids: x.id });
    const before = [{ id: await add(SITE, ID.INCLUDE, { ui: ID.OLD_TWILIO_TOKEN, uo: SITE, v: 'of the site' }), whose: SITE, v: 'of the site' }, { id: await add(ann, ID.FOLLOW, { ui: claude, uo: ann, v: '{"k":"sk-ant","m":"x"}' }), whose: ann, v: '{"k":"sk-ant","m":"x"}' }];
    // what is none of it: how a service words its question, who follows whom and why, a field's place, what a field says of somebody who is no connection
    const plain = [await add(SITE, ID.INCLUDE, { ui: guesty, uo: key, v: 'API key\nIn your account' }), await add(SITE, ID.FOLLOW, { ui: key, uo: left, v: '@' + form }), await add(ann, ID.FOLLOW, { ui: guesty, uo: ann, v: '+16045550123' }), await add(SITE, ID.INCLUDE, { ui: key, uo: guesty, v: 'a word of the field' })];

    const keys = await sitekey.open({ given: crypto.randomBytes(32).toString('base64') }), pms = require('../apps/3900164')({ pool, q, pub: { Say: class extends Error {}, Refuse: class extends Error {} }, sitekey, keys: async () => keys, home: SITE, syncs: false });
    const chain = async id => (await one('SELECT value FROM mench.chains WHERE id = $1', id)).value, link = async id => ((await one('SELECT value FROM mench.links WHERE id = $1', id)) || {}).value, right = async () => (await q('SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0')).map(r => r.cache);
    const all = [...kept, ...old, ...before], words = await Promise.all(plain.map(chain)), chains = async () => N((await one('SELECT count(*) AS n FROM mench.chains')).n), n = await chains(), lines = [];
    assert.deepStrictEqual((await pms.bare(q)).map(r => N(r.id)).sort((a, b) => a - b), all.map(x => x.id).sort((a, b) => a - b)); assert.strictEqual((await pms.keptOf(conn, 'pmswebhook')).text, '{"secret":"whsec"}', 'one with no lock is read as it stands');

    let r = await once(pool, { bare: pms.bare, shut: pms.shut, log: x => lines.push(x) }); assert.strictEqual(r.keys, all.length); assert.match(lines[0], /^8 keys, passwords and tokens/);
    for (const x of all) { const v = await chain(x.id); assert.ok(sitekey.isLocked(v) && !v.includes(x.v)); assert.strictEqual(sitekey.unlock(keys, x.whose, v), x.v); assert.strictEqual(await link(x.id), old.includes(x) ? undefined : v); }
    assert.deepStrictEqual([await Promise.all(plain.map(chain)), await right(), await chains(), (await pms.bare(q)).length], [words, [], n, 0], 'nothing else changed, and not one chain came or went');
    assert.strictEqual((await pms.keptOf(conn, 'pmswebhook')).text, '{"secret":"whsec"}', 'and the server reads it as before'); await assert.rejects(q(`UPDATE mench.chains SET value = 'x' WHERE id = $1`, [conn]), /append-only/, 'the chains are guarded as before');
    // a second start finds nothing to do; the database made anew from its chains holds the same
    r = await once(pool, { bare: pms.bare, shut: pms.shut, log: x => lines.push(x) }); assert.deepStrictEqual([r.keys, r.twice, lines.length], [0, [], 1]); await q('SELECT mench.rebuild()'); assert.deepStrictEqual(await right(), []);
    // what stands twice is counted and left
    const at = '2024-05-01T10:00:00.123456Z'; for (const v of ['one', 'one', 'another']) await add(ann, ID.INCLUDE, { ui: guesty, uo: ann, v, time: at }); r = await once(pool, { bare: pms.bare, shut: pms.shut, log: x => lines.push(x) });
    assert.deepStrictEqual([r.twice, lines[1], await chains()], [[{ type: String(ID.INCLUDE), n: 1 }], 'standing twice, word for word, and left: 1 of type ' + ID.INCLUDE, n + 3]); console.log('once: what connections hold is locked, and what stands twice is counted: all passed');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e); process.exitCode = 1; }); else console.log('once: name a scratch database in MENCH_TEST_PG to run this test');
