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
    const asked = [], inbox = inboxOf({ q: async sql => { asked.push(sql); return []; }, pool: null, pub, seal: {}, keys: async () => ({}), engine: { ids: async () => ({ ready: true, done: 1 }) }, pms: { readable: async () => [] } });
    await assert.rejects(() => inbox.mark({ id: 1 }, null, { thread: 'Sabc' }), pub.Say);
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5, viaKey: true, scope: 'admin' }, { thread: 'Sabc' }), e => e instanceof pub.Say && /API key/.test(e.message));
    assert.strictEqual(asked.length, 0);                        // refused before the ledger is asked anything
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: '' }), pub.Say);
    // one who reads no connection reads no thread: the conversation is not theirs to mark
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: 'Sabc' }), e => e instanceof pub.Say && /not one you read/.test(e.message));
    assert.deepStrictEqual((await inbox.list({ id: 1 }, { id: 5 }, {})).threads, []);
    assert.strictEqual(await inbox.list({ id: 1 }, null, {}), null);
  });

  console.log(process.exitCode ? 'inbox: some tests failed' : 'inbox: ' + passed + ' tests passed');
})();
