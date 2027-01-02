// What Payout Monitor shows over its lists (apps/7930782.board.js): what is still to come of a stay on a day, whether that is due, and overdue; how the stays of some days add up, and how that went. Run: node apps/7930782.board.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), B = require('./7930782.board'), M = require('./7930782.match'), rules = require('./7949897.rules');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
const T = 20000, rule = (h, does, when = [['nights', '>=', 1]]) => M.ruleOf({ id: h, h, title: h, about: '', odd: [], when: when.map(([key, op, n]) => ({ key, op, n })), does: Object.entries(does).map(([key, to]) => (to === true ? { key } : { key, to })) });
const RULES = [rule('Air', { 'ch airbnb': true, bank: true, in: 1, arrives: 9 }, [['nights', '<', 28]]), rule('AirLong', { 'ch airbnb': true, bank: true, in: 1, every: 30, arrives: 9 }, [['nights', '>=', 28]]), rule('Book', { 'ch bookingcom': true, bank: true, stripe: true, out: 1, arrives: 14, less: 20 }), rule('Direct', { 'ch manual': true, bank: true, stripe: true, booked: 0 })];
const NAMES = { airbnb: 'Airbnb', bookingcom: 'Booking.com', hopper: 'hopper', manual: 'Manual' }, HOMES = [{ id: 1, h: 'Loft', t: 'Loft' }, { id: 2, h: 'Shed', t: 'Shed' }, { id: 3, h: 'Barn', t: 'Barn 10' }];
let id = 0; const stay = (ch, a, nights, due, more = {}) => { const s = { id: ++id, h: 'S' + id, ch, name: NAMES[ch], status: 'Confirmed', on: 1, a: T + a, z: T + a + nights, b: T + a - 20, nights, cur: 'CAD', due, fee: 0, paid: 0, back: 0, is: 'open', state: null, ...more }; return { ...s, l: HOMES[s.on - 1], terms: M.termsFor(s, RULES, rules.holds) }; };
const owes = (s, day = T) => { const o = B.owed(s, day); return o && [o.cents, o.late, o.age]; }, comes = (s, day = T, from = 1) => { const o = B.stands(s, day, from); return o && [o.cents, o.later, o.by - T, o.next - T, o.late]; }, look = (stays, more = {}) => B.overview(stays, { today: T, days: 90, ...more }), RATES = { CAD: .75, USD: 1 };

