// Payroll's periods and amounts (apps/7687070.js; Shervin, 14 December 2026, 4:37 pm): "We pay out our payroll for all the work
// done from the 1st to the 15th. We pay out on the 22nd. All the work done from the 16th to the end of the month, we pay
// out on the 7th of the following month."
const assert = require('assert');
const { periodOf, nextOf, beforeOf, payDaysOf, dayStarts, todayIn, codeOf, amountOf } = require('./7687070');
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
t('a day in Vancouver starts at its midnight there', () => {
  // (British Columbia keeps UTC-7 the year round now, as the zone data says: whatever its offset, a day starts at its midnight)
  for (const d of ['2026-12-16', '2026-07-01', '2026-03-08', '2026-11-01']) {
    const at = dayStarts(d);
    assert.strictEqual(todayIn(at), d);
    assert.notStrictEqual(todayIn(at - 1), d);
    assert.ok(new Date(at).toISOString().slice(11, 13) === '07' || new Date(at).toISOString().slice(11, 13) === '08');
  }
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
console.log('payroll: ' + passed + ' tests passed');
