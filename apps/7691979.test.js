// Task Mapper (apps/7691979.js): each checkout of a Genie listing beside its cleaning task, and how it stands; the tasks that
// were cancelled or moved below them. Run with node apps/7691979.test.js.
'use strict';
const assert = require('assert');
const make = require('./7691979'), zones = require('../zones');
zones.stub({ site: 'America/Vancouver' });

const L = [{ id: 101, handle: 'R201h', title: 'R201', parent: '5658 Elizabeth', template: '#CADClean', group: '@CleanA' },
  { id: 102, handle: 'R203h', title: 'R203', parent: '', template: '', group: '' }];
const B = (id, listing, out, extra = {}) => ({ id, h: 'res' + id, code: 'C' + id, guest: 'Guest ' + id, gid: 40 + id, in: '2026-12-10', out, status: 'confirmed', taken: true, ch: 'Airbnb', listing, ...extra });
const bookings = [
  B(1, 101, '2026-12-16'),                                  // linked
  B(2, 101, '2026-12-18'),                                  // missing
  B(3, 102, '2026-12-17'),                                  // no template
  B(4, 101, '2026-12-20', { gid: 50 }),                     // extended, its task still open
  B(5, 101, '2026-12-25', { gid: 50, in: '2026-12-20' }),   // the stay it runs on into: missing
  B(6, 101, '2026-12-19', { status: 'canceled', taken: false }),          // cancelled, its task cancelled
  B(7, 101, '2027-01-10'),                                  // beyond 14 days: later (with 30 days)
  B(8, 101, '2026-12-22'),                                  // its task due another day, moved by the sync before
  B(9, 101, '2026-12-21'),                                  // a task made by hand for that room that day
  B(10, 101, '2026-12-24'),                                 // its only task cancelled, though still booked
  B(11, 101, '2026-12-26'),                                 // a task the reader may not open
  B(12, 101, '2026-12-15'),                                 // today
  B(13, 102, '2026-12-27')];                                // its guest is at another listing than its task
const T = (id, refs, extra = {}) => ({ id, hashtag: 'T' + id, title: 'Clean ' + id, text: '', time: '2026-12-14T23:00:00Z', author: { handle: 'Shervin', name: 'Shervin' }, due: '', start: '', firstDue: '', state: 'Pending', closed: false, stateAt: null, stateBy: null, people: [{ handle: 'Ali', name: 'Ali' }], refs, ...extra });
const TASKS = [
  T(1, [1, 101, 900], { due: '2026-12-16 16:00', start: '2026-12-16 11:00', firstDue: '2026-12-16 16:00' }),
  T(4, [4, 101, 900], { due: '2026-12-20 16:00', firstDue: '2026-12-20 16:00' }),
  T(6, [6, 101, 900], { due: '2026-12-19 16:00', firstDue: '2026-12-19 16:00', state: 'Cancelled', closed: true, stateAt: '2026-12-15T06:00:00Z', stateBy: { handle: 'Shervin', name: 'Shervin' } }),
  T(8, [8, 101, 900], { due: '2026-12-23 16:00', firstDue: '2026-12-21 16:00' }),
  T(9, [900], { due: '2026-12-21 17:00', title: '🚨 1hrs CLEAN VASUIT R201', text: ';@Ali\n@DueDate 2026-12-21 17:00' }),      // the room named in its title, as the tasks brought in from Monday.com name it
  T(10, [10, 101, 900], { due: '2026-12-24 16:00', firstDue: '2026-12-24 16:00', state: 'Cancelled', closed: true, stateAt: '2026-12-15T06:00:00Z' }),
  T(14, [13, 101, 900], { due: '2026-12-27 16:00', firstDue: '2026-12-27 16:00' }),
  T(15, [1, 102, 900], { due: '2026-12-16 16:00', firstDue: '2026-12-16 16:00', state: 'Cancelled', closed: true, stateAt: '2026-12-15T06:00:00Z' }),      // the room its guest was moved out of
  T(16, [3, 101, 900], { due: '2026-12-17 16:00', firstDue: '2026-12-17 16:00', state: 'Cancelled', closed: true, stateAt: '2026-12-15T06:00:00Z' }),      // the same, and its guest waits for a room
  T(13, [900], { due: '2026-12-21 17:00', text: 'another room' })];      // in the group that day, naming another room: no match