test('nothing is owed before its channel sends the money, all of it from then on, and it is overdue once the last day of the rule has passed', () => {
  const air = stay('airbnb', -5, 3, 50000); assert.deepStrictEqual([owes(air, T - 5), owes(air, T - 4), owes(air, T + 5), owes(air, T + 6)], [null, [50000, null, 1], [50000, null, 10], [50000, 1, 11]]);
  const book = stay('bookingcom', -5, 3, 40000); assert.deepStrictEqual([owes(book, T - 2), owes(book, T - 1), owes(book, T + 14)], [null, [40000, null, 4], [40000, 1, 19]], 'paid after check-out');
  assert.deepStrictEqual([owes(stay('hopper', 1, 2, 9000)), owes(stay('hopper', -300, 2, 9000))], [null, [9000, null, 300]], 'no rule says when: owed since check-in, and never overdue');
});
test('what is not due yet is still to come: nothing of it is due, and it says by when it should be there. From how many days past that on it is overdue, a rule says, and where none does nothing is', () => {
  const air = stay('airbnb', 5, 3, 50000), late = stay('airbnb', -13, 3, 50000); assert.deepStrictEqual([comes(air), comes(air, T + 6)], [[0, 50000, 15, 15, null], [50000, 0, 15, 15, null]]);
  assert.deepStrictEqual([1, 3, 4, null].map(from => comes(late, T, from)[4]), [3, 3, null, null], 'its last day was three days ago');
});
test('a rule that counts from the booking has it due from that day on, with the stay still ahead', () => {
  const s = stay('manual', 40, 3, 60000), { board: b, its, before, today } = look([s, stay('manual', 60, 2, 30000, { paid: 30000 })]); assert.deepStrictEqual([comes(s), comes(s, T + 20), comes(s, T + 21), comes(s, T + 19)], [[60000, 0, 20, 20, null], [60000, 0, 20, 20, null], [60000, 0, 20, 20, 1], [0, 60000, 20, 20, null]].map((x, i) => (i ? x : [0, 60000, 20, 20, null])), 'booked twenty days before check-in');
  const now = stay('manual', 10, 3, 60000), x = look([now]); assert.deepStrictEqual([x.board.when.late, x.board.ages[0], B.some(x, 'ahead').length, B.some(x, '0-15').length], [{ n: 1, sum: 60000, own: [{ cur: 'CAD', cents: 60000 }] }, { ahead: true, n: 1, sum: 60000, late: 60000 }, 1, 0], 'overdue for ten days, and not begun yet');
  assert.deepStrictEqual([b.paid, its.length, before.length, today], [{ n: 1, ahead: 1 }, 1, 0, T]);
});
test('what its PMS has on file or what came into an account is taken off, whichever says more; what was given back is not paid', () => {
  assert.deepStrictEqual([owes(stay('airbnb', -30, 3, 50000, { paid: 50000 })), owes(stay('airbnb', -30, 3, 50000, { paid: 49999 })), owes(stay('airbnb', -30, 3, 50000, { paid: 25000 })), owes(stay('airbnb', -30, 3, 50000, { paid: 50000, back: 20000 }))], [null, null, [25000, 20, 30], [20000, 20, 30]], 'a cent is not missing');
  assert.deepStrictEqual([owes(stay('airbnb', -30, 3, 50000, { paid: 10000, state: { state: 'part', got: 30000 } })), owes(stay('airbnb', -30, 3, 50000, { is: 'done' })), owes(stay('airbnb', -30, 3, 50000, { off: true }))], [[20000, 20, 30], null, null], 'one that is reconciled or settled owes nothing, and neither does one that was called off'); assert.deepStrictEqual(owes(stay('airbnb', -30, 3, 50000, { off: true, still: 'StillOwed' })), [50000, 20, 30], 'but for what a rule says is still paid for it');
});
test('what its channel may keep for itself is not missing once the rest came, and is part of it while nothing did', () => {
  const book = more => stay('bookingcom', -40, 3, 100000, { fee: 15000, ...more }); assert.deepStrictEqual([owes(book({ paid: 85000 })), owes(book({ paid: 84990 })), owes(book({ paid: 50000 })), owes(book())], [null, [15010, 22, 40], [50000, 22, 40], [100000, 22, 40]]);
  assert.deepStrictEqual(owes(stay('bookingcom', -40, 3, 100000, { fee: 30000, paid: 70000 })), [30000, 22, 40], 'more than its rule lets it keep');
});
test('a stay that is paid month by month owes the months that were sent, and each is overdue by itself', () => {
  const long = more => stay('airbnb', -65, 90, 900000, more); assert.deepStrictEqual([owes(long(), T - 64), owes(long(), T - 35), owes(long(), T - 34), owes(long()), owes(long(), T + 400)], [[300000, null, 1], [300000, 20, 30], [600000, 21, 31], [900000, 55, 65], [900000, 455, 465]]);
  assert.deepStrictEqual([owes(long({ paid: 600000 }), T - 5), owes(long({ paid: 600000 })), owes(long({ paid: 300000 }))], [null, [300000, null, 65], [600000, 25, 65]], 'the third was sent four days ago, and the second should have come long since');
  assert.deepStrictEqual([comes(long({ paid: 300000 }), T - 5), comes(long({ paid: 600000 }), T - 5)], [[300000, 300000, -25, 5, 20], [0, 300000, 5, 5, null]], 'what is due, and what is to come after it');
});
test('from the day on that a rule names, nothing is to come of a stay it is for, and until then it is as any other; one that is paid is paid all the same', () => {
  const NONE = [rule('NoHome', { waits: true, never: true, out: 1 }, [])], of = s => ({ ...s, waits: true, never: M.neverOf({ ...s, waits: true }, NONE, rules.holds) }), s = of(stay('bookingcom', -30, 3, 50000)); assert.deepStrictEqual(s.never, { rule: 'NoHome', from: T - 26 }); assert.deepStrictEqual([comes(s, T - 27), comes(s, T - 26), comes(s), B.never(s, T - 27), B.never(s, T)], [[0, 50000, -12, -12, null], null, null, false, true]);
  const paid = of(stay('bookingcom', -30, 3, 50000, { paid: 50000 })), part = of(stay('bookingcom', -40, 3, 40000, { paid: 10000 })), seen = look([s, paid, part, stay('bookingcom', -50, 3, 9000)]), b = seen.board; assert.deepStrictEqual([b.none, b.paid.n, b.n, b.homes, b.of, B.some(seen, 'never').map(o => o.cents)], [[{ rule: 'NoHome', n: 2, sum: 80000, own: [{ cur: 'CAD', cents: 80000 }] }], 1, 1, 1, 1, [50000, 30000]]);
  assert.deepStrictEqual(B.course([T - 27, T - 26], [s], { then: s => s, on: () => true, rate: () => 1 }).map(x => x.later), [50000, 0], 'how it went says it from that day on');
  const first = more => M.neverOf({ ...stay('airbnb', -30, 3, 1), waits: false }, [rule('Long', { 'ch airbnb': true, never: true, out: 5 }, []), rule('Short', { 'ch airbnb': true, never: true, in: 2 }, [['nights', '<', 4]]), rule('Any', { never: true }, []), ...more], rules.holds); assert.deepStrictEqual([first([]), first([rule('Now', { 'ch airbnb': true, never: true }, [])])], [{ rule: 'Short', from: T - 28 }, { rule: 'Now', from: T - 50 }], 'the first of several; one that names no day holds from the booking, and one that names nothing it is for holds for none');
});
test('the days since check-in are drawn in so many parts at the most', () => {
  const said = (a, z) => B.columns(a, z, 6).map(x => x.from + '-' + x.to).join(' '); assert.deepStrictEqual([said(0, 89), said(0, 29), said(78, 167), said(0, 2), said(4, 4)], ['0-15 16-30 31-45 46-60 61-75 76-89', '0-5 6-10 11-15 16-20 21-25 26-29', '78-93 94-108 109-123 124-138 139-153 154-167', '0-1 2-2', '4-4']);
  assert.deepStrictEqual([B.columns(0, 729, 6).length, B.columns(0, 729, 4).length], [6, 4]);
});
test('up to the day somebody wrote down that it comes by, a payout that would be overdue waits; it is overdue again the day after, and one that is not overdue yet is as it was', () => {
  const s = stay('airbnb', -30, 3, 50000, { wait: T + 2 }), early = stay('airbnb', -3, 2, 20000, { wait: T + 2 }), as = day => { const o = B.stands(s, day); return [o.late, o.wait]; }; assert.deepStrictEqual([as(T), as(T + 2), as(T + 3)], [[null, T + 2], [null, T + 2], [23, undefined]]); assert.deepStrictEqual([B.stands(early, T).late, B.stands(early, T).wait], [null, undefined]);
  const x = look([s, early, stay('airbnb', -31, 3, 7000)]), w = x.board.when; assert.deepStrictEqual([w.late.sum, w.wait.sum, w.now.sum, x.board.sum, x.board.late.n], [7000, 50000, 20000, 77000, 1]); assert.deepStrictEqual(['late', 'wait', 'now', 'due'].map(k => B.some(x, k).length), [1, 1, 1, 3]);
});
test('the stays of the last days and the ones ahead are added up: all that is still to come, what of it is overdue, due and not due yet, by listing, by channel and by days; what began before them is said beside', () => {
  const stays = [stay('airbnb', -30, 3, 50000), stay('airbnb', -3, 2, 20000), stay('bookingcom', -40, 2, 30000, { on: 2 }), stay('airbnb', -50, 2, 90000, { on: 3, paid: 90000 }), stay('airbnb', -200, 2, 70000), stay('airbnb', 5, 2, 10000)], seen = look(stays), b = seen.board, cad = cents => [{ cur: 'CAD', cents }];
  assert.deepStrictEqual([b.from, b.to, b.cur, b.sum, b.own, b.n, b.late, b.homes, b.of], [T - 89, 0, 'CAD', 100000, cad(100000), 3, { n: 2, sum: 80000 }, 2, 3]); assert.deepStrictEqual(b.listings.map(x => [x.h, x.n, x.late, x.sum]), [['Loft', 2, 1, 70000], ['Shed', 1, 1, 30000]]);
  assert.deepStrictEqual([b.left, b.when, b.paid], [{ n: 4, sum: 110000, own: cad(110000) }, { late: { n: 2, sum: 80000, own: cad(80000) }, wait: { n: 0, sum: 0, own: [] }, now: { n: 1, sum: 20000, own: cad(20000) }, later: { n: 1, sum: 10000, own: cad(10000) } }, { n: 1, ahead: 0 }]);
  assert.deepStrictEqual(b.ages.map(x => [x.n, x.sum, x.late]), [[1, 20000, 0], [1, 50000, 50000], [1, 30000, 30000], [0, 0, 0], [0, 0, 0], [0, 0, 0]]); assert.deepStrictEqual(b.soon.map(x => [x.from, x.to, x.sum]), [[1, 15, 10000], [16, 30, 0], [31, 45, 0], [46, 60, 0], [61, 75, 0], [76, 90, 0], [91, undefined, 0]]);
  assert.deepStrictEqual(b.channels, [{ name: 'Airbnb', n: 3, sum: 80000 }, { name: 'Booking.com', n: 1, sum: 30000 }]); assert.deepStrictEqual([b.before, b.lacks], [{ n: 1, sum: 70000, from: T - 200, to: T - 90 }, []]);
  const of = which => B.some(seen, which).map(o => o.s.due); assert.deepStrictEqual(['', 'due', 'late', 'now', 'later', 'before', '@loft', '31-45', '46-60', 'in-1-15', 'in-91', 'ahead'].map(of), [[50000, 20000, 30000, 10000], [50000, 20000, 30000], [50000, 30000], [20000], [10000], [70000], [50000, 20000], [30000], [], [10000], [], []]); assert.deepStrictEqual(['late@Loft', 'now@Loft', 'later@Loft', 'late@Shed'].map(of), [[50000], [20000], [10000], [30000]], 'what of one listing stands so');
});
test('each part of what is to come has the day it should be there by, which is what a week of Cash Flow is made of, and a press on that week lists the ones of its days', () => {
  const day = (s, t = T) => B.pieces(s, t, 1).map(p => [p.cents, p.day - T, p.late]), air = stay('airbnb', -5, 3, 50000), late = stay('airbnb', -13, 3, 30000), waits = stay('airbnb', -13, 3, 20000, { wait: T + 4 }), ahead = stay('airbnb', 5, 3, 10000), part = stay('airbnb', -40, 90, 90000, { paid: 30000 }), long = stay('airbnb', 2, 120, 80001);
  assert.deepStrictEqual([day(air), day(late), day(waits), day(ahead), day(stay('manual', -40, 2, 5000)), day(stay('airbnb', -5, 3, 50000, { paid: 50000 }))], [[[50000, 5, false]], [[30000, 0, true]], [[20000, 4, false]], [[10000, 15, false]], [[5000, 0, true]], []], 'what is overdue has no day but this one, and what somebody named a day for has that one');
  assert.deepStrictEqual([day(part), day(long)], [[[30000, 0, false], [30000, 30, false]], [[20000, 12, false], [20000, 42, false], [20000, 72, false], [20000, 102, false], [1, 132, false]].slice(0, 5)], 'of a long stay each part has a day of its own');
  const seen = look([air, late, waits, ahead, part]), on = which => B.some(seen, which).map(o => [o.s.due, o.cents, o.later, o.by - T]); assert.deepStrictEqual([on('on-0-6'), on('on-7-20'), on('on-28-34'), on('on-90-96')], [[[50000, 50000, 0, 5], [20000, 20000, 0, 4], [90000, 30000, 0, 0]], [[10000, 0, 10000, 15]], [[90000, 0, 30000, 30]], []], 'what is overdue is in none of them');
});
test('how it went: each day has what was due at its end by what was known then, what of it was overdue, and what was not due yet', () => {
  const stays = [stay('airbnb', -12, 3, 50000), stay('airbnb', 1, 2, 10000), stay('airbnb', -300, 2, 7000)], paid = T - 1, then = (s, day) => (s.due === 50000 && day >= paid ? { ...s, paid: 30000 } : s.due === 7000 ? null : s);
  assert.deepStrictEqual(B.course([T - 12, T - 11, T - 2, T - 1, T, T + 2], stays, { then, on: s => s.a > T - 90, rate: () => 1 }), [{ day: T - 12, n: 0, sum: 0, late: 0, later: 60000 }, { day: T - 11, n: 1, sum: 50000, late: 0, later: 10000 }, { day: T - 2, n: 1, sum: 50000, late: 0, later: 10000 },
    { day: T - 1, n: 1, sum: 20000, late: 20000, later: 10000 }, { day: T, n: 1, sum: 20000, late: 20000, later: 10000 }, { day: T + 2, n: 2, sum: 30000, late: 20000, later: 0 }]);
});
test('other days are chosen by their number, by their dates, or all of them; what began before a first day is not looked at; and of the older ones only what began since another is told of', () => {
  const stays = [-3, -20, -80, -200, -400].map((a, i) => stay('airbnb', a, 2, 1000 * (i + 1))), n = more => { const b = look(stays, more).board; return [b.from - T, b.to && b.to - T, b.n, b.before.n]; };
  assert.deepStrictEqual([n({ days: 30 }), n({ days: 'all' }), n({ from: T - 100, to: T - 10 }), n({ from: T - 100, to: T + 50 }), n({ days: 'all', since: T - 210 }), n({ since: T - 210 })], [[-29, 0, 2, 3], [-400, 0, 5, 0], [-100, -10, 2, 2], [-100, 50, 3, 2], [-200, 0, 4, 0], [-89, 0, 3, 1]]);
  const b = look(stays, { old: T - 210 }).board; assert.deepStrictEqual([b.n, b.before, look(stays, { old: T - 50 }).board.before.n, n({ days: 'all', old: T - 210 })], [3, { n: 1, sum: 4000, from: T - 210, to: T - 90 }, 0, [-400, 0, 5, 0]], 'whoever chooses all of them has all of them');
});
test('sums in several currencies are added up in the one most of it is in, and one nobody knows the rate of is named', () => {
  const stays = [stay('airbnb', -30, 3, 80000), stay('airbnb', -30, 3, 30000, { on: 2, cur: 'USD' }), stay('airbnb', -30, 3, 500, { on: 3, cur: 'XYZ' })], b = look(stays, { worth: c => RATES[c] || 0 }).board;
  assert.deepStrictEqual([b.cur, b.sum, b.own, b.lacks], ['CAD', 120000, [{ cur: 'CAD', cents: 80000 }, { cur: 'USD', cents: 30000 }, { cur: 'XYZ', cents: 500 }], ['XYZ']]); assert.deepStrictEqual(b.listings.map(x => [x.h, x.sum, x.own[0].cur]), [['Loft', 80000, 'CAD'], ['Shed', 40000, 'USD'], ['Barn', 0, 'XYZ']]);
  assert.strictEqual(look(stays.slice(1, 2), { worth: () => 0 }).board.sum, 30000, 'one currency needs no rate'); assert.strictEqual(look([stay('airbnb', -30, 3, 80000, { paid: 80000 })]).board.cur, 'CAD', 'nothing is owed in the currency the stays are in');
});
test('a tag and a channel narrow all of it, and each still says what the other would leave', () => {
  const tags = new Map([[1, ['Downtown', 'Crew A']], [2, ['Crew A']], [3, []]]), stays = [stay('airbnb', -30, 3, 50000), stay('bookingcom', -40, 2, 30000, { on: 2 }), stay('airbnb', -20, 2, 9000, { on: 3 })], of = more => look(stays, { tagsOf: s => tags.get(s.on), ...more }).board;
  const b = of({ tag: 'crew a' }); assert.deepStrictEqual([b.n, b.sum, b.channels.map(x => x.n), b.tags], [2, 80000, [1, 1], [{ name: 'Crew A', n: 2 }, { name: 'Downtown', n: 1 }]]);
  const c = of({ by: 'Airbnb' }); assert.deepStrictEqual([c.n, c.sum, c.channels.map(x => [x.name, x.n]), c.tags], [2, 59000, [['Airbnb', 2], ['Booking.com', 1]], [{ name: 'Crew A', n: 1 }, { name: 'Downtown', n: 1 }]]);
  const none = of({ by: 'Vrbo', tag: 'Beach' }); assert.deepStrictEqual([none.n, none.channels, none.tags.map(t => t.name)], [0, [{ name: 'Vrbo', n: 0, sum: 0 }], ['Beach']], 'what is chosen stays to be seen where nothing is left of it');
});
test('of many listings the first of each order are told, and how many there are', () => {
  const stays = [stay('airbnb', -30, 1, 100), stay('airbnb', -28, 1, 100), stay('airbnb', -26, 1, 100), stay('airbnb', -30, 1, 90000, { on: 2 }), stay('airbnb', -30, 1, 400, { on: 3 })], b = look(stays, { most: 1 }).board; assert.deepStrictEqual([b.homes, b.listings.map(x => x.h), b.many], [3, ['Shed', 'Loft'], [1]]);
  const all = look(stays).board; assert.deepStrictEqual([all.listings.map(x => x.h), all.many.map(i => all.listings[i].h)], [['Shed', 'Barn', 'Loft'], ['Loft', 'Shed', 'Barn']]);
});
if (!process.exitCode) console.log('payout board: ' + passed + ' tests passed');
