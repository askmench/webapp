// Expenses (apps/7703504.js): what somebody paid for a home, for the payroll of that home's country, with whose it is and how it stands. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./7703504'), spaces = require('../spaces');
const { MOST } = make; let passed = 0; const t = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

class Say extends Error {} class Refuse extends Say {}
const DAN = { id: 7, handle: 'Dan', name: 'Dan' }, CARA = { id: 8, handle: 'Cara', name: 'Cara' }, ANN = { id: 5, handle: 'Ann', name: 'Ann', powers: ['maylogforothers'] }, K = { Payroll: 1, PayrollExpense: 31, PayrollAdjustment: 32 };
spaces.stub([{ id: 10, handle: 'Company', name: 'Company', people: { 5: 'admin' } }, { id: 11, handle: 'USA', name: 'Superhost USA', up: 10, people: { 8: 'admin', 7: 'member' } }]);
const NAMED = [[5, 'Ann'], [7, 'Dan'], [8, 'Cara'], [9, 'Bob']].map(([id, handle]) => ({ id, handle, name: handle })), HOMES = [{ id: 61, h: 'Listing1', t: 'SFROOM 2131-R1', city: 'San Francisco', at: [11, 10], cur: 'USD', words: [], all: [{ id: 61, h: 'Listing1', t: 'SFROOM 2131-R1' }, { id: 62, h: 'Listing2', t: 'SFB1 2131-R1' }] }];
// `rows`: what was logged; `files`: what the member sent; `homes`: null while they are read; `pays`: which payroll pays for the home, or none
function app({ rows = [], files = { receipt1: { id: 9001, handle: 'receipt1', by: 7 } }, homes = HOMES, pays = true, runs = false, more = [] } = {}) {
  const wrote = [], USA = { id: 11, handle: 'USA', name: 'Superhost USA', cover: '', runs, paid: true, code: 'USD', currency: { id: 42, handle: 'USDollars', name: 'US dollars', code: 'USD' }, people: new Set([7, 8]) }, days = { start: '2026-12-16', end: '2026-12-31', pay: '2027-01-07' };
  const q = async (sql, args) => (/FROM mench\.active_entities/.test(sql) && args.some(a => [].concat(a).some(h => ['receipt1', 'item1', 'other'].includes(h))) ? Object.values(files).filter(f => args.some(a => [].concat(a).includes(f.handle)) && args.includes(f.by)) : /FROM mench\.active_entities/.test(sql) ? NAMED.filter(u => args.every(a => (Array.isArray(a) ? a.map(Number).includes(u.id) : !NAMED.some(x => x.handle.toLowerCase() === a) || a === u.handle.toLowerCase()))) : []);
  const payroll = { ids: async () => K, ready: () => true, theirs: async me => [{ ...USA, runs: runs || me.id === 5 }, ...more], logged: async () => rows, forHome: async () => (pays ? USA : null), bookOf: async () => ({ today: '2026-12-28', on: () => days, dayOf: at => String(at).slice(0, 10) }), act: async (site, me, body) => { wrote.push(body); return { ok: true }; },
    company: async () => [USA], soon: (...x) => wrote.push('soon'), waiting: async (me, k, x) => (x.runs || x.makes || x.approves ? 3 : 1),
    items: { hands: async () => ({ alone: id => id === 5 }), add: async (site, me, k, x) => { wrote.push(x); return { ok: true, hashtag: 'E1', waits: me.id !== 5, for: ['Ann'] }; } } };
  const of = { of: async () => homes && { rows: homes }, one: async (me, h) => (homes || []).find(x => x.h === h) || null, shown: ({ h, t, city }) => ({ h, t, city }), here: async (me, home, { is, only }) => (only && is === 'stay7' && home.h === 'Listing1' ? { id: 77, h: 'Stay7' } : null) };
  const from = { task: async (me, tag) => (tag === 'FixTheTap' ? { id: 50, tag: 'FixTheTap', about: [homes[0].id], stay: 'Stay9' } : tag === 'Elsewhere' ? { id: 51, tag: 'Elsewhere', about: [1], stay: 'Stay1' } : null), cleaning: async id => (id === 77 ? { id: 52, tag: 'CleanAfter7' } : null) };
  return { wrote, a: make({ q, pub: { Say, Refuse, INCLUDE: 4230 }, payroll, homes: of, from, files: async ids => new Map(ids.filter(id => id > 9000).map(id => [id, { url: '/f/' + (id - 9000), kind: 'photo', handle: id === 9001 ? 'receipt1' : 'item1' }])) }) };
}
const good = { listing: 'Listing1', amount: '24.50', words: 'Bulbs for the @kitchen', files: ['receipt1'] }, refused = (p, re) => assert.rejects(p, e => e instanceof Say && re.test(e.message));

