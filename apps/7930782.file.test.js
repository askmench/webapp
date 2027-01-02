// Payouts from a file somebody drops in (apps/7930782.file.js): which column holds what, what came in by it, which reservation each row is for, and how it is brought in. On a stand-in Mench.
// Run: node apps/7930782.file.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), File = require('./7930782.file'), { dayNo } = require('./7930787.pace'), { look, read, whose, dayIn, dayFirst, centsIn } = File;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const csv = t => t.trim().split('\n').map(l => l.split(';').map(c => c.trim())), all = (rows, title = 'File') => { const { head, map } = look(rows.slice(0, 12)); return { head, map, ...read({ rows: rows.slice(head + 1), map, heads: rows[head], title }) }; };
const AIRBNB = csv(`Date;Arriving by date;Type;Confirmation code;Booking date;Start date;End date;Nights;Guest;Listing;Details;Reference code;Currency;Amount;Paid out;Service fee
  12/27/2026;12/29/2026;Payout;;;;;;;;Transfer to an account;G-1;CAD;;1,234.56;
  12/27/2026;;Reservation;HMAB12CD34;11/02/2026;12/26/2026;12/30/2026;4;Ann;Sunny Loft;;;CAD;617.28;;18.90
  12/27/2026;;Reservation;HMZZ12CD34;11/02/2026;12/26/2026;12/28/2026;2;Bo;Sunny Shed;;;CAD;617.28;;18.90`);
const BOOKING = csv(`Type;Reference number;Check-in;Checkout;Guest name;Currency;Amount;Commission;Payments Service Fee;Net;Payout date;Payout ID
  Reservation;4012345678;2026-12-10;2026-12-12;Ann;CAD;500.00;-75.00;-7.00;418.00;2026-12-17;P1
  Reservation;4012345679;2026-12-10;2026-12-12;Bo;CAD;900.00;-135.00;-12.60;752.40;2026-12-17;P1`);
const TD = csv(`12/15/2026;AIRBNB PAYMENTS 4977 MSP;;1,234.56;5,000.00
  12/16/2026;COFFEE HOUSE 12;4.50;;4,995.50
  12/17/2026;BOOKING.COM B.V. 991;;1,170.40;6,165.90`);
const stay = (code, name, a, z, due, more = {}) => ({ code, name, a: dayNo(a), z: dayNo(z), due, cur: 'CAD', l: { t: 'Loft', own: [70] }, ...more });

