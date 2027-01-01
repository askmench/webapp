// A task's title given anew by a loop, the calendar that sets a date, and the window that adds a task, which keeps what was chosen.
// Run: node apps/3897375.title.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), part = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from + ' is not there'); return src.slice(a, b); };
const { retitle, closes, closed, sealed } = require('./3897375');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());

test('a title is the first line of the words, whole, and nothing else of them changes', () => {
  const at = { dates: ['DueDate', 'StartAfter'], todo: 'ToDo' };
  assert.deepStrictEqual(retitle(['Fix the lamp', 'In the hall', '@ToDo', '@DueDate 2026-12-24'], 'Fix two lamps', at), ['Fix two lamps', 'In the hall', '@ToDo', '@DueDate 2026-12-24']);
  assert.deepStrictEqual(retitle(['@Dan please fix it', '@ToDo'], '@Dan please fix it today', at), ['@Dan please fix it today', '@ToDo'], 'one that begins with a name is a title, and is not written twice');
  assert.strictEqual(retitle(['x', '@ToDo'], 'y'.repeat(900), at)[0].length, 900, 'a long one is not cut');
});
test('a line that is a reference and nothing else, or a date, is no title: the title goes above it', () => {
  const at = { dates: ['DueDate', 'StartAfter'], todo: 'ToDo' };
  assert.deepStrictEqual(retitle(['@ToDo', 'Milk'], 'Buy milk', at), ['Buy milk', '@ToDo', 'Milk']);
  assert.deepStrictEqual(retitle(['@DueDate 2026-12-24', '@ToDo'], 'Buy milk', at), ['Buy milk', '@DueDate 2026-12-24', '@ToDo']);
});
test('a task whose title said it is one stays a task', () => assert.deepStrictEqual(retitle(['@todo Buy milk', 'Two'], 'Buy bread', { todo: 'ToDo' }), ['Buy bread', 'Two', '@ToDo']));

