// An app that is a tab of another (page/start.js, page/shell.js): where it opens, where its old address leads, and that every place that has
// to know of a tab does. Run: node page/tabs.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const start = fs.readFileSync(path.join(__dirname, 'start.js'), 'utf8'), shell = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const code = cut(start, '  const APP_VIEWS = ', '  const $ = id =>') + cut(shell, '  function route() {', '  // The menu has no Home:');
// the page at an address: which view it is, and the address the reader sees then. `H`: what the ledger calls a handle today
function at(address, H = h => ({ ListingChannels: 'Channels', Channels: 'Reviews' }[h] || h)) {
  const u = new URL(address, 'https://mench.com'), location = { pathname: u.pathname, search: u.search, hash: u.hash }, history = { replaceState: (a, b, to) => { const v = new URL(to, 'https://mench.com'); Object.assign(location, { pathname: v.pathname, search: v.search, hash: v.hash }); } };
  const page = new Function('H', 'location', 'history', 'ME', 'let appsOpen = "";' + code + ' return { view: route(), APP_VIEWS, TAB_OF, TABS, PAGES, urlOf, appPath };')(H, location, history, null);
  return { ...page, sees: location.pathname + location.search + location.hash };
}
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };

test('a tab opens at the address of the app it stands in, and the address it had by itself leads there with all it said', () => {
  const { urlOf } = at('/'); assert.deepStrictEqual(['listings', 'licenses', 'listingchannels', 'geniebilling', 'directrentals', 'mapping', 'reservations'].map(urlOf), ['/listings', '/listings?tab=licenses', '/listings?tab=channels', '/listings?tab=geniebilling', '/listings?tab=directrentals', '/listings?tab=mapping', '/reservations']);
  for (const [address, view, sees] of [['/listings', 'listings'], ['/listings?tab=mapping', 'mapping'], ['/Listings?tab=Licenses&show=none', 'licenses'], ['/listings?tab=nothing', 'listings'], ['/licenses', 'licenses', '/listings?tab=licenses'], ['/channels', 'listingchannels', '/listings?tab=channels'],
    ['/geniebilling?company=Rentals&card=back#cards', 'geniebilling', '/listings?tab=geniebilling&company=Rentals&card=back#cards'], ['/licenses?tab=holders', 'licenses', '/listings?tab=licenses'], ['/reviews', 'channels'], ['/reservations?view=multi', 'reservations']]) {
    const r = at(address); assert.strictEqual(r.view[0], view, address); assert.strictEqual(r.sees, sees || new URL(address, 'https://mench.com').pathname + new URL(address, 'https://mench.com').search, address); }
});
test('each tab is a choice of the menu of its app, by the handle of the app it was, and the App Store says it is one', () => {
  const { APP_VIEWS, TAB_OF, TABS, PAGES } = at('/'), menus = require('../apps/3900242.menus'), store = fs.readFileSync(path.join(__dirname, '../apps/6287.js'), 'utf8');
  for (const [app, menu] of Object.entries(TABS)) assert.deepStrictEqual(Object.keys(menus[menu]).sort(), [app, ...Object.keys(TAB_OF).filter(v => TAB_OF[v] === app)].sort(), menu);
  for (const view of [...Object.keys(TABS), ...Object.keys(TAB_OF)]) { assert.strictEqual(menus.ListingsTabs[view], APP_VIEWS[view], view); if (PAGES.includes(view)) assert.ok(new RegExp('\\n    ' + view + ": \\['live', '" + (TAB_OF[view] ? 'tab' : 'self') + "'").test(store), view); }
});
console.log('tabs: ' + passed + ' tests passed');
