// The numbers of the homes (homenumbers.js; Shervin, 18 and 22 December 2026): one arithmetic for Reports, Owners and Finance.
// Run: node homenumbers.test.js
'use strict';
const assert = require('assert');
const numbers = require('./homenumbers'), { tally, change } = numbers;
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const NOW = Date.parse('2026-12-16T20:00:00Z');              // noon in Vancouver, 16 December
const O = (h, name) => ({ h, name });
const home = (id, t, o = {}) => ({ id, h: 'S' + id, t, parent: '', owners: [], made: '2024-01-01', cur: 'CAD', on: true, ...o });
const stay = (at, a, z, gross, o = {}) => ({ at, h: 'B' + at + a, code: 'C', guest: 'Ana', in: a, out: z, gross, tax: gross / 10, clean: 0, ch: 'Airbnb', cur: 'CAD', booked: a, ...o });
const HOMES = [home(1, 'R1', { owners: [O('OA', 'Olga')] }), home(2, 'R2', { owners: [O('OA', 'Olga')] }), home(3, 'LA', { owners: [O('OB', 'Bob')], cur: 'USD' }), home(4, 'Closed', { on: false }), home(5, 'New', { made: '2026-12-10' }), home(6, 'Building', { multi: true })];
const STAYS = [stay(1, '2026-11-28', '2026-12-03', 500, { clean: 100 }), stay(2, '2026-12-10', '2026-12-14', 800, { ch: 'Vrbo' }), stay(3, '2026-12-20', '2026-12-22', 600, { cur: 'USD', booked: '2026-12-01' }), stay(4, '2026-10-01', '2026-10-05', 400),
  stay(1, '2025-12-04', '2025-12-06', 400), stay(1, '2025-12-28', '2025-12-30', 1000, { booked: '2025-12-20' })];
const book = { homes: HOMES, stays: STAYS };
const app = (o = {}) => numbers({ now: () => NOW, portfolio: { stayBook: async () => 'book' in o ? o.book : book }, payroll: o.payroll, billing: o.billing });

