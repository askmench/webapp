// Pinned in the left menu, on the page: what the extended menu of an intent or an entity offers, how an entry is said to the server, and
// what a menu taller than the window does under an entry that is carried. Run: node page/leftmenupins.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, 'leftmenupins.js'), 'utf8');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// the part as it runs in the page, over a menu of these entries; `box` gives what it says and what it hands to the sorter
const page = (list, { own = true, place = {} } = {}) => {
  const box = { ME: { id: 7 }, chromeMenu: { list }, sorter: null, posts: [], opened: [], low: v => String(v || '').toLowerCase(), mySpaces: { list: null }, late: async what => (what === 'spaceData' ? SPACES : null), composer: o => { box.opened.push(o); }, menuMay: k => k === 'own' && own, wdg: { at: '' }, menuDraw: () => {}, chromeAt: '', menuNums: () => {}, toast: () => {}, Tx: (h, t) => t, menuEdit: () => {}, setTimeout: () => {},
    post: async (to, body) => { box.posts.push([to, body]); return { ok: true, menu: { may: {}, list: [] }, name: 'x' }; }, $: id => place[id], document: { querySelector: s => place[s], querySelectorAll: () => [], addEventListener: (k, f) => { box['on' + k] = f; } }, rowSorter: (root, o) => { box.sorter = o; } };
  vm.createContext(box); vm.runInContext(code + ';this.key = menuKey; this.can = pinCan; this.go = pinDo; this.edge = navEdge;', box); return box;
};
const SPACES = [{ id: 60, handle: 'Deck' }], LIST = [{ born: 'search', handle: 'Search', name: 'Search' }, { pin: 'intent', hashtag: 'about', app: 'Documents' }, { pin: 'entity', handle: 'Omar', own: true }, { pin: 'intent', hashtag: 'Towels', own: true }, { pin: 'entity', handle: 'Deck', app: 'Tasks', own: true }];

test('what is not in the menu can be pinned, and what is, taken out of it, whoever put it there; and neither is offered to somebody whose menu is not theirs to change', () => {
  const p = page(LIST), can = c => p.can(c);
  assert.deepStrictEqual([can({ intent: 'Roof' }), can({ entity: 'Lena' }), can({ entity: 'omar' }), can({ intent: '#towels' }), can({ entity: '@Search' }), can({ intent: 'About' })], ['pin', 'pin', 'unpin', 'unpin', 'unpin', 'unpin']);
  assert.strictEqual(can({ entity: 'Deck' }), 'pin', 'an app that opens an entity is not the entity\'s own page'); assert.deepStrictEqual([can({ entity: 'Guesty', bare: 1 }), can({ intent: 'AnswerAGuest', bare: '1' })], ['', ''], 'a connector and a skill have nothing to open');
  assert.strictEqual(can({ entity: 'about' }), 'pin', 'an intent was taken for an entity of the same name');
  const b = page(LIST, { own: false }); assert.deepStrictEqual([b.can({ entity: 'Lena' }), b.can({ intent: 'Roof' }), b.can({ entity: 'Omar' }), b.can({ entity: 'Search' }), b.sorter.can(), p.sorter.can()], ['', '', '', '', false, true]);
  assert.strictEqual(page(undefined).can({ entity: 'Omar' }), 'pin', 'a page with no menu yet');
});

test('an entry is said to the server by its name, with the app that opens it', () => {
  const p = page(LIST); assert.deepStrictEqual(LIST.map(p.key), ['@Search', '#about @Documents', '@Omar', '#Towels', '@Deck @Tasks']);
  p.go('pin', { intent: 'Roof' }); p.go('unpin', { entity: 'Omar' }); p.go('pin', { entity: 'Omar' }, 3);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(p.posts)), [['/api/pins', { add: '#Roof' }], ['/api/pins', { remove: '@Omar' }], ['/api/pins', { add: '@Omar', num: 3 }]]);
});

test('held near the logo or the buttons, a long menu brings on the entries past them, and a menu that fits stands still', () => {
  const rect = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) }), edges = (nav, ys, own = false) => { const p = page(LIST, { place: { nav, '.rail > .brand': rect(0, 62), '.railkeep': rect(400, 520) } }); return ys.map(y => p.edge(y, own ? nav : rect(0, 520))); };
  assert.deepStrictEqual(edges(rect(-200, 700), [70, 200, 390]), [-1, 0, 1], 'entries are past both');
  assert.deepStrictEqual(edges(rect(62, 390), [70, 200, 390]), [0, 0, 0], 'the menu fits, and the widgets under it came up');
  assert.deepStrictEqual(edges(rect(62, 700), [70, 390]), [0, 1], 'it stands at its top');
  assert.deepStrictEqual(edges(rect(62, 400), [70, 200, 390], true), [-1, 0, 1], 'where the entries scroll in a box of their own, that box says');
  assert.strictEqual(page(LIST).sorter.links, true); assert.ok(page(LIST).sorter.edge, 'the menu does not scroll under what is carried');
});

const later = (async () => {
  const p = page(LIST), press = async what => { let held = 0; p.onclick({ target: { closest: q => (q === '[data-with]' ? { dataset: { with: what } } : null) }, preventDefault: () => held++, stopPropagation: () => held++ }); await new Promise(r => setTimeout(r, 5)); return [held, JSON.parse(JSON.stringify(p.opened.pop()))]; };
  const opens = text => [2, { text, atStart: true, fresh: true }]; assert.deepStrictEqual(await press('#about'), opens('\n#about')); assert.deepStrictEqual(await press('@Omar'), opens('\n@Omar'), 'an empty line comes first, for what is written'); assert.deepStrictEqual(await press('@deck'), opens('\n;@deck'), 'a space is who reads it');
  let held = 0; p.onclick({ target: { closest: () => null }, preventDefault: () => held++ }); assert.deepStrictEqual([held, p.opened.length], [0, 0], 'a press on the entry itself goes to its page'); passed++;
})().catch(e => { console.error('FAILED: the plus of a pin opens the writing window with it\n  ' + e.message); process.exitCode = 1; });
later.then(() => console.log(passed + ' tests of pinning in the left menu passed.'));
