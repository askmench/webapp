// An app that is a tab of another (page/start.js, page/shell.js): where it opens, where its old address leads, and that every place that has
// to know of a tab does. Run: node page/tabs.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const start = fs.readFileSync(path.join(__dirname, 'start.js'), 'utf8'), shell = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const { MENUS, plains } = require('../menus'), renderers = fs.readFileSync(path.join(__dirname, 'renderers.js'), 'utf8');
const code = cut(start, '  const APP_VIEWS = ', '  const $ = id =>') + cut(shell, '  // What an app opened on stood in a field', '  // The menu has no Home:');
// the page at an address: which view it is, and the address the reader sees then. `H`: what the ledger calls a handle today
function at(address, H, inMenu = []) { H = H || (h => ({ ListingChannels: 'Channels', Channels: 'Reviews', DirectRentals: 'Arbitrage', Mapping: 'Mappings', SupplyOrders: 'Supplies' }[h] || h));
  const u = new URL(address, 'https://mench.com'), location = { pathname: u.pathname, search: u.search, hash: u.hash }, history = { replaceState: (a, b, to) => { const v = new URL(to, 'https://mench.com'); Object.assign(location, { pathname: v.pathname, search: v.search, hash: v.hash }); } };
  const page = new Function('H', 'location', 'history', 'ME', 'menuChoices', 'W', 'esc', 'menuHas', 'let appsOpen = "";' + code + cut(renderers, '  const tabRow = ', "  // an app's own name and icon over its page") + ' const view = route(); menuApps = new Set(menuHas); return { view, APP_VIEWS, TAB_OF, TABS, firstOf, standsIn, ALONE, PAGES, urlOf, appOn, overOf, appPath, partAt, tabRow };')(
    H, location, history, null, menu => plains()[menu.toLowerCase()].kids, h => h, String, inMenu);
  return { ...page, sees: location.pathname + location.search + location.hash };
}
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };

