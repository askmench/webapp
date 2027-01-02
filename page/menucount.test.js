// The numbers of the left menu as a page asks for them and draws them (page/menucount.js). Run: node page/menucount.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'menucount.js'), 'utf8'), wait = () => new Promise(r => setImmediate(r));
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// a page with these entries: what it asks the server, answered by hand, and the clock it sets
// (`tabs`: the row of tabs of an app on it, { parts: those of the app itself, over: the app, '' where it is the one open, reads: what that app says its parts hold })
function page(entries, bar, tabs) {
  const p = { asked: [], timers: [], foot: 0, heard: {} }, box = k => ({ hidden: true, textContent: '', classList: { toggle() {} }, setAttribute() {}, k }), nav = entries.map(k => { const b = { ...box(k), closest: () => null }; return { dataset: { mkey: k }, b, querySelector: () => b, closest: s => (bar && s === '#tabbar' ? {} : null) }; });
  const document = { hidden: false, addEventListener: (ev, f) => { p.heard[ev] = f; }, querySelector: () => null, querySelectorAll: s => s === '[data-mkey]' || (tabs && s === '#main [data-mkey]') ? nav : tabs && s === '#main .apptabs [data-part]' ? row : [] }, row = ((tabs || {}).parts || []).map(k => ({ ...box(k), dataset: { part: k }, closest: () => null })); p.brought = [];
  const has = { document, undone: p.undone = [], ME: { id: 1 }, pfToday: () => '2026-12-10', W: x => x, Tx: (h, t, ...v) => v.join(' '), urlOf: x => '/' + x, n: x => Number(x).toLocaleString('en-US'), shortNum: x => x > 9999 ? Math.round(x / 1000) + 'K' : String(x), footAgain: () => { p.foot++; }, waitNums: () => { p.told = p.numsWaiting(); },
    overOf: () => (tabs || {}).over || '', route: () => ['here'], bring: async (what, quiet) => { p.brought.push(what + (quiet ? ' quietly' : '')); }, late: async (what, ...a) => tabs.reads(p.partNums, ...a),
    ask: url => new Promise(r => p.asked.push({ url, answer: async o => { r(o); await wait(); } })), setTimeout: (f, ms) => { p.timers.push({ f, ms }); return p.timers.length; }, clearTimeout: id => { if (id) p.timers[id - 1].off = true; } };
  Object.assign(p, new Function(...Object.keys(has), src + '\nreturn { menuNums, menuPaint, nums, tabsDrawn, partNums, numsWaiting };')(...Object.values(has)), { document, titles: () => Object.fromEntries(nav.map(a => [a.dataset.mkey, a.b.title])), shows: () => Object.fromEntries(nav.map(a => [a.dataset.mkey, a.b.hidden ? null : a.b.textContent])), last: () => p.timers[p.timers.length - 1] }); return p;
}

