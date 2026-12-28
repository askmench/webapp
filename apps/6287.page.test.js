// The page of Apps (apps/6287.page.js): which apps fit what is typed and chosen, the order they stand in, and which intents stand under which. Run: node apps/6287.page.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), src = require('fs').readFileSync(require('path').join(__dirname, '6287.page.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const code = cut('  const ST = { connector', '  /* A square, of an entity') + cut('  const stTree = ', '  function stStand(') + cut('  function stSays(e) {', '  const stSec = ');
const plain = (key, text, ...values) => text.replace(/\{\}/g, () => values.shift()).replace(/[{}]/g, '');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
// the page as one reader has it, with the apps the server gave it
async function page(apps, me = { id: 1 }, more = {}) {
  const p = new Function('H', 'Tx', 'low', 'ME', 'appOn', 'get', 'Hx', 'n', 'esc', 'let appShelf;' + code + ' return { st, stRead, stOf, stSort, stTree, stSays };')(h => h, plain, v => String(v || '').toLowerCase(), me, (v, on) => '/' + v + '/' + on, async () => ({ ok: true, groups: [{ handle: 'PMSApps', name: 'Property management' }], apps, ...more }), plain, String, String);
  await p.stRead(); return p; }
const at = (list, k = x => x.handle || x.tag) => list.map(k);
const APPS = [{ handle: 'tasks', name: 'Tasks', about: 'What is to be done', status: 'live', does: ['view'] }, { handle: 'Payroll', name: 'Payroll', about: 'Who is owed what', status: 'live', does: ['view'] }, { handle: 'Old', name: 'Old pay', status: 'retire', does: ['view'] }, { handle: 'Secret', name: 'Secret pay', status: 'live', hidden: true, does: ['view'] },
  { handle: 'Stripe', name: 'Stripe', about: 'Payments', group: 'Money', works: true, does: ['connector'] }, { handle: 'PayPal', name: 'PayPal', works: true, n: 1, does: ['connector'] }, { handle: 'Guesty', name: 'Guesty', group: 'PMSApps', works: true, n: 2, bad: true, does: ['connector'] }, { handle: 'Asana', name: 'Asana', does: ['connector'] },
  { tag: 'AskForPay', name: 'Ask for payment', about: 'A guest owes', in: ['Crew'], every: true, tags: ['@Stripe'], does: ['skill'] }, { tag: 'Pets', name: 'Pets', about: 'No pets', in: ['Home'], listings: ['Sa'], does: ['skill'] }, { tag: 'NextPay', name: 'Add the next pay day', ok: true, next: 200, does: ['skill', 'loop'] }, { tag: 'Digest', name: 'Digest', ok: true, next: 100, does: ['loop'] }];

