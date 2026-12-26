// Arbitrage (apps/7816010.js): what a month comes to, what is an amount, who may choose and change, and what is written. On a stand-in ledger. Run: node apps/7816010.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), app = require('./7816010');
class Say extends Error {} class Refuse extends Error {}
const ID = { directrental: 1, directrentalrent: 2, directrentalhydro: 3, directrentaldeposit: 4, directrentallandlord: 5 }, SITE = { id: 9 }, ME = { id: 7 };
// one house with two rooms, a listing by itself, and that one listed again; a stay is parked on the house
const LISTINGS = [{ id: 10, h: 'House', t: 'House', up: 0, multi: true, cur: 'CAD', street: '1 Main Street' }, { id: 11, h: 'RoomA', t: 'Room A', up: 10, cur: 'CAD' }, { id: 12, h: 'RoomB', t: 'Room B', up: 10, cur: 'CAD' }, { id: 20, h: 'Loft', t: 'Loft', up: 0, cur: 'USD' }, { id: 21, h: 'LoftB', t: 'Loft B', up: 0, cur: 'USD', inactive: true }];
const STAYS = [{ listing: 21, in: '2026-07-20', paid: 40, cur: 'USD' }, { listing: 11, in: '2026-12-02', paid: 1000, cur: 'CAD' }, { listing: 12, in: '2026-12-31', paid: 500.5, cur: 'CAD' }, { listing: 10, in: '2026-11-30', paid: null, cur: 'CAD' }, { listing: 20, in: '2026-07-01', paid: 90, cur: 'USD' }, { listing: 20, in: '2026-07-09', paid: 70, cur: 'CAD' }];
function world({ any = true, ties = [] } = {}) {      // ties: which are mapped to one another as one home, each by one of the two kinds
  const links = []; let id = 100;
  const run = async (sql, args) => { if (!/mench\.append/.test(sql)) return { rows: [] };
    if (args[6]) links.find(l => l.id === args[6]).gone = true; else links.push({ id: ++id, by: args[1], of: args[3], listing: args[4], value: args[5] }); return { rows: [] }; };
  const live = () => links.filter(l => !l.gone), asked = [];
  const at = app({ q: async () => [], pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, born: { idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), ID[h.toLowerCase()]])) },
    portfolio: { payouts: async (me, entities, span) => { asked.push(span); return { any, ties, listings: LISTINGS, links: live().filter(l => entities.includes(l.of)), stays: span.from ? STAYS : [] }; } } });
  return { at, live, asked, ties };
}
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  await test('the six months up to the one a day is in, over a new year too', () => {
    assert.deepStrictEqual(app.monthsTo('2026-12-24'), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    assert.deepStrictEqual(app.monthsTo('2027-02-01'), ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
  });
  await test('a stay counts whole in the month it checks in, less the rent and the hydro; what is not set is zero', () => {
    const [nov, dec] = app.earned(['2026-11', '2026-12'], STAYS.filter(s => s.listing < 20), { rent: 1200, hydro: 100.25, cur: 'CAD' });
    assert.deepStrictEqual([dec.stays, dec.income, dec.net], [2, 1500.5, 200.25]); assert.deepStrictEqual([nov.stays, nov.income, nov.unpaid, nov.net], [1, 0, 1, -1300.25]);
    assert.strictEqual(app.earned(['2026-12'], STAYS.filter(s => s.listing < 20))[0].net, 1500.5);
    const [july] = app.earned(['2026-07'], STAYS.filter(s => s.listing === 20), { cur: 'USD' }); assert.deepStrictEqual([july.stays, july.income, july.other], [1, 90, 1], 'another currency is not added up');
  });
  await test('an amount as it is typed', () => {
    assert.deepStrictEqual(['3,200.50', '$3200', ' 45 ', '0', ''].map(app.amountOf), [3200.5, 3200, 45, 0, null]);
    for (const bad of ['abc', '-5', '1.234', '3200 a month', '99999999999']) assert.strictEqual(app.amountOf(bad), undefined, bad);
  });
  await test('a listing chosen is a line with its terms and its own months, and a unit says which house it is of', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'choose', on: ['RoomB'] });
    await w.at.act(SITE, ME, { do: 'set', listing: 'roomb', what: 'rent', value: '1,000' }); await w.at.act(SITE, ME, { do: 'set', listing: 'RoomB', what: 'landlord', value: ' Ann\r\nann@example.com ' });
    const r = await w.at.page(ME, { day: '2026-12-24' }); assert.strictEqual(r.rows.length, 1);
    const x = r.rows[0]; assert.deepStrictEqual([x.t, x.up, x.cur, x.rent, x.hydro, x.deposit, x.landlord], ['Room B', 'House', 'CAD', 1000, null, null, 'Ann\nann@example.com']);
    assert.deepStrictEqual(x.months.map(m => m.net), [-1000, -1000, -1000, -1000, -1000, -499.5], 'not what the other room earned'); assert.deepStrictEqual(r.choices.map(c => [c.h, c.up, c.multi, c.on]), [['House', '', true, undefined], ['RoomA', 'House', undefined, undefined], ['RoomB', 'House', undefined, true], ['Loft', '', undefined, undefined], ['LoftB', '', undefined, undefined]]);
    assert.deepStrictEqual(w.asked.pop(), { from: '2026-07-01', to: '2026-12-31' }); assert.strictEqual(await w.at.count(ME), 1);
    assert.ok(w.live().every(l => l.by === ME.id), 'written as the member');
  });
  await test('a value changed is written over the old one, the same again writes nothing, and an empty one is taken back', async () => {
    const w = world(), set = value => w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'hydro', value }); await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] });
    assert.strictEqual((await set('80')).chains, 1); assert.strictEqual((await set('80.00')).chains, 0); assert.strictEqual((await set('95.5')).chains, 2);
    assert.deepStrictEqual(w.live().filter(l => l.of === 3).map(l => l.value), ['95.5']); assert.strictEqual((await set('')).chains, 1); assert.strictEqual(w.live().filter(l => l.of === 3).length, 0);
    await assert.rejects(set('a lot'), Say); await assert.rejects(w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'landlord', value: 'x'.repeat(4001) }), Say);
  });
  await test('a multi-unit is never chosen, only its units are', async () => {
    const w = world(); await assert.rejects(w.at.act(SITE, ME, { do: 'choose', on: ['RoomA', 'House'] }), e => e instanceof Say && /House is a multi-unit/i.test(e.message)); assert.strictEqual(w.live().length, 0, 'nothing of it is written');
    await w.at.act(SITE, ME, { do: 'choose', on: ['RoomA', 'RoomB', 'Loft'] }); assert.deepStrictEqual((await w.at.page(ME, { day: '2026-12-24' })).rows.map(x => x.t), ['Room A', 'Room B', 'Loft']);
  });
  await test('taking one off is confirmed, and keeps what was written of it', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '2000' });
    await assert.rejects(w.at.act(SITE, ME, { do: 'choose', off: ['Loft'] }), Say); await w.at.act(SITE, ME, { do: 'choose', off: ['Loft'], confirmed: true }); assert.strictEqual((await w.at.page(ME, {})).rows.length, 0);
    await assert.rejects(w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '1' }), Say, 'nothing is set on a listing that is none');
    await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] }); assert.strictEqual((await w.at.page(ME, {})).rows[0].rent, 2000);
  });
  await test('listings mapped to one another are one rental: chosen by any of them, on one line, with one rent and what each earned added up', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 20, b: 21 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB', 'Loft'] }); assert.strictEqual(w.live().length, 0, 'the mapping says it, so no mark is written');
    await w.at.act(SITE, ME, { do: 'set', listing: 'LoftB', what: 'rent', value: '30' }); const r = await w.at.page(ME, { day: '2026-12-24' }); assert.strictEqual(r.rows.length, 1); assert.deepStrictEqual([await w.at.count(ME), r.on, r.all], [2, 2, 4], 'both of its listings are counted, of the four that can be rented');
    const x = r.rows[0], july = x.months[0]; assert.deepStrictEqual([x.h, x.rent, july.month, july.stays, july.income, july.net], ['Loft', 30, '2026-07', 2, 130, 100]); assert.deepStrictEqual(x.each.map(e => [e.t, ...e.months[0]]), [['Loft', 90, 1], ['Loft B', 40, 1]]);
    assert.deepStrictEqual(r.choices.filter(c => !c.up && !c.multi), [{ h: 'Loft', t: 'Loft', up: '', multi: undefined, on: true, mapped: true, off: undefined, inactive: undefined, n: 2, with: ['Loft B'] }], 'one box for the home, active as long as one of its listings is');
  });
  await test('mapped as the same rental, listings are rented for as long as they are; mapped as one tenancy they are chosen; and one Genie is off for says so', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 20, b: 21 }] }), row = async () => (await w.at.page(ME, { day: '2026-12-24' })).rows.map(x => [x.t, x.rent]); assert.deepStrictEqual(await row(), [['Loft', null]]);
    await assert.rejects(w.at.act(SITE, ME, { do: 'choose', off: ['Loft'], confirmed: true }), e => e instanceof Say && /how it is mapped/.test(e.message)); await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '9' }); assert.deepStrictEqual(await row(), [['Loft', 9]]);
    const was = w.ties.pop(); assert.deepStrictEqual([await row(), await w.at.count(ME)], [[], 0]); w.ties.push({ ...was, kind: 'SameTenancy' }); assert.deepStrictEqual(await row(), []); w.ties[0].kind = 'SameRentalUnit'; assert.deepStrictEqual(await row(), [['Loft', 9]], 'and what was written of it is there again');
    LISTINGS[3].off = true; const one = (await w.at.page(ME, {})); assert.strictEqual(one.choices.find(c => c.t === 'Loft').off, undefined, 'on for one of them'); w.ties.length = 0; const two = await w.at.page(ME, {}); assert.deepStrictEqual([two.choices.find(c => c.t === 'Loft').off, two.on, two.all], [true, 0, 3]); delete LISTINGS[3].off;
  });
  await test('what was written of two listings before they were mapped: the newest says, the next change writes over both, and apart each is its own again', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'LoftB', what: 'rent', value: '10' }); await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '20' });
    w.ties.push({ id: 1, a: 20, b: 21 }); const row = async () => (await w.at.page(ME, { day: '2026-12-24' })).rows.map(x => [x.t, x.rent]); assert.deepStrictEqual(await row(), [['Loft', 20]]);
    assert.strictEqual((await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '25' })).chains, 3); assert.deepStrictEqual(w.live().filter(l => l.of === 2).map(l => [l.listing, l.value]), [[21, '25']], 'on the listing it was chosen by first');
    w.ties.length = 0; assert.deepStrictEqual(await row(), [['Loft', null], ['Loft B', 25]]); w.ties.push({ id: 1, a: 20, b: 21 });
    await w.at.act(SITE, ME, { do: 'choose', off: ['Loft'], confirmed: true }); assert.deepStrictEqual(await row(), []); assert.strictEqual(w.live().filter(l => l.of === 1).length, 0, 'taken off whole');
  });
  await test('a multi-unit that is mapped brings its units, and what is parked on it: one line for all of them, each stay counted once', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameTenancy', a: 10, b: 20 }, { id: 2, kind: 'SameRentalUnit', a: 20, b: 21 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['House'] }); 
    await w.at.act(SITE, ME, { do: 'set', listing: 'RoomB', what: 'rent', value: '100' }); const r = await w.at.page(ME, { day: '2026-12-24' }), [x] = r.rows; assert.strictEqual(r.rows.length, 1); assert.deepStrictEqual([x.h, x.at, x.rent, x.each.map(e => e.t)], ['House', '1 Main Street', 100, ['House', 'Loft', 'Loft B']]);
    const [nov, dec] = x.months.slice(4); assert.deepStrictEqual([nov.stays, nov.unpaid, dec.stays, dec.income, dec.net], [1, 1, 2, 1500.5, 1400.5]); assert.deepStrictEqual(x.each.map(e => e.months[5]), [[1500.5, 2], [0, 0], [0, 0]], 'the rooms count under their house');
    assert.deepStrictEqual(r.choices, [{ h: 'House', t: 'House', up: '', multi: undefined, on: true, mapped: true, off: undefined, inactive: undefined, n: 4, with: ['Loft', 'Loft B'] }], 'one box for all of them');
  });
  await test('a multi-unit that is mapped by itself is one line, which says what each of its units earned', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameTenancy', a: 10, b: 11 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['RoomB'] }); const r = await w.at.page(ME, { day: '2026-12-24' });
    assert.deepStrictEqual(r.rows.map(x => [x.t, x.each.map(e => [e.t, ...e.months[5]])]), [['House', [['Room A', 1000, 1], ['Room B', 500.5, 1]]]]); assert.deepStrictEqual(r.choices.map(c => [c.t, c.multi, c.on, c.with]), [['House', undefined, true, ['Room A', 'Room B']], ['Loft', undefined, undefined, undefined], ['Loft B', undefined, undefined, undefined]]);
  });
  await test('nobody but a member signed in on the site, and nothing for whoever looks after no listing', async () => {
    const w = world({ any: false }); await assert.rejects(w.at.page(null, {}), Refuse); await assert.rejects(w.at.page({ id: 7, viaKey: true }, {}), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'choose', on: ['Loft'] }), Refuse);
    const r = await w.at.page(ME, {}); assert.deepStrictEqual([r.may, r.rows, r.choices], [false, [], []]); await assert.rejects(w.at.act(SITE, ME, { do: 'choose', on: ['Nowhere'] }), Refuse);
  });
  console.log('Arbitrage: ' + passed + ' tests passed');
})();