(async () => {
  await test('it asks for the entries it drew, draws what it is told, and asks again when the server says', async () => {
    const p = page(['saved', 'tasks', 'messages', '/@omar']); p.menuNums(); assert.strictEqual(p.asked.length, 1); assert.ok(p.asked[0].url.includes('for=saved,tasks,messages,%2F%40omar') && p.asked[0].url.endsWith('&said='));
    await p.asked[0].answer({ counts: { saved: 3, messages: 112, '/@omar': 12345 }, kinds: { saved: 'total', tasks: 'total', messages: 'new' }, means: { saved: 'Intents you saved' }, said: 'a1b2', mark: 77, again: 240 });
    assert.deepStrictEqual(p.shows(), { saved: '3', tasks: null, messages: '112', '/@omar': '12,345' }); assert.strictEqual(p.nums.mark, 77); assert.strictEqual(p.foot, 1);
    assert.strictEqual(p.last().ms, 240); p.last().f(); assert.strictEqual(p.asked.length, 2); assert.ok(p.asked[1].url.endsWith('&said=a1b2')); await p.asked[1].answer({ counts: { tasks: 0, messages: 0 }, kinds: { tasks: 'total' }, again: 60000 });
    assert.deepStrictEqual(p.shows(), { saved: '3', tasks: null, messages: null, '/@omar': '12,345' }, 'a 0 is not shown');
  });
  await test('a share is said in percent, and only what waits is shortened to 99+, in the bar of a phone', async () => {
    const p = page(['channels', 'messages']); p.menuNums(); await p.asked[0].answer({ counts: { channels: 81, messages: 112 }, kinds: { channels: 'share', messages: 'new' }, means: { channels: 'Average' }, said: 'a', again: 60000 }); assert.deepStrictEqual(p.shows(), { channels: '81%', messages: '112' }); assert.strictEqual(p.titles().channels, 'Average: 81%');
    const bar = page(['channels', 'messages'], true); bar.menuNums(); await bar.asked[0].answer({ counts: { channels: 81, messages: 112 }, kinds: { channels: 'share', messages: 'new' }, again: 60000 }); assert.deepStrictEqual(bar.shows(), { channels: null, messages: '99+' });
  });
  await test('what was changed here is counted at once, on top of a number that was asked for before the server had it', async () => {
    const p = page(['tasks']), done = { counts: { tasks: -1 }, told: 0 }; p.menuNums(); await p.asked[0].answer({ counts: { tasks: 12 }, kinds: {}, again: 60000 }); p.undone.push(done); p.menuPaint(); assert.deepStrictEqual(p.shows(), { tasks: '11' });
    p.menuNums(); await p.asked[1].answer({ counts: { tasks: 12 }, kinds: {}, again: 60000 }); assert.deepStrictEqual(p.shows(), { tasks: '11' }, 'the server does not know of it yet'); done.told = Date.now() + 5; p.menuPaint(); assert.deepStrictEqual(p.shows(), { tasks: '11' }); done.told = 1; p.menuNums(); await p.asked[2].answer({ counts: { tasks: 11 }, kinds: {}, again: 60000 }); assert.deepStrictEqual(p.shows(), { tasks: '11' }, 'and now it does');
  });
  await test('a page that waits says the numbers it has as the server gave them, none while they are asked for, and waits anew once they came', async () => {
    const p = page(['tasks', 'messages', 'stats']); p.undone.push({ counts: { tasks: -1 }, told: 0 }); p.menuNums(); assert.deepStrictEqual(p.numsWaiting(), {}); await p.asked[0].answer({ counts: { tasks: 12, messages: 3 }, kinds: { messages: 'new' }, again: 60000 });
    assert.deepStrictEqual(p.told, { tasks: 12, messages: 3 }, 'not what was changed here since, which the server counts for itself'); p.menuNums(); assert.deepStrictEqual(p.numsWaiting(), {});
  });
  await test('one question at a time: what is written meanwhile is asked about as soon as that one is answered', async () => {
    const p = page(['saved']); p.menuNums(); p.menuNums(); p.menuNums(); assert.strictEqual(p.asked.length, 1); await p.asked[0].answer({ counts: { saved: 1 }, kinds: {}, again: 60000 });
    assert.ok(p.last().ms <= 1000, 'it waits a minute'); p.last().f(); assert.strictEqual(p.asked.length, 2); await p.asked[1].answer({ counts: { saved: 2 }, kinds: {}, again: 60000 }); assert.deepStrictEqual(p.shows(), { saved: '2' }); assert.strictEqual(p.last().ms, 60000);
  });
  await test('a page out of sight asks for nothing, and asks at once when it is seen again; a server that does not answer is asked later', async () => {
    const p = page(['saved']); p.menuNums(); await p.asked[0].answer(null); assert.deepStrictEqual(p.shows(), { saved: null }); assert.strictEqual(p.last().ms, 60000);
    p.document.hidden = true; p.last().f(); p.heard.visibilitychange(); assert.strictEqual(p.asked.length, 1); p.document.hidden = false; p.heard.visibilitychange(); assert.strictEqual(p.asked.length, 2);
  });
  await test('where an app that stands among the parts of another is the one open, that other is asked once, behind it, how many each part holds', async () => {
    let answer; const p = page(['workspaces'], false, { parts: ['TeamUsers', 'Guests'], over: 'people', reads: nums => new Promise(done => { answer = () => { Object.assign(nums, { TeamUsers: 13, Guests: 0 }); done(); }; }) }), parts = () => p.document.querySelectorAll('#main .apptabs [data-part]').map(b => (b.hidden ? null : b.textContent));
    p.tabsDrawn(); p.tabsDrawn(); await wait(); assert.deepStrictEqual([p.brought, parts()], [['pfPeopleNums quietly'], [null, null]], 'as its page begins to load, and as it is drawn: asked once');
    answer(); await wait(); await wait(); assert.deepStrictEqual(parts(), ['13', null], 'a 0 is not shown'); p.tabsDrawn(); await wait(); assert.strictEqual(p.brought.length, 1, 'what is known is not asked again');
    const some = page(['workspaces'], false, { parts: ['Guests', 'Leads'], over: 'people', reads: async nums => { nums.Guests = 4; } }); some.tabsDrawn(); await wait(); await wait(); some.tabsDrawn(); await wait(); assert.strictEqual(some.brought.length, 1, 'nor what the answer has no number for');
    for (const over of ['', 'genieai']) { const q = page(['tasks'], false, { parts: ['chat'], over, reads: () => { throw new Error('asked'); } }); q.tabsDrawn(); await wait(); assert.deepStrictEqual(q.brought, [], 'its own page counts them, or it has none to count'); }
    const no = page(['workspaces'], false, { parts: ['Guests'], over: 'people', reads: async () => { throw new Error('no answer'); } }); no.tabsDrawn(); await wait(); await wait(); no.tabsDrawn(); await wait(); assert.strictEqual(no.brought.length, 2, 'and asked again when the next page is drawn');
  });
  console.log('menu numbers on a page: ' + passed + ' tests passed');
})();
