// The Left Menu Editor holds what stands in its window against the site's default menu (page/leftmenueditor.js): Reset to
// default is there at the slightest difference, and gone where there is none. Run: node page/leftmenueditor.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const terms = require('../terms');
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

// what the search of the window lists: `hits` as the server gave them, `asks` the app that waits for what it opens
const found = cut('    // an app that opens on something and has no page', '    // a widget\'s row ends in its switch') + cut('      const addIt = ', '        const x = app ? ');
function rows(find, hits, { asks = null, list = [] } = {}) {
  const out = { innerHTML: '', scrollTop: 0, querySelector: () => null }, d = { querySelector: s => (s === '.mmfound' ? out : { textContent: '', focus() {} }) }, said = [];
  const openers = new Map([['documents', { handle: 'Documents', name: 'Documents', cover: '', intent: true, asks: true }], ['tasks', { handle: 'tasks', name: 'Tasks', cover: '', entity: true }]]), can = new Map([['tasks', { handle: 'tasks', name: 'Tasks' }]]);
  const f = new Function('d', 'find', 'hits', 'asks', 'list', 'openers', 'can', 'r', 'std', 'esc', 'Hx', 'Tx', 'icon', 'coverIcon', 'pic', 'about', 'itself', 'keyOf', 'say', 'window', 'said', 'let browse = 55, more = null, turn = 0; const BROWSE_MOST = 250, BROWSE_STEP = 55;\n' + found.replace('      const addIt = ', '      const press = e => {\n      const addIt = ')
    + '        said.push(app ? \'app\' : hit ? hit.kind : \'nothing\'); } };\ndrawFound(); return { press, waits: () => asks && asks.handle };');
  const itself = x => (x.kind === 'intent' ? '#' + x.hashtag : '@' + x.handle), text = (h, t, ...v) => v.reduce((s, x) => s.replace('{}', x), terms.plain(t)), w = f(d, find, hits, asks, list, openers, can, { apps: [{ handle: 'tasks', name: 'Tasks', cover: '' }] }, [], String, text, text, n => '(' + n + ')', () => '', () => '', () => '(i)', itself, itself, s => said.push(s), {}, said);
  const all = out.innerHTML.split('</li>').filter(Boolean).map(h => ({ says: h.replace(/<button.*?<\/button>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), plus: (/data-mmadd="([^"]*)"/.exec(h) || [])[1], bare: (/data-lmebare="([^"]*)"/.exec(h) || [])[1] }));
  return { all, said, waits: w.waits, press: x => w.press({ target: { closest: s => (x.plus && s.includes('data-mmadd') ? { dataset: { mmadd: x.plus } } : x.bare && s === '[data-lmebare]' ? { dataset: { lmebare: x.bare } } : null) } }) };
}
const guesty = { kind: 'entity', handle: 'Guesty', name: 'Guesty', bare: true }, skill = { kind: 'intent', hashtag: 'AnswerAGuest', name: 'AnswerAGuest', title: 'Answer a guest', bare: true }, plain = { kind: 'intent', hashtag: 'about', name: 'about', title: 'About' }, omar = { kind: 'entity', handle: 'Omar', name: 'Omar' }, docs = { kind: 'entity', handle: 'Documents', name: 'Documents', bare: true };
test('an app with no view of its own is found as the entity it is, with no plus and why, and a press on it says so', () => {
  const w = rows('@g', [guesty, omar]); assert.deepStrictEqual(w.all, [{ says: 'Guesty @Guesty No view of its own (i)', plus: undefined, bare: '@Guesty' }, { says: 'Omar @Omar (i)', plus: '@Omar', bare: undefined }]);
  w.press(w.all[0]); assert.strictEqual(w.said.length, 1); assert.match(w.said[0], /^@Guesty has no view of its own/); w.press(w.all[1]); assert.strictEqual(w.said[1], 'entity');
  const v = rows('#a', [skill, plain]); assert.deepStrictEqual(v.all, [{ says: '#AnswerAGuest No view of its own (i)', plus: undefined, bare: '#AnswerAGuest' }, { says: '#about (i)', plus: '#about', bare: undefined }], 'a skill is an app too, and an intent that is none is added as before');
});
test('one that opens on an intent asks for that whichever way it was found, and what another app opens may be any entity', () => {
  const w = rows('@doc', [docs]); assert.deepStrictEqual(w.all, [{ says: 'Documents with an intent (i)', plus: '@Documents', bare: undefined }]); w.press(w.all[0]); assert.deepStrictEqual([w.waits(), w.said], ['Documents', ['']]);
  const v = rows('gue', [guesty, skill], { asks: { handle: 'Context', name: 'Context', cover: '', entity: true, intent: true } }); assert.deepStrictEqual(v.all.slice(1).map(x => x.plus), ['@Guesty', '#AnswerAGuest']); v.press(v.all[1]); assert.deepStrictEqual(v.said, ['entity']);
});
console.log('left menu editor: ' + passed + ' tests passed');