// what the server says of the versions of a cleaning, the newest first
const cleaning = versions => require('./7691979.checkout')({ idsOf: async () => ({ tasks: 11, ideaeditor: 12 }), q: async sql => (/FROM mench\.active_intents/.test(sql) ? [{ id: 5 }] : versions.map(([app, title]) => ({ app, title }))), pub: {}, tasks: {}, portfolio: {}, present: async () => [] });
test('the cleaning loop leaves a title somebody gave by hand, and changes the ones it gave itself', async () => {
  const LOOPS = 40;
  assert.strictEqual(await cleaning([[LOOPS, 'Ana Checkout Clean R201'], [LOOPS, 'Guest Checkout Clean R201']]).byHand('T'), false, 'its own');
  assert.strictEqual(await cleaning([[11, 'R201, bring towels'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), true, 'changed in the list');
  assert.strictEqual(await cleaning([[LOOPS, 'R201, bring towels'], [12, 'R201, bring towels'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), true, 'whatever was changed in it since');
  assert.strictEqual(await cleaning([[11, 'Ana Checkout Clean R201'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), false, 'a date changed in the list is no title');
});

const edit = read('3897375.page.edit.js'), tasks = read('3897375.page.js'), alike = read('../page/alike.js');
test('a calendar shows six weeks from a Monday, the days of the months beside it gray, and each of them a day to choose', () => {
  class At extends Date { constructor(...a) { super(...(a.length ? a : ['2026-12-23T12:00:00'])); } }      // (today is the 23rd)
  const draw = new Function('Date', 'esc', 'icon', 'Hx', part(alike, '  const dayOf = ', '\n') + part(alike, '  function calMonth(', '  // what a press in it means') + ' return calMonth;')(At, String, () => '', (h, w) => w);
  for (let m = 0; m < 72; m++) {
    const days = [...draw({ y: 2025 + Math.floor(m / 12), m: m % 12, sel: '2026-12-31' }).matchAll(/data-tday="([\d-]+)"( class="off")?/g)].map(x => [x[1], !!x[2]]), month = (2025 + Math.floor(m / 12)) + '-' + String(m % 12 + 1).padStart(2, '0');
    assert.strictEqual(days.length, 42); assert.strictEqual(new Date(days[0][0] + 'T12:00:00').getDay(), 1);
    days.forEach(([d, off], i) => { assert.strictEqual(off, !d.startsWith(month), d + ' in ' + month); if (i) assert.strictEqual(Math.round((Date.parse(d) - Date.parse(days[i - 1][0])) / 864e5), 1); });
  }
  const dec = draw({ y: 2026, m: 11, sel: '2027-01-01' }); assert.ok(/data-tday="2027-01-01" class="off"[^>]* aria-pressed="true"/.test(dec) && /data-tday="2026-12-23" aria-current="date"/.test(dec));
});

const add = read('3897375.page.add.js');
const RULES = require('./3897375.rules.test.json'), goes = { '': Object.fromEntries(['sealed', 'starts', 'kept'].map(k => [k, RULES.filter(r => r.does[0].key === k).map(r => r.when.map(c => [c.key, c.op, c.n]))])) };      // what a page is told of the rules (apps/3897375.rules.js)
function box(over = {}) {
  const tk = { ws: '', view: '', adds: new Map(), add: { text: '', at: '', who: [], due: '', space: null, priv: null, me: null }, data: { spaces: [{ handle: 'Cleaners', member: true, members: [{ handle: 'Ana', name: 'Ana Lopez', cover: '' }, { handle: 'Shervin', name: 'Shervin', cover: '' }] }, { handle: 'Garden', member: true, members: [] }], tasks: [], goes }, ...over };
  const code = 'const low = v => String(v || "").toLowerCase();' + part(alike, '  const rxSafe = ', '\n') + '\n' + part(read('3897375.page.atonce.js'), '  const IS_SO = ', '  // A task that is being written') + part(add, '  const addNone = ', '  const taskNewBody = ') + part(add, '  const givesMe = ', '  // something chosen under the box') + part(add, '  const addPerson = ', '  // the day chosen in the calendar');
  return { tk, ...new Function('tk', 'ME', 'H', 'wsMine', 'wsBy', code + ' return { addKeep, addHere, addChose, addNone, addIn, taskAddPriv, taskAddMine, shortName };')(tk, { handle: 'Shervin' }, h => h, () => tk.data.spaces, h => tk.data.spaces.find(w => w.handle.toLowerCase() === String(h).toLowerCase()) || null) };
}
test('what was chosen for a task stands for the next one, and so does what its words said', () => {
  const a = box(); Object.assign(a.tk.add, { who: [{ handle: 'Ana' }], due: '2026-12-31', priv: true }); a.addKeep('Clean the balcony');
  assert.deepStrictEqual([a.tk.add.who.map(u => u.handle), a.tk.add.due, a.tk.add.priv, a.addChose()], [['Ana'], '2026-12-31', true, true]);
  const b = box(); b.addKeep('Order soap\n+@ana\n+@Shervin\n+@Nobody\n@DueDate 2026-12-30 16:30\n@Garden');
  assert.deepStrictEqual([b.tk.add.who.map(u => u.name), b.tk.add.due, b.tk.add.space, b.tk.add.me], [['Ana Lopez'], '2026-12-30 16:30', 'Garden', true], 'whoever is not there is not kept');
  const d = box(); d.addKeep('Order soap\n_@ana'); assert.deepStrictEqual(d.tk.add.who, [], 'its administrator is not who has it');
  const e = box(); e.tk.data.agents = [{ handle: 'TurnoverHelper', name: 'Turnover Helper', agent: true }]; e.addKeep('Order soap\n+@TurnoverHelper'); assert.deepStrictEqual(e.tk.add.who.map(u => u.name), ['Turnover Helper'], 'an agent of theirs is given work as a person is');
  const c = box(); c.addKeep('Plain'); assert.strictEqual(c.addChose(), false, 'with nothing chosen the next one begins as bare as this one');
});
test('a new task is kept until its lock is opened: to its space, or to its writer and whoever it names', () => {
  const a = box(), reads = () => a.taskAddPriv(a.addIn('')) ? 'kept' : 'open';
  assert.strictEqual(reads(), 'kept', 'in no space'); a.tk.add.space = 'Cleaners'; assert.strictEqual(reads(), 'kept', 'chosen under the box'); a.tk.add.space = null; a.tk.ws = 'Cleaners'; assert.strictEqual(reads(), 'kept', 'written in the list of the space');
  a.tk.add.priv = false; assert.deepStrictEqual([reads(), a.addChose()], ['open', true]); a.tk.ws = ''; a.tk.add.priv = true; assert.strictEqual(reads(), 'kept');
  const b = box(), open = w => { b.tk.ws = w; return b.taskAddPriv(b.addIn('')); }; b.tk.data.goes = { ...goes, cleaners: { ...goes[''], kept: [] } }; assert.deepStrictEqual([open('Cleaners'), open('Garden'), open('')], [false, true, true], 'a space whose own rule has it open'); b.tk.data.goes = undefined; assert.strictEqual(open('Cleaners'), true, 'kept until the rules were read');
  assert.ok(/private: taskAddPriv\(ws\) \}/.test(add));
});
test('the server keeps to the same rule for whoever adds a task without saying who may read it', () => {
  assert.deepStrictEqual([closes(undefined, true), closes(null, true), closes(false, true), closes(true, false), closes(undefined, false)], [true, true, false, true, false], 'kept where nothing is said, but for a step and for what is brought in');
  const names = h => ['ana', 'garden'].includes(h), lines = ['Order soap', '', '@todo', '@Ana', '_@Bob', '@DueDate 2026-12-31', '@Garden'];
  assert.deepStrictEqual(closed(lines, names), ['Order soap', '', '@todo', ';@Ana', '_@Bob', '@DueDate 2026-12-31', ';@Garden'], 'a day is no reader, and who it is given to reads it by that');
  assert.deepStrictEqual([sealed(lines), sealed(closed(lines, names)), sealed(['Ask @Garden for soap', '@todo', '+@Ana'])], [false, true, false]);
});
test('two people with one first name are told apart', () => {
  const { shortName } = box(), ana = { handle: 'Ana', name: 'Ana Lopez' }, ana2 = { handle: 'Ana2', name: 'Ana Silva' }, bob = { handle: 'Bob', name: 'Bob' }, bob2 = { handle: 'BobB', name: 'Bob' }, all = [ana, ana2, bob, bob2, { handle: 'Cal', name: 'Cal Reid' }];
  assert.deepStrictEqual(all.map(u => shortName(u, all)), ['Ana Lopez', 'Ana Silva', '@Bob', '@BobB', 'Cal']);
});
test('a choice belongs to the list it was made in', () => {
  const a = box(), go = ws => { a.tk.ws = ws; a.addHere(); return a.tk.add.who.length; }; a.tk.add.who = [{ handle: 'Ana' }];
  assert.deepStrictEqual([go('Cleaners'), go('Garden'), go('')], [0, 0, 1]);
});
test('a new task goes in the space whose list is open, or the one its writer is in alone, until they choose another or none', () => {
  const a = box(), into = (text = 'Buy milk') => (a.addIn(text) || { handle: 'none' }).handle; assert.strictEqual(into(), 'none', 'somebody in two of them chooses');
  a.tk.ws = 'Garden'; assert.deepStrictEqual([into(), into('Buy milk\n@Cleaners')], ['Garden', 'Cleaners'], 'its words count first'); a.tk.add.space = ''; assert.strictEqual(into(), 'none'); a.tk.add.space = 'Cleaners'; assert.strictEqual(into(), 'Cleaners');
  Object.assign(a.tk, { ws: '', add: { ...a.tk.add, space: null } }); a.tk.data.spaces.pop(); assert.strictEqual(into(), 'Cleaners'); a.tk.add.space = ''; assert.strictEqual(into(), 'none');
});
test('a new task is given to its writer in every list of their own, and in one of a space or of what waits it is left to whoever takes it', () => {
  const a = box(), at = (ws, view) => { Object.assign(a.tk, { ws, view }); return a.taskAddMine('Buy milk'); }; assert.deepStrictEqual([at('', ''), at('', 'done'), at('', 'free'), at('Cleaners', '')], [true, true, false, false]);
  a.tk.add.me = true; assert.strictEqual(at('Cleaners', ''), true); a.tk.add.me = false; assert.strictEqual(at('', ''), false);
});
test('a press on New opens the window, which begins with nothing written; closed with no task added, it leaves what was chosen before as it was', async () => {
  const at = part(add, '  const taskNewOpen = ', '  function taskAddSync('), d = { on: {}, addEventListener(what, fn) { this.on[what] = fn; } }, seen = [];
  const a = box(), o = new Function('tk', 'ME', 'windowOnce', 'go', 'loginFor', 'route', 'get', 'dialog', 'Tx', 'pic', 'taskNewBody', 'dlgApp', 'taskSugClose', 'taskPopClose', 'taskAddSync', part(add, '  const addNone = ', '  const saysHandle = ') + at + ' return taskNewOpen;');
  const open = o(a.tk, { handle: 'Shervin' }, fn => fn, () => seen.push('go'), () => '', () => ['tasks'], async () => null, (...x) => { seen.push(x[3].save); return d; }, (h, t) => t, () => '', () => '', () => {}, () => {}, () => {}, () => {});
  Object.assign(a.tk.add, { text: 'left over', who: [{ handle: 'Ana' }] }); await open('2027-01-02'); assert.deepStrictEqual([seen, a.tk.add.text, a.tk.add.due, a.tk.add.who.length], [['newtask'], '', '2027-01-02', 1], 'due on the day of the calendar it was asked for on');
  Object.assign(a.tk.add, { who: [], space: 'Garden', priv: false }); d.on.close(); assert.deepStrictEqual([a.tk.add.who.length, a.tk.add.space, a.tk.add.priv, a.tk.add.due], [1, null, null, '']);
  await open('2027-01-02'); Object.assign(a.tk.add, { space: 'Garden', done: true }); d.on.close(); assert.deepStrictEqual([a.tk.add.space, a.tk.add.due], ['Garden', ''], 'one that was added keeps them for the next, but for the day of the calendar');
  for (const f of [tasks, edit]) assert.ok(!/data-tadd\b|id="tadd"/.test(f), 'the list itself has no box'); assert.ok(/data-tnew\]'\);\s+if \(add\) \{ e\.preventDefault\(\); return taskNewOpen\(add\.dataset\.tnew\); \}/.test(add));
});
test('what is chosen is sent with the words, and is not a line written into them', () => {
  assert.ok(/text: \[text, \.\.\.meantLines\(form\.elements\.text\), \.\.\.chose\.who[^\n]*'\+@' \+ u\.handle\)\]\.join\('\\n'\)/.test(add) && /due: chose\.due \|\| undefined, repeats: chose\.repeats \|\| undefined, space: at \? at\.handle : ''/.test(add) && !/taskAddLine|taskAddField/.test(add + edit + tasks));
});
Promise.all(waits).then(() => console.log(process.exitCode ? 'a task\'s title, its calendar and the window that adds one: some tests failed' : 'a task\'s title, its calendar and the window that adds one: ' + passed + ' tests passed'));
