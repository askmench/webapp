// What Genie would have cost over past months (apps/5733853.js would), on stand-in listings and stays
const assert = require('assert');
const B = require('./5733853.billing');
const props = [{ id: 1, h: 'A', title: 'Loft', via: ['GuestyCanada'], kind: 'pms', on: true, intervals: [[Date.parse('2026-12-10'), null]] },
  { id: 2, h: 'B', title: 'Studio', via: ['GuestyUSA'], kind: 'direct', on: true, intervals: [] }, { id: 3, h: 'C', title: 'Off now', via: [], kind: 'pms', on: false, intervals: [[0, 1]] }];
const stays = [{ prop: 1, in: '2026-02-01', out: '2026-02-11', gross: 1000, currency: 'CAD' }, { prop: 1, in: '2026-11-28', out: '2026-12-03', gross: 500, currency: 'CAD' },
  { prop: 2, in: '2026-05-01', out: '2026-05-05', gross: 400, currency: 'USD' }, { prop: 3, in: '2026-05-01', out: '2026-05-05', gross: 999, currency: 'CAD' }, { prop: 1, in: '2026-01-25', out: '2026-02-04', gross: 1000, currency: 'CAD' }];
require('../zones').stub({ site: 'America/Vancouver', own: { 11: 'America/Los_Angeles' } });
const born = require('../born'); born.idOf = async () => 99; born.idsOf = async (q, handles) => Object.fromEntries(handles.map((h, i) => [h.toLowerCase(), i + 1]));
let rate = '2.5%';                                           // what the link from Talk To Genie to @GenieCommissionRate says
const GB = require('./5733853')({ pool: null, q: async sql => /coalesce\(value/.test(sql) && rate ? [{ value: rate }] : [], pub: { Say: class extends Error {} }, pms: {}, portfolio: { billingOf: async () => ({ props, stays, companies: [] }) }, now: () => Date.parse('2026-12-14T12:00:00Z') });
(async () => {
  const r = await GB.would({}, { id: 1 }, {});
  assert.deepStrictEqual([r.from, r.to, r.months.length, r.rate, r.listings], ['2026-02', '2026-11', 10, 2.5, 2]);
  const a = r.props.find(p => p.h === 'A'), b = r.props.find(p => p.h === 'B');
  // Loft: February 1000 + 3 of the January stay's 10 nights (300) = 1300; November 3 of 5 nights of 500 = 300; total 1600, fee 40, 4 a month
  assert.deepStrictEqual([a.income, a.fee, a.perMonth, a.months['2026-02'], a.months['2026-11']], [{ CAD: 1600 }, { CAD: 40 }, { CAD: 4 }, { CAD: 1300 }, { CAD: 300 }]);
  assert.deepStrictEqual([b.income, b.fee, b.perMonth], [{ USD: 400 }, { USD: 10 }, { USD: 1 }]);
  assert.deepStrictEqual(r.totals, { CAD: { income: 1600, fee: 40, props: 1, perMonth: 4 }, USD: { income: 400, fee: 10, props: 1, perMonth: 1 } });
  assert.ok(!r.props.some(p => p.h === 'C'), 'a property Genie is off for now is left out');
  const r2 = await GB.would({}, { id: 1 }, { from: '2026-05', to: '2026-05' });
  assert.deepStrictEqual([r2.months, r2.totals.USD.fee, r2.totals.CAD], [['2026-05'], 10, undefined]);
  rate = ''; const none = await GB.would({}, { id: 1 }, { from: '2026-05', to: '2026-05' }); assert.deepStrictEqual([none.rate, none.totals.USD.income, none.totals.USD.fee], [0, 400, 0], 'with no rate on the ledger nothing is owed');
  // the invoices of a month: each company's once the month is over by its own clock. At half past midnight in Vancouver it is still December in Los Angeles
  rate = '2.5%'; let at = '2027-01-01T07:30:00Z'; const written = [], all = [10, 11].map((company, i) => ({ id: 20 + i, title: 'Loft', kind: 'pms', on: true, company, intervals: [[0, null]] }));
  const make = require('./5733853')({ pool: null, pms: {}, now: () => Date.parse(at), portfolio: { billingOf: async () => ({ companies: [10, 11], props: all, stays: all.map(p => ({ prop: p.id, in: '2026-12-10', out: '2026-12-20', gross: 1000, currency: 'CAD' })) }) },
    q: async (sql, args) => /coalesce\(value/.test(sql) ? [{ value: rate }] : /SELECT handle, coalesce/.test(sql) ? [{ handle: 'Co' + args[0], name: 'Co ' + args[0] }] : /m\.intent_in AS intent/.test(sql) ? written.filter(w => w.company === args[1]) : [],
    pub: { Say: Error, parse: async () => ({}), isLimited: () => true, publish: async (pool, q, { text }) => { const id = written.length + 1; written.push({ intent: id, hashtag: 'I' + id, company: +/;@(\d+)$/.exec(text)[1], value: /@\d+ (.*)/.exec(text)[1], made: at }); return { id }; } } });
  const month = async when => { at = when; const r = await make.makeFor({ id: 1 }, { id: 2 }, '2026-12'); return [r.made, r.waiting, written.map(w => w.company + ' ' + w.value).join(', ')]; };
  assert.deepStrictEqual(await month('2027-01-01T07:30:00Z'), [1, true, '10 2026-12 CAD 25.00'], 'the other is asked for again in an hour');
  assert.deepStrictEqual(await month('2027-01-01T08:30:00Z'), [1, false, '10 2026-12 CAD 25.00, 11 2026-12 CAD 25.00']);
  assert.deepStrictEqual((await month('2027-01-01T09:30:00Z')).slice(0, 2), [0, false], 'each once');
  console.log('would: ok');
})().catch(e => { console.error(e); process.exit(1); });
