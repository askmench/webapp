// Expenses (apps/7703504.js): what somebody paid for a home, for the payroll of that home's country, with whose it is and how it stands. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./7703504'), spaces = require('../spaces');
const { MOST } = make; let passed = 0; const t = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

class Say extends Error {} class Refuse extends Say {}
const DAN = { id: 7, handle: 'Dan', name: 'Dan' }, CARA = { id: 8, handle: 'Cara', name: 'Cara' }, K = { Payroll: 1, PayrollExpense: 31, PayrollAdjustment: 32 };
spaces.stub([{ id: 10, handle: 'Company', name: 'Company', people: { 5: 'admin' } }, { id: 11, handle: 'USA', name: 'Superhost USA', up: 10, people: { 8: 'admin', 7: 'member' } }]);
const NAMED = [[5, 'Ann'], [7, 'Dan'], [8, 'Cara']].map(([id, handle]) => ({ id, handle, name: handle })), HOMES = [{ id: 61, h: 'Listing1', t: 'SFROOM 2131-R1', city: 'San Francisco', at: [11, 10], cur: 'USD', words: [] }];
// `rows`: what was logged; `files`: what the member sent; `homes`: null while they are read; `pays`: which payroll pays for the home, or none
function app({ rows = [], files = { receipt1: { id: 9001, handle: 'receipt1', by: 7 } }, homes = HOMES, pays = true, runs = false } = {}) {
  const wrote = [], USA = { id: 11, handle: 'USA', name: 'Superhost USA', cover: '', runs, paid: true, code: 'USD', currency: { id: 42, handle: 'USDollars', name: 'US dollars', code: 'USD' }, people: new Set([7, 8]) }, days = { start: '2026-12-16', end: '2026-12-31', pay: '2027-01-07' };
  const q = async (sql, args) => (/FROM mench\.entities/.test(sql) && args.some(a => a === 'receipt1' || a === 'other') ? Object.values(files).filter(f => args.includes(f.handle) && args.includes(f.by)) : /FROM mench\.entities/.test(sql) ? NAMED.filter(u => args.every(a => (Array.isArray(a) ? a.map(Number).includes(u.id) : !NAMED.some(x => x.handle.toLowerCase() === a) || a === u.handle.toLowerCase()))) : []);
  const payroll = { ids: async () => K, ready: () => true, theirs: async () => [USA], logged: async () => rows, forHome: async () => (pays ? USA : null), bookOf: async () => ({ today: '2026-12-28', on: () => days }), act: async (site, me, body) => { wrote.push(body); return { ok: true }; },
    items: { hands: async () => ({ alone: id => id === 5 }), read: async () => rows, add: async (site, me, k, x) => { wrote.push(x); return { ok: true, hashtag: 'E1', waits: me.id !== 5, for: ['Ann'] }; } } };
  const of = { of: async () => homes && { rows: homes }, one: async (me, h) => (homes || []).find(x => x.h === h) || null, shown: ({ h, t, city }) => ({ h, t, city }) };
  return { wrote, a: make({ q, pub: { Say, Refuse, INCLUDE: 4230 }, payroll, homes: of, files: async ids => new Map(ids.filter(id => id === 9001).map(id => [id, { url: '/f/1', kind: 'photo', handle: 'receipt1' }])) }) };
}
const good = { listing: 'Listing1', amount: '24.50', words: 'Bulbs for the @kitchen', receipt: 'receipt1' }, refused = (p, re) => assert.rejects(p, e => e instanceof Say && re.test(e.message));

