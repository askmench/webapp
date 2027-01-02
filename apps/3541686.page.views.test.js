// The tabs of Messages: pending, done and snoozed, and the views somebody made (apps/3541686.page.views.js). Run: node apps/3541686.page.views.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), all = read('3541686.page.views.js'), code = all.slice(0, all.indexOf('  /* The window a view is made in')), page = read('3541686.page.js'), narrow = page.slice(page.indexOf('  const NARROW = {'), page.indexOf('  const chatState = {')); assert.ok(code.length > 1000 && narrow.length > 300);
const HARBOUR = { no: 1, tag: 'HarbourB', name: 'Harbour <b>', mine: true, count: 3, state: 'pending', space: 'Harbour' }, DONE = { no: 4, tag: 'Loft', name: 'Loft', mine: true, count: 2, state: 'done', listing: 'S0b', date: '7' }, SHARED = { no: 6, tag: 'ByText', name: 'By text', share: { handle: 'Pier', name: 'The Pier' }, count: 1, state: 'pending', by: '9901:SMS' };
/* Messages as it stands at an address, with what the server gave: { tabs, views, threads } */
function messages(search = '', { views = [HARBOUR, DONE], rows = {}, page = 'messages/', filters = 0 } = {}) {
  const did = [], parts = ['pending', 'done', 'snoozed'].map(key => ({ key, handle: 'Messages' + key })), location = { search, pathname: '/messages' };
  const box = { location, URLSearchParams, Number, String, Object, JSON, Math, did, drawnPage: page, W: x => x, Hx: (h, t) => t, Tx: (h, t) => t, esc: s => String(s).replace(/</g, '&lt;'), icon: k => '[' + k + ']', pinBtn: (v, attr) => (v.pins ? '<button ' + attr + '>' : ''), views: { messages: {} }, partNums: {}, menuPaint: () => did.push('numbers'), document: { querySelector: () => null }, menuChoices: () => ['state', 'space', 'source', 'who', '9901', 'mark', 'listing', 'kind', 'assignee', 'date', 'group'].map(key => ({ key })),
    msgSide: { rows: new Map(Object.entries(rows)), box: { views: views.map(v => ({ ...v })), tabs: { pending: 5, done: 40, snoozed: 1 }, matching: Object.keys(rows).length }, at: '' }, partsOf: () => parts, partAt: () => (parts.find(p => p.handle.toLowerCase() === (new URLSearchParams(location.search).get('tab') || '')) || parts[0]).key, partUrl: (a, e) => '/messages' + (e.key === 'pending' ? '' : '?tab=' + e.handle.toLowerCase()),
    appOn: (a, on, more) => '/messages?view=' + more.view, urlOf: () => '/messages', history: { state: 1, replaceState: (s, t, url) => did.push('address ' + url) }, setTimeout: fn => fn(), msgRedraw: () => did.push('read again'), inFilters: () => filters, narrowTake: () => did.push('as its address says'), narrowIs: () => !!filters };
  vm.createContext(box); vm.runInContext(narrow + '\nconst chatState = { state: "pending", view: 0, ...NARROW };\n' + code + '\nObject.assign(this, { byLists, chatState, tabAsked, tabTo, viewsTake, plainList, listUrl, openView, tabs: views.messages.tabs });', box); return box;
}
const plain = o => JSON.parse(JSON.stringify(o)), is = (a, b, why) => assert.deepStrictEqual(plain(a), plain(b), why), chosen = m => Object.fromEntries(Object.entries(plain(m.chatState)).filter(([, v]) => v));
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('Messages opens on what is pending, and an address names another tab, or a view by its number', () => {
  is([messages().tabAsked(), messages('?tab=messagesdone').tabAsked()], [{ state: 'pending', view: 0 }, { state: 'done', view: 0 }]); const m = messages('?view=4'); is([m.tabAsked().state, m.tabAsked().listing, m.tabAsked().date, m.tabAsked().view], ['done', 'S0b', '7', 4]);
  is(messages('?view=9').tabAsked(), { state: 'pending', view: 9 }, 'one this page does not know yet is asked for by its number'); is([messages().listUrl(), messages().tabTo()], ['/messages', false]);
  const by = messages('?view=6', { views: [SHARED] }); by.tabTo(); is([chosen(by), by.byLists(by.chatState)], [{ state: 'pending', view: 6, 9901: 'SMS' }, '9901:SMS'], 'what a view says of a list of entities among the filters is chosen there, and asked for as it was said');
});
test('the filters go along between the three, and a view brings its own and leaves with them', () => {
  const m = messages('?tab=messagessnoozed'); m.chatState.space = 'Pier'; is([m.tabTo(), chosen(m)], [true, { state: 'snoozed', space: 'Pier' }]); is(m.tabTo(), false, 'the open one again'); assert.strictEqual(m.listUrl(), '/messages?tab=messagessnoozed');
  m.location.search = '?view=4'; is([m.tabTo(), chosen(m)], [true, { state: 'done', view: 4, listing: 'S0b', date: '7' }], 'the project chosen before is no part of it'); assert.strictEqual(m.listUrl(), '/messages?view=4'); is(m.plainList().listing, 'S0b');
  m.location.search = ''; is([m.tabTo(), chosen(m)], [true, { state: 'pending' }]);
});
test('what comes with the list counts every tab, and says what a view is that was asked for by its number', () => {
  const m = messages('?view=4', { views: [] }); m.tabTo(); is(chosen(m), { state: 'pending', view: 4 }); m.msgSide.box = null; m.viewsTake({ tabs: { pending: 5, done: 40, snoozed: 1 }, views: [HARBOUR, { ...DONE, gone: true, count: 0 }] });
  is([chosen(m), m.partNums.pending, m.partNums.view1], [{ state: 'done', view: 4, listing: 'S0b', date: '7' }, 5, 3]); assert.ok(Number.isNaN(m.partNums.view4), 'a view of something that is gone has no number');
});
test('a view taken away on another device leaves what is pending, and one that was changed there is read as it is now', () => {
  const away = messages('?view=1'); away.tabTo(); away.viewsTake({ views: [DONE] }); is([chosen(away), away.did], [{ state: 'pending' }, ['read again', 'address /messages']]);
  const other = messages('?view=1'); other.tabTo(); other.viewsTake({ views: [{ ...HARBOUR, state: 'done' }, DONE] }); is([chosen(other), other.did], [{ state: 'done', view: 1, space: 'Harbour' }, ['read again']]);
  const same = messages('?view=1'); same.tabTo(); same.viewsTake({ views: [{ ...HARBOUR, count: 7 }, DONE] }); is([same.did, same.partNums.view1], [[], 7], 'nothing is read again for a number');
});
test('after the three tabs stand the views, the open one with its pen, and the plus', () => {
  const m = messages('?view=1'); m.tabTo(); const html = m.tabs.more(); assert.strictEqual(m.tabs.at(), '', 'none of the three is open'); assert.deepStrictEqual(html.match(/href="[^"]*"( aria-current="page")?/g), ['href="/messages?view=1" aria-current="page"', 'href="/messages?view=4"']);
  assert.ok(html.includes('Harbour &lt;b>') && !html.includes('Harbour <b>'), 'a name is words and no code'); assert.deepStrictEqual(html.match(/data-view\w+(="\d+")?/g), ['data-viewpen="1"', 'data-viewnew']);
  const pins = messages('?view=1', { views: [{ ...HARBOUR, pins: true }, DONE] }); pins.tabTo(); assert.deepStrictEqual(pins.tabs.more().match(/data-view\w+(="\d+")?/g), ['data-viewpin="1"', 'data-viewpen="1"', 'data-viewnew'], 'and the press that pins it in their left menu, where that is theirs to change');
  const theirs = messages('?view=6', { views: [SHARED] }); theirs.tabTo(); const said = theirs.tabs.more(); assert.ok(/title="A tab of everybody in \{\}"/.test(said) && !/data-viewpen/.test(said), 'one that somebody made for everybody in a space says so, and only its writer changes it');
  const none = messages('', { views: [] }); assert.strictEqual(none.tabs.at(), 'pending'); assert.deepStrictEqual(none.tabs.more().match(/data-view\w+/g), ['data-viewnew']); const coming = messages('?tab=messagesdone', { page: 'tasks/' }); assert.strictEqual(coming.tabs.at(), 'done', 'on its way from another page, its address says which');
});
console.log(process.exitCode ? 'tabs of Messages: some tests failed' : 'tabs of Messages: ' + passed + ' tests passed');
