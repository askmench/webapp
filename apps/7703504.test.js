// Expenses (apps/7703504.js; Shervin, 16 December 2026, 12:28 am): "They would have to write an expense title and an expense
// receipt. They're both required, and then they submit that. That creates a new post that logs the amount and maps the
// property ... the currency of that team, which is already set."
const assert = require('assert');
const make = require('./7703504');
const { inert, MOST } = make;
let passed = 0, waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));

class Say extends Error {}
const ME = { id: 77, handle: 'Cleaner' };
const PROJECT = { id: 500, handle: 'SuperhostManagement', name: 'Superhost Management', cover: '' };
const CAD = { handle: 'CanadianDollars', name: 'Canadian dollars' }, USD = { handle: 'USDollars', name: 'US dollars' };
const LISTINGS = [{ h: 'Listing1', t: 'Cambie Studio', nick: 'Cambie Studio', title: 'Bright studio', address: '1 Cambie St, Vancouver, BC', parent: '' },
  { h: 'Listing2', t: 'Main 2B', nick: 'Main 2B', title: '', address: '2 Main St, Vancouver, BC', parent: '' }];
function app({ listings = { rows: LISTINGS }, currency = CAD, files = { receipt1: { id: 9001, handle: 'receipt1', creator: 77 } } } = {}) {
  const wrote = [], asked = [];
  const q = async (sql, args) => {
    asked.push({ sql, args });
    if (/SELECT handle FROM mench.users WHERE id = \$1/.test(sql)) return args[0] === 31 ? [{ handle: 'PayrollExpense' }] : [];
    if (/FROM mench.users u WHERE lower\(u.handle\)/.test(sql)) { const f = files[String(args[0]).toLowerCase()]; return f && f.creator === args[3] && args[1] === 4260 ? [f] : []; }
    if (/count\(\*\) AS n/.test(sql)) return [{ n: '3' }];
    return [];
  };
  const pms = {
    workspaces: async () => ({ list: [{ handle: 'Me', personal: true }, { handle: PROJECT.handle }, { handle: 'NoCurrencyYet' }] }),
    project: async (me, h) => h === PROJECT.handle
      ? { ok: true, project: PROJECT, currency, currencies: [CAD, USD], connections: [{ id: 10, kin: [11] }] }
      : { ok: true, project: { id: 501, handle: h, name: h }, currency: null, currencies: [CAD, USD], connections: [] },
  };
  const seen = {};
  const portfolio = { expenseListings: async (me, conns) => { seen.conns = conns; return listings; } };
  const pub = { Say, INCLUDE: 4230, publish: async (pool, qq, o) => { wrote.push(o); return { hashtag: 'Expense1' }; } };
  const a = make({ q, pool: {}, pub, pms, portfolio, idsOf: async () => ({ payrollexpense: 31 }), present: async rows => rows.map(r => ({ id: r.id, title: '' })) });
  return { a, wrote, asked, seen };
}
const good = { project: 'SuperhostManagement', amount: '24.50', listing: 'Listing1', title: 'Paper towels', receipt: 'receipt1' };
const refused = async (p, re) => { try { await p; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('a member\'s words in the title name nobody', () => {
  assert.strictEqual(inert('Soap for @Nadine #urgent'), 'Soap for @​Nadine #​urgent');
  assert.strictEqual(inert('  two\n lines  '), 'two lines');
});
t('the projects an expense can be for are the member\'s with a currency, and their connections', async () => {
  const { a } = app(), ps = await a.projectsOf(ME);
  assert.deepStrictEqual(ps.map(p => p.handle), ['SuperhostManagement']);
  assert.deepStrictEqual(ps[0].conns, [10, 11]);
  assert.strictEqual(ps[0].currency.code, 'CAD');
  assert.ok(ps.currencies.has('usdollars'));
});
t('an expense is one post, written as the member: the amount, the currency, the listing, the receipt, limited to the project', async () => {
  const { a, wrote, seen } = app(), r = await a.add('site', ME, good);
  assert.deepStrictEqual(r, { ok: true, hashtag: 'Expense1', amount: 24.5, currency: 'CAD' });
  assert.strictEqual(wrote.length, 1);
  assert.strictEqual(wrote[0].me.id, 77);
  assert.strictEqual(wrote[0].text, 'Paper towels\n@PayrollExpense 24.50\n@CanadianDollars\n@Listing1\n@receipt1\n;@SuperhostManagement');
  assert.deepStrictEqual(seen.conns, [10, 11]);
});
t('a project in US dollars writes its expense in US dollars', async () => {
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
t('the property is one of the listings Genie is on for in that project', async () => {
  await refused(app().a.add('site', ME, { ...good, listing: 'SomeoneElsesListing' }), /property/);
  await refused(app({ listings: null }).a.add('site', ME, good), /being read/);
});
t('a project that is not the member\'s, or has no currency, takes no expense', async () => {
  await refused(app().a.add('site', ME, { ...good, project: 'NoCurrencyYet' }), /currency/);
  await refused(app().a.add('site', ME, { ...good, project: 'AnotherTeam' }), /currency/);
});
t('the page: the projects, the one chosen, its listings', async () => {
  const p = await app().a.page(ME, {});
  assert.strictEqual(p.ok, true);
  assert.strictEqual(p.project, 'SuperhostManagement');
  assert.deepStrictEqual(p.listings.map(l => l.h), ['Listing1', 'Listing2']);
  assert.ok(!('conns' in p.projects[0]) && !('id' in p.projects[0]), 'the page is not sent the ids');
  assert.strictEqual((await app({ listings: null }).a.page(ME, {})).loading, true);
});
t('signed out, nothing is read or written', async () => {
  assert.deepStrictEqual(await app().a.page(null), { signin: true });
  await refused(app().a.add('site', null, good), /Sign in/);
  assert.strictEqual(await app().a.count(null), 0);
});

Promise.all(waiting).then(() => console.log('expenses: ' + passed + ' passed'));
