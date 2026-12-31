// Tests for apps/27238.link.js: a made-up account that a link opens, until a day. Run: node apps/27238.link.test.js
// MENCH_TEST_PG: a PostgreSQL database the test may drop, for the whole of it on a real database
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const url = process.env.MENCH_TEST_PG, HOME = { id: 2738, host: 'mench.com', handle: 'MENCH' }, CAMP = { id: 555, host: 'atlascamp.org', handle: 'AtlasCamp' }, DAY = 86400000, key = crypto.randomBytes(32), sign = async t => crypto.createHmac('sha256', key).update(t).digest('base64url');

(async () => {
  if (url) {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), zones = require('../zones'), logged = []; require('../spaces').stub([]);
    await pool.query('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await pool.query(fs.readFileSync(path.join(__dirname, '../db', f), 'utf8'));
    const make = async (handle, id) => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + handle + '\n\n' + handle, id || null]))[0].id), include = async (by, under, id, value = null) => Number((await q(`SELECT mench.append(2738, $1, 4230, p_entity_in => $2, p_entity_out => $3, p_value => $4) AS id`, [by, under, id, value]))[0].id);
    for (const [h, id] of [['MENCH', 2738], ['AtlasCamp', 555], ['Shervin', 1], ['Boris', 7], ['Placer', 8], ['ActiveMembers', 4430]]) if (!(await q(`SELECT 1 FROM mench.active_entities WHERE id = $1`, [id])).length) await make(h, id);
    await pool.query(`SELECT setval('mench.interactions_id_seq', 50000)`); const at = {}; for (const h of ['SignInLinks', 'KeyActions', 'MayLogInAs', 'MayKeepPasswords', 'MayMergeEntities', 'BrowserConnections', 'APIKeys', 'SignedOutEverywhere']) at[h] = await make(h);
    for (const h of ['MayLogInAs', 'MayKeepPasswords', 'MayMergeEntities']) await include(1, at.KeyActions, at[h]); await include(1, at.MayLogInAs, 7); born.forget && born.forget();
    const admins = new Set([1]), rights = require('../rights')({ q, admins, lent: id => links.has(id) }); let ahead = 0; const clock = () => Date.now() + ahead, wait = () => new Promise(done => setTimeout(done, 25));      // (Mench's clock and the server's are one here: what comes after comes later)
    const session = require('./4269.session')({ admins, given: rights.given, kept: q, pool, q, sign, letIn: (...a) => links.stands(...a), now: clock });
    const links = require('./27238.link')({ admins, pool, q, session, sign, now: clock, log: line => logged.push(line), freeHandle: async (run, name) => { const base = name.replace(/[^A-Za-z0-9]/g, ''); let h = base, n = 0; while ((await run(`SELECT 1 FROM mench.active_entities WHERE lower(handle) = lower($1)`, [h])).length) h = base + ++n; return h; } });
    const boss = { id: 1, handle: 'Shervin', admin: true }, boris = { id: 7, handle: 'Boris', admin: false, ...await rights.given(7) }, zone = (await zones.now(q)).site, day = ahead => zones.dayIn(zone, Date.now() + ahead * DAY), no = (work, like) => assert.rejects(work, e => like.test(e.message));
    const came = async (word, site = HOME) => { await wait(); const r = await links.enter(site, { word }); return r.ok ? { headers: { cookie: r.cookie.split(';')[0] } } : null; }, who = async (b, site = HOME) => { const u = await session.who(b, site); return u && u.handle; };
    let one, sam;

    await test('an administrator makes an account that is nobody\'s, and a link that is on no database and in no log', async () => {
      one = await links.make(HOME, boss, { name: ' Sam\n Sample ', day: day(20), passwords: true }); assert.deepStrictEqual([one.handle, one.name, one.day, /^[A-Za-z0-9_-]{43}$/.test(one.word)], ['SamSample', 'Sam Sample', day(20), true]);
      [sam] = await q(`SELECT id::int, entity_creator::int AS creator, name, cover, bio FROM mench.active_entities WHERE handle = 'SamSample'`); assert.strictEqual(sam.creator, 1); assert.match(sam.bio, /made-up/);
      assert.deepStrictEqual((await q(`SELECT entity_in::int AS id FROM mench.active_links WHERE entity_out = $1 AND entity_type = 4230 ORDER BY 1`, [sam.id])).map(r => r.id).sort((a, b) => a - b), [2738, 4430, at.SignInLinks, at.MayKeepPasswords].sort((a, b) => a - b));
      assert.strictEqual((await q(`SELECT 1 FROM mench.interactions WHERE value LIKE '%' || $1 || '%'`, [one.word])).length, 0); assert.ok(!logged.some(l => l.includes(one.word)));
      assert.deepStrictEqual((await rights.given(sam.id)).powers, ['maykeeppasswords']);
    });
    await test('the page says whom it opens and signs nobody in; pressed, it does, on that site alone', async () => {
      const said = await links.look(HOME, { word: one.word }); assert.deepStrictEqual(said, { ok: true, name: 'Sam Sample', cover: 'far fa-masks-theater', day: day(20) });
      const b = await came(one.word); assert.strictEqual(await who(b), 'SamSample'); assert.strictEqual(await who(b, CAMP), null); assert.strictEqual(await came(one.word, CAMP), null, 'nor does it open on another site'); assert.strictEqual((await links.look(CAMP, { word: one.word })).ok, false);
      for (const word of [undefined, null, '', 'x', {}, [one.word], one.word.slice(1), one.word + 'A', one.word.slice(0, -1) + (one.word.endsWith('A') ? 'B' : 'A'), crypto.randomBytes(32).toString('base64url')]) if (!Array.isArray(word)) assert.strictEqual(await came(word), null, String(word));
      const [{ value }] = await q(`SELECT value FROM mench.active_links WHERE entity_in = $1`, [at.SignInLinks]); for (const part of Object.values(JSON.parse(value))) assert.strictEqual(await came(part), null, 'what Mench says of it opens nothing');
    });
    await test('it is good through its last day, and everything that came in by it ends with that', async () => {
      const b = await came(one.word), browser = await include(sam.id, at.BrowserConnections, sam.id, '{}'); assert.strictEqual(await links.stands(sam.id, { link: browser }), true);
      ahead = zones.startOf(day(21), zone) - 1000 - Date.now(); assert.strictEqual(await who(b), 'SamSample', 'the last second of the last day'); assert.ok(await came(one.word));
      ahead += 2000; assert.strictEqual(await who(b), null); assert.strictEqual(await came(one.word), null); assert.deepStrictEqual([await links.stands(sam.id, { link: browser }), await links.stands(sam.id)], [false, false], 'a browser, a key, a loop as well'); ahead = 0; assert.strictEqual(await who(b), 'SamSample');
    });
    await test('a new link ends the one before, with everybody who came in by it', async () => {
      const b = await came(one.word), browser = await include(sam.id, at.BrowserConnections, sam.id, '{}'), two = await wait().then(() => links.make(HOME, boss, { entity: '@SamSample', day: day(10) })); assert.strictEqual(two.handle, 'SamSample');
      assert.deepStrictEqual([await who(b), await came(one.word), await links.stands(sam.id, { link: browser })], [null, null, false]); const c = await came(two.word); assert.strictEqual(await who(c), 'SamSample'); assert.strictEqual(await links.stands(sam.id, { link: await include(sam.id, at.BrowserConnections, sam.id, '{}') }), true);
      assert.strictEqual((await q(`SELECT count(*)::int AS n FROM mench.active_links WHERE entity_in = $1`, [at.SignInLinks]))[0].n, 1); one = two;
    });
    await test('closed, it opens nothing, and what it opened stays shut; also where somebody takes it off by hand', async () => {
      const b = await came(one.word); await no(links.close(HOME, boss, { entity: 'SamSample' }), /confirmed first/); await links.close(HOME, boss, { entity: 'SamSample', confirmed: true }); assert.deepStrictEqual([await who(b), await came(one.word), await links.stands(sam.id)], [null, null, false]);
      assert.deepStrictEqual((await links.list(HOME, boss)).rows.map(r => [r.handle, r.open]), [['SamSample', undefined]]);
      one = await links.make(HOME, boss, { entity: 'samsample', day: day(5) }); const c = await came(one.word); assert.strictEqual(await who(c), 'SamSample'); assert.strictEqual(await who(b), null, 'what the old one opened does not come back');
      const [l] = await q(`SELECT id FROM mench.active_links WHERE entity_in = $1`, [at.SignInLinks]); await q(`SELECT mench.append(2738, 1, 44395, p_replaces => $1)`, [l.id]); assert.deepStrictEqual([await who(c), await came(one.word), await links.stands(sam.id)], [null, null, false]);
      one = await links.make(HOME, boss, { entity: 'SamSample', day: day(5) }); assert.ok(await came(one.word), 'and a new one is made all the same');
    });
    await test('a link placed there by hand opens nobody, and shuts nobody out', async () => {
      const word = crypto.randomBytes(32).toString('base64url'), d = crypto.createHash('sha256').update('sign-in link:' + word).digest('hex'), [{ value }] = await q(`SELECT value FROM mench.active_links WHERE entity_in = $1`, [at.SignInLinks]), mine = { headers: { cookie: (await session.begin(7, HOME)).split(';')[0] } };
      for (const v of [JSON.stringify({ d, t: 'aaaa', u: day(60), s: 'x'.repeat(43) }), JSON.stringify({ ...JSON.parse(value), d }), value, JSON.stringify({ u: '' }), JSON.stringify({ u: day(60), s: 'é'.repeat(43) }), JSON.stringify({ u: {}, d: [], s: {} }), 'null', '[]', '{']) { await include(8, at.SignInLinks, 7, v); await include(8, at.SignInLinks, 1, v); }
      assert.strictEqual(await came(word), null); assert.strictEqual(await who(mine), 'Boris'); assert.deepStrictEqual([await links.has(7), await links.has(1), await links.stands(7), await links.stands(1)], [false, false, true, true]); assert.strictEqual(await who(await came(one.word)), 'SamSample');
    });
    await test('whoever has it may do nothing with it but what a new member may, and keep passwords', async () => {
      await include(1, at.MayMergeEntities, sam.id); await include(1, at.MayLogInAs, sam.id); const u = await session.who(await came(one.word), HOME); assert.deepStrictEqual([u.admin, u.powers], [false, ['maykeeppasswords']]); assert.strictEqual(await rights.can(sam.id, 'MayMergeEntities'), false); assert.deepStrictEqual([(await rights.who('MayMergeEntities')).includes(sam.id), (await rights.who('MayKeepPasswords')).includes(sam.id)], [false, true]);
      await no(links.make(HOME, u, { name: 'Another', day: day(5) }), /given that may do it/); await no(links.list(HOME, u), /given that may do it/);
      admins.add(sam.id); assert.deepStrictEqual([await came(one.word), (await links.look(HOME, { word: one.word })).ok, await links.stands(sam.id)], [null, false, false], 'an administrator is opened by no link'); admins.delete(sam.id);
    });
    await test('who may make one, and until when', async () => {
      for (const me of [null, { id: 9 }, { ...boss, viaKey: true }, { ...boss, viaLoop: true }]) await assert.rejects(links.make(HOME, me, { name: 'Nobody', day: day(5) }));
      const his = await links.make(HOME, boris, { name: 'Sam Sample', day: day(0), passwords: true }), [u] = await q(`SELECT id::int FROM mench.active_entities WHERE handle = $1`, [his.handle]); assert.strictEqual(his.handle, 'SamSample1'); assert.deepStrictEqual(await rights.given(u.id), {}, 'only an administrator gives a key action'); assert.ok(await came(his.word), 'good today');
      for (const d of ['', '2026-13-01', '31.12.2026', day(-1), day(91), '9999-12-31']) await no(links.make(HOME, boss, { name: 'Somebody', day: d }), /Choose a last day/); await no(links.make(HOME, boss, { name: ' ', day: day(5) }), /name/);
      await no(links.make(HOME, boss, { entity: 'Boris', day: day(5) }), /not an account a link opens/); await no(links.close(HOME, boss, { entity: 'Shervin', confirmed: true }), /not an account a link opens/); await no(links.make(CAMP, boss, { entity: 'SamSample', day: day(5) }), /not an account a link opens/);
    });
    await pool.end();
  }
  console.log('sign-in links: ' + passed + ' tests passed');
})();
