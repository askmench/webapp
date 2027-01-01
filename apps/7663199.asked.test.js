// What a member asked for in the chats that build Mench, out of an export of Claude (apps/7663199.asked.js): each message in their own words, limited to them, with its minute and its chat, once. Run: node apps/7663199.asked.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), ID = require('../ids'), asked = require('./7663199.asked'), N = Number;
test('a message stands by its first line, or by how that begins where it is long, with all of it under that', () => {
  const long = 'Okay, nice. Now I am looking at the database. I want to know why, in the active intents, the hashtag field is not indexed, and what the other fields are for, one by one.';
  assert.strictEqual(asked.headed('Make a door\nIn oak.'), 'Make a door\nIn oak.'); assert.strictEqual(asked.headed(long + '\nAnd more.'), 'Okay, nice. Now I am looking at the database.\n\n' + long + '\nAnd more.');
  const run = 'word '.repeat(60).trim(), [head, , ...rest] = asked.headed(run).split('\n'); assert.ok(head.length <= 111 && head.endsWith('word…')); assert.deepStrictEqual(rest, [run]);
});
if (process.env.MENCH_TEST_PG) test('what is ticked is written once, as the member, for them alone; what is no chat of theirs is not', async () => {
  const fs = require('fs'), path = require('path'), { Pool } = require('pg'), born = require('../born'), pub = require('../publish'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, H = {};
  const add = async (by, type, c = {}) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_value => $5) AS id', [by, type, c.ui || null, c.uo || null, c.v || null]))[0].id), entity = async (h, by = 1) => { H[h] = await add(by, ID.ENTITY, { v: '@' + h + '\n\n' + h }); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Ann', 'Bob', 'ClaudeChats', 'WhatYouAsked', 'Finished']) await entity(h); await entity('DoorsChat', H.Ann); await entity('RoofChat', H.Ann); await entity('BobsChat', H.Bob); await entity('Import', H.Ann); for (const h of ['DoorsChat', 'RoofChat', 'BobsChat']) await add(1, ID.INCLUDE, { ui: H.ClaudeChats, uo: H[h] });
    const wrote = [], M = require('./7663199'), me = { id: H.Ann }, it = asked({ q, most: () => 500, messageText: M.messageText, write: async work => work(q), pub: { Say: pub.Say, writeOne: async (run, { me: by, text }) => { const id = await add(by.id, ID.INTENT, { v: '#W' + wrote.length + '\n' + text }); for (const m of text.matchAll(/^(;?)@(\d+) ?(.*)$/gm)) await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_intent_in => $4, p_value => $5)', [by.id, m[1] ? ID.INCLUDES_ANY : ID.MENTION, N(m[2]), id, m[3]]); wrote.push([by.id, text]); return { id, limited: text.includes(';@' + by.id), interactions: 5 }; } } });
    assert.deepStrictEqual((await it.chats(me)).map(c => c.handle).sort(), ['DoorsChat', 'RoofChat']); assert.deepStrictEqual([(await it.chats({ id: H.Bob })).map(c => c.handle), await it.chats({ id: 999 })], [['BobsChat'], []]);
    assert.deepStrictEqual([(await it.offered(me)).list, await it.offered({ id: 999 })], [{ name: 'WhatYouAsked', href: '/whatyouasked' }, null]);
    const list = [{ t: 'Make a door\nAsk @todo and #help', chat: H.DoorsChat, when: '2026-12-30 09:12' }, { t: 'Mend the roof', chat: H.RoofChat, when: '2026-12-30 09:12' }, { t: 'Not mine', chat: H.BobsChat, when: '2026-12-30 09:12' }, { t: 'When?', chat: H.DoorsChat, when: 'yesterday' }, { t: ' ', chat: H.DoorsChat, when: '2026-12-30 09:14' }];
    assert.deepStrictEqual(await it.bring({ id: 1 }, me, H.Import, list, 100), { id: 'asked', wrote: 2, intents: 2, interactions: 10 });
    assert.deepStrictEqual(wrote[0], [H.Ann, 'Make a door\n;@' + H.Ann + '\n@' + H.WhatYouAsked + ' 2026-12-30 09:12\n@' + H.DoorsChat + '\n@' + H.Finished + '\n@' + H.Import + '\nAsk @\u2060todo and #\u2060help'], 'the words name nobody, and the lines say what it is, when and where');
    assert.deepStrictEqual([...await it.came(me, [H.Import, H.Ann])], [[H.Import, 2]], 'two came with this import, and taking it back takes them back'); assert.deepStrictEqual([...await it.came({ id: H.Bob }, [H.Import])], []);
    assert.deepStrictEqual((await it.held(me)).sort(), [H.DoorsChat + ' 2026-12-30 09:12', H.RoofChat + ' 2026-12-30 09:12'].sort());
    assert.deepStrictEqual(await it.bring({ id: 1 }, me, H.Import, [...list, { t: 'And a handle', chat: H.DoorsChat, when: '2026-12-31 18:40' }], 100), { id: 'asked', wrote: 1, intents: 1, interactions: 5 }, 'the same file again brings what is new in it');
    await assert.rejects(it.bring({ id: 1 }, me, H.Import, [{ t: 'x'.repeat(501), chat: H.DoorsChat, when: '2027-01-01 08:00' }], 100), /longer than/); await assert.rejects(it.bring({ id: 1 }, me, H.Import, [{ t: 'One more', chat: H.DoorsChat, when: '2027-01-01 08:00' }], 0), /all you can bring in today/); assert.strictEqual(wrote.length, 3);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE'); await pool.end(); }
});
