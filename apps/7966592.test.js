// Reports (apps/7966592.js): a month of the homes, added up beside their goals and last year. What Mench is, in full: https://mench.com/about
// Run: node apps/7966592.test.js
'use strict';
const assert = require('assert'), R = require('./7966592'), P = require('./7930787.pace'); require('../skills').stub();
let passed = 0; const test = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; });

// two homes of Ann, one of them listed twice, and a building of two units whose owner is Bob; the 16th of December 2026
const L = (id, t, o = {}) => ({ id, h: 'L' + id, t, cur: 'CAD', where: id === 3 ? 'Tofino' : 'Vancouver', ...o }), TODAY = P.dayNo('2026-12-16');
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
  const portfolio = (stays, more) => ({ paces: async (me, of, o) => { assert.deepStrictEqual([of, o.money], [[77], true]); return stays && got(stays, more); } }), pub = { Refuse: class extends Error {} }, RATES = new Map([['USD', { worth: 1, day: '' }], ['CAD', { worth: .7, day: '2026-12-16' }]]);
  const app = (stays, of = () => 50, worth = RATES, stood = async () => null, more = {}) => R({ q: async () => [], born: { idsOf: async () => ({}) }, pub, portfolio: portfolio(stays, more), goals: { linked: async () => [77], goalsIn: async () => of }, rates: { of: async () => worth }, payouts: { stood }, dayAt: async () => '2026-12-16' }), me = { id: 1 };
  await test('the page by home, city, owner, channel and month, each beside last year, what brings in most first', async () => {
    const stays = [S(1, '2026-12-01', '2026-12-05'), S(5, '2026-12-01', '2026-12-11', { ch: 'Vrbo' }), S(3, '2026-12-13', '2026-12-14', { cur: 'USD' }), S(1, '2025-12-01', '2025-12-03', { b: '2025-10-01' })], r = await app(stays).page(me, {});
    assert.deepStrictEqual([r.view, r.ym, r.prev, r.next, r.over, r.total.income, r.total.usd, r.was.income, r.mixed, r.rated, r.lacks], ['homes', '2026-12', '2026-11', '2027-01', false, { CAD: 1680, USD: 120 }, 1296, { CAD: 240 }, true, '2026-12-16', []]);
    assert.deepStrictEqual(r.rows.map(x => [x.name, x.income, x.usd]), [['House A', { CAD: 1200 }, 840], ['Loft', { CAD: 480 }, 336], ['Cabin', { USD: 120 }, 120], ['House B', {}, 0]]); assert.deepStrictEqual(r.rows[1].was.income, { CAD: 240 });
    assert.deepStrictEqual((await app(stays).page(me, { view: 'channels' })).rows.map(x => [x.name, x.nights, x.open]), [['Vrbo', 10, 0], ['Airbnb', 5, 0]]);
    assert.deepStrictEqual((await app(stays).page(me, { view: 'owners' })).rows.map(x => [x.name, x.owners.length, x.homes, x.nights]), [['Bob', 1, 2, 10], ['Ann', 1, 2, 5]]); assert.deepStrictEqual((await app(stays).page(me, { view: 'cities' })).rows.map(x => [x.name, x.homes, x.nights]), [['Vancouver', 3, 14], ['Tofino', 1, 1]]); assert.deepStrictEqual((await app(stays).page(me, { view: 'cities', month: '2019-12' })).rows, [], 'a home that was not there yet has no part in a month');
    const m = (await app(stays).page(me, { view: 'months', month: '2026-12' })).rows; assert.deepStrictEqual([m.length, m[0].key, m[0].nights, m[11].key], [12, '2026-12', 15, '2026-01']);
    assert.strictEqual((await app(stays).page(me, { month: 'soon', view: 'x' })).ym, '2026-12'); assert.deepStrictEqual(await app(null).page(me, {}), { ok: true, ready: true, loading: true }); await assert.rejects(app([]).page(null, {}), pub.Refuse);
  });
  await test('a reservation that waits for a home is of none: it brings in what it says on a line of its own until it is over, and counts for nothing once it ended without one', async () => {
    const two = [L(8, 'Wait 1', { waits: true }), L(9, 'Wait 2', { waits: true })], more = { listings: [...got([]).listings, ...two] }, stays = [S(1, '2026-12-01', '2026-12-05'), S(8, '2026-12-20', '2026-12-24', { ch: 'Vrbo' }), S(9, '2026-12-28', '2027-01-02'), S(9, '2026-12-02', '2026-12-05')], a = app(stays, undefined, undefined, undefined, more), plain = await app(stays.slice(0, 1)).page(me, {}), r = await a.page(me, {});
    assert.deepStrictEqual([r.total.open, r.total.nights, r.total.stays, r.total.income], [plain.total.open, plain.total.nights, 3, { CAD: 480 + 480 + 480 }], 'no night more that could be sold, and none that was'); assert.deepStrictEqual(r.rows.filter(x => x.waits).map(x => [x.key, x.name, x.stays, x.open, x.income]), [['waits', undefined, 2, 0, { CAD: 960 }]]); assert.strictEqual(r.rows[r.rows.length - 1].waits, true, 'after every home');
    assert.deepStrictEqual([r.never, plain.never], [{ stays: 1, income: { CAD: 360 } }, undefined]); assert.deepStrictEqual((await a.page(me, { view: 'cities' })).rows.map(x => [x.name, x.homes, x.waits]), [['Vancouver', 3, undefined], ['Tofino', 1, undefined], [undefined, undefined, true]]); assert.deepStrictEqual((await a.page(me, { view: 'owners' })).rows.map(x => x.waits || x.name), ['Ann', 'Bob', true]);
    assert.deepStrictEqual((await a.page(me, { view: 'channels' })).rows.map(x => [x.name, x.income]), [['Airbnb', { CAD: 960 }], ['Vrbo', { CAD: 480 }]]); assert.strictEqual((await a.page(me, { owner: '@ann' })).rows.some(x => x.waits), false, 'nobody owns it');
  });
  await test('one city or one owner alone, by any way it is added up', async () => {
    const stays = [S(1, '2026-12-01', '2026-12-05'), S(3, '2026-12-13', '2026-12-14'), S(5, '2026-12-01', '2026-12-11')], a = await app(stays).page(me, { owner: '@ann' }), t = await app(stays).page(me, { city: 'tofino', view: 'channels' });
    assert.deepStrictEqual([a.of, a.rows.map(x => x.name), a.total.nights], [{ owner: { h: 'Ann', name: 'Ann' } }, ['Loft', 'Cabin'], 5]); assert.deepStrictEqual([t.of, t.rows.map(x => [x.name, x.nights])], [{ city: 'Tofino' }, [['Airbnb', 1]]]); assert.deepStrictEqual((await app(stays).page(me, { owner: 'nobody' })).rows, []);
  });
  await test('what became of the payouts of the month is what Payout Monitor says of the reservations that begin in it, and of the same homes where one city or one owner is looked at', async () => {
    const asked = [], stood = async (who, how) => { asked.push([who.id, how.from, how.to, [1, 3, 5].filter(how.fits)]); return { n: 3, cur: 'CAD', there: 61000, mixed: true, lacks: [], when: { late: { sum: 30000 }, now: { sum: 0 }, later: { sum: 70000 } } }; }, stays = [S(1, '2026-12-01', '2026-12-05'), S(3, '2026-12-13', '2026-12-14')];
    assert.deepStrictEqual((await app(stays, undefined, undefined, stood).page(me, {})).payouts, { n: 3, cur: 'CAD', from: '2026-12-01', to: '2026-12-31', mixed: true, lacks: [], sums: { late: 30000, wait: 0, now: 0, later: 70000, paid: 61000 } }); await app(stays, undefined, undefined, stood).page(me, { month: '2026-02', city: 'tofino' });
    assert.deepStrictEqual(asked, [[1, '2026-12-01', '2026-12-31', [1, 3, 5]], [1, '2026-02-01', '2026-02-28', [3]]]); assert.strictEqual((await app(stays, undefined, undefined, async () => { throw new Error('still being read'); }).page(me, {})).payouts, undefined, 'the month is shown all the same');
  });
  await test('the goal is that of each home, weighed by its nights where several are added up, with the nights that are missing to it', async () => {
    const stays = [S(1, '2026-12-01', '2026-12-11'), S(3, '2026-12-13', '2026-12-31')], asked = [], of = ids => { asked.push(ids); return ids.includes(3) ? 90 : 40; }, r = await app(stays, of).page(me, {}), by = Object.fromEntries(r.rows.map(x => [x.name, [x.open, x.nights, x.goal, x.short, x.left]]));
    assert.deepStrictEqual([by.Loft, by.Cabin, by['House A']], [[31, 10, 40, 3, 16], [19, 18, 90, 0, 1], [31, 0, 40, 13, 16]]); assert.deepStrictEqual([asked.find(x => x.includes(5)), asked.find(x => x.includes(1))], [[5, 4], [1, 2]], 'a goal said of a building is that of its units, and one of either listing that of the home');
    assert.deepStrictEqual([r.total.open, r.total.goal, r.total.short], [112, Math.round((93 * 40 + 19 * 90) / 112 * 10) / 10, Math.ceil((93 * 40 + 19 * 90) / 100 - 28)]);
  });
  await test('where a currency has no rate nothing is added up in dollars, and it is said', async () => {
    const r = await app([S(1, '2026-12-01', '2026-12-05')], () => 50, new Map([['CAD', { day: '' }]])).page(me, {}); assert.deepStrictEqual([r.total.usd, r.lacks, r.rows[0].income], [null, ['CAD'], { CAD: 480 }]); assert.deepStrictEqual([R.dollars({}, RATES), R.dollars({ USD: 10.5, CAD: 100 }, RATES)], [0, 80.5]);
  });
  console.log(process.exitCode ? 'reports: some tests failed' : 'reports: ' + passed + ' tests passed');
})();
