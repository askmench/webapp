// A search kept under a name: the mark in a search box, what it keeps, and where a view leads (page/keptviews.js). Run: node page/keptviews.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), { written, read: readLine } = require('../apps/3898679.views');
const start = read('start.js'), cut = (a, b) => { const i = start.indexOf(a), j = start.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return start.slice(i, j); }, plainly = cut('  const plainly = v => ', '\n'), onOf = cut('  const onOf = arg => ', '\n');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; } };

// a page at an address: its box, what narrows it, and the views its member has
function tab(at, { keys = null, views = [], me = {}, own = {}, box = true, runs = [] } = {}) {
  const u = new URL(at, 'https://mench.com'), location = { pathname: u.pathname, search: u.search, hash: u.hash, origin: u.origin }, asked = [], seen = [], APPS = { tasks: 'tasks', listings: 'Listings', licenses: 'Licenses', channels: 'Channels', messages: 'Messages', explore: 'search' }, PATH = { channels: 'ratings', explore: 'search', licenses: 'licenses' };
  const mark = { title: '', className: 'kvb', attrs: {}, classList: { toggle: (c, on) => { mark.cls = { ...mark.cls, [c]: on }; } }, setAttribute: (k, v) => { mark.attrs[k] = v; }, remove: () => { its.mark = null; } }, its = { mark: null, cls: {} };
  const spot = { insertAdjacentHTML: (w, html) => { its.html = html; its.mark = mark; mark.parentElement = spot; mark.isConnected = true; }, querySelector: () => its.mark, classList: { add: c => { its.cls[c] = true; }, toggle: (c, on) => { its.cls[c] = on; } } }, main = { querySelector: s => (s === '.kvb' ? its.mark : box ? spot : null) };
  const first = () => location.pathname.split('/')[1].toLowerCase(), view = () => Object.keys(APPS).find(v => (PATH[v] || v) === (new URLSearchParams(location.search).get('tab') === 'licenses' ? 'licenses' : first())) || 'intent', route = () => [view(), location.pathname.split('/').slice(2).join('/')], overOf = v => (v === 'licenses' ? 'listings' : '');
  const appOn = (v, on = []) => '/' + (overOf(v) || PATH[v] || v) + on.map(x => '/' + x).join('') + (overOf(v) ? '?tab=' + v : ''), has = x => String((x.get ? x.get() : '') ?? '');
  const params = { location, $: () => main, route, APP_VIEWS: APPS, NARROWS: new Map(keys ? [[view(), { keys: keys.map(k => ({ wide: '', base: '', when: () => true, ...k })) }]] : []), narrowHas: has, narrowBase: x => x.base, narrowIs: () => (keys || []).some(k => k.wide !== null && has(k) !== (k.base || '')), narrowed: {}, overOf, STAYS: new Set(['tasks']), appOn, low: s => String(s || '').toLowerCase(), ME: me,
    views: { messages: { tabs: {} } }, icon: x => '<' + x + '>', pic: () => '', Tx: (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), Hx: (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), esc: s => String(s).replace(/"/g, '&quot;'), W: h => h, H: h => (h === 'SavedViews' ? 'KeptSearches' : h), nums: { mark: 1 }, ask: async u => { asked.push(u); return { ok: true, views, shares: runs, most: 40 }; }, changedSince: () => false, MutationObserver: class { constructor(f) { seen.push(f); } observe() {} }, setTimeout: f => { its.soon = f; }, ...own };
  const p = new Function(...Object.keys(params), plainly + '\n' + onOf + '\n' + read('keptviews.js') + '\nreturn { viewsRead, viewNow, viewHas, viewKey, viewIs, viewTo, viewMark, viewBar, viewWords, savedViews };')(...Object.values(params));
  return { ...p, its, mark, asked, draw: () => seen.forEach(f => f()), told: () => params.narrowed.told() };
}
const view = (name, app, more = {}, typed = {}, on = []) => ({ no: 7, tag: 'S7', name, app, on, more, typed, says: [], mine: true });

(async () => {
  await test('the mark stands in the box of whoever is signed in, comes back where a page draws its box anew, and is no part of a page with views of its own', async () => {
    const t = tab('/listings', { keys: [{ k: 'q', typed: true }] }); t.draw(); assert.ok(/data-kviews/.test(t.its.html) && t.its.mark && t.its.cls.kvbox); assert.deepStrictEqual([t.mark.cls.on, t.mark.cls.is, t.its.cls.kvw], [false, false, false]); t.its.mark = null; t.mark.isConnected = false; t.draw(); assert.ok(t.its.mark);
    for (const [at, more] of [['/listings', { me: null }], ['/messages', {}], ['/listings', { box: false }], ['/SomeIntent', {}]]) { const x = tab(at, more); x.draw(); assert.strictEqual(x.its.mark, null, at); }
  });
  await test('it says whether there is something to keep, and is filled where the page is as one of the views says', async () => {
    const keys = [{ k: 'q', typed: true, get: () => 'sea' }, { k: 'genie', base: 'on', get: () => 'on', says: v => 'Genie: ' + v }, { k: 'tag', get: () => 'Pool', says: v => 'Tag: ' + v }, { k: 'sort', wide: null, get: () => 'name', says: () => 'Order' }], t = tab('/listings?tag=Pool&sort=name#q=sea', { keys, views: [view('Sea', 'Listings', { tag: 'pool', sort: 'name' }, { q: 'Sea' })] });
    t.draw(); assert.deepStrictEqual([t.mark.cls.on, t.mark.cls.is], [true, false]); assert.deepStrictEqual(t.viewNow(), { app: 'Listings', on: [], more: { tag: 'Pool', sort: 'name' }, typed: { q: 'sea' }, says: ['Tag: Pool', '“sea”'] }, 'what the page begins with and what hides nothing is not said');
    await t.viewsRead(); assert.deepStrictEqual([t.asked, t.mark.cls.on, t.mark.cls.is, t.mark.title, t.its.cls.kvw], [['/api/savedviews'], false, true, 'Sea', true]); await t.viewsRead(); assert.strictEqual(t.asked.length, 1, 'once, until something is written');
    const other = tab('/tasks', { keys: [{ k: 'q', typed: true }], views: [view('Sea', 'Listings')] }); await other.viewsRead(); assert.deepStrictEqual([other.mark.cls.on, other.mark.cls.is, other.its.cls.kvw], [false, false, false], 'a view is of its own app');
  });
  await test('what a page is opened on is kept with it, the task that is open over it is not, and a tab of another app is said by its address', () => {
    assert.deepStrictEqual(tab('/tasks/@SuperhostCanada/SomeTask?view=done').viewNow(), { app: 'tasks', on: ['@SuperhostCanada'], more: { view: 'done' }, typed: {}, says: [] }); assert.deepStrictEqual(tab('/listings?tab=licenses&show=none').viewNow().more, { show: 'none' }); assert.strictEqual(tab('/listings?tab=licenses').viewHas(tab('/listings?tab=licenses').viewNow()), false);
    const t = tab('/ratings?tab=ratings&max=7'); t.viewWords('channels', () => ['Rating: 7 or less']); assert.deepStrictEqual(t.viewNow(), { app: 'Channels', on: [], more: { tab: 'ratings', max: '7' }, typed: {}, says: ['Rating: 7 or less'] }); assert.strictEqual(t.viewHas(t.viewNow()), true); assert.strictEqual(t.viewHas(tab('/ratings?tab=ratings').viewNow()), false, 'a part of the app alone is nothing to keep');
  });
  await test('a view leads to the page as it was, to the letter', () => {
    const t = tab('/listings'); for (const [v, to] of [[view('a', 'tasks', { view: 'done' }, { q: 'soap & sea' }, ['@SuperhostCanada']), '/tasks/@SuperhostCanada?view=done#q=soap%20%26%20sea'], [view('b', 'Licenses', { show: 'none' }), '/listings?tab=licenses&show=none'], [view('c', 'Listings', { genie: '' }), '/listings?genie='], [view('d', 'NoSuchApp', {}), '']]) {
      assert.strictEqual(t.viewTo(v), to); if (!to) continue; const back = tab(to).viewNow(); assert.strictEqual(t.viewKey(back), t.viewKey(v), to); }
  });
  await test('on the page of its intent a press opens it, read from the line as the server reads it', () => {
    const t = tab('/listings'), at = { on: ['@SuperhostCanada'], more: { space: 'Crew', state: 'late', genie: '' }, typed: { q: 'a/b (c) @Ann' } }, line = written(at, h => h === 'Crew'), p = { known: ['@KeptSearches', '@tasks', '@Crew'], text: '- Status: Late\n\n@KeptSearches\n@tasks ' + line + '\n;@Ann' }, bar = t.viewBar(p);
    assert.deepStrictEqual(readLine(line), at); assert.ok(bar.includes('href="' + t.viewTo({ app: 'tasks', ...readLine(line) }) + '"'), bar); assert.deepStrictEqual([t.viewBar({ ...p, known: ['@tasks'] }), t.viewBar({ ...p, text: 'no such line' }), t.viewBar({})], ['', '', ''], 'and none on any other intent');
  });
  console.log(process.exitCode ? 'keptviews: some tests failed' : 'keptviews: ' + passed + ' tests passed');
})();