(async () => {
  await test('every word that is typed is looked for in what an app is called, says, stands under and does; each tab counts its own', async () => {
    const p = await page(APPS), of = (q, part = 'apps') => { p.st.q = q; return at(p.stOf(part)); };
    assert.deepStrictEqual(of('PAY'), ['Payroll', 'Stripe', 'PayPal', 'AskForPay', 'NextPay']); assert.deepStrictEqual(['pms', 'views', 'skills', 'loops'].map(k => of('pay', k).length), [2, 1, 2, 1]);
    assert.deepStrictEqual(of('loop pay'), ['NextPay']); assert.deepStrictEqual(of('property'), ['Guesty'], 'by the group it stands in'); assert.deepStrictEqual(of('zebra'), []); assert.strictEqual(of('').length, 9, 'all but the connector nobody built yet');
  });
  await test('what is hidden, or not live yet, is listed for an administrator, among the views', async () => {
    const p = await page(APPS, { id: 1 }, { admin: true }); assert.deepStrictEqual(at(p.stOf('views')), ['tasks', 'Payroll', 'Old']); assert.strictEqual(p.stOf('apps').length, 9);
  });
  await test('a connector nobody has built yet is off the shelf and out of what is counted, until it is searched for or all are asked for', async () => {
    const p = await page(APPS); assert.ok(!at(p.stOf('pms')).includes('Asana')); assert.strictEqual(p.stOf('pms', false).length, 3);
    p.st.q = 'asana'; assert.deepStrictEqual(at(p.stOf('pms')), ['Asana']); p.st.q = ''; p.st.more = true; assert.strictEqual(p.stOf('pms').length, 4);
  });
  await test('a tab is narrowed to a group, a space, a listing or a tag, and what its tab counts is not', async () => {
    const p = await page(APPS), { st } = p; st.group = 'PMSApps'; assert.deepStrictEqual(at(p.stOf('pms')), ['Guesty']); assert.strictEqual(p.stOf('pms', false).length, 3); st.group = '';
    st.space = 'Crew'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay']); st.space = ''; st.listing = 'Sa'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay', 'Pets'], 'with those for every listing'); st.listing = ''; st.tag = '@Stripe'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay']);
  });
  await test('connectors: what needs its member, the connected, the ready, those signed in to at the app itself, then those to ask for; loops: what is wrong, by when they run next, the paused last', async () => {
    const p = await page([...APPS, { handle: 'Notion', name: 'Notion', works: true, own: 'signin', does: ['connector'] }]); p.st.more = true; assert.deepStrictEqual(at(p.stSort(p.stOf('pms'), 'pms')), ['Guesty', 'PayPal', 'Stripe', 'Notion', 'Asana']);
    const loop = (tag, o) => ({ tag, name: tag, does: ['loop'], ok: true, ...o }); assert.deepStrictEqual(at(p.stSort([loop('Later', { next: 9 }), loop('Paused', { paused: true }), loop('Soon', { next: 1 }), loop('Broken', { state: 'trouble', next: 5 }), loop('NoTimes', { ok: false })], 'loops')), ['Broken', 'NoTimes', 'Soon', 'Later', 'Paused']);
  });
  await test('while something is typed: a name that begins with it, one with a word that does, one that holds it, then the rest; what is not here yet after what is found as well and works', async () => {
    const p = await page([{ handle: 'A', name: 'Asks to pay later', does: ['view'] }, { handle: 'B', name: 'Prepayments', does: ['view'] }, { handle: 'C', name: 'Invoices', about: 'pay them', does: ['view'] }, { handle: 'D', name: 'PayPal', works: true, does: ['connector'] }, { handle: 'E', name: 'Paychex', does: ['connector'] }]); p.st.q = 'pay';
    assert.deepStrictEqual(at(p.stSort(p.stOf('apps'), 'apps')), ['D', 'E', 'A', 'B', 'C']);
  });
  await test('an intent stands under the one that leads to it, in its order; one whose own is not listed stands at the top, and so does one of a ring', async () => {
    const p = await page([]), x = (tag, under, place) => ({ tag, under, place, does: ['skill'] }), t = p.stTree([x('Last', 'Top', 3), x('Top'), x('First', 'Top', 1), x('Deep', 'First', 1), x('Alone', 'NotListed', 1), x('RingA', 'RingB', 1), x('RingB', 'RingA', 1), x('Self', 'Self', 1)]);
    assert.deepStrictEqual(at(t.tops), ['Top', 'Alone', 'Self', 'RingA']); assert.deepStrictEqual(at(t.kids.get('Top')), ['First', 'Last']); assert.deepStrictEqual(at(t.kids.get('First')), ['Deep']); assert.deepStrictEqual(at(t.kids.get('RingA')), ['RingB']);
  });
  await test('a skill and a loop are in place by themselves: how many are is said, whatever is typed, and how many are not; of the others, what their entity says', async () => {
    const x = (tag, does, o) => ({ tag, name: tag, does, ...o }), p = await page([x('A', ['skill']), x('B', ['skill'], { waits: true }), x('C', ['skill', 'loop'], { ok: true }), x('D', ['loop'], { ok: true, paused: true }), x('E', ['loop'], { ok: false })]), says = (key, about) => p.stSays({ key, about }).replace(/<[^>]+>/g, ''); p.st.q = 'zebra';
    assert.match(says('skills'), /^2 in place\..+ 1 not in force\.$/); assert.match(says('loops'), /^1 in place\..+ 1 paused\. 1 with no times it can run at\.$/); assert.strictEqual(says('pms', 'What Mench connects to.\nMore of it'), 'What Mench connects to.');
  });
  console.log(process.exitCode ? 'apps page: some tests failed' : 'apps page: ' + passed + ' tests passed');
})();
