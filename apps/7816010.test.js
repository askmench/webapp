// Arbitrage (apps/7816010.js): what a month comes to, what is an amount, who may choose and change, and what is written. On a stand-in Mench. Run: node apps/7816010.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), app = require('./7816010');
class Say extends Error {} class Refuse extends Error {} require('../skills').stub();
const ID = { directrental: 1, directrentalrent: 2, directrentalhydro: 3, directrentaldeposit: 4, directrentallandlord: 5 }, SITE = { id: 9 }, ME = { id: 7 };
// one house with two rooms, a listing by itself, and that one listed again; a stay is parked on the house
const LISTINGS = [{ id: 10, h: 'House', t: 'House', up: 0, multi: true, cur: 'CAD', street: '1 Main Street' }, { id: 11, h: 'RoomA', t: 'Room A', up: 10, cur: 'CAD' }, { id: 12, h: 'RoomB', t: 'Room B', up: 10, cur: 'CAD' }, { id: 20, h: 'Loft', t: 'Loft', up: 0, cur: 'USD' }, { id: 21, h: 'LoftB', t: 'Loft B', up: 0, cur: 'USD', inactive: true }];
const STAYS = [{ listing: 21, in: '2026-07-20', paid: 40, cur: 'USD' }, { listing: 11, in: '2026-12-02', paid: 1000, cur: 'CAD' }, { listing: 12, in: '2026-12-31', paid: 500.5, cur: 'CAD' }, { listing: 10, in: '2026-11-30', paid: null, cur: 'CAD' }, { listing: 20, in: '2026-07-01', paid: 90, cur: 'USD' }, { listing: 20, in: '2026-07-09', paid: 70, cur: 'CAD' }];
function world({ any = true, ties = [] } = {}) {      // ties: which are mapped to one another as one home, each by one of the two kinds
  const links = [], clock = { day: '2026-12-24' }; let id = 100;
  const run = async (sql, args) => ({ rows: writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; if (c.entity_out) links.push({ id: ++id, by: c.by, of: c.entity_in, listing: c.entity_out, num: c.num || null, value: c.value, at: clock.day + 'T12:00:00Z' }); return id; }) || [] });
  const live = () => links.filter(l => !l.gone), asked = [];
  const at = app({ q: async () => [], dayAt: async when => (when ? new Date(when).toISOString().slice(0, 10) : clock.day), pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, born: { idsOf: async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), ID[h.toLowerCase()]])) },
    portfolio: { mayChange: async () => {}, payouts: async (me, entities, span) => { asked.push(span); return { any, ties, listings: LISTINGS, links: live().filter(l => entities.includes(l.of)), stays: span.from ? STAYS : [], first: new Map([...STAYS].reverse().map(s => [s.listing, s.in])) }; } } });
  return { at, live, asked, ties, clock };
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
    assert.deepStrictEqual(x.months.map(m => m.net), [0, 0, 0, 0, 0, -499.5], 'not what the other room earned'); assert.deepStrictEqual(x.months.map(m => !!m.none), [true, true, true, true, true, false], 'a month before its first check-in says nothing'); assert.deepStrictEqual(r.choices.map(c => [c.h, c.up, c.multi, c.on]), [['House', '', true, undefined], ['RoomA', 'House', undefined, undefined], ['RoomB', 'House', undefined, true], ['Loft', '', undefined, undefined], ['LoftB', '', undefined, undefined]]);
    assert.deepStrictEqual(w.asked.pop(), { from: '2026-07-01', to: '2026-12-31', action: ['MayReadEarnings', 'MayEditLeases'] }); assert.strictEqual(await w.at.count(ME), 1);
    assert.ok(w.live().every(l => l.by === ME.id), 'written as the member');
  });
  await test('what its form says of a home is all of its terms at once: it is rented from then on, what was left empty is not set, and nothing is written where an amount is none', async () => {
    const w = world(); await assert.rejects(w.at.act(SITE, ME, { do: 'terms', listing: 'RoomB', rent: 'a lot' }), Say); assert.strictEqual(w.live().length, 0);
    await w.at.act(SITE, ME, { do: 'terms', listing: 'RoomB', rent: '1,000', hydro: ' ', landlord: 'Ann' }); const [x] = (await w.at.page(ME, { day: '2026-12-24' })).rows; assert.deepStrictEqual([x.t, x.rent, x.hydro, x.deposit, x.landlord], ['Room B', 1000, null, null, 'Ann']);
  });
  await test('what the rented homes cost a month is told to Cash Flow: each once, with every listing it is known by, and nothing where nobody said an amount', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 20, b: 21 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['RoomB', 'Loft'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'RoomB', what: 'rent', value: '1,000' }); await w.at.act(SITE, ME, { do: 'set', listing: 'RoomB', what: 'hydro', value: '80.50' });
    assert.deepStrictEqual((await w.at.costs(ME)).map(({ of, ...x }) => x), [{ h: 'RoomB', t: 'Room B', ids: [12], cur: 'CAD', rent: 1000, hydro: 80.5, off: undefined }, { h: 'Loft', t: 'Loft', ids: [20, 21], cur: 'USD', rent: 0, hydro: 0, off: undefined }]); assert.deepStrictEqual([await w.at.costs(null), await w.at.costs({ ...ME, viaKey: true })], [[], []]);
  });
  await test('a value changed is written over the old one, the same again writes nothing, and an empty one is taken back', async () => {
    const w = world(), set = value => w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'hydro', value }); await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] });
    assert.strictEqual((await set('80')).interactions, 1); assert.strictEqual((await set('80.00')).interactions, 0); assert.strictEqual((await set('95.5')).interactions, 1);
    assert.deepStrictEqual(w.live().filter(l => l.of === 3).map(l => l.value), ['95.5']); assert.strictEqual((await set('')).interactions, 1); assert.strictEqual(w.live().filter(l => l.of === 3).length, 0);
    await assert.rejects(set('a lot'), Say); await assert.rejects(w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'landlord', value: 'x'.repeat(4001) }), Say);
  });
  await test('a rent that changes counts from this month on, and the months before keep what it was; said for another month, or from the beginning, it counts as it was said', async () => {
    const w = world(), set = (value, more = {}) => w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value, ...more }), rents = async (day = '2027-02-10') => { const [x] = (await w.at.page(ME, { day })).rows; return [x.rent, x.months.map(m => m.none ? null : Math.round((m.income - m.net) * 100) / 100), x.paid && x.paid.rent.map(a => [a.from, a.v])]; };
    await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] }); assert.deepStrictEqual(await set('3000'), { ok: true, interactions: 1, from: undefined }); assert.deepStrictEqual(await set('3100'), { ok: true, interactions: 1, from: undefined }, 'a slip is put right the same day'); assert.deepStrictEqual(await rents(), [3100, [3100, 3100, 3100, 3100, 3100, 3100], undefined]);
    w.clock.day = '2027-01-05'; assert.deepStrictEqual(await set('3300'), { ok: true, interactions: 1, from: '2027-01' }); assert.deepStrictEqual(await rents(), [3300, [3100, 3100, 3100, 3100, 3300, 3300], [['', 3100], ['2027-01', 3300]]]); assert.strictEqual((await set('3300')).interactions, 0);
    assert.deepStrictEqual(await set('3500', { from: '2027-02' }), { ok: true, interactions: 1, from: '2027-02' }); const [c] = await w.at.costs(ME); assert.deepStrictEqual([c.rent, c.of('rent', '2026-12'), c.of('rent', '2027-02'), c.of('hydro', '2027-02')], [3300, 3100, 3500, 0], 'and Cash Flow knows the one to come');
    assert.deepStrictEqual(await set('2900', { from: '' }), { ok: true, interactions: 3, from: undefined }); assert.deepStrictEqual(await rents(), [2900, [2900, 2900, 2900, 2900, 2900, 2900], undefined]); await assert.rejects(set('1', { from: 'soon' }), Say); assert.strictEqual((await set('')).interactions, 1, 'taken back the day it was written'); assert.strictEqual(w.live().filter(l => l.of === 2).length, 0);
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
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 20, b: 21 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB', 'Loft'] }); assert.deepStrictEqual(w.live().map(l => l.listing), [20, 21], 'each of them is marked, once');
    await w.at.act(SITE, ME, { do: 'set', listing: 'LoftB', what: 'rent', value: '30' }); const r = await w.at.page(ME, { day: '2026-12-24' }); assert.strictEqual(r.rows.length, 1); assert.deepStrictEqual([await w.at.count(ME), r.on, r.all], [2, 2, 4], 'both of its listings are counted, of the four that can be rented');
    const x = r.rows[0], july = x.months[0]; assert.deepStrictEqual([x.h, x.rent, july.month, july.stays, july.income, july.net], ['Loft', 30, '2026-07', 2, 130, 100]); assert.deepStrictEqual(x.each.map(e => [e.t, ...e.months[0]]), [['Loft', 90, 1], ['Loft B', 40, 1]]);
    assert.deepStrictEqual(r.choices.filter(c => !c.up && !c.multi), [{ h: 'Loft', t: 'Loft', up: '', multi: undefined, on: true, off: undefined, inactive: undefined, n: 2, with: ['Loft B'] }], 'one box for the home, active as long as one of its listings is');
  });
  await test('how listings are mapped says nothing of whether they are rented; one that is makes the others so, any of them takes all of them off, and each keeps what it is once they are mapped no more', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 20, b: 21 }] }), row = async () => (await w.at.page(ME, { day: '2026-12-24' })).rows.map(x => x.t), tie = w.ties[0]; assert.deepStrictEqual([await row(), await w.at.count(ME)], [[], 0]);
    await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB'] }); assert.deepStrictEqual([await row(), await w.at.count(ME)], [['Loft'], 2]); assert.strictEqual((await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] })).interactions, 0);
    w.ties.length = 0; assert.deepStrictEqual(await row(), ['Loft', 'Loft B']); w.ties.push(tie); await w.at.act(SITE, ME, { do: 'choose', off: ['LoftB'], confirmed: true }); assert.deepStrictEqual([await row(), w.live().length], [[], 0]);
    w.ties.length = 0; await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB'] }); w.ties.push(tie); assert.deepStrictEqual(await row(), ['Loft'], 'mapped to one that is rented'); w.ties.length = 0;
    LISTINGS[3].off = true; const two = await w.at.page(ME, {}); assert.deepStrictEqual([two.choices.find(c => c.t === 'Loft').off, two.on, two.all], [true, 1, 3]); delete LISTINGS[3].off;
  });
  // the page's side: what a month came to, on average, and what several lines come to (apps/7816010.page.js)
  const src = require('fs').readFileSync(require('path').join(__dirname, '7816010.page.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
  const how = parts => ({ data: { how: { parts } } }), pageOf = dr => new Function('dr', 'pfToday', cut('  const drCents = ', '  function drChart(') + cut('  const drSums = ', '  // the terms of a line') + cut('  function drTerm(', '  // What was typed counts') + ' return { drNets, drAvg, drSums, drMade, drTerm };')(dr, () => '2026-12-24'), RENTED = [{ says: 'Owner payouts', of: 'ownerpayoutsofamonth' }, { says: 'Rent', of: 'directrentalrent' }, { says: 'Hydro', of: 'directrentalhydro' }], page = pageOf(how(RENTED));
  await test('the average of a month is over the months since the first check-in, and lines add up month by month and in their averages', () => {
    const months = ['2026-10', '2026-11', '2026-12'], stays = [{ in: '2026-11-03', paid: 900, cur: 'CAD' }], old = [{ in: '2026-10-05', paid: 300, cur: 'CAD' }];
    const x = { cur: 'CAD', rent: 100, hydro: 20, months: app.earned(months, stays, { from: '2026-11', rent: 100, hydro: 20 }) }, y = { cur: 'CAD', rent: 50, hydro: null, months: app.earned(months, old, { from: '2025-01', rent: 50 }) }, z = { cur: 'CAD', rent: 70, months: app.earned(months, [], { from: '', rent: 70 }) };
    assert.deepStrictEqual(page.drNets(x).map(m => [m.net, !!m.none]), [[0, true], [780, false], [-120, false]]); assert.deepStrictEqual([page.drAvg(x).of, page.drAvg(x).income, page.drAvg(x).net], [2, 450, 330]);
    assert.deepStrictEqual([page.drAvg(y).of, page.drAvg(y).net], [3, 50]); assert.ok(page.drAvg(z).none, 'one with no check-in has none');
    const [sum] = page.drSums({ months, rows: [x, y, z] }); assert.deepStrictEqual(page.drNets(sum).map(m => m.net), [250, 730, -170]); assert.deepStrictEqual([sum.avg.net, sum.avg.income, sum.avg.parts, sum.months[1].parts], [380, 550, [550, -150, -20], [900, -150, -20]]); assert.deepStrictEqual(page.drMade(page.drNets(x)[1]).map(p => [p.name, p.value, !!p.in]), [['Owner payouts', 900, true], ['Rent', -100, false], ['Hydro', -20, false]]);
  });
  await test('a term that was typed counts at once where the line takes it as it is, and is taken back as it came; what the line makes more of waits for the server', () => {
    const x = { rent: 100, hydro: null, deposit: null, months: [{ month: '2026-10', none: true, income: 0, net: 0 }, { month: '2026-11', income: 900, net: 800, parts: [900, -100, 0] }, { month: '2026-12', income: 900, net: 800, parts: [900, -100, 0] }] }, now = () => [x.months[0].net, x.months[2].net, x.months[2].parts], at = pageOf(how(RENTED.map((p, i) => ({ ...p, by: i ? -1 : 1 }))));
    at.drTerm(x, 'rent', 150); at.drTerm(x, 'hydro', 20.5, true); assert.deepStrictEqual([x.rent, x.hydro, ...now()], [150, 20.5, 0, 729.5, [900, -150, -20.5]]); assert.deepStrictEqual(x.months[1].parts, [900, -100, -20.5], 'a rent there was before keeps its months, and the first hydro counts from the beginning'); at.drTerm(x, 'hydro', null, true); at.drTerm(x, 'rent', 100); at.drTerm(x, 'deposit', 500); assert.deepStrictEqual([x.deposit, ...now(), x.months[1].parts], [500, 0, 800, [900, -100, 0], [900, -100, 0]]);
    pageOf(how([{ says: 'Owner payouts', of: 'ownerpayoutsofamonth', by: 1 }, { says: 'Rent × 2' }])).drTerm(x, 'rent', 300); assert.deepStrictEqual([x.rent, now()[1]], [300, 800]);
  });
  await test('what a month leaves is worked out as the line on Mench says it: whoever changes that line changes every month that is shown, and each part of it stands beside the month', async () => {
    const S = require('../skills'), KEY = 'WorkOutWhatARentedHomeLeaves', was = require('../sums.test.json')[KEY]; try {
      const w = world(); await w.at.act(SITE, ME, { do: 'choose', on: ['RoomA'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'RoomA', what: 'rent', value: '300' }); const by = async () => (await w.at.page(ME, { day: '2026-12-24' })).how.parts.map(p => p.by), dec = async () => { const r = await w.at.page(ME, { day: '2026-12-24' }); return [r.how.says, r.how.parts.map(p => p.says), r.rows[0].months[5].net, r.rows[0].months[5].parts]; };
      assert.deepStrictEqual(await dec(), ['OwnerPayoutsOfAMonth − DirectRentalRent − DirectRentalHydro', ['OwnerPayoutsOfAMonth', 'DirectRentalRent', 'DirectRentalHydro'], 700, [1000, -300, 0]]); assert.deepStrictEqual(await by(), [1, -1, -1]);
      S.put(KEY, '- @LeftOfARentedHome = @OwnerPayoutsOfAMonth × 90% − @DirectRentalRent − 40 × @CheckInsOfAMonth'); const now = await dec(); assert.deepStrictEqual(now, ['OwnerPayoutsOfAMonth × 90% − DirectRentalRent − 40 × CheckInsOfAMonth', ['OwnerPayoutsOfAMonth × 90%', 'DirectRentalRent', '40 × CheckInsOfAMonth'], 560, [900, -300, -40]]); assert.deepStrictEqual(await by(), [undefined, -1, undefined], 'what stands there by itself is known to add or to take away');
      const other = pageOf(how([{ says: 'Owner payouts × 90%' }, { says: 'Rent', of: 'directrentalrent' }])); assert.deepStrictEqual(other.drMade({ income: 1000, parts: [900, -300] }).map(p => [p.name, p.value, !!p.in]), [['', 1000, true], ['Owner payouts × 90%', 900, false], ['Rent', -300, false]], 'the income stands over what it goes into');
    } finally { S.put(KEY, was); }
  });
  await test('what was written of two listings before they were mapped: the newest says, the next change writes over both, and apart each is its own again', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'choose', on: ['LoftB'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'LoftB', what: 'rent', value: '10' }); await w.at.act(SITE, ME, { do: 'choose', on: ['Loft'] }); await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '20' });
    w.ties.push({ id: 1, a: 20, b: 21 }); const row = async () => (await w.at.page(ME, { day: '2026-12-24' })).rows.map(x => [x.t, x.rent]); assert.deepStrictEqual(await row(), [['Loft', 20]]);
    assert.strictEqual((await w.at.act(SITE, ME, { do: 'set', listing: 'Loft', what: 'rent', value: '25' })).interactions, 2); assert.deepStrictEqual(w.live().filter(l => l.of === 2).map(l => [l.listing, l.value]), [[21, '25']], 'on the listing it was chosen by first');
    w.ties.length = 0; assert.deepStrictEqual(await row(), [['Loft', null], ['Loft B', 25]]); w.ties.push({ id: 1, a: 20, b: 21 });
    await w.at.act(SITE, ME, { do: 'choose', off: ['Loft'], confirmed: true }); assert.deepStrictEqual(await row(), []); assert.strictEqual(w.live().filter(l => l.of === 1).length, 0, 'taken off whole');
  });
  await test('a multi-unit that is mapped brings its units, and what is parked on it: one line for all of them, each stay counted once', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 10, b: 20 }, { id: 2, kind: 'SameRentalUnit', a: 20, b: 21 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['House'] }); 
    await w.at.act(SITE, ME, { do: 'set', listing: 'RoomB', what: 'rent', value: '100' }); const r = await w.at.page(ME, { day: '2026-12-24' }), [x] = r.rows; assert.strictEqual(r.rows.length, 1); assert.deepStrictEqual([x.h, x.at, x.rent, x.each.map(e => e.t)], ['House', '1 Main Street', 100, ['House', 'Loft', 'Loft B']]);
    const [nov, dec] = x.months.slice(4); assert.deepStrictEqual([nov.stays, nov.unpaid, dec.stays, dec.income, dec.net], [1, 1, 2, 1500.5, 1400.5]); assert.deepStrictEqual(x.each.map(e => e.months[5]), [[1500.5, 2], [0, 0], [0, 0]], 'the rooms count under their house');
    assert.deepStrictEqual(r.choices, [{ h: 'House', t: 'House', up: '', multi: undefined, on: true, off: undefined, inactive: undefined, n: 4, with: ['Loft', 'Loft B'] }], 'one box for all of them');
  });
  await test('a multi-unit that is mapped by itself is one line, which says what each of its units earned', async () => {
    const w = world({ ties: [{ id: 1, kind: 'SameRentalUnit', a: 10, b: 11 }] }); await w.at.act(SITE, ME, { do: 'choose', on: ['RoomB'] }); const r = await w.at.page(ME, { day: '2026-12-24' });
    assert.deepStrictEqual(r.rows.map(x => [x.t, x.each.map(e => [e.t, ...e.months[5]])]), [['House', [['Room A', 1000, 1], ['Room B', 500.5, 1]]]]); assert.deepStrictEqual(r.choices.map(c => [c.t, c.multi, c.on, c.with]), [['House', undefined, true, ['Room A', 'Room B']], ['Loft', undefined, undefined, undefined], ['Loft B', undefined, undefined, undefined]]);
  });
  await test('nobody but a member signed in on the site, and nothing for whoever looks after no listing', async () => {
    const w = world({ any: false }); await assert.rejects(w.at.page(null, {}), Refuse); await assert.rejects(w.at.page({ id: 7, viaKey: true }, {}), Refuse); await assert.rejects(w.at.act(SITE, { id: 7, viaKey: true }, { do: 'choose', on: ['Loft'] }), Refuse);
    const r = await w.at.page(ME, {}); assert.deepStrictEqual([r.may, r.rows, r.choices], [false, [], []]); await assert.rejects(w.at.act(SITE, ME, { do: 'choose', on: ['Nowhere'] }), Refuse);
  });
  console.log('Arbitrage: ' + passed + ' tests passed');
})();