(async () => {
  await test('a day and a sum are read as people write them', () => {
    assert.deepStrictEqual(['2026-12-27', '20261227', '12/27/2026 10:22', 'Dec 27, 2026', '27-Dec-2026', '27.12.26'].map(v => dayIn(v, v[2] === '.')), Array(6).fill('2026-12-27')); assert.deepStrictEqual(['hello', '1234.50', '13/13/2026', '2026-02-30', ''].map(v => dayIn(v)), ['', '', '', '', '']);
    assert.deepStrictEqual([['03/04/2026', '27/12/2026'], ['03/04/2026', '12/27/2026'], ['03/04/2026']].map(dayFirst), [true, false, false], 'one day that can be read in no other way says it of the whole file');
    assert.deepStrictEqual(['1,204.50', 'CA$1,204.50', '1.204,50', '$35', '(35.00)', '-35.00', '− 7.10', '1,204', '100 CAD', '5%', 'Loft', ''].map(centsIn), [120450, 120450, 120450, 3500, -3500, -3500, -710, 120400, 10000, null, null, null]);
  });
  await test('which column holds what is said by the names over them, wherever that row stands, and where none does by what stands in them', () => {
    const at = (rows, k) => { const { map } = look(rows); return map.indexOf(k); }; assert.deepStrictEqual(['TransactionDate', 'TransactionAmount', 'TransactionReservation', 'TransactionCategory', 'CheckInDate', 'Currency'].map(k => at(AIRBNB, k)), [0, 13, 3, 2, 5, 12]); assert.deepStrictEqual(['TransactionDate', 'TransactionAmount', 'TransactionReservation', 'CheckInDate', 'CheckOutDate'].map(k => at(BOOKING, k)), [10, 9, 1, 2, 3], 'what was paid out goes before the whole price, and the day of the payout before any other');
    const late = look([['My bank', ''], ['Made on 2026-12-31', ''], ...BOOKING]); assert.deepStrictEqual([late.head, late.map[9]], [2, 'TransactionAmount']); const bare = look(TD); assert.deepStrictEqual([bare.head, bare.map], [-1, ['TransactionDate', 'TransactionText', '', 'TransactionAmount', '']], 'what came in stands after what went out, and before the balance');
    const rbc = look(csv(`Account Type;Account Number;Transaction Date;Cheque Number;Description 1;Description 2;CAD$;USD$
      Chequing;123;12/15/2026;;AIRBNB;PAYMENT;1234.56;`)); assert.deepStrictEqual(rbc.map, ['', 'TransactionAccount', 'TransactionDate', '', 'TransactionText', 'TransactionDetails', 'TransactionAmount', '']);
  });
  await test('only money that came in is read, each known by what its file says of it, and not by what the file is called', () => {
    const a = all(AIRBNB, 'airbnb 2026'); assert.deepStrictEqual([a.came.length, a.out, a.odd, a.came.map(x => [x.day, x.cents, x.cur, x.code, x.text, x.details, x.acct])], [2, 1, 0, [['2026-12-27', 61728, 'CAD', 'HMAB12CD34', 'Reservation HMAB12CD34', 'airbnb 2026', 'airbnb 2026'], ['2026-12-27', 61728, 'CAD', 'HMZZ12CD34', 'Reservation HMZZ12CD34', 'airbnb 2026', 'airbnb 2026']]], 'a file that says nothing of who paid is of whom its name says');
    assert.deepStrictEqual(all(AIRBNB, 'other').came.map(x => x.id), a.came.map(x => x.id)); assert.strictEqual(new Set(a.came.map(x => x.id)).size, 2); const t = all(TD, 'Chequing'); assert.deepStrictEqual([t.came.map(x => [x.day, x.cents, x.text, x.details, x.acct]), t.out], [[['2026-12-15', 123456, 'AIRBNB PAYMENTS 4977 MSP', '', 'Chequing'], ['2026-12-17', 117040, 'BOOKING.COM B.V. 991', '', 'Chequing']], 1]);
    assert.strictEqual(all(csv(`Transaction Date;Description 1;CAD$
      12/15/2026;AIRBNB;10.00`)).came[0].cur, 'CAD', 'a column may be called as its currency');
    const of = who => read({ rows: [['2026-12-15', 'Payout 7', '10.00'], ['2026-12-16', 'AIRBNB', '11.00']], map: ['TransactionDate', 'TransactionText', 'TransactionAmount'], title: 'report', who }).came; assert.deepStrictEqual([of('Vrbo').map(x => x.details), of('').map(x => x.details)], [['Vrbo', ''], ['', '']], 'who paid, as somebody says it, holds for the rows that do not say so themselves'); assert.deepStrictEqual(of('Vrbo').map(x => x.id), of('').map(x => x.id));
  });
  await test('a row is for the reservation it names, or for the only one of its channel on the days it says', () => {
    const stays = [stay('HMAB12CD34', 'Airbnb', '2026-12-26', '2026-12-30', 61728), stay('BC-1', 'Booking.com', '2026-12-10', '2026-12-12', 42000), stay('BC-2', 'Booking.com', '2026-12-10', '2026-12-12', 76000), stay('HM9', 'Airbnb', '2026-12-10', '2026-12-12', 41800)];
    assert.deepStrictEqual(whose(all(AIRBNB, 'airbnb').came, stays).map(x => [x.code, !!x.stay]), [['HMAB12CD34', true], ['HMZZ12CD34', false]]); assert.deepStrictEqual(whose(all(BOOKING, 'Booking.com payouts').came, stays).map(x => [x.code, x.details]), [['BC-1', 'Booking.com payouts · 4012345678'], ['BC-2', 'Booking.com payouts · 4012345679']], 'of two on one day the one whose sum it is near');
    assert.deepStrictEqual(whose(all(BOOKING, 'Booking.com payouts').came, [stays[1], stay('BC-3', 'Booking.com', '2026-12-10', '2026-12-12', 42500)]).map(x => x.stay), [null, null], 'and of two it may be either is none');
  });
  await test('what came in is told before anything is written, without what another source has already, and brought in once its member says so, for the space they say', async () => {
    class Say extends Error {} const made = [], taken = [], conns = [], held = { byId: new Map([[70, { id: 70, handle: 'Canada', name: 'Superhost Canada' }]]) }, all$ = { stays: [stay('HMAB12CD34', 'Airbnb', '2026-12-26', '2026-12-30', 61728)], pays: [{ from: 500, date: '2026-12-15', cents: 123456 }], sources: [{ id: 500, name: 'Books', adapter: { born: 'GoogleDrive' } }] };
    const pms = { overview: async () => conns, connect: async (site, me, body) => { made.push(body); conns.push({ id: 900, handle: 'Files', own: true, spaces: body.spaces.length ? [70] : [], adapter: { born: 'StatementFiles' } }); return { ok: true }; }, take: async (id, kind, recs) => { taken.push([id, kind, recs]); return { made: recs.length, changed: 0, same: 0 }; } };
    const q = async (sql, a) => (/active_entities/.test(sql) ? [a[0]].flat().map(id => ({ id: Number(id), name: 'Field ' + id, handle: 'F' + id })) : []), born = require('../born'), was = born.idsOf; born.idsOf = async (_, hs) => Object.fromEntries(hs.map((h, i) => [h.toLowerCase(), i + 1]));
    try {
      const file = File({ q, pub: { Say }, pms, mench: require('../interactions') }), SITE = { id: 9 }, ME = { id: 7 }, first = await file(SITE, ME, all$, held, { name: 'td.csv', rows: TD }); assert.deepStrictEqual([first.head, first.map[3], first.spaces, first.fields, File.FIELDS.length, File.FIELDS[0], first.most], [-1, 'TransactionAmount', [{ h: 'Canada', name: 'Superhost Canada' }], undefined, 13, 'TransactionDate', 5000], 'what a column can be is the list @StatementColumns on Mench, which the page reads: the server names none');
      const w = await file(SITE, ME, all$, held, { name: 'td.csv', rows: TD, map: first.map }); assert.deepStrictEqual([w.n, w.sums, w.from, w.to, w.named, w.paid, w.out, w.twice, w.already, w.first[0].text], [1, [{ cur: '', cents: 117040 }], '2026-12-17', '2026-12-17', 0, [{ name: 'Booking.com', n: 1 }], 1, 1, ['Books'], 'BOOKING.COM B.V. 991']); assert.deepStrictEqual([made, taken], [[], []], 'nothing is written by looking');
      const air = { name: 'airbnb.csv', rows: AIRBNB.slice(1), heads: AIRBNB[0], map: look(AIRBNB).map, yes: true, space: 'Canada' }, done = await file(SITE, ME, all$, held, air); assert.deepStrictEqual([done.n, done.made, made], [2, 2, [{ pms: 'F1', spaces: ['Canada'], permissions: { PMSTransactions: 'read' } }]]); assert.deepStrictEqual([taken[0][0], taken[0][1], taken[0][2][0].fields.TransactionReservation, taken[0][2][0].fields.TransactionAmount], [900, 'PMSTransactions', 'HMAB12CD34', '617.28']);
      await file(SITE, ME, all$, held, air); assert.strictEqual(made.length, 1, 'the next file is kept by the same one'); await file(SITE, ME, all$, held, { ...air, space: '' }); assert.deepStrictEqual(made[1].spaces, [], 'one for its member alone is another');
      for (const bad of [{ ...air, space: 'Elsewhere' }, { ...air, map: ['TransactionDate'] }, { ...air, rows: [] }, { name: 'x', rows: [] }, { ...air, rows: [AIRBNB[1]] }]) await assert.rejects(file(SITE, ME, all$, held, bad), Say);
    } finally { born.idsOf = was; }
  });
  if (!process.exitCode) console.log('payouts from a file: ' + passed + ' tests passed');
})();
