// Tests for apps/3541686.js: how an intent of a thread is read back, and who may say a conversation is done. Run: node apps/3541686.test.js
// (What Mench holds of a thread, and Messages reading it, are checked against a database: e2e-k.)
'use strict';
const assert = require('assert');
const pub = require('../publish');
const inboxOf = require('./3541686');

// what of the actions counts as new, and since when a review does (3541686.actions.js)
const told = (counts, sinceAt) => ({ levels: async () => ({ counts: new Set(counts), shows: new Set() }), known: async () => ({ sinceAt }) });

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

  await test('whoever answers a conversation by itself reads what was said in it as it is opened: the messages, and nothing that only happened', () => {
    const { spoken } = inboxOf, fs = require('fs'), path = require('path'), text = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
    const opened = { ok: true, items: [{ type: 'msg', way: 'out', text: 'Welcome!' }, { type: 'act', kind: 'dates', said: 'Dates changed' }, { type: 'msg', way: 'in', text: 'Hi' }, { type: 'msg', way: 'note', by: { handle: 'Mate' }, text: 'I call her' }] };
    assert.deepStrictEqual(spoken(opened).map(m => m.text), ['Welcome!', 'Hi']); assert.deepStrictEqual([spoken(null), spoken({ missing: true })], [[], []]);
    assert.ok(/items\.push\(what \? \{ type: 'act'[^\n]*\{ type: 'msg'/.test(text('3541686.js')) && /return \{ ok: true, tag: f\.intent\.hashtag[\s\S]{0,400}?\bitems\b/.test(text('3541686.js')), 'a conversation is opened as items, each a message or something that happened: whoever changes that changes `spoken` too');
    for (const f of ['3541686.assistant.js', '7704294.js']) assert.ok(/spoken\(/.test(text(f)) && !/\bth\.messages\b/.test(text(f)), f + ' asks `spoken`');
  });

  await test('a conversation is said to be done by a person signed in, never through a key', async () => {
    const asked = [], inbox = inboxOf({ q: async sql => { asked.push(sql); return []; }, pool: null, pub, engine: { ids: async () => ({ ready: true, done: 1 }) }, pms: { readable: async () => [] } });
    await assert.rejects(() => inbox.mark({ id: 1 }, null, { thread: 'Sabc' }), pub.Say);
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5, viaKey: true, scope: 'admin' }, { thread: 'Sabc' }), e => e instanceof pub.Say && /API key/.test(e.message));
    assert.strictEqual(asked.length, 0);                        // refused before Mench is asked anything
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: '' }), pub.Say);
    // one who reads no connection reads no thread: the conversation is not theirs to mark
    await assert.rejects(() => inbox.mark({ id: 1 }, { id: 5 }, { thread: 'Sabc' }), e => e instanceof pub.Say && /not one you read/.test(e.message));
    assert.deepStrictEqual((await inbox.list({ id: 1 }, { id: 5 }, {})).threads, []);
    assert.strictEqual(await inbox.list({ id: 1 }, null, {}), null);
  });

  // Multi Calendar's reservation window: the guest's chat for a reservation
  await test('the conversations that name a reservation or its guest: only ones the member reads, the reservation\'s first, newest first', async () => {
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53]]), field: new Map([['MessageAt', 60], ['PartNumber', 61]]) };
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return [{ intent: 100, kind: 50, source: 7, began: '100.1', act: '300:0', done: false }, { intent: 101, kind: 50, source: 7, began: '100.2', act: '500:0', done: true }, { intent: 102, kind: 51, source: 7, began: '100.3', act: '600:0', done: false }, { intent: 103, kind: 50, source: 7, began: '700.4', act: null, done: false }];
      if (/DISTINCT l\.intent_in AS intent/.test(sql)) { assert.deepStrictEqual(args[0], [21, 22]); return [{ intent: 100, entity: 21 }, { intent: 101, entity: 22 }, { intent: 102, entity: 21 }, { intent: 104, entity: 21 }]; }      // 102 is a review, 104 one the member does not read
      if (/hashtag FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } });
    const got = await inbox.about({ id: 1 }, [21, 22]);
    assert.deepStrictEqual(got.map(x => x.tag), ['T100', 'T101'], 'the one naming the reservation before the one naming only its guest');
    assert.deepStrictEqual(got[0].names, [21]);
    assert.deepStrictEqual(await inbox.about({ id: 1 }, []), []);
    assert.deepStrictEqual(await inbox.about(null, [21]), []);
  });

  // Messages' filters and groups: by status, date, connection, property and kind
  await test('the inbox filtered by status, date, property and kind, grouped, counted, and every match listed for picking', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 14, 18, 0) / 1000;      // 14 December 2026, 10 am in Vancouver (UTC-8 by its clock here: tz 480)
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53]]), field: new Map([['MessageAt', 60], ['PartNumber', 61], ['Nickname', 70]]) };
    const rows = [
      { intent: 100, kind: 50, source: 7, act: (NOW - 600) + ':0', done: false },          // today, Beach House
      { intent: 101, kind: 50, source: 7, act: (NOW - DAY) + ':0', done: false },          // yesterday, Beach House
      { intent: 102, kind: 51, source: 8, act: (NOW - 3 * DAY) + ':0', done: false },      // this week, City Loft, a review
      { intent: 103, kind: 50, source: 8, act: (NOW - 10 * DAY) + ':0', done: true },      // done
      { intent: 104, kind: 50, source: 8, act: (NOW - 60 * DAY) + ':0', done: false },     // October, about no property: too long ago to wait for an answer
      { intent: 105, kind: 50, source: 8, act: (NOW - 2 * DAY) + ':0', done: false },      // two days ago, City Loft: we spoke last
    ];
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return rows.map(r => ({ began: '1.1', ...r }));
      if (/k\.entity_in = \$3/.test(sql)) { assert.strictEqual(args[2], 53); return [{ intent: 100, u: 31 }, { intent: 101, u: 31 }, { intent: 102, u: 32 }, { intent: 103, u: 32 }, { intent: 105, u: 32 }]; }
      if (/l\.entity_out = ANY\(\$1::bigint\[\]\) AND l\.entity_in = ANY/.test(sql)) return [{ entity_in: 70, entity_out: 31, creator: 7, value: 'Beach House' }, { entity_in: 70, entity_out: 32, creator: 8, value: 'City Loft' }];
      if (/SELECT id, handle FROM mench\.active_entities/.test(sql)) return [{ id: 31, handle: 'S0000000000000a' }, { id: 32, handle: 'S0000000000000b' }];
      if (/coalesce\(nullif\(name/.test(sql)) return [{ id: 50, name: 'Conversations' }, { id: 51, name: 'Guest Reviews' }];
      if (/SELECT id, (hashtag, )?entity_creator AS creator, body FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[' + (id === 105 ? '→' : '←') + ' 2026-12-01 10:00 UTC · Guest · Airbnb]\nHello' }));
      if (/hashtag FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, now: () => NOW * 1000, actions: () => told(['review'], NOW - 5 * DAY),
      pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }, { id: 8, kin: [], handle: 'GuestyUSA', name: 'Guesty USA' }] } });
    const me = { id: 1 }, site = { id: 1 }, tags = r => r.threads.map(t => t.tag);
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T102'], 'pending, newest first: whoever spoke last and was not answered, and a new review');
    assert.deepStrictEqual([r.pending, r.done, r.matching], [3, 3, 3]); assert.deepStrictEqual(tags(await inbox.list(site, me, { order: 'oldest' })), ['T102', 'T101', 'T100'], 'whoever has waited longest first');
    assert.deepStrictEqual(r.threads[0].listing, { handle: 'S0000000000000a', name: 'Beach House' });
    assert.deepStrictEqual(r.listings.map(l => [l.handle, l.count]), [['S0000000000000a', 2], ['S0000000000000b', 1]], 'each property with how many it would show');
    assert.deepStrictEqual(r.kinds.map(k => [k.kind, k.name, k.count]), [['Conversations', 'Conversations', 2], ['GuestReviews', 'Guest Reviews', 1]]);
    r = await inbox.list(site, me, { state: 'all' });
    assert.deepStrictEqual(r.threads.map(t => [t.tag, t.done, t.read]), [['T100', false, false], ['T101', false, false], ['T105', true, true], ['T102', false, false], ['T103', true, true], ['T104', true, true]], 'what waits for nobody is not unread');
    assert.deepStrictEqual(r.listings.map(l => [l.handle, l.count]), [['S0000000000000a', 2], ['S0000000000000b', 3], ['none', 1]], 'those about none last'); assert.strictEqual(r.threads[5].listing, undefined);
    r = await inbox.list(site, me, { state: 'all', listing: 'S0000000000000b' });
    assert.deepStrictEqual(tags(r), ['T105', 'T102', 'T103'], 'a property, pending and done');
    assert.deepStrictEqual(tags(await inbox.list(site, me, { listing: 'none', state: 'all' })), ['T104']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { kind: 'GuestReviews' })), ['T102']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { source: 'GuestyUSA' })), ['T102']);
    // days in the reader's own clock: 13 December in Vancouver is yesterday's thread alone
    assert.deepStrictEqual(tags(await inbox.list(site, me, { from: '2026-12-13', to: '2026-12-13', tz: 480 })), ['T101']);
    assert.deepStrictEqual(tags(await inbox.list(site, me, { from: '2026-12-12', tz: 480 })), ['T100', 'T101']);
    // grouped by date: today, yesterday, the last 7 days, then the month, each with its count
    r = await inbox.list(site, me, { group: 'date', tz: 480, state: 'all' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.count]), [['today', 1], ['yesterday', 1], ['week', 2], ['month', 1], ['2026-10', 1]]);
    assert.deepStrictEqual(r.threads.map(t => t.group), ['today', 'yesterday', 'week', 'week', 'month', '2026-10']);
    // grouped by property: each group in the order of its newest message, named
    r = await inbox.list(site, me, { group: 'listing', state: 'all' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['S0000000000000a', 'Beach House', 2], ['S0000000000000b', 'City Loft', 3], ['none', '', 1]]);
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T105', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.more, '');
    r = await inbox.list(site, me, { group: 'source' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['GuestyCanada', 'Guesty Canada', 2], ['GuestyUSA', 'Guesty USA', 1]]);
    // every match, for picking them all at once: tags only
    r = await inbox.list(site, me, { ids: true, state: 'all' });
    assert.deepStrictEqual(r.tags, ['T100', 'T101', 'T105', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.threads, undefined);
    // the left menu's number: every pending one, of every source
    assert.strictEqual(await inbox.pending(me), 3);
    assert.strictEqual(await inbox.pending(null), null);
  });

  // Who waits: whoever spoke last, whatever the PMS wrote in its log after it
  await test('a line of the log is read for what it says happened, and who spoke last is found under it', () => {
    const { happened, endOf } = inboxOf, says = t => happened(t) || '-';
    assert.deepStrictEqual(['New guest reservation request HM1', 'New guest reservation HM1 confirmed', 'Reservation dates changed to Dec 1st', 'Number of guests changed to 3 guests', 'No need to reply to this message', '(no words)', 'He left his umbrella'].map(says), ['asked', 'booked', 'dates', 'guests', 'hush', 'silent', '-']);
    const m = (way, words = 'Hi', by = 0) => ({ way, words, by, at: 1 }), log = words => m('note', words), counts = new Set(['asked']), is = (items, wait, why) => assert.strictEqual(endOf(items, counts).wait, wait, why);
    is([m('in')], true); is([m('out'), m('in')], false, 'answered'); is([log('Number of guests changed to 3 guests'), m('in'), m('out')], true, 'the guest spoke last, under the log'); is([log('Reservation dates changed to Dec 1st'), m('out')], false);
    is([log('No need to reply to this message'), m('in')], false, 'somebody said that it needs no reply'); is([m('note', 'He left his umbrella', 12), m('in')], true, 'a note of the team answers nobody');
    is([log('New guest reservation request HM1')], true, 'a booking asked for waits'); is([log('New guest reservation HM1 confirmed'), log('New guest reservation request HM1')], false, 'until it is made'); is([log('Reservation status changed to canceled'), log('New guest reservation request HM1')], false, 'or called off');
    assert.strictEqual(endOf([log('New guest reservation request HM1')], new Set()).wait, false, 'and where that does not count, for nobody'); is([], false);
    const handed = m => ({ ...m, handed: true }); is([handed(m('note', '(Passed on to one of you)', 7)), m('out'), m('in')], true, 'what its assistant passed on waits for a person'); is([handed(m('out', 'Goodbye', 7)), handed(m('note', 'x', 7))], true, 'whatever the assistant says after that'); is([m('out', 'I am on it', 2), handed(m('note', 'x', 7))], false, 'until one of the team answers');
  });

  // A member's own conversations stand in the same list, and the review of a reservation in the conversation about it
  await test('one list for everybody: a member\'s own conversations among the ones a connection brought in, requests apart, and a review in the conversation about its stay', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 27, 18, 0) / 1000, at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53], ['Reservations', 54]]), field: new Map([['MessageAt', 60], ['PartNumber', 61]]) };
    const rows = [{ intent: 100, kind: 50, source: 7, act: (NOW - 9 * DAY) + ':0', done: false }, { intent: 101, kind: 51, source: 7, act: (NOW - 2 * DAY) + ':0', done: false }, { intent: 102, kind: 51, source: 7, act: (NOW - 400 * DAY) + ':0', done: false }];
    const q = async (sql, args) => {
      if (/AS kind,/.test(sql)) return rows.map(r => ({ began: '1.1', ...r }));
      if (/k\.entity_in = \$3/.test(sql) && args[2] === 53) return [100, 101, 102].map(intent => ({ intent, u: 31 }));
      if (/k\.entity_in = \$3/.test(sql) && args[2] === 54) return [{ intent_in: 101, entity_in: 77 }, { intent_in: 102, entity_in: 78 }];      // the reservation each review is about
      if (/l\.entity_in = ANY\(\$1::bigint\[\]\) AND l\.entity_type = \d+ AND l\.intent_in IS NOT NULL/.test(sql)) return [{ entity_in: 77, intent_in: 100 }];      // and the conversation about the same one
      if (/SELECT id, (hashtag, )?entity_creator AS creator, body FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[' + (id === 100 ? '→' : '←') + ' 2026-12-01 10:00 UTC · Guest · Airbnb]\nHello' }));
      if (/SELECT id, hashtag FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      return [];
    };
    const own = [{ own: true, key: '5', kind: 'people', top: 40, last: NOW - 60, waits: true, read: false }, { own: true, key: '6', kind: 'ai', top: 41, last: NOW - 30, waits: false, read: true }, { own: true, key: '8', kind: 'people', top: 42, last: NOW - 10, waits: false, read: true, request: true },
      { own: true, key: '20', kind: 'spaces', top: 0, last: 0, waits: false, read: true, bare: true, place: 0 }, { own: true, key: '21', kind: 'spaces', top: 0, last: 0, waits: false, read: true, bare: true, place: 1 }, { own: true, key: '30', kind: 'between', top: 39, last: NOW - 90, waits: false, read: true }], who = { 5: '@Ana', 6: '@Robo', 8: '@Stranger', 20: '@Harbour', 21: '@Pier', 30: '@Bo+@Cy+@Pier' };
    // a space 20 with 21 under it: the connection is shared with the first, and Ana is in the second
    const spots = { 20: { id: 20, handle: 'Harbour', name: 'Harbour' }, 21: { id: 21, handle: 'Pier', name: 'Pier' } }, view = { 20: ['5', '20', '21', '30'], 21: ['5', '21', '30'] };
    const mine = { index: async () => ({ rows: own }), dress: async (me, list) => list.map(c => ({ tag: who[c.key], own: true, kind: c.kind, done: !c.waits })), tags: async list => new Map(list.map(c => [c.key, who[c.key]])), forget: () => {},
      listed: async () => [{ t: spots[20], depth: 0 }, { t: spots[21], depth: 1 }], viewOf: async (me, h) => { const t = Object.values(spots).find(x => x.id === h || x.handle === h); return t ? { space: t, ids: new Set(t.id === 20 ? [20, 21] : [21]), holds: c => view[t.id].includes(c.key) } : null; } };
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, now: () => NOW * 1000, actions: () => told(['review'], NOW - 5 * DAY), own: () => mine, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G', spaces: [20] }] } });
    const me = { id: 1 }, site = { id: 1 }, list = async o => { const r = await inbox.list(site, me, o); return [r.threads.map(t => t.tag), r]; };
    let [tags, r] = await list({}); assert.deepStrictEqual(tags, ['@Ana', 'T100'], 'a new review makes the conversation about the stay new, and is no row of its own'); assert.deepStrictEqual([r.pending, r.done, r.requests], [2, 2, 1]); assert.deepStrictEqual(r.threads[1].last, { act: { kind: 'review', said: '' } });
    assert.deepStrictEqual(r.sources.map(s => [s.handle, s.pending, s.done]), [['~people', 1, 0], ['~ai', 0, 1], ['~spaces', 0, 0], ['~between', 0, 1], ['G', 1, 1]]); assert.strictEqual(await inbox.pending(me), 2);
    assert.deepStrictEqual((await list({ state: 'all' }))[0], ['@Robo', '@Ana', 'T100', 'T102', '@Harbour', '@Pier'], 'a review of a stay with no conversation stands by itself, and the groups nothing was written in yet last, in the order of the spaces');
    assert.deepStrictEqual([(await list({ state: 'done' }))[0], (await list({ state: 'all' }))[1].bare, (await list({ state: 'all', source: '~between' }))[0]], [['@Robo', 'T102'], 2, ['@Bo+@Cy+@Pier']], 'such a group is not done, and what others write to each other shows where it is asked for');
    // one space: what stands in its view, and how many each would show
    { const [tags, r] = await list({ state: 'all', space: 'Harbour' }); assert.deepStrictEqual(tags, ['@Ana', '@Bo+@Cy+@Pier', 'T100', 'T102', '@Harbour', '@Pier']); assert.deepStrictEqual([r.space.name, r.spaces.map(t => [t.handle, t.depth, t.count])], ['Harbour', [['Harbour', 0, 6], ['Pier', 1, 3]]]); }
    assert.deepStrictEqual([(await list({ space: 'Pier' }))[0], (await list({ state: 'all', space: 'Pier' }))[0], (await list({ space: 'Pier' }))[1].spaces.map(t => t.count), (await list({ space: 'NoSuch' }))[0]], [['@Ana'], ['@Ana', '@Bo+@Cy+@Pier', '@Pier'], [2, 1], ['@Ana', 'T100']], 'a connection shared with the space above is not of this one');
    { assert.deepStrictEqual((await list({ state: 'all', source: '~ai' }))[0], ['@Robo']); assert.deepStrictEqual((await list({ state: 'all', source: 'G' }))[0], ['T100', 'T102']); }
    assert.deepStrictEqual((await list({ source: '~requests' }))[0], ['@Stranger'], 'who is not known asks first, and stands in no other list'); assert.deepStrictEqual((await list({ state: 'all', kind: 'GuestReviews' }))[0], ['T101', 'T102'], 'every review, where reviews are asked for');
    assert.deepStrictEqual((await inbox.list(site, me, { ids: true, state: 'all' })).tags, ['@Robo', '@Ana', 'T100', 'T102', '@Harbour', '@Pier']); assert.deepStrictEqual((await list({ state: 'all', group: 'source' }))[1].groups.map(g => [g.key, g.count, !!g.newest]), [['~ai', 1, true], ['~people', 1, true], ['G', 2, true], ['~spaces', 2, false]]);
  });

  // Pending, done and snoozed, and the views a member made for themselves
  await test('each conversation is pending, done or snoozed, counted so whatever the list is narrowed to, and a view of the member\'s own is every filter under one number', async () => {
    const { fits, writes } = require('../tools/standin'), DAY = 86400, NOW = Date.UTC(2026, 11, 30, 18, 0) / 1000, at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['Listings', 53]]), field: new Map([['MessageAt', 60], ['PartNumber', 61], ['Nickname', 70]]) };
    const rows = [{ intent: 100, kind: 50, source: 7, act: (NOW - 600) + ':0', done: false }, { intent: 101, kind: 50, source: 7, act: (NOW - DAY) + ':0', done: false }, { intent: 102, kind: 50, source: 7, act: (NOW - 3 * DAY) + ':0', done: true }], links = []; let made = 0;
    const q = async (sql, args) => {
      const wrote = writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; if (c.entity_in) links.push({ creator: c.by, id: ++made, ...c }); return made; }); if (wrote) return wrote;
      if (/AS kind,/.test(sql)) return rows.map(r => ({ began: '1.1', ...r }));
      if (/k\.entity_in = \$3/.test(sql)) return args[2] === 53 ? [{ intent: 100, u: 31 }, { intent: 101, u: 32 }, { intent: 102, u: 32 }] : [];
      if (/l\.entity_out = ANY\(\$1::bigint\[\]\) AND l\.entity_in = ANY/.test(sql)) return [{ entity_in: 70, entity_out: 31, creator: 7, value: 'Beach House' }, { entity_in: 70, entity_out: 32, creator: 7, value: 'City Loft' }];
      if (/SELECT id, handle FROM mench\.active_entities/.test(sql)) return [{ id: 31, handle: 'S0a' }, { id: 32, handle: 'S0b' }];
      if (/coalesce\(nullif\(name/.test(sql)) return [{ id: 50, name: 'Conversations' }];
      if (/SELECT id, (hashtag, )?entity_creator AS creator, body FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[← 2026-12-01 10:00 UTC · Guest · Airbnb]\nHello' }));
      if (/SELECT id, hashtag FROM mench\.active_intents/.test(sql)) return args[0].map(id => ({ id, hashtag: 'T' + id }));
      if (/l\.num, l\.value FROM mench\.active_links/.test(sql)) return links.filter(l => !l.gone && fits(sql, args)(l)).sort((a, b) => a.num - b.num);
      return [];
    };
    const mine = (key, kind, more) => ({ own: true, key, kind, top: N(key), last: NOW - N(key) * 60, waits: false, read: true, ...more }), N = Number, tag = { 5: '@Ana', 6: '@Bo', 7: '@Cy', 8: '@Stranger', 9: '@Dee+@Eve+@Pier', 20: '@Pier' }, spots = { id: 20, handle: 'Pier', name: 'Pier' }; let theirs = [spots];
    const own = { index: async () => ({ rows: [mine('5', 'people', { waits: true, read: false }), mine('6', 'people'), mine('7', 'people', { snoozed: true, snoozeUntil: (NOW + DAY) * 1000 }), mine('8', 'people', { request: true }), mine('9', 'between'), mine('20', 'spaces', { last: 0, top: 0, bare: true, place: 0 })] }), dress: async (me, list) => list.map(c => ({ tag: tag[c.key], own: true, kind: c.kind, done: !c.waits })), tags: async list => new Map(list.map(c => [c.key, tag[c.key]])), forget: () => {},
      listed: async () => theirs.map(t => ({ t, depth: 0 })), viewOf: async (me, h) => (theirs.length && /^pier$/i.test(h) || h === 20 ? { space: spots, ids: new Set([20]), holds: c => ['5', '7', '9', '20'].includes(c.key) } : null) };
    const inbox = inboxOf({ q, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: /^BEGIN|^COMMIT|^ROLLBACK|advisory/.test(sql) ? [] : await q(sql, args) }), release() {} }) }, pub, engine: { ids: async () => at }, now: () => NOW * 1000, idsOf: async () => ({ messagesviews: 99 }), actions: () => told([], NOW - 5 * DAY), own: () => own, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'Guesty' }] } });
    const me = { id: 1 }, site = { id: 1 }, list = o => inbox.list(site, me, o), tags = r => r.threads.map(t => t.tag), says = body => inbox.view(site, me, body), is = assert.deepStrictEqual;
    let r = await list({}); is([tags(r), r.tabs, r.views], [['@Ana', 'T100', 'T101'], { pending: 3, done: 2, snoozed: 1 }, []], 'pending unless something else is asked for');
    is([tags(await list({ state: 'done' })), tags(await list({ state: 'snoozed' })), tags(await list({ state: 'all' }))], [['@Bo', 'T102'], ['@Cy'], ['@Ana', '@Bo', '@Cy', 'T100', 'T101', 'T102', '@Pier']], 'what is snoozed is not done: each is one of the three');
    r = await list({ space: 'Pier', source: '~people' }); is([tags(r), r.tabs, r.matching], [['@Ana'], { pending: 3, done: 2, snoozed: 1 }, 1], 'the tabs say how many there are in all, however the list is narrowed');

    // what can be chosen from: all there is, whatever the list shows
    r = await inbox.choices(me); is([r.spaces, r.sources, r.listings, r.kinds, r.assignees, r.most > 10], [[{ handle: 'Pier', name: 'Pier', depth: 0 }], [{ handle: 'G', name: 'Guesty' }], [{ handle: 'S0a', name: 'Beach House' }, { handle: 'S0b', name: 'City Loft' }], [{ kind: 'Conversations', name: 'Conversations' }], [], true]); assert.strictEqual(await inbox.choices(null), null);
    // made, and each with what it says and how many it shows
    is([await says({ name: '  Loft,  all ', state: 'all', listing: 'S0b' }), await says({ name: 'Pier', space: 'Pier' }), await says({ name: 'Yesterday', state: 'pending', date: 'yesterday' })], [{ ok: true, view: 1 }, { ok: true, view: 2 }, { ok: true, view: 3 }]);
    r = await list({}); is(r.views, [{ no: 1, name: 'Loft, all', state: 'all', listing: 'S0b', gone: undefined, count: 2 }, { no: 2, name: 'Pier', state: 'pending', space: 'Pier', gone: undefined, count: 1 }, { no: 3, name: 'Yesterday', state: 'pending', date: 'yesterday', gone: undefined, count: 1 }]); is(tags(r).length, 3, 'and the list is as it was');
    is([tags(await list({ view: 1 })), tags(await list({ view: '2' })), tags(await list({ view: 3 })), tags(await list({ view: 8 }))], [['T101', 'T102'], ['@Ana'], ['T101'], ['@Ana', 'T100', 'T101']], 'asked for by its number alone, and one that is none of theirs narrows nothing');
    is((await list({ view: 1, ids: true })).tags, ['T101', 'T102'], 'every one of a view is picked as every one of a list is');
    // changed, taken away, and what it was made of gone
    await says({ view: 1, name: 'Loft', state: 'done', listing: 'S0b' }); is([(await list({})).views[0], tags(await list({ view: 1 }))], [{ no: 1, name: 'Loft', state: 'done', listing: 'S0b', gone: undefined, count: 1 }, ['T102']]);
    theirs = []; r = await list({ view: 2 }); is([tags(r), r.matching, r.views[1].gone, r.views[1].count, r.tabs.pending], [[], 0, true, 0, 3], 'a view of a space they are in no more shows nothing, and never everything'); theirs = [spots];
    await assert.rejects(says({ view: 2, remove: true }), pub.Say, 'it is not taken away before that is said once more'); is([await says({ view: 2, remove: true, confirmed: true }), (await list({})).views.map(v => v.no)], [{ ok: true }, [1, 3]]);
    for (const bad of [{ name: ' ' }, { name: 'x'.repeat(200) }, { name: 'x', space: 'NoSuch' }, { name: 'x', view: 9 }]) await assert.rejects(says(bad), pub.Say); await assert.rejects(inbox.view(site, null, { name: 'x' })); await assert.rejects(inbox.view(site, { id: 1, viaKey: true }, { name: 'x' }));
    assert.strictEqual(links.filter(l => !l.gone).length, 2);
  });

  // Only what is about a property Genie is on for
  await test('a guest conversation or review is listed only when its property is one Genie is on for', async () => {
    const at = { ready: true, done: 900, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['PMSEmails', 52], ['Listings', 53]]), field: new Map([['MessageAt', 60], ['PartNumber', 61], ['Nickname', 70]]) };
    const rows = [
      { intent: 100, kind: 50, source: 7, act: '1700000500:0', done: false },      // about listing 31, Genie on
      { intent: 101, kind: 51, source: 7, act: '1700000400:0', done: false },      // a review of listing 32, Genie off
      { intent: 102, kind: 50, source: 7, act: '1700000300:0', done: false },      // about no property
      { intent: 103, kind: 52, source: 7, act: '1700000200:0', done: false },      // an email: about no listing by its kind, kept
      { intent: 104, kind: 50, source: 7, began: null, act: null, done: false },                // one intent for the whole, as it came in before threads: no thread of the inbox
      { intent: 105, kind: 50, source: 7, began: null, act: null, done: false },                // and one about listing 31
    ];
    const q = async (sql) => {
      if (/AS kind,/.test(sql)) return rows.map(r => ({ began: '1.1', ...r }));
      if (/k\.entity_in = \$3/.test(sql)) return [{ intent: 100, u: 31 }, { intent: 101, u: 32 }, { intent: 104, u: 32 }, { intent: 105, u: 31 }];
      if (/SELECT id, handle FROM mench\.active_entities/.test(sql)) return [{ id: 31, handle: 'S0000000000000a' }];
      if (/SELECT id, (hashtag, )?entity_creator AS creator, body FROM mench\.active_intents/.test(sql)) return [100, 101, 102, 103].map(id => ({ id, hashtag: 'T' + id, creator: 7, body: 'Thread ' + id + '\n;@7\n\n[← 2026-12-01 10:00 UTC · Guest · Airbnb]\nHi' }));
      return [];
    };
    let on = new Set([31]);
    const inbox = inboxOf({ q, pool: null, pub, engine: { ids: async () => at }, genie: async () => on, now: () => 1700001000 * 1000, actions: () => told(['review'], 1), pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }] } });
    const me = { id: 1 }, site = { id: 1 };
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T100', 'T103'], 'the conversation about a Genie property, and the email; not the review of the other property, nor the one about none');
    assert.strictEqual(r.pending, 2);
    assert.deepStrictEqual(r.listings.map(l => l.handle), ['S0000000000000a', 'none']);
    assert.strictEqual(await inbox.pending(me), 2);
    // while the listings are still being read: none of the property management system's conversations, and no number for the menu
    on = null; inbox.forget(me);
    r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T103']);
    assert.strictEqual(r.waiting, true);
    assert.strictEqual(await inbox.pending(me), null);
  });

  console.log(process.exitCode ? 'inbox: some tests failed' : 'inbox: ' + passed + ' tests passed');
})();