(async () => {
  await t('one is for the payroll of the home: the amount, the home, the receipt and the day it would be paid, as the member, and their words name nobody', async () => {
    const { a, wrote } = app(), r = await a.act('site', DAN, good), { project, ...x } = wrote[0]; assert.strictEqual(project.handle, 'USA');
    assert.deepStrictEqual(x, { who: { id: 7, handle: 'Dan', name: 'Dan' }, amount: 24.5, back: true, words: 'Bulbs for the @\u200bkitchen', about: 'SFROOM 2131-R1', refs: ['Listing1', 'receipt1'], due: '2027-01-07' });
    assert.deepStrictEqual([r.waits, r.currency, r.space, r.period.pay], [true, 'USD', { handle: 'USA', name: 'Superhost USA' }, '2027-01-07']);
  });
  await t('something taken off pay needs no receipt, and is below 0', async () => { const { a, wrote } = app(); await a.act('site', DAN, { ...good, receipt: undefined, off: true }); assert.deepStrictEqual([wrote[0].amount, wrote[0].back, wrote[0].refs], [-24.5, false, ['Listing1']]); });
  await t('what is missing or not theirs is said, and nothing is written', async () => {
    const { a, wrote } = app({ files: { receipt1: { id: 9001, handle: 'receipt1', by: 7 }, other: { id: 9002, handle: 'other', by: 8 } } }); for (const amount of ['', '0', '-5', 'lots', String(MOST + 1)]) await refused(a.act('site', DAN, { ...good, amount }), /amount/i);
    await refused(a.act('site', DAN, { ...good, words: '  ' }), /what it was for/); await refused(a.act('site', DAN, { ...good, receipt: '' }), /receipt/); await refused(a.act('site', DAN, { ...good, receipt: 'other' }), /receipt/); await refused(a.act('site', DAN, { ...good, listing: 'SomeoneElses' }), /from the list/); await refused(a.act('site', null, good), /Sign in/); assert.strictEqual(wrote.length, 0);
    await refused(app({ homes: null }).a.act('site', DAN, good), /being read/); await refused(app({ pays: false }).a.act('site', DAN, good), /pays for that/);
  });
  await t('for somebody else only by whoever runs the payroll, and only for one of its people', async () => {
    await refused(app().a.act('site', DAN, { ...good, person: 'Cara' }), /not in this/); const { a, wrote } = app({ files: { receipt1: { id: 9001, handle: 'receipt1', by: 8 } } }); await a.act('site', CARA, { ...good, person: 'Dan' }); assert.strictEqual(wrote[0].who.handle, 'Dan'); await refused(a.act('site', CARA, { ...good, person: 'Ann' }), /not in this/);
  });
  await t('once a home is picked the form says where it goes, who approves it and by when it is paid; whoever runs it can say whom it is for', async () => {
    const x = await app().a.where(DAN, { listing: 'Listing1' }); assert.deepStrictEqual([x.space.name, x.currency.code, x.period.pay, x.sure, x.heads, x.people], ['Superhost USA', 'USD', '2027-01-07', false, ['Cara'], undefined]);
    const y = await app().a.where(CARA, { listing: 'Listing1' }); assert.deepStrictEqual([y.heads, y.people.map(p => p.name)], [['Ann'], ['Dan']], 'her own is approved by whoever runs the project above'); assert.deepStrictEqual([(await app({ pays: false }).a.where(DAN, { listing: 'Listing1' })).none, (await app().a.where(DAN, { listing: 'x' })).none], [true, true]);
  });
  const row = (id, more) => ({ hashtag: 'E' + id, title: 'Expense ' + id, amount: 10, cur: 'USD', at: id, state: 'approved', who: null, by: null, on: { start: 'a', end: 'b', pay: 'c', shut: false }, refs: [31, 61, 9001], ...more });
  await t('the list says of each its home, its receipt and how it stands; what is approved and not paid yet is added up, and what is on every payroll is not an expense', async () => {
    const r = await app({ rows: [row(5, { state: 'waiting', on: null }), row(4), row(3, { amount: -4 }), row(2, { on: { shut: true } }), row(1, { every: true })] }).a.page(DAN); assert.deepStrictEqual(r.rows.map(x => x.hashtag), ['E5', 'E4', 'E3', 'E2']); assert.deepStrictEqual(r.rows[0].place, 'SFROOM 2131-R1'); assert.deepStrictEqual(r.rows[0].receipt, { url: '/f/1', kind: 'photo', handle: 'receipt1' }); assert.ok(!('refs' in r.rows[0]));
    assert.deepStrictEqual([r.owed, r.can, r.runs, r.waits], [{ USD: 6 }, true, false, 0]); assert.strictEqual(await app({ rows: [row(1), row(2)] }).a.count(DAN), 2);
  });
  await t('approving is the payroll\'s to do', async () => { const { a, wrote } = app(); await a.act('site', CARA, { do: 'decide', space: 'USA', item: 'E1', to: 'approve', amount: 5 }); assert.deepStrictEqual(wrote, [{ do: 'decide', space: 'USA', item: 'E1', to: 'approve' }]); });
  await t('signed out, nothing is read', async () => { assert.deepStrictEqual([await app().a.page(null), await app().a.where(null), await app().a.count(null)], [{ signin: true }, { signin: true }, 0]); });
  console.log('expenses: ' + passed + ' tests passed');
})();