(async () => {
  await test('each night counts in the month it falls in, and each currency stands on its own', () => {
    const t = tally(book, '2026-12', h => String(h.id)), all = t.get('*');
    assert.deepStrictEqual(all.income, { CAD: 1000, USD: 600 }); assert.deepStrictEqual(all.clean, { CAD: 40 }); assert.deepStrictEqual(all.tax, { CAD: 100, USD: 60 });
    assert.deepStrictEqual([all.stays, all.nights], [3, 8]); assert.deepStrictEqual(all.rate, { CAD: 166.67, USD: 300 }, 'an average night in each currency, by the nights paid in it');
    assert.deepStrictEqual(t.get('1').income, { CAD: 200 }, 'two of its five nights are in December');
  });
  await test('a home counts from the month it was made until it is switched off; a building is none', () => {
    const avail = ym => tally(book, ym).get('*').avail;
    assert.strictEqual(avail('2026-12'), 4 * 31, 'R1, R2, LA and the new one'); assert.strictEqual(avail('2026-11'), 3 * 30, 'the new one was not there yet');
    assert.strictEqual(avail('2026-10'), 4 * 31, 'the closed one had its last stay in October'); assert.strictEqual(avail('2023-12'), 0);
  });
  await test('a month not over is set beside what was booked by this day last year', async () => {
    const r = await app().reports({ id: 1 }, {});
    assert.strictEqual(r.ym, '2026-12'); assert.strictEqual(r.over, false); assert.deepStrictEqual(r.was.income, { CAD: 400 }, 'the stay booked on 20 December 2025 was not on the books by the 16th');
    const past = await app().reports({ id: 1 }, { ym: '2025-12' }); assert.deepStrictEqual(past.total.income, { CAD: 1400 }); assert.strictEqual(past.over, true);
    assert.strictEqual(await app().reportsCount({ id: 1 }), 150, '1,000 beside 400'); assert.strictEqual(change({ income: { CAD: 5 } }, { income: {} }), null, 'nothing to set it beside');
    assert.strictEqual(await app({ book: null }).reportsCount({ id: 1 }), null);
  });
  await test('Reports by home, channel, owner and month: the lines add up to the whole', async () => {
    for (const view of ['homes', 'channels', 'owners']) {
      const r = await app().reports({ id: 1 }, { ym: '2026-12', view }), sum = {}; assert.strictEqual(r.view, view);
      for (const x of r.rows) for (const [c, v] of Object.entries(x.income)) sum[c] = Math.round(((sum[c] || 0) + v) * 100) / 100;
      assert.deepStrictEqual(sum, r.total.income, view); assert.strictEqual(r.rows.reduce((n, x) => n + x.nights, 0), r.total.nights);
    }
    assert.deepStrictEqual((await app().reports({ id: 1 }, { ym: '2026-12', view: 'channels' })).rows.map(x => x.name), ['Vrbo', 'Airbnb'], 'the one that brings in most first');
    const m = await app().reports({ id: 1 }, { ym: '2026-12', view: 'months' }); assert.deepStrictEqual([m.rows.length, m.rows[0].key, m.rows[11].key], [12, '2026-12', '2026-01']); assert.deepStrictEqual(m.rows[2].income, { CAD: 400 });
    assert.strictEqual((await app().reports({ id: 1 }, { view: 'nonsense' })).view, 'homes');
  });
  await test('an owner\'s month, stay by stay, and nobody else\'s homes in it', async () => {
    const all = await app().owners({ id: 1 }, { ym: '2026-12' }); assert.deepStrictEqual(all.rows.map(x => [x.name, x.homes]), [['Olga', 2], ['Bob', 1]]); assert.strictEqual(all.without, 1, 'the new home names nobody');
    const r = await app().owners({ id: 1 }, { ym: '2026-12', owner: 'oa' }); assert.deepStrictEqual(r.owner, O('OA', 'Olga')); assert.deepStrictEqual(r.homes.map(h => h.t), ['R1', 'R2']);
    assert.deepStrictEqual(r.lines.map(x => [x.home.t, x.nights, x.of, x.income, x.clean]), [['R1', 2, 5, 200, 40], ['R2', 4, 4, 800, 0]]); assert.deepStrictEqual(r.total.income, { CAD: 1000 });
    assert.ok((await app().owners({ id: 1 }, { owner: 'nobody' })).gone); assert.strictEqual(await app().ownersCount({ id: 1 }), 2);
  });
  await test('Finance counts the pay periods that end in the month, and what Genie costs', async () => {
    const P = { '2026-12-01': { start: '2026-12-01', end: '2026-12-15', after: '2026-12-16' }, '2026-12-16': { start: '2026-12-16', end: '2026-12-31', after: '2027-01-01' } };
    const payroll = { page: async (me, { start }) => ({ ok: true, project: { handle: 'Sup', name: 'Superhost' }, settings: {}, period: P[start], totals: { CAD: 120.5 } }) }, billing = { would: async (s, me, q) => (assert.deepStrictEqual(q, { from: '2026-12', to: '2026-12' }), { ok: true, rate: 2.5, totals: { CAD: { fee: 25 } } }) };
    const r = await app({ payroll, billing }).finance({ id: 1 }, {}); assert.deepStrictEqual(r.payroll, { team: { h: 'Sup', name: 'Superhost' }, periods: 2, totals: { CAD: 241 } }); assert.deepStrictEqual(r.genie, { rate: 2.5, fee: { CAD: 25 } }); assert.strictEqual(r.channels.length, 2);
    const bare = await app({ payroll: { page: async () => { throw new Error('no'); } } }).finance({ id: 1 }, {}); assert.strictEqual(bare.payroll, null, 'one that cannot be read is left out, and the rest stands'); assert.strictEqual(bare.genie, null);
  });
  await test('signed out, still reading, and nothing brought in are said as what they are', async () => {
    for (const f of ['reports', 'owners', 'finance']) { assert.deepStrictEqual(await app()[f](null, {}), { signin: true }); assert.deepStrictEqual(await app({ book: null })[f]({ id: 1 }, {}), { ok: true, loading: true }); assert.deepStrictEqual(await app({ book: { none: true } })[f]({ id: 1 }, {}), { ok: true, none: true }); }
  });
  console.log('homenumbers: ' + passed + ' tests passed');
})();
