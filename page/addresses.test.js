// https://mench.com/@6287 Apps
// What an app opens on stands behind it in its address, the same way in every app: /app/@Handle, /app/Hashtag, or both (page/start.js, appOn and
// onOf; page/shell.js, route). Run: node page/addresses.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), start = read('page/start.js'), shell = read('page/shell.js');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const { plains, ROWS, WHOLE } = require('../apps/7748583');
const code = cut(start, '  const APP_VIEWS = ', '  const $ = id =>') + cut(shell, '  // What an app opened on stood in a field', '  // The menu has no Home:');
// the page at an address: what it opens, and the address its reader sees then. History keeps its @ as the browser's does (page/start.js wraps both of its functions)
function at(address, ME = null) {
  const u = new URL(address, 'https://mench.com'), location = { pathname: u.pathname, search: u.search, hash: u.hash }, plain = new Function('return ' + /const plain = (u => .+?);/.exec(start)[1])();
  const history = { replaceState: (a, b, to) => { const v = new URL(plain(to), 'https://mench.com'); Object.assign(location, { pathname: v.pathname, search: v.search, hash: v.hash }); } };
  const page = new Function('H', 'location', 'history', 'ME', 'menuChoices', 'LEGEND', 'let appsOpen = "";' + code + ' tabsIn(); return { view: route(), appOn, onOf, overOf, plainly, WAS, STAYS, PAGES, APP_VIEWS, TAB_OF };')(h => ({ Workspaces: 'Spaces', PMSImporter: 'Connectors', Channels: 'Ratings', doc: 'Documents', Operations: 'Reports' }[h] || h), location, history, ME, menu => (plains()[String(menu).toLowerCase()] || { kids: [{ key: '' }] }).kids, { tabs: { rows: ROWS, whole: WHOLE, alone: ['calendar'], any: ['unassign'] } });
  return { ...page, sees: location.pathname + location.search + location.hash };
}
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
const { appOn, onOf, plainly, WAS, STAYS, PAGES, APP_VIEWS, TAB_OF } = at('/');

