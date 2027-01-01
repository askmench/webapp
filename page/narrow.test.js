// What a page is narrowed to stands in its address, and where nothing fits that, it is said (page/narrow.js). Run: node page/narrow.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const start = read('start.js'), cut = (a, b) => { const i = start.indexOf(a), j = start.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return start.slice(i, j); }, plainly = cut('  const plainly = v => ', '\n'), typed = cut("  const typedAt = (k = 'q')", '\n');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; } };

// a browser of one tab: its address, what goes back in it, and what a page asks of the shared parts around it
function tab(at = '/listings', more = {}) {
  const heard = { window: {}, document: {} }, log = [], soon = [], entries = [at]; let i = 0;
  const location = {}, go = url => { const u = new URL(url, 'https://mench.com'); Object.assign(location, { pathname: u.pathname, search: u.search, hash: u.hash }); }; go(at);
  const on = (what, k) => ({ addEventListener: (name, f) => { (heard[what][name] = heard[what][name] || []).push(f); }, ...k }), box = { value: '', focus() {} };
  const history = { state: null, replaceState: (s, t, u) => { entries[i] = u; go(u); }, pushState: (s, t, u) => { entries.splice(++i, 9, u); go(u); } };
  const render = () => { page.narrowTake(page.route()[0]); log.push('drawn'); };
  const page = new Function('location', 'history', 'window', 'document', 'route', 'render', 'esc', 'Hx', 'Tx', 'n', 'icon', '$', 'setTimeout', 'clearTimeout', 'matchMedia', 'queueMicrotask', plainly + '\n' + typed + '\n' + read('narrow.js') + '\nreturn { narrows, narrowTake, narrowSay, narrowIs, nothingFits, fitBox, narrowed };')(
    location, history, on('window'), on('document', more), () => [location.pathname.slice(1).split('/')[0]], render, v => String(v).replace(/</g, '&lt;').replace(/"/g, '&quot;'), (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), (h, t) => t, String, x => '<' + x + '>',
    () => ({ querySelector: () => box }), f => f, () => {}, () => ({ matches: true }), f => soon.push(f));
  page.route = () => [location.pathname.slice(1).split('/')[0]];
  return { ...page, page, log, soon, box, address: () => location.pathname + location.search + location.hash, visit: u => { history.pushState(null, '', u); render(); }, open: render, back: () => { go(entries[--i]); for (const f of heard.window.popstate) f(); render(); },
    press: k => { for (const f of heard.document.click) f({ target: { closest: () => ({ dataset: { narrowoff: k } }) } }); } };
}
const listings = (t, s = { q: '', tag: '', genie: 'on', sort: '', col: '' }) => { t.narrows('listings', { in: s, redraw: () => t.log.push('filtered'), keys: { q: {}, col: { typed: true, wide: null }, tag: { says: v => 'Tag: ' + v }, genie: { base: 'on', is: v => ['on', 'off'].includes(v), says: v => 'Genie: ' + v }, sort: { wide: null } } }); return s; };

test('what is typed and chosen is said in the address: what is typed after the #, the rest after the ?, and nothing of what the page begins with', () => {
  const t = tab('/listings?tab=all'), s = listings(t); t.open(); t.narrowSay(); assert.strictEqual(t.address(), '/listings?tab=all'); assert.strictEqual(t.narrowIs(), false);
  Object.assign(s, { q: ' Carlos & Ana ', tag: 'beach house', sort: 'name' }); t.narrowSay(); assert.strictEqual(t.address(), '/listings?tab=all&tag=beach+house&sort=name#q=Carlos%20%26%20Ana'); assert.strictEqual(t.narrowIs(), true);
  Object.assign(s, { q: '', tag: '', sort: '', genie: '', col: 'pool' }); t.narrowSay(); assert.strictEqual(t.address(), '/listings?tab=all&genie=#col=pool', 'a filter that is on from the start, taken off'); Object.assign(s, { genie: 'on', col: '' }); t.narrowSay(); assert.strictEqual(t.address(), '/listings?tab=all');
});
test('loaded again, or opened by somebody else, the page is as it was; what is no value of a filter is not taken', () => {
  const t = tab('/listings?genie=&tag=beach+house&sort=name#q=Carlos%20%26%20Ana&col=pool'), s = listings(t); t.open(); assert.deepStrictEqual(s, { q: 'Carlos & Ana', tag: 'beach house', genie: '', sort: 'name', col: 'pool' });
  const x = tab('/listings?genie=%3Cb%3E&tag=' + 'x'.repeat(400) + '#q=a'), y = listings(x, { q: '', tag: '', genie: 'on', sort: '', col: '' }); x.open(); assert.deepStrictEqual(y, { q: 'a', tag: '', genie: 'on', sort: '', col: '' });
});
test('a link that says none of it leaves the page as it was left; one that says some is taken whole; and the way back is what stood there', () => {
  const t = tab('/listings'), s = listings(t); t.open(); s.q = 'loft'; s.tag = 'sea'; t.narrowSay(); t.visit('/tasks'); t.visit('/listings'); assert.strictEqual(s.q, 'loft'); t.narrowSay(); assert.strictEqual(t.address(), '/listings?tag=sea#q=loft');
  t.visit('/listings?tag=pool'); assert.deepStrictEqual([s.q, s.tag, s.genie], ['', 'pool', 'on']); t.back(); assert.deepStrictEqual([s.q, s.tag], ['loft', 'sea']); s.q = s.tag = ''; t.narrowSay(); t.visit('/listings?tag=pool'); t.back(); assert.deepStrictEqual([s.q, s.tag], ['', ''], 'an address that says nothing, come back to, is nothing');
});
test('an app whose code came only as its page was drawn is given what its address says, and a base that is not known yet is waited for', () => {
  const t = tab('/listings?tag=sea'); t.open(); const s = listings(t); assert.strictEqual(s.tag, 'sea');
  const late = tab('/listings?tag=sea', { currentScript: {} }); late.open(); const was = listings(late); assert.strictEqual(was.tag, '', 'while its code runs, what it stands on may not be there yet'); late.soon.shift()(); assert.strictEqual(was.tag, 'sea');
  const x = tab('/listings#q=a'), y = { q: '', days: 0, genie: '' }; let data = null; x.narrows('listings', { in: y, keys: { q: {}, genie: { base: () => (data ? 'on' : undefined) }, days: { get: () => y.days || '', base: () => (data ? 14 : undefined), wide: null } } }); x.open(); assert.deepStrictEqual(y, { q: 'a', days: 0, genie: '' }); y.days = 14; y.genie = 'on'; data = {}; x.narrowSay(); assert.strictEqual(x.address(), '/listings#q=a');
});
test('a filter that is not in play is neither said nor offered, and one the app says itself is left alone', () => {
  const t = tab('/listings?mine=1'), s = { q: 'x', stock: 'short', mine: '' }; let list = true; t.narrows('listings', { in: s, keys: { q: { when: () => list }, stock: { when: () => list, says: v => 'Stock: ' + v }, mine: { own: true, says: () => 'Mine' } } });
  assert.strictEqual(s.mine, ''); t.open(); s.q = 'x'; s.stock = 'short'; t.narrowSay(); assert.strictEqual(t.address(), '/listings?mine=1&stock=short#q=x'); list = false; t.narrowSay(); assert.strictEqual(t.address(), '/listings?mine=1'); assert.strictEqual(t.nothingFits(), ''); s.mine = '1'; assert.match(t.nothingFits(), /Nothing fits the filter “Mine”/);
});
test('where nothing is left to show, the box names the words and each filter, and a press takes them off', () => {
  const t = tab('/listings'), s = listings(t); t.open(); s.genie = ''; assert.strictEqual(t.nothingFits(), '', 'nothing narrows it: the list is simply empty');
  s.q = 'Carlos <b>'; let html = t.nothingFits('listings', '47 are hidden'); assert.match(html, /role="alert"/); assert.match(html, /No search results found for “Carlos &lt;b>”/); assert.match(html, /47 are hidden/); assert.ok(!/filter/.test(html)); assert.strictEqual((html.match(/data-narrowoff="q"/g) || []).length, 1);
  Object.assign(s, { genie: 'on', tag: 'sea', sort: 'name' }); html = t.nothingFits(); assert.match(html, /2 filters are on too/); for (const x of ['Tag: sea', 'Genie: on', 'Remove the search', 'Show everything']) assert.ok(html.includes(x), x); assert.ok(!html.includes('sort'));
  t.box.value = 'Carlos <b>'; t.press('q'); assert.deepStrictEqual([s.q, s.tag, t.box.value, t.log.pop()], ['', 'sea', '', 'filtered']); html = t.nothingFits(); assert.match(html, /Nothing fits the 2 filters that are on/); assert.match(html, /Remove all filters/);
  t.press('tag'); assert.match(t.nothingFits(), /Nothing fits the filter “Genie: on”/); t.press('*'); assert.deepStrictEqual([s.genie, s.sort, t.nothingFits(), t.address()], ['', 'name', '', '/listings?sort=name&genie=']);
});
test('a page that keeps its address itself has the same box, with links in place of buttons', () => {
  const html = tab().fitBox({ words: 'x', off: 'href="/a" data-keep', on: [['From: Ann', 'href="/b"']], all: 'href="/c"' }); assert.match(html, /<a class="btn" href="\/a" data-keep>Remove the search<\/a>/); assert.match(html, /<a href="\/b" title="Remove this filter">From: Ann <times><\/a>/); assert.match(html, /<a class="btn" href="\/c">Show everything<\/a>/);
});
// The search boxes that stand in a window, or find one thing to choose: closed or chosen, they are gone, and there is nothing to keep
const WINDOWS = { 'apps/14565.page.js': 'the trees a site opens on', 'apps/3897375.page.edit.js': 'the people of a task', 'apps/3897375.page.mass.js': 'the people of several', 'apps/3900164.page.connections.js': 'the settings of a connection', 'apps/3900164.page.customfields.js': 'its custom fields', 'apps/3900264.page.reserve.js': 'the guest of a new reservation',
  'apps/44403.page.js': 'a menu of the window New', 'apps/5734145.page.move.js': 'where a project goes', 'apps/6198.page.js': 'an emoji for a picture', 'apps/7661209.page.js': 'the window of the left menu', 'apps/7686812.page.js': 'the window of a mass edit', 'apps/7704294.page.js': 'the home Genie is asked about', 'apps/7755079.page.js': 'the emoji', 'apps/7816010.page.js': 'which listings are rented',
  'apps/7970506.page.js': 'the services on the first page of Genie', 'page/alike.js': 'several of a list', 'page/homepick.js': 'a home', 'page/wholemenu.js': 'the whole menu' };
test('every page with a search box keeps what is looked for in its address, and says it where nothing fits', () => {
  const pageparts = require('../pageparts'), files = [...pageparts.files(), ...pageparts.scripts()], boxes = files.filter(f => /type="search"/.test(pageparts.read(f)) && f !== 'page/narrow.js' && f !== 'page/begin.js'), of = f => (pageparts.appOf(f) ? files.filter(x => pageparts.appOf(x) === pageparts.appOf(f)) : [f]).map(x => pageparts.read(x)).join('\n');
  const wrong = boxes.filter(f => !WINDOWS[f] && !/(?<![\w$.])(narrows|nothingFits|fitBox)\(/.test(of(f))); assert.ok(boxes.length > 20, 'the search boxes are found'); assert.deepStrictEqual(wrong, [], 'these have a search box: say what narrows them, narrows(…) of page/narrow.js, or add a window to the list above');
  assert.deepStrictEqual(Object.keys(WINDOWS).filter(f => !boxes.includes(f)), [], 'these have none any more');
});
test('what narrows a list is one line, the filters first and the search at its end: a search that begins the line stands alone in it', () => {
  const pageparts = require('../pageparts'), BEGINS = /class="pfbarq[^"]*"[^>]*>(?:' \+ ')?<div class="tfind[^"]*"[^>]*>(?:(?!<\/div>)[^\n])*<\/div>(?:'\s*\+ ')?<(?!\/div)/, lines = f => pageparts.read(f);
  assert.ok(BEGINS.test(`'<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search"></div>'\n      + '<div id="line"></div></div>'`) && !BEGINS.test(`'<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search"></div></div><div id="list"></div>'`));
  assert.deepStrictEqual([...pageparts.files(), ...pageparts.scripts()].filter(f => BEGINS.test(lines(f))), [], 'put the filters before the search: #DrawEveryMenuInAnAppAlike');
});
console.log('narrow: ' + passed + ' tests passed');
