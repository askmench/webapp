// Reconciliation (apps/7930782.js): when the money of a stay is due, which money pays for which stay, what the words of a bank mean, and what is shown and written. On a stand-in Mench.
// Run: node apps/7930782.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), app = require('./7930782'), M = require('./7930782.match'), bank = require('./7930782.words'), rules = require('./7949897.rules'), MENU = require('./7930782.menus'), { INCLUDE } = require('../ids'), { dayNo, dayOf } = require('./7930787.pace'), { fits, writes } = require('../tools/standin');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const T = dayNo('2026-12-28'), rule = (h, does, when = [['nights', '>=', 1]]) => M.ruleOf({ id: h, h, title: h, about: '', odd: [], when: when.map(([key, op, n]) => ({ key, op, n })), does: Object.entries(does).map(([key, to]) => (to === true ? { key } : { key, to })) });
const RULES = [rule('Air', { 'ch airbnb': true, bank: true, in: 1, arrives: 9 }, [['nights', '<', 28]]), rule('AirLong', { 'ch airbnb': true, bank: true, in: 1, every: 30, arrives: 9 }, [['nights', '>=', 28]]), rule('Book', { 'ch bookingcom': true, bank: true, stripe: true, out: 1, arrives: 14, less: 20 }), rule('Direct', { 'ch direct': true, stripe: true, in: 0, arrives: 3 })];
let id = 0; const termed = s => ({ ...s, terms: M.termsFor(s, RULES, rules.holds) });
const stay = (ch, a, nights, due, more = {}) => termed({ id: ++id, ch, on: 1, up: 0, a: T + a, z: T + a + nights, b: T + a - 20, nights, cur: 'CAD', due, fee: 0, got: 0, ...more }), pay = (day, cents, who, more = {}) => ({ id: ++id, via: 'bank', day: T + day, cents, cur: 'CAD', acct: 'Main', who, on: 0, by: '', names: [], ...more });
const match = (stays, pays, more = {}) => { const r = M.match({ stays, pays, ...more }); return { ties: r.ties.map(t => [stays.findIndex(s => s.id === t.stay.id), pays.indexOf(t.pay), t.how]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), near: r.near.map(x => [pays.indexOf(x.pay), x.stays.map(s => stays.findIndex(y => y.id === s.id)), Math.round(x.off * 10) / 10]) }; };