test('an address is written as Mench calls what it opens, and is read back', () => {
  for (const [args, address, entity, intent] of [[['context', '@Shervin'], '/context/@Shervin', 'Shervin', ''], [['context', '#about'], '/context/about', '', 'about'], [['doc', 'about'], '/documents/about', '', 'about'], [['tasks', ['@Crew', 'FixLamp'], { view: 'done' }], '/tasks/@Crew/FixLamp?view=done', 'Crew', 'FixLamp'], [['payroll', '@Crew', { view: 'members' }], '/reports/@Crew?tab=payroll&view=members', 'Crew', ''],
    [['tasks', ['', 'FixLamp'], { view: '' }], '/tasks/FixLamp', '', 'FixLamp'], [['spaces', undefined], '/spaces', '', ''], [['history', '', { type: '@Mention', not: '1,2' }], '/history?type=@Mention&not=1,2', '', '']]) {
    assert.strictEqual(appOn(...args), address); const r = at(address); assert.strictEqual(r.view[0], args[0], address); assert.strictEqual(r.sees, address, 'and stands so in the bar'); assert.deepStrictEqual(onOf(r.view[1]), { entity, intent }, address); }
  assert.strictEqual(plainly('/a/@b?c=d&e #f:g,h%'), '/a/@b%3Fc%3Dd%26e%20%23f:g,h%25'); assert.strictEqual(decodeURIComponent(plainly('é @x/y')), 'é @x/y');
});
test('a link that was written another way before leads to the same, and is shown as it is written now', () => {
  for (const [was, view, on, sees] of [['/context/%40Shervin', 'context', '@Shervin', '/context/%40Shervin'], ['/tasks?ws=Crew&view=done&task=FixLamp', 'tasks', '@Crew/FixLamp', '/tasks/@Crew/FixLamp?view=done'], ['/reports/@Crew/FixLamp?view=done', 'tasks', '@Crew/FixLamp', '/tasks/@Crew/FixLamp?view=done'], ['/tasks?task=FixLamp', 'tasks', 'FixLamp', '/tasks/FixLamp'], ['/spaces?space=Crew', 'spaces', '@Crew', '/spaces/@Crew'],
    ['/tasks?team=Crew', 'tasks', '', '/tasks?space=Crew'], ['/history?entity=Shervin&type=4230', 'history', '@Shervin', '/history/@Shervin?type=4230'], ['/history?intent=about', 'history', 'about', '/history/about'], ['/history/123', 'history', '123', '/history/123'], ['/loops?loop=%23Daily', 'intent', 'Daily', '/Daily'], ['/loops/Daily', 'intent', 'Daily', '/Daily'], ['/connectors/@Stripe', 'apps', '@Stripe', '/apps/@Stripe'], ['/apps/Daily', 'intent', 'Daily', '/Daily'],
    ['/payroll?space=Crew&tab=tasks', 'payroll', '@Crew', '/reports/@Crew?tab=payroll&view=tasks'], ['/geniebilling?company=Crew&card=cs_1', 'geniebilling', '@Crew', '/financials/@Crew?tab=geniebilling&card=cs_1'], ['/mydata?chat=Old', 'mydata', 'Old', '/mydata/Old'], ['/distill?of=MENCH', 'distill', '@MENCH', '/distill/@MENCH'], ['/domains?from=Start', 'domains', 'Start', '/domains/Start'], ['/agreements/Lease?by=Ann', 'agreements', '@Ann/Lease', '/agreements/@Ann/Lease']]) {
    const r = at(was); assert.deepStrictEqual(r.view, [view, on], was); assert.strictEqual(r.sees, sees, was); }
  for (const v of [...Object.keys(WAS), ...STAYS]) assert.ok(PAGES.includes(v), v + ' is a page');
});
// what the page does with an address that is no app's: it asks for the intent, is told which app had it before (hadAddress, apps/6287.js), and goes on to where that is now with whatever stood behind it
const intentPage = fs.readFileSync(path.join(__dirname, '..', 'apps', '5736771.page.js'), 'utf8'), goesOn = /if \(p && p\.movedApp\) \{ history\.replaceState\(null, '', (.+?)\); render\(\); return ''; \}/.exec(intentPage)[1];
test('an address an app had before is no word of the page: Mench says which app had it, and the page goes on with whatever it was opened on', () => {
  for (const [was, handle, view, on, sees] of [['/workspaces?space=Crew', 'Spaces', 'spaces', '@Crew', '/spaces/@Crew'], ['/teams/@Crew', 'Spaces', 'spaces', '@Crew', '/spaces/@Crew'], ['/doc/about?read=1#top', 'Documents', 'doc', 'about', '/documents/about?read=1#top'], ['/notifications', 'messages', 'messages', '', '/messages'], ['/notifications?tab=atwork', 'messages', 'atwork', '', '/atwork'], ['/contexthub/@Ann', 'Context', 'context', '@Ann', '/context/@Ann'], ['/contextcosts', 'Context', 'context', '', '/context'], ['/aiusage/ChatGPT', 'AIUsage', 'usage', 'ChatGPT', '/aiusage/ChatGPT']]) {
    const first = was.split(/[/?]/)[1]; if (first !== handle.toLowerCase()) assert.deepStrictEqual(at(was).view, ['intent', first], first + ' is typed in the page');
    const u = new URL(was, 'https://mench.com'), to = new Function('location', 'p', 'return ' + goesOn)({ pathname: u.pathname, search: u.search, hash: u.hash }, { movedApp: handle }), r = at(to); assert.deepStrictEqual([r.view, r.sees], [[view, on], sees], was); }
});
test('whatever led here, the bar says @ and never %40: as the page loads, and each time it moves', () => {
  const top = cut(start, '  const DEPTH = ', '  // What things are called.'), run = (href, then) => { const seen = [], set = (st, t, u) => seen.push(u), history = { state: null, pushState: set, replaceState: set }; new Function('history', 'location', top + (then || ''))(history, { href }); return seen; };
  assert.deepStrictEqual(run('https://mench.com/context/%40Ann?x=%2540#q=%40b'), ['https://mench.com/context/@Ann?x=%2540#q=@b']); assert.deepStrictEqual(run('https://mench.com/a', 'history.pushState(null, "", "/search?of=%40Ann"); history.replaceState(null, "", "/x/%40y");').slice(1), ['/search?of=@Ann', '/x/@y']);
});
test('no page writes an address in another form, or of its own making', () => {
  const files = ['page', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, '..', d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f) && (d === 'page' || /\.page/.test(f))).map(f => d + '/' + f)), bad = [], handles = Object.values(APP_VIEWS).map(h => h.toLowerCase()).join('|');
  for (const f of files) read(f).split('\n').forEach((l, i) => { const says = why => bad.push(f + ':' + (i + 1) + ' ' + why);
    if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
    if (/%40/.test(l.replace(/\.replace\(\/%40\/g, '@'\)|\/%40\/\.test\(|\/\/ .*$/g, '')) || /encodeURIComponent\(\s*['"`]@/.test(l)) says('writes %40');
    if (/(urlOf|appPath)\([^()]*\) \+ (\([^()]* \? )?'\/'/.test(l)) says('puts what an app opens on behind it by hand: appOn');
    if (new RegExp('(?:href="|go\\(\')/(?!api/)(?:' + handles + ')[/?"]').test(l)) says('types the address of an app: urlOf or appOn');
    for (const [, v] of l.matchAll(/\b(?:urlOf|appPath|appOn)\('([a-zA-Z]+)'/g)) if (!APP_VIEWS[v]) says('asks for the address of ' + v + ', and there is no such page'); });
  assert.deepStrictEqual(bad, []);
});
test('the left menu marks one entry: the one that leads nearest to the page that is open', () => {
  const lines = cut(shell, '    const openAt = decodeURIComponent', '    const cur = e =>'), marked = (address, name, all) => { const u = new URL(address, 'https://mench.com'); return new Function('location', 'all', 'name', 'APP_VIEWS', 'TAB_OF', 'overOf', lines + ' return all.filter(isCur).map(e => e[0]);')({ pathname: u.pathname, search: u.search }, all, name, APP_VIEWS, TAB_OF, at(address).overOf); };
  const MENU = [['/tasks', '', '', '', '', 'tasks'], ['/tasks/@Crew'], ['/tasks/@CrewTwo'], ['/reports', '', '', '', '', 'operations'], ['/documents/about'], ['/context/@Ann'], ['/history?type=1'], ['/history', '', '', '', '', 'history'], ['/@Ann']];
  for (const [address, name, entry] of [['/tasks', 'tasks', '/tasks'], ['/tasks/FixLamp', 'tasks', '/tasks'], ['/tasks/@Crew', 'tasks', '/tasks/@Crew'], ['/tasks/@Crew/FixLamp?view=done', 'tasks', '/tasks/@Crew'], ['/tasks/@CrewTwo', 'tasks', '/tasks/@CrewTwo'], ['/tasks/@Other', 'tasks', '/tasks'],
    ['/tasks?tab=calendar', 'calendar', '/tasks'], ['/calendar', 'calendar', '/tasks'], ['/reports?tab=inventory', 'inventory', '/reports'], ['/reports?tab=payroll', 'payroll', '/reports'], ['/reports/@Crew?tab=payroll', 'payroll', '/reports'],
    ['/documents/about', 'doc', '/documents/about'], ['/context/%40Ann', 'context', '/context/@Ann'], ['/history?type=1', 'history', '/history?type=1'], ['/history/@Ann', 'history', '/history'], ['/@Ann', 'entity', '/@Ann']]) assert.deepStrictEqual(marked(address, name, MENU), [entry], address);
  const BOTH = [['/calendar', '', '', '', '', 'calendar'], ...MENU]; for (const [address, name, entry] of [['/calendar', 'calendar', '/calendar'], ['/calendar?d=2026-12-30', 'calendar', '/calendar'], ['/tasks', 'tasks', '/tasks'], ['/tasks?tab=calendar', 'calendar', '/tasks']]) assert.deepStrictEqual(marked(address, name, BOTH), [entry], address + ', where the menu has both');
});
test('Marketplace and a left menu open an app the same way', () => {
  const store = read('apps/6287.js'); assert.match(store, /const ON = \{ intent: b => '\/' \+ b \+ '\/\{intent\}', entity: b => '\/' \+ b \+ '\/@\{entity\}' \};/); assert.ok(!/['"]\/[a-z]+\?[a-z]+=\{/.test(store), 'none is opened with a field');
});
console.log('addresses: ' + passed + ' tests passed');
