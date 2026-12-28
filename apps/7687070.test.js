// Payroll's periods and amounts (apps/7687070.js): "We pay out our payroll for all the work done from the 1st to the 15th. We
// pay out on the 22nd. All the work done from the 16th to the end of the month, we pay out on the 7th of the following month."
const assert = require('assert');
const payroll = require('./7687070'), { periodOf, nextOf, beforeOf, payDaysOf, codeOf, amountOf, breakdown } = payroll;
let passed = 0;
const t = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

const semi = { freq: 'semimonthly', pay: [22, 7] };
t('twice a month: the 1st to the 15th, paid on the 22nd', () => assert.deepStrictEqual(periodOf(semi, '2026-12-14'), { start: '2026-12-01', end: '2026-12-15', pay: '2026-12-22' }));
t('twice a month: the 16th to the end, paid on the 7th of the next month', () => assert.deepStrictEqual(periodOf(semi, '2026-12-16'), { start: '2026-12-16', end: '2026-12-31', pay: '2027-01-07' }));
t('twice a month: February ends on its last day', () => { assert.strictEqual(periodOf(semi, '2027-02-20').end, '2027-02-28'); assert.strictEqual(periodOf(semi, '2028-02-20').end, '2028-02-29'); });
t('twice a month: the next and the one before', () => {
  assert.strictEqual(nextOf(semi, periodOf(semi, '2026-12-14')).start, '2026-12-16');
  assert.strictEqual(nextOf(semi, periodOf(semi, '2026-12-20')).start, '2027-01-01');
  assert.strictEqual(beforeOf(semi, periodOf(semi, '2027-01-03')).start, '2026-12-16');
});
t('once a month: paid on the 7th of the next', () => assert.deepStrictEqual(periodOf({ freq: 'monthly', pay: [7] }, '2026-12-31'), { start: '2026-12-01', end: '2026-12-31', pay: '2027-01-07' }));
t('a pay day past the end of a short month falls on its last day', () => assert.strictEqual(periodOf({ freq: 'monthly', pay: [31] }, '2027-01-10').pay, '2027-02-28'));
t('every week, from the day weeks start on', () => {
  const w = { freq: 'weekly', pay: [5], anchor: '2026-12-07' };
  assert.deepStrictEqual(periodOf(w, '2026-12-14'), { start: '2026-12-14', end: '2026-12-20', pay: '2026-12-25' });
  assert.deepStrictEqual(periodOf(w, '2026-12-06'), { start: '2026-11-30', end: '2026-12-06', pay: '2026-12-11' });
});
t('every two weeks', () => {
  const b = { freq: 'biweekly', pay: [7], anchor: '2026-12-07' };
  assert.deepStrictEqual(periodOf(b, '2026-12-20'), { start: '2026-12-07', end: '2026-12-20', pay: '2026-12-27' });
  assert.strictEqual(nextOf(b, periodOf(b, '2026-12-20')).start, '2026-12-21');
  assert.strictEqual(beforeOf(b, periodOf(b, '2026-12-07')).start, '2026-11-23');
});
t('pay days read back, with what is missing taken from the usual', () => {
  assert.deepStrictEqual(payDaysOf('semimonthly', '22,7'), [22, 7]);
  assert.deepStrictEqual(payDaysOf('semimonthly', ''), [22, 7]);
  assert.deepStrictEqual(payDaysOf('semimonthly', '20'), [20, 7]);
  assert.deepStrictEqual(payDaysOf('monthly', '5'), [5]);
});
t('currencies by their three letters', () => {
  assert.strictEqual(codeOf({ handle: 'CanadianDollars', name: 'Canadian Dollars' }), 'CAD');
  assert.strictEqual(codeOf({ handle: 'USDollars', name: 'US Dollars' }), 'USD');
  assert.strictEqual(codeOf(null), '');
});
t('amounts as written', () => {
  assert.strictEqual(amountOf('90'), 90);
  assert.strictEqual(amountOf('$1,250.50'), 1250.5);
  assert.strictEqual(amountOf('-40'), -40);
  assert.strictEqual(amountOf('12,5'), 12.5);
  assert.strictEqual(amountOf('none'), null);
});
t('a payroll\'s breakdown: the hours and what they paid, the tasks with a fixed payout, the reimbursements, the adjustments, the rent', () => {
  const b = breakdown({ hours: 6.5, unpriced: 0, rent: 500, net: { CAD: 120 },
    tasks: [{ custom: true, cur: 'CAD', amount: 130, hours: 6.5 }, { cur: 'CAD', amount: 80 }, { cur: 'USD', amount: 40 }, { custom: true, cur: '', amount: null, hours: 1 }],
    expenses: [{ cur: 'CAD', amount: 24.5 }, { cur: 'CAD', amount: 10 }], adjustments: [{ cur: 'CAD', amount: -15 }] });
  assert.deepStrictEqual(b.hourly, { CAD: 130 });
  assert.deepStrictEqual(b.fixed, { count: 2, paid: { CAD: 80, USD: 40 } });
  assert.deepStrictEqual(b.reimbursed, { count: 2, paid: { CAD: 34.5 } });
  assert.deepStrictEqual(b.adjusted, { count: 1, paid: { CAD: -15 } });
  assert.strictEqual(b.rent, 500); assert.deepStrictEqual(b.net, { CAD: 120 }); assert.strictEqual(b.hours, 6.5);
});
// A payroll's days begin and end by the clock of its space: at half past midnight in Vancouver on the 1st of January it is still the 31st
// of December in Los Angeles, and what is finished then falls in the period before
(async () => {
  require('../zones').stub({ site: 'America/Vancouver', own: { 11: 'America/Los_Angeles' }, up: { 12: 11 } }); require('../spaces').stub([{ id: 10, handle: 'Canada' }, { id: 11, handle: 'USA' }, { id: 12, handle: 'CleanLA', up: 11 }]);
  const asked = [], K = { payroll: 1, payrollfrequency: 2, payrollstart: 3, payrollend: 4, payrollpaydate: 5, payrollsemimonthly: 6, todo: 7, finished: 8 };
  const q = async (sql, args) => { if (/fin\.at >= \$2/.test(sql)) asked.push([args[1], args[2]]); return /entity_in = \$2 AND entity_out IS NOT NULL/.test(sql) && args[0] === 2 ? [{ id: 90, entity_out: 6, value: null }] : []; };
  const all = [['Canada', 10], ['USA', 11], ['CleanLA', 12]].map(([handle, id]) => ({ id, handle, name: handle, cover: '', runs: true, role: 'admin', direct: 1, members: [{ id: 5, handle: 'Ali', name: 'Ali', cover: '' }] }));
  const app = payroll({ q, pub: { Say: Error }, idsOf: async () => K, OPEN: '$L', GRANTED: () => 'false', now: () => Date.parse('2027-01-01T07:30:00Z'), portfolio: { teamUsers: async () => [] },
    spacesApp: { brief: async () => all, mine: async () => all, one: async (me, h) => { const t = all.find(x => x.handle === h); return { ...t, space: t }; } } });
  const seen = []; for (const space of ['Canada', 'USA', 'CleanLA']) { asked.length = 0; const r = await app.page({ id: 5 }, { space }); seen.push([space, r.today, r.period.start, r.period.end, ...asked[0]]); }
  assert.deepStrictEqual(seen, [['Canada', '2027-01-01', '2027-01-01', '2027-01-15', '2027-01-01T07:00:00.000Z', '2027-01-16T07:00:00.000Z'],
    ['USA', '2026-12-31', '2026-12-16', '2026-12-31', '2026-12-16T08:00:00.000Z', '2027-01-01T08:00:00.000Z'], ['CleanLA', '2026-12-31', '2026-12-16', '2026-12-31', '2026-12-16T08:00:00.000Z', '2027-01-01T08:00:00.000Z']], 'a space that says none goes by the one above it');
  const pays = await app.paidIn({ id: 5 }, 'USA'); assert.deepStrictEqual([pays.periods, pays.of('2027-01-01T07:30:00Z')], [[], { id: undefined, start: '2026-12-16', end: '2026-12-31', pay: '2027-01-07', done: false }], 'what was paid for a home is paid back in the payroll of the day it was there, by the clock of the space');
  passed++;
})().catch(e => { console.error('FAILED: the clock of a space\n  ' + (e.stack || e)); process.exitCode = 1; }).finally(() => 

console.log('payroll: ' + passed + ' tests passed'));
