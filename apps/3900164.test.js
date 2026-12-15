// Tests for apps/3900164.js: what a preview keeps of what it read. Run: node apps/3900164.test.js
// (Connections, sealing and removal are written through the ledger, so they are checked against a database, not here.)
'use strict';
const assert = require('assert');
const { coverage } = require('./3900164');

const rows = [
  { _id: 'a1', title: 'Loft', address: { city: 'Vancouver', full: '1 Example St' }, tags: ['x', 'y'], prices: { cleaningFee: 0, currency: 'CAD' }, wifiName: '', owners: [], integrations: [{ platform: 'airbnb2', externalId: '123' }], secretNote: null },
  { _id: 'a2', title: 'House', address: { city: 'Vancouver' }, tags: [], prices: { currency: 'CAD' }, wifiName: 'net', integrations: [{ platform: 'bookingCom' }, { platform: 'airbnb2', externalId: '9' }], byId: { '64a000000000000000000ca1': { n: 1 }, '64a000000000000000000ca2': { n: 2 } } }
];
const got = coverage(rows), of = path => (got.find(f => f.path === path) || {}).filled || 0;

// how many of the rows hold something at each path: an empty text, an empty list and a null hold nothing, a zero does
assert.deepStrictEqual([of('_id'), of('title'), of('address.city'), of('address.full'), of('wifiName'), of('tags[]'), of('owners[]'), of('secretNote')], [2, 2, 2, 1, 1, 1, 0, 0]);
assert.strictEqual(of('prices.cleaningFee'), 1, 'a zero is a value');
// a list of objects is read through: a row counts once for a path, however many of its entries hold it
assert.deepStrictEqual([of('integrations[]'), of('integrations[].platform'), of('integrations[].externalId')], [2, 2, 2]);
// a key that is an id stands for all such keys, so the names of fields never carry one
assert.strictEqual(of('byId.{id}.n'), 1);
assert.ok(!got.some(f => /64a0/.test(f.path)));
// nothing but names and counts leaves: no value of any row is in what is kept
const kept = JSON.stringify(got);
for (const value of ['Loft', 'House', 'Vancouver', 'Example St', 'airbnb2', 'CAD', 'net']) assert.ok(!kept.includes(value), value + ' was kept');
assert.ok(got.every(f => Object.keys(f).join() === 'path,filled' && Number.isInteger(f.filled)));
// the fullest fields come first
assert.ok(got[0].filled >= got[got.length - 1].filled);
// a list of plain values (tags) is counted as values, and nothing at all gives nothing
assert.deepStrictEqual(coverage(['Downtown', 'House', '']), [{ path: '(value)', filled: 2 }]);
assert.deepStrictEqual(coverage([]), []);
assert.deepStrictEqual(coverage(null), []);
// a very wide object is cut to the fields most often filled
assert.strictEqual(coverage([Object.fromEntries(Array.from({ length: 900 }, (_, i) => ['f' + i, 1]))]).length, 300);
console.log('13 preview checks passed');
