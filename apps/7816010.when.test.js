// An amount that counts from a month on (apps/7816010.when.js): which one counts in a month, and what a new one changes. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), W = require('./7816010.when'), { amountOf } = require('./7816010');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const L = (id, value, num = null, more = {}) => ({ id, listing: 5, num, value: String(value), at: 'old', ...more }), said = links => W.saidOf(links, amountOf), set = (links, how) => W.change(links, { month: '2027-01', on: 5, amountOf, sameDay: at => at === 'today', ...how });
// what stands once a change is written
const after = (links, how) => { const c = set(links, how), off = new Set([...c.off, ...(c.put && c.put.replaces ? [c.put.replaces] : [])]); return said([...links.filter(l => !off.has(l.id)), ...(c.put ? [L(99, c.put.value, c.put.num || null)] : [])]).map(x => [x.from, x.v]); };

test('in a month counts what was said for the latest month that had come by then, and with no month from the beginning', () => {
  const all = said([L(1, 3000), L(2, 3400, 20270301), L(3, 3200, 20260901)]); assert.deepStrictEqual(all.map(x => [x.from, x.v]), [['', 3000], ['2026-09', 3200], ['2027-03', 3400]]);
  assert.deepStrictEqual(['2020-01', '2026-08', '2026-09', '2027-02', '2027-03', '2030-01'].map(m => [W.inMonth(all, m), W.since(all, m)]), [[3000, ''], [3000, ''], [3200, '2026-09'], [3200, '2026-09'], [3400, '2027-03'], [3400, '2027-03']]);
  assert.strictEqual(W.inMonth(said([L(1, 3400, 20270301)]), '2027-02'), null, 'nothing is known of the months before'); assert.deepStrictEqual(said([L(1, 3000), L(2, 3100)]).map(x => x.v), [3100], 'of two for one month the newest');
});
test('the first amount counts from the beginning, and a new one from this month on: what was before keeps its months', () => {
  assert.deepStrictEqual(set([], { value: 3000 }), { off: [], put: { num: 0, value: '3000' }, from: '' });
  assert.deepStrictEqual(set([L(1, 3000)], { value: 3200 }), { off: [], put: { num: 20270101, value: '3200' }, from: '2027-01' }); assert.deepStrictEqual(after([L(1, 3000)], { value: 3200 }), [['', 3000], ['2027-01', 3200]]);
  assert.deepStrictEqual(after([L(1, 3000), L(2, 3200, 20270101)], { value: 3300 }), [['', 3000], ['2027-01', 3300]], 'another one in the same month takes its place'); assert.deepStrictEqual(after([L(1, 3000), L(2, 3200, 20260901)], { value: 3300 }), [['', 3000], ['2026-09', 3200], ['2027-01', 3300]]);
});
test('one that is corrected on the day it was written counts from when it did', () => {
  assert.deepStrictEqual(set([L(1, 300, null, { at: 'today' })], { value: 3000 }), { off: [], put: { num: 0, value: '3000', replaces: 1 }, from: '' }); assert.deepStrictEqual(after([L(1, 3000), L(2, 320, 20260901, { at: 'today' })], { value: 3200 }), [['', 3000], ['2026-09', 3200]]);
});
test('said for a month, it counts from that month; said for the beginning, it takes the place of all there is', () => {
  const two = [L(1, 3000), L(2, 3400, 20270301)]; assert.deepStrictEqual(after(two, { value: 3100, from: '2026-10' }), [['', 3000], ['2026-10', 3100], ['2027-03', 3400]]); assert.deepStrictEqual(after(two, { value: 3500, from: '2027-03' }), [['', 3000], ['2027-03', 3500]]);
  assert.deepStrictEqual(after(two, { value: 2900, from: '' }), [['', 2900]]); assert.deepStrictEqual(set(two, { value: 2900, from: '' }), { off: [2], put: { num: 0, value: '2900', replaces: 1 }, from: '' });
});
test('the same as before it is no change of its own, an empty one takes the amount back, and from a month on that is nothing', () => {
  assert.deepStrictEqual(set([L(1, 3000)], { value: 3000 }), { off: [], put: null, from: '2027-01' }); assert.deepStrictEqual(after([L(1, 3000), L(2, 3200, 20270101)], { value: 3000 }), [['', 3000]], 'back to what it was');
  assert.deepStrictEqual(set([L(1, 3000), L(2, 3200, 20260901)], { value: null, from: '' }), { off: [1, 2], put: null, from: '' }); assert.deepStrictEqual(after([L(1, 3000)], { value: null }), [['', 3000], ['2027-01', 0]]); assert.deepStrictEqual(set([], { value: null }), { off: [], put: null, from: '' });
  assert.deepStrictEqual(set([L(1, 3000, null, { at: 'today' })], { value: null }), { off: [1], put: null, from: '' }, 'typed today and taken back today: it was never there');
});
test('it is written to the listing the terms of its home stand on, whichever of them had it', () => {
  assert.deepStrictEqual(set([L(1, 3000, null, { listing: 6 })], { value: 3000, from: '' }), { off: [], put: { num: 0, value: '3000', replaces: 1 }, from: '' }); assert.deepStrictEqual(set([L(1, 3000, null, { listing: 6 }), L(2, 3000)], { value: 3000, from: '' }), { off: [1], put: null, from: '' });
});
console.log('from when an amount counts: ' + passed + ' tests passed');
