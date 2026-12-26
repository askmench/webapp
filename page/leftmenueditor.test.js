// The Left Menu Editor holds what stands in its window against the site's default menu (page/leftmenueditor.js): Reset to
// default is there at the slightest difference, and gone where there is none. Run: node page/leftmenueditor.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'leftmenueditor.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const code = cut('    const itself = x =>', '    const openers = ') + cut('    const isStd = ', '    // what can be added:');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

const app = handle => ({ kind: 'app', handle }), about = { kind: 'intent', hashtag: 'about', app: 'Documents' };
const STD = [app('Search'), app('Tasks'), app('Reviews'), about], WID = [{ handle: 'AIChats', on: true }, { handle: 'RecentlyCreated', on: false }, { handle: 'WhoToFollow', on: false }];
// the window: what is in it, and whether it offers a reset
function open(list = STD, wlist = WID, on = {}) {
  const box = { hidden: true }, live = { textContent: '' }, d = { open: true, querySelector: s => s.includes('reset') ? box : live };
  const f = new Function('r', 'd', 'std', 'stdWid', 'Tx', 'SITE', 'list', 'wlist', 'wid', code + '\nreturn { put(l, w, o) { list = l || list; wlist = w || wlist; Object.assign(wid, o); resets(); } };');
  const w = f({ own: null }, d, STD, WID, (h, s) => s, { name: 'Talk To Genie' }, list, wlist, { ...Object.fromEntries(WID.map(x => [x.handle, x.on])), ...on });
  w.put(); return { put: w.put, there: () => !box.hidden, says: () => live.textContent };
}

test('the site\'s own menu has nothing to reset, in whatever case a handle is written', () => {
  assert.strictEqual(open().there(), false); assert.strictEqual(open([app('search'), app('tasks'), app('REVIEWS'), { ...about, app: 'documents' }]).there(), false);
});
test('the slightest change brings the button, and undone by hand it goes', () => {
  const [a, b, c, e] = STD;
  for (const [what, list] of [['one moved', [b, a, c, e]], ['one added', [...STD, app('Loops')]], ['one taken out', [a, b, e]], ['nothing left', []], ['one in the place of another', [a, b, app('Loops'), e]], ['one opened by another app', [a, b, c, { ...about, app: 'Presentation' }]], ['one on its own page', [a, b, c, { ...about, app: '' }]]]) {
    const w = open(); w.put(list); assert.strictEqual(w.there(), true, what); assert.match(w.says(), /^Changed from/); w.put(STD); assert.strictEqual(w.there(), false, what + ', and back'); assert.match(w.says(), /default menu$/); }
});
test('so does a widget turned on, turned off or moved', () => {
  const [a, b, c] = WID;
  for (const [what, wlist, on, back] of [['on', null, { WhoToFollow: true }, { WhoToFollow: false }], ['off', null, { AIChats: false }, { AIChats: true }], ['moved', [b, a, c], {}, {}]]) {
    const w = open(); w.put(null, wlist, on); assert.strictEqual(w.there(), true, what); w.put(null, WID, back); assert.strictEqual(w.there(), false, what + ', and back'); }
});
test('a menu of the member\'s own offers it as soon as the window opens', () => { assert.strictEqual(open([app('Tasks')]).there(), true); assert.strictEqual(open(STD, WID, { AIChats: false }).there(), true); });
console.log('left menu editor: ' + passed + ' tests passed');
