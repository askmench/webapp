// What each currency is worth in US dollars (apps/7970176.js): read from a source, kept on Mench, a new one in the place of the one before. On a stand-in Mench. Run: node apps/7970176.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), rates = require('./7970176'), born = require('../born'), entities = require('../entities'), { CURRENCIES } = require('../ids');
const LIST = 900, MONEY = [{ id: 1, handle: 'USDollars', name: 'US Dollars', cover: '', value: 'USD' }, { id: 2, handle: 'CanadianDollars', name: 'Canadian Dollars', cover: '', value: ' cad ' }, { id: 3, handle: 'Euro', name: 'Euro', cover: '', value: 'EUR' }, { id: 4, handle: 'PayPalPay', name: 'PayPal Pay', cover: '', value: '' }];
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
// a Mench that holds the rates in `had`, and a source that says what `says` holds: so many of a currency for one US dollar
function world({ had = [], says = { CAD: 1.4354, EUR: 0.93534 }, day = '2026-12-28', status = 200 } = {}) {
  const links = had.map(([entity_out, value, day], i) => ({ id: 50 + i, entity_out, value, num: Date.parse(day) / 1000 })), asked = [], w = { links, asked, clock: 1e6, turns: 0, says, day, status }; let id = 100;
  const q = async sql => (/FROM mench\.active_links/.test(sql) ? links.filter(l => !l.gone).map(l => ({ ...l })) : []);
  const run = async (sql, args) => ({ rows: writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; links.push({ id: ++id, by: c.by, site: c.site, entity_out: c.entity_out, num: c.num, value: c.value, replaces: c.replaces }); return id; }) || [] });
  w.at = rates({ q, pool: { connect: async () => ({ query: run, release() {} }) }, site: () => 9, by: async () => 77, now: () => w.clock, turn: async () => { w.turns++; return w.at.read(); },
    ask: async url => { const u = new URL(url); asked.push(u.search); return { status: w.status, data: w.status === 200 ? u.searchParams.get('quotes').split(',').filter(c => w.says[c]).map(quote => ({ date: w.day, base: u.searchParams.get('base'), quote, rate: w.says[quote] })) : null }; } });
  return w;
}
(async () => {
  const keep = [born.idOf, entities.under]; born.idOf = async () => LIST; entities.under = async (q, id) => (id === CURRENCIES ? MONEY : []);
  try {
    await test('a rate is what its link says, and its day the number of it, as anybody may write one', () => {
      const num = Date.parse('2026-12-28') / 1000; assert.deepStrictEqual([{ value: '0.69667', num }, { value: ' 0.7 ' }, { value: '' }, { value: 'none', num }, { value: '-1', num }].map(rates.rateOf), [{ worth: 0.69667, day: '2026-12-28' }, { worth: 0.7, day: '' }, {}, {}, {}]);
      assert.deepStrictEqual([rates.said(1 / 1.4354, '2026-12-28'), rates.said(1 / 156.37, '2026-12-28')], [{ value: '0.69667', num }, { value: '0.0063951', num }]); assert.deepStrictEqual([rates.inDollars(10000, { worth: 0.69667 }), rates.inDollars(10000, {}), rates.inDollars(10000, undefined)], [6967, null, null]);
    });
    await test('one that was never asked for is read the first time it is, and written in the name of the app that asks', async () => {
      const w = world(), by = await w.at.of(['CAD', 'USD']); assert.deepStrictEqual([by.get('CAD').worth, by.get('CAD').day, by.get('USD').worth, by.get('EUR').worth, by.size], [0.69667, '2026-12-28', 1, undefined, 3]);
      assert.deepStrictEqual(w.asked, ['?base=USD&quotes=CAD'], 'and nothing is read that nobody has money in'); assert.deepStrictEqual(w.links.map(l => [l.by, l.site, l.entity_out, l.value, l.num]), [[77, 9, 2, '0.69667', Date.parse('2026-12-28') / 1000]]);
      await w.at.of(['CAD', 'USD']); await w.at.of(['XAF']); assert.deepStrictEqual([w.turns, w.asked.length], [1, 1], 'once it is there nobody asks again, nor for what no currency goes by');
    });
    await test('a new day takes the place of the one before, and the same rate is not written twice', async () => {
      const w = world({ had: [[2, '0.7', '2026-12-27']] }); assert.strictEqual(await w.at.read(), 'CAD 0.69667 2026-12-28'); assert.deepStrictEqual(w.links.map(l => [l.value, !!l.gone, l.replaces]), [['0.7', true, undefined], ['0.69667', false, 50]]);
      assert.strictEqual(await w.at.read(), '', 'nothing to write is nothing to say'); w.says.CAD = 1.44; assert.strictEqual(await w.at.read(), 'CAD 0.69444 2026-12-28', 'the average of a day moves while more is published'); assert.strictEqual(w.links.filter(l => !l.gone).length, 1);
    });
    await test('while the source does not answer the rate there was goes on, the work says that it failed, and a page asks no more than once a minute', async () => {
      const w = world({ had: [[2, '0.7', '2026-12-27']], status: 503 }); await assert.rejects(w.at.read(), /gave no rates \(503\)/); assert.strictEqual((await w.at.of(['CAD'])).get('CAD').worth, 0.7);
      assert.strictEqual((await w.at.of(['EUR'])).get('EUR').worth, undefined); await w.at.of(['EUR']); assert.strictEqual(w.turns, 1); w.clock += 61000; w.status = 200; assert.strictEqual((await w.at.of(['EUR'])).get('EUR').worth, 1.0691); assert.strictEqual(w.turns, 2);
    });
    await test('what the source says of anything else is passed over', async () => {
      const w = world({ had: [[2, '0.7', '2026-12-27']] }), ask = [{ date: '2026-12-28', base: 'EUR', quote: 'CAD', rate: 9 }, { date: 'soon', base: 'USD', quote: 'CAD', rate: 9 }, { date: '2026-12-28', base: 'USD', quote: 'CAD', rate: 0 }, { date: '2026-12-28', base: 'USD', quote: 'EUR', rate: 1 }, null];
      const at = rates({ q: async sql => (/FROM mench\.active_links/.test(sql) ? w.links : []), pool: null, site: () => 9, by: async () => 77, ask: async () => ({ status: 200, data: ask }) }); assert.strictEqual(await at.read(), '');
    });
  } finally { [born.idOf, entities.under] = keep; }
  console.log(process.exitCode ? 'rates: some tests failed' : 'rates: ' + passed + ' tests passed');
})();
