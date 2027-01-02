// The story of a home, a guest or a booking (apps/3445693.story.js): what is put in one order, and what is told once. What Mench is, in full: https://mench.com/about
// Run: node apps/3445693.story.test.js
'use strict';
const assert = require('assert'), is = assert.deepStrictEqual, mench = require('../interactions'), born = require('../born'), entities = require('../entities'), ID = require('../ids');
require('../named').use(new Map(['ChangeWaits', 'ChangeWasSent', 'ChangeNotTaken', 'ChangeAsksWhichStands', 'ChangeTaken', 'ChangeAdds', 'ChangeTakesOff'].map((h, i) => [h.toLowerCase(), { id: 900 + i, handle: h, name: h }])));
require('./3900264.bookings').put({ stage: { confirmed: 'sure', canceled: 'off' } });
const make = require('./3445693.story'), { paired, once, handed, settled, together, phrase } = make;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

(async () => {
  await test('a booking that stands otherwise is what went and what came in one moment, in one list', () => {
    is(paired([{ at: 1000, obj: 7, list: 1, gone: 11 }, { at: 1005, obj: 7, list: 1, came: 12 }, { at: 1005, obj: 8, list: 1, came: 13 }, { at: 90000, obj: 7, list: 2, gone: 21 }]).map(x => [x.obj, x.list, x.was, x.now]), [[7, 1, 11, 12], [7, 2, 21, 0]]);
  });
  await test('what the connection reads back of a change from here is told once, as whoever made it', () => {
    const made = [{ obj: 1, field: 5, now: '210', at: 1e6, by: 3 }]; is(once(made, [{ obj: 1, field: 5, now: '210', at: 1e6 + 60000, by: 9 }, { obj: 1, field: 5, now: '230', at: 2e6, by: 9 }, { obj: 2, field: 5, now: '210', at: 1e6, by: 9 }]).map(x => [x.obj, x.now, x.by]), [[1, '210', 3], [1, '230', 9], [2, '210', 9]]);
  });
  await test('what one member changed in one go is one change: each field with what it was, and why with the first of them', () => {
    const r = (at, value, by = 4, obj = 1) => ({ at, by, obj, value }), one$ = handed([r(1000, '@904 @9 @77 The roof is mended'), r(1001, '@904 @9 @50 210'), r(1002, '@904 @9 @51 260'), r(1003, '@904 @9 Proposed by @5'), r(90000, '@904 @9 Nights blocked: 2026-12-08'), r(1002, '@904 @9 @50 99', 6)], [r(1001, '@50 180')], 77);
    is(one$.map(x => [x.field, x.was, x.now, x.by, x.notes]), [[50, '180', '210', 4, ['The roof is mended', 'Proposed by @5']], [51, '', '260', 4, undefined], [0, '', 'Nights blocked: 2026-12-08', 4, []], [50, '', '99', 6, []]]);
  });
  await test('a field that went to and fro in one moment is told as before and after', () => {
    const r = (at, was, now, field = 5) => ({ at, obj: 1, by: 9, field, was, now }); is(settled([r(1000, '1', '2'), r(2000, '2', '3'), r(3000, '3', '2'), r(90000, '2', '4'), r(1000, 'a', 'b', 6), r(1500, 'b', 'a', 6)]).map(x => [x.field, x.was, x.now]), [[5, '1', '2'], [5, '2', '4']]);
  });
  await test('what was changed of one thing by one of them in one moment is one line', () => {
    const r = (at, text, more = {}) => ({ at, obj: 1, by: 9, hand: false, text, ...more }); is(together([r(5000, 'Price: 2'), r(1000, 'Rule: 1', { note: 'why' }), r(1500, 'Rule: 1'), r(2000, 'Other', { obj: 2 }), r(60000, 'Late')]).map(g => [g.at, g.obj, g.says, g.note]), [[1000, 1, ['Rule: 1', 'Price: 2'], 'why'], [2000, 2, ['Other'], ''], [60000, 1, ['Late'], '']]);
  });
  await test('what people did is said in words, and what says nothing is left out', () => {
    is(phrase({ task: 'Mend the tap', address: '/Tap', wrote: true, given_to: ['Ann (@Ann)'] }), { says: 'Mend the tap: made, given to Ann', to: '/Tap' }); is(phrase({ task: 'Mend the tap', address: '/Tap', set_to: 'Finished', was: 'Working' }), { says: 'Mend the tap: Finished', to: '/Tap' });
    is(phrase({ of: 'Loft', field: 'House Rules', says: 'No parties', said_before: 'None' }), { says: 'House Rules: None → No parties' }); is(phrase({ of: 'Loft', field: 'Door Code', private_value_changed: true }), { says: 'Door Code was changed' }); is(phrase({ task: 'x', address: '/x', about: ['Loft'] }), null);
  });

  // one home with a booking that was moved and then called off, a price changed from here, a door code, a guest who wrote and a cleaning that was done
  const T = s => Date.parse('2026-12-' + s + ':00Z'), HOME = { id: 1, h: 'Home1', t: 'Loft' }, STAY = { id: 2, h: 'Stay1', code: 'HM1', guest: 'Ana', who: 3, listing: 1, home: 'Loft', hh: 'Home1', in: '2026-12-20', out: '2026-12-23', nights: 3, ch: 'Airbnb', booked: '2026-12-01T10:00:00.000Z', sure: true, zone: 'UTC' };
  const names = { 50: 'Base Price', 51: 'Door Code', 52: 'Check-in Date', 61: 'Confirmed', 62: 'Canceled', 9: 'Guesty Canada', 4: 'Shervin' }, was = { i: mench.interactions, l: mench.links, e: mench.entities, p: mench.intents, t: entities.tree, u: entities.under, b: born.idsOf };
  const row = (id, at, by, f, obj, now, wf, old, type = ID.INCLUDE) => ({ id, time: new Date(at), by, type, f, obj, now, wf, was: old });
  const changed = [row(7, T('05T10:00'), 66, 50, 1, '999', 50, '210'), row(1, T('05T09:00'), 9, 50, 1, '210', 50, '180'), row(2, T('06T09:00'), 9, 51, 1, '4821', 51, '1111'), row(3, T('07T09:00'), 9, 52, 2, '2026-12-21', 52, '2026-12-20'), row(4, T('08T09:00'), 9, null, 2, null, 61, null, ID.REMOVAL)], fresh = [{ id: 5, time: new Date(T('08T09:00')), by: 9, f: 62, obj: 2, now: null }, { id: 6, time: new Date(T('01T10:01')), by: 9, f: 61, obj: 2, now: null }];
  const inside = (r, w) => { const t = w.time || w['c.time']; return !t || (r.time >= t.from && r.time < t.under); };
  mench.interactions = async (q, w) => (w.entity_type === ID.ENTITY ? [{ id: 1, time: new Date(T('01T00:00')) }, { id: 2, time: new Date(T('01T10:00')) }] : w.with ? changed : fresh).filter(r => inside(r, w));
  mench.links = async (q, w) => (w.intent_in ? [{ id: 41 }] : w.entity_in === 70 ? [{ id: 8, obj: 1, by: 4, value: '@904 @9 @50 210', time: new Date(T('05T08:59')) }] : w.entity_in === 71 ? [{ obj: 1, by: 4, value: '@50 180', time: new Date(T('05T08:59')) }] : w.intent_out ? [{ id: 31, head: 30, num: T('04T12:00') / 1000 }, { id: 32, head: 30, num: T('04T12:05') / 1000 }] : []).filter(r => inside(r, w));
  mench.entities = async (q, w) => [].concat(w.id).map(id => ({ id, handle: 'E' + id, name: names[id] || 'E' + id })); mench.intents = async (q, w) => [].concat(w.id).map(id => ({ id, hashtag: 'Talk' + id, body: id === 30 ? 'Conversation with Ana' : id === 40 ? 'Review of Ana\n\nA quiet loft.' : id === 31 ? 'x\n\n[← 2026-12-04 12:00 UTC · Guest, Ana · Airbnb]\nIs there parking? Call +16045550111' : 'x\n\n[→ 2026-12-04 12:05 UTC · Host, Tom · Airbnb]\nYes.' }));
  entities.tree = async () => ({ kids: [{ id: 50, name: 'Base Price' }, { id: 52, name: 'Check-in Date' }] }); entities.under = async (q, id) => (id === 80 ? [{ id: 61, name: 'Confirmed' }, { id: 62, name: 'Canceled' }] : id === 81 ? [{ id: 51, name: 'Door Code' }] : []); born.idsOf = async () => ({ pmsreservationstatus: 80, listingcustomfields: 81, pmschanges: 70, pmschangedfrom: 71 });
  const s = { kind: 'Listings', id: 1, h: 'Home1', t: 'Loft', sub: 'Vancouver', zone: 'UTC', listings: [HOME], homes: new Map([[1, 'Loft']]), stays: [STAY], keepers: [9] }, asked = [];
  const story = make({ q: null, Say: Error, now: () => T('24T00:00'), portfolio: { lineage: async (me, of) => (of === '@Nobody' ? { none: true } : of === '@Soon' ? null : s) }, inbox: { index: async () => ({ sources: [{ id: 9, kin: [] }], rows: [{ kind: 'Conversations', intent: 30, listing: 1, guest: 3, bookings: [2], last: T('04T12:05') / 1000 }, { kind: 'GuestReviews', intent: 40, listing: 1, guest: 3, bookings: [2], last: T('10T12:00') / 1000 }] }), thread: async () => null },
    happened: async (me, site, g, w) => { asked.push([g.of, w.from < w.to]); return { left: 0, told: [{ at: T('23T13:00'), by: 7, line: { task: 'Clean Loft', address: '/Clean', by: 'Ann (@Ann)', set_to: 'Finished' } }, { at: T('22T13:00'), by: 9, line: { of: 'Loft', field: 'Percent Booked', says: '61' } }, { at: T('22T13:00'), by: 9, line: { entity: 'Loft', called_before: 'The Loft' } }, { at: T('22T14:00'), by: 7, intent: 41, line: { intent: 'What was changed here?', address: '/Asked', by: 'Ann', wrote: true } }, { at: T('22T14:01'), by: 88, intent: 42, line: { intent: 'Nothing was', address: '/Said', by: 'Claude', wrote: true } }, { at: T('22T15:00'), by: 7, intent: 43, line: { intent: 'The neighbour has the spare key', address: '/Key', by: 'Ann (@Ann)', wrote: true } }].filter(r => r.at >= w.from && r.at < w.to) }; }, hidden: r => r.entity_in === 51, robots: async () => new Set([88]) });
  await test('a home\'s story is in one order, each thing once: what came with a booking is no change of it, and a door code is not said', async () => {
    const r = await story.page({ id: 4 }, {}, { of: '@Home1' }), told = r.lines.map(l => [l.day.slice(8), l.k, l.says]);
    is(told, [['23', 'tasks', 'Clean Loft: Finished'], ['23', 'stays', 'Ana left'], ['22', 'changes', 'The neighbour has the spare key: wrote'], ['20', 'stays', 'Ana arrived'], ['10', 'reviews', 'Review of Ana: “A quiet loft.”'], ['08', 'stays', 'Ana: the reservation is canceled now'], ['07', 'changes', 'Check-in Date: Dec 20, 2026 → Dec 21, 2026'], ['06', 'changes', 'Door Code was changed'], ['05', 'changes', 'Base Price: 180 → 210'], ['04', 'talks', '“Is there parking? Call •••• 0111”'], ['01', 'stays', 'Ana booked Dec 20 to Dec 23, 3 nights']]);
    const price = r.lines.find(l => /Base Price/.test(l.says)), talk = r.lines.find(l => l.k === 'talks'); is([price.by, price.through, talk.n, talk.chat, r.lines.find(l => l.says === 'Ana arrived').time], ['Shervin', undefined, 2, 'Talk30', undefined]); is(r.next, undefined); is([r.of.t, r.of.stays], ['Loft', 1]);
  });
  await test('one kind alone, a home that is still being read, and what is no home', async () => {
    is((await story.page({ id: 4 }, {}, { of: '@Home1', kind: 'reviews' })).lines.map(l => l.k), ['reviews']); is(await story.page({ id: 4 }, {}, { of: '@Soon' }), { ok: true, loading: true }); is(await story.page({ id: 4 }, {}, { of: '@Nobody' }), { ok: true, none: true }); is(await story.page(null, {}, {}), { ok: false, signin: true });
  });
  await test('an AI model is told the same with when, by whom and where it stands, and the last days as one fact', async () => {
    const r = await story.forModel({ id: 4 }, {}, { of: '@Home1', from: '2026-12-05', to: '2026-12-08' }, 2); is([r.of, r.kind, r.from, r.to, r.found, r.left_out, r.rows.map(x => [x.when, x.kind, x.what])], ['Loft (Vancouver)', 'home', '2026-12-05', '2026-12-08', 4, 2, [['2026-12-08 09:00', 'booking', 'Ana: the reservation is canceled now'], ['2026-12-07 09:00', 'change', 'Check-in Date: Dec 20, 2026 → Dec 21, 2026']]]);
    const f = await story.lately({ id: 4 }, {}, '@Home1'); assert.match(f.field, /last 7 days/); assert.match(f.value, /^2026-12-23 13:00 Ann: Clean Loft: Finished \| 2026-12-23 Ana left \| 2026-12-22 15:00 Ann: The neighbour has the spare key: wrote \| 2026-12-20 Ana arrived$/);
  });
  Object.assign(mench, { interactions: was.i, links: was.l, entities: was.e, intents: was.p }); Object.assign(entities, { tree: was.t, under: was.u }); born.idsOf = was.b; if (!process.exitCode) console.log('the story of a home: ' + passed + ' tests passed');
})();
