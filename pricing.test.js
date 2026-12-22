// Pricing (pricing.js; Shervin, 9, 18 and 22 December 2026): the homes' coming nights beside the market, and what they ask for one.
// Run: node pricing.test.js
'use strict';
const assert = require('assert');
const pricing = require('./pricing');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const NOW = Date.parse('2026-12-22T20:00:00Z');              // noon in Vancouver, 22 December
const home = (id, t, o = {}) => ({ id, h: 'S' + id, t, parent: '', ph: '', owners: [], made: '', cur: 'CAD', on: true, ...o });
const stay = (at, a, z, booked = '2026-12-01') => ({ at, in: a, out: z, booked, gross: 0 });
const book = { homes: [home(1, 'R1'), home(2, 'Barclay 804', { parent: 'Barclay', ph: 'S9' }), home(3, 'Barclay 805', { parent: 'Barclay', ph: 'S9' }), home(4, 'Nobody prices me'), home(5, 'Closed', { on: false }), home(9, 'Barclay', { multi: true })],
  stays: [stay(1, '2026-12-20', '2026-12-25'), stay(1, '2027-01-18', '2027-01-30', '2026-12-20'), stay(2, '2026-12-22', '2027-01-21'), stay(4, '2026-11-01', '2026-11-05')] };
const row = (handle, o = {}) => ({ listing: handle ? { handle, title: handle } : null, name: handle, market: 60, market7: 50, base: 100, min: 80, max: 300, recommended: 104, currency: 'CAD', syncing: true, pushedAt: '2026-12-22T10:00:00Z', ...o });
const occ = { connections: [{ at: '2026-12-22T19:00:00Z' }], rows: [row('S1'), row('S9', { market: 40, recommended: 130 }), row('S77'), row(null)] };
const app = (o = {}) => pricing({ now: () => NOW, portfolio: { stayBook: async () => 'book' in o ? o.book : book }, pms: { occupancy: async (site, me, q) => { if (o.fails) throw new Error(o.fails); app.asked = q; return occ; } } });

(async () => {
  await test('the least booked first; a building is one line for its homes; the nights are the ledger\'s own', async () => {
    const r = await app().page({}, { id: 1 }, {});
    assert.deepStrictEqual(r.rows.map(x => [x.t, x.homes, x.booked30, x.booked7, x.free]), [['Nobody prices me', 1, 0, 0, 30], ['R1', 1, 20, 43, 24], ['Barclay', 2, 50, 50, 30]], 'R1: three nights to the 25th, and three of January\'s stay');
    assert.deepStrictEqual([r.homes, r.booked30, r.free, r.market, r.look], [4, 30, 84, 47, 3], 'the market is each line\'s, by its homes'); assert.strictEqual(r.rows[1].last, '2026-12-20', 'the newest booking of it');
    assert.strictEqual(await app().count({ id: 1 }), 30);
  });
  await test('what needs a look: behind the market, a base price far off, prices not going out, no tool', () => {
    const f = o => pricing.flagsOf({ booked30: 50, ...row('S1'), ...o }, NOW);
    assert.deepStrictEqual(f({}), ['behind']); assert.deepStrictEqual(f({ market: 59 }), [], 'nine points is not ten'); assert.deepStrictEqual(f({ market: null }), []);
    assert.deepStrictEqual(f({ market: 50, recommended: 111 }), ['base']); assert.deepStrictEqual(f({ market: 50, recommended: 89 }), ['base']); assert.deepStrictEqual(f({ market: 50, recommended: null }), []);
    assert.deepStrictEqual(f({ market: 50, syncing: false }), ['stale']); assert.deepStrictEqual(f({ market: 50, pushedAt: '2026-12-19T10:00:00Z' }), ['stale']); assert.deepStrictEqual(f({ market: 50, pushedAt: null }), [], 'a tool that does not say when is not blamed');
  });
  await test('with no pricing tool the homes and their nights still show, and nothing is flagged for it', async () => {
    const r = await app({ fails: 'None of your connections is to a pricing tool' }).page({}, { id: 1 }, {});
    assert.strictEqual(r.rows.length, 4); assert.ok(r.rows.every(x => !x.flags.length)); assert.strictEqual(r.market, null); assert.ok(/pricing tool/.test(r.error)); assert.strictEqual(r.booked30, 30);
  });
  await test('signed out, still reading, and nothing brought in are said as what they are', async () => {
    assert.deepStrictEqual(await app().page({}, null, {}), { signin: true }); assert.deepStrictEqual(await app({ book: null }).page({}, { id: 1 }, {}), { ok: true, loading: true }); assert.deepStrictEqual(await app({ book: { none: true } }).page({}, { id: 1 }, {}), { ok: true, none: true });
    assert.strictEqual(await app({ book: null }).count({ id: 1 }), null); await app().page({}, { id: 1 }, { fresh: true }); assert.strictEqual(app.asked.fresh, '1');
  });
  console.log('pricing: ' + passed + ' tests passed');
})();
