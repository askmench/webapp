// Task Mapper (apps/7691979.js): each checkout of a Genie listing beside its cleaning task, and how it stands; and the calendar of
// the tasks: a line for each home, with what its custom fields name, and a column for each day, cancelled and moved ones in it.
// Run with node apps/7691979.test.js.
'use strict';
const assert = require('assert');
const make = require('./7691979'), zones = require('../zones');
zones.stub({ site: 'America/Vancouver' });

const L = [{ id: 101, handle: 'R201h', title: 'R201', parent: '5658 Elizabeth', template: '#CADClean', group: '@CleanA @Ali', names: ['@CleanA', '@ali', '#CADClean', '@Nobody', '#InspectIt'], home: 101 },
  { id: 102, handle: 'R203h', title: 'R203', parent: '', template: '', group: '', home: 102 }];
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
const T = (id, refs, day, extra = {}) => ({ id, hashtag: 'T' + id, title: 'Clean ' + id, text: '', time: '2026-12-14T23:00:00Z', author: { handle: 'Shervin', name: 'Shervin' }, due: day + ' 16:00', start: day + ' 11:00', dues: [day], state: 'Pending', closed: false, stateAt: null, stateBy: null, people: [{ handle: 'Ali', name: 'Ali' }], refs, ...extra });
const CANCELLED = { state: 'Cancelled', closed: true, stateAt: '2026-12-15T06:00:00Z', stateBy: { handle: 'Shervin', name: 'Shervin' } };
const TASKS = [
  T(1, [1, 101, 900], '2026-12-16'),
  T(4, [4, 101, 900], '2026-12-20'),
  T(6, [6, 101, 900], '2026-12-19', CANCELLED),
  T(8, [8, 101, 900], '2026-12-23', { dues: ['2026-12-21', '2026-12-23'] }),
  T(9, [900], '2026-12-21', { title: '🚨 1hrs CLEAN VASUIT R201', text: ';@Ali\n@DueDate 2026-12-21 17:00' }),      // the room named in its title, as the tasks brought in from Monday.com name it
  T(10, [10, 101, 900], '2026-12-24', CANCELLED),
  T(14, [13, 101, 900], '2026-12-27'),
  T(15, [1, 102, 900], '2026-12-16', CANCELLED),      // the room its guest was moved out of
  T(16, [3, 101, 900], '2026-12-17', CANCELLED),      // the same, and its guest waits for a room
  T(17, [12, 101], '2026-12-15', { title: 'A payment in dispute', start: '' }),      // about the stay, and no cleaning
  T(13, [900], '2026-12-21', { text: 'another room' })];      // in the group that day, naming another room: no match

let asked = null;
// what Mench says of these: which states need a look (those under the choice Needs a look), and which comment names why a cleaning was cancelled
const born = require('../born'), { CheckoutStates, CheckoutsShow } = require('./7691979.menus'), C = require('./7691979.checkout'), LOOKS = ['missing', 'twice', 'otherday', 'elsewhere', 'dropped', 'extendedopen'], NUMBER = new Map([[CheckoutsShow.look, 700], ...Object.entries(CheckoutStates).filter(([k]) => k !== '_').map(([k, h], i) => [h, 701 + i])]);
born.idsOf = async (q, handles) => Object.fromEntries(handles.filter(h => NUMBER.has(h)).map(h => [h.toLowerCase(), NUMBER.get(h)]));
let looks = LOOKS, said = [];
const links = sql => (/l\.entity_out AS id/.test(sql) ? looks.map(k => ({ id: NUMBER.get(CheckoutStates[k]) })) : /l\.intent_in, l\.intent_out/.test(sql) ? said.map(([task], i) => ({ intent_in: 5000 + i, intent_out: task })) : /l\.intent_in, l\.entity_in/.test(sql) ? said.map(([, why], i) => ({ intent_in: 5000 + i, entity_in: C.WHY.id(why) })) : []);
const SAYS = { if: [{ key: 'goeson', op: '=', n: 0 }], by: {}, odd: [] };      // what holds for everybody: none where the same guest goes on
const site = (listings, bookings, tasks, at, hidden = [], says = SAYS) => make({ says: async () => says,
  q: async (sql, args) => /lower\(u\.handle\) = ANY/.test(sql) ? [{ id: 900, handle: 'CleanA' }, { id: 901, handle: 'Ali' }].filter(u => args[0].includes(u.handle.toLowerCase())) : /lower\(p\.hashtag\) = ANY/.test(sql) ? [{ id: 800, hashtag: 'CADClean' }].filter(p => args[0].includes(p.hashtag.toLowerCase())) : links(sql),
  portfolio: { checkoutBook: async () => ({ listings: listings.map(l => ({ ...l })), bookings, activated: 2 }) },
  tasks: { mapped: async (me, a) => { asked = a; return { tasks, hidden }; } },
  now: () => Date.parse(at) });
