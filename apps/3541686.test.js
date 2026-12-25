// Tests for apps/3541686.js: how an intent of a thread is read back, and who may say a conversation is done. Run: node apps/3541686.test.js
// (What the ledger holds of a thread, and Messages reading it, are checked against a database: e2e-k.)
'use strict';
const assert = require('assert');
const pub = require('../publish');
const inboxOf = require('./3541686');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

(async () => {
  await test('an intent of a thread is taken apart: which way it went, who, how, and its words', () => {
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

  // Multi Calendar's reservation window: the guest's chat for a reservation
  await test('the conversations that name a reservation or its guest: only ones the member reads, the reservation\'s first, newest first', async () => {
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53]]), field: new Map([['LastMessageAt', 60], ['PartNumber', 61]]) };
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return [{ intent: 100, kind: 50, source: 7, act: '300:0', done: false }, { intent: 101, kind: 50, source: 7, act: '500:0', done: true }, { intent: 102, kind: 51, source: 7, act: '600:0', done: false }, { intent: 103, kind: 50, source: 7, act: '700:0', done: false }];
      if (/DISTINCT l\.intent_in AS intent/.test(sql)) { assert.deepStrictEqual(args[0], [21, 22]); return [{ intent: 100, entity: 21 }, { intent: 101, entity: 22 }, { intent: 102, entity: 21 }, { intent: 104, entity: 21 }]; }      // 102 is a review, 104 one the member does not read
      if (/hashtag FROM mench\.intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } });
    const got = await inbox.about({ id: 1 }, [21, 22]);
    assert.deepStrictEqual(got.map(x => x.tag), ['T100', 'T101'], 'the one naming the reservation before the one naming only its guest');
    assert.deepStrictEqual(got[0].names, [21]);
    assert.deepStrictEqual(await inbox.about({ id: 1 }, []), []);
    assert.deepStrictEqual(await inbox.about(null, [21]), []);
  });

  // Who waits for a reply: the last word is what somebody said, not an intent the PMS wrote after it
  await test('a guest waits where they had the last word in the last 7 days, an intent of the PMS after it or not, and nobody closed it', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 22, 21, 0) / 1000, at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51]]), field: new Map([['LastMessageAt', 60], ['PartNumber', 61], ['DeletedAt', 62]]) };
    // the newest intent of each, its way, and for the ones that end on an intent what came before it
    const rows = [[100, 200, NOW - 3600, '←'], [101, 201, NOW - DAY, '→'], [102, 202, NOW - 2 * DAY, '•'], [103, 203, NOW - 3 * DAY, '•'], [104, 204, NOW - 9 * DAY, '←'], [105, 205, NOW - DAY, '←', true], [106, 206, NOW - DAY, '•'], [107, 207, NOW - DAY, '←', false, 51], [108, 208, NOW - DAY, '←']];
    const before = { 102: [[300, NOW - 3 * DAY, '←'], [301, NOW - 4 * DAY, '→']], 103: [[302, NOW - 4 * DAY, '→']], 106: [[303, NOW - 60 * DAY, '←']] }, way = new Map([...rows.map(r => [r[1], r[3]]), ...Object.values(before).flat().map(x => [x[0], x[2]])]);
    let asked = 0; require('../spaces').stub();      // (no space here: whose marks count is asked of it)
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return rows.map(([intent, tail, last, w, done, kind]) => ({ intent, kind: kind || 50, source: 7, act: last + ':' + tail, done: !!done }));
      if (args[1] === 62) return [{ intent_in: 108, value: '2026-12-22T10:00:00Z' }];      // one the PMS no longer has
      if (/left\(body/.test(sql)) { asked += args[0].length; return args[0].map(id => ({ id, body: 'Thread\n;@7\n\n[' + way.get(id) + ' 2026-12-20 10:00 UTC · Someone · Airbnb]\nHello' })); }
      return [];
    };
    const threadRows = async (run, conns, intent) => { const own = rows.find(r => r[0] === intent); return [[own[1], own[2]], ...(before[intent] || [])].map(([id, t], i) => ({ id, at: t, depth: 9 - i, blind: 'b' })); };
    const inbox = inboxOf({ q, pool: null, pub, now: () => NOW * 1000, idsOf: async (run, list) => Object.fromEntries(list.map((h, i) => [h.toLowerCase(), 2000 + i])), engine: { ids: async () => at, threadRows }, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } });
    const ix = await inbox.index({ id: 1 });
    assert.deepStrictEqual(ix.rows.filter(r => r.owed).map(r => r.intent).sort(), [100, 102], 'the guest wrote last, with an intent after it or without; not the answered, the old, the closed, a review, or one its app no longer has');
    const of = intent => ix.rows.find(r => r.intent === intent);
    assert.deepStrictEqual([of(102).said, of(102).way, of(102).saidAt], [300, 'in', NOW - 3 * DAY], 'what an answer is about: the message, not the intent');
    assert.deepStrictEqual([of(103).way, of(106).way, of(106).owed], ['out', 'in', false], 'an intent of yesterday does not bring back a question of two months ago');
    const first = asked; inbox.forget(); await inbox.index({ id: 1 }); assert.strictEqual(asked, first, 'read once for each newest intent');
  });

  // Messages' filters and groups: by status, date, connection, property and kind
  await test('the inbox filtered by status, date, property and kind, grouped, counted, and every match listed for picking', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 14, 18, 0) / 1000;      // 14 December 2026, 10 am in Vancouver (UTC-8 by its clock here: tz 480)
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53]]), field: new Map([['LastMessageAt', 60], ['PartNumber', 61], ['Nickname', 70]]) };
    const rows = [
      { intent: 100, kind: 50, source: 7, act: (NOW - 600) + ':0', done: false },          // today, Beach House
      { intent: 101, kind: 50, source: 7, act: (NOW - DAY) + ':0', done: false },          // yesterday, Beach House
      { intent: 102, kind: 51, source: 8, act: (NOW - 3 * DAY) + ':0', done: false },      // this week, City Loft, a review
      { intent: 103, kind: 50, source: 8, act: (NOW - 10 * DAY) + ':0', done: true },      // done
      { intent: 104, kind: 50, source: 8, act: (NOW - 60 * DAY) + ':0', done: false },     // October, about no property
    ];
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return rows;
      if (/k\.entity_in = \$3/.test(sql)) { assert.strictEqual(args[2], 53); return [{ intent: 100, u: 31 }, { intent: 101, u: 31 }, { intent: 102, u: 32 }, { intent: 103, u: 32 }]; }
      if (/l\.entity_out = ANY\(\$1::bigint\[\]\) AND l\.entity_in = ANY/.test(sql)) return [{ entity_in: 70, entity_out: 31, creator: 7, value: 'Beach House' }, { entity_in: 70, entity_out: 32, creator: 8, value: 'City Loft' }];
      if (/SELECT id, handle FROM mench\.entities/.test(sql)) return [{ id: 31, handle: 'S0000000000000a' }, { id: 32, handle: 'S0000000000000b' }];
      if (/coalesce\(nullif\(name/.test(sql)) return [{ id: 50, name: 'Conversations' }, { id: 51, name: 'Guest Reviews' }];
      if (/body IS NOT NULL/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[← 2026-12-01 10:00 UTC · Guest · Airbnb]\nHello' }));
      if (/hashtag FROM mench\.intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, now: () => NOW * 1000,
      pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }, { id: 8, kin: [], handle: 'GuestyUSA', name: 'Guesty USA' }] } });
    const me = { id: 1 }, site = { id: 1 }, tags = r => r.threads.map(t => t.tag);
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T102', 'T104'], 'pending, newest first');
    assert.deepStrictEqual([r.pending, r.done, r.matching], [4, 1, 4]);
    assert.deepStrictEqual(r.threads[0].listing, { handle: 'S0000000000000a', name: 'Beach House' });
    assert.strictEqual(r.threads[3].listing, undefined);
    assert.deepStrictEqual(r.listings.map(l => [l.handle, l.count]), [['S0000000000000a', 2], ['S0000000000000b', 1], ['none', 1]], 'each property with how many it would show, and those about none last');
    assert.deepStrictEqual(r.kinds.map(k => [k.kind, k.name, k.count]), [['Conversations', 'Conversations', 3], ['GuestReviews', 'Guest Reviews', 1]]);
    r = await inbox.list(site, me, { state: 'all', listing: 'S0000000000000b' });
    assert.deepStrictEqual(tags(r), ['T102', 'T103'], 'a property, pending and done');
    assert.deepStrictEqual(tags(await inbox.list(site, me, { listing: 'none' })), ['T104']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { kind: 'GuestReviews' })), ['T102']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { source: 'GuestyUSA' })), ['T102', 'T104']);
    // days in the reader's own clock: 13 December in Vancouver is yesterday's thread alone
    assert.deepStrictEqual(tags(await inbox.list(site, me, { from: '2026-12-13', to: '2026-12-13', tz: 480 })), ['T101']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { from: '2026-12-08', tz: 480 })), ['T100', 'T101', 'T102']);
    // grouped by date: today, yesterday, the last 7 days, then the month, each with its count
    r = await inbox.list(site, me, { group: 'date', tz: 480 });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.count]), [['today', 1], ['yesterday', 1], ['week', 1], ['2026-10', 1]]);
    assert.deepStrictEqual(r.threads.map(t => t.group), ['today', 'yesterday', 'week', '2026-10']);
    // grouped by property: each group in the order of its newest message, named
    r = await inbox.list(site, me, { group: 'listing', state: 'all' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['S0000000000000a', 'Beach House', 2], ['S0000000000000b', 'City Loft', 2], ['none', '', 1]]);
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.more, '');
    r = await inbox.list(site, me, { group: 'source' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['GuestyCanada', 'Guesty Canada', 2], ['GuestyUSA', 'Guesty USA', 2]]);
    // every match, for picking them all at once: tags only
    r = await inbox.list(site, me, { ids: true, state: 'all' });
    assert.deepStrictEqual(r.tags, ['T100', 'T101', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.threads, undefined);
    // the left menu's number: who waits for a reply. Of the four pending, two are guests of the last 7 days (one is a review, one is of October)
    assert.strictEqual(await inbox.waiting(me), 2);
    assert.strictEqual(await inbox.waiting(null), null);
    r = await inbox.list(site, me, { state: 'waiting' });
    assert.deepStrictEqual([tags(r), r.matching, r.waits, r.pending], [['T100', 'T101'], 2, 2, 4]);
  });

  // Only what is about a property Genie is on for
  await test('a guest conversation or review is listed only when its property is one Genie is on for', async () => {
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['PMSEmails', 52], ['Listings', 53]]), field: new Map([['LastMessageAt', 60], ['PartNumber', 61], ['Nickname', 70]]) };
    const rows = [
      { intent: 100, kind: 50, source: 7, act: '1700000500:0', done: false },      // about listing 31, Genie on
      { intent: 101, kind: 51, source: 7, act: '1700000400:0', done: false },      // a review of listing 32, Genie off
      { intent: 102, kind: 50, source: 7, act: '1700000300:0', done: false },      // about no property
      { intent: 103, kind: 52, source: 7, act: '1700000200:0', done: false },      // an email: about no listing by its kind, kept
      { intent: 104, kind: 50, source: 7, act: null, done: false },                // one intent as first brought in, about listing 32
      { intent: 105, kind: 50, source: 7, act: null, done: false },                // and one about listing 31
    ];
    const q = async (sql) => {
      if (/AS kind,/.test(sql)) return rows;
      if (/k\.entity_in = \$3/.test(sql)) return [{ intent: 100, u: 31 }, { intent: 101, u: 32 }, { intent: 104, u: 32 }, { intent: 105, u: 31 }];
      if (/SELECT id, handle FROM mench\.entities/.test(sql)) return [{ id: 31, handle: 'S0000000000000a' }];
      if (/body IS NOT NULL/.test(sql)) return [100, 101, 102, 103].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[← 2026-12-01 10:00 UTC · Guest · Airbnb]\nHi' }));
      return [];
    };
    let on = new Set([31]);
    const inbox = inboxOf({ q, pool: null, pub, now: () => 1000 * 1000, engine: { ids: async () => at }, genie: async () => on, pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }] } });
    const me = { id: 1 }, site = { id: 1 };
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T100', 'T103'], 'the conversation about a Genie property, and the email; not the review of the other property, nor the one about none');
    assert.strictEqual(r.pending, 2);
    assert.strictEqual(r.sources[0].old, 1, 'of those still one intent, only the one about a Genie property is counted');
    assert.deepStrictEqual(r.listings.map(l => l.handle), ['S0000000000000a', 'none']);
    assert.strictEqual(await inbox.waiting(me), 2);
    // while the listings are still being read: none of the property management system's conversations, and no number for the menu
    on = null; inbox.forget(me);
    r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T103']);
    assert.strictEqual(r.waiting, true);
    assert.strictEqual(await inbox.waiting(me), null);
  });

  console.log(process.exitCode ? 'inbox: some tests failed' : 'inbox: ' + passed + ' tests passed');
})();
