// Tests for apps/44349.events.js: on which days an event of a connected calendar stands, who may change one, and what is sent to its calendar
// when they do. Run: node apps/44349.events.test.js. What Mench is: https://mench.com/about
// (Against a database and a stand-in for Google, with the page itself, it was checked when it was built.)
'use strict';
const assert = require('assert'); let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
class Say extends Error {} const IDS = {}; let next = 100;

// A member's calendar as the ledger holds it: `rows` are the events of the days asked for; `ev` is one event at Google
function made({ rows = [], own = true, perm = 'write', ev = { status: 'confirmed' }, fields = {}, title = 'Dinner' } = {}) {
  const did = [], client = { zone: async () => 'America/Vancouver', calendars: async () => [{ id: 'me@x.co', name: 'Me', role: 'owner', primary: true }, { id: 'boss@x.co', name: 'Boss', role: 'reader' }], event: async id => { if (!ev) throw Object.assign(new Error('404'), { kind: 'missing' }); return { cal: 'me@x.co', ev: { id: 'a', ...ev } }; },
    shape: () => ({ title, text: 'Bring wine', fields: { EventStarts: '2026-12-24 18:00', EventEnds: '2026-12-24 20:00', EventPlace: 'Home', EventGuests: 'Ann <ann@x.co>', ...fields } }), bodyOf: g => ({ ...g }), add: async (cal, body, tell) => (did.push(['add', cal, body, tell]), { cal, ev: { id: 'new' } }),
    change: async (id, body, tell) => (did.push(['change', id, body, tell]), { cal: 'me@x.co', ev: { id: 'a' } }), remove: async (id, tell) => { did.push(['remove', id, tell]); if (!ev) throw Object.assign(new Error('410'), { kind: 'missing' }); } };
  const pms = { readable: async () => [{ id: 7, handle: 'MyCalendar', name: 'My Calendar', own, kin: [5], app: { born: 'GoogleCalendar' } }, { id: 8, handle: 'Guesty', own: true, app: { born: 'Guesty' } }], permOf: async () => perm, clientFor: async () => client, readSoon: async (...a) => { did.push(['read', a[2], a[5]]); } };
  const born = { idsOf: async (q, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), IDS[h] || (IDS[h] = next++)])) }, asked = [];
  const q = async (sql, p) => { asked.push([sql, p]); if (/^SELECT l\.entity_out/.test(sql)) return [{ id: 70, creator: 5, title: 'Me' }]; if (/^SELECT count/.test(sql)) return [{ all: 5, upcoming: 3 }]; if (/^SELECT p\.hashtag, p\.body, o\.entity_in/.test(sql)) return rows; if (/^SELECT p\.id/.test(sql)) return [{ id: 1, hashtag: 'S1', body: 'Dinner\n;@7\n\nBring wine', cal: 70 }];
    if (/^SELECT entity_in, value/.test(sql)) return [[IDS.PMSEventID, 'me@\u2060x.co|a'], [IDS.PMSEventStarts, '2026-12-24 18:00'], [IDS.PMSEventEnds, '2026-12-24 20:00'], [IDS.PMSEventGuests, 'Ann <ann@\u2060x.co>']].map(([entity_in, value]) => ({ entity_in, value })); if (/^SELECT p\.hashtag FROM/.test(sql)) return [{ hashtag: 'S1' }]; throw new Error('not expected: ' + sql); };
  return { did, asked, E: require('./44349.events')({ q, pms, born, GRANTED: () => 'true', Say }) };
}
const me = { id: 1 }, row = (starts, ends) => ({ hashtag: 'S1', body: 'Trip\n;@7', cal: 70, starts, ends });

