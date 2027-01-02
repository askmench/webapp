'use strict';
// App 9884069 on mench.com: Goals. The numbers a key result takes by itself (apps/9884069.numbers.js): what each counts, and of which homes. Run: node apps/9884069.numbers.test.js  What Mench is, in full: https://mench.com/about
const assert = require('assert'), P = require('./7930787.pace'), { homesOf } = require('./7966592'), NUM = require('./9884069.numbers'), born = require('../born'), spaces = require('../spaces'), ID = require('../ids'); require('../skills').stub();
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// two homes of one connection in Vancouver, the first of them listed twice, and a cabin of another in Tofino; the 31st of December 2026
const TODAY = P.dayNo('2026-12-31'), L = (id, t, o = {}) => ({ id, h: 'L' + id, t, cur: 'CAD', where: id === 4 ? 'Tofino, BC' : 'Vancouver, BC', ...o });
const S = (listing, a, z, o = {}) => ({ listing, h: 'r' + a + listing, a, z, b: '2026-11-01', c: '', fare: 100 * (P.dayNo(z) - P.dayNo(a)), cur: 'CAD', ch: 'Airbnb', gross: 120 * (P.dayNo(z) - P.dayNo(a)), clean: 0, tax: 0, ...o });
const got = stays => ({ any: true, listings: [L(1, 'Loft'), L(2, 'Loft again'), L(3, 'Flat'), L(4, 'Cabin'), L(5, 'Gone', { inactive: true })], stays, shut: new Map(), day: new Map([[1, '2026-12-31']]), ties: [{ a: 1, b: 2 }], closes: [{ a: 1, b: 2 }, { a: 2, b: 1 }], owners: new Map(), made: new Map([1, 2, 3, 4, 5].map(id => [id, '2020-01-01'])), keepers: new Map([[1, [71]], [2, [71]], [3, [71]], [4, [72]], [5, [71]]]) });
const STAYS = [S(1, '2026-12-01', '2026-12-11'), S(2, '2026-12-21', '2026-12-31', { ch: 'Website', b: '2026-12-20' }), S(3, '2026-11-26', '2026-12-06', { ch: 'Booking.com' }), S(3, '2026-12-15', '2026-12-18', { c: '2026-12-10' }), S(4, '2026-12-05', '2026-12-10', { cur: 'USD' }), S(4, '2026-12-28', '2027-01-04', { b: '2026-12-02' }), S(3, '2027-01-02', '2027-01-05', { b: '2026-12-30' }), S(3, '2026-12-08', '2026-12-10', { none: true, fare: 0, gross: 0 })];
const WORTH = new Map([['USD', { worth: 1 }], ['CAD', { worth: 0.5 }]]), homes = list => homesOf(got(list), TODAY), round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && [Math.round(v[0] * 10) / 10, v[1]]]));

