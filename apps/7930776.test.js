// Upcoming, the first tab of Financials (apps/7930776.js): what the reservations ahead bring in, added up. Run: node apps/7930776.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), app = require('./7930776');
class Refuse extends Error {}
const WORTH = new Map([['USD', { code: 'USD', name: 'US Dollars', handle: 'USDollars', cover: '', worth: 1, day: '' }], ['CAD', { code: 'CAD', name: 'Canadian Dollars', handle: 'CanadianDollars', cover: '', worth: 0.7, day: '2026-12-28' }], ['EUR', { code: 'EUR', name: 'Euro', handle: 'Euro', cover: '' }]]), ME = { id: 7 };
let n = 0; const stay = (cur, ch, a, z, total, owner, cleaning, taxes, more = {}) => ({ id: ++n, h: 'S' + n, code: 'HM' + n, guest: 'Guest ' + n, in: a, out: z, nights: 3, ch, cur, listing: { h: 'L1', t: 'Loft ' + (n % 2 ? 'North' : 'South'), parent: '' }, total, owner, cleaning, taxes, ...more });
const STAYS = [stay('CAD', 'Airbnb', '2026-12-30', '2027-01-02', 1179.32, 1030.72, 63.8, -15.34), stay('CAD', 'Booking.com', '2026-12-26', '2026-12-29', 1742.34, 1248.37, 89, 272.01), stay('USD', 'Booking.com', '2026-12-28', '2026-12-30', 890.48, 544.33, 180, 124.48), stay('CAD', 'Manual', '2027-03-01', '2027-05-01', null, null, 0, 0)];
const world = (stays = STAYS, worth = WORTH, more = {}) => { const asked = []; return { asked, at: app({ pub: { Refuse }, rates: { of: async codes => { asked.push(codes); return worth; } }, portfolio: { ahead: async (me, how) => { asked.push(how); return { any: true, today: '2026-12-28', stays, ...more }; } } }) }; };
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  await test('each currency adds up by itself, and all of them in US dollars at what each is worth', async () => {
    const r = await world().at.page(ME, { day: '2026-12-28' }), [cad, usd] = r.currencies;
    assert.deepStrictEqual([r.n, r.now, r.today, r.lacks], [4, 2, '2026-12-28', []], 'staying now: whoever checked in on this day or before it');
    assert.deepStrictEqual([cad.code, cad.n, cad.worth, cad.day, cad.own], ['CAD', 3, 0.7, '2026-12-28', { total: 292166, owner: 227909, cleaning: 15280, taxes: 25667 }]); assert.deepStrictEqual(cad.sum, { total: 204516, owner: 159536, cleaning: 10696, taxes: 17967 });
    assert.deepStrictEqual([usd.code, usd.n, usd.own, usd.sum], ['USD', 1, { total: 89048, owner: 54433, cleaning: 18000, taxes: 12448 }, { total: 89048, owner: 54433, cleaning: 18000, taxes: 12448 }]);
    assert.deepStrictEqual(r.sum, { total: 293564, owner: 213969, cleaning: 28696, taxes: 30415 }); assert.strictEqual(await world().at.value(ME, { day: '2026-12-28' }), 2936, 'the number beside Financials is that sum, in whole dollars');
  });
  await test('a channel adds up what was booked through it in every currency, the one that brings in most first, and the channels come to the whole', async () => {
    const r = await world().at.page(ME); assert.deepStrictEqual(r.channels.map(x => [x.name, x.n, x.sum.total]), [['Booking.com', 2, 211012], ['Airbnb', 1, 82552], ['Manual', 1, 0]]);
    assert.deepStrictEqual(r.channels[0].own, [{ code: 'CAD', total: 174234 }, { code: 'USD', total: 89048 }]); assert.strictEqual(r.channels.reduce((t, x) => t + x.sum.total, 0), r.sum.total);
  });
  await test('the list begins with the soonest check-in, in the currency it was booked in; a channel, a currency or words narrow it and nothing over it', async () => {
    const { at } = world(), r = await at.page(ME), of = async f => { const x = await at.page(ME, f); assert.deepStrictEqual([x.n, x.sum], [r.n, r.sum]); return [x.rows.map(b => b.code), x.found]; };
    assert.deepStrictEqual(r.rows.map(b => [b.code, b.cur, b.total, b.owner, b.cleaning, b.taxes, b.now]), [['HM2', 'CAD', 174234, 124837, 8900, 27201, true], ['HM3', 'USD', 89048, 54433, 18000, 12448, true], ['HM1', 'CAD', 117932, 103072, 6380, -1534, undefined], ['HM4', 'CAD', null, null, 0, 0, undefined]]); assert.strictEqual(r.found, undefined);
    assert.deepStrictEqual(await of({ channel: 'booking.com' }), [['HM2', 'HM3'], { n: 2, own: [{ code: 'CAD', total: 174234 }, { code: 'USD', total: 89048 }] }]); assert.deepStrictEqual(await of({ currency: 'USD' }), [['HM3'], { n: 1, own: [{ code: 'USD', total: 89048 }] }]);
    assert.deepStrictEqual((await of({ q: 'loft NORTH hm1' }))[0], ['HM1']); assert.deepStrictEqual(await of({ q: 'nobody' }), [[], { n: 0, own: [] }]);
  });
  await test('it goes on where the page left it', async () => {
    const many = Array.from({ length: 130 }, (_, i) => stay('USD', 'Airbnb', '2027-01-01', '2027-01-0' + (2 + i % 7), 10, 8, 1, 1)), { at } = world(many), seen = []; let r, turns = 0;
    do { r = await at.page(ME, { skip: String(seen.length) }); seen.push(...r.rows.map(b => b.code)); turns++; } while (r.more);
    assert.deepStrictEqual([turns, seen.length, new Set(seen).size], [3, 130, 130]);
  });
  await test('a currency nobody has a rate for is in no sum but its own, and is named; until a rate that is to come is there, there is no number', async () => {
    const r = await world([STAYS[2], stay('EUR', 'Vrbo', '2026-12-29', '2026-12-31', 100, 80, 10, 5)]).at.page(ME); assert.deepStrictEqual([r.lacks, r.sum.total, r.currencies.map(c => [c.code, c.own.total, c.sum.total])], [['EUR'], 89048, [['USD', 89048, 89048], ['EUR', 10000, 0]]]);
    assert.strictEqual(await world([STAYS[2], stay('EUR', 'Vrbo', '2026-12-29', '2026-12-31', 100, 80, 10, 5)]).at.value(ME), null); assert.strictEqual(await world([STAYS[2], stay('XAF', 'Vrbo', '2026-12-29', '2026-12-31', 100, 80, 10, 5)]).at.value(ME), 890, 'one Mench knows no currency by is left out');
  });
  await test('it is for whoever may change the listings, signed in on the site; while they are read nothing is said yet', async () => {
    const none = world([], WORTH, { any: false }), busy = app({ pub: { Refuse }, rates: { of: async () => WORTH }, portfolio: { ahead: async () => null } });
    assert.deepStrictEqual([(await none.at.page(ME)).may, await none.at.value(ME), (await busy.page(ME)).loading, await busy.value(ME), await world().at.value({ id: 7, viaKey: 1 })], [false, 0, true, null, 0]); await assert.rejects(world().at.page({ id: 7, viaKey: 1 }), Refuse); await assert.rejects(world().at.page(null), Refuse);
    const w = world(); await w.at.page(ME, { day: '2026-12-28' }); assert.deepStrictEqual(w.asked, [{ day: '2026-12-28', wait: undefined, action: 'MayReadEarnings' }, ['CAD', 'USD']], 'the day is the one of whoever asks, and only the currencies there are are asked for');
  });
  await test('the parts of a total payout add up to it: what its channel keeps where the payout still holds that, its taxes, its cleaning, what the management keeps, what the homeowner gets, and the rest', async () => {
    const adds = x => x.fee + x.taxes + x.cleaning + x.commission + x.owner + x.rest;
    const a = app.split({ due: 115000, fee: 15000, keeps: 15000, taxes: 15000, cleaning: 10000, commission: 115000, owner: 100000 }), b = app.split({ due: 84500, fee: 15500, keeps: 0, taxes: -500, cleaning: 10000, commission: 9000, owner: null });
    assert.deepStrictEqual([a.total, a.fee, a.commission, a.rest, a.early, a.mute, a.bare, adds(a)], [115000, 15000, 0, -25000, 0, true, false, 115000], 'a commission that is the whole payout says nothing, and below zero the homeowner gets more than is left');
    assert.deepStrictEqual([b.fee, b.commission, b.owner, b.rest, b.early, b.mute, b.bare, adds(b)], [0, 9000, 0, 66000, 15500, false, true, 84500], 'what a channel took before the total is no part of it');
    const t = app.tally([{ cur: 'USD', ch: 'Airbnb', home: { h: 'Loft', t: 'Loft' }, ...b }, { cur: 'CAD', ch: 'Booking.com', home: { h: 'Barn', t: 'Barn' }, ...a }, { cur: 'CAD', ch: 'Booking.com', home: { h: 'Barn', t: 'Barn' }, ...a }], WORTH, app.PARTS);
    assert.deepStrictEqual([t.homes.map(x => [x.h, x.n, x.sum.total, adds(x.sum)]), adds(t.sum) === t.sum.total, t.early, t.mute, t.bare], [[['Barn', 2, 161000, 161000], ['Loft', 1, 84500, 84500]], true, { sum: 15500, channels: ['Airbnb'] }, 2, 1], 'by listing, and what the PMS leaves unsaid is counted');
  });
  console.log(process.exitCode ? 'upcoming: some tests failed' : 'upcoming: ' + passed + ' tests passed');
})();
