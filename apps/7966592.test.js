// Reports (apps/7966592.js) and Owners (apps/7966593.js): a month of the homes, added up. What Mench is, in full: https://mench.com/about
// Run: node apps/7966592.test.js
'use strict';
const assert = require('assert'), R = require('./7966592'), P = require('./7930787.pace');
let passed = 0; const test = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; });

// two homes of Ann, one of them listed twice, and a building of two units whose owner is Bob; the 16th of December 2026
const L = (id, t, o = {}) => ({ id, h: 'L' + id, t, cur: 'CAD', ...o }), TODAY = P.dayNo('2026-12-16');
const S = (listing, a, z, o = {}) => ({ listing, h: 'r' + a + listing, a, z, b: '2026-11-01', c: '', fare: 100 * (P.dayNo(z) - P.dayNo(a)), cur: 'CAD', ch: 'Airbnb', gross: 120 * (P.dayNo(z) - P.dayNo(a)), clean: 20 * (P.dayNo(z) - P.dayNo(a)), tax: 10, code: 'C', guest: 'Guest', ...o });
const got = (stays, more = {}) => ({ any: true, listings: [L(1, 'Loft'), L(2, 'Loft again'), L(3, 'Cabin'), L(4, 'House', { multi: true }), L(5, 'House A', { up: 4 }), L(6, 'House B', { up: 4 }), L(7, 'Off', { off: true })], stays, shut: new Map(), day: new Map([[1, '2026-12-16']]),
  ties: [{ a: 1, b: 2 }], closes: [{ a: 1, b: 2 }, { a: 2, b: 1 }], owners: new Map([[1, [{ h: 'Ann', name: 'Ann' }]], [3, [{ h: 'Ann', name: 'Ann' }]], [4, [{ h: 'Bob', name: 'Bob' }]], [5, [{ h: 'Bob', name: 'Bob' }]], [6, [{ h: 'Bob', name: 'Bob' }]]]), made: new Map([[3, '2026-12-11'], [5, '2020-01-01'], [6, '2020-01-01']]), ...more });
const month = (stays, ym = '2026-12', keyOf = undefined, more) => R.beside(R.homesOf(got(stays, more), TODAY), ym, TODAY, keyOf), all = x => x.now.get('*');

