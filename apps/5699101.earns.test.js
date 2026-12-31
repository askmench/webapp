// What homes of a kind earned (apps/5699101.earns.js). Run: node apps/5699101.earns.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { test } = require('node:test');
const earns = require('./5699101.earns');
const day = n => new Date(Date.parse('2026-12-30T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// a home with one stay after the other: `long` nights booked of every ten, since so many nights ago
const home = (id, where, beds, { since = 400, long = 7, night = 100, cur = 'CAD', more = {} } = {}) => ({ l: { id, where, beds, cur, up: 0, ...more }, stays: Array.from({ length: Math.floor(since / 10) }, (_, i) => ({ listing: id, h: 'S' + id + i, a: day(-since + i * 10), z: day(-since + i * 10 + long), b: day(-since + i * 10 - 5), c: '', fare: night * long, cur, ch: '' })) });
const got = homes => ({ any: true, listings: homes.map(x => x.l), stays: homes.flatMap(x => x.stays), shut: new Map(), closes: [], day: new Map(homes.map(x => [x.l.id, '2026-12-30'])) });
const three = [home(1, 'Vancouver, BC', 2), home(2, 'Vancouver, British Columbia', 2, { night: 200 }), home(3, 'Vancouver, BC', 2, { night: 150 })];

test('a home by itself: its nights of the last year, what a night cost and what a month came to', () => {
  const [x] = earns.each(got(three)); assert.deepStrictEqual([x.city, x.beds, x.nights, x.rate, x.cur], ['Vancouver', 2, 365, 100, 'CAD']); assert.ok(Math.abs(x.sold / x.nights - 0.7) < 0.01 && Math.abs(x.month - 0.7 * 100 * 365 / 12) < 15, String(x.month));
  assert.strictEqual(earns.each(got([home(1, 'Vancouver, BC', 2, { since: 100 })]))[0].nights, 100, 'one that began this year is counted from its first stay on');
  assert.deepStrictEqual(earns.each(got([home(1, 'Vancouver, BC', 2, { since: 50 }), home(2, 'Vancouver, BC', 2, { more: { multi: true } }), home(3, 'Vancouver, BC', 2, { more: { off: true } }), home(4, '', 2)])), [], 'too new, a building, one that is not looked after, one that is nowhere');
});
test('homes that are alike are one line, and too few of them say nothing', () => {
  const homes = earns.each(got([...three, home(4, 'Vancouver, BC', 3, { night: 300 }), home(5, 'Los Angeles, California', 2, { cur: 'USD' })])), two = earns.like(homes, 'vancouver', 2);
  assert.deepStrictEqual([two.homes, two.rate, two.booked, two.cur, two.near], [3, 150, 70, 'CAD', undefined]); assert.ok(two.low < two.middle && two.middle < two.high && two.middle % 50 === 0);
  const next = earns.like(homes, 'Vancouver', 3); assert.deepStrictEqual([next.homes, next.near], [4, true], 'one home with three bedrooms is never told by itself: the ones with a bedroom less stand in');
  assert.deepStrictEqual(earns.like(homes, 'Los Angeles', 2), { homes: 1, few: true }); assert.deepStrictEqual(earns.like(homes, 'Paris', 1), { homes: 0, few: true });
  assert.deepStrictEqual(earns.table(homes).map(x => [x.city, x.beds, x.homes]), [['Vancouver', 2, 3]]);
});
test('it is counted once in a while, and never while the bookings are still being read', async () => {
  let asked = 0, still = true, at = 0; const it = earns({ paces: async () => { asked++; return still ? null : got(three); }, now: () => at }), me = { id: 1 };
  assert.strictEqual(await it.table(me), null); still = false; assert.strictEqual((await it.table(me)).length, 1); await it.like(me, 'Vancouver', 2); assert.strictEqual(asked, 2); at += 7 * 3600000; await it.table(me); assert.strictEqual(asked, 3);
});