(async () => {
  await test('a rule says when the money of a stay may come, and by which way', () => {
    const [t] = stay('airbnb', -30, 3, 1).terms; assert.deepStrictEqual([t.rule, t.via, t.sent - T, t.to - T, t.parts], ['Air', 'bank', -29, -20, 1]);
    const [l] = stay('airbnb', -90, 62, 1).terms; assert.deepStrictEqual([l.rule, l.parts, l.to - T], ['AirLong', 3, -90 + 1 + 60 + 9], 'a stay of 62 nights is paid in three parts');
    const both = stay('bookingcom', -30, 5, 1).terms; assert.deepStrictEqual(both.map(x => [x.via, x.from - T, x.sent - T, x.to - T, x.less]), [['bank', -25, -24, -10, 20], ['stripe', -51, -24, -10, 20]], 'a card can be charged from the day the stay was booked'); assert.deepStrictEqual(stay('vrbo', -30, 5, 1).terms, []);
  });
  await test('a payment that names a stay is for that stay, and one of just that amount in its days is too', () => {
    const s = [stay('airbnb', -30, 2, 50000), stay('airbnb', -30, 2, 70000), stay('airbnb', -20, 2, 61000)]; assert.deepStrictEqual(match(s, [pay(-27, 50000, 'airbnb'), pay(-5, 70000, 'airbnb', { names: [s[1].id] }), pay(-18, 61000, 'bookingcom')]).ties, [[0, 0, 'amount'], [1, 1, 'code']], 'one another channel paid is for none of them');
    assert.deepStrictEqual(match([s[2]], [pay(-1, 61000, 'airbnb')]).ties, [], 'too late to be sure of'); assert.deepStrictEqual(match([s[2]], [pay(-18, 61000, 'airbnb', { cur: 'USD' })]).ties, [], 'dollars of another country');
  });
  await test('stays that ask for the same are matched where each of them finds a payment, and by nobody where one is missing', () => {
    const s = [stay('airbnb', -30, 2, 50000), stay('airbnb', -28, 2, 50000)]; assert.deepStrictEqual(match(s, [pay(-27, 50000, 'airbnb'), pay(-25, 50000, 'airbnb')]).ties, [[0, 0, 'amount'], [1, 1, 'amount']]); assert.deepStrictEqual(match(s, [pay(-25, 50000, 'airbnb')]).ties, []);
  });
  await test('the stays that begin on one day are found in one payment, of all homes or of one building, and so is a run of days', () => {
    const s = [stay('airbnb', -30, 2, 51234), stay('airbnb', -30, 4, 98765, { on: 2, up: 9 }), stay('airbnb', -29, 3, 33333, { on: 3, up: 9 }), stay('airbnb', -26, 3, 45678, { on: 4 })];
    assert.deepStrictEqual(match(s, [pay(-27, 51234 + 98765, 'airbnb')]).ties, [[0, 0, 'together'], [1, 0, 'together']]); assert.deepStrictEqual(match(s, [pay(-25, 98765 + 33333, 'airbnb')]).ties, [[1, 0, 'together'], [2, 0, 'together']]); assert.deepStrictEqual(match(s, [pay(-27, 51234 + 98764, 'airbnb')]).ties, [], 'a cent less is not theirs');
  });
  await test('where so many sums are tried that one would fit by chance, none is taken', () => {
    const s = Array.from({ length: 14 }, (_, i) => stay('airbnb', -30 + i % 7, 2, 5000 + 100 * i, { on: i + 1 })), sum = s[1].due + s[4].due + s[6].due + s[11].due; assert.deepStrictEqual(match(s, [pay(-22, sum, 'airbnb')]).ties, [], 'round prices add up to it in many ways');
  });
  await test('several payments of one payer add up to a stay, and the parts of a long one too', () => {
    const s = [stay('direct', -10, 3, 90000, { b: T - 40 }), stay('airbnb', -90, 62, 300000)], parts = [pay(-40, 45000, '', { via: 'stripe', by: 'c1' }), pay(-12, 45000, '', { via: 'stripe', by: 'c1' }), pay(-12, 45000, '', { via: 'stripe', by: 'c2' }), pay(-86, 100100, 'airbnb'), pay(-57, 99900, 'airbnb'), pay(-26, 100000, 'airbnb')];
    assert.deepStrictEqual(match(s, parts).ties, [[0, 0, 'parts'], [0, 1, 'parts'], [1, 3, 'parts'], [1, 4, 'parts'], [1, 5, 'parts']]);
  });
  await test('two that somebody took apart are not matched again, and what is tied already is not looked at', () => {
    const s = [stay('airbnb', -30, 2, 50000)], p = [pay(-27, 50000, 'airbnb')]; assert.deepStrictEqual(match(s, p, { apart: new Set([p[0].id + ' ' + s[0].id]) }).ties, []); assert.deepStrictEqual(match(s, p, { known: [{ pay: p[0], stay: { ...s[0] } }] }).ties, []);
  });
  await test('a channel that keeps its part before it pays is matched by what is left, and one that takes a fee besides waits for a person', () => {
    const s = Array.from({ length: 9 }, (_, i) => stay('bookingcom', -200 + i * 15, 3, 40000 + i * 3711, { fee: Math.round((40000 + i * 3711) * .15) })), net = s.map((x, i) => pay(-200 + i * 15 + 6, x.due - x.fee, 'bookingcom'));
    assert.deepStrictEqual(match(s, net).ties, s.map((x, i) => [i, i, 'amount'])); const less = s.map((x, i) => pay(-200 + i * 15 + 6, Math.round(x.due - x.fee - x.due * .021), 'bookingcom')), r = match(s, less);
    assert.deepStrictEqual([r.ties, r.near.sort((a, b) => a[0] - b[0])], [[], s.map((x, i) => [i, [i], 17.1])]); less[4].cents += 300; assert.deepStrictEqual(match(s, less).near.map(x => x[0]).sort((a, b) => a - b), [0, 1, 2, 3, 5, 6, 7, 8], 'one that is three dollars beside the fee is not taken for it');
  });
  await test('what is tied together is weighed together: a few cents apart, a part that is still to come, more than was asked for', () => {
    const [a, b, c] = [stay('airbnb', -30, 2, 50000), stay('airbnb', -30, 2, 30000), stay('bookingcom', -30, 2, 10000)], [p, q, r] = [pay(-27, 80000, 'airbnb'), pay(-20, 20000, 'airbnb'), pay(-20, 8300, 'bookingcom')], stand = ties => { const x = M.stand({ stays: [a, b, c], pays: [p, q, r], ties: ties.map(([pay, stay, how]) => ({ pay: pay.id, stay: stay.id, how })) }); return [[a, b, c].map(s => (x.stays.get(s.id) || {}).state), [p, q, r].map(y => (x.pays.get(y.id) || {}).state), (x.pays.get(p.id) || {}).over]; };
    assert.deepStrictEqual(stand([[p, a, 'hand'], [p, b, 'hand']]), [['done', 'done', undefined], ['done', undefined, undefined], 0]); assert.deepStrictEqual(stand([[p, a, 'hand']]), [['done', undefined, undefined], ['part', undefined, undefined], 30000]); assert.deepStrictEqual(stand([[q, a, 'hand']])[0], ['part', undefined, undefined]);
    assert.deepStrictEqual(stand([[q, a, 'short']])[0], ['done', undefined, undefined], 'somebody took the difference for good'); assert.deepStrictEqual(stand([[r, c, 'hand']])[0], [undefined, undefined, 'done'], 'within what its channel may keep');
  });
  await test('what may be its other half is offered, the likeliest first', () => {
    const s = stay('bookingcom', -40, 3, 100000, { fee: 15000 }), late = pay(5 - 30 + 8, 100000, 'bookingcom'), less = pay(-30, 83000, 'bookingcom'), with$ = stay('bookingcom', -38, 3, 47111), both = pay(-29, 147111, 'bookingcom'), far = pay(-30, 60000, 'bookingcom');
    assert.deepStrictEqual(M.offers(s, { stays: [s, with$], pays: [less, both, far, late] }).map(o => [o.pays[0] === late ? 'late' : o.pays[0] === both ? 'both' : 'less', o.stays.length, o.why]), [['late', 1, 'same'], ['both', 2, 'together'], ['less', 1, 'less']]); assert.deepStrictEqual(M.uses(both, { stays: [s, with$] }).map(o => [o.stays.length, o.why]), [[2, 'together']]);
  });

  /* ---------- the words of a bank ---------- */
  await test('who paid is told by the words of the bank, and a column by its name', () => {
    const who = (...t) => (bank.payer(...t) || {}).name; assert.deepStrictEqual([who('AIRBNB PAYMENTS 4977XQ'), who('Deposit', 'BOOKING.COM B.V. NO.8812'), who('VRBO', ''), who('Payroll'), who('')], ['Airbnb', 'Booking.com', 'Vrbo', undefined, undefined]);
    assert.deepStrictEqual(['Date', 'Amount', 'Description', 'Full Description', 'Reservation ID', 'Property Nickname', 'Tags', 'Month'].map(bank.column), ['TransactionDate', 'TransactionAmount', 'TransactionText', 'TransactionDetails', 'TransactionReservation', 'TransactionProperty', 'TransactionTags', '']); assert.deepStrictEqual([bank.isTab('Transactions'), bank.isTab('Balances')], [true, false]);
  });
  await test("only what came into an account a channel pays into is brought in, and rows that say the same are two", () => {
    const rows = [{ day: '2026-12-01', cents: 100, text: 'Airbnb', acct: 'Main' }, { day: '2026-12-02', cents: 500, text: 'Refund', acct: 'Main' }, { day: '2026-12-02', cents: 900, text: 'Interest', acct: 'Savings' }]; assert.deepStrictEqual(bank.ofTheHomes(rows).map(r => r.cents), [100, 500]);
    const [a, b, c] = bank.named([rows[0], rows[0], { ...rows[1], tid: 'T1' }]); assert.ok(b.id === a.id + '-1' && c.id === 'T1' && !/Airbnb/i.test(a.id)); assert.strictEqual(bank.named([rows[1], rows[0]])[1].id, a.id, 'wherever the row stands');
  });

  /* ---------- the app, on a stand-in Mench ---------- */
  class Say extends Error {} class Refuse extends Error {}
  const SITE = { id: 9 }, ME = { id: 7 }, IDS = { airbnb: bank.payer('Airbnb').id, bookingcom: bank.payer('Booking.com').id }; let next = 100; const idOf = h => IDS[h.toLowerCase()] || (IDS[h.toLowerCase()] = ++next), INTENTS = [['Air', '< 28', ['Airbnb', 'PayoutIntoTheBank'], { PayoutDaysAfterCheckIn: '1', PayoutDaysToArrive: '9' }], ['Direct', '>= 1', ['Direct', 'Stripe'], { PayoutDaysAfterCheckIn: '0', PayoutDaysToArrive: '3' }], ['Book', '>= 1', ['Bookingcom', 'PayoutIntoTheBank'], { PayoutDaysAfterCheckOut: '1', PayoutDaysToArrive: '14', PayoutPercentOff: '20' }]].map(([h, nights, refs, terms], i) => ({ id: 901 + i, h, lines: [['PMSNights', nights], ...refs.map(r => [r, null]), ...Object.entries(terms)] }));
  const LISTINGS = [{ id: 1, h: 'Loft', t: 'Loft', up: 0 }, { id: 2, h: 'Shed', t: 'Shed', up: 0, off: true }], CH = new Map([['Airbnb', 'airbnb'], ['Bookingcom', 'bookingcom'], ['Direct', 'direct']].map(([h, key]) => [idOf(h), { key, name: h === 'Bookingcom' ? 'Booking.com' : h }]));
  const R = (i, ch, a, nights, due, more = {}) => ({ id: i, h: 'S' + i, on: 1, code: 'CODE000' + i, a: dayOf(T + a), z: dayOf(T + a + nights), b: dayOf(T + a - 9), due, fee: 0, paid: 0, back: 0, cur: 'CAD', ch: ch === 'bookingcom' ? 'Booking.com' : ch, key: ch.toLowerCase(), ...more }), P = (i, day, cents, text, more = {}) => ({ id: i, h: 'P' + i, from: 500, day: dayOf(T + day), cents, cur: 'CAD', text, details: '', acct: 'Main', category: '', tags: '', code: '', place: '', by: '', tid: '', ...more });
  const STAYS = [R(11, 'Airbnb', -30, 3, 50000), R(12, 'Airbnb', -20, 3, 61000, { paid: 61000 }), R(13, 'Direct', -15, 2, 30000), R(14, 'Airbnb', -2, 3, 70000), R(15, 'Airbnb', -30, 3, 44000, { on: 2 }), R(16, 'Airbnb', -90, 3, 99000), R(17, 'bookingcom', -40, 2, 40000, { fee: 6000 })], CAME = [P(21, -60, 5000, 'Airbnb'), P(22, -27, 50000, 'AIRBNB PAYMENTS'), P(23, -12, 1200, 'Tax refund'), P(24, -28, 33000, 'BOOKING.COM')];
  function world({ came = CAME, stays = STAYS, conns = [{ id: 500, handle: 'Books', name: 'Books', service: 'Google Drive', own: true, app: { born: 'GoogleDrive' }, adapter: { born: 'GoogleDrive' }, kinds: new Map([['PMSTransactions', 'read']]) }] } = {}) {
    const links = []; let no = 1000; const live = () => links.filter(l => !l.gone), run = async (sql, a) => ({ rows: writes(sql, a, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; if (c.entity_out) links.push({ id: ++no, by: c.by, of: c.entity_in, on: c.entity_out, value: c.value }); return no; }) || [] });
    const lines = INTENTS.flatMap(p => p.lines.map(([h, value]) => ({ intent_in: p.id, entity_in: idOf(h), value }))), ways = new Set(Object.values(MENU.ReconciledBy).map(h => '@' + idOf(h)));
    const q = async (sql, a = []) => /FROM mench\.links l JOIN/.test(sql) ? INTENTS.map(p => ({ id: p.id, hashtag: p.h, body: p.h + '\n\nWhen it pays.' })) : /intent_in = ANY/.test(sql) ? lines.filter(l => a[0].includes(l.intent_in)) : /FROM mench\.entities/.test(sql) ? a[0].map(x => ({ id: x, handle: 'H' + x, name: 'N' + x, cover: '', bio: 'What it is' })) : live().map(l => ({ ...l, entity_in: l.of, entity_out: l.on, type: INCLUDE })).filter(fits(sql, a)).sort((x, y) => y.id - x.id);
    const at = app({ q, pool: { connect: async () => ({ query: run, release() {} }) }, pub: { Say, Refuse }, byWhom: async () => [9], born: { idsOf: async (_, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), idOf(h)])) }, pms: { overview: async () => conns, bringing: () => ['GoogleDrive', 'Plaid', 'Stripe'] },
      portfolio: { tookIn: async me => ({ any: me.id === 7, some: me.id === 7 && came.length > 0 }), takings: async (me, entities) => me.id !== 7 ? { any: false } : { any: true, today: '2026-12-28', listings: LISTINGS, stays, came, channels: CH, conns, keepers: new Map([[1, [600]], [2, [600]]]), tags: new Map(), ties: live().filter(l => came.some(p => p.id === l.of) && ways.has(l.value)).map(l => ({ id: l.id, pay: l.of, stay: l.on, value: l.value })), links: live().filter(l => entities.includes(l.of)) } } });
    return { at, live, says: async (f = {}) => { const r = await at.page(ME, f); return { ...r, is: r.rows.map(x => x.h + ' ' + x.is) }; } };
  }
  await test('a payout is counted once it should have come, in days there is money for, through what is connected', async () => {
    const r = await world().says(); assert.deepStrictEqual([r.sum.n, r.sum.done, r.is, r.sum.coming.n, r.sum.nowhere], [3, 0, ['S17 open', 'S11 open', 'S12 open'], 1, { n: 1, ways: ['stripe'] }], 'one is of a listing Genie is off for, one began before there was any money on file, one is on its way, and one is paid through a service that is not connected');
    assert.deepStrictEqual([r.rows[1].late, r.rows[2].pms, r.rows[1].pms, r.found, r.channels.map(c => [c.name, c.n]), r.first], [20, 'paid', 'none', 1, [['Airbnb', 2], ['Booking.com', 1]], '2026-10-29']); assert.deepStrictEqual((await world().says({ genie: '' })).sum.n, 4); assert.deepStrictEqual((await world().says({ channel: 'Booking.com' })).is, ['S17 open']); assert.deepStrictEqual((await world().says({ q: '610.00' })).is, ['S12 open']);
  });
  await test('what fits beyond doubt is matched and written once, and what somebody took apart stays apart', async () => {
    const w = world(); assert.deepStrictEqual(await w.at.act(SITE, ME, { do: 'match' }), { ok: true, ties: 1, stays: 1 }); assert.deepStrictEqual(w.live().map(l => [l.of, l.on, l.value, l.by]), [[22, 11, '@' + idOf('ReconciledByAmount'), 7]]); assert.strictEqual((await w.at.act(SITE, ME, { do: 'match' })).ties, 0);
    const d = await w.says({ view: 'done' }); assert.deepStrictEqual([d.is, d.rows[0].how, d.rows[0].paid, d.sum.done, await w.at.count(ME)], [['S11 done'], 'amount', { day: '2026-12-01', n: 1, cents: 50000, with: 0, less: 0 }, 1, 33]);
    await w.at.act(SITE, ME, { do: 'untie', stay: 'S11' }); assert.deepStrictEqual(w.live().map(l => l.value), ['@' + idOf('ReconciledApart')]); assert.deepStrictEqual([(await w.says()).found, (await w.at.act(SITE, ME, { do: 'match' })).ties], [undefined, 0]); await w.at.act(SITE, ME, { do: 'tie', pays: ['P22'], stays: ['S11'] }); assert.deepStrictEqual(w.live().map(l => l.value), ['@' + idOf('ReconciledByHand')]);
  });
  await test('what does not add up is asked about, and is matched once somebody says what the difference is', async () => {
    const w = world(); assert.deepStrictEqual(await w.at.act(SITE, ME, { do: 'tie', pays: ['P22'], stays: ['S12'] }), { ok: true, asks: true, came: 50000, due: 61000, cur: 'CAD' }); assert.strictEqual(w.live().length, 0); await w.at.act(SITE, ME, { do: 'tie', pays: ['P22'], stays: ['S12'], rest: 'open' });
    let r = await w.says(); assert.deepStrictEqual([r.is, r.rows[2].part], [['S17 open', 'S11 open', 'S12 open'], { came: 50000, due: 61000, n: 0 }]); await w.at.act(SITE, ME, { do: 'tie', pays: ['P22'], stays: ['S12'], rest: 'fine' }); assert.deepStrictEqual([(await w.says({ view: 'done' })).rows[0].paid.less, w.live().map(l => l.value)], [11000, ['@' + idOf('ReconciledShort')]]);
    assert.strictEqual((await w.at.act(SITE, ME, { do: 'tie', pays: ['P24'], stays: ['S17'] })).stays, 1, 'what its channel may keep is no difference'); await assert.rejects(w.at.act(SITE, ME, { do: 'tie', pays: ['P24'], stays: [] }), Say); await assert.rejects(w.at.act(SITE, ME, { do: 'tie', pays: ['P99'], stays: ['S17'] }), Refuse);
  });
  await test('a payout is settled another way with a reason, a transaction is set aside, and both are taken back', async () => {
    const w = world(); await assert.rejects(w.at.act(SITE, ME, { do: 'settle', stay: 'S12', note: ' ' }), Say); await w.at.act(SITE, ME, { do: 'settle', stay: 'S12', note: 'Paid in cash' }); const d = await w.says({ view: 'done' }); assert.deepStrictEqual([d.is, d.rows[0].note, d.rows[0].paid], [['S12 done'], 'Paid in cash', undefined]); await w.at.act(SITE, ME, { do: 'unsettle', stay: 'S12' }); assert.strictEqual((await w.says()).sum.done, 0);
    await w.at.act(SITE, ME, { do: 'aside', pay: 'P23', note: 'GST' }); let t = await w.says({ view: 'transactions', state: 'aside' }); assert.deepStrictEqual([t.is, t.rows[0].note, t.states], [['P23 aside'], 'GST', { open: 3, part: 0, done: 0, aside: 1 }]); await w.at.act(SITE, ME, { do: 'back', pay: 'P23' }); assert.strictEqual(w.live().length, 0);
  });
  await test('from which day on is said for the connections the listings came through, and an empty day takes it back', async () => {
    const w = world(); await w.at.act(SITE, ME, { do: 'since', value: '2026-12-05' }); let r = await w.says(); assert.deepStrictEqual([r.since, r.is, w.live().map(l => [l.of, l.on, l.value])], ['2026-12-05', ['S12 open'], [[idOf('ReconcileSince'), 600, '2026-12-05']]]); await assert.rejects(w.at.act(SITE, ME, { do: 'since', value: 'May' }), Say); await w.at.act(SITE, ME, { do: 'since', value: '' }); assert.deepStrictEqual([w.live().length, (await w.says()).since], [0, '']);
  });
  await test('one of them opens with what may be its other half, or with what is asked for', async () => {
    const w = world(), a = await w.at.one(ME, { stay: 'S17' }); assert.deepStrictEqual([a.stay.rule.h, a.offers.map(o => [o.pay.h, o.why, o.off])], ['Book', [['P24', 'less', 7000]]]); assert.deepStrictEqual((await w.at.one(ME, { stay: 'S17', q: 'tax' })).offers.map(o => [o.pay.h, o.why]), [['P23', 'asked']]);
    const p = await w.at.one(ME, { pay: 'P22' }); assert.deepStrictEqual([p.pay.who, p.offers.map(o => o.stays.map(s => s.h)), p.rows.map(s => s.h)], ['Airbnb', [['S11']], ['S11', 'S15']]); await assert.rejects(w.at.one(ME, { stay: 'S99' }), Refuse);
  });
  await test('while nothing is connected the payouts of this year are shown, the ones the PMS has no payment for first, and nothing is matched', async () => {
    const w = world({ came: [], conns: [] }), r = await w.says(); assert.deepStrictEqual([r.sources, r.ways, r.first, r.since, r.sum.n, r.is[r.is.length - 1], r.connect.map(c => c.n)], [[], [], '', '2026-01-01', 5, 'S12 open', [0, 0, 0]]); assert.deepStrictEqual([await w.at.matchAll(SITE, ME), await w.at.count(ME)], [{ ties: 0, stays: 0 }, 0]);
  });
  await test('Today is told what should have come by now and did not, the one due longest first; and that nothing could say so where nothing is connected', async () => {
    const r = await world().at.late(ME), all = await world().says(); assert.deepStrictEqual([r.n, r.rows.map(x => x.h), r.none], [all.is.length, ['S17', 'S11', 'S12'], undefined]); assert.deepStrictEqual(r.sums, all.sum.due, 'the same sums as in Reconciliation'); assert.strictEqual((await world().at.late(ME, { most: 1 })).rows.length, 1);
    const w = world(); await w.at.act(SITE, ME, { do: 'match' }); assert.deepStrictEqual((await w.at.late(ME)).rows.map(x => x.h), ['S17', 'S12'], 'one that is matched is not late'); assert.deepStrictEqual([await world({ came: [], conns: [] }).at.late(ME), await world().at.late({ id: 8 }), await world().at.late(null)], [{ n: 0, sums: [], rows: [], none: true }, { n: 0, sums: [], rows: [] }, { n: 0, sums: [], rows: [] }]);
  });
  await test('whose guests pay the host themselves is what the payout rules say: the channels whose money comes through Stripe, and not into the bank', async () => {
    assert.deepStrictEqual([...await world().at.direct(CH)], ['direct'], 'Airbnb and Booking.com were paid by their guests'); assert.deepStrictEqual([...await world().at.direct(new Map([[1, { key: 'hopper' }]]))], [], 'of a channel no rule names nobody knows');
  });
  await test('whoever looks after no listing is shown nothing, and nobody is asked for through a key', async () => {
    const r = await world().at.page({ id: 8 }); assert.deepStrictEqual([r.may, r.rows], [false, []]); await assert.rejects(world().at.act(SITE, { id: 8 }, { do: 'tie', pays: ['P22'], stays: ['S11'] }), Refuse); await assert.rejects(world().at.page(null), Refuse); await assert.rejects(world().at.page({ id: 7, viaKey: true }), Refuse); assert.strictEqual(await world().at.count({ id: 7, viaKey: true }), 0);
  });
  await test('every view, state and way Mench lists is one the page and the server know', () => {
    const page = require('fs').readFileSync(__dirname + '/7930782.page.js', 'utf8'), server = require('fs').readFileSync(__dirname + '/7930782.js', 'utf8'); for (const k of Object.keys(MENU.ReconcileOrders)) if (k !== '_') assert.ok(new RegExp('\\b' + k + ':').test(server) || server.includes("'" + k + "'"), k); for (const k of Object.keys(MENU.ReconcileColumns)) if (k !== '_') assert.ok(new RegExp("\\b" + k + "\\b").test(page + server), k);
  });
  if (!process.exitCode) console.log('reconciliation: ' + passed + ' tests passed');
})();
