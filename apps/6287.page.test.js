// The page of Apps (apps/6287.page.js): which apps fit what is typed and chosen, what each tab holds and counts, and the order they stand in. Run: node apps/6287.page.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), src = require('fs').readFileSync(require('path').join(__dirname, '6287.page.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const code = cut('  const ST = { agent', '  // What narrows a part, beside its search') + cut('  const stOpen = ', '  /* A square: its picture') + cut('  const stApps = {', '  // What Apps shows under its search');
const plain = (key, text, ...values) => text.replace(/\{\}/g, () => values.shift()).replace(/[{}]/g, '');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
// the page as one reader has it, with the apps the server gave it and those in their left menu
async function page(apps, me = { id: 1 }, more = {}, menu = []) {
  const nums = {}, TABS = ['apps', 'agent', 'pms', 'views', 'active', 'attention'].map(key => ({ key })), p = new Function('H', 'Tx', 'Hx', 'low', 'ME', 'appOn', 'get', 'n', 'esc', 'menuChoices', 'partNums', 'menuApps', 'stShown', 'let appShelf;' + code + ' st.shelf = stApps; return { st, stApps, stRead, stOf, stSort, stCount, stStands };')(
    h => h, plain, plain, v => String(v || '').toLowerCase(), me, (v, on) => '/' + v + '/' + on, async () => ({ ok: true, groups: [{ handle: 'PMSApps', name: 'Property management' }, { handle: 'AIModels', name: 'AI Models' }], apps, ...more }), String, String, () => TABS, nums, new Set(menu), null);
  await p.stRead(p.stApps); return { ...p, nums: () => { p.stCount(); return TABS.map(e => nums[e.key]); } }; }
const at = list => list.map(x => x.handle);
const APPS = [{ handle: 'tasks', name: 'Tasks', about: 'What is to be done', status: 'live', does: ['view'] }, { handle: 'Payroll', name: 'Payroll', about: 'Who is owed what', status: 'live', does: ['view'] }, { handle: 'Old', name: 'Old pay', status: 'retire', does: ['view'] }, { handle: 'Secret', name: 'Secret pay', status: 'live', hidden: true, does: ['view'] },
  { handle: 'Stripe', name: 'Stripe', about: 'Payments', group: 'Money', works: true, does: ['connector'] }, { handle: 'PayPal', name: 'PayPal', works: true, n: 1, does: ['connector'] }, { handle: 'Guesty', name: 'Guesty', group: 'PMSApps', works: true, n: 2, bad: 1, does: ['connector'] }, { handle: 'Calendar', name: 'Google Calendar', works: true, n: 1, bad: 1, does: ['connector'] }, { handle: 'Asana', name: 'Asana', works: true, first: true, does: ['connector'] }];

