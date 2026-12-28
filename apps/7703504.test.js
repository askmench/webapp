// Expenses (apps/7703504.js): what somebody paid for a home, written as they say it, and listed with whose it is and how it is paid back.
'use strict';
const assert = require('assert'), make = require('./7703504'), spaces = require('../spaces');
const { inert, MOST } = make;
let passed = 0, waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));

class Say extends Error {}
const ME = { id: 77, handle: 'Cleaner' };
const SPACE = { id: 500, handle: 'SuperhostManagement', name: 'Superhost Management', cover: '' };
const CAD = { id: 41, handle: 'CanadianDollars', name: 'Canadian dollars', code: 'CAD' }, USD = { id: 42, handle: 'USDollars', name: 'US dollars', code: 'USD' };
const LISTINGS = [{ h: 'Listing1', t: 'Cambie Studio', nick: 'Cambie Studio', title: 'Bright studio', address: '1 Cambie St, Vancouver, BC', parent: '' },
  { h: 'Listing2', t: 'Main 2B', nick: 'Main 2B', title: '', address: '2 Main St, Vancouver, BC', parent: '' }];
// `rows`: the expenses the ledger holds, as they are read; `runs`: whether the member runs the space; `pays`: the payrolls of a space
const named = [[31, 'PayrollExpense', 'Reimbursement'], [41, 'CanadianDollars', 'Canadian dollars'], [61, 'Listing1', 'Listing'], [9001, 'receipt1', 'Receipt'], [77, 'Cleaner', 'Cleaner'], [78, 'Ann', 'Ann'], [79, 'Owner', 'Owner']].map(([id, handle, name]) => ({ id, handle, name, cover: '' }));
function app({ listings = { rows: LISTINGS }, currency = CAD, files = { receipt1: { id: 9001, handle: 'receipt1', creator: 77 } }, rows = [], runs = false, pays = async () => null, stock = [{ id: 61, t: 'Cambie Studio' }] } = {}) {
  const wrote = [], asked = [];
  spaces.ran = async () => by => by === 79;
  const q = async (sql, args) => {
    asked.push({ sql, args });
    if (/FROM mench.intents p WHERE p.body IS NOT NULL/.test(sql)) return rows.filter(r => r.added || args[1].includes(r.creator));
    if (/nullif\(name, ''\)/.test(sql)) return named.filter(u => args[0].includes(u.id));
    if (/SELECT entity_out FROM mench.links/.test(sql)) return [{ entity_out: 9001 }];
    if (/SELECT handle FROM mench.entities u WHERE u\.id = \$1/.test(sql)) return args[0] === 31 ? [{ handle: 'PayrollExpense' }] : [];
    if (/FROM mench.entities u WHERE lower\(u.handle\)/.test(sql)) { const f = files[String(args[0]).toLowerCase()]; return f && f.creator === args[1] && args[2] === 4260 ? [f] : []; }
    return [];
  };
  const spacesApp = { choices: async () => ({ currencies: [CAD, USD] }),
    mine: async () => [{ ...SPACE, role: 'member', runs, members: [{ id: 77 }, { id: 78 }, { id: 79 }], currency, connections: [{ id: 10, kin: [11] }] }, { id: 501, handle: 'NoCurrencyYet', name: 'NoCurrencyYet', role: 'member', currency: null, connections: [] },
      { id: 502, handle: 'UnderMine', name: 'UnderMine', role: '', currency, connections: [] }] };      // a space under theirs, which they open and which does not pay them
  const seen = {};
  const portfolio = { genieChoices: async (me, conns) => { seen.conns = conns; return listings; }, stock: async () => stock && { listings: stock, ties: [] } };
  const pub = { Say, INCLUDE: 4230, publish: async (pool, qq, o) => { wrote.push(o); return { hashtag: 'Expense1' }; } };
  const a = make({ q, pool: {}, pub, spacesApp, portfolio, paidIn: pays, idsOf: async () => ({ payrollexpense: 31 }), present: async rows => rows.map(r => ({ id: r.id, title: r.body ? r.body.split('\n')[0] : '' })) });
  return { a, wrote, asked, seen };
}
const good = { space: 'SuperhostManagement', amount: '24.50', listing: 'Listing1', title: 'Paper towels', receipt: 'receipt1' };
const refused = async (p, re) => { try { await p; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('a member\'s words in the title name nobody', () => {
  assert.strictEqual(inert('Soap for @Nadine #urgent'), 'Soap for @​Nadine #​urgent');
  assert.strictEqual(inert('  two\n lines  '), 'two lines');
});
t('an expense is one intent, written as the member: the amount, the currency, the listing, the receipt, limited to the space', async () => {
  const { a, wrote, seen } = app(), r = await a.add('site', ME, good);
  assert.deepStrictEqual(r, { ok: true, hashtag: 'Expense1', amount: 24.5, currency: 'CAD' });
  assert.strictEqual(wrote.length, 1);
  assert.strictEqual(wrote[0].me.id, 77);
  assert.strictEqual(wrote[0].text, 'Paper towels\n@PayrollExpense 24.50\n@CanadianDollars\n@Listing1\n@receipt1\n;@SuperhostManagement');
  assert.deepStrictEqual(seen.conns, [10, 11]);
});
t('a space in US dollars writes its expense in US dollars', async () => {
  const { a, wrote } = app({ currency: USD }), r = await a.add('site', ME, good);
  assert.strictEqual(r.currency, 'USD');
  assert.match(wrote[0].text, /\n@USDollars\n/);
});
t('the title and the receipt are both needed', async () => {
  await refused(app().a.add('site', ME, { ...good, title: '   ' }), /title/);
  await refused(app().a.add('site', ME, { ...good, receipt: '' }), /receipt/);
});
t('a receipt is a photo the member sent: not another\'s, not a file that is no photo', async () => {
  await refused(app({ files: { receipt1: { id: 9001, handle: 'receipt1', creator: 12 } } }).a.add('site', ME, good), /receipt/);
  await refused(app().a.add('site', ME, { ...good, receipt: 'nothing' }), /receipt/);
});
t('an amount is a number above 0, and no larger than Payroll takes', async () => {
  for (const amount of ['', '0', '-5', 'lots', String(MOST + 1)]) await refused(app().a.add('site', ME, { ...good, amount }), /amount/i);
  assert.strictEqual((await app().a.add('site', ME, { ...good, amount: '$1,250.00' })).amount, 1250);
});
t('it is for one of the listings Genie is on for in that space', async () => {
  await refused(app().a.add('site', ME, { ...good, listing: 'SomeoneElsesListing' }), /a listing from the list/);
  await refused(app({ listings: null }).a.add('site', ME, good), /being read/);
});
t('a space that is not the member\'s, or has no currency, takes no expense', async () => {
  await refused(app().a.add('site', ME, { ...good, space: 'NoCurrencyYet' }), /currency/);
  await refused(app().a.add('site', ME, { ...good, space: 'AnotherSpace' }), /currency/);
  await refused(app().a.add('site', ME, { ...good, space: 'UnderMine' }), /currency/);
});
t('the form\'s data: the space asked for, its currency, its listings', async () => {
  const p = await app().a.form(ME, { space: 'SuperhostManagement' });
  assert.strictEqual(p.ok, true);
  assert.strictEqual(p.space, 'SuperhostManagement');
  assert.strictEqual(p.currency.code, 'CAD');
  assert.deepStrictEqual(p.listings.map(l => l.h), ['Listing1', 'Listing2']);
  assert.ok(!('conns' in p) && !('id' in p), 'the page is not sent the ids');
  assert.strictEqual((await app({ listings: null }).a.form(ME, { space: 'SuperhostManagement' })).loading, true);
  assert.strictEqual((await app().a.form(ME, { space: 'NoCurrencyYet' })).none, true, 'a space with no currency takes no expense');
});
/* ---------- the list ---------- */
const has = (id, by, amount, more = {}) => ({ id, version: id, hashtag: 'E' + id, body: 'Expense ' + id + '\n…', creator: by, time: '2026-12-2' + (id % 10) + 'T20:00:00Z', refs: [{ u: 31, v: String(amount) }, { u: 41 }, { u: 61 }, { u: 9001 }, { u: 500 }], ...more });
const PAYS = async () => ({ periods: [{ id: 900, start: '2026-12-21', end: '2027-01-03', pay: '2027-01-10', done: false }], of: time => time < '2026-12-22' ? { start: '2026-12-07', end: '2026-12-20', pay: '2026-12-27', done: true } : { start: '2026-12-21', end: '2027-01-03', pay: '2027-01-10', done: false } });
t('a member sees their own: each with its title, its listing by the name they know it by, and the payroll that pays it back; what is still owed is added up', async () => {
  const r = await app({ rows: [has(3, 77, 24.5), has(2, 78, 100), has(1, 77, 10)], pays: PAYS }).a.page(ME);
  assert.deepStrictEqual(r.rows.map(x => [x.hashtag, x.title, x.amount, x.currency, x.place, x.whose, x.by, x.paid.done]), [['E3', 'Expense 3', 24.5, 'CAD', 'Cambie Studio', null, null, false], ['E1', 'Expense 1', 10, 'CAD', 'Cambie Studio', null, null, true]]);
  assert.deepStrictEqual([r.owed, r.runs, r.can, r.space.handle, r.spaces.map(p => p.handle)], [{ CAD: 24.5 }, false, true, 'SuperhostManagement', ['SuperhostManagement']]); assert.ok(!JSON.stringify(r).includes('"in"'), 'which intent the payroll is stays here');
});
t('whoever runs the space sees everybody\'s, each with whose it is, and what they added to a payroll for somebody', async () => {
  const added = has(5, 79, 40, { added: 900, refs: [{ u: 31, v: '40' }, { u: 41 }, { u: 78 }] }), r = await app({ rows: [added, has(3, 77, 24.5), has(2, 78, 100)], runs: true, pays: PAYS }).a.page({ id: 79, handle: 'Owner' });
  assert.deepStrictEqual(r.rows.map(x => [x.hashtag, x.whose && x.whose.handle, x.by, x.place, x.paid.start]), [['E5', 'Ann', null, '', '2026-12-21'], ['E3', 'Cleaner', null, 'Cambie Studio', '2026-12-21'], ['E2', 'Ann', null, 'Cambie Studio', '2026-12-21']]);
  assert.deepStrictEqual(r.owed, { CAD: 164.5 });
});
t('one added by somebody who did not run the space then is not one; a listing the reader does not read has no name; and the number beside the tab is how many it opens on', async () => {
  const x = app({ rows: [has(5, 78, 40, { added: 900 }), has(3, 77, 24.5)], stock: null }), r = await x.a.page(ME); assert.deepStrictEqual(r.rows.map(y => [y.hashtag, y.place, y.paid]), [['E3', '', null]]); assert.strictEqual(await x.a.count(ME), 1);
  const most = require('../numbers')({ shown: 'ExpensesShown' }).shown, many = app({ rows: Array.from({ length: most + 1 }, (_, i) => has(1000 - i, 77, 1)) }), all = await many.a.page(ME); assert.deepStrictEqual([all.rows.length, all.more, all.owed, await many.a.count(ME)], [most, true, {}, most], 'more than are listed: nothing is added up from a part of them');
});
t('signed out, nothing is read or written', async () => {
  assert.deepStrictEqual(await app().a.form(null), { signin: true }); assert.deepStrictEqual(await app().a.page(null), { signin: true });
  await refused(app().a.add('site', null, good), /Sign in/);
  assert.strictEqual(await app().a.count(null), 0);
});

Promise.all(waiting).then(() => console.log('expenses: ' + passed + ' passed'));