test('a tab opens at the address of the app it stands in, and the address it had by itself leads there with all it said', () => {
  const { urlOf } = at('/'); assert.deepStrictEqual(['listings', 'mapping', 'licenses', 'listingchannels', 'directrentals', 'geniebilling', 'reservations', 'multicalendar', 'unassign', 'operations', 'tasks', 'calendar', 'supplyorders', 'payroll'].map(urlOf), ['/listings', '/listings?tab=mappings', '/listings?tab=licenses', '/listings?tab=channels', '/listings?tab=arbitrage', '/financials?tab=geniebilling', '/reservations', '/reservations?tab=multicalendar', '/reservations?tab=unassign', '/operations', '/tasks', '/calendar', '/operations?tab=supplies', '/operations?tab=payroll']);
  for (const [address, view, sees] of [['/listings', 'listings'], ['/listings?tab=mappings&type=samerentalunit', 'mapping'], ['/listings?tab=mapping', 'mapping'], ['/listings?tab=directrentals', 'directrentals'], ['/arbitrage', 'directrentals', '/listings?tab=arbitrage'], ['/Listings?tab=Licenses&show=none', 'licenses'], ['/listings?tab=nothing', 'listings'], ['/licenses', 'licenses', '/listings?tab=licenses'], ['/channels', 'listingchannels', '/listings?tab=channels'],
    ['/geniebilling?company=Rentals#cards', 'geniebilling', '/financials/@Rentals?tab=geniebilling#cards'], ['/geniebilling/@Rentals', 'geniebilling', '/financials/@Rentals?tab=geniebilling'], ['/licenses?tab=holders', 'licenses', '/listings?tab=licenses'], ['/reviews', 'channels'], ['/reservations?view=multi', 'reservations'], ['/multicalendar', 'multicalendar', '/reservations?tab=multicalendar'], ['/unassign', 'unassign', '/reservations?tab=unassign'], ['/reservations?tab=multicalendar', 'multicalendar'],
    // Operations is nothing but its tabs: it opens on the first of them, which needs no word for it
    ['/operations', 'tasks'], ['/Operations?tab=tasks', 'tasks', '/operations'], ['/operations/@Crew/FixLamp', 'tasks'], ['/operations?tab=nothing', 'tasks'], ['/operations?tab=calendar', 'calendar'],
    // and Tasks and Calendar are apps by themselves too, each at its own address
    ['/tasks', 'tasks'], ['/tasks/@Crew/FixLamp?view=done', 'tasks'], ['/calendar', 'calendar'], ['/calendar?only=tasks&d=2026-12-30', 'calendar'], ['/calendar?tab=multi', 'multicalendar', '/reservations?tab=multicalendar'], ['/supplies', 'supplyorders', '/operations?tab=supplies'], ['/operations?tab=supplyorders', 'supplyorders'],
    ['/expenses', 'expenses', '/operations?tab=expenses'], ['/inventory', 'inventory', '/operations?tab=inventory'], ['/operations?tab=inventory&view=items', 'inventory'], ['/payroll', 'payroll', '/operations?tab=payroll'], ['/payroll/@Crew?tab=members', 'payroll', '/operations/@Crew?tab=payroll&view=members'], ['/operations/@Crew?tab=payroll', 'payroll']]) {
    const r = at(address); assert.strictEqual(r.view[0], view, address); assert.strictEqual(r.sees, sees || new URL(address, 'https://mench.com').pathname + new URL(address, 'https://mench.com').search, address); }
});
test('each tab is a choice of the menu of its app, by the handle of the app it was, and the App Store says it is one', () => {
  const { APP_VIEWS, TAB_OF, TABS, firstOf, standsIn, ALONE, PAGES } = at('/'), store = require('../apps/6287')({ ai: {} }), keysOf = app => Object.keys(MENUS[TABS[app]]).filter(k => k !== '_');
  for (const app of Object.keys(TABS)) { const views = keysOf(app).filter(k => APP_VIEWS[k]), its = Object.keys(TAB_OF).filter(v => standsIn(v).includes(app)); assert.deepStrictEqual(views.sort(), its.length ? [...(firstOf(app) ? [] : [app]), ...its].sort() : [], TABS[app]); if (app !== 'reservations') for (const v of views) if (v !== 'apps') assert.strictEqual(MENUS[TABS[app]][v], APP_VIEWS[v], v); }      // (the tabs of Reservations have names of their own: List, Calendar, Unassigned; and the first of Apps is All)
  for (const view of [...Object.keys(TABS), ...Object.keys(TAB_OF)].filter(v => !ALONE.has(v))) if (PAGES.includes(view)) { const b = APP_VIEWS[view].toLowerCase(); assert.deepStrictEqual([store.SCREENS.get(b), store.overOf(b)], TAB_OF[view] ? ['tab', APP_VIEWS[standsIn(view)[0]].toLowerCase()] : ['page', ''], view); }
});
test('Tasks and Calendar stand alone at their own address, and with the tabs of Operations in there; a link to one keeps its reader where they are', () => {
  const tabs = (address, view) => (at(address).tabRow(view).match(/<a /g) || []).length, to = (address, menu) => { const p = at(address, null, menu); return [p.appOn('tasks', '@Crew'), p.urlOf('calendar'), p.urlOf('payroll')]; };
  assert.deepStrictEqual([tabs('/tasks', 'tasks'), tabs('/calendar', 'calendar'), tabs('/operations', 'tasks'), tabs('/operations?tab=calendar', 'calendar'), tabs('/operations?tab=payroll', 'payroll')], [0, 0, 6, 6, 6]);
  const IN = ['/operations/@Crew', '/operations?tab=calendar', '/operations?tab=payroll'], BY = ['/tasks/@Crew', '/calendar', '/operations?tab=payroll']; assert.deepStrictEqual([to('/operations?tab=payroll', ['tasks', 'calendar']), to('/tasks', ['operations'])], [IN, ['/tasks/@Crew', '/operations?tab=calendar', '/operations?tab=payroll']]);
  assert.deepStrictEqual([to('/people', []), to('/people', ['operations']), to('/people', ['operations', 'tasks', 'calendar']), to('/people', ['tasks'])], [BY, IN, BY, BY], 'from another page, to the one the left menu has');
  for (const v of ['tasks', 'calendar']) assert.deepStrictEqual([require('../apps/6287')({ ai: {} }).SCREENS.get(v), at('/').TAB_OF[v]], ['page', 'operations'], v + ' is an app in the App Store and in every menu, and a tab of Operations');
});
test('a tab of two apps stands in the one its address says, with the tabs of that one, and a link keeps its reader there; from another page it leads into the one their menu has', () => {
  for (const [address, view, sees] of [['/financials', 'reconciliation'], ['/reconciliation', 'reconciliation', '/financials'], ['/reconciliation?view=transactions', 'reconciliation', '/financials?view=transactions'], ['/financials?tab=pacereport', 'pacereport'], ['/pacereport', 'pacereport', '/financials?tab=pacereport'], ['/financials?tab=payroll', 'payroll'], ['/financials/@Crew?tab=payroll&view=members', 'payroll'], ['/financials?tab=arbitrage', 'directrentals'], ['/financials?tab=expenses', 'expenses'], ['/operations?tab=payroll', 'payroll'], ['/payroll', 'payroll', '/operations?tab=payroll'], ['/arbitrage', 'directrentals', '/listings?tab=arbitrage']]) { const r = at(address); assert.strictEqual(r.view[0], view, address); assert.strictEqual(r.sees, sees || address, address); }
  const to = (address, menu) => { const p = at(address, null, menu); return [p.urlOf('payroll'), p.urlOf('directrentals'), p.overOf('expenses')]; }, tabs = address => { const p = at(address); return (p.tabRow(p.view[0]).match(/<a /g) || []).length; };
  assert.deepStrictEqual([to('/financials', ['operations', 'listings']), to('/operations', ['financials'])], [['/financials?tab=payroll', '/financials?tab=arbitrage', 'financials'], ['/operations?tab=payroll', '/financials?tab=arbitrage', 'operations']]);
  assert.deepStrictEqual([to('/people', ['financials']), to('/people', ['financials', 'operations']), to('/people', [])], [['/financials?tab=payroll', '/financials?tab=arbitrage', 'financials'], ['/operations?tab=payroll', '/financials?tab=arbitrage', 'operations'], ['/operations?tab=payroll', '/listings?tab=arbitrage', 'operations']]);
  assert.deepStrictEqual(['/financials?tab=payroll', '/operations?tab=payroll', '/financials?tab=arbitrage', '/listings?tab=arbitrage'].map(tabs), [Object.keys(MENUS.FinancialsTabs).filter(k => k !== '_').length, 6, Object.keys(MENUS.FinancialsTabs).filter(k => k !== '_').length, 5]);
});
test('the connectors, the skills and the loops stand in Apps: each at its tab, a connector on a page of its own there, and a skill or a loop at the address of its intent', () => {
  const { urlOf, partAt } = at('/'); assert.deepStrictEqual(['apps', 'pms', 'skills', 'loops'].map(urlOf), ['/apps', '/apps?tab=pmsimporter', '/apps?tab=skill', '/apps?tab=loops']); assert.strictEqual(partAt('apps'), 'apps');
  for (const [address, view, on, sees] of [['/pmsimporter', 'pms', '', '/apps?tab=pmsimporter'], ['/skill', 'skills', '', '/apps?tab=skill'], ['/loops', 'loops', '', '/apps?tab=loops'], ['/loops/Daily', 'intent', 'Daily', '/Daily'], ['/pmsimporter/@Stripe', 'apps', '@Stripe', '/apps/@Stripe'], ['/apps/@Stripe', 'apps', '@Stripe', '/apps/@Stripe'], ['/apps/Daily', 'intent', 'Daily', '/Daily'], ['/pmsimporter?connected=stripe', 'pms', '', '/apps?tab=pmsimporter&connected=stripe']]) {
    const r = at(address); assert.deepStrictEqual(r.view, [view, on], address); assert.strictEqual(r.sees, sees, address); }
  assert.strictEqual(at('/apps?tab=appviews').partAt('apps'), 'views', 'a tab that is no app by itself is a part of this one');
});
test('a part of an app has a tab too: the app opens on the first, and each other at its handle, whatever its capitals', () => {
  for (const [address, part] of [['/people', 'TeamUsers'], ['/people?tab=guests', 'Guests'], ['/People?tab=HomeOwners', 'HomeOwners'], ['/people?tab=nobody', 'TeamUsers'], ['/people?tab=teamusers', 'TeamUsers']]) { const r = at(address); assert.strictEqual(r.view[0], 'people', address); assert.strictEqual(r.partAt('people'), part, address); }
  const row = at('/people?tab=homeowners').tabRow('people'), tabs = [...row.matchAll(/<a data-keep href="([^"]+)"( aria-current="page")?><span>([^<]+)<i data-part="(\w+)" hidden><\/i><\/span><\/a>/g)].map(m => [m[1], !!m[2], m[4]]);
  assert.deepStrictEqual(tabs, [['/people', false, 'TeamUsers'], ['/people?tab=homeowners', true, 'HomeOwners'], ['/people?tab=guests', false, 'Guests']]);
  assert.ok(!/<img|<svg|class="ic/.test(row), 'a tab is its name and its number'); assert.strictEqual(at('/loops').tabRow('loops'), '');
});
test('the reservations without a unit have a tab only while there are some, or while it is the one open', () => {
  const row = view => [...at('/reservations').tabRow(view).matchAll(/data-mkey="(\w+)"/g)].map(m => m[1]), has = view => at('/reservations').tabRow(view).includes('data-whileany hidden data-mkey="unassign"');
  assert.deepStrictEqual(row('reservations'), ['reservations', 'multicalendar', 'unassign']); assert.deepStrictEqual(['reservations', 'multicalendar', 'unassign'].map(has), [true, true, false]);
});
console.log('tabs: ' + passed + ' tests passed');