(async () => {
  await test('every word that is typed is looked for in what an app is called, says, stands under and does; each tab counts its own', async () => {
    const p = await page(APPS), of = (q, part = 'apps') => { p.st.q = q; return at(p.stOf(part)); };
    assert.deepStrictEqual(of('PAY'), ['Payroll', 'Stripe', 'PayPal']); assert.deepStrictEqual(['pms', 'views'].map(k => of('pay', k).length), [2, 1]);
    assert.deepStrictEqual(of('view pay'), ['Payroll']); assert.deepStrictEqual(of('property'), ['Guesty'], 'by the group it stands in'); assert.deepStrictEqual(of('zebra'), []); assert.strictEqual(of('').length, 7);
  });
  await test('what is hidden, or not live yet, is listed for an administrator, among the views, and counted for nobody', async () => {
    const p = await page(APPS, { id: 1 }, { admin: true }); assert.deepStrictEqual(at(p.stOf('views')), ['tasks', 'Payroll', 'Old']); assert.strictEqual(p.stOf('apps').length, 7); assert.deepStrictEqual(p.nums(), [7, 0, 5, 2, 2, 2]);
  });
  await test('one nobody connected before stands among the others, counted and as ready as they are; on the first page, where not all of them fit, what was connected already comes in its place', async () => {
    const p = await page(APPS); assert.ok(at(p.stOf('pms')).includes('Asana')); assert.strictEqual(p.stOf('pms', false).length, 5); assert.strictEqual(p.stStands(p.stApps.data.all.find(x => x.handle === 'Asana')), 'ready');
    p.st.q = 'asana'; assert.deepStrictEqual(at(p.stOf('pms')), ['Asana']);
  });
  await test('Active holds the connectors with a connection that works and the views in the left menu; Needs Attention those with one that does not', async () => {
    const p = await page(APPS, { id: 1 }, {}, ['tasks', 'search']); assert.deepStrictEqual(at(p.stOf('active')), ['tasks', 'PayPal', 'Guesty'], 'one of the two to Guesty works, the only one to Google Calendar does not');
    assert.deepStrictEqual(at(p.stOf('attention')), ['Guesty', 'Calendar']); assert.deepStrictEqual(p.nums(), [7, 0, 5, 2, 3, 2]); assert.deepStrictEqual((await page(APPS.filter(x => !x.bad))).nums(), [5, 0, 3, 2, 1, 0], 'none is left: its tab is not there (page/menucount.js)');
  });
  await test('the connectors are narrowed to a group, and what their tab counts is not', async () => {
    const p = await page(APPS); p.st.group = 'PMSApps'; assert.deepStrictEqual(at(p.stOf('pms')), ['Guesty']); assert.strictEqual(p.stOf('pms', false).length, 5); assert.strictEqual(p.stOf('views').length, 2);
  });
  await test('connectors: what needs its member, the connected, the ready, then those signed in to at the app itself', async () => {
    const p = await page([...APPS, { handle: 'Notion', name: 'Notion', works: true, own: 'signin', does: ['connector'] }]); assert.deepStrictEqual(at(p.stSort(p.stOf('pms'), 'pms')), ['Calendar', 'Guesty', 'PayPal', 'Asana', 'Stripe', 'Notion']);
  });
  await test('an agent stands in a tab of its own, in the order of the connectors, and in none of theirs: it is connected as they are, so it is in use, and asks for its member, as they do', async () => {
    const p = await page([...APPS, { handle: 'Claude', name: 'Claude', group: 'AIModels', works: true, does: ['agent'] }, { handle: 'ChatGPT', name: 'ChatGPT', group: 'AIModels', works: true, n: 1, does: ['agent'] }, { handle: 'Router', name: 'A Router', group: 'AIModels', works: true, n: 1, bad: 1, does: ['agent'] }, { handle: 'NewOne', name: 'New One', works: true, first: true, does: ['agent'] }]);
    assert.deepStrictEqual(at(p.stSort(p.stOf('agent'), 'agent')), ['Router', 'ChatGPT', 'Claude', 'NewOne']); assert.deepStrictEqual(p.nums(), [11, 4, 5, 2, 3, 3]); assert.ok(!at(p.stOf('pms')).includes('Claude')); assert.ok(at(p.stOf('active')).includes('ChatGPT') && at(p.stOf('attention')).includes('Router'));
    p.st.q = 'agent'; assert.deepStrictEqual(at(p.stOf('apps')), ['Claude', 'ChatGPT', 'Router', 'NewOne'], 'by what it is, whoever has built it'); p.st.q = ''; p.st.group = 'PMSApps'; assert.strictEqual(p.stOf('agent').length, 4, 'and no group of the connectors narrows it');
  });
  await test('while something is typed: a name that begins with it, one with a word that does, one that holds it, then the rest, in the order they stand in', async () => {
    const p = await page([{ handle: 'A', name: 'Asks to pay later', does: ['view'] }, { handle: 'B', name: 'Prepayments', does: ['view'] }, { handle: 'C', name: 'Invoices', about: 'pay them', does: ['view'] }, { handle: 'D', name: 'PayPal', works: true, does: ['connector'] }, { handle: 'E', name: 'Paychex', does: ['connector'] }]); p.st.q = 'pay';
    assert.deepStrictEqual(at(p.stSort(p.stOf('apps'), 'apps')), ['D', 'E', 'A', 'B', 'C']);
  });
  console.log(process.exitCode ? 'apps page: some tests failed' : 'apps page: ' + passed + ' tests passed');
})();
