// Direct Rentals (apps/7816010.js): what a month comes to, what is an amount, who may choose and change, and what is written. On a stand-in ledger. Run: node apps/7816010.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), app = require('./7816010');
class Say extends Error {} class Refuse extends Error {}
const ID = { directrental: 1, directrentalrent: 2, directrentalhydro: 3, directrentaldeposit: 4, directrentallandlord: 5 }, SITE = { id: 9 }, ME = { id: 7 };
// one house with two rooms, and a listing by itself; a stay is parked on the house
const LISTINGS = [{ id: 10, h: 'House', t: 'House', up: 0, multi: true, cur: 'CAD' }, { id: 11, h: 'RoomA', t: 'Room A', up: 10, cur: 'CAD' }, { id: 12, h: 'RoomB', t: 'Room B', up: 10, cur: 'CAD' }, { id: 20, h: 'Loft', t: 'Loft', up: 0, cur: 'USD' }];
const STAYS = [{ listing: 11, in: '2026-12-02', paid: 1000, cur: 'CAD' }, { listing: 12, in: '2026-12-31', paid: 500.5, cur: 'CAD' }, { listing: 10, in: '2026-11-30', paid: null, cur: 'CAD' }, { listing: 20, in: '2026-07-01', paid: 90, cur: 'USD' }, { listing: 20, in: '2026-07-09', paid: 70, cur: 'CAD' }];
function world({ any = true } = {}) {
  const links = []; let id = 100;
  const run = async (sql, args) => { if (!/mench\.append/.test(sql)) return { rows: [] };
    if (args[6]) links.find(l => l.id === args[6]).gone = true; else links.push({ id: ++id, by: args[1], of: args[3], listing: args[4], value: args[5] }); return { rows: [] }; };
  const live = () => links.filter(l => !l.gone), asked = [];
  const at = app({ q: async () => [], pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, born: { idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), ID[h.toLowerCase()]])) },
    portfolio: { payouts: async (me, entities, span) => { asked.push(span); return { any, listings: LISTINGS, links: live().filter(l => entities.includes(l.of)), stays: span.from ? STAYS : [] }; } } });
  return { at, live, asked };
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
    assert.deepStrictEqual(x.months.map(m => m.net), [-1000, -1000, -1000, -1000, -1000, -499.5], 'not what the other room earned'); assert.deepStrictEqual(r.choices.map(c => [c.h, c.up, c.multi, c.on]), [['House', '', true, undefined], ['RoomA', 'House', undefined, undefined], ['RoomB', 'House', undefined, true], ['Loft', '', undefined, undefined]]);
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
  await test('nobody but a member signed in on the site, and nothing for whoever looks after no listing', async () => {
    const w = world({ any: false }); await assert.rejects(w.at.page(null, {}), Refuse); await assert.rejects(w.at.page({ id: 7, viaKey: true }, {}), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'choose', on: ['Loft'] }), Refuse);
    const r = await w.at.page(ME, {}); assert.deepStrictEqual([r.may, r.rows, r.choices], [false, [], []]); await assert.rejects(w.at.act(SITE, ME, { do: 'choose', on: ['Nowhere'] }), Refuse);
  });
  console.log('Direct Rentals: ' + passed + ' tests passed');
})();
