// Tests for apps/3541686.js: how an intent of a thread is read back, and who may say a conversation is done. Run: node apps/3541686.test.js
// (What Mench holds of a thread, and Messages reading it, are checked against a database: e2e-k.)
'use strict';
const assert = require('assert');
const pub = require('../publish');
const inboxOf = require('./3541686');

// what of the actions counts as new, and since when a review does (3541686.actions.js)
const told = (counts, sinceAt) => ({ levels: async () => ({ counts: new Set(counts), shows: new Set() }), known: async () => ({ sinceAt }) });

/* A Mench of some conversations that connections brought in, answered in the words the code asks in. `threads`: { id, kind, by: its connection, last, done, home, guest, stays, ways: channels its first intent names, came: other ways it stands on
   @MessagesChannels for, gone, way: which way its newest went, said, via, said$: what somebody said of it, [list, who, value, whom] }. `homes` and `guests`: what they are called. `views`: { id, name, lines, creator, to }.
   `writes`: who began an answer, [who, the thread, when they last wrote something in it], and `names` what they are called */
const LIST = { conversationread: 701, pmsconversationdone: 900, conversationstarred: 703, conversationpriority: 704, conversationsnoozed: 705, conversationassigned: 706, conversationanswered: 707, messagebegun: 708, messageschannels: 800, writtenbyemail: 803, writtenbytext: 804, whatsapp: 805, messagesviews: 99 };
const AT = { ready: true, done: 900, extra: {}, kind: new Map([['Conversations', 50], ['GuestReviews', 51], ['PMSEmails', 52], ['Listings', 53], ['Reservations', 54], ['Guests', 55]]), field: new Map([['MessageAt', 60], ['PartNumber', 61], ['DeletedAt', 62], ['Nickname', 70], ['FullName', 71]]) };
const mench$ = ({ threads, homes = {}, guests = {}, views = [], writes = [], names = {} }) => async (sql, args = []) => {
  if (/AS who, l\.intent_in AS intent, c\.time/.test(sql)) { const ids = args.flat().map(Number); return writes.filter(w => ids.includes(w[0])).map(([who, intent, time]) => ({ who, intent, time })).reverse(); }
  if (/SELECT id, handle, coalesce/.test(sql) && args[0].some(id => names[id])) return args[0].filter(id => names[id]).map(id => ({ id, handle: names[id], name: names[id], cover: '' }));
  const kindOf = t => t.kind || 50, of = ids => threads.filter(t => ids.map(Number).includes(t.id)), about = t => [[t.home, 53], [t.guest, 55], ...(t.stays || []).map(id => [id, 54]), ...(t.ways || []).map(id => [id, null])].filter(x => x[0]);
  if (/ AS kind,/.test(sql)) return threads.map(t => ({ intent: t.id, kind: kindOf(t), source: t.by || 7, began: t.old ? null : '1.1', act: t.last + ':0', done: !!t.done }));
  if (/ AS thing /.test(sql)) return of(args[1]).flatMap(t => about(t).map(([u, thing]) => ({ intent: t.id, u, thing })));
  if (/DISTINCT ON \(l\.intent_in, l\.entity_out, l\.entity_creator\)/.test(sql)) return of(args[0]).flatMap(t => (t.said$ || []).map(([list, creator, value, whom = creator], i) => ({ id: t.id * 10 + i, intent: t.id, list, creator, whom, value })));
  if (/ AS list, l\.num, l\.value /.test(sql)) return of(args[0]).flatMap(t => [...(t.came || []).map(u => ({ intent: t.id, u, list: 800, num: 1 })), ...(t.gone ? [{ intent: t.id, u: 62, value: String(t.gone) }] : [])]);
  if (/ AS "to"/.test(sql)) return views.map(v => ({ id: v.id, hashtag: 'V' + v.id, creator: v.creator || 1, body: [v.name, '', '@99', ...(v.lines || [])].join('\n'), to: v.to || [v.creator || 1] }));
  if (/l\.entity_in, l\.entity_out, l\.entity_creator AS creator, l\.value/.test(sql)) return args[0].map(Number).flatMap(id => (homes[id] ? [{ entity_in: 70, entity_out: id, creator: 7, value: homes[id] }] : guests[id] ? [{ entity_in: 71, entity_out: id, creator: 7, value: guests[id] }] : []));
  if (/SELECT id, handle FROM mench\.active_entities/.test(sql)) return Object.keys(homes).map(id => ({ id, handle: 'S' + id }));
  if (/coalesce\(nullif\(name/.test(sql)) return [{ id: 50, name: 'Conversations' }, { id: 51, name: 'Guest Reviews' }];
  if (/ FROM mench\.active_intents /.test(sql)) return threads.filter(t => args.some(x => Array.isArray(x) && (x.map(Number).includes(t.id) || x.map(h => String(h).toLowerCase()).includes('t' + t.id)))).map(t => ({ id: t.id, hashtag: 'T' + t.id, creator: t.by || 7, body: (t.title || 'Thread ' + t.id) + '\n;@7\n\n[' + (t.way || '←') + ' 2026-12-01 10:00 UTC · ' + (t.from || 'Guest, Ann') + ' · ' + (t.via || 'Airbnb') + ']\n' + (t.said || 'Hello') }));
  return [];
};
const channel = (id, name) => ({ id, handle: name, name, cover: '' }), CHANNELS = [channel(801, 'Airbnb'), channel(802, 'BookingCom'), channel(803, 'Email'), channel(804, 'SMS')];
const inboxOn = (holds, more = {}) => inboxOf({ q: mench$(holds), pool: null, pub, engine: { ids: async () => AT }, idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), LIST[h.toLowerCase()] || 0])), menu: async name => (name === 'MessagesChannels' ? { kids: CHANNELS } : name === 'MessagesFilters' ? { kids: [{ key: 'state', id: 1 }, { key: '9901', id: 9901, name: 'Where They Write', kids: CHANNELS }] } : null), ...more });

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

  await test('whoever may answer a guest sees who else is writing to them, for some minutes after they last did, and nothing of what they write; whoever may only read is not told', async () => {
    const now = Date.parse('2026-12-20T12:00:00Z'), ago = min => new Date(now - min * 60000).toISOString(); require('../spaces').stub([{ id: 20, handle: 'Pier', people: { 1: 'member', 9: 'admin' } }]);
    const inbox = inboxOn({ threads: [{ id: 100, last: 300 }, { id: 101, last: 200 }], writes: [[5, 100, ago(1)], [9, 101, ago(10)], [9, 100, ago(4)]], names: { 5: 'Ana', 9: 'Bo' } }, { now: () => now, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G', creator: 5, spaces: [20] }] } });
    const of = async id => Object.fromEntries((await inbox.list({ id: 1 }, { id }, { state: 'all' })).threads.map(t => [t.tag, (t.writing || []).map(w => w.handle + ' ' + (Date.parse(w.until) - now) / 60000)]));
    assert.deepStrictEqual(await of(9), { T100: ['Ana 4'], T101: [] }); assert.deepStrictEqual(await of(5), { T100: ['Bo 1'], T101: [] }, 'not themselves, and nobody who wrote nothing more for longer than that'); assert.deepStrictEqual(await of(1), { T100: [], T101: [] }, 'who reads the conversation and may not answer it');
  });

  await test('whoever answers a conversation by itself reads what was said in it as it is opened: the messages, and nothing that only happened', () => {
    const { spoken } = inboxOf, fs = require('fs'), path = require('path'), text = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
    const opened = { ok: true, items: [{ type: 'msg', way: 'out', text: 'Welcome!' }, { type: 'act', kind: 'dates', said: 'Dates changed' }, { type: 'msg', way: 'in', text: 'Hi' }, { type: 'msg', way: 'note', by: { handle: 'Mate' }, text: 'I call her' }] };
    assert.deepStrictEqual(spoken(opened).map(m => m.text), ['Welcome!', 'Hi']); assert.deepStrictEqual([spoken(null), spoken({ missing: true })], [[], []]);
    assert.ok(/items\.push\(what \? \{ type: 'act'[^\n]*\{ type: 'msg'/.test(text('3541686.js')) && /return \{ ok: true, tag: f\.intent\.hashtag[\s\S]{0,1200}?\bitems\b/.test(text('3541686.js')), 'a conversation is opened as items, each a message or something that happened: whoever changes that changes `spoken` too');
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
    require('../spaces').stub([]); const inbox = inboxOn({ threads: [{ id: 100, last: 300, stays: [21], guest: 22 }, { id: 101, last: 500, guest: 22, done: true }, { id: 102, kind: 51, last: 600, stays: [21] }, { id: 103, last: 700 }] }, { pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } });
    const got = await inbox.about({ id: 1 }, [21, 22]);
    assert.deepStrictEqual(got.map(x => [x.tag, x.names]), [['T100', [21, 22]], ['T101', [22]]], 'the one naming the reservation before the one naming only its guest; a review is no conversation');
    assert.deepStrictEqual([await inbox.about({ id: 1 }, []), await inbox.about(null, [21])], [[], []]);
  });

  // Messages' filters and groups: by status, date, connection, property and kind
  await test('the inbox filtered by status, date, property and kind, grouped, counted, and every match listed for picking', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 14, 18, 0) / 1000;      // 14 December 2026, 10 am in Vancouver (UTC-8 by its clock here: tz 480)
    const threads = [
      { id: 100, last: NOW - 600, home: 31 },                                  // today, Beach House
      { id: 101, last: NOW - DAY, home: 31 },                                  // yesterday, Beach House
      { id: 102, kind: 51, by: 8, last: NOW - 3 * DAY, home: 32 },             // this week, City Loft, a review
      { id: 103, by: 8, last: NOW - 10 * DAY, home: 32, done: true },          // done
      { id: 104, by: 8, last: NOW - 60 * DAY },                                // October, about no property: too long ago to wait for an answer
      { id: 105, by: 8, last: NOW - 2 * DAY, home: 32, way: '→' }              // two days ago, City Loft: we spoke last
    ];
    require('../spaces').stub([]); const inbox = inboxOn({ threads, homes: { 31: 'Beach House', 32: 'City Loft' } }, { now: () => NOW * 1000, actions: () => told(['review'], NOW - 5 * DAY),
      pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }, { id: 8, kin: [], handle: 'GuestyUSA', name: 'Guesty USA' }] } });
    const me = { id: 1 }, site = { id: 1 }, tags = r => r.threads.map(t => t.tag);
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T102'], 'pending, newest first: whoever spoke last and was not answered, and a new review');
    assert.deepStrictEqual([r.pending, r.done, r.matching], [3, 3, 3]); assert.deepStrictEqual(tags(await inbox.list(site, me, { order: 'oldest' })), ['T102', 'T101', 'T100'], 'whoever has waited longest first');
    assert.deepStrictEqual(r.threads[0].listing, { handle: 'S31', name: 'Beach House' });
    assert.deepStrictEqual(r.listings.map(l => [l.handle, l.count]), [['S31', 2], ['S32', 1]], 'each property with how many it would show');
    assert.deepStrictEqual(r.kinds.map(k => [k.kind, k.name, k.count]), [['Conversations', 'Conversations', 2], ['GuestReviews', 'Guest Reviews', 1]]);
    r = await inbox.list(site, me, { state: 'all' });
    assert.deepStrictEqual(r.threads.map(t => [t.tag, t.done, t.read]), [['T100', false, false], ['T101', false, false], ['T105', true, true], ['T102', false, false], ['T103', true, true], ['T104', true, true]], 'what waits for nobody is not unread');
    assert.deepStrictEqual(r.listings.map(l => [l.handle, l.count]), [['S31', 2], ['S32', 3], ['none', 1]], 'those about none last'); assert.strictEqual(r.threads[5].listing, undefined);
    r = await inbox.list(site, me, { state: 'all', listing: 'S32' });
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
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['S31', 'Beach House', 2], ['S32', 'City Loft', 3], ['none', '', 1]]);
    assert.deepStrictEqual(tags(r), ['T100', 'T101', 'T105', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.more, '');
    r = await inbox.list(site, me, { group: 'source' });
    assert.deepStrictEqual(r.groups.map(g => [g.key, g.name, g.count]), [['GuestyCanada', 'Guesty Canada', 2], ['GuestyUSA', 'Guesty USA', 1]]);
    // every match, for picking them all at once: tags only
    r = await inbox.list(site, me, { ids: true, state: 'all' });
    assert.deepStrictEqual(r.tags, ['T100', 'T101', 'T105', 'T102', 'T103', 'T104']);
    assert.strictEqual(r.threads, undefined);
    // the left menu's number: every pending one, of every source; and its widget, the newest of them
    assert.strictEqual(await inbox.pending(me), 3);
    assert.strictEqual(await inbox.pending(null), null);
    const some = await inbox.waiting(me, 2); assert.deepStrictEqual([some.total, some.rows.map(x => [x.line, x.chat, x.at])], [3, [[1, 'T100', new Date((NOW - 600) * 1000).toISOString()], [1, 'T101', new Date((NOW - DAY) * 1000).toISOString()]]], 'as many as the number says, and as many lines as are wanted'); assert.ok(some.rows.every(x => x.title && typeof x.sub === 'string'));
  });

  // Whom a guest is called by, where they write, and what narrows the list to that
  await test('a guest is called by name, with where they write beside it, and the list is narrowed by a channel, a person or a group', async () => {
    const NOW = 1.8e9, me = { id: 1 }, site = { id: 1 }; require('../spaces').stub([]);
    const threads = [{ id: 100, last: NOW - 60, guest: 41, ways: [801] }, { id: 101, last: NOW - 120, guest: 42, ways: [802], came: [804], via: 'SMS', said: 'On our way' }, { id: 102, last: NOW - 180, way: '→', said: 'Welcome!' }, { id: 103, kind: 52, last: NOW - 240, via: 'Email' }];
    const own = { index: async () => ({ rows: [['5', 'people', [5]], ['5+6', 'groups', [5, 6]], ['6', 'people', [6]]].map(([key, kind, who], i) => ({ own: true, key, kind, who, top: 40 + i, last: NOW - 10 * i, waits: true, read: true })) }), dress: async (me, list) => list.map(c => ({ tag: '@' + c.key })), tags: async list => new Map(list.map(c => [c.key, '@' + c.key])), listed: async () => [], viewOf: async () => null,
      faces: async ids => new Map(ids.map(id => [id, { handle: { 5: 'Ana', 6: 'Bo' }[id], name: { 5: 'Ana A', 6: 'Bo B' }[id], cover: '' }])) };
    const inbox = inboxOn({ threads, guests: { 41: 'Julia Reyes', 42: 'Tom Lee' } }, { now: () => NOW * 1000, own: () => own, actions: () => told([], 0), pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] } }), list = async o => inbox.list(site, me, { state: 'all', ...o }), tags = r => r.threads.map(t => t.tag);
    let r = await list({}); assert.deepStrictEqual(r.threads.filter(t => /^T/.test(t.tag)).map(t => [t.tag, t.called, (t.way || {}).name, t.last.text]), [['T100', 'Julia Reyes', 'Airbnb', 'Hello'], ['T101', 'Tom Lee', 'SMS', 'On our way'], ['T102', undefined, undefined, 'Welcome!'], ['T103', undefined, 'Email', 'Hello']], 'the way of the newest message, or of the reservation');
    assert.deepStrictEqual([r.lists, r.whom], [[{ key: '9901', choices: [{ handle: 'Airbnb', name: 'Airbnb', count: 1 }, { handle: 'BookingCom', name: 'BookingCom', count: 1 }, { handle: 'Email', name: 'Email', count: 1 }, { handle: 'SMS', name: 'SMS', count: 1 }] }], [{ handle: '@Ana', name: 'Ana A', count: 2 }, { handle: '@Bo', name: 'Bo B', count: 2 }, { handle: '@Ana+@Bo', name: 'Ana A, Bo B', count: 1 }]], 'each with how many it would show');
    assert.deepStrictEqual([tags(await list({ by: '9901:SMS' })), tags(await list({ by: '9901:BookingCom' })), tags(await list({ by: '9901:Nowhere' })), tags(await list({ who: '@Ana' })), tags(await list({ who: '@Bo+@Ana' }))], [['T101'], ['T101'], [], ['@5', '@5+6'], ['@5+6']], 'a booking on one channel that goes on by text is found by both; one person: the chat with them and every group they are in');
    r = await list({ by: '9901:SMS' }); assert.deepStrictEqual(r.lists[0].choices.map(c => [c.handle, c.count]), [['Airbnb', 1], ['BookingCom', 1], ['Email', 1], ['SMS', 1]], 'what is chosen hides none of the others');
  });

  await test('the number of whoever texted is told to whoever made the connection or runs its space, and to whoever is in it and was given that; anybody else who reads the conversation reads its last four digits', async () => {
    const { hush, hushed } = inboxOf, NOW = 1.8e9, N1 = '+16045550123', site = { id: 1 }; require('../spaces').stub([{ id: 20, handle: 'Pier', people: { 1: 'admin', 2: 'member' } }]);
    assert.deepStrictEqual([hush(N1), hush('Ann <ann.b@mail.test>'), hush('2026-12-01 10:00 UTC · +442071838750'), hush('Room 1204, code 4821'), hush('@601 ' + N1), hush(';@11')], ['•••• 0123', 'Ann <••••>', '2026-12-01 10:00 UTC · •••• 8750', 'Room 1204, code 4821', '@601 •••• 0123', ';@11']);
    assert.strictEqual(hushed(N1 + '\n;@7\n@601 ' + N1 + '\n\n[← 2026-12-01 10:00 UTC · ' + N1 + ' · Text]\nCall me on +16045550199'), '•••• 0123\n;@7\n@601 •••• 0123\n\n[← 2026-12-01 10:00 UTC · •••• 0123 · Text]\nCall me on +16045550199', 'what they wrote themselves stays as they wrote it');
    const inbox = inboxOn({ threads: [{ id: 100, last: NOW - 60, title: N1, from: N1, said: 'Call me on +16045550199' }] }, { now: () => NOW * 1000, actions: () => told([], 0), pms: { readable: async () => [{ id: 7, creator: 1, kin: [], handle: 'G', name: 'G', spaces: [20] }] } });
    const says = async me => { const [t] = (await inbox.list(site, me, { state: 'all' })).threads, f = await inbox.found(me, 'T100'); return [t.title, t.last.who, t.last.text, f.told]; };
    for (const me of [{ id: 1 }, { id: 2, powers: ['mayreadcontacts'] }, { id: 2, powers: ['mayreadprivatevalues'] }]) assert.deepStrictEqual(await says(me), [N1, N1, 'Call me on +16045550199', true]);
    for (const me of [{ id: 2 }, { id: 2, powers: ['mayreadcontacts'], viaKey: 'k' }, { id: 3, powers: ['mayreadcontacts'] }]) assert.deepStrictEqual(await says(me), ['•••• 0123', '•••• 0123', 'Call me on +16045550199', false]);
  });

  // Who waits: whoever spoke last, whatever the PMS wrote in its log after it
  await test('a line of the log is read for what it says happened, and who spoke last is found under it', () => {
    const { happened, endOf, lastSaid } = inboxOf, says = t => happened(t) || '-';
    assert.deepStrictEqual(['New guest reservation request HM1', 'New guest reservation HM1 confirmed', 'Reservation dates changed to Dec 1st', 'Number of guests changed to 3 guests', 'No need to reply to this message', '(no words)', 'He left his umbrella'].map(says), ['asked', 'booked', 'dates', 'guests', 'hush', 'silent', '-']);
    const m = (way, words = 'Hi', by = 0) => ({ way, words, by, at: 1 }), log = words => m('note', words), counts = new Set(['asked']), is = (items, wait, why) => assert.strictEqual(endOf(items, counts).wait, wait, why);
    is([m('in')], true); is([m('out'), m('in')], false, 'answered'); is([log('Number of guests changed to 3 guests'), m('in'), m('out')], true, 'the guest spoke last, under the log'); is([log('Reservation dates changed to Dec 1st'), m('out')], false);
    is([log('No need to reply to this message'), m('in')], false, 'somebody said that it needs no reply'); is([m('note', 'He left his umbrella', 12), m('in')], true, 'a note of the team answers nobody');
    is([log('New guest reservation request HM1')], true, 'a booking asked for waits'); is([log('New guest reservation HM1 confirmed'), log('New guest reservation request HM1')], false, 'until it is made'); is([log('Reservation status changed to canceled'), log('New guest reservation request HM1')], false, 'or called off');
    assert.strictEqual(endOf([log('New guest reservation request HM1')], new Set()).wait, false, 'and where that does not count, for nobody'); is([], false);
    assert.deepStrictEqual([lastSaid([{ ...log('Number of guests changed to 3 guests'), no: 9 }, { ...m('in'), no: 8 }, { ...m('out'), no: 7 }]), lastSaid([log('A note')]), lastSaid([])], [{ no: 8, way: 'in', at: 1 }, null, null], 'the newest that somebody said, under the log');
    const handed = m => ({ ...m, handed: true }); is([handed(m('note', '(Passed on to one of you)', 7)), m('out'), m('in')], true, 'what its assistant passed on waits for a person'); is([handed(m('out', 'Goodbye', 7)), handed(m('note', 'x', 7))], true, 'whatever the assistant says after that'); is([m('out', 'I am on it', 2), handed(m('note', 'x', 7))], false, 'until one of the team answers');
  });

  // A member's own conversations stand in the same list, and the review of a reservation in the conversation about it
  await test('one list for everybody: a member\'s own conversations among the ones a connection brought in, requests apart, and a review in the conversation about its stay', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 27, 18, 0) / 1000, threads = [{ id: 100, last: NOW - 9 * DAY, home: 31, stays: [77], way: '→' }, { id: 101, kind: 51, last: NOW - 2 * DAY, home: 31, stays: [77] }, { id: 102, kind: 51, last: NOW - 400 * DAY, home: 31, stays: [78] }];
    const own = [{ own: true, key: '5', kind: 'people', who: [5], top: 40, last: NOW - 60, waits: true, read: false }, { own: true, key: '6', kind: 'ai', who: [6], top: 41, last: NOW - 30, waits: false, read: true }, { own: true, key: '8', kind: 'people', who: [8], top: 42, last: NOW - 10, waits: false, read: true, request: true },
      { own: true, key: '20', kind: 'spaces', who: [20], top: 0, last: 0, waits: false, read: true, bare: true, place: 0 }, { own: true, key: '21', kind: 'spaces', who: [21], top: 0, last: 0, waits: false, read: true, bare: true, place: 1 }, { own: true, key: '30', kind: 'between', who: [31, 32], space: 21, top: 39, last: NOW - 90, waits: false, read: true }], who = { 5: '@Ana', 6: '@Robo', 8: '@Stranger', 20: '@Harbour', 21: '@Pier', 30: '@Bo+@Cy+@Pier' };
    // a space 20 with 21 under it: the connection is shared with the first, and Ana is in the second
    const spots = { 20: { id: 20, handle: 'Harbour', name: 'Harbour' }, 21: { id: 21, handle: 'Pier', name: 'Pier' } }, view = { 20: ['5', '20', '21', '30'], 21: ['5', '21', '30'] };
    const mine = { index: async () => ({ rows: own }), dress: async (me, list) => list.map(c => ({ tag: who[c.key], own: true, kind: c.kind, done: !c.waits })), tags: async list => new Map(list.map(c => [c.key, who[c.key]])), faces: async ids => new Map(ids.map(id => [id, { handle: 'E' + id, name: 'E' + id }])),
      listed: async () => [{ t: spots[20], depth: 0 }, { t: spots[21], depth: 1 }], viewOf: async (me, h) => { const t = Object.values(spots).find(x => x.id === h || x.handle === h); return t ? { space: t, ids: new Set(t.id === 20 ? [20, 21] : [21]), holds: c => view[t.id].includes(c.key) } : null; } };
    require('../spaces').stub([{ id: 20, handle: 'Harbour' }, { id: 21, handle: 'Pier', up: 20 }]); const inbox = inboxOn({ threads, homes: { 31: 'Beach House' } }, { now: () => NOW * 1000, actions: () => told(['review'], NOW - 5 * DAY), own: () => mine, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G', spaces: [20] }] } });
    const me = { id: 1 }, site = { id: 1 }, list = async o => { const r = await inbox.list(site, me, o); return [r.threads.map(t => t.tag), r]; };
    let [tags, r] = await list({}); assert.deepStrictEqual(tags, ['@Ana', 'T100'], 'a new review makes the conversation about the stay new, and is no row of its own'); assert.deepStrictEqual([r.pending, r.done, r.requests], [2, 2, 1]); assert.deepStrictEqual(r.threads[1].last, { act: { kind: 'review', said: '' } });
    assert.deepStrictEqual(r.sources.map(s => [s.handle, s.pending, s.done]), [['~people', 1, 0], ['~ai', 0, 1], ['~spaces', 0, 0], ['~between', 0, 1], ['G', 1, 1]]); assert.strictEqual(await inbox.pending(me), 2);
    { const w = await inbox.waiting(me, 8); assert.deepStrictEqual([w.total, w.rows.map(x => x.chat)], [2, ['@Ana', 'T100']], 'a widget of the left menu lists what waits, their own and a connection\'s, in one order'); }
    assert.deepStrictEqual((await list({ state: 'all' }))[0], ['@Robo', '@Ana', 'T100', 'T102', '@Harbour', '@Pier'], 'a review of a stay with no conversation stands by itself, and the groups nothing was written in yet last, in the order of the spaces');
    assert.deepStrictEqual([(await list({ state: 'done' }))[0], (await list({ state: 'all' }))[1].bare, (await list({ state: 'all', source: '~between' }))[0]], [['@Robo', 'T102'], 2, ['@Bo+@Cy+@Pier']], 'such a group is not done, and what others write to each other shows where it is asked for');
    // one space: what stands in its view, and how many each would show
    { const [tags, r] = await list({ state: 'all', space: 'Harbour' }); assert.deepStrictEqual(tags, ['@Ana', '@Bo+@Cy+@Pier', 'T100', 'T102', '@Harbour', '@Pier']); assert.deepStrictEqual([r.space.name, r.spaces.map(t => [t.handle, t.depth, t.count])], ['Harbour', [['Harbour', 0, 6], ['Pier', 1, 3]]]); }
    assert.deepStrictEqual([(await list({ space: 'Pier' }))[0], (await list({ state: 'all', space: 'Pier' }))[0], (await list({ space: 'Pier' }))[1].spaces.map(t => t.count), (await list({ space: 'NoSuch' }))[0]], [['@Ana'], ['@Ana', '@Bo+@Cy+@Pier', '@Pier'], [2, 1], ['@Ana', 'T100']], 'a connection shared with the space above is not of this one');
    { assert.deepStrictEqual((await list({ state: 'all', source: '~ai' }))[0], ['@Robo']); assert.deepStrictEqual((await list({ state: 'all', source: 'G' }))[0], ['T100', 'T102']); }
    assert.deepStrictEqual((await list({ source: '~requests' }))[0], ['@Stranger'], 'who is not known asks first, and stands in no other list'); assert.deepStrictEqual((await list({ state: 'all', kind: 'GuestReviews' }))[0], ['T101', 'T102'], 'every review, where reviews are asked for');
    assert.deepStrictEqual((await inbox.list(site, me, { ids: true, state: 'all' })).tags, ['@Robo', '@Ana', 'T100', 'T102', '@Harbour', '@Pier']); assert.deepStrictEqual((await list({ state: 'all', group: 'source' }))[1].groups.map(g => [g.key, g.count, !!g.newest]), [['~ai', 1, true], ['~people', 1, true], ['G', 2, true], ['~spaces', 2, false]]);
  });

  // Pending, done and snoozed, and the views somebody made
  await test('each conversation is pending, done or snoozed, counted so whatever the list is narrowed to, and a view is every filter under one number', async () => {
    const DAY = 86400, NOW = Date.UTC(2026, 11, 30, 18, 0) / 1000, N = Number, V = require('./3541686.views'), HAS = { space: [[20, 'Pier']], listing: [[32, 'S32']] }, lines = w => V.written(w, HAS);
    const threads = [{ id: 100, last: NOW - 600, home: 31 }, { id: 101, last: NOW - DAY, home: 32 }, { id: 102, last: NOW - 3 * DAY, home: 32, done: true }], views = [{ id: 501, name: 'Loft, all', lines: lines({ state: 'all', listing: 'S32' }) }, { id: 502, name: 'Pier', lines: lines({ state: 'pending', space: 'Pier' }) }, { id: 503, name: 'Yesterday', lines: lines({ state: 'pending', date: 'yesterday' }) }, { id: 504, name: 'Theirs', creator: 9, to: [20], lines: lines({ state: 'done' }) }, { id: 505, name: 'Not for me', creator: 9, to: [20], lines: ['@9999 @8888', '@' + 0] }];
    const mine = (key, kind, more) => ({ own: true, key, kind, who: [N(key)], top: N(key), last: NOW - N(key) * 60, waits: false, read: true, ...more }), tag = { 5: '@Ana', 6: '@Bo', 7: '@Cy', 8: '@Stranger', 9: '@Dee+@Eve+@Pier', 20: '@Pier' }, spots = { id: 20, handle: 'Pier', name: 'Pier' }; let theirs = [spots];
    const own = { index: async () => ({ rows: [mine('5', 'people', { waits: true, read: false }), mine('6', 'people'), mine('7', 'people', { snoozed: true, snoozeUntil: (NOW + DAY) * 1000 }), mine('8', 'people', { request: true }), mine('9', 'between', { who: [11, 12], space: 20 }), mine('20', 'spaces', { last: 0, top: 0, bare: true, place: 0 })] }), dress: async (me, list) => list.map(c => ({ tag: tag[c.key], own: true, kind: c.kind, done: !c.waits })), tags: async list => new Map(list.map(c => [c.key, tag[c.key]])), faces: async ids => new Map(ids.map(id => [id, { handle: 'E' + id, name: 'E' + id }])),
      listed: async () => theirs.map(t => ({ t, depth: 0 })), viewOf: async (me, h) => (theirs.length && /^pier$/i.test(h) || h === 20 ? { space: spots, ids: new Set([20]), holds: c => ['5', '7', '9', '20'].includes(c.key) } : null) };
    require('../spaces').stub([{ id: 20, handle: 'Pier', people: { 1: 'member', 9: 'admin' } }]); const inbox = inboxOn({ threads, homes: { 31: 'Beach House', 32: 'City Loft' }, views: views.slice(0, 4) }, { now: () => NOW * 1000, actions: () => told([], NOW - 5 * DAY), own: () => own, pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'Guesty' }] } });
    const me = { id: 1 }, site = { id: 1 }, list = o => inbox.list(site, me, o), tags = r => r.threads.map(t => t.tag), is = assert.deepStrictEqual;
    let r = await list({}); is([tags(r), r.tabs], [['@Ana', 'T100', 'T101'], { pending: 3, done: 2, snoozed: 1 }], 'pending unless something else is asked for');
    is([tags(await list({ state: 'done' })), tags(await list({ state: 'snoozed' })), tags(await list({ state: 'all' }))], [['@Bo', 'T102'], ['@Cy'], ['@Ana', '@Bo', '@Cy', 'T100', 'T101', 'T102', '@Pier']], 'what is snoozed is not done: each is one of the three');
    is(r.views, [{ state: 'all', listing: 'S32', no: 501, tag: 'V501', name: 'Loft, all', mine: true, share: undefined, gone: undefined, count: 2 }, { state: 'pending', space: 'Pier', no: 502, tag: 'V502', name: 'Pier', mine: true, share: undefined, gone: undefined, count: 1 }, { state: 'pending', date: 'yesterday', no: 503, tag: 'V503', name: 'Yesterday', mine: true, share: undefined, gone: undefined, count: 1 },
      { state: 'done', no: 504, tag: 'V504', name: 'Theirs', mine: undefined, share: { handle: 'Pier', name: 'Pier' }, gone: undefined, count: 2 }], 'the member\'s own, and those whoever runs a space of theirs made for everybody in it');
    r = await list({ space: 'Pier', source: '~people' }); is([tags(r), r.tabs, r.matching], [['@Ana'], { pending: 3, done: 2, snoozed: 1 }, 1], 'the tabs say how many there are in all, however the list is narrowed');
    r = await inbox.choices(me); is([r.spaces, r.shares, r.sources, r.listings, r.kinds, r.assignees, r.most > 10], [[{ handle: 'Pier', name: 'Pier', depth: 0 }], [], [{ handle: 'G', name: 'Guesty' }], [{ handle: 'S31', name: 'Beach House' }, { handle: 'S32', name: 'City Loft' }], [{ kind: 'Conversations', name: 'Conversations' }], [], true], 'what can be chosen from: all there is, whatever the list shows; and no space to make a tab for, where they run none'); assert.strictEqual(await inbox.choices(null), null);
    is([tags(await list({ view: 501 })), tags(await list({ view: '502' })), tags(await list({ view: '#v503' })), tags(await list({ view: 8 })), (await list({ view: 'NoSuch' })).ok], [['T101', 'T102'], ['@Ana'], ['T101'], ['@Ana', 'T100', 'T101'], false], 'asked for by its number or its hashtag alone. A number that is none of theirs narrows nothing, and a hashtag is said to be none');
    is((await list({ view: 501, ids: true })).tags, ['T101', 'T102'], 'every one of a view is picked as every one of a list is');
    theirs = []; r = await list({ view: 502 }); is([tags(r), r.matching, r.views[1].gone, r.views[1].count, r.tabs.pending], [[], 0, true, 0, 3], 'a view of a space they are in no more shows nothing, and never everything'); theirs = [spots];
    for (const bad of [{ name: ' ' }, { name: 'x'.repeat(200) }, { name: 'x', space: 'NoSuch' }, { view: 501, remove: true }]) await assert.rejects(inbox.view(site, me, bad), pub.Say, 'nameless, too long, of something that is not there, and not taken away before that is said once more');
    await assert.rejects(inbox.view(site, null, { name: 'x' })); await assert.rejects(inbox.view(site, { id: 1, viaKey: true }, { name: 'x' }));
  });

  // What somebody said of a conversation with a guest: whoever's word counts said it last
  await test('what is said of a guest\'s conversation holds for everybody who reads its connection, a star is one\'s own, and a snooze ends', async () => {
    const NOW = 1.8e9, iso = s => new Date(s * 1000).toISOString(), site = { id: 1 }; require('../spaces').stub([{ id: 20, handle: 'Pier', people: { 1: 'admin', 2: 'member' } }]);
    const threads = [{ id: 100, last: NOW - 60, said$: [[701, 2, String(NOW)], [704, 1, '1'], [703, 2, '1']] }, { id: 101, last: NOW - 120, said$: [[701, 3, String(NOW)], [704, 3, '1']] }, { id: 102, last: NOW - 180, said$: [[705, 2, iso(NOW + 3600)]] }, { id: 103, last: NOW - 7200, way: '→', said$: [[701, 1, String(NOW - 7000)], [705, 1, iso(NOW - 3600)]] }, { id: 104, last: NOW - 300, gone: NOW - 100 }];
    const inbox = inboxOn({ threads }, { now: () => NOW * 1000, actions: () => told([], 0), pms: { readable: async () => [{ id: 7, creator: 1, kin: [], handle: 'G', name: 'G', spaces: [20] }] } }), how = async id => Object.fromEntries((await inbox.list(site, { id }, { state: 'all' })).threads.map(t => [t.tag, [t.done ? t.snoozed ? 'snoozed' : 'done' : 'pending', !t.read && 'unread', t.priority && 'priority', t.starred && 'starred'].filter(Boolean).join(' ')]));
    assert.deepStrictEqual(await how(1), { T100: 'pending priority', T101: 'pending unread', T102: 'snoozed', T103: 'pending unread', T104: 'done' }, 'a stranger\'s word counts for nothing (T101); one whose snooze ran out waits, and is unread again; one its app has no more waits for nobody'); assert.strictEqual((await how(2)).T100, 'pending priority starred');
  });

  // Only what is about a property Genie is on for
  await test('a guest conversation or review is listed only when its property is one Genie is on for', async () => {
    const threads = [
      { id: 100, last: 1700000500, home: 31 },                                 // about listing 31, Genie on
      { id: 101, kind: 51, last: 1700000400, home: 32 },                       // a review of listing 32, Genie off
      { id: 102, last: 1700000300 },                                           // about no property
      { id: 103, kind: 52, last: 1700000200 },                                 // an email: about no listing by its kind, kept
      { id: 104, last: 0, old: true, home: 32 },                               // one intent for the whole, as it came in before threads: no thread of the inbox
      { id: 105, last: 0, old: true, home: 31 }                                // and one about listing 31
    ];
    let on = new Set([31]);
    require('../spaces').stub([]); const inbox = inboxOn({ threads, homes: { 31: 'Beach House' } }, { genie: async () => on, now: () => 1700001000 * 1000, actions: () => told(['review'], 1), pms: { readable: async () => [{ id: 7, kin: [], handle: 'GuestyCanada', name: 'Guesty Canada' }] } });
    const me = { id: 1 }, site = { id: 1 };
    let r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T100', 'T103'], 'the conversation about a Genie property, and the email; not the review of the other property, nor the one about none');
    assert.strictEqual(r.pending, 2);
    assert.deepStrictEqual(r.listings.map(l => l.handle), ['S31', 'none']);
    assert.strictEqual(await inbox.pending(me), 2);
    // while the listings are still being read: none of the property management system's conversations, and no number for the menu
    on = null;
    r = await inbox.list(site, me, {});
    assert.deepStrictEqual(r.threads.map(t => t.tag), ['T103']);
    assert.strictEqual(r.waiting, true);
    assert.strictEqual(await inbox.pending(me), null);
  });

  await test('which way a message went is what its link says, and what its first line says where it has none', async () => {
    const NOW = 1.8e9, me = { id: 1 }, site = { id: 1 }; require('../spaces').stub([]);
    const threads = [{ id: 200, last: NOW - 60, way: '→', said: 'Thanks' }, { id: 201, last: NOW - 120, said: 'Hello there' }, { id: 202, last: NOW - 180, said: 'Anyone?' }, { id: 203, last: NOW - 240, ways: [801], came: [803], said: 'By mail' }];
    const links = new Map([[200, [811, null]], [201, [812, null]], [203, [811, 803]]]), base = mench$({ threads }), asked = []; let away = false;
    const q = async (sql, args = []) => { if (!/l\.intent_in, l\.entity_out, l\.entity_in/.test(sql)) return base(sql, args); if (away) throw new Error('the links are away'); const ids = args.flat().map(Number); asked.push(ids.filter(id => id >= 200 && id < 300).join()); return [...links].filter(([id]) => ids.includes(id)).map(([id, [list, by]]) => ({ intent_in: id, entity_out: list, entity_in: by })); };
    const own = { index: async () => ({ rows: [] }), dress: async () => [], tags: async () => new Map(), listed: async () => [], viewOf: async () => null, faces: async () => new Map() }, logged = [];
    const on = (extra, more = {}) => inboxOn({ threads }, { q, now: () => NOW * 1000, own: () => own, actions: () => told([], 0), pms: { readable: async () => [{ id: 7, kin: [], handle: 'G', name: 'G' }] }, engine: { ids: async () => ({ ...AT, extra }) }, log: l => logged.push(l), ...more });
    const rows = async inbox => (await inbox.list(site, me, { state: 'all' })).threads.filter(t => /^T2/.test(t.tag)).map(t => [t.tag, t.done, t.last.way, (t.way || {}).name]);
    const lists = { messagesthatcamein: 811, messagesthatwentout: 812, linesnotfortheotherside: 813 }, inbox = on(lists);
    assert.deepStrictEqual(await rows(inbox), [['T200', false, 'in', undefined], ['T201', true, 'out', undefined], ['T202', false, 'in', undefined], ['T203', false, 'in', 'Email']], 'the link before the arrow, and the way the link names before what the line calls it');
    assert.strictEqual(asked[0], '200,201,202,203', 'asked for all of them at once'); await rows(inbox); assert.ok(asked.length > 1 && asked.slice(1).every(a => a === '202'), 'what a link said is kept: only the one that has none is asked for again');
    const had = asked.length; assert.deepStrictEqual(await rows(on({})), [['T200', true, 'out', undefined], ['T201', false, 'in', undefined], ['T202', false, 'in', undefined], ['T203', false, 'in', 'Airbnb']], 'a Mench that does not hold the lists reads the first lines, as before'); assert.strictEqual(asked.length, had, 'and asks for no link');
    away = true; assert.deepStrictEqual((await rows(on(lists))).map(r => r[2]), ['out', 'in', 'in', 'in'], 'and so does one whose links cannot be asked for'); assert.ok(logged.length >= 1 && /^\[inbox\] which way some messages went was not read/.test(logged[0]));
  });

  console.log(process.exitCode ? 'inbox: some tests failed' : 'inbox: ' + passed + ' tests passed');
})();