(async () => {
  await test('an event stands on each of its days: its hour on the first, its end on the last, and only the days asked for', async () => {
    const days = async (s, e, from = '2026-12-20', to = '2026-12-31') => (await made({ rows: [row(s, e)] }).E.range(me, from, to, '2026-12-26')).items.map(x => [x.date.slice(8), x.time, x.until, x.over]);
    assert.deepStrictEqual(await days('2026-12-24 18:00', '2026-12-24 20:00'), [['24', '18:00', '20:00', true]]); assert.deepStrictEqual(await days('2026-12-28', '2026-12-30'), [['28', '', undefined, false], ['29', '', undefined, false], ['30', '', undefined, false]]);
    assert.deepStrictEqual(await days('2026-12-26 22:00', '2026-12-27 02:00'), [['26', '22:00', undefined, false], ['27', '', undefined, false]]); assert.deepStrictEqual((await days('2026-12-10', '2027-01-20', '2026-12-30', '2027-01-02')).map(x => x[0]), ['30', '31', '01', '02']); assert.deepStrictEqual(await days('2026-12-24 18:00', '2026-12-24 18:00'), [['24', '18:00', undefined, true]]);
    const r = await made({ rows: [row('2026-12-24', '2026-12-24')] }).E.range(me, '2026-12-20', '2026-12-31', '2026-12-26'); assert.deepStrictEqual([r.connected, r.own, r.items[0].field.name, r.items[0].event], [1, true, 'Me', true]); assert.deepStrictEqual(await made().E.counts(me, '2026-12-26'), { all: 5, upcoming: 3, past: 2 });
  });
  await test('what an earlier connection to the same account brought in is theirs as well, and nobody signed out has a calendar', async () => {
    const m = made(); await m.E.counts(me, '2026-12-26'); assert.deepStrictEqual(m.asked[0][1][1].sort(), [5, 7]); assert.deepStrictEqual(await m.E.counts(null, '2026-12-26'), { all: 0, upcoming: 0, past: 0 });
  });
  await test('one is changed by whoever connected its calendar, signed in on the site, while it may be written to: by nobody else', async () => {
    assert.strictEqual((await made().E.open(me, 'S1')).edit, true); assert.strictEqual((await made().E.open(me, 'S1')).guests, 'Ann <ann@x.co>');
    for (const [how, who] of [[{ own: false }, me], [{ perm: 'read' }, me], [{}, { id: 1, viaKey: true }]]) { const m = made(how); assert.strictEqual((await m.E.open(who, 'S1')).edit, false); await assert.rejects(m.E.save(who, { event: 'S1', title: 'x' }), Say); await assert.rejects(m.E.remove(who, { event: 'S1' }), Say); await assert.rejects(m.E.save(who, { connection: 'MyCalendar', calendar: 'me@x.co', title: 'x', start: '2026-12-24' }), Say); assert.deepStrictEqual(m.did, []); }
  });
  await test('only what they changed is sent, the guests are told only where asked, and it is read back at once', async () => {
    const m = made(); assert.deepStrictEqual(await m.E.save(me, { event: 'S1', title: 'Late dinner', words: 'Bring  wine', place: 'Home', guests: 'ann@x.co', start: '2026-12-24 18:00', end: '2026-12-24 20:00' }), { ok: true, event: 'S1' });
    assert.deepStrictEqual(m.did, [['change', 'me@x.co|a', { title: 'Late dinner' }, false], ['read', 'me@x.co|a', { now: true }]]);
    const same = made(); assert.deepStrictEqual(await same.E.save(me, { event: 'S1', title: 'Dinner' }), { ok: true, same: true }); assert.deepStrictEqual(same.did, []); const told = made(); await told.E.save(me, { event: 'S1', start: '2026-12-25', end: '2026-12-25', tell: true }); assert.deepStrictEqual(told.did[0], ['change', 'me@x.co|a', { start: '2026-12-25', end: '2026-12-25' }, true]);
    const add = made(); await add.E.save(me, { connection: 'mycalendar', calendar: 'me@x.co', title: 'New', start: '2026-12-25' }); assert.deepStrictEqual(add.did[0], ['add', 'me@x.co', { title: 'New', start: '2026-12-25' }, false]); await add.E.save(me, { calendar: 'mycalendar|me@x.co', title: 'Walked', start: '2026-12-26' }); assert.deepStrictEqual(add.did.filter(d => d[0] === 'add')[1], ['add', 'me@x.co', { title: 'Walked', start: '2026-12-26' }, false], 'a form picks the connection and the calendar in one'); await assert.rejects(made().E.save(me, { connection: 'MyCalendar', calendar: 'boss@x.co', title: 'x', start: '2026-12-25' }), Say);
  });
  await test('one that is gone at Google is said so and marked, and removing one that is gone already is no error', async () => {
    for (const ev of [null, { status: 'cancelled' }]) { const m = made({ ev }); await assert.rejects(m.E.save(me, { event: 'S1', title: 'x' }), Say); assert.deepStrictEqual(m.did, [['read', 'me@x.co|a', { gone: true, sure: true, now: true }]]); }
    const m = made({ ev: null }); assert.deepStrictEqual(await m.E.remove(me, { event: 'S1', tell: true }), { ok: true }); assert.deepStrictEqual(m.did, [['remove', 'me@x.co|a', true], ['read', 'me@x.co|a', { gone: true, sure: true, now: true }]]);
  });
  await test('sixty changes an hour for one member', async () => { const m = made(); for (let i = 0; i < 60; i++) await m.E.save(me, { event: 'S1', title: 'T' + i }); await assert.rejects(m.E.save(me, { event: 'S1', title: 'one more' }), Say); });
  console.log(passed + ' calendar event checks passed');
})();