const deps = at => site(L, bookings, TASKS, at, [{ refs: [11, 101] }]), SEVEN = '2026-12-15T15:00:00Z';      // 7:00 am in Vancouver
// the calendar in words: { the home: { a day: [how it stands, its task, what is said besides] } }
const drawn = r => Object.fromEntries(r.lines.map(l => [[l.t, ...l.also].join(' + '), Object.fromEntries(Object.entries(l.days).map(([d, cells]) => [d.slice(5), cells.map(c => [c.is, c.task ? c.task.hashtag : '-', c.why, c.to && '→' + c.to.slice(5), c.look && 'look'].filter(Boolean).join(' '))]))]));

(async () => {
  const r = await deps(SEVEN).page({}, { id: 1 }, {});
  assert.strictEqual(r.days, 14); assert.strictEqual(r.today, '2026-12-15'); assert.strictEqual(r.to, '2026-12-28', '14 days, of which today is the first');
  assert.deepStrictEqual(asked.refs.slice().sort((a, b) => a - b), bookings.map(b => b.id).sort((a, b) => a - b), 'every reservation is looked up');
  assert.deepStrictEqual(asked.near.slice().sort(), [101, 102, 900].sort(), 'the listings and their task group');
  assert.strictEqual(asked.from, '2026-12-14'); assert.strictEqual(asked.to, '2026-12-29', 'a day further both ways: it may be another day where a home stands');
  const by = new Map(r.rows.map(x => [x.b.h, x]));
  assert(!by.has('res6'), 'a cancelled reservation is no checkout'); assert(!by.has('res7'), 'beyond the days shown');
  assert.deepStrictEqual(r.rows.map(x => x.b.out), r.rows.map(x => x.b.out).slice().sort(), 'the soonest first');
  const st = h => by.get(h).state;
  assert.strictEqual(st('res1'), 'linked', 'and the task of a room its guest was moved out of is settled'); assert.strictEqual(by.get('res1').tasks[0].hashtag, 'T1');
  assert.strictEqual(st('res2'), 'missing'); assert(by.get('res2').look);
  assert.strictEqual(st('res3'), 'notemplate', 'and no cleaning is missed: the one of the room its guest has left is settled'); assert(!by.get('res3').look); assert.deepStrictEqual(by.get('res3').tasks, []);
  assert.strictEqual(st('res4'), 'extendedopen'); assert.strictEqual(st('res5'), 'missing');
  assert.strictEqual(st('res8'), 'otherday');
  assert.strictEqual(st('res9'), 'byhand'); assert.deepStrictEqual(by.get('res9').tasks.map(t => t.hashtag), ['T9'], 'the task that names the room, not the one that names another');
  assert.strictEqual(st('res13'), 'elsewhere'); assert(by.get('res13').look);
  assert.strictEqual(st('res10'), 'dropped'); assert.strictEqual(st('res11'), 'hidden'); assert.strictEqual(st('res12'), 'missing', 'today, before its cleaning time is over');
  assert.strictEqual(by.get('res1').tasks[0].text, undefined, 'a task\'s words are not sent');
  { // what their loop asks of a stay, and how far ahead it looks, decides (apps/3904406.lines.js)
    const own = await site(L, bookings, TASKS, SEVEN, [{ refs: [11, 101] }], { if: [{ key: 'nights', op: '>=', n: 9 }], by: { days: 30 }, odd: [] }).page({}, { id: 1 }, {}), of = h => (own.rows.find(x => x.b.h === h) || {}).state;
    assert.deepStrictEqual([own.days, own.syncDays, of('res7')], [30, 30, 'missing'], 'as far ahead as the loop looks'); assert.deepStrictEqual(['res12', 'res2', 'res3', 'res5', 'res8', 'res10'].map(of), ['leftout', 'leftout', 'leftout', 'leftout', 'otherday', 'dropped'], 'five nights, where it asks for nine');
    assert.strictEqual(of('res4'), 'linked', 'and one that does not ask whether the guest goes on wants a cleaning between the two stays'); }

  // the calendar: every task once, where it is due or was cancelled; a mark where it was due before; and a checkout with no task of its own there
  assert.deepStrictEqual(drawn(r), {
    R201: { '12-15': ['missing - look'], '12-16': ['linked T1'], '12-17': ['cancelled T16 elsewhere'], '12-18': ['missing - look'], '12-19': ['cancelled T6 cancelled'], '12-20': ['extendedopen T4 look'],
      '12-21': ['byhand T9', 'moved T8 →12-23'], '12-22': ['otherday T8 →12-23 look'], '12-23': ['otherday T8 look'], '12-24': ['cancelled T10 look'], '12-25': ['missing - look'], '12-26': ['hidden -'], '12-27': ['elsewhere T14 look'] },
    R203: { '12-16': ['cancelled T15 elsewhere'], '12-17': ['notemplate -'], '12-27': ['elsewhere T14 →12-27 look'] } });
  assert.deepStrictEqual([r.sums.tasks, r.sums.cancelled], [5, 4], 'each task counted once: a mark of one, and a checkout without one, is none');
  // what a line says of its home: the names its custom fields say, as Mench writes them; one nothing has there is said as the field has it, and is marked
  assert.deepStrictEqual(r.lines.map(l => [l.t, l.parent, l.off, l.bare, l.names]), [['R201', '5658 Elizabeth', undefined, undefined, [{ name: '@CleanA' }, { name: '@Ali' }, { name: '#CADClean' }, { name: '@Nobody', lost: true }, { name: '#InspectIt', lost: true }]], ['R203', '', undefined, true, []]]);
  assert.strictEqual(r.lines[0].days['2026-12-16'][0].task.time, '2026-12-14T23:00:00Z', 'the day it was made is said');
  // needs a look, each reservation once: res2, res4, res5, res8, res10, res12, res13
  assert.strictEqual(r.sums.look, 7); assert.strictEqual(r.sums.checkouts, r.rows.length); assert.strictEqual(r.sums.withTask, 6);

  // a stay that grows: under the same reservation its task moves along, and leaves a mark; under a second one the first task is cancelled, and the second has its own
  const grown = async (b, t) => drawn(await site(L.slice(0, 1), b, t, SEVEN).page({}, { id: 1 }, {})).R201;
  assert.deepStrictEqual(await grown([B(1, 101, '2026-12-20')], [T(1, [1, 101], '2026-12-20', { dues: ['2026-12-17', '2026-12-18', '2026-12-20'] })]), { '12-20': ['linked T1'], '12-17': ['moved T1 →12-20'], '12-18': ['moved T1 →12-20'] });
  for (const [a, c] of [[{ gid: 50 }, { gid: 50 }], [{ guest: 'Ada Lovelace' }, { guest: 'ADA LOVELACE' }]]) assert.deepStrictEqual(await grown([B(1, 101, '2026-12-17', a), B(2, 101, '2026-12-20', { ...c, in: '2026-12-17' })], [T(1, [1, 101], '2026-12-17', CANCELLED), T(2, [2, 101], '2026-12-20')]), { '12-20': ['linked T2'], '12-17': ['cancelled T1 extended'] }, 'the same guest, by their number or by first and last name');
  // one guest cancels and another takes the days: both tasks stand in that day
  assert.deepStrictEqual(await grown([B(1, 101, '2026-12-18', { taken: false }), B(2, 101, '2026-12-18')], [T(1, [1, 101], '2026-12-18', CANCELLED), T(2, [2, 101], '2026-12-18')]), { '12-18': ['linked T2', 'cancelled T1 cancelled'] });
  // why it was cancelled is what the comment on it names, the newest, and else what became of its reservation; how many there were of each is counted
  said = [[1, 'cancelled'], [1, 'another']]; const two = await site(L.slice(0, 1), [B(1, 101, '2026-12-18', { taken: false }), B(2, 101, '2026-12-18'), B(3, 101, '2026-12-19', { taken: false })], [T(1, [1, 101], '2026-12-18', CANCELLED), T(2, [2, 101], '2026-12-18'), T(3, [3, 101], '2026-12-19', CANCELLED)], SEVEN).page({}, { id: 1 }, {});
  assert.deepStrictEqual([drawn(two).R201['12-18'], two.sums.whys], [['linked T2', 'cancelled T1 another'], { another: 1, cancelled: 1 }]); said = [];
  // ... or the task goes on for the other: it is that of the one that stands, and nothing to look at
  assert.deepStrictEqual(await grown([B(1, 101, '2026-12-18', { taken: false }), B(2, 101, '2026-12-18')], [T(1, [1, 2, 101], '2026-12-18')]), { '12-18': ['linked T1'] });
  // nobody needs it any more, and it is still open; a guest who left yesterday, whose cleaning was put off to today; and one that is finished
  assert.deepStrictEqual(await grown([B(1, 101, '2026-12-18', { taken: false }), B(2, 101, '2026-12-14'), B(3, 101, '2026-12-16')], [T(1, [1, 101], '2026-12-18'), T(2, [2, 101], '2026-12-15', { dues: ['2026-12-14', '2026-12-15'] }), T(3, [3, 101], '2026-12-16', { state: 'Finished', closed: true })]),
    { '12-16': ['done T3'], '12-15': ['otherday T2'], '12-18': ['open T1 cancelled look'] });

  // which states need a look is Mench's to say: one taken out from under that choice needs none
  const memory = require('../memory'); looks = LOOKS.filter(k => k !== 'extendedopen'); memory.forget(); const calm = await grown([B(1, 101, '2026-12-18', { taken: false })], [T(1, [1, 101], '2026-12-18')]); looks = LOOKS; memory.forget();
  assert.deepStrictEqual(calm, { '12-18': ['open T1 cancelled'] });

  // a home that is listed twice is one line, whichever of the two a guest is at; a multi-unit has one only where something stands on it itself; one its PMS has turned off says so
  const more = [{ id: 1, handle: 'a', title: 'Suite 10', parent: 'House', template: '', group: '', names: ['@Ali', '#cadclean'], home: 1 }, { id: 2, handle: 'b', title: 'Suite 9', parent: 'House', template: '#CADClean', group: '@CleanA', names: ['#CADClean', '@CleanA'], home: 1 }, { id: 3, handle: 'c', title: 'House', parent: '', template: '#CADClean', group: '@CleanA', home: 3, multi: true },
    { id: 4, handle: 'd', title: 'Suite 2', parent: '', template: '#CADClean', group: '@CleanA', home: 4, off: true }], at = async (b, t = []) => (await site(more, b, t, SEVEN).page({}, { id: 1 }, {}));
  assert.deepStrictEqual((await at([])).lines.map(l => [l.t, l.also, l.names.map(x => x.name).join(' '), l.off]), [['Suite 2', [], '', true], ['Suite 9', ['Suite 10'], '#CADClean @CleanA @Ali', undefined]], 'in the order of their names, numbers as numbers, with what either of the two names, once');
  assert.deepStrictEqual(drawn(await at([B(11, 1, '2026-12-18'), B(12, 3, '2026-12-19')], [T(1, [11, 2], '2026-12-18')])), { 'Suite 2': {}, 'Suite 9 + Suite 10': { '12-18': ['linked T1'] }, House: { '12-19': ['missing - look'] } });

  // one where reservations wait for a home is none: it has a line only while something stands on it
  more.push({ id: 5, handle: 'e', title: 'Waiting 1', parent: '', template: '', group: '', home: 5, waits: true }); assert.deepStrictEqual([(await at([])).lines.map(l => l.t), (await at([B(13, 5, '2026-12-18')])).lines.map(l => [l.t, Object.keys(l.days).length])], [['Suite 2', 'Suite 9'], [['Suite 2', 0], ['Suite 9', 0], ['Waiting 1', 1]]]);

  // later: a checkout beyond the days the sync covers; past: today's, its cleaning time over
  const wide = await deps(SEVEN).page({}, { id: 1 }, { days: 30 });
  assert.strictEqual(wide.rows.find(x => x.b.h === 'res7').state, 'later'); assert.deepStrictEqual(drawn(wide).R201['01-10'], ['later -']);
  const late = await deps('2026-12-16T00:30:00Z').page({}, { id: 1 }, { days: 99 });      // 4:30 pm in Vancouver; 99 is no window: 14
  assert.strictEqual(late.days, 14); assert.strictEqual(late.rows.find(x => x.b.h === 'res12').state, 'past'); assert.deepStrictEqual(drawn(late).R201['12-15'], ['past -']);
  assert.strictEqual(await deps(SEVEN).count({}, { id: 1 }), 7);
  // one day alone, for Today: one that is over, whose cleaning nobody did, and one to come beyond what the sync covers
  const day = async (at, d) => { const r = await deps(at).page({}, { id: 1 }, { day: d }); return [r.today, r.to, asked.from, asked.to, r.rows.map(x => [x.b.h, x.state, x.tasks.map(t => t.hashtag).join()])]; };
  assert.deepStrictEqual(await day('2027-01-05T18:00:00Z', '2026-12-16'), ['2026-12-16', '2026-12-16', '2026-12-15', '2026-12-17', [['res1', 'linked', 'T1']]]); assert.deepStrictEqual((await day('2027-01-05T18:00:00Z', '2026-12-18'))[4].map(x => x[1]), ['past']); assert.deepStrictEqual((await day(SEVEN, '2027-01-10'))[4], [['res7', 'later', '']]);
  // each home by the clock where it stands: Cancun two hours ahead of Vancouver, Los Angeles an hour behind it
  const homes = [['Cancun', 'America/Cancun'], ['Vancouver', undefined], ['LA', 'America/Los_Angeles']].map(([title, zone], i) => ({ id: 201 + i, handle: title, title, parent: '', template: '#CADClean', group: '', home: 201 + i, zone }));
  const stands = async (at, tasks = []) => { const out = homes.flatMap((h, i) => ['2026-12-15', '2026-12-16', '2026-12-28', '2026-12-29'].map((d, j) => B(20 + i * 4 + j, h.id, d)));
    const m = await site(homes, out, tasks, at).page({}, { id: 1 }, {});
    return { rows: Object.fromEntries(homes.map(h => [h.title, m.rows.filter(x => x.l.t === h.title).map(x => x.b.out.slice(8) + ' ' + x.state).join(', ')])), lines: drawn(m) }; };
  assert.deepStrictEqual((await stands('2026-12-15T21:05:00Z')).rows, { Cancun: '15 past, 16 missing, 28 missing', Vancouver: '15 missing, 16 missing, 28 missing', LA: '15 missing, 16 missing, 28 missing' }, 'five past four in Cancun, five past two in Vancouver');
  const next = await stands('2026-12-16T06:30:00Z', [T(1, [20, 201], '2026-12-15')]);
  assert.deepStrictEqual(next.rows, { Cancun: '16 missing, 28 missing, 29 missing', Vancouver: '15 past, 16 missing, 28 missing', LA: '15 past, 16 missing, 28 missing' }, 'the next day has begun in Cancun alone');
  assert.deepStrictEqual(next.lines.Cancun['12-15'], ['linked T1'], 'and its cleaning of the day before stands where it was, with nothing to look at');
  // nothing brought in, and still reading
  const none = make({ q: async () => [], portfolio: { checkoutBook: async () => ({ none: true, listings: [], bookings: [] }) }, tasks: {} });
  assert.deepStrictEqual(await none.page({}, { id: 1 }), { ok: true, none: true }); assert.strictEqual(await none.count({}, { id: 1 }), 0);
  const reading = make({ q: async () => [], portfolio: { checkoutBook: async () => null }, tasks: {} });
  assert.strictEqual((await reading.page({}, { id: 1 })).loading, true); assert.strictEqual(await reading.count({}, { id: 1 }), null);
  console.log('taskmapper: checkouts beside their tasks, and the calendar of the tasks, as they stand');
})().catch(e => { console.error(e); process.exit(1); });
