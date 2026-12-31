// API Keys (3901691.js): a key is found by what is sent, everything said of it is a link of its own, and one of which somebody changed by hand what it opens is no key any more.  What Mench is, in full: https://mench.com/about
// Run: node apps/3901691.test.js, with a scratch database in MENCH_TEST_PG (it is emptied)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), key = require('./3901691'), born = require('../born'), mench = require('../interactions'), { INCLUDE, ENTITY } = require('../ids');
const is = assert.deepStrictEqual, N = Number;
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('API Keys: not tried, since it takes a scratch database (MENCH_TEST_PG)');
  const pool = new (require('pg').Pool)({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const SITE = 12274, H = {}; for (const h of ['Ann', 'Bo', 'APIKeys', 'BrowserConnections', ...Object.values(key.SAID), 'APIScopeRead', 'APIScopeWrite', 'APIScopeAdmin']) H[h] = N(await mench.write(q, SITE, SITE, ENTITY, { value: '@' + h + '\n\n' + h }));
    const keys = { index: Buffer.alloc(32, 7) }, make = (who, says, list = 'APIKeys', open = 'mench_') => key.make(pool, { site: SITE, member: H[who], list: H[list], keys, open, says }), links = async () => (await mench.links(q, { entity_type: INCLUDE, entity_out: [H.Ann, H.Bo], alone: true }, 'entity_in, num, value', 'id')).map(l => [Object.keys(H).find(h => H[h] === N(l.entity_in)), String(l.num), l.value]);

    // each fact is a link, and nothing on Mench holds the key
    const one = await make('Ann', { name: 'My script', may: 'write' }), all = await links(); is(all.slice(1), [['KeyName', String(one.id), 'My script'], ['KeyMay', String(one.id), '@' + H.APIScopeWrite], ['KeyEnds', String(one.id), one.token.slice(-4)]]);
    assert.ok(/^mench_[A-Za-z0-9_-]{43}$/.test(one.token) && all[0][0] === 'APIKeys' && /^[0-9a-f]{64}$/.test(all[0][2])); assert.ok(!JSON.stringify(all).includes(one.token.slice(6, 20)));
    const who = (token, list = 'APIKeys') => key.whose(q, H[list], keys, token); is(await who(one.token), { id: one.id, member: H.Ann, says: { name: 'My script', may: 'write', ends: one.token.slice(-4) } });
    is([await who('mench_' + 'x'.repeat(43)), await who(one.token, 'BrowserConnections'), await key.whose(q, 0, keys, one.token)], [null, null, null], 'a key nobody made, and one of another list');

    // an agent's key says where it opens and where it returns to; a browser's what it signs with. Each member has their own
    const two = await make('Ann', { name: 'Claude', may: 'read', address: 'https://mench.com/mcp', back: 'https://claude.ai/back' }), three = await make('Bo', { name: 'Chrome', signs: 'MFkw' }, 'BrowserConnections', 'menchx_');
    is((await key.held(q, H.APIKeys, H.Ann)).map(k => [k.id, k.says.name, k.says.may, k.says.address || '', k.says.back || '']), [[String(two.id), 'Claude', 'read', 'https://mench.com/mcp', 'https://claude.ai/back'], [String(one.id), 'My script', 'write', '', '']]); is((await who(three.token, 'BrowserConnections')).says, { name: 'Chrome', ends: three.token.slice(-4), signs: 'MFkw' });

    // what is said later: the day it was used, once, and another name. What it opens is not changed by hand: such a key opens nothing
    is([await key.say(q, SITE, H.Ann, one.id, { day: '2026-12-31' }), await key.say(q, SITE, H.Ann, one.id, { day: '2026-12-31' }), await key.say(q, SITE, H.Ann, one.id, { name: 'Nightly' })], [1, 0, 1]); is((await who(one.token)).says, { name: 'Nightly', may: 'write', ends: one.token.slice(-4), day: '2026-12-31' });
    const put = (h, k, value) => mench.facts(q, SITE, H.Ann, [{ type: INCLUDE, entity_in: H[h], entity_out: H.Ann, num: k, value }], { num: true }); await put('KeyMay', one.id, '@' + H.APIScopeAdmin); is(await who(one.token), null, 'given more by hand'); await put('KeyMay', one.id, '@' + H.APIScopeWrite); is((await who(one.token)).id, one.id);
    const [at] = await mench.links(q, { entity_in: H.KeyAddress, num: two.id }, 'id'); await mench.takeBack(q, SITE, H.Ann, at.id); is(await who(two.token), null, 'one that was to open a single address opens none without it');

    // revoked by whose it is, with all that is said of it and nothing else
    is(await key.drop(pool, q, { site: SITE, member: H.Bo, list: H.APIKeys, id: one.id }), 0); is(await key.drop(pool, q, { site: SITE, member: H.Ann, list: H.APIKeys, id: one.id }), one.id); is([await who(one.token), (await links()).filter(l => l[1] === String(one.id)), (await key.held(q, H.APIKeys, H.Ann)).length], [null, [], 1]);

    // none is made before Mench holds all that is said of one
    is(await key.ready(q), true); const was = born.idsOf; born.idsOf = async (run, hs) => Object.fromEntries(Object.entries(await was(run, hs)).filter(([h]) => h !== 'keymay')); try { is(await key.ready(q), false); } finally { born.idsOf = was; }
    console.log('API Keys: each thing said of a key is a link, and a key is what it was made as');
  } finally { await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });
