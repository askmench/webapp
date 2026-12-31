// Messages (@Messages): the kept list of the conversations that connections brought in (3541686.threads.js). Run: node apps/3541686.threads.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is held to a list read whole, whatever happens to a conversation. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const threadsOf = require('./3541686.threads'), ID = require('../ids'), N = Number;
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const W = { kinds: [50], conns: [7], trusted: [7], at: 60, done: 90, part: 61, listings: 53, lists: [70], ways: [80], wayList: 81 };

(async () => {
  await test('read whole once, then only what was written about; and read whole again after ten minutes, behind whoever asks', async () => {
    let clock = 1e12, top = 10, about = [], other = [], fail = false; const asked = [], all = new Map([[100, '300:201'], [101, '400:202']]), q = async (sql, args) => { if (fail) throw new Error('the database is away');
      if (/max\(id\) AS id/.test(sql)) return [{ id: top }]; if (/ AS thread\b/.test(sql)) { asked.push('since ' + args[0]); return [...about.map(id => ({ id, thread: true })), ...other.map(id => ({ id, thread: false }))]; }
      if (/AS kind,/.test(sql)) { const some = args[8] || null; asked.push(some ? 'some ' + some.join() : 'all'); return [...all].filter(([id]) => !some || some.includes(id)).map(([intent, act]) => ({ intent, kind: 50, source: 7, act, began: '100.5', done: false })); } return []; };
    const threads = threadsOf({ q, now: () => clock }), says = async () => [...(await threads(W)).values()].map(r => r.intent + ':' + r.last + ':' + r.tail).sort().join(' '), did = () => asked.splice(0).join(', ');
    assert.strictEqual(await says(), '100:300:201 101:400:202'); assert.strictEqual(did(), 'all'); assert.strictEqual(await says(), '100:300:201 101:400:202'); assert.strictEqual(did(), '', 'nothing was written: nothing is read');
    const was = await threads(W); all.set(100, '500:203'); top = 12; about = [100]; other = [203]; assert.strictEqual(await says(), '100:500:203 101:400:202'); assert.strictEqual(did(), 'since 10, some 100', '(203 is a message)');
    assert.ok(was !== await threads(W) && was.get(100).last === 300, 'whoever holds the list of before holds it as it was'); all.set(101, '350:199'); top = 13; about = []; other = [202]; assert.strictEqual(await says(), '100:500:203 101:350:199', 'its newest message was taken away, and nothing said which conversation it was of'); assert.strictEqual(did(), 'since 12, some 101');
    const same = await threads(W); top = 14; other = []; assert.strictEqual(await says(), '100:500:203 101:350:199'); assert.strictEqual(did(), 'since 13', 'what was written is about no intent');
    top = 9000; other = Array.from({ length: 6000 }, (x, i) => i + 3000); await says(); assert.strictEqual(did(), 'since 14', 'an import of what is no conversation reads none'); assert.strictEqual(await threads(W), same, 'and the list is the one it was'); other = []; top = 9; assert.strictEqual(await says(), '100:500:203 101:350:199'); assert.strictEqual(did(), 'all', 'a Mench that lost interactions');
    top = 20; about = Array.from({ length: 2001 }, (x, i) => i + 1000); await says(); assert.strictEqual(did(), 'since 9, all', 'too many to read one by one'); about = []; top = 50021; await says(); assert.strictEqual(did(), 'all', 'and too many to look at');
    clock += 600001; all.set(102, '600:204'); assert.strictEqual(await says(), '100:500:203 101:350:199', 'nobody waits for it'); await new Promise(setImmediate); await new Promise(setImmediate); assert.strictEqual(did(), 'all'); assert.strictEqual(await says(), '100:500:203 101:350:199 102:600:204');
    fail = true; await assert.rejects(says(), /away/); fail = false; assert.strictEqual(await says(), '100:500:203 101:350:199 102:600:204', 'and it goes on where it was');
    await Promise.all([says(), says(), says()]); assert.strictEqual(did(), '', 'each looks, after whoever is looking');
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('the conversations connections brought in: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Two connections, forty conversations, and three hundred things that happen to them, each held to a list read whole
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, { ENTITY, INTENT, INCLUDE, MENTION, REPLY, REMOVAL, INCLUDES_ANY, SEEN_INTENT, LISTED_INTENT: LISTED } = ID;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const append = async (by, type, o = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_replaces => $9, p_id => $10, p_num => $11) AS id`, [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.id ?? null, o.num ?? null]))[0].id);
    let at = 0; for (const [type, kind] of [[MENTION, ID.MENTIONS], [INCLUDES_ANY, ID.MENTIONS], [REPLY, ID.IDEAS], [SEEN_INTENT, ID.VIEWS]]) { await append(ENTITY, ENTITY, { v: '@T' + type + '\nx\nA type', id: type }); await append(ENTITY, INCLUDE, { ui: kind, uo: type, id: 9000000 + ++at }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const E = {}; for (const h of ['Guesty', 'Email', 'Stranger', 'Conversations', 'Reviews', 'MessageAt', 'Done', 'Part', 'Gone', 'Listings', 'Guests', 'Bookings', 'Beach', 'Loft', 'Ann', 'Bo', 'Stay1', 'Stay2', 'Read', 'Starred', 'Ways', 'Airbnb', 'ByText', 'Tom', 'Sue']) E[h] = await append(ENTITY, ENTITY, { v: '@' + h + '\nx\n' + h });
    for (const [list, of] of [['Listings', 'Beach'], ['Listings', 'Loft'], ['Guests', 'Ann'], ['Guests', 'Bo'], ['Bookings', 'Stay1'], ['Bookings', 'Stay2']]) await append(ENTITY, INCLUDE, { ui: E[list], uo: E[of] });
    const w = { kinds: [E.Conversations, E.Reviews], conns: [E.Guesty, E.Email], trusted: [E.Guesty, E.Email], at: E.MessageAt, done: E.Done, part: E.Part, gone: E.Gone, listings: E.Listings, guests: E.Guests, reservations: E.Bookings, lists: [E.Read, E.Starred], ways: [E.Airbnb, E.ByText], wayList: E.Ways }, only = { ...w, conns: [E.Email] };
    let seed = 7, second = 1700000000, made = 0; const rnd = k => { let t = seed = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % k; }, pick = list => list[rnd(list.length)], heads = [], messages = [], done = new Map(), said = [];
    const start = async () => { const by = pick([E.Guesty, E.Email]), id = await append(by, INTENT, { v: '#C' + ++made + '\nA conversation' }), links = [await append(by, MENTION, { ui: pick(w.kinds), pi: id, v: 'x' + made })];
      links.push(await append(by, INCLUDES_ANY, { ui: by, pi: id })); if (rnd(8)) links.push(await append(by, MENTION, { ui: E.MessageAt, pi: id, v: (second += 60) + '.5' })); for (const some of [['Beach', 'Loft'], ['Ann', 'Bo'], ['Stay1', 'Stay2'], ['Airbnb']]) if (rnd(3)) await append(by, MENTION, { ui: E[pick(some)], pi: id }); heads.push({ id, by, limit: links[1] }); };
    const say = async (by = null) => { const c = pick(heads), id = await append(by || c.by, INTENT, { v: '#M' + ++made + '\nA message' }), l = await append(by || c.by, REPLY, { pi: id, po: c.id, num: second += 60 }); messages.push([id, l]); };
    const take = async id => { await append(E.Guesty, REMOVAL, { replaces: id }); };
    for (let i = 0; i < 40; i++) await start(); for (let i = 0; i < 60; i++) await say();
    const threads = threadsOf({ q }), rowsOf = async (t, x) => [...(await t(x)).values()].sort((a, b) => a.intent - b.intent), kinds = [say, say, say, start, () => say(E.Stranger),
      async () => { const c = pick(heads); if (done.has(c.id)) { await take(done.get(c.id)); done.delete(c.id); } else done.set(c.id, await append(c.by, MENTION, { ui: E.Done, pi: c.id })); },
      async () => { if (!messages.length) return; const [[, l]] = messages.splice(rnd(messages.length), 1); await take(l); },                                                    // a message taken out of its conversation
      async () => { if (!messages.length) return; const [[id, l]] = messages.splice(messages.length - 1, 1); await take(l); await take(id); },                                     // and the newest one, gone altogether
      async () => { const c = pick(heads), to = c.by === E.Guesty ? E.Email : E.Guesty; c.limit = await append(c.by, INCLUDES_ANY, { ui: to, pi: c.id, replaces: c.limit }); },      // moved to the other connection
      async () => { const c = pick(heads), who = pick([E.Tom, E.Sue]), had = said.find(x => x.c === c && x.who === who), l = await append(who, LISTED, { ui: who, uo: pick(w.lists), pi: c.id, v: String(rnd(2)), replaces: had && rnd(2) ? had.l : undefined }); if (had) had.l = l; else said.push({ c, who, l }); },      // somebody said something of one
      async () => { if (said.length) await take(said.splice(rnd(said.length), 1)[0].l); }, async () => { const c = pick(heads); await append(c.by, LISTED, { ui: E.ByText, uo: E.Ways, pi: c.id, num: second }); }, async () => { const c = pick(heads); if (!rnd(4)) await append(c.by, MENTION, { ui: E.Gone, pi: c.id, v: String(second) }); },
      async () => { const c = pick(heads); await append(c.by, MENTION, { ui: E.Part, pi: c.id }); }, async () => { const c = pick(heads); await append(c.by, MENTION, { ui: E[pick(['Beach', 'Loft', 'Ann', 'Stay2', 'Airbnb'])], pi: c.id }); }, async () => { const c = pick(heads); await append(E.Stranger, SEEN_INTENT, { ui: E.Stranger, pi: c.id }); }];
    let looked = 0, most = 0, says = 0;
    for (let i = 0; i < 300; i++) { for (let k = rnd(3); k >= 0; k--) await pick(kinds)(); for (const x of [w, only]) { const got = await rowsOf(threads, x); assert.deepStrictEqual(got, await rowsOf(threadsOf({ q }), x), 'after ' + (i + 1) + ' things that happened'); looked++; most = Math.max(most, got.length); says = Math.max(says, got.reduce((k, r) => k + r.said.length, 0)); } }
    n++; assert.ok(looked === 600 && most > 30 && says > 2, looked + ' lists, ' + most + ' conversations at most, of which ' + says + ' things are said');
    // as a message comes in, its conversation is put on the list of the way it came by: once for each way that is no booking site (apps/3900164.pmsimport.js)
    const { cameBy } = require('./3900164.pmsimport'), new$ = (await start(), heads[heads.length - 1]), came = (...of) => require('../together')(pool, run => cameBy(run, { messageschannels: E.Ways, writtenbytext: E.ByText }, ENTITY, new$.by, new$.id, new Map(of)));
    const waysOf = async () => (await q(`SELECT entity_in, num FROM mench.active_links WHERE entity_type = ${LISTED} AND entity_out = $1 AND intent_in = $2`, [E.Ways, new$.id])).map(r => [N(r.entity_in), N(r.num)]);
    assert.deepStrictEqual([await came(['sms', second + 1], ['fax', second + 2]), await came(['sms', second + 9]), await waysOf()], [1, 0, [[E.ByText, second + 1]]], 'with the second they first did'); n++;
    const one = (await rowsOf(threads, w)).find(r => r.guest && r.listing && r.bookings.length && r.ways.includes(E.ByText)); assert.ok(one && [E.Ann, E.Bo].includes(one.guest) && [E.Beach, E.Loft].includes(one.listing), 'whom and what one is about, and where they write');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
