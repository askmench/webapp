// How a page begins: from what the browser kept of who is reading, or once the server has said it (page/begin.js, page/shell.js). Run: node page/begin.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), wait = () => new Promise(r => setImmediate(r));
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const shell = read('shell.js'), keeps = shell.slice(shell.indexOf('  const store = (k, v)'), shell.indexOf('  let foldsHere')), begins = read('begin.js'), begin = begins.slice(begins.indexOf('  { const was = meKept()')), html = read('../web/index.html');
const ANN = { id: 7, handle: 'Ann', admin: false, can: ['MayPin'], menu: { list: [1, 2] }, kept: {} };

// a page that was sent for one sign-in (`mark`), in a browser that keeps what is in `kept`. What the server says of who is reading is answered by hand
function page(mark, kept = {}) {
  const p = { drawn: [], kept, answer: null, again: () => false }, window = { MENCH_FOR: mark }, localStorage = { getItem: k => (k in kept ? kept[k] : null), setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
  window.MENCH_ME = new Promise((r, no) => { p.answer = async x => { if (x instanceof Error) no(x); else r(x); await wait(); await wait(); }; });
  const has = { window, localStorage, route: () => ['tasks'], get: () => { throw new Error('asked twice'); }, fromSnap: () => {}, menuDraw: name => p.drawn.push('menu of ' + name), told: p };
  new Function(...Object.keys(has), "'use strict'; let ME = null, stale = false; const render = () => told.drawn.push(ME ? ME.handle + ' ' + (ME.menu ? ME.menu.list.join('') : '') : 'a visitor');\n" + keeps + '\n' + begin + '\ntold.me = () => ME; told.again = () => stale; told.does = f => f(ME);')(...Object.values(has)); return p;
}
const A = 'aaaaaaaaaaaaaaaa', B = 'bbbbbbbbbbbbbbbb', entity = (more = {}) => ({ entity: { ...ANN, ...more } });

(async () => {
  await test('the first page of a sign-in waits for the server, and the next one begins from what it said', async () => {
    const kept = {}, one = page(A, kept); await wait(); assert.deepStrictEqual(one.drawn, []); await one.answer(entity()); assert.deepStrictEqual(one.drawn, ['Ann 12']);
    const two = page(A, kept); assert.deepStrictEqual(two.drawn, ['Ann 12'], 'before the server has said anything'); await two.answer(entity()); assert.deepStrictEqual([two.drawn, two.again()], [['Ann 12'], false], 'and nothing is drawn or read twice where it says the same');
  });
  await test('what the server says then takes its place: the menu at once and what the page shows with the next beat, and all of it where somebody else reads it', async () => {
    const kept = {}; await page(A, kept).answer(entity()); const menu = page(A, kept); await menu.answer(entity({ menu: { list: [3] } })); assert.deepStrictEqual([menu.drawn, menu.me().menu.list, menu.again()], [['Ann 12', 'menu of tasks'], [3], true]); assert.deepStrictEqual(page(A, kept).drawn, ['Ann 3'], 'and is kept');
    const other = page(A, kept); await other.answer(entity({ id: 8, handle: 'Ben' })); assert.deepStrictEqual(other.drawn, ['Ann 3', 'Ben 12']); await page(A, kept).answer(entity());
    const did = page(A, kept); did.does(me => { me.kept = { folds: { menu: true } }; }); await did.answer(entity({ name: 'Ann B.' })); assert.deepStrictEqual([did.drawn, did.me().kept, did.again()], [['Ann 12'], { folds: { menu: true } }, true], 'the answer was on its way while they folded the menu: it stays folded, and the next beat asks again');
    const out = page(A, kept); await out.answer({ entity: null }); assert.deepStrictEqual([out.drawn, kept], [['Ann 12', 'a visitor'], {}], 'signed out elsewhere: nothing of them is left here');
  });
  await test('where the server says nothing at all, what was kept stands, and a page with nothing kept is a visitor\'s', async () => {
    const kept = {}; await page(A, kept).answer(entity()); const had = { ...kept }, one = page(A, kept); await one.answer(null); assert.deepStrictEqual([one.drawn, kept, one.again()], [['Ann 12'], had, true]); const bad = page(A, kept); await bad.answer(new Error('no line')); assert.deepStrictEqual(bad.drawn, ['Ann 12']);
    const none = page(A, {}); await none.answer(null); assert.deepStrictEqual(none.drawn, ['a visitor']);
  });
  await test('what was kept of one sign-in is never drawn for another, and is thrown away where nobody is signed in', async () => {
    const kept = {}; await page(A, kept).answer(entity()); const other = page(B, kept); await wait(); assert.deepStrictEqual(other.drawn, []); await other.answer(entity({ id: 8, handle: 'Ben' })); assert.deepStrictEqual(other.drawn, ['Ben 12']); assert.deepStrictEqual(page(B, kept).drawn, ['Ben 12']);
    const nobody = page('nobody', kept); assert.deepStrictEqual(kept, {}); await nobody.answer({ entity: null }); assert.deepStrictEqual([nobody.drawn, kept], [['a visitor'], {}]);
    for (const mark of ['', undefined]) { const k = {}; const p = page(mark, k); await p.answer(entity()); assert.deepStrictEqual([p.drawn, k], [['Ann 12'], {}], 'a page that was not told which sign-in it is for keeps nothing'); }
    assert.deepStrictEqual(page(A, { 'mench.me': '{broken' }).drawn, []); assert.deepStrictEqual(page(A, { 'mench.me': JSON.stringify({ for: A, entity: null }) }).drawn, []);
  });
  await test('a page sent to a visitor is drawn at once, and again where somebody is signed in all the same: a page a browser kept from before they were', async () => {
    const kept = {}, p = page('nobody', kept); assert.deepStrictEqual(p.drawn, ['a visitor']); await p.answer({ entity: null }); assert.deepStrictEqual([p.drawn, p.again()], [['a visitor'], false]);
    const old = page('nobody', kept); await old.answer(entity()); assert.deepStrictEqual([old.drawn, kept], [['a visitor', 'Ann 12'], {}], 'and nothing is kept under no sign-in'); assert.ok(/window\.MENCH_FOR = '\{\{who\}\}'/.test(html));
  });
  console.log('how a page begins: ' + passed + ' tests passed');
})();
