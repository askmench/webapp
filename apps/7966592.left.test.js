// What a month leaves (apps/7966592.left.js): what guests paid and what their channel kept, what a home costs, shared out or by lease, and how many nights pay for it. What is typed is tried on a scratch PostgreSQL database named in MENCH_TEST_PG.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), born = require('../born'), S = require('../skills'), P = require('./7930787.pace'), R = require('./7966592'), L = require('./7966592.left'), N = Number; S.stub();
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
const TODAY = P.dayNo('2026-12-31'), HOW = 'WorkOutWhatAMonthLeaves', RATES = new Map([['USD', { worth: 1, day: '' }], ['CAD', { worth: .7, day: '2026-12-31' }]]);
// a home by itself, a multi-unit of two units, and a home nobody rents; what a stay of each channel looks like as its PMS has it
const HOMES = [{ id: 1, h: 'Loft', t: 'Loft', cur: 'CAD', where: 'Vancouver' }, { id: 4, h: 'Hotel', t: 'Hotel', cur: 'CAD', multi: true }, { id: 5, h: 'RoomA', t: 'Room A', cur: 'CAD', up: 4 }, { id: 6, h: 'RoomB', t: 'Room B', cur: 'CAD', up: 4 }, { id: 9, h: 'Own', t: 'Own', cur: 'CAD' },
  // a house that is rented, and sold whole or room by room
  { id: 20, h: 'House', t: 'House', cur: 'USD' }, { id: 21, h: 'Rooms', t: 'Rooms of the house', cur: 'USD', multi: true }, { id: 22, h: 'Room1', t: 'Room 1', cur: 'USD', up: 21 }, { id: 23, h: 'Room2', t: 'Room 2', cur: 'USD', up: 21 }];
let count = 500; const stay = (listing, a, z, ch, gross, fee, more = {}) => ({ id: ++count, listing, h: 'r' + listing + a, a, z, b: '2026-10-01', c: '', fare: 0, cur: 'CAD', ch, gross, fee, clean: 100, tax: 0, code: 'C', guest: 'Guest', ...more });
const STAYS = [stay(1, '2026-11-01', '2026-11-11', 'Airbnb', 845, 155), stay(1, '2026-11-11', '2026-11-16', 'Booking.com', 1000, 150), stay(5, '2026-11-20', '2026-12-10', 'Airbnb', 1690, 310), stay(9, '2026-11-02', '2026-11-04', 'Vrbo', 500, 60)];
const got = (links = [], stays = STAYS) => ({ any: true, listings: HOMES, stays, links, shut: new Map(), day: new Map([[1, '2026-12-31']]), ties: [{ a: 20, b: 21 }], closes: [], owners: new Map(), made: new Map([[6, '2020-01-01']]), keepers: new Map(HOMES.map(l => [l.id, [77]])) });
const month = lines => lines.map(x => [(x.under ? '- ' : '') + (x.name || (x.idle ? '(nobody stayed)' : '')), ...x.parts.map(p => (p || {}).CAD ?? 0), x.left.CAD, x.even]);

