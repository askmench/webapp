// An app that is a tab of another (page/start.js, page/shell.js): where it opens, where its old address leads, and that every place that has
// to know of a tab does. Run: node page/tabs.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const start = fs.readFileSync(path.join(__dirname, 'start.js'), 'utf8'), shell = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const { MENUS, plains } = require('../menus'), renderers = fs.readFileSync(path.join(__dirname, 'renderers.js'), 'utf8');
const code = cut(start, '  const APP_VIEWS = ', '  const $ = id =>') + cut(shell, '  function route() {', '  // The menu has no Home:');
// the page at an address: which view it is, and the address the reader sees then. `H`: what the ledger calls a handle today
function at(address, H = h => ({ ListingChannels: 'Channels', Channels: 'Reviews', DirectRentals: 'Tenancy', Mapping: 'Mappings' }[h] || h)) {
  const u = new URL(address, 'https://mench.com'), location = { pathname: u.pathname, search: u.search, hash: u.hash }, history = { replaceState: (a, b, to) => { const v = new URL(to, 'https://mench.com'); Object.assign(location, { pathname: v.pathname, search: v.search, hash: v.hash }); } };
  const page = new Function('H', 'location', 'history', 'ME', 'menuChoices', 'W', 'esc', 'let appsOpen = "";' + code + cut(renderers, '  const tabRow = ', "  // an app's own name and icon over its page") + ' return { view: route(), APP_VIEWS, TAB_OF, TABS, PAGES, urlOf, appPath, partAt, tabRow };')(
    H, location, history, null, menu => plains()[menu.toLowerCase()].kids, h => h, String);
  return { ...page, sees: location.pathname + location.search + location.hash };
}
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };

test('a tab opens at the address of the app it stands in, and the address it had by itself leads there with all it said', () => {
  const { urlOf } = at('/'); assert.deepStrictEqual(['listings', 'mapping', 'licenses', 'listingchannels', 'directrentals', 'geniebilling', 'reservations'].map(urlOf), ['/listings', '/listings?tab=mappings', '/listings?tab=licenses', '/listings?tab=channels', '/listings?tab=tenancy', '/geniebilling', '/reservations']);
  for (const [address, view, sees] of [['/listings', 'listings'], ['/listings?tab=mappings&type=samerentalunit', 'mapping'], ['/listings?tab=mapping', 'mapping'], ['/listings?tab=directrentals', 'directrentals'], ['/tenancy', 'directrentals', '/listings?tab=tenancy'], ['/Listings?tab=Licenses&show=none', 'licenses'], ['/listings?tab=nothing', 'listings'], ['/licenses', 'licenses', '/listings?tab=licenses'], ['/channels', 'listingchannels', '/listings?tab=channels'],
    ['/listings?tab=geniebilling&company=Rentals#cards', 'geniebilling', '/geniebilling?company=Rentals#cards'], ['/geniebilling?company=Rentals', 'geniebilling'], ['/licenses?tab=holders', 'licenses', '/listings?tab=licenses'], ['/reviews', 'channels'], ['/reservations?view=multi', 'reservations']]) {
    const r = at(address); assert.strictEqual(r.view[0], view, address); assert.strictEqual(r.sees, sees || new URL(address, 'https://mench.com').pathname + new URL(address, 'https://mench.com').search, address); }
});
test('each tab is a choice of the menu of its app, by the handle of the app it was, and the App Store says it is one', () => {
  const { APP_VIEWS, TAB_OF, TABS, PAGES } = at('/'), store = fs.readFileSync(path.join(__dirname, '../apps/6287.js'), 'utf8'), keysOf = app => Object.keys(MENUS[TABS[app]]).filter(k => k !== '_');
  for (const app of Object.keys(TABS)) { const views = keysOf(app).filter(k => APP_VIEWS[k]), its = Object.keys(TAB_OF).filter(v => TAB_OF[v] === app); assert.deepStrictEqual(views.sort(), its.length ? [app, ...its].sort() : [], TABS[app]); for (const v of views) assert.strictEqual(MENUS[TABS[app]][v], APP_VIEWS[v], v); }
  for (const view of [...Object.keys(TABS), ...Object.keys(TAB_OF)]) if (PAGES.includes(view)) assert.ok(new RegExp('\\n    ' + view + ": \\['live', '" + (TAB_OF[view] ? 'tab' : 'self') + "'").test(store), view);
});
test('a part of an app has a tab too: the app opens on the first, and each other at its handle, whatever its capitals', () => {
  for (const [address, part] of [['/people', 'TeamUsers'], ['/people?tab=guests', 'Guests'], ['/People?tab=HomeOwners', 'HomeOwners'], ['/people?tab=nobody', 'TeamUsers'], ['/people?tab=teamusers', 'TeamUsers']]) { const r = at(address); assert.strictEqual(r.view[0], 'people', address); assert.strictEqual(r.partAt('people'), part, address); }
  const row = at('/people?tab=vendors').tabRow('people'), tabs = [...row.matchAll(/<a data-keep href="([^"]+)"( aria-current="page")?><span>([^<]+)<i data-part="(\w+)" hidden><\/i><\/span><\/a>/g)].map(m => [m[1], !!m[2], m[4]]);
  assert.deepStrictEqual(tabs, [['/people', false, 'TeamUsers'], ['/people?tab=homeowners', false, 'HomeOwners'], ['/people?tab=vendors', true, 'Vendors'], ['/people?tab=phonebook', false, 'PhoneBook'], ['/people?tab=guests', false, 'Guests']]);
  assert.ok(!/<img|<svg|class="ic/.test(row), 'a tab is its name and its number'); assert.strictEqual(at('/reservations').tabRow('reservations'), '');
});
console.log('tabs: ' + passed + ' tests passed');