(async () => {
  await test('each number is reckoned from the nights that are over, and from no stay that earns nothing or was called off', () => {
    const r = round(NUM.reckon(homes(STAYS), TODAY, { days: 30, direct: c => c === 'Website', worth: WORTH, cur: 'CAD' }));
    // the 1st to the 30th: Loft 20 nights of 30, Flat 5 of the 28 its owner left, Cabin 5 and 3 of the 26 since its first stay
    assert.deepStrictEqual(r.occupancy, [Math.round(33 / 84 * 1000) / 10, 84]); assert.deepStrictEqual(r.direct, [Math.round(10 / 33 * 1000) / 10, 33]); assert.deepStrictEqual(r.cancelled, [20, 5], 'of the five that were to begin, one was called off');
    assert.deepStrictEqual(r.income, [28 * 120 + 5 * 120 * 2, 33], 'a dollar is two of theirs'); assert.deepStrictEqual(r.night, [Math.round((28 * 100 + 5 * 200) / 33 * 10) / 10, 33]); assert.deepStrictEqual(r.made, [3, 3]); assert.deepStrictEqual(r.length, [8, 4]); assert.deepStrictEqual(r.homes, [3, 3], 'one that is listed twice is one, and one that is switched off is none');
  });
  await test('what cannot be reckoned is no number, and not a zero', () => {
    const none = NUM.reckon([], TODAY, { days: 30 }); assert.ok(Object.values(none).every(v => v === null), JSON.stringify(none)); const empty = NUM.reckon(homes([]), TODAY, { days: 30, cur: 'CAD' }); assert.deepStrictEqual([empty.cancelled, empty.income, empty.length, empty.made, empty.occupancy], [null, null, null, [0, 0], [0, 90]], 'homes nobody booked are empty, which is a number');
    assert.strictEqual(NUM.reckon(homes(STAYS), TODAY, { days: 30, cur: 'CAD', worth: new Map() }).income, null, 'money of two currencies with no rate'); assert.deepStrictEqual([NUM.inOne({ CAD: 10 }, 'CAD', new Map()), NUM.inOne({ CAD: 10, USD: 5 }, 'USD', WORTH), NUM.inOne({ EUR: 1 }, 'USD', WORTH)], [10, 10, null]); assert.deepStrictEqual([NUM.mostIn(homes(STAYS), WORTH), NUM.mostIn([], WORTH)], ['CAD', '']);
  });

  const held = [born.idsOf, spaces.now, spaces.under, spaces.above]; const LIST = require('./9884069.menus').KeyResultNumbers, keys = NUM.KEYS; born.idsOf = async () => Object.fromEntries(keys.map((k, i) => [LIST[k].toLowerCase(), 900 + i]));
  const rated = [], app = (stays, more = {}) => NUM({ q: async () => [{ name: 'Tofino' }], read: async () => ({ today: TODAY, homes: homes(stays), worth: WORTH, channels: new Map() }), conns: async () => [{ id: 71, handle: 'GuestyCA', spaces: [10] }, { id: 72, handle: 'GuestyUS', spaces: [20], kin: [] }], direct: async () => new Set(['website']), key: c => c.toLowerCase(), now: () => TODAY * 864e5,
    ratings: async (me, how) => { rated.push(how); return { ok: true, rolling: how.connection === 'GuestyUS' ? { rating: null, of: 0 } : { rating: 9.123, of: 7 } }; }, ...more }), say = async (A, goal, how) => { const r = await A.say({ id: 1 }, goal, how); return r.list ? Object.fromEntries(r.list.map(x => [x.key, x.sign || x.unit ? [x.value, x.sign || x.unit] : x.value])) : r; };
  spaces.now = async () => ({ byId: new Map() }); spaces.under = (p, id) => (id === 1 ? [10, 20] : []); spaces.above = (p, id) => (id === 11 ? [10, 1] : id === 10 || id === 20 ? [1] : []);
  try {
    await test('of a goal of a project they are the homes shared with it, with one above it or under it', async () => {
      const A = app(STAYS); assert.deepStrictEqual((await say(A, {})).homes, 3); assert.deepStrictEqual([(await say(A, { space: 1 })).homes, (await say(A, { space: 10 })).homes, (await say(A, { space: 11 })).homes, (await say(A, { space: 20 })).homes], [3, 2, 2, 1]); assert.deepStrictEqual(await say(A, { space: 30 }), { none: true });
      assert.deepStrictEqual((await say(A, { space: 20 })).income, [8 * 120 * 0 + 5 * 120 + 3 * 60, 'USD'], 'in the currency these homes earn most in'); assert.deepStrictEqual((await say(A, { space: 20 }, { cur: 'CAD', keys: ['income'] })), { income: [5 * 240 + 3 * 120, 'CAD'] }, 'or in the one the key result counts in');
    });
    await test('of one that names a home or a city, those alone', async () => {
      const A = app(STAYS); assert.deepStrictEqual([(await say(A, { of: [2] })).homes, (await say(A, { of: [4], space: 20 })).homes], [1, 1]); assert.deepStrictEqual((await say(A, { of: [555] })).homes, 1, 'the cabin, in Tofino'); rated.length = 0; await say(A, { of: [2] }, { keys: ['rating'] }); assert.strictEqual(rated[0].listing, 'L1');
    });
    await test('how the apps of the site opened is a number of no home, for whoever may run its tests', async () => {
      const A = app(STAYS, { quick: async me => (me.id === 1 ? { share: 91.26, opened: 420 } : null) }); assert.deepStrictEqual((await A.say({ id: 1 }, { space: 10 }, { keys: ['quick'] })).list, [{ key: 'quick', value: 91.3, of: 420, days: 7, unit: '%', sign: '' }]); assert.deepStrictEqual(await A.say({ id: 2 }, {}, { keys: ['quick'] }), { none: true });
      const all = (await A.say({ id: 1 }, {})).list.map(x => x.key); assert.ok(all.includes('homes') && all.at(-1) === 'quick'); assert.ok(!(await A.say({ id: 2 }, {})).list.some(x => x.key === 'quick')); assert.deepStrictEqual((await app([], { quick: async () => ({ share: 90, opened: 20 }), read: async () => ({ today: TODAY, homes: [], worth: WORTH }) }).say({ id: 1 }, {})).list.map(x => x.key), ['quick'], 'where there is no home it stands alone');
    });
    await test('the ratings are those of Reviews, of the same homes, over more days', async () => {
      const A = app(STAYS); rated.length = 0; assert.deepStrictEqual(await say(A, { space: 10 }, { keys: ['rating', 'ratings'] }), { rating: [9.12, 'of 10'], ratings: 7 }); assert.deepStrictEqual(rated.map(r => [r.connection, r.from, r.to]), [['GuestyCA', '2026-10-02', '2026-12-31'], ['GuestyCA', '2026-12-01', '2026-12-31']]);
      assert.deepStrictEqual(await say(A, { space: 20 }, { keys: ['rating', 'ratings'] }), { ratings: 0 }, 'nobody rated them: no average, and none that rated'); assert.deepStrictEqual(await app(STAYS, { ratings: async () => ({ ok: true, loading: true }) }).say({ id: 1 }, {}, { keys: ['rating'] }), { loading: true });
    });
    await test('while the bookings are still being read it says so, and whoever has no homes has no numbers', async () => {
      assert.deepStrictEqual(await app([], { read: async () => ({ not: { loading: true } }) }).say({ id: 1 }, {}), { loading: true }); assert.deepStrictEqual(await app([], { read: async () => ({ not: { none: true } }) }).say({ id: 1 }, {}), { none: true });
      const { Refuse } = require('../publish'); assert.deepStrictEqual(await app([], { read: async () => { throw new Refuse('Sign in on the site first'); } }).say({ id: 1, viaKey: true }, {}), { none: true }); await assert.rejects(app([], { read: async () => { throw new Error('the database is away'); } }).say({ id: 1 }, {}));
      assert.deepStrictEqual([...await app([]).ids()].map(x => x[1]), keys); assert.deepStrictEqual([app([]).days('homes'), app([]).days('rating'), app([]).days('occupancy')], [undefined, 90, 30]);
    });
  } finally { [born.idsOf, spaces.now, spaces.under, spaces.above] = held; }
  if (!process.exitCode) console.log('the numbers of key results: ' + passed + ' tests passed');
})();