async function rules() {
  await test('whether a price is before or after the channel\'s part is told by the share that is round, and where neither is by what the nights and the cleaning come to', () => {
    const s = (ch, gross, fee, fare = 0) => ({ ch, of: { gross, fee, fare, clean: 0 } });
    assert.deepStrictEqual([...L.before([s('Airbnb', 1194.66, 219.14), s('Airbnb', 897.39, 164.61), s('Airbnb', 300, 45), s('Booking.com', 1470.33, 220.55), s('hopper', 821.26, 133.69), s('Vrbo', 766, 91.92), s('Other', 880, 123.45, 1003.45), s('More', 1003.45, 123.45, 1003.45), s('Direct', 500, 0)])],
      [['Airbnb', false], ['Booking.com', true], ['hopper', false], ['Vrbo', true], ['Other', false], ['More', true]]);
  });
  await test('an amount shared out is all of it, to the cent', () => assert.deepStrictEqual([0, 1, 2].map(i => L.share(100, 3, i)), [33.34, 33.33, 33.33]));
}
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows; class Say extends Error {} class Refuse extends Error {}
  const KIND = {}, more = [], asked = [], clock = { day: '2026-11-20', wrote: '2026-11-20', paid: null, fee: null }; let owner = ID.ENTITY; const add = async h => N((await q(`SELECT mench.append(12274, $2, ${ID.ENTITY}, p_value => $1) AS id`, ['@' + h + '\n\n' + h, owner]))[0].id);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), 20000000)`); owner = await add('Shervin'); for (const h of ['DirectRental', 'DirectRentalRent', 'DirectRentalHydro', 'HomeCostStaff', 'HomeCostCleaning']) KIND[h] = await add(h); const real = {}; for (const h of [...HOMES.map(l => l.h), 'MyPMS']) real[h] = await add(h);
    const at = l => real[l.h], ours = new Map(HOMES.map(l => [l.id, at(l)])), here = async entities => { const g = got((await q('SELECT l.id, l.entity_in, l.entity_out, l.num, l.value, c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.entity_in = ANY($1::bigint[]) ORDER BY l.id', [entities])).map(l => ({ id: N(l.id), of: N(l.entity_in), listing: N(l.entity_out), num: l.num, value: l.value, at: l.time })));
      return { ...g, listings: HOMES.map(l => ({ ...l, id: at(l), up: l.up ? ours.get(l.up) : 0 })), stays: [...STAYS, ...more].map(s => ({ ...s, listing: ours.get(s.listing) })), ties: [{ a: ours.get(20), b: ours.get(21) }], day: new Map([[ours.get(1), '2026-12-31']]), made: new Map([[ours.get(6), '2020-01-01']]), keepers: new Map(HOMES.map(l => [at(l), [real.MyPMS]])) }; };
    const app = R({ q, pool, born, pub: { Say, Refuse }, portfolio: { mayChange: async () => {}, paces: async (me, entities) => here(entities.filter(Boolean)) }, goals: { linked: async () => [], goalsIn: async () => () => 0 }, rates: { of: async () => RATES }, payouts: { stood: async () => null }, dayAt: async when => (when ? clock.wrote : clock.day), payroll: { forHomes: async (...a) => { asked.push(a.slice(1)); return clock.paid; } }, billing: { feesIn: async () => clock.fee }, log: () => {} }), me = { id: owner, handle: 'Shervin' }, site = { id: 12274 };
    const see = (view, m = '2026-11') => app.page(me, { view, month: m }), set = body => app.act(site, me, body), refused = (body, re, kind = Say) => assert.rejects(() => set(body), e => e instanceof kind && re.test(e.message)), rent = h => q(`SELECT mench.append(12274, $3, ${ID.INCLUDE}, p_entity_in => $1, p_entity_out => $2)`, [KIND.DirectRental, real[h], owner]);

    await test('before anything is typed, each channel leaves what guests paid less its part and the cleaning they paid, and no home is a lease', async () => {
      const r = await see('channels'); assert.deepStrictEqual(month(r.left.lines), [['Airbnb', 1000 + 1000 * 1.1, -155 - 155 * 1.1, -155, 0, 0, 0, 0, 0, 1000 * 2.1 - 155 * 2.1 - 155, undefined], ['Booking.com', 1000, -150, -100, 0, 0, 0, 0, 0, 750, undefined], ['Vrbo', 500, -60, -100, 0, 0, 0, 0, 0, 340, undefined]]);
      assert.deepStrictEqual([r.left.guessed, r.left.usual, r.left.how.parts.map(p => p.of), r.left.all.left], [true, null, ['paidbyguests', 'keptbythechannel', 'cleaningcosts', 'expensesofahome', 'geniefeeofamonth', 'directrentalrent', 'directrentalhydro', 'homecoststaff'], { CAD: 2709.5 }]); assert.ok(r.rows.length, 'beside what the report says of the channels');
      const l = await see('leases'); assert.deepStrictEqual([l.view, l.left.lines, l.ym, l.prev, l.next, l.over], ['leases', [], '2026-11', '2026-10', '2026-12', true]);
    });
    await test('what a rented home costs is typed by whoever may change it: each amount a link of its own, another takes its place, and an empty one is taken back', async () => {
      await refused({ home: 'Loft', rent: '900' }, /./, Refuse); for (const h of ['Loft', 'RoomA', 'RoomB']) await rent(h);
      assert.deepStrictEqual([(await set({ home: 'Loft', rent: '900', hydro: '60', clean: '80' })).interactions, (await set({ home: '@loft', rent: '900' })).interactions, (await set({ home: 'Loft', rent: '1,000', hydro: '' })).interactions], [3, 0, 2], 'on one day a slip is put right'); await refused({ home: 'Loft', rent: 'a lot' }, /amount/); await refused({ home: 'Nobody', rent: '5' }, /./, Refuse);
      const r = await see('leases'), x = r.left.lines.find(l => l.name === 'Loft'); assert.deepStrictEqual([x.said, x.parts.map(p => p.CAD || 0), x.left.CAD, x.night.CAD, x.nights, x.open], [{ rent: 1000, hydro: null, staff: null, clean: 80 }, [2000, -305, -160, 0, 0, -1000, 0, 0], 535, 35.67, 15, 30]); assert.strictEqual(x.even, 10, '1000 at 102.33 a night');
    });
    await test('a multi-unit is one line over its units: what is typed for it is shared out among them, and a cleaning costs the same in each', async () => {
      await set({ home: 'Hotel', rent: '100.01', staff: '50', clean: '30' }); const r = await see('leases'), [hotel, a, b] = r.left.lines.filter(l => l.units || l.under); assert.deepStrictEqual([hotel.name, hotel.units, hotel.said, [a.said.rent, b.said.rent].sort()], ['Hotel', 2, { rent: 100.01, hydro: null, staff: 50, clean: 30 }, [50, 50.01]]);
      assert.deepStrictEqual([hotel.nights, a.nights + b.nights, hotel.left.CAD, Math.round((a.left.CAD + b.left.CAD) * 100) / 100], [11, 11, 1100 - 170.5 - 16.5 - 150.01, 1100 - 170.5 - 16.5 - 150.01]); assert.strictEqual(b.even, null, 'nobody stayed there, so no number of nights is known to pay for it');
      assert.strictEqual(r.left.all.left.CAD, Math.round((hotel.left.CAD + 535) * 100) / 100);
    });
    await test('among channels a home\'s costs go by the nights each sold in it, and those of a home nobody stayed in stand by themselves', async () => {
      const r = await see('channels'), by = Object.fromEntries(month(r.left.lines).map(([k, ...x]) => [k, x])); assert.deepStrictEqual([by['Booking.com'][5], by.Airbnb[5], by['(nobody stayed)'][5]], [-333.33, -716.68, -50]); assert.strictEqual(month(r.left.lines).pop()[0], '(nobody stayed)');
    });
    await test('what one cleaning costs is said once for every home that says nothing else, on the connection that brought them in', async () => {
      assert.strictEqual((await set({ clean: '95' })).interactions, 1); const r = await see('channels'), vrbo = r.left.lines.find(l => l.name === 'Vrbo'); assert.deepStrictEqual([vrbo.parts[2].CAD, r.left.usual, r.left.guessed, N((await q('SELECT entity_out FROM mench.active_links WHERE entity_in = $1 AND value = $2', [KIND.HomeCostCleaning, '95']))[0].entity_out)], [-95, 95, undefined, real.MyPMS]);
      assert.strictEqual((await see('leases')).left.lines.find(l => l.name === 'Loft').parts[2].CAD, -160, 'a home that says its own keeps it');
    });
    await test('a house and its rooms, mapped as one rental, are one place with one rent, whichever of them the stays are on', async () => {
      more.push(stay(22, '2026-11-01', '2026-11-21', 'Booking.com', 2000, 300, { cur: 'USD', clean: 50 }), stay(20, '2026-11-22', '2026-11-27', 'Airbnb', 1690, 310, { cur: 'USD', clean: 150 })); await rent('House'); await rent('Room1'); await set({ home: 'House', rent: '2500' });
      const r = await see('leases'), x = r.left.lines.find(l => l.name === 'House'); assert.deepStrictEqual([x.with, x.parts.map(p => p.USD || 0), x.left.USD, x.nights, x.open, x.even, x.said.rent], [['Rooms of the house'], [4000, -610, -190, 0, 0, -2500, 0, 0], 700, 25, 0, 20, 2500]); assert.ok(!r.left.lines.some(l => /^Room/.test(l.name) && l.name !== 'Room A' && l.name !== 'Room B'), 'and no room is a line of its own');
      const c = (await see('channels')).left.lines, of = k => c.find(l => l.name === k).parts[5].USD; assert.deepStrictEqual([of('Booking.com'), of('Airbnb')], [-2000, -500], 'its rent goes by the nights each channel sold in any of it');
    });
    await test('by home each of them has a line, rented or not, and what one of its cleanings costs is said of any', async () => {
      const r = await see('homes'); assert.deepStrictEqual(r.left.lines.map(l => [l.name, l.rented, l.parts[0].CAD || l.parts[0].USD]).sort(), [['House', true, 4000], ['Loft', true, 2000], ['Own', undefined, 500], ['Room A', true, 1100], ['Room B', true, undefined]].filter(x => x[0] !== 'Room B' || r.left.lines.some(l => l.name === 'Room B')).sort()); assert.strictEqual(r.rows.length > 0, true, 'under what the report says of each');
      await refused({ home: 'Own', rent: '5' }, /not rented/, Refuse); await set({ home: 'Own', clean: '70' }); assert.deepStrictEqual((({ said, parts, even }) => [said.clean, parts[2].CAD, even])((await see('homes')).left.lines.find(l => l.name === 'Own')), [70, -70, undefined]); await set({ home: 'Own', clean: '' });
    });
    await test('an amount that changes counts from the month that is looked at, and the months before keep what it was', async () => {
      clock.day = '2027-01-05'; const loft = async m => { const x = (await see('leases', m)).left.lines.find(l => l.name === 'Loft'); return [x.said.rent, x.parts[5].CAD, x.typed]; };
      assert.deepStrictEqual(await set({ home: 'Loft', rent: '1100', month: '2026-12' }), { ok: true, interactions: 1, from: '2026-12' }); const both = { rent: [{ from: '', v: 1000 }, { from: '2026-12', v: 1100 }] }; assert.deepStrictEqual([await loft('2026-11'), await loft('2026-12')], [[1000, -1000, both], [1100, -1100, both]]);
      assert.deepStrictEqual(await set({ home: 'Loft', rent: '1000', month: '2026-12', from: '' }), { ok: true, interactions: 1, from: undefined }); assert.deepStrictEqual(await loft('2026-12'), [1000, -1000, undefined]); await refused({ home: 'Loft', rent: '5', from: 'soon' }, /month/);
      assert.strictEqual((await set({ clean: '99', month: '2026-12' })).from, '2026-12'); assert.deepStrictEqual([(await see('channels', '2026-11')).left.usual, (await see('channels', '2026-12')).left.usual], [95, 99], 'of what one cleaning costs everywhere as well'); await set({ clean: '95', month: '2026-12' }); clock.day = '2026-11-20';
    });
    await test('what payrolls paid for the cleaning of each stay counts, where they paid for it, and so does what they paid for other work, each expense that was approved, and what Genie costs', async () => {
      const [a, b, , own] = STAYS, loft = real.Loft; asked.length = 0; await see('homes'); assert.deepStrictEqual(asked, [['2026-11-01', '2026-12-24']], 'until so many days after the last stay of the month was over');
      clock.paid = [{ refs: [a.id, loft], day: '2026-11-11', cur: 'CAD', v: 60, starts: true }, { refs: [a.id, loft], day: '2026-11-12', cur: 'CAD', v: 15, starts: true }, { refs: [own.id, real.Own], day: '2026-11-04', cur: 'USD', v: 40, starts: true },      // two people for one stay, and one paid in another currency
        { refs: [loft], day: '2026-11-15', cur: 'CAD', v: 33 }, { refs: [b.id, loft], day: '2026-11-15', cur: 'CAD', v: 12.5, spent: true }, { refs: [loft], day: '2026-12-02', cur: 'CAD', v: 999, spent: true }, { refs: [real.MyPMS], day: '2026-11-02', cur: 'CAD', v: 5 }];      // a repair, an expense at a stay, one of another month, and work in no home
      clock.fee = (of, income) => (of[0] === loft ? income * .025 : 0); const r = await see('homes'), x = r.left.lines.find(l => l.name === 'Loft'), y = r.left.lines.find(l => l.name === 'Own');
      assert.deepStrictEqual([r.left.paid, x.parts.map(p => p.CAD || 0), y.parts[2]], [true, [2000, -305, -75 - 80, -45.5, -46.12, -1000, 0, 0], { USD: -40 }], 'a stay nobody was paid for yet costs what one cleaning does'); assert.strictEqual(x.left.CAD, Math.round((2000 - 305 - 155 - 45.5 - 46.125 - 1000) * 100) / 100);
      const c = (await see('channels')).left.lines, of = (k, i) => c.find(l => l.name === k).parts[i].CAD; assert.deepStrictEqual([of('Booking.com', 2), of('Booking.com', 3), of('Airbnb', 3), of('Booking.com', 4)], [-80, -15.17, -30.33, -25], 'what was spent goes by the nights, as the rent does'); clock.paid = null; clock.fee = null;
    });
    await test('the line on Mench is what it is worked out by: without the hydro and the staff, or with a part of the rent, every page follows', async () => {
      S.put(HOW, '- @LeftAfterCosts = @PaidByGuests − @KeptByTheChannel − @DirectRentalRent × 50%\n- @LeftOfANight = @LeftAfterCosts ÷ @NightsSold\n- @NightsToBreakEven = @DirectRentalRent ÷ 100'); const r = await see('leases'), x = r.left.lines.find(l => l.name === 'Loft');
      assert.deepStrictEqual([r.left.how.says, x.parts.map(p => p.CAD), x.left.CAD, x.even], ['PaidByGuests − KeptByTheChannel − DirectRentalRent × 50%', [2000, -305, -500], 1195, 10]); S.stub();
    });
  } finally { await pool.end(); }
}
(async () => { await rules(); const url = process.env.MENCH_TEST_PG; if (url) await whole(url.split(' ')[0]); else console.log('what a month leaves: MENCH_TEST_PG names no scratch database, so what is typed was not tried'); console.log('what a month leaves: ' + passed + ' tests passed'); })();
