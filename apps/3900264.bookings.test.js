// Where a booking stands, how a listing is built and which booking site a channel is (apps/3900264.bookings.js). Run: node apps/3900264.bookings.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), at = require('./3900264.bookings');
// A stand-in Mench: entities by id, each with every name it was ever called (the last is today's), and what stands under each
const LEGEND = () => ({
  born: { bookingstages: 1, pmslistingtype: 2 },
  names: { 11: ['Asked'], 12: ['Held'], 13: ['Confirmed'], 16: ['Not going ahead'], 21: ['Inquiry'], 22: ['Confirmed'], 23: ['Canceled', 'Annulée'], 24: ['Something New'], 31: ['Single Unit'], 32: ['Multi-Unit', 'Several units'], 19976: ['Airbnb'], 30372: ['Booking.com', 'Booking'], 30373: ['VRBO', 'Vrbo'], 41: ['hopper', 'Hopper'], 42: ['Direct', 'Our own page'], 43: ['Booking.com'] },
  under: { 1: [[11, 'bookingasked'], [12, 'bookingheld'], [13, 'bookingsure'], [16, 'bookingoff']], 2: [[31, 'pmslistingtypesingle'], [32, 'pmslistingtypemulti']], 11: [[21, 'pmsreservationinquiry']], 13: [[22, 'pmsreservationconfirmed']], 16: [[23, 'pmsreservationcanceled']], 12: [] } });
const asks = L => async (sql, args) => {
  if (/split_part\(c\.value, E'\n', 3\)/.test(sql)) return args[0].flatMap(id => (L.names[id] || []).map(name => ({ id, name })));
  if (/l\.entity_in AS list/.test(sql)) return args[0].flatMap(list => (L.under[list] || []).map(([id, born]) => ({ list, id, handle: 'H' + id, name: L.names[id].at(-1), born })));
  if (/FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].map(id => ({ id, handle: 'H' + id, name: 'n' }));
  return (args[0] || []).filter(h => L.born[String(h).replace(/^@/, '').toLowerCase()]).map(h => { const b = String(h).replace(/^@/, '').toLowerCase(); return { h: b, handle: b, born: b, id: L.born[b], entity_in: L.born[b] }; });
};
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  const born = require('../born'), was = born.idsOf; let L = LEGEND();
  born.idsOf = async (q, handles) => Object.fromEntries(handles.map(h => [h.toLowerCase(), L.born[h.toLowerCase()]]).filter(x => x[1]));

  await test('a status decides by the stage it stands under, and a renamed one is the same status', async () => {
    await at.read(asks(L));
    assert.deepStrictEqual(['Inquiry', 'CONFIRMED', 'Canceled', 'Annulée'].map(at.stageOf), ['asked', 'sure', 'off', 'off'], 'by every name it was ever called');
    assert.deepStrictEqual([at.taken('Annulée'), at.taken('confirmed'), at.sure('confirmed'), at.wasSure('confirmed'), at.taken('inquiry')], [false, true, true, true, false]);
  });
  await test('a status nobody placed holds its nights and is not confirmed: no night is freed, and no guest is told', async () => {
    for (const s of ['Something New', '', undefined, 'constructor']) assert.deepStrictEqual([at.taken(s), at.sure(s), at.wasSure(s)], [true, false, false], String(s));
  });
  await test('a status moved to another stage decides otherwise from then on', async () => {
    L = LEGEND(); L.under[12] = [[22, 'pmsreservationconfirmed']]; L.under[13] = [];
    await at.read(asks(L)); assert.deepStrictEqual([at.stageOf('Confirmed'), at.sure('Confirmed'), at.taken('Confirmed')], ['held', false, true]);
  });
  await test('how a listing is built is known by its entity, whatever it is called', async () => {
    L = LEGEND(); await at.read(asks(L)); assert.deepStrictEqual(['Multi-Unit', 'several units', 'Single Unit', 'a word nobody knows'].map(at.builtOf), ['multi', 'multi', 'single', 'single']);
  });
  await test('a site that takes the guest\'s money itself is one placed under @PaidWhereBooked, by every name it had', async () => {
    L = LEGEND(); const ask = asks(L); assert.strictEqual(await at.paidThere(ask, 'Airbnb'), null, 'where Mench says nothing of it');
    L.born.paidwherebooked = 3; L.names[3] = ['Paid there']; L.under[3] = [[19976, 'airbnb']]; const at2 = asks(L);
    const got = await at.paidThere(at2, 'airbnb'); assert.strictEqual(got && got.id, 3); assert.deepStrictEqual([await at.paidThere(at2, 'Booking.com'), await at.paidThere(at2, '')], [null, null]);
  });
  await test('a booking site is known by every name it had, and two channels of one name are one site', async () => {
    await at.readSites(asks(L), [43, 41, 42, 19976, 30372, 30373]);
    assert.deepStrictEqual(['Airbnb', 'Booking.com', 'Booking', 'bookingcom', 'VRBO', 'vrbo'].map(at.siteOf), ['airbnb', 'bookingcom', 'bookingcom', 'bookingcom', 'vrbo', 'vrbo']);
    assert.strictEqual(at.siteOf('hopper'), at.siteOf('Hopper')); assert.strictEqual(at.siteOf('Our own page'), 'direct'); assert.strictEqual(at.siteOf('never met'), 'nevermet');
  });
  await test('where Mench does not say yet, nothing is judged: it waits until it does', async () => {
    const full = LEGEND(); L = { ...LEGEND(), born: { pmslistingtype: 2 } }; let done = false;
    const going = at.read((sql, args) => asks(L)(sql, args)).then(() => { done = true; });
    await new Promise(r => setTimeout(r, 60)); assert.strictEqual(done, false); L = full; await going; assert.strictEqual(at.stageOf('canceled'), 'off');
  });
  born.idsOf = was;
  // the code that reads bookings holds no status of its own
  const fs = require('fs'), path = require('path');
  await test('no other file decides by the word of a status', () => {
    for (const f of ['apps/3900176.js', 'apps/7691979.checkout.js', 'apps/7691979.js', 'apps/3900264.page.js', 'apps/3900264.js'].filter(f => fs.existsSync(path.join(__dirname, '..', f)))) {
      const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
      assert.ok(!/inquir|declin|awaiting payment|checked in/i.test(src.replace(/[STHM]x\('\w*', "[^"]*"/g, '')), f + ' names a status: apps/3900264.bookings.js says what each decides'); }
  });
  console.log('bookings: ' + passed + ' tests passed');
})();
