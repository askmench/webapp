// App 3541686 on mench.com: Messages. The list stands still while conversations are opened beside it: only the column of the conversation is drawn, and it scrolls by itself.
// How it looks was measured in a browser. Run: node apps/3541686.page.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('apps/3541686.page.js'), css = require('../pageparts').styles().replace(/\/\*[\s\S]*?\*\//g, ''), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, 'not where it was: ' + from); return page.slice(a, b); };
let passed = 0; const tests = [], test = (name, fn) => tests.push([name, fn]);

test('beside one another the two columns scroll by themselves, and the page does not', () => {
  const wide = [...css.matchAll(/^@media screen and \(min-width: 691px\) \{[^]*?\n\}/gm)].map(m => m[0]).join('\n');      // what is said of every window wider than a phone, by what every page shares and by the app
  assert.ok(/\.main:has\(> #main > \.mcols\) \{[^}]*height: 100dvh;[^}]*padding-bottom: 0;/.test(wide), 'the page is higher than the window: opening a conversation would scroll it, and the list with it');
  for (const col of ['mside', 'mmain']) assert.ok(new RegExp('\\.' + col + ' \\{[^}]*overflow: hidden auto;[^}]*overscroll-behavior: contain;').test(wide), 'a column does not scroll by itself: ' + col);
  assert.ok(!/\.mside \{[^}]*position: sticky/.test(css), 'the list goes along with the page\'s scrolling'); assert.ok(/\.inhead \{ position: sticky; top: 0;/.test(css), 'the head of a conversation stands at the top of its column');
});

// A list made of the few things the code asks of one. The HTML of a row is written here as "tag=what it says", and msgSide.more says whether there is more of it
function lists() {
  const row = html => { const [tag] = html.split('='), li = { dataset: { intag: tag }, outerHTML: html, remove() { const all = li.of.children; all.splice(all.indexOf(li), 1); } }; return li; }, msgSide = { more: '' };
  const box = (rows, more) => { const ul = { children: [], insertBefore(li, before) { const all = ul.children; if (li.of) { const i = li.of.children.indexOf(li); if (i >= 0) li.of.children.splice(i, 1); } all.splice(before ? all.indexOf(before) : all.length, 0, li); li.of = ul; } };
    for (const html of rows) ul.insertBefore(row(html), null); const el = { ul, end: null, insertAdjacentHTML(where, html) { el.end = { dataset: { inmore: html }, remove() { el.end = null; } }; }, querySelector: q => (q === 'ul.chats' ? ul : el.end) }; if (more) el.insertAdjacentHTML('beforeend', more); return el; };
  const document = { createElement: () => ({ set innerHTML(html) { this.children = html.split('|').filter(Boolean).map(row); } }) };
  const code = vm.runInNewContext(cut('  const rowsSaid = ', '  // the row of the open conversation is marked') + ';({ rowsInto, rowsSaid })', { document, Map, Set, msgSide, sideEnd: () => msgSide.more }), pairs = rows => rows.map(html => [html.split('=')[0], html + '|']);
  return { box, rowsInto: (el, rows, more = '') => { msgSide.more = more; code.rowsInto(el, pairs(rows)); }, rowsSaid: (el, rows) => code.rowsSaid(el.ul.children, pairs(rows)), says: el => el.ul.children.map(li => li.outerHTML).join('|') };
}

test('a list drawn again keeps every row that reads the same, and draws only the others', () => {
  const l = lists(), on = l.box(['ana=hi', 'bo=yes', 'cy=no'], '50'); l.rowsSaid(on, ['ana=hi', 'bo=yes', 'cy=no']); const [ana, bo, cy] = on.ul.children, end = on.end;
  ana.outerHTML = 'ana=hi, with a letter for her picture, which is gone';      // what became of a row on the page is no reason to draw it again
  l.rowsInto(on, ['ana=hi', 'bo=yes, read', 'cy=no'], '50');
  assert.strictEqual(on.ul.children[0], ana, 'a row that says the same was drawn again'); assert.strictEqual(on.ul.children[2], cy); assert.notStrictEqual(on.ul.children[1], bo, 'a row that says something else was left as it was'); assert.strictEqual(on.end, end, 'the end of the list was drawn again while it may be reading on');
  l.rowsInto(on, ['bo=yes, read', 'dee=new', 'ana=hi'], '90');
  assert.strictEqual(l.says(on).replace(/, with[^|]*/, ''), 'bo=yes, read|dee=new|ana=hi', 'the order, what came and what went'); assert.strictEqual(on.ul.children[2], ana, 'a row that moved was drawn again'); assert.strictEqual(on.end.dataset.inmore, '90');
  l.rowsInto(on, ['bo=yes, read', 'dee=new', 'ana=hi']); assert.strictEqual(on.end, null, 'the list was read to its end, and still offers more');
});

test('New message stands right beside the name, and a new text after it, for whoever has a number of their own; on a phone that one stands under the field New message opens', () => {
  const textNew = vm.runInNewContext(cut('  const textNew = ', '  // the whole left column') + ';textNew', { pic: () => '', W: h => h, esc: String });
  assert.strictEqual(textNew(null), ''); assert.strictEqual(textNew({ sources: [{ lines: '' }] }), ''); assert.match(textNew({ sources: [{}, { lines: 'twilio' }] }), /^<button type="button"[^>]* data-innewtext>/);
  assert.match(page, /appHead\('Messages', '', '<button type="button" class="btn small" data-chatnew>' \+ [^\n]* \+ textNew\(box\)\)/); assert.match(cut('const start = \'<form class="chatnew"', 'if (!box'), /textNew\(box\)/);
  const phone = [...css.matchAll(/^@media \(max-width: 690px\) \{.*\}$/gm)].map(m => m[0]).join('\n'); assert.match(css, /^\.chatnew \[data-innewtext\] \{ display: none; \}/m); assert.match(phone, /\.chatnew \[data-innewtext\] \{ display: inline-flex;/); assert.match(phone, /\.head\.few h1 > \.btn\[data-innewtext\] \{ display: none; \}/);
});

test('a question an agent\'s page brought is put in the box once, and until it is answered the conversation says who is at it', () => {
  const talk = read('apps/3541686.page.conversation.js'), from = talk.indexOf('  // What the address brought to be asked'), to = talk.indexOf('  /* A conversation of the member\'s own', from); assert.ok(from > 0 && to > from);
  const shown = [], at = { pathname: '/messages/@Genie', search: '?say=What%20needs%20me%3F&space=Homes' }, history = { state: { y: 4 }, replaceState: (state, t, url) => { shown.push([state, url]); at.search = url.includes('?') ? url.slice(url.indexOf('?')) : ''; } };
  const { chatBrought, chatAtIt } = vm.runInNewContext(talk.slice(from, to) + ';({ chatBrought, chatAtIt })', { location: at, history, URLSearchParams, Date, longest: () => 30 });
  assert.deepStrictEqual([chatBrought(), chatBrought()], ['What needs me?', ''], 'once it was sent it came back into the box'); assert.deepStrictEqual(shown, [[{ y: 4 }, '/messages/@Genie?space=Homes']]);
  const now = Date.parse('2026-12-30T12:00:00Z'), of = (last, more) => chatAtIt({ kind: 'ai', connected: true, items: [{ time: '2026-12-30T10:00:00Z' }, last], ...more }, now), mine = { mine: true, time: '2026-12-30T11:59:20Z' };
  assert.deepStrictEqual([of(mine), of({ time: mine.time }), of(mine, { kind: 'people' }), of(mine, { connected: false }), of({ ...mine, price: {} }), of({ ...mine, time: '2026-12-30T11:20:00Z' }), chatAtIt({ kind: 'ai', connected: true, items: [] }, now)], [true, false, false, false, false, false, false]);
});

// Messages with its list on the page, and what is asked of it as a conversation is opened
function messages({ at = '/messages/@Ana', before = '', list = true, me = { handle: 'me' }, other = false, now = '', filtered = false, had = [], fails = false } = {}) {
  const did = [], right = { html: 'what was open', scrollTop: 300, set innerHTML(v) { did.push('column: ' + v); this.html = v; }, get innerHTML() { return this.html; } }, side = { scrollTop: 640 };
  const cols = { classList: { toggle: (k, on) => did.push(k + ' ' + on) }, querySelector: q => q === '.mmain' ? right : q === '.mside' ? side : list ? { set innerHTML(v) { did.push('THE LIST DRAWN'); } } : null };
  const box = { ME: me, SITE: { name: 'Mench' }, W: x => x, Hx: (h, t) => t, Tx: (h, t) => t, empty: (a, b) => a + b, turn: 1, drawnPage: 'messages/@ana', document: { title: '', querySelector: () => cols }, window: { scrollTo: () => did.push('THE PAGE SCROLLED') },
    msgSide: { at, before, y: 90 }, chatState: { bottom: false }, tabTo: () => other, inSig: () => (filtered ? 'another list' : undefined), tabsInto: () => did.push('tabs drawn'), chatKey: a => (a ? a.replace(/^@/, '') : ''), chatHref: k => '/messages/@' + k, beforeAt: () => now, rowMark: () => did.push('marked'), msgRedraw: () => did.push('list read again'), msgNone: () => 'none open',
    talkBox: () => right, ready: () => did.push('shown'), watchMore: () => {}, toast: t => did.push('said: ' + t), talk: { t: { key: 'Ana' }, on: 'Ana', drawn: '' }, talkKept: k => (had.includes(k) ? { key: k, old: true } : null), talkRead: async k => { did.push('asked for ' + k); if (fails) throw new Error('No answer'); return { key: k }; },
    talkOpens: t => { box.talk.t = t; return 'talk with ' + t.key + (t.old ? ', as it was' : ''); }, talkSoon: (into, k) => { box.talkInto(into, 'who ' + k + ' is', k); box.talk.t = null; }, talkDraw: () => did.push('drawn where it differs: ' + box.talk.t.key) };
  box.document = { title: '', querySelector: q => (q === '#main .mcols .mmain' ? right : cols) }; vm.createContext(box); vm.runInContext(cut('  function msgOpen(', '  // Messages read again as Mench moves') + ';this.msgOpen = msgOpen;', box);
  return { box, did, right, side, open: arg => box.msgOpen(arg, 1, 'messages/' + (arg || '').toLowerCase()) };
}

test('another conversation: its row is marked and its column says who it is with, and neither the list nor the page moves', async () => {
  const m = messages(); await m.open('@Bo');
  assert.deepStrictEqual(m.did, ['marked', 'open true', 'column: who Bo is', 'asked for Bo', 'drawn where it differs: Bo', 'shown']); assert.strictEqual(m.side.scrollTop, 640); assert.strictEqual(m.box.drawnPage, 'messages/@bo'); const back = messages({ filtered: true }); await back.open('@Bo'); assert.ok(back.did.includes('list read again'), 'its address says other filters, by the way back to them');
});

test('one that was read on this page before stands there with the press, and is read again behind it; what cannot be read leaves it', async () => {
  const m = messages({ had: ['Bo'] }), was = m.open('@Bo'); assert.deepStrictEqual(m.did, ['marked', 'open true', 'column: talk with Bo, as it was', 'shown', 'asked for Bo'], 'before the server has answered'); await was; assert.deepStrictEqual(m.did.slice(5), ['drawn where it differs: Bo', 'shown']);
  const none = messages({ had: ['Bo'], fails: true }); await none.open('@Bo'); assert.ok(none.did.some(x => /^said: That did not load/.test(x)) && none.right.html === 'talk with Bo, as it was'); const first = messages({ fails: true }); await first.open('@Bo'); assert.ok(/^That did not load/.test(first.right.html), 'one that was never read says that it could not be');
});

test('the open one once more: it stands until it is read again, where it was being read, and the list is read again', async () => {
  const m = messages(); await m.open('@Ana');
  assert.deepStrictEqual(m.did, ['marked', 'open true', 'list read again', 'asked for Ana', 'drawn where it differs: Ana', 'shown']); assert.deepStrictEqual([m.right.scrollTop, m.box.chatState.bottom, m.side.scrollTop], [300, false, 640]);
  const older = messages({ now: '4200', had: ['Ana'] }); await older.open('@Ana'); assert.strictEqual(older.box.chatState.bottom, true, 'what was said earlier is read from its end'); assert.ok(older.did.includes('column: who Ana is'), 'and is not what was said last');
});

test('one chosen while another loads takes its place', async () => {
  const m = messages(); const first = m.open('@Bo'); m.box.turn = 2; await first; assert.ok(!m.did.some(x => /drawn where/.test(x)) && m.box.talk.t === null);
});

test('the page is drawn whole where its list is not on it, and for a visitor', () => {
  for (const [why, how] of [['no list', { list: false }], ['signed out', { me: null }]]) { const m = messages(how); assert.strictEqual(m.open('@Bo'), false, why); assert.deepStrictEqual(m.did, [], why); }
  const list = messages(); assert.strictEqual(list.open(''), true); assert.deepStrictEqual(list.did, ['marked', 'open false', 'column: none open'], 'the conversation is closed and the list stays'); assert.strictEqual(list.side.scrollTop, 640);
  const tab = messages({ other: true }); assert.strictEqual(tab.open(''), true); assert.ok(tab.did.includes('list read again') && !tab.did.includes('THE LIST DRAWN'), 'another tab is another list, read where it stands'); assert.strictEqual(tab.side.scrollTop, 0, 'from its top');
});

(async () => {
  for (const [name, fn] of tests) try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }
  console.log(passed + ' of ' + tests.length + ' tests of the columns of Messages passed.');
})();
