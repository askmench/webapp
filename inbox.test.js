// Tests for inbox.js: how a post of a thread is read back, and who may say a conversation is done. Run: node inbox.test.js
// (What the ledger holds of a thread, and Messages reading it, are checked against a database: e2e-k.)
'use strict';
const assert = require('assert');
const pub = require('./publish');
const inboxOf = require('./inbox');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

(async () => {
  await test('a post of a thread is taken apart: which way it went, who, how, and its words', () => {
    const head = 'Conversation with Ann Guest\n;@7\n@12 4821\n@13 1790000000.1234\n@88\n@99 5550\n\n[← 2026-11-01 10:01 UTC · Guest, Ann Guest · Airbnb]\nHi @⁠Shervin, see you @ 5pm\n\nSecond paragraph';
    assert.deepStrictEqual(inboxOf.read(head), { title: 'Conversation with Ann Guest', way: 'in', who: 'Guest, Ann Guest', via: 'Airbnb', words: 'Hi @Shervin, see you @ 5pm\n\nSecond paragraph' });
    assert.deepStrictEqual(inboxOf.read('Host, Tom · Email\n;@7\n@13 1790000060.99\n+#55\n\n[→ 2026-11-01 10:02 UTC · Host, Tom · Email]\nWelcome'), { title: 'Host, Tom · Email', way: 'out', who: 'Host, Tom', via: 'Email', words: 'Welcome' });
    assert.strictEqual(inboxOf.read('Note\n;@7\n\n[• 2026-11-01 10:03 UTC · Note by Tom]\nCall her back').way, 'note');
    // no line in brackets, or one with nothing but the arrow: its words are all there is
    assert.deepStrictEqual(inboxOf.read('Subject\n;@7\n\n[←]\nJust words'), { title: 'Subject', way: 'in', who: '', via: '', words: 'Just words' });
    assert.deepStrictEqual(inboxOf.read('Subject\n;@7\n\nJust words'), { title: 'Subject', way: 'out', who: '', via: '', words: 'Just words' });
    // the line the site adds for a language is no part of the words
    assert.strictEqual(inboxOf.read('Avis\n;@7\n\n[← 2026-09-30 10:00 UTC · Guest · Booking.com review]\nTrès bien\n@3301').words, 'Très bien');
    assert.strictEqual(inboxOf.read('').title, '');
  });

  await test('a conversation is said to be done by a person signed in, never through a key', async () => {
    const asked = [], inbox = inboxOf({ q: async sql => { asked.push(sql); return []; }, pool: null, pub, engine: { ids: async () => ({ ready: true, done: 1 }) }, pms: { readable: async () => [] } });
    await assert.rejects(() => inbox.mark({ id: 1 }, null, { thread: 'Sabc' }), pub.Say);
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5, viaKey: true, scope: 'admin' }, { thread: 'Sabc' }), e => e instanceof pub.Say && /API key/.test(e.message));
    assert.strictEqual(asked.length, 0);                        // refused before the ledger is asked anything
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: '' }), pub.Say);
    // one who reads no connection reads no thread: the conversation is not theirs to mark
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: 'Sabc' }), e => e instanceof pub.Say && /not one you read/.test(e.message));
    assert.deepStrictEqual((await inbox.list({ id: 1 }, { id: 5 }, {})).threads, []);
    assert.strictEqual(await inbox.list({ id: 1 }, null, {}), null);
  });

  // Multi Calendar's reservation window (Shervin, 13 December 2026, 7:23 pm): the guest's chat for a reservation
  await test('the conversations that name a reservation or its guest: only ones the member reads, the reservation\'s first, newest first', async () => {
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51]]), field: new Map([['LastMessageAt', 60], ['PartNumber', 61]]) };
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return [{ post: 100, kind: 50, source: 7, act: '300:0', done: false }, { post: 101, kind: 50, source: 7, act: '500:0', done: true }, { post: 102, kind: 51, source: 7, act: '600:0', done: false }, { post: 103, kind: 50, source: 7, act: '700:0', done: false }];
      if (/DISTINCT l\.post_in AS post/.test(sql)) { assert.deepStrictEqual(args[0], [21, 22]); return [{ post: 100, user: 21 }, { post: 101, user: 22 }, { post: 102, user: 21 }, { post: 104, user: 21 }]; }      // 102 is a review, 104 one the member does not read
      if (/hashtag FROM mench\.posts/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } });
    const got = await inbox.about({ id: 1 }, [21, 22]);
    assert.deepStrictEqual(got.map(x => x.tag), ['T100', 'T101'], 'the one naming the reservation before the one naming only its guest');
    assert.deepStrictEqual(got[0].names, [21]);
    assert.deepStrictEqual(await inbox.about({ id: 1 }, []), []);
    assert.deepStrictEqual(await inbox.about(null, [21]), []);
  });

  console.log(process.exitCode ? 'inbox: some tests failed' : 'inbox: ' + passed + ' tests passed');
})();
