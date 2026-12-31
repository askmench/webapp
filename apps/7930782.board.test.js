// What Payout Monitor shows over its lists (apps/7930782.board.js): what is owed of a stay on a day, when it is overdue, and how the stays of some days add up. Run: node apps/7930782.board.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), B = require('./7930782.board'), M = require('./7930782.match'), rules = require('./7949897.rules');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
const T = 20000, rule = (h, does, when = [['nights', '>=', 1]]) => M.ruleOf({ id: h, h, title: h, about: '', odd: [], when: when.map(([key, op, n]) => ({ key, op, n })), does: Object.entries(does).map(([key, to]) => (to === true ? { key } : { key, to })) });
const RULES = [rule('Air', { 'ch airbnb': true, bank: true, in: 1, arrives: 9 }, [['nights', '<', 28]]), rule('AirLong', { 'ch airbnb': true, bank: true, in: 1, every: 30, arrives: 9 }, [['nights', '>=', 28]]), rule('Book', { 'ch bookingcom': true, bank: true, stripe: true, out: 1, arrives: 14, less: 20 })];
const NAMES = { airbnb: 'Airbnb', bookingcom: 'Booking.com', hopper: 'hopper' }, HOMES = [{ id: 1, h: 'Loft', t: 'Loft' }, { id: 2, h: 'Shed', t: 'Shed' }, { id: 3, h: 'Barn', t: 'Barn 10' }];
let id = 0; const stay = (ch, a, nights, due, more = {}) => { const s = { id: ++id, h: 'S' + id, ch, name: NAMES[ch], on: 1, a: T + a, z: T + a + nights, b: T + a - 20, nights, cur: 'CAD', due, fee: 0, paid: 0, back: 0, is: 'open', state: null, ...more }; return { ...s, l: HOMES[s.on - 1], terms: M.termsFor(s, RULES, rules.holds) }; };
const owes = (s, day = T) => { const o = B.owed(s, day); return o && [o.cents, o.late, o.age]; }, look = (stays, more = {}) => B.overview(stays, { today: T, days: 90, ...more }), RATES = { CAD: .75, USD: 1 };

