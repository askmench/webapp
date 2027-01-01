// App 3900252 on mench.com: Reviews. How guests feel about their stays, added up (apps/3900252.sentiment.js).
// Run: node apps/3900252.sentiment.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), SE = require('./3900252.sentiment');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e.message); process.exitCode = 1; } };
const at = day => Date.parse(day + 'T20:00:00Z'), rev = (value, day, sub = {}, more = {}) => ({ value, sub, at: at(day), wrote: at(day), ...more });

test('a review counts from the day it was received, and one that came in years late from the day it was written', () => {
  const w = at('2026-12-01');
  assert.strictEqual(SE.received(w, at('2026-12-14')), at('2026-12-14'), 'Airbnb hands it on up to two weeks later');
  assert.strictEqual(SE.received(w, 0), w, 'its PMS did not say'); assert.strictEqual(SE.received(0, w), w);
  assert.strictEqual(SE.received(at('2024-03-01'), at('2026-12-14')), at('2024-03-01'), 'it came in with a listing connected later');
  assert.strictEqual(SE.received(w, at('2026-11-01')), w, 'a clock that says it came before it was written is not believed');
});
test('what counts is the latest so many or some days, and beside it stands the same stretch before', () => {
  const all = [9, 8, 7, 6, 5].map((v, i) => rev(v, '2026-12-' + (28 - i * 7).toString().padStart(2, '0'))).filter(x => !Number.isNaN(x.at)), of = s => [s.on.map(x => x.value), s.before.map(x => x.value)];
  assert.deepStrictEqual(of(SE.split(all, { size: 2 })), [[9, 8], [7, 6]]);
  assert.deepStrictEqual(of(SE.split(all, { from: new Date('2026-12-15T00:00:00Z'), to: null }, Date.parse('2026-12-29T00:00:00Z'))), [[9, 8], [7, 6]], 'fourteen days, and the fourteen before them: what is in neither is in neither');
  assert.deepStrictEqual(of(SE.split(all, { from: null, to: null })), [all.map(x => x.value), []], 'everything has nothing before it');
  assert.deepStrictEqual([SE.says(4, 10), SE.says(5, 10), SE.says(0, 0)], [false, true, false], 'a few reviews before say too little');
});
test('each category has its average, how many gave one, what it was before, and who asks for it; the best stands first', () => {
  const on = [rev(8, '2026-12-20', { Cleanliness: 10, Accuracy: 9 }, { site: 'Airbnb' }), rev(6, '2026-12-19', { Cleanliness: 5, Staff: 9.5 }, { site: 'Booking.com' }), rev(9, '2026-12-18')], before = [rev(8, '2026-12-01', { Cleanliness: 9 }, { site: 'Airbnb' })];
  assert.deepStrictEqual(SE.categories(on, before), [{ key: 'Staff', n: 1, rating: 9.5, was: null, sites: ['Booking.com'] }, { key: 'Accuracy', n: 1, rating: 9, was: null, sites: ['Airbnb'] }, { key: 'Cleanliness', n: 2, rating: 7.5, was: 9, sites: ['Airbnb', 'Booking.com'] }]);
  assert.deepStrictEqual(SE.categories([rev(9, '2026-12-18')]), [], 'none where no site asked');
});
test('over time: weeks from Monday, months and quarters, each stretch with how many rated, an empty one among them', () => {
  const on = [rev(8, '2026-12-20', { Value: 6 }), rev(10, '2026-12-14', { Value: 8 }), rev(4, '2026-11-30')], w = SE.trend(on, { unit: 'week' });
  assert.deepStrictEqual([w.unit, w.starts, w.whole, w.of], ['week', ['2026-11-30', '2026-12-07', '2026-12-14'], [[4, 1], [null, 0], [9, 2]], { Value: [[null, 0], [null, 0], [7, 2]] }]);
  assert.deepStrictEqual(SE.trend(on, { unit: 'month' }).starts, ['2026-11-01', '2026-12-01']); assert.deepStrictEqual(SE.trend(on, { unit: 'quarter' }).starts, ['2026-10-01']);
  assert.deepStrictEqual([SE.unitFor(61), SE.unitFor(400), SE.unitFor(2000)], ['week', 'month', 'quarter']); assert.strictEqual(SE.trend(on).unit, 'week');
  const long = SE.trend([rev(8, '2026-12-20'), rev(8, '2024-01-02')], { unit: 'week' }); assert.strictEqual(long.unit, 'month', 'so many weeks would run into each other'); assert.strictEqual(long.starts.length, 36);
  assert.deepStrictEqual(SE.trend([]), { unit: 'week', starts: [], whole: [], of: {} });
});
test('a day is the day of whoever looks', () => {
  const t = Date.parse('2026-12-14T03:00:00Z'); assert.deepStrictEqual([SE.dayOn('America/Vancouver')(t), SE.dayOn('UTC')(t), SE.dayOn('Nowhere/Land')(t)], ['2026-12-13', '2026-12-14', '2026-12-14']);
  assert.deepStrictEqual(SE.trend([{ ...rev(8, '2026-12-14'), at: t }], { unit: 'week', tz: 'America/Vancouver' }).starts, ['2026-12-07'], 'a Monday morning in London is a Sunday evening there');
  assert.deepStrictEqual([SE.startOf('2026-12-13', 'week'), SE.startOf('2026-12-14', 'week'), SE.startOf('2026-12-31', 'week', 1), SE.startOf('2026-02-10', 'quarter', -1)], ['2026-12-07', '2026-12-14', '2027-01-04', '2025-10-01']);
});
test('what they write about: each review once for what it praises and once for what it misses', () => {
  const r = (...of) => rev(7, '2026-12-20', {}, { reasons: of.map(([p, feel]) => ({ p, feel })) });
  assert.deepStrictEqual(SE.written([r([1, 1], [1, 1], [2, -1]), r([1, -1]), r(), r([9, 1])], [{ id: 1 }, { id: 2 }, { id: 3 }]), { read: 2, of: [{ id: 1, praised: 1, missed: 1 }, { id: 2, praised: 0, missed: 1 }] });
});
test('what they ticked: each thing by how many ticked it, and of how many reviews any of it is', () => {
  const a = { id: 1, name: 'Quiet', feel: 1 }, b = { id: 2, name: 'Dusty', feel: -1 }, r = (...ticked) => rev(7, '2026-12-20', {}, { ticked });
  assert.deepStrictEqual(SE.ticked([r(a), r(a, b), r(), rev(9, '2026-12-19')]), { of: 2, list: [{ ...a, n: 2 }, { ...b, n: 1 }] }); assert.deepStrictEqual(SE.ticked([]), { of: 0, list: [] });
});
test('to read first: the lowest, the newer of two as low, and never a 10', () => {
  assert.deepStrictEqual(SE.worst([rev(10, '2026-12-20'), rev(2, '2026-12-01'), rev(2, '2026-12-05'), rev(6, '2026-12-19')]).map(x => [x.value, new Date(x.at).toISOString().slice(8, 10)]), [[2, '05'], [2, '01'], [6, '19']]);
});
test('the homes rated lowest: one bad review does not make a home the worst, unless no home has more', () => {
  const home = x => x.home, r = (h, ...v) => v.map(value => rev(value, '2026-12-20', {}, { home: h })), many = [...r(1, 2), ...r(2, 6, 7, 8), ...r(3, 9, 9, 9), ...r(4, 10, 10, 10)];
  assert.deepStrictEqual(SE.lowest(many, home), [{ id: 2, n: 3, rating: 7 }, { id: 3, n: 3, rating: 9 }], 'and one with nothing but tens is not among them');
  assert.deepStrictEqual(SE.lowest([...r(1, 2), ...r(5, 4, 8), ...r(0, 1)], home), [{ id: 1, n: 1, rating: 2 }, { id: 5, n: 2, rating: 6 }]);
});
test('the table in the order that was asked for: times the latest first, ratings the lowest first, and what says nothing last either way', () => {
  const a = rev(8, '2026-12-20', { Value: 6 }), b = rev(3, '2026-12-10'), c = rev(9, '2026-12-01', { Value: 2 }, { came: at('2026-12-25') }), all = [a, b, c], of = (by, turn) => SE.sorted(all, by, turn).map(x => x.value);
  assert.deepStrictEqual([of('wrote'), of('came'), of('rating'), of('rating', true), of('Value'), of('Value', true)], [[8, 3, 9], [9, 8, 3], [3, 8, 9], [9, 8, 3], [9, 8, 3], [8, 9, 3]]);
});
console.log(passed + ' tests passed');
