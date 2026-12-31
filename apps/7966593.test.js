// Owners (apps/7966593.js): every homeowner with their homes and the month, and the month of one, stay by stay. What Mench is, in full: https://mench.com/about
// Run: node apps/7966593.test.js
'use strict';
const assert = require('assert'), P = require('./7930787.pace');
let passed = 0; const test = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; });

// two homes of Ann, a building of two units whose owner is Bob, and one nobody owns
const L = (id, t, o = {}) => ({ id, h: 'L' + id, t, cur: 'CAD', where: 'Vancouver', ...o }), ann = [{ h: 'Ann', name: 'Ann' }], bob = [{ h: 'Bob', name: 'Bob' }], me = { id: 1 };
const S = (listing, a, z, o = {}) => { const k = P.dayNo(z) - P.dayNo(a); return { listing, h: 'r' + a + listing, a, z, b: '2026-11-01', c: '', fare: 100 * k, cur: 'CAD', ch: 'Airbnb', gross: 120 * k, clean: 20 * k, tax: 10, code: 'C', guest: 'Guest', ...o }; };
const owners = (stays, more) => { const reports = require('./7966592')({ born: { idsOf: async () => ({}) }, pub: { Refuse: class extends Error {} }, goals: { linked: async () => [], goalsIn: async () => () => 0 }, rates: { of: async all => new Map(all.map(c => [c, { cur: c, usd: 0.7, rate: 0.7, day: '2026-12-15' }])) },
  portfolio: { paces: async (_, __, { action }) => stays && action === 'MayReadEarnings' && ({ any: true, listings: [L(1, 'Loft'), L(3, 'Cabin'), L(4, 'House', { multi: true }), L(5, 'House A', { up: 4 }), L(6, 'House B', { up: 4 }), L(8, 'Nobody’s')], stays, shut: new Map(), day: new Map([[1, '2026-12-16']]), ties: [], closes: [],
    owners: new Map([[1, ann], [3, ann], [4, bob], [5, bob], [6, bob]]), made: new Map(), ...more }) } }); return require('./7966593')({ reports }); };

(async () => {
  await test('each with their homes and the month, whoever brings in most first; how many homes name nobody is said', async () => {
    const r = await owners([S(1, '2026-11-28', '2026-12-03'), S(5, '2026-12-01', '2026-12-02')]).page(me, {});
    assert.deepStrictEqual(r.rows.map(x => [x.name, x.homes, x.income]), [['Ann', 2, { CAD: 240 }], ['Bob', 2, { CAD: 120 }]]); assert.deepStrictEqual([r.without, r.ym, r.total.income, await owners([S(1, '2026-12-01', '2026-12-02')]).count(me)], [1, '2026-12', { CAD: 360 }, 2]);
  });
  await test('the month of one, stay by stay: what a stay earns there by its nights in it, and nothing of anybody else', async () => {
    const own = owners([S(1, '2026-11-28', '2026-12-03'), S(5, '2026-12-01', '2026-12-02'), S(3, '2026-12-05', '2026-12-07', { c: '2026-12-01' })]), a = await own.page(me, { owner: '@ann' });
    assert.deepStrictEqual([a.owner, a.homes.map(h => h.t).sort(), a.total.income], [{ h: 'Ann', name: 'Ann' }, ['Cabin', 'Loft'], { CAD: 240 }]);
    assert.deepStrictEqual(a.lines, [{ h: 'r2026-11-281', guest: 'Guest', ch: 'Airbnb', in: '2026-11-28', out: '2026-12-03', nights: 2, of: 5, home: { h: 'L1', t: 'Loft' }, cur: 'CAD', income: 240, clean: 40, tax: 4 }], 'one that was called off is none');
    assert.strictEqual((await own.page(me, { owner: 'Nobody' })).gone, true); assert.deepStrictEqual(await owners(null).page(me, {}), { ok: true, ready: true, loading: true });
  });
  console.log(process.exitCode ? 'owners: some tests failed' : 'owners: ' + passed + ' tests passed');
})();
