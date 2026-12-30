// The Left Menu window holds what stands in it against the menu underneath (page/leftmenueditor.js): Reset to default is there at
// the slightest difference, and gone where there is none. And an app with no view is found with no plus. Run: node page/leftmenueditor.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const terms = require('../apps/7780728');
const src = fs.readFileSync(path.join(__dirname, 'leftmenueditor.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const text = (h, t, ...v) => v.reduce((s, x) => s.replace('{}', x), terms.plain(t));

const app = handle => ({ key: '@' + handle }), about = { key: '#about @Documents' }, STD = [app('Search'), app('Tasks'), app('Reviews'), about], WID = [['AIChats', true], ['RecentlyCreated', false], ['WhoToFollow', false]];
// the foot of the window: what is in it, and whether it offers a reset
function open(list = STD, on = {}, back = { from: 'site' }) {
  const small = { textContent: '' }, box = { hidden: true, querySelector: () => small }, d = { querySelectorAll: s => (s === '.lmreset' ? [box] : []) };
  const w = new Function('r', 'd', 'now', 'past', 'low', 'dirty', 'Tx', 'Hx', 'n', cut('    const isStd = ', '    const spacesIn = ') + cut('    const drawFoot = ', '    // drawn again after each change') + '\ndrawFoot(); return { put(m) { Object.assign(now, m); drawFoot(); } };')(
    { back: { list: STD, widgets: WID, ...back }, site: { name: 'Talk To Genie' } }, d, { list, widgets: WID.map(([handle, is]) => ({ handle, on: on[handle] ?? is })) }, [], k => String(k).toLowerCase(), () => true, text, text, String);
  return { put: w.put, there: () => !box.hidden, says: () => small.textContent };
}
const wid = (list, on = {}) => ({ widgets: list.map(([handle, is]) => ({ handle, on: on[handle] ?? is })) });

test('the menu underneath has nothing to reset, in whatever case a handle is written', () => {
  assert.strictEqual(open().there(), false); assert.strictEqual(open([app('search'), app('tasks'), app('REVIEWS'), { key: '#About @documents' }]).there(), false);
});
test('the slightest change brings the button, and undone by hand it goes', () => {
  const [a, b, c, e] = STD;
  for (const [what, list] of [['one moved', [b, a, c, e]], ['one added', [...STD, app('Loops')]], ['one taken out', [a, b, e]], ['nothing left', []], ['one in the place of another', [a, b, app('Loops'), e]], ['one opened by another app', [a, b, c, { key: '#about @Presentation' }]], ['one on its own page', [a, b, c, { key: '#about' }]]]) {
    const w = open(); w.put({ list }); assert.strictEqual(w.there(), true, what); assert.strictEqual(w.says(), 'Changed from Talk To Genie\'s default menu'); w.put({ list: STD }); assert.strictEqual(w.there(), false, what + ', and back'); }
});
test('so does a widget turned on, turned off or moved', () => {
  const [a, b, c] = WID;
  for (const [what, m] of [['on', wid(WID, { WhoToFollow: true })], ['off', wid(WID, { AIChats: false })], ['moved', wid([b, a, c])]]) { const w = open(); w.put(m); assert.strictEqual(w.there(), true, what); w.put(wid(WID)); assert.strictEqual(w.there(), false, what + ', and back'); }
  assert.strictEqual((() => { const w = open(); w.put({ widgets: [] }); return w.there(); })(), false, 'whoever chooses none is told of none, and has nothing to reset');
});
test('a menu that is changed already offers it as soon as the window opens, and says what it is changed from', () => {
  assert.strictEqual(open([app('Tasks')]).there(), true); assert.strictEqual(open(STD, { AIChats: false }).there(), true);
  assert.deepStrictEqual([{ from: 'everyone' }, { from: 'space', space: 'Cleaners' }, { from: 'space' }].map(back => open([], {}, back).says()), ['Changed from everyone\'s menu', 'Changed from the menu of Cleaners', 'Changed from the menu of your spaces']);
});

// a row of the library: `x` as the server gave it
const row = (x, inIt = () => null) => { const h = new Function('x', 'inIt', 'itself', 'esc', 'art', 'info', 'marks', 'Hx', 'icon', cut('    const adds = ', '    const ofApp = ') + '\nreturn adds(x);')(x, inIt, y => String(y.key).split(' ')[0], String, () => '', () => '(i)', () => '', text, k => k);
  return { says: h.replace(/<button.*?<\/button>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), plus: /data-lmadd/.test(h), on: /aria-pressed="true"/.test(h), bare: (/data-abare="([^"]*)"/.exec(h) || [])[1] }; };
test('an app with no view of its own is found as the entity or the intent it is, with no plus and why; everything else has one', () => {
  assert.deepStrictEqual(row({ key: '@Guesty', name: 'Guesty', view: false }), { says: 'Guesty (i) No view of its own', plus: false, on: false, bare: '@Guesty' }); assert.deepStrictEqual(row({ key: '#AnswerAGuest', name: '#AnswerAGuest', view: false }).bare, '#AnswerAGuest');
  assert.deepStrictEqual(row({ key: '@Omar', name: 'Omar' }), { says: 'Omar (i)', plus: true, on: false, bare: undefined }); assert.strictEqual(row({ key: '@Omar', name: 'Omar' }, () => ({})).on, true, 'a check where it is in the menu');
});
console.log('left menu window: ' + passed + ' tests passed');