let asked = null;
const SAYS = { if: [{ key: 'goeson', op: '=', n: 0 }], by: {}, odd: [] };      // what holds for everybody: none where the same guest goes on
const deps = (at, says = SAYS) => make({ says: async () => says,
  q: async (sql, args) => /lower\(u\.handle\) = ANY/.test(sql) ? (args[0].includes('cleana') ? [{ id: 900, handle: 'CleanA' }] : []) : [],
  portfolio: { checkoutBook: async () => ({ listings: L.map(l => ({ ...l })), bookings, activated: 2 }) },
  tasks: { mapped: async (me, a) => { asked = a; return { tasks: TASKS, hidden: [{ refs: [11, 101] }] }; } },
  now: () => Date.parse(at) });

(async () => {
  const r = await deps('2026-12-15T15:00:00Z').page({}, { id: 1 }, {});      // 7:00 am in Vancouver
  assert.strictEqual(r.days, 14); assert.strictEqual(r.today, '2026-12-15'); assert.strictEqual(r.to, '2026-12-29');
  assert.deepStrictEqual(asked.refs.slice().sort((a, b) => a - b), bookings.map(b => b.id).sort((a, b) => a - b), 'every reservation is looked up');
  assert.deepStrictEqual(asked.near.slice().sort(), [101, 102, 900].sort(), 'the listings and their task group');
  assert.strictEqual(asked.from, '2026-12-14'); assert.strictEqual(asked.to, '2026-12-30', 'a day further both ways: it may be another day where a home stands');
  const by = new Map(r.rows.map(x => [x.b.h, x]));
  assert(!by.has('res6'), 'a cancelled reservation is no checkout'); assert(!by.has('res7'), 'beyond the days shown');
  assert.deepStrictEqual(r.rows.map(x => x.b.out), r.rows.map(x => x.b.out).slice().sort(), 'the soonest first');
  const st = h => by.get(h).state;
  { // what their loop asks of a stay, and how far ahead it looks, decides (3904406.lines.js)
    const own = await deps('2026-12-15T15:00:00Z', { if: [{ key: 'nights', op: '>=', n: 9 }], by: { days: 30 } }).page({}, { id: 1 }, {}), of = h => (own.rows.find(x => x.b.h === h) || {}).state;
    assert.deepStrictEqual([own.days, of('res7'), of('res2'), of('res10'), of('res4')], [30, 'missing', 'leftout', 'linked', 'linked'].map((x, i) => (i === 3 ? of('res10') : x)), 'one that does not ask whether the guest goes on wants a cleaning between the two stays');
    assert.strictEqual(of('res12'), 'leftout', 'five nights, where it asks for nine'); }
  assert.strictEqual(st('res1'), 'linked'); assert.strictEqual(by.get('res1').tasks[0].hashtag, 'T1'); assert.strictEqual(by.get('res1').tasks[0].firstDue, '', 'not moved: no first day said');
  assert.strictEqual(st('res2'), 'missing'); assert(by.get('res2').look);
  assert.strictEqual(st('res3'), 'notemplate', 'and no cleaning is missed: the one of the room its guest has left is settled'); assert(!by.get('res3').look); assert.deepStrictEqual(by.get('res3').tasks, []); assert.strictEqual(new Map(r.changed.map(x => [x.task.hashtag, x])).get('T16').why, 'elsewhere');
  assert.strictEqual(st('res4'), 'extendedopen'); assert.strictEqual(st('res5'), 'missing');
  assert.strictEqual(st('res8'), 'otherday');
  assert.strictEqual(st('res9'), 'byhand'); assert.deepStrictEqual(by.get('res9').tasks.map(t => t.hashtag), ['T9'], 'the task that names the room, not the one that names another');
  assert.strictEqual(st('res13'), 'elsewhere'); assert(by.get('res13').look);
  assert.strictEqual(st('res10'), 'dropped'); assert.strictEqual(st('res11'), 'hidden'); assert.strictEqual(st('res12'), 'missing', 'today, before its cleaning time is over');
  assert.strictEqual(by.get('res1').tasks[0].text, undefined, 'a task\'s words are not sent');
  // below: what changed
  const ch = new Map(r.changed.map(x => [x.task.hashtag, x]));
  assert.strictEqual(ch.get('T6').kind, 'cancelled'); assert.strictEqual(ch.get('T6').why, 'cancelled'); assert(!ch.get('T6').look);
  assert.strictEqual(ch.get('T4').kind, 'open'); assert.strictEqual(ch.get('T4').why, 'extended'); assert(ch.get('T4').look);
  assert.strictEqual(ch.get('T8').kind, 'moved'); assert.strictEqual(ch.get('T8').task.firstDue, '2026-12-21 16:00');
  assert.strictEqual(ch.get('T10').kind, 'dropped'); assert(ch.get('T10').look);
  assert.deepStrictEqual([ch.get('T15').kind, ch.get('T15').why, ch.get('T15').look], ['cancelled', 'elsewhere', undefined], 'the cleaning of a room its guest was moved out of'); assert.strictEqual(st('res1'), 'linked');
  assert(!ch.has('T1') && !ch.has('T9'), 'a task as it should be is not listed as changed');
  // needs a look, each reservation once: res2, res4, res5, res8, res10, res12, res13
  assert.strictEqual(r.sums.look, 7); assert.strictEqual(r.sums.checkouts, r.rows.length); assert.strictEqual(r.sums.withTask, 6);
  // later: a checkout beyond the days the sync covers; past: today's, its cleaning time over
  const wide = await deps('2026-12-15T15:00:00Z').page({}, { id: 1 }, { days: 30 });
  assert.strictEqual(wide.rows.find(x => x.b.h === 'res7').state, 'later');
  const late = await deps('2026-12-16T00:30:00Z').page({}, { id: 1 }, { days: 99 });      // 4:30 pm in Vancouver; 99 is no window: 14
  assert.strictEqual(late.days, 14); assert.strictEqual(late.rows.find(x => x.b.h === 'res12').state, 'past');
  assert.strictEqual(await deps('2026-12-15T15:00:00Z').count({}, { id: 1 }), 7);
  // each home by the clock where it stands: Cancun two hours ahead of Vancouver, Los Angeles an hour behind it
  const homes = [['Cancun', 'America/Cancun'], ['Vancouver', undefined], ['LA', 'America/Los_Angeles']].map(([title, zone], i) => ({ id: 201 + i, handle: title, title, parent: '', template: '#CADClean', group: '', zone }));
  const stands = async at => { const out = homes.flatMap((h, i) => ['2026-12-15', '2026-12-16', '2026-12-29', '2026-12-30'].map((d, j) => B(20 + i * 4 + j, h.id, d)));
    const m = await make({ q: async () => [], portfolio: { checkoutBook: async () => ({ listings: homes.map(l => ({ ...l })), bookings: out, activated: 3 }) }, tasks: { mapped: async () => ({ tasks: [], hidden: [] }) }, now: () => Date.parse(at) }).page({}, { id: 1 }, {});
    return Object.fromEntries(homes.map(h => [h.title, m.rows.filter(x => x.l.t === h.title).map(x => x.b.out.slice(8) + ' ' + x.state).join(', ')])); };
  assert.deepStrictEqual(await stands('2026-12-15T21:05:00Z'), { Cancun: '15 past, 16 missing, 29 missing', Vancouver: '15 missing, 16 missing, 29 missing', LA: '15 missing, 16 missing, 29 missing' }, 'five past four in Cancun, five past two in Vancouver');
  assert.deepStrictEqual(await stands('2026-12-16T06:30:00Z'), { Cancun: '16 missing, 29 missing, 30 missing', Vancouver: '15 past, 16 missing, 29 missing', LA: '15 past, 16 missing, 29 missing' }, 'the next day has begun in Cancun alone');
  // nothing brought in, and still reading
  const none = make({ q: async () => [], portfolio: { checkoutBook: async () => ({ none: true, listings: [], bookings: [] }) }, tasks: {} });
  assert.deepStrictEqual(await none.page({}, { id: 1 }), { ok: true, none: true }); assert.strictEqual(await none.count({}, { id: 1 }), 0);
  const reading = make({ q: async () => [], portfolio: { checkoutBook: async () => null }, tasks: {} });
  assert.strictEqual((await reading.page({}, { id: 1 })).loading, true); assert.strictEqual(await reading.count({}, { id: 1 }), null);
  console.log('taskmapper: checkouts beside their tasks, and the changed tasks, as they stand');
})().catch(e => { console.error(e); process.exit(1); });