(async () => {
  await test('a stay over two months earns in each by its nights there, and a home listed twice has each night once', () => {
    const stays = [S(1, '2026-11-28', '2026-12-03'), S(2, '2026-12-10', '2026-12-12')], [nov, dec] = [month(stays, '2026-11'), month(stays)];
    assert.deepStrictEqual([all(nov).nights, all(nov).income, all(dec).nights, all(dec).income, all(dec).clean, all(dec).tax], [3, { CAD: 360 }, 4, { CAD: 480 }, { CAD: 80 }, { CAD: 14 }]);
    assert.deepStrictEqual([all(dec).rate, all(dec).stays], [{ CAD: 100 }, 2], 'an average night leaves the cleaning out');
    const homes = month(stays, '2026-12', h => h.key).now; assert.deepStrictEqual([...homes.keys()].filter(k => k !== '*').sort(), ['1', '3', '5', '6'], 'Loft and Loft again are one home, and the one Genie is off for is none');
    assert.deepStrictEqual([homes.get('1').open, homes.get('1').nights, homes.get('3').open, homes.get('5').open], [31, 4, 21, 31], 'one that was never booked counts from the day it was made');
  });
  await test('what is closed is no night to sell from today on, an owner\'s own stay earns nothing, and one that was called off is no stay', () => {
    const shut = new Map([[3, [['2026-12-12', '2026-12-20']]]]), stays = [S(3, '2026-12-22', '2026-12-24', { none: true, gross: 0, fare: 0 }), S(3, '2026-12-26', '2026-12-28', { c: '2026-12-01' })], x = month(stays, '2026-12', h => h.key, { shut }).now.get('3');
    assert.deepStrictEqual([x.open, x.nights, x.stays, x.income], [10 - 2, 0, 0, {}], 'from its first stay, the 22nd, less the two nights its owner keeps');
  });
  await test('a stay on a building goes to a unit that is free, and to the building where none is', () => {
    const two = [S(5, '2026-12-01', '2026-12-05'), S(4, '2026-12-01', '2026-12-05')], x = month([...two, S(4, '2026-12-02', '2026-12-04')], '2026-12', h => h.key).now;
    assert.deepStrictEqual([x.get('5').income, x.get('6').income, x.get('4').income, x.get('4').open, x.get('*').nights], [{ CAD: 480 }, { CAD: 480 }, { CAD: 240 }, 0, 8]);
  });
  await test('a month that is not over stands beside what was booked of it by the same day last year, one that is over beside all of it', () => {
    const last = [S(1, '2025-12-01', '2025-12-03', { b: '2025-11-01' }), S(1, '2025-12-28', '2025-12-30', { b: '2025-12-20' }), S(1, '2025-11-10', '2025-11-12', { b: '2025-11-09' })];
    assert.deepStrictEqual([month(last).over, month(last).was.get('*').nights, month(last, '2026-11').over, month(last, '2026-11').was.get('*').nights], [false, 2, true, 2]);
  });
  const portfolio = stays => ({ paces: async (me, of, o) => { assert.deepStrictEqual([of, o.money], [[], true]); return stays && got(stays); } }), pub = { Refuse: class extends Error {} }, app = stays => require('./7966592')({ pub, portfolio: portfolio(stays) }), me = { id: 1 };
  await test('the page by home, channel, owner and month, each beside last year, the most first', async () => {
    const stays = [S(1, '2026-12-01', '2026-12-05'), S(5, '2026-12-01', '2026-12-11', { ch: 'Vrbo' }), S(3, '2026-12-13', '2026-12-14', { cur: 'USD' }), S(1, '2025-12-01', '2025-12-03', { b: '2025-10-01' })], r = await app(stays).page(me, {});
    assert.deepStrictEqual([r.view, r.ym, r.prev, r.next, r.over, r.total.income, r.was.income], ['homes', '2026-12', '2026-11', '2027-01', false, { CAD: 1680, USD: 120 }, { CAD: 240 }]);
    assert.deepStrictEqual(r.rows.map(x => [x.name, x.income]), [['House A', { CAD: 1200 }], ['Loft', { CAD: 480 }], ['Cabin', { USD: 120 }], ['House B', {}]]); assert.deepStrictEqual(r.rows[1].was.income, { CAD: 240 });
    assert.deepStrictEqual((await app(stays).page(me, { view: 'channels' })).rows.map(x => [x.name, x.nights, x.open]), [['Vrbo', 10, 0], ['Airbnb', 5, 0]]);
    assert.deepStrictEqual((await app(stays).page(me, { view: 'owners' })).rows.map(x => [x.name, x.owners.length, x.nights]), [['Bob', 1, 10], ['Ann', 1, 5]]);
    const m = (await app(stays).page(me, { view: 'months', month: '2026-12' })).rows; assert.deepStrictEqual([m.length, m[0].key, m[0].nights, m[11].key], [12, '2026-12', 15, '2026-01']);
    assert.strictEqual((await app(stays).page(me, { month: 'soon', view: 'x' })).ym, '2026-12'); assert.deepStrictEqual(await app(null).page(me, {}), { ok: true, ready: true, loading: true }); await assert.rejects(app([]).page(null, {}), pub.Refuse);
  });
  await test('Owners: each with their homes and the month, and the month of one, stay by stay', async () => {
    const stays = [S(1, '2026-11-28', '2026-12-03'), S(5, '2026-12-01', '2026-12-02')], reports = app(stays), own = require('./7966593')({ reports }), r = await own.page(me, {});
    assert.deepStrictEqual(r.rows.map(x => [x.name, x.homes, x.income]), [['Ann', 2, { CAD: 240 }], ['Bob', 2, { CAD: 120 }]]); assert.strictEqual(r.without, 0); assert.strictEqual(await own.count(me), 2);
    const a = await own.page(me, { owner: '@ann' }); assert.deepStrictEqual([a.owner, a.homes.map(h => h.t), a.total.income], [{ h: 'Ann', name: 'Ann' }, ['Loft', 'Cabin'], { CAD: 240 }]);
    assert.deepStrictEqual(a.lines, [{ h: 'r2026-11-281', guest: 'Guest', ch: 'Airbnb', in: '2026-11-28', out: '2026-12-03', nights: 2, of: 5, home: { h: 'L1', t: 'Loft' }, cur: 'CAD', income: 240, clean: 40, tax: 4 }], 'what it earns there by its nights');
    assert.strictEqual((await own.page(me, { owner: 'Nobody' })).gone, true);
  });
  console.log(process.exitCode ? 'reports and owners: some tests failed' : 'reports and owners: ' + passed + ' tests passed');
})();