(async () => {
  await t('an amount is read with the sign of its currency or without, and is below 0 with a minus before its first digit, however that is written', async () => {
    for (const [v, n] of [['24.50', 24.5], ['$1,234.5', 1234.5], ['24,50', 24.5], ['-50', -50], ['- 50', -50], ['\u221250', -50], ['-CA$50.00', -50], ['$-50', -50], ['50 - Dan', 50], ['', null], ['lots', null], [undefined, null]]) assert.strictEqual(make.typed(v), n, String(v));
  });
  await t('one is for the payroll of the home: the amount, the home, the files and the day it would be paid, as the member, whose words name nobody; and it says what it does to their payroll', async () => {
    const { a, wrote } = app(), r = await a.act('site', DAN, good), { project, ...x } = wrote[0]; assert.strictEqual(project.handle, 'USA');
    assert.deepStrictEqual(x, { who: { id: 7, handle: 'Dan', name: 'Dan' }, amount: 24.5, back: true, words: 'Bulbs for the @\u200bkitchen', says: 'It is added to the next payroll of Dan.', about: 'SFROOM 2131-R1', refs: ['Listing1', 'receipt1'], due: '2027-01-07' });
    assert.deepStrictEqual([r.waits, r.currency, r.space, r.period.pay], [true, 'USD', { handle: 'USA', name: 'Superhost USA' }, '2027-01-07']);
  });
  await t('the receipt, a photo of the item, or both', async () => { const { a, wrote } = app({ files: { receipt1: { id: 9001, handle: 'receipt1', by: 7 }, item1: { id: 9002, handle: 'item1', by: 7 } } }); await a.act('site', DAN, { ...good, files: ['item1', '@receipt1', 'item1'] }); assert.deepStrictEqual(wrote[0].refs, ['Listing1', 'item1', 'receipt1']); });
  await t('the stay it was for, where the link of the form names one of that home', async () => { const { a, wrote } = app(); for (const stay of ['Stay7', 'Stay8', undefined]) await a.act('site', DAN, { ...good, stay }); assert.deepStrictEqual(wrote.filter(x => x.refs).map(x => x.refs), [['Listing1', 'Stay7', 'receipt1'], ['Listing1', 'receipt1'], ['Listing1', 'receipt1']]); });
  await t('what it was spent for: the task it is logged from, where that is about this home, else the cleaning of the stay its link names. It answers that task, and names its stay', async () => { const { a, wrote } = app(); for (const x of [{ from: 'FixTheTap' }, { from: 'Elsewhere' }, { stay: 'Stay7' }, { from: 'FixTheTap', stay: 'Stay7' }]) await a.act('site', DAN, { ...good, ...x });
    assert.deepStrictEqual(wrote.filter(x => x.refs).map(x => [x.answers, x.refs]), [['FixTheTap', ['Listing1', 'Stay9', 'receipt1']], [undefined, ['Listing1', 'receipt1']], ['CleanAfter7', ['Listing1', 'Stay7', 'receipt1']], ['FixTheTap', ['Listing1', 'Stay7', 'Stay9', 'receipt1']]]); });
  await t('an amount below 0 is taken off the next payroll. With no photo only by whoever may log for others', async () => {
    const { a, wrote } = app(); await a.act('site', DAN, { ...good, amount: '-24.50' }); assert.deepStrictEqual([wrote[0].amount, wrote[0].back, wrote[0].says], [-24.5, false, 'It is taken off the next payroll of Dan.']); await refused(a.act('site', DAN, { ...good, amount: '-24.50', files: [] }), /receipt/);
    await a.act('site', ANN, { ...good, amount: '-24.50', files: [], person: 'Dan' }); assert.deepStrictEqual([wrote[1].amount, wrote[1].who.handle, wrote[1].refs, wrote[2]], [-24.5, 'Dan', ['Listing1'], 'soon'], 'approved as it is written, it is on a payroll at once'); await refused(a.act('site', ANN, { ...good, files: [] }), /receipt/);
  });
  await t('what was spent on a day: what somebody paid and nobody declined, by the clock of the project, with its home and who it was, and what is not approved yet says so', async () => {
    const row = (hashtag, amount, more = {}) => ({ hashtag, title: 'For ' + hashtag, amount, cur: 'USD', back: true, at: '2026-12-28T20:00:00Z', state: 'approved', refs: [61], who: null, ...more }), rows = [row('E1', 24.5), row('E2', 10.25, { state: 'waiting', refs: [7], who: { name: 'Cara' } }), row('E3', 99, { state: 'declined' }), row('E4', 40, { back: undefined }), row('E5', 7, { at: '2026-12-29T20:00:00Z' }), row('E6', 5, { every: true })];
    const { a } = app({ rows }); assert.deepStrictEqual(await a.spent(DAN, '2026-12-28'), { rows: [{ hashtag: 'E1', title: 'For E1', amount: 24.5, cur: 'USD', place: 'SFROOM 2131-R1', who: 'Dan', waits: undefined }, { hashtag: 'E2', title: 'For E2', amount: 10.25, cur: 'USD', place: undefined, who: 'Cara', waits: true }], sums: { USD: 34.75 } }); assert.deepStrictEqual(await a.spent(null, '2026-12-28'), { rows: [], sums: {} });
  });
  await t('the currency a member is paid in is said before they pick a home, where it is one and the same', async () => {
    const cur = async o => (await app(o).a.page(DAN, { view: 'form' })).cur, other = (handle, code) => ({ id: 12, handle, name: handle, code, runs: false, paid: true, people: new Set([7]) });
    assert.strictEqual(await cur(), 'USD'); assert.strictEqual(await cur({ more: [other('LA', 'USD')] }), 'USD'); assert.strictEqual(await cur({ more: [other('Canada', 'CAD')] }), undefined, 'paid in two countries: the home says which');
  });
  await t('what is missing or not theirs is said, and nothing is written', async () => {
    const { a, wrote } = app({ files: { receipt1: { id: 9001, handle: 'receipt1', by: 7 }, other: { id: 9002, handle: 'other', by: 8 } } }); for (const amount of ['', '0', '-0', 'lots', String(MOST + 1), String(-MOST - 1)]) await refused(a.act('site', DAN, { ...good, amount }), /amount/i);
    await refused(a.act('site', DAN, { ...good, words: '  ' }), /what it was for/); await refused(a.act('site', DAN, { ...good, files: [] }), /receipt/); await refused(a.act('site', DAN, { ...good, files: ['receipt1', 'other'] }), /not on/); await refused(a.act('site', DAN, { ...good, listing: 'SomeoneElses' }), /from the list/); await refused(a.act('site', DAN, { ...good, listing: '', space: 'USA' }), /from the list/); await refused(a.act('site', null, good), /Sign in/); assert.strictEqual(wrote.length, 0);
    await refused(app({ homes: null }).a.act('site', DAN, good), /being read/); await refused(app({ pays: false }).a.act('site', DAN, good), /pays for that/);
  });
  await t('for somebody else, and for no home, only by whoever has the key action, whoever runs the payroll; and only for one of its people', async () => {
    const { a, wrote } = app({ files: { receipt1: { id: 9001, handle: 'receipt1', by: 5 } } }); for (const me of [DAN, CARA]) await refused(a.act('site', me, { ...good, person: 'Cara' === me.handle ? 'Dan' : 'Cara' }), /yourself|not on/);
    await a.act('site', ANN, { ...good, person: 'Dan' }); assert.strictEqual(wrote[0].who.handle, 'Dan'); await refused(a.act('site', ANN, { ...good, person: 'Bob' }), /not in this/);
    await a.act('site', ANN, { amount: '-300', words: 'Advance of 20 December', space: 'USA', person: 'Cara' }); assert.deepStrictEqual([wrote[2].amount, wrote[2].who.handle, wrote[2].about, wrote[2].refs, wrote[2].project.handle], [-300, 'Cara', '', [], 'USA']); await refused(a.act('site', ANN, { ...good, listing: '', space: 'Elsewhere' }), /pays for that/);
  });
  await t('once a home is picked the form says where it goes, who approves it and by when it is paid; whoever may log for others is told whom it can be for, with a home or without', async () => {
    const x = await app().a.where(DAN, { listing: 'Listing1' }); assert.deepStrictEqual([x.space.name, x.currency.code, x.period.pay, x.sure, x.heads, x.people], ['Superhost USA', 'USD', '2027-01-07', false, ['Cara'], undefined]);
    const y = await app().a.where(CARA, { listing: 'Listing1' }); assert.deepStrictEqual([y.heads, y.people], [['Ann'], undefined], 'her own is approved by whoever runs the project above'); assert.deepStrictEqual([(await app({ pays: false }).a.where(DAN, { listing: 'Listing1' })).none, (await app().a.where(DAN, { listing: 'x' })).none, (await app().a.where(DAN, { space: 'USA' })).none], [true, true, true]);
    const z = await app().a.where(ANN, { space: 'usa' }); assert.deepStrictEqual([z.home, z.sure, z.people.map(p => p.name)], [undefined, true, ['Cara', 'Dan']]);
  });
  const row = (id, more) => ({ hashtag: 'E' + id, title: 'Expense ' + id, amount: 10, cur: 'USD', at: id, state: 'approved', who: null, by: null, on: { start: 'a', end: 'b', pay: 'c', shut: false }, refs: [31, 61, 9001], ...more });
  await t('one is pending until the payroll that has it is paid, or until it is declined: those are listed, with their home and receipt, and the settled ones where they are asked for', async () => {
    const rows = [row(5, { state: 'waiting', on: null, with: [{ handle: 'Ann' }] }), row(4), row(3, { amount: -4, on: { shut: true } }), row(2, { on: { shut: true, paid: 5 } }), row(1, { every: true }), row(6, { state: 'declined', on: null })], r = await app({ rows }).a.page(DAN), d = await app({ rows }).a.page(DAN, { done: '1' });
    assert.deepStrictEqual([r.rows.map(x => x.hashtag), d.rows.map(x => x.hashtag), r.pending, r.settled, d.pending, d.settled], [['E5', 'E4', 'E3'], ['E6', 'E2'], 3, 2, 3, 2]); assert.deepStrictEqual([r.rows[0].place, r.rows[0].space, r.rows[0].files, 'refs' in r.rows[0]], ['SFROOM 2131-R1', { handle: 'USA', name: 'Superhost USA' }, [{ url: '/f/1', kind: 'photo', handle: 'receipt1', says: '' }], false]);
    assert.deepStrictEqual([r.can, r.runs, r.any, r.own, r.files > 1], [true, undefined, undefined, undefined, true]); assert.strictEqual((await app({ rows: [row(1, { refs: [31, 62, 9001, 9002] })] }).a.page(DAN)).rows[0].files.length, 2);
    const form = await app({ rows }).a.page(ANN, { view: 'form' }); assert.deepStrictEqual([form.rows, form.can, form.any, form.own], [undefined, true, true, [{ handle: 'USA', name: 'Superhost USA' }]], 'the form alone, and the payrolls that something for no home can go on');
  });
  await t('whether a payroll pays for a home, so that a task about it offers the form; and how many are pending, everybody\'s for whoever runs the payroll', async () => {
    assert.deepStrictEqual([await app().a.takes(DAN, HOMES[0]), await app({ pays: false }).a.takes(DAN, HOMES[0]), await app().a.takes(null, HOMES[0])], [true, false, false]); assert.deepStrictEqual([await app().a.open(DAN), await app().a.open(ANN), await app().a.open(null)], [1, 3, 0]);
  });
  await t('approving is the payroll\'s to do', async () => { const { a, wrote } = app(); await a.act('site', CARA, { do: 'decide', space: 'USA', item: 'E1', to: 'approve', amount: 5 }); assert.deepStrictEqual(wrote, [{ do: 'decide', space: 'USA', item: 'E1', to: 'approve' }]); });
  await t('signed out, nothing is read', async () => { assert.deepStrictEqual([await app().a.page(null), await app().a.where(null)], [{ signin: true }, { signin: true }]); });
  console.log('expenses: ' + passed + ' tests passed');
})();
