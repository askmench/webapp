// The page of Skills (apps/7704290.page.js): what each of its tabs holds and counts, the order it stands in, and which intents stand under which. Run: node apps/7704290.page.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const shelf = read('6287.page.js'), its = read('7704290.page.js'), code = cut(shelf, '  const ST = { connector', '  // What narrows a part, beside its search').replace('if (shelf === stApps)', 'if (false)').replace('stNotYet(x) ? 1 : 0', '0') + cut(its, '  const skUnder = ', '  function skStand(') + cut(its, '  const skAsks = ', '  function skCard(') + cut(its, '  function skSays(', '  views.skills = ');
const plain = (key, text, ...values) => text.replace(/\{\}/g, () => values.shift()).replace(/[{}]/g, '');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
async function page(intents, more = {}) {
  const nums = {}, TABS = ['skills', 'loops', 'pending'].map(key => ({ key })), p = new Function('H', 'Tx', 'Hx', 'low', 'ME', 'appOn', 'get', 'n', 'esc', 'menuChoices', 'partNums', 'skShown', code + ' st.shelf = skShelf; return { st, skShelf, stRead, stOf, stSort, stCount, skUnder, skSays, skAsks, skNo };')(
    h => h, plain, plain, v => String(v || '').toLowerCase(), { id: 1 }, (v, on) => '/' + v + '/' + on, async () => ({ ok: true, spaces: [], listings: [], tags: [], intents, ...more }), String, String, () => TABS, nums, null);
  await p.stRead(p.skShelf); return { ...p, nums: () => { p.stCount(); return TABS.map(e => nums[e.key]); } }; }
const at = list => list.map(x => x.tag), YOURS = { space: 'Crew', name: 'Crew', yours: true }, THEIRS = { space: 'Home', name: 'Home' };
const ALL = [{ tag: 'AskForPay', name: 'Ask for payment', about: 'A guest owes', in: ['Crew'], every: true, tags: ['@Stripe'], does: ['skill'] }, { tag: 'Pets', name: 'Pets', about: 'No pets', in: ['Home'], listings: ['Sa'], does: ['skill'] }, { tag: 'AnswerInIdeas', name: 'Answer in ideas', core: true, in: ['MENCH'], does: ['skill'] }, { tag: 'NextPay', name: 'Add the next pay day', ok: true, next: 200, does: ['skill', 'loop'] }, { tag: 'Digest', name: 'Digest', ok: true, next: 100, does: ['loop'] },
  { tag: 'Offered', name: 'Offered', waits: [YOURS], does: ['skill'] }, { tag: 'Mine', name: 'Mine', waits: [THEIRS], does: ['skill'] }, { tag: 'Declined', name: 'Declined', waits: [{ ...YOURS, no: true }], does: ['skill'] }];

(async () => {
  await test('a skill in force stands among the skills, one that is a loop too among both, and one that waits for a yes among the pending alone', async () => {
    const p = await page(ALL); assert.deepStrictEqual(['skills', 'loops', 'pending'].map(k => at(p.stOf(k))), [['AskForPay', 'Pets', 'AnswerInIdeas', 'NextPay'], ['NextPay', 'Digest'], ['Offered', 'Mine', 'Declined']]);
    assert.deepStrictEqual(p.nums(), [4, 2, 2], 'one that was declined is there, and waits for nobody'); p.st.q = 'pay'; assert.deepStrictEqual(p.nums(), [2, 1, 0]);
    assert.deepStrictEqual([at(ALL.filter(p.skAsks)), at(ALL.filter(p.skNo))], [['Offered'], ['Declined']], 'whom it waits for');
  });
  await test('the skills are narrowed to a space, a listing or a tag, and what their tab counts is not', async () => {
    const p = await page(ALL), { st } = p; st.space = 'Crew'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay']); assert.strictEqual(p.nums()[0], 4); st.space = ''; st.listing = 'Sa'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay', 'Pets'], 'with those for every listing'); st.listing = ''; st.tag = '@Stripe'; assert.deepStrictEqual(at(p.stOf('skills')), ['AskForPay']); assert.strictEqual(p.stOf('loops').length, 2);
  });
  await test('what Mench itself works by comes after the reader\'s own; loops: what is wrong, by when they run next, the paused, then what Mench does by itself', async () => {
    const p = await page(ALL), loop = (tag, o) => ({ tag, name: tag, does: ['loop'], ok: true, ...o }); assert.deepStrictEqual(at(p.stSort(p.stOf('skills'), 'skills')), ['AskForPay', 'Pets', 'NextPay', 'AnswerInIdeas']);
    assert.deepStrictEqual(at(p.stSort([loop('Ours', { ours: true, next: 1 }), loop('Later', { next: 9 }), loop('Paused', { paused: true }), loop('Soon', { next: 1 }), loop('Broken', { state: 'trouble', next: 5 }), loop('NoTimes', { ok: false })], 'loops')), ['Broken', 'NoTimes', 'Soon', 'Later', 'Paused', 'Ours']);
  });
  await test('an intent stands under the one that leads to it, in its order; one whose own is not listed stands at the top, and so does one of a ring', async () => {
    const p = await page([]), x = (tag, under, place) => ({ tag, under, place, does: ['skill'] }), t = p.skUnder([x('Last', 'Top', 3), x('Top'), x('First', 'Top', 1), x('Deep', 'First', 1), x('Alone', 'NotListed', 1), x('RingA', 'RingB', 1), x('RingB', 'RingA', 1), x('Self', 'Self', 1)]);
    assert.deepStrictEqual(at(t.tops), ['Top', 'Alone', 'Self', 'RingA']); assert.deepStrictEqual(at(t.kids.get('Top')), ['First', 'Last']); assert.deepStrictEqual(at(t.kids.get('First')), ['Deep']); assert.deepStrictEqual(at(t.kids.get('RingA')), ['RingB']);
  });
  await test('how many are in place is said, whatever is typed, and how many loops are not; of what is pending, what its entity says', async () => {
    const x = (tag, does, o) => ({ tag, name: tag, does, ...o }), p = await page([x('A', ['skill']), x('B', ['skill'], { waits: [YOURS] }), x('C', ['skill', 'loop'], { ok: true }), x('D', ['loop'], { ok: true, paused: true }), x('E', ['loop'], { ok: false })]), says = (key, about) => p.skSays({ key, about }).replace(/<[^>]+>/g, ''); p.st.q = 'zebra';
    assert.match(says('skills'), /^2 in place\./); assert.match(says('loops'), /^1 in place\..+ 1 paused\. 1 with no times it can run at\.$/); assert.strictEqual(says('pending', 'New skills that wait.\nMore of it'), 'New skills that wait.');
  });
  console.log(process.exitCode ? 'skills page: some tests failed' : 'skills page: ' + passed + ' tests passed');
})();
