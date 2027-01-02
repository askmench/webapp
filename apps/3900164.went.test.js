// Connectors (@Connectors): which way each message of a thread went, said by a link (3900164.went.js). Run: node apps/3900164.went.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG, what was brought in before is said on a Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const went = require('./3900164.went'), M = require('./3900164.pmsmodel'), ID = require('../ids'), N = Number;
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const X = { messagesthatcamein: 11, messagesthatwentout: 12, linesnotfortheotherside: 13, writtenbyemail: 21, writtenbytext: 22, whatsapp: 23 };
const body = line => 'Ann · Airbnb\n;@7\n+#1 1700000000.b\n\n' + line + '\nHello';

(async () => {
  await test('the first line of a message says which way it went and how it came, as Messages reads it', () => {
    const read = require('./3541686').read, lines = ['[\u2190 2026-12-30 10:00 · Guest, Ann · Airbnb]', '[\u2192 2026-12-30 10:05 · Sam Host · Email]', '[\u2022 Log]', '[\u2190 Ann · WhatsApp]', '[\u2192]'];
    assert.deepStrictEqual(lines.map(l => went.lineOf(body(l))), [{ side: 'in', via: 'Airbnb' }, { side: 'out', via: 'Email' }, { side: 'note', via: '' }, { side: 'in', via: 'WhatsApp' }, { side: 'out', via: '' }]);
    for (const l of lines) assert.deepStrictEqual([went.lineOf(body(l)).side, went.lineOf(body(l)).via], [read(body(l)).way, read(body(l)).via], l);
    assert.deepStrictEqual([went.lineOf(body('[2026-12-30 10:00 · Ann · Airbnb]')), went.lineOf('A title alone'), went.lineOf(''), went.lineOf(null)], [{ side: '', via: 'Airbnb' }, { side: '', via: '' }, { side: '', via: '' }, { side: '', via: '' }], 'one that says no way is given none');
    assert.strictEqual(went.lineOf('T\n\n\u2060[\u2190 Ann]\nHi').side, 'in', 'a sign that keeps a word from being a reference is no part of it');
  });

  await test('one link a message: the list of its way, and the way the other side wrote by where that is another than its conversation\'s own', () => {
    const L = ID.LISTED_INTENT, of = (spec, m) => went.linkOf(X, spec, { intent: 5, ...m });
    assert.deepStrictEqual(went.listsOf(X), { in: 11, out: 12, note: 13 });
    assert.deepStrictEqual(of({}, { side: 'in', way: '' }), { type: L, entity_out: 11, intent_in: 5 });
    assert.deepStrictEqual(of({}, { side: 'in', way: 'whatsapp' }), { type: L, entity_out: 11, intent_in: 5, entity_in: 23 });
    assert.deepStrictEqual(of({ way: 'whatsapp' }, { side: 'in', way: 'whatsapp' }), { type: L, entity_out: 11, intent_in: 5 }, 'the kind of its thread says that already');
    assert.deepStrictEqual(of({ way: 'sms' }, { side: 'in', way: 'email' }), { type: L, entity_out: 11, intent_in: 5, entity_in: 21 });
    assert.deepStrictEqual([of({}, { side: 'out', way: 'email' }), of({}, { side: 'note', way: 'sms' })], [{ type: L, entity_out: 12, intent_in: 5 }, { type: L, entity_out: 13, intent_in: 5 }], 'how it came is said of what came');
    assert.deepStrictEqual([went.linkOf({}, {}, { intent: 5, side: 'in' }), went.linkOf(X, {}, { intent: 0, side: 'in' }), went.linkOf(X, {}, { intent: 5, side: 'sideways' })], [null, null, null], 'nothing where Mench does not hold the list yet');
    assert.deepStrictEqual(Object.keys(M.WENT), ['in', 'out', 'note']);
  });

  await test('the import writes them in one question, and none where there is none to write', async () => {
    const asked = [], run = async (sql, args) => { asked.push(JSON.parse(args[2])); return [{ ids: JSON.parse(args[2]).map((x, i) => i + 1) }]; };
    assert.strictEqual(await went.said(run, X, 1, 7, {}, [{ intent: 5, side: 'in', way: 'sms' }, { intent: 6, side: 'out' }, { intent: 0, side: 'in' }]), 2);
    assert.deepStrictEqual(asked[0].map(r => [r.type, r.entity_out, r.intent_in, r.entity_in || 0]), [[ID.LISTED_INTENT, 11, 5, 22], [ID.LISTED_INTENT, 12, 6, 0]]);
    assert.strictEqual(await went.said(run, {}, 1, 7, {}, [{ intent: 5, side: 'in' }]), 0); assert.strictEqual(asked.length, 1);
  });

  if (process.env.MENCH_TEST_PG) await onMench(process.env.MENCH_TEST_PG);
  console.log('which way each message went: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Two connections, three threads, and what the server's own work says of the messages that were brought in before
async function onMench(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, { ENTITY, INTENT, INCLUDE, MENTION, REPLY, LISTED_INTENT: LISTED } = ID, numbers = require('../numbers');
  const was = numbers.use({ now: new Map([['messagessaidwhichwayataturn', 4]]), lost: [], missing: [] });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const append = async (by, type, o = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_replaces => $9, p_id => $10, p_num => $11) AS id`, [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.id ?? null, o.num ?? null]))[0].id);
    let at = 0; for (const [type, kind] of [[MENTION, ID.MENTIONS], [REPLY, ID.IDEAS]]) { await append(ENTITY, ENTITY, { v: '@T' + type + '\nx\nA type', id: type }); await append(ENTITY, INCLUDE, { ui: kind, uo: type, id: 9000000 + ++at }); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const E = {}; for (const h of ['Guesty', 'Phone', 'Stranger', 'Ann', 'MessageAt', 'Conversations', 'PMSWhatsApp', 'In', 'Out', 'Aside', 'Email', 'WhatsApp']) E[h] = await append(ENTITY, ENTITY, { v: '@' + h + '\nx\n' + h });
    E.SMS = await append(ENTITY, ENTITY, { v: '@ByText\nx\nText Message' });
    const x = { messagesthatcamein: E.In, messagesthatwentout: E.Out, linesnotfortheotherside: E.Aside, writtenbyemail: E.Email, writtenbytext: E.SMS, whatsapp: E.WhatsApp };
    const ids = async () => ({ extra: x, field: new Map([['MessageAt', E.MessageAt]]), kind: new Map([['Conversations', E.Conversations], ['PMSWhatsApp', E.PMSWhatsApp]]) });
    let second = 1700000000, made = 0; const text = (line, words = 'Hello') => 'Somebody\n\n' + (line ? line + '\n' : '') + words;
    const head = async (conn, kind, line) => { const id = await append(conn, INTENT, { v: '#C' + ++made + '\n' + text(line) }); await append(conn, MENTION, { ui: E[kind], pi: id, v: 'x' + made }); await append(conn, MENTION, { ui: E.MessageAt, pi: id, v: (second += 60) + '.5' }); return id; };
    const say = async (conn, to, line, by = conn, words) => { const id = await append(by, INTENT, { v: '#M' + ++made + '\n' + text(line, words) }); await append(conn, REPLY, { pi: id, po: to, num: second += 60 }); return id; };
    const links = async () => (await q(`SELECT l.intent_in AS id, l.entity_out AS list, coalesce(l.entity_in, 0) AS way, l.entity_creator AS by FROM mench.active_links l WHERE l.entity_type = $1 AND l.entity_out = ANY($2::bigint[]) ORDER BY l.intent_in, l.id`, [LISTED, [E.In, E.Out, E.Aside]])).map(r => [N(r.id), N(r.list), N(r.way), N(r.by)]);
    // a guest's conversation at Guesty: they write in its chat, by WhatsApp and by a text message, as that way is called; one of the team answers; the log notes; one line says no way
    const a = await head(E.Guesty, 'Conversations', '[\u2190 2026-12-30 10:00 · Guest, Ann · Airbnb]');
    const a1 = await say(E.Guesty, a, '[\u2192 2026-12-30 10:05 · Sam Host · Airbnb]'), a2 = await say(E.Guesty, a, '[\u2022 2026-12-30 10:06 · Log]'), a3 = await say(E.Guesty, a, '[\u2190 2026-12-30 10:07 · Guest, Ann · WhatsApp]', E.Ann), a4 = await say(E.Guesty, a, '[2026-12-30 10:08 · Ann · Airbnb]'), a5 = await say(E.Guesty, a, '[\u2190 2026-12-30 10:09 · Guest, Ann · Text message]', E.Ann);
    const stray = await say(E.Stranger, a, '[\u2190 somebody who answers it on Mench]', E.Stranger);                   // no message of the thread: no connection tied it in
    // a chat by WhatsApp, which comes by nothing else, and a thread of another connection with one message
    const b = await head(E.Phone, 'PMSWhatsApp', '[\u2190 2026-12-30 11:00 · Ann · WhatsApp]'), b1 = await say(E.Phone, b, '[\u2192 2026-12-30 11:01 · Sam Host · WhatsApp]');
    const c = await head(E.Phone, 'Conversations', '[\u2192 2026-12-30 12:00 · Sam Host · Email]');
    const logged = [], B = went.back({ q, write: work => require('../together')(pool, work), ids, log: l => logged.push(l) });
    await test('on a Mench: whole threads at each turn until all of them say it, each link its connection\'s own', async () => {
      assert.strictEqual(await went.back({ q, write: async () => { throw new Error('nothing is to be written'); }, ids: async () => ({ extra: {}, field: new Map(), kind: new Map() }) }).turn(), '', 'a Mench that does not hold the lists yet');
      assert.strictEqual(await B.turn(), 'Said of 5 messages by a link which way they went', 'the first thread whole, though it has more than a turn takes');
      assert.deepStrictEqual(await links(), [[a, E.In, 0, E.Guesty], [a1, E.Out, 0, E.Guesty], [a2, E.Aside, 0, E.Guesty], [a3, E.In, E.WhatsApp, E.Guesty], [a5, E.In, E.SMS, E.Guesty]]);
      assert.ok(logged.length === 1 && /^\[pms\] 1 message says in no first line/.test(logged[0]), 'the one whose line says no way is left as it is');
      assert.strictEqual(await B.turn(), 'Said of 3 messages by a link which way they went');
      assert.deepStrictEqual((await links()).slice(5), [[b, E.In, 0, E.Phone], [b1, E.Out, 0, E.Phone], [c, E.Out, 0, E.Phone]], 'WhatsApp is said of no message of a chat by WhatsApp');
      assert.strictEqual(await B.turn(), ''); assert.ok(B.where().ended > 0 && (await links()).length === 8 && !(await links()).some(l => l[0] === stray || l[0] === a4));
    });
    await test('on a Mench: what the import says of a new message is not said again, and a thread that begins later is looked at as it comes', async () => {
      const a6 = await say(E.Guesty, a, '[\u2190 2026-12-30 13:00 · Guest, Ann · Email]', E.Ann);
      assert.strictEqual(await require('../together')(pool, run => went.said(run, x, ENTITY, E.Guesty, M.KINDS.Conversations, [{ intent: a6, side: 'in', way: 'email' }])), 1);
      const d = await head(E.Guesty, 'Conversations', '[\u2190 2026-12-30 14:00 · Guest, Bo · Airbnb]');
      assert.strictEqual(await B.turn(), 'Said of 1 messages by a link which way they went');
      assert.deepStrictEqual((await links()).filter(l => l[0] === a6 || l[0] === d), [[a6, E.In, E.Email, E.Guesty], [d, E.In, 0, E.Guesty]]);
      assert.strictEqual(await B.turn(), '');
      // another server begins anew, finds nothing to say, and says what a message lacks that was written meanwhile with none
      const late = await say(E.Guesty, a, '[\u2192 2026-12-30 15:00 · Sam Host · Airbnb]'), B2 = went.back({ q, write: work => require('../together')(pool, work), ids });
      assert.strictEqual(await B.turn(), '', 'where it stands, it looks only at threads that begin');
      assert.strictEqual(await B2.turn(), 'Said of 1 messages by a link which way they went'); assert.deepStrictEqual((await links()).filter(l => l[0] === late), [[late, E.Out, 0, E.Guesty]]);
      assert.strictEqual(await B2.turn(), ''); assert.strictEqual((await links()).length, 11);
    });
  } finally { numbers.use(was); await pool.end(); }
}