test('nothing is owed before its channel sends the money, all of it from then on, and it is overdue once the last day of the rule has passed', () => {
  const air = stay('airbnb', -5, 3, 50000); assert.deepStrictEqual([owes(air, T - 5), owes(air, T - 4), owes(air, T + 5), owes(air, T + 6)], [null, [50000, 0, 1], [50000, 0, 10], [50000, 1, 11]]);
  const book = stay('bookingcom', -5, 3, 40000); assert.deepStrictEqual([owes(book, T - 2), owes(book, T - 1), owes(book, T + 14)], [null, [40000, 0, 4], [40000, 1, 19]], 'paid after check-out');
  assert.deepStrictEqual([owes(stay('hopper', 1, 2, 9000)), owes(stay('hopper', -300, 2, 9000))], [null, [9000, 0, 300]], 'no rule says when: owed since check-in, and never overdue');
});
test('what its PMS has on file or what came into an account is taken off, whichever says more; what was given back is not paid', () => {
  assert.deepStrictEqual([owes(stay('airbnb', -30, 3, 50000, { paid: 50000 })), owes(stay('airbnb', -30, 3, 50000, { paid: 49999 })), owes(stay('airbnb', -30, 3, 50000, { paid: 25000 })), owes(stay('airbnb', -30, 3, 50000, { paid: 50000, back: 20000 }))], [null, null, [25000, 20, 30], [20000, 20, 30]], 'a cent is not missing');
  assert.deepStrictEqual([owes(stay('airbnb', -30, 3, 50000, { paid: 10000, state: { state: 'part', got: 30000 } })), owes(stay('airbnb', -30, 3, 50000, { is: 'done' })), owes(stay('airbnb', -30, 3, 50000, { off: true }))], [[20000, 20, 30], null, null], 'one that is reconciled or settled owes nothing, and neither does one that was called off');
});
test('what its channel may keep for itself is not missing once the rest came, and is part of it while nothing did', () => {
  const book = more => stay('bookingcom', -40, 3, 100000, { fee: 15000, ...more }); assert.deepStrictEqual([owes(book({ paid: 85000 })), owes(book({ paid: 84990 })), owes(book({ paid: 50000 })), owes(book())], [null, [15010, 22, 40], [50000, 22, 40], [100000, 22, 40]]);
  assert.deepStrictEqual(owes(stay('bookingcom', -40, 3, 100000, { fee: 30000, paid: 70000 })), [30000, 22, 40], 'more than its rule lets it keep');
});
test('a stay that is paid month by month owes the months that were sent, and each is overdue by itself', () => {
  const long = more => stay('airbnb', -65, 90, 900000, more); assert.deepStrictEqual([owes(long(), T - 64), owes(long(), T - 35), owes(long(), T - 34), owes(long()), owes(long(), T + 400)], [[300000, 0, 1], [300000, 20, 30], [600000, 21, 31], [900000, 55, 65], [900000, 455, 465]]);
  assert.deepStrictEqual([owes(long({ paid: 600000 }), T - 5), owes(long({ paid: 600000 })), owes(long({ paid: 300000 }))], [null, [300000, 0, 65], [600000, 25, 65]], 'the third was sent four days ago, and the second should have come long since');
});
test('the days since check-in are drawn in six parts at the most', () => {
  const said = (a, z) => B.columns(a, z).map(x => x.from + '-' + x.to).join(' '); assert.deepStrictEqual([said(0, 89), said(0, 29), said(78, 167), said(0, 2), said(4, 4)], ['0-15 16-30 31-45 46-60 61-75 76-89', '0-5 6-10 11-15 16-20 21-25 26-29', '78-93 94-108 109-123 124-138 139-153 154-167', '0-1 2-2', '4-4']);
  assert.ok(B.columns(0, 729).length === 6);
});
test('the stays of the last days are added up: all of it, what is overdue, by listing, by channel and by age; what began before them is said beside', () => {
  const stays = [stay('airbnb', -30, 3, 50000), stay('airbnb', -3, 2, 20000), stay('bookingcom', -40, 2, 30000, { on: 2 }), stay('airbnb', -50, 2, 90000, { on: 3, paid: 90000 }), stay('airbnb', -200, 2, 70000), stay('airbnb', 5, 2, 10000)], { board: b, its, before } = look(stays);
  assert.deepStrictEqual([b.from, b.to, b.cur, b.sum, b.own, b.n, b.late, b.homes, b.of], [T - 89, T, 'CAD', 100000, [{ cur: 'CAD', cents: 100000 }], 3, { n: 2, sum: 80000 }, 2, 3]); assert.deepStrictEqual(b.listings.map(x => [x.h, x.n, x.late, x.sum]), [['Loft', 2, 1, 70000], ['Shed', 1, 1, 30000]]);
  assert.deepStrictEqual(b.ages.map(x => [x.n, x.sum, x.late]), [[1, 20000, 0], [1, 50000, 50000], [1, 30000, 30000], [0, 0, 0], [0, 0, 0], [0, 0, 0]]); assert.deepStrictEqual(b.channels, [{ name: 'Airbnb', n: 2, sum: 70000 }, { name: 'Booking.com', n: 1, sum: 30000 }]); assert.deepStrictEqual([b.before, b.lacks], [{ n: 1, sum: 70000, from: T - 200, to: T - 90 }, []]);
  const of = which => B.some({ its, before }, which).map(o => o.s.due); assert.deepStrictEqual([of(''), of('late'), of('before'), of('@loft'), of('31-45'), of('46-60')], [[50000, 20000, 30000], [50000, 30000], [70000], [50000, 20000], [30000], []]);
});
test('other days are chosen by their number, by their dates, or all of them; what began before a first day is not looked at; and of the older ones only what began since another is told of', () => {
  const stays = [-3, -20, -80, -200, -400].map((a, i) => stay('airbnb', a, 2, 1000 * (i + 1))), n = more => { const b = look(stays, more).board; return [b.from - T, b.to - T, b.n, b.before.n]; };
  assert.deepStrictEqual([n({ days: 30 }), n({ days: 'all' }), n({ from: T - 100, to: T - 10 }), n({ from: T - 100, to: T + 50 }), n({ days: 'all', since: T - 210 }), n({ since: T - 210 })], [[-29, 0, 2, 3], [-400, 0, 5, 0], [-100, -10, 2, 2], [-100, 0, 3, 2], [-200, 0, 4, 0], [-89, 0, 3, 1]]);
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
