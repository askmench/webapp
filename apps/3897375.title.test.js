// A task's title changed in the list, the calendar that sets a date, and the box that adds a task, which keeps what was chosen.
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
const cleaning = versions => require('./7691979.checkout')({ idsOf: async () => ({ tasks: 11, ideaeditor: 12 }), q: async sql => (/FROM mench\.intents/.test(sql) ? [{ id: 5 }] : versions.map(([app, title]) => ({ app, title }))), pub: {}, tasks: {}, portfolio: {}, present: async () => [] });
test('the cleaning loop leaves a title somebody gave by hand, and changes the ones it gave itself', async () => {
  const LOOPS = 40;
  assert.strictEqual(await cleaning([[LOOPS, 'Ana Checkout Clean R201'], [LOOPS, 'Guest Checkout Clean R201']]).byHand('T'), false, 'its own');
  assert.strictEqual(await cleaning([[11, 'R201, bring towels'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), true, 'changed in the list');
  assert.strictEqual(await cleaning([[LOOPS, 'R201, bring towels'], [12, 'R201, bring towels'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), true, 'whatever was changed in it since');
  assert.strictEqual(await cleaning([[11, 'Ana Checkout Clean R201'], [LOOPS, 'Ana Checkout Clean R201']]).byHand('T'), false, 'a date changed in the list is no title');
});

const page = read('3897375.page.title.js'), T = { title: 'Fix <the> lamp', hashtag: 'FixLamp', edit: true };
const cell = t => new Function('esc', 'taskHref', 'Hx', 'TITLES', part(page, '  const titleAgain', '  // the title in a row') + part(page, '  function titleCell(t) {', '  // a task as it was read') + 'return titleCell;')(x => String(x).replace(/</g, '&lt;'), h => '/tasks/' + h, (h, w) => w, new Map())(t);
test('a title in the list is a link that a mouse makes a field, and only for whoever may change it', () => {
  assert.ok(/class="tname" href="\/tasks\/FixLamp" data-topen="FixLamp" data-tname="FixLamp">Fix &lt;the> lamp</.test(cell(T)) && cell(T).includes('class="topenb"'));
  assert.ok(!/data-tname|topenb/.test(cell({ ...T, edit: undefined })), 'a task that is not theirs to change opens with a press on its title, as before');
  assert.strictEqual(cell(T).replace(/<[^>]*>/g, ''), 'Fix &lt;the> lamp', 'nothing but the title is read, or a search of the list for "open" would find every task');
});
test('a title typed here stands until the server has answered with it', () => {
  const map = new Map([['fixlamp', { title: 'New', done: 0 }]]), now = new Function('TITLES', part(page, '  function titleNow(', '\n') + ' return titleNow;')(map), row = () => ({ hashtag: 'FixLamp', title: 'Old' });
  assert.strictEqual(now(row(), 100).title, 'New', 'on its way'); map.get('fixlamp').done = 200;
  assert.strictEqual(now(row(), 150).title, 'New', 'the list was asked for before it was saved'); assert.strictEqual(now(row(), 250).title, 'Old', 'and after it, the server says what it is'); assert.strictEqual(map.size, 0); assert.strictEqual(now(null, 1), null);
});
test('nothing is drawn over a title being changed, and a / typed in one is a /', () => {
  assert.ok(/document\.activeElement\.isContentEditable\) && \(/.test(read('../page/current.js')) && /const typing = [^\n]*isContentEditable/.test(read('../page/lists.js')));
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
function box(over = {}) {
  const tk = { ws: '', view: '', adds: new Map(), add: { text: '', at: '', who: [], due: '', space: '', priv: null, me: null }, data: { spaces: [{ handle: 'Cleaners', member: true, members: [{ handle: 'Ana', name: 'Ana Lopez', cover: '' }, { handle: 'Shervin', name: 'Shervin', cover: '' }] }, { handle: 'Garden', member: true, members: [] }], tasks: [] }, ...over };
  const code = part(alike, '  const rxSafe = ', '\n') + '\n' + part(add, '  const addNone = ', '  function taskAddSync(') + part(add, '  const givesMe = ', '  // something chosen under the box') + part(add, '  const addPerson = ', '  // the day chosen in the calendar');
  return { tk, ...new Function('tk', 'ME', 'H', 'wsMine', 'wsBy', code + ' return { addKeep, addHere, addChose, addNone, taskAddPriv, shortName };')(tk, { handle: 'Shervin' }, h => h, () => tk.data.spaces, h => tk.data.spaces.find(w => w.handle.toLowerCase() === String(h).toLowerCase()) || null) };
}
test('what was chosen for a task stands for the next one, and so does what its words said', () => {
  const a = box(); Object.assign(a.tk.add, { who: [{ handle: 'Ana' }], due: '2026-12-31', priv: true }); a.addKeep('Clean the balcony');
  assert.deepStrictEqual([a.tk.add.who.map(u => u.handle), a.tk.add.due, a.tk.add.priv, a.addChose()], [['Ana'], '2026-12-31', true, true]);
  const b = box(); b.addKeep('Order soap\n_@ana\n+@Shervin\n_@Nobody\n@DueDate 2026-12-30 16:30\n@Garden');
  assert.deepStrictEqual([b.tk.add.who.map(u => u.name), b.tk.add.due, b.tk.add.space, b.tk.add.me], [['Ana Lopez'], '2026-12-30 16:30', 'Garden', true], 'whoever is not there is not kept');
  const c = box(); c.addKeep('Plain'); assert.strictEqual(c.addChose(), false, 'with nothing chosen the box is as bare as before');
});
test('a task of a space is kept to that space until its lock is opened, and one in no space is open until its lock is shut', () => {
  const a = box(), reads = (text = '') => a.taskAddPriv(text) ? 'kept' : 'open';
  assert.deepStrictEqual([reads('Buy milk'), reads('Order soap\n@Garden'), reads('Ask @Garden for soap')], ['open', 'kept', 'kept']);
  a.tk.add.space = 'Cleaners'; assert.strictEqual(reads('Buy milk'), 'kept', 'chosen under the box'); a.tk.add.space = ''; a.tk.ws = 'Cleaners'; assert.strictEqual(reads('Buy milk'), 'kept', 'written in the list of the space');
  a.tk.add.priv = false; assert.deepStrictEqual([reads('Buy milk'), a.addChose()], ['open', true]); a.tk.ws = ''; a.tk.add.priv = true; assert.strictEqual(reads('Buy milk'), 'kept');
  assert.ok(/private: taskAddPriv\(text\) \}/.test(add));
});
test('the server keeps to the same rule for whoever adds a task without saying who may read it', () => {
  const space = { handle: 'Garden' }; assert.deepStrictEqual([closes(undefined, space), closes(null, space), closes(false, space), closes(true, null), closes(undefined, null)], [true, true, false, true, false]);
  const names = h => ['ana', 'garden'].includes(h), lines = ['Order soap', '', '@todo', '@Ana', '_@Bob', '@DueDate 2026-12-31', '@Garden'];
  assert.deepStrictEqual(closed(lines, names), ['Order soap', '', '@todo', ';@Ana', '_@Bob', '@DueDate 2026-12-31', ';@Garden'], 'a day is no reader, and who it is given to reads it by that');
  assert.deepStrictEqual([sealed(lines), sealed(closed(lines, names)), sealed(['Ask @Garden for soap', '@todo', '+@Ana'])], [false, true, false]);
});
test('two people with one first name are told apart', () => {
  const { shortName } = box(), ana = { handle: 'Ana', name: 'Ana Lopez' }, ana2 = { handle: 'Ana2', name: 'Ana Silva' }, bob = { handle: 'Bob', name: 'Bob' }, bob2 = { handle: 'BobB', name: 'Bob' }, all = [ana, ana2, bob, bob2, { handle: 'Cal', name: 'Cal Reid' }];
  assert.deepStrictEqual(all.map(u => shortName(u, all)), ['Ana Lopez', 'Ana Silva', '@Bob', '@BobB', 'Cal']);
});
test('a choice belongs to the list it was made in; words being written take theirs along', () => {
  const a = box(), go = ws => { a.tk.ws = ws; a.addHere(); return a.tk.add.who.length; }; a.tk.add.who = [{ handle: 'Ana' }];
  assert.deepStrictEqual([go('Cleaners'), go('Garden'), go('')], [0, 0, 1]); a.tk.add.text = 'Half a ti'; assert.strictEqual(go('Cleaners'), 1);
});
test('what is chosen is sent with the words, and is not a line written into them', () => {
  assert.ok(/text: \[text, \.\.\.tk\.add\.who[^\n]*'_@' \+ u\.handle\)\]\.join\('\\n'\)/.test(add) && /due: tk\.add\.due \|\| undefined, space: \(here \|\|/.test(add) && !/taskAddLine|taskAddField/.test(add + edit + tasks));
});
Promise.all(waits).then(() => console.log(process.exitCode ? 'a task\'s title, its calendar and the box that adds one: some tests failed' : 'a task\'s title, its calendar and the box that adds one: ' + passed + ' tests passed'));
