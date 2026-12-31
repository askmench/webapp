// Access (apps/7966591.js): what counts as a way in, and who has none. What Mench is, in full: https://mench.com/about
// Run: node apps/7966591.test.js
'use strict';
const assert = require('assert'), born = require('../born'), entities = require('../entities');
let passed = 0; const test = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; });

(async () => {
  const was = [born.idOf, entities.under], me = { id: 1 }; let list = 7, asked = null, rows = [];
  born.idOf = async (q, h) => (h === 'WaysIn' ? list : 0); entities.under = async (q, id) => (id === 7 ? [{ id: 20, name: 'Check-in Instructions' }, { id: 21, name: 'Key Code' }] : []);
  const app = require('./7966591')({ q: async () => [], pub: { Refuse: class extends Error {} }, portfolio: { arrivals: async (who, o) => { asked = o; return rows && { rows }; } }, skills: { spacesOf: async () => [{ id: 5 }, { id: 6 }] },
    genie: { tellsFor: async p => (p.id === 5 ? [{ id: 30, name: 'Door and wifi', tier: 'near' }, { id: 31, name: 'House rules', tier: 'booked' }] : [{ id: 32, name: 'Gate', tier: 'near' }]) } });
  const guest = (day, ways, o = {}) => ({ h: 'r' + day, guest: 'Guest', code: 'C', ch: 'Airbnb', nights: 2, in: day, day: '2026-12-28', listing: { h: 'Home', t: 'Home' }, given: true, ways, ...o });
  await test('a way in is a field of the list, or one a space has told near the stay, and no other', async () => {
    rows = [guest('2026-12-29', [21, 30]), guest('2026-12-30', []), guest('2027-01-03', [])]; const r = await app.page(me);
    assert.deepStrictEqual(asked, { days: 7, ways: [20, 21, 30, 32], wait: undefined }); assert.deepStrictEqual([r.says, r.own], [['Check-in Instructions', 'Key Code', 'Door and wifi', 'Gate'], 2]);
    assert.deepStrictEqual([r.rows.map(x => x.ways), r.shut, r.now], [[['Key Code', 'Door and wifi'], [], []], 2, 1], 'the number counts who arrives when Genie would tell them'); assert.strictEqual(await app.count(me), 1);
  });
  await test('while the reservations are being read it says so, and gives no number; a key is refused', async () => {
    rows = null; assert.deepStrictEqual(await app.page(me), { ok: true, ready: true, may: true, loading: true }); assert.strictEqual(await app.count(me), null);
    list = 0; assert.deepStrictEqual(await app.page(me), { ok: true, ready: false }); await assert.rejects(app.page({ id: 1, viaKey: true }), /Sign in/); await assert.rejects(app.page(null), /Sign in/);
  });
  [born.idOf, entities.under] = was;
  console.log('access: ' + passed + ' tests passed');
})();
