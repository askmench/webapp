// What homes of a kind earned (apps/5699101.earns.js). Run: node apps/5699101.earns.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { test } = require('node:test');
const earns = require('./5699101.earns');
const day = n => new Date(Date.parse('2026-12-30T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// a home with one stay after the other: `long` nights booked of every ten, since so many nights ago
const home = (id, where, beds, { since = 400, long = 7, night = 100, cur = 'CAD', more = {} } = {}) => ({ l: { id, where, beds, cur, up: 0, ...more }, stays: Array.from({ length: Math.floor(since / 10) }, (_, i) => ({ listing: id, h: 'S' + id + i, a: day(-since + i * 10), z: day(-since + i * 10 + long), b: day(-since + i * 10 - 5), c: '', fare: night * long, cur, ch: '' })) });
const got = (homes, more = {}) => ({ any: true, listings: homes.map(x => x.l), stays: homes.flatMap(x => x.stays), shut: new Map(), closes: [], day: new Map(homes.map(x => [x.l.id, '2026-12-30'])), ...more }), shuts = (...pairs) => pairs.map(([a, b]) => ({ a, b, kind: 'CalendarSync' }));
const three = [home(1, 'Vancouver, BC', 2), home(2, 'Vancouver, British Columbia', 2, { night: 200 }), home(3, 'Vancouver, BC', 2, { night: 150 })];

test('a home by itself: its nights of the last year, what a night cost and what a month came to', () => {
  const [x] = earns.each(got(three)); assert.deepStrictEqual([x.city, x.beds, x.nights, x.rate, x.cur], ['Vancouver', 2, 365, 100, 'CAD']); assert.ok(Math.abs(x.sold / x.nights - 0.7) < 0.01 && Math.abs(x.month - 0.7 * 100 * 365 / 12) < 15, String(x.month));
  assert.strictEqual(earns.each(got([home(1, 'Vancouver, BC', 2, { since: 100 })]))[0].nights, 100, 'one that began this year is counted from its first stay on');
  assert.deepStrictEqual(earns.each(got([home(1, 'Vancouver, BC', 2, { since: 50 }), home(2, 'Vancouver, BC', 2, { more: { multi: true } }), home(3, 'Vancouver, BC', 2, { more: { off: true } }), home(4, '', 2)])), [], 'too new, a building, one that is not looked after, one that is nowhere');
});
test('a home is a whole home, and once: a room in one is none, one that is listed twice is one, and what no guest is shown says nothing', () => {
  const rooms = new Map([[1, ['Entire Home/Apt']], [2, ['Private Room']]]), whole = new Set(['entire home/apt']), some = got(three, { rooms }), ids = list => list.map(x => x.ids);
  assert.deepStrictEqual(ids(earns.each(some, whole)), [[1], [3]], 'one whose room type nobody knows counts'); assert.deepStrictEqual(ids(earns.each(some)), [[1], [2], [3]], 'where nobody said which room types are a whole home, each is one');
  assert.deepStrictEqual(ids(earns.each(got(three, { unlisted: new Set([3]) }))), [[1], [2]]);
  // listed twice: the nights of one are closed in the other, and what both sold is what the home earned
  const half = [home(1, 'Vancouver, BC', 1, { long: 3 }), home(2, 'Vancouver, BC', 1, { long: 4 })]; for (const s of half[1].stays) { s.a = day((Date.parse(s.a) - Date.parse('2026-12-30')) / 864e5 + 3); s.z = day((Date.parse(s.z) - Date.parse('2026-12-30')) / 864e5 + 3); }
  const [one, ...none] = earns.each(got(half, { closes: shuts([1, 2]) })), alone = home(9, 'Vancouver, BC', 1); assert.deepStrictEqual([one.ids, none], [[1, 2], []]); assert.ok(Math.abs(one.month - earns.each(got([alone]))[0].month) < 60, String(one.month)); assert.strictEqual(earns.each(got(half, { closes: shuts([1, 2]), unlisted: new Set([1]) }))[0].month, one.month, 'one of its listings is shown: it counts with all it earned');
  // one home that is offered with three bedrooms and with two: they close one another and nothing else
  const [offered, ...others] = earns.each(got([home(1, 'Vancouver, BC', 2, { long: 3 }), home(2, 'Vancouver, BC', 3, { long: 6 })], { closes: shuts([1, 2], [2, 1]) })); assert.deepStrictEqual([offered.ids, offered.beds, others], [[2, 1], 3, []]);
  // a suite of a house that is let as a whole too, beside another suite: the nights the house took were not for sale
  const suite = home(1, 'Oslo', 2, { long: 3 }), house = home(2, 'Oslo', 6, { long: 3, night: 900 }), beside = home(3, 'Oslo', 1, { long: 3 }); for (const s of house.stays) { s.a = day((Date.parse(s.a) - Date.parse('2026-12-30')) / 864e5 + 5); s.z = day((Date.parse(s.z) - Date.parse('2026-12-30')) / 864e5 + 5); }
  const [a, b, c] = earns.each(got([suite, house, beside], { closes: shuts([2, 1], [1, 2], [2, 3], [3, 2]) })), [by] = earns.each(got([suite])); assert.deepStrictEqual([a.ids, b.ids, c.ids, a.place === b.place], [[1], [2], [3], true]); assert.ok(a.nights < 260 && by.nights === 365 && a.month > by.month * 1.35, a.month + ' ' + by.month);
});
test('two listings of one place are no two homes where it is counted whether there are enough', () => {
  const homes = earns.each(got(three, { closes: shuts([1, 2]) })); assert.deepStrictEqual(homes.map(x => x.ids), [[1, 2], [3]]); assert.deepStrictEqual(earns.like(homes, 'Vancouver', 2), { homes: 2, few: true });
  const parts = earns.each(got([home(1, 'Oslo', 2), home(2, 'Oslo', 1), home(3, 'Oslo', 3), home(4, 'Oslo', 2)], { closes: shuts([1, 2], [1, 3]) })); assert.deepStrictEqual([parts.length, earns.like(parts, 'Oslo', 2)], [4, { homes: 2, few: true }], 'a house and its suites are one place');
});
test('homes that are alike are one line, and too few of them say nothing', () => {
  const homes = earns.each(got([...three, home(4, 'Vancouver, BC', 3, { night: 300 }), home(5, 'Los Angeles, California', 2, { cur: 'USD' })])), two = earns.like(homes, 'vancouver', 2);
  assert.deepStrictEqual([two.homes, two.rate, two.booked, two.cur, two.near], [3, 150, 70, 'CAD', undefined]); assert.ok(two.low < two.middle && two.middle < two.high && two.middle % 50 === 0);
  const next = earns.like(homes, 'Vancouver', 3); assert.deepStrictEqual([next.homes, next.near], [4, true], 'one home with three bedrooms is never told by itself: the ones with a bedroom less stand in');
  assert.deepStrictEqual(earns.like(homes, 'Los Angeles', 2), { homes: 1, few: true }); assert.deepStrictEqual(earns.like(homes, 'Paris', 1), { homes: 0, few: true });
  assert.deepStrictEqual(earns.table(homes).map(x => [x.city, x.beds, x.homes]), [['Vancouver', 2, 3]]);
});
test('it is counted once and kept, again behind whoever asks once a day has passed, and never kept while the bookings are still being read', async () => {
  let asked = 0, still = true, at = 1000; const its = require('../tools/standin').remembers(async () => [], () => at), it = earns({ q: async () => { throw new Error('nothing is asked where Mench has no such list'); }, born: { idOf: async () => 0 }, paces: async () => { asked++; return still ? null : got(three); } }), me = { id: 1 };
  assert.strictEqual(await it.table(me), null); still = false; assert.strictEqual((await it.table(me)).length, 1); await it.like(me, 'Vancouver', 2); assert.strictEqual(asked, 2); at += 25 * 3600000; assert.strictEqual((await it.table(me)).length, 1); await new Promise(r => setTimeout(r, 5)); assert.strictEqual(asked, 3); its.ends();
});
