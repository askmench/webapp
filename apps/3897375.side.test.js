// Tests for the left side of Tasks (apps/3897375.page.js): the spaces beside the tasks. Run: node apps/3897375.side.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), page = read('3897375.page.js'), edit = read('3897375.page.edit.js');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]), part = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from + ' is not there'); return src.slice(a, b); };

// a company as Spaces answers it: Genie before Superhost, USA before Canada, whatever numbers and dates they were made with
const tree = () => [[7, 'Genie', 0, 0], [3, 'Superhost', 0, 0], [5, 'USA', 3, 1], [4, 'Canada', 3, 1], [9, 'Cleaners', 4, 2], [8, 'Payroll', 3, 1, { shut: true }]].map(([id, name, under, depth, more]) => ({ id, handle: name, name, cover: '', under, depth, level: depth + 1, kids: 0, ...more }));
const side = (tk, seen) => new Function('tk', 'spacesList', 'taskClosed', 'esc', 'listHref', 'wsIcon', 'icon', 'spacesGrip', 'spacesTwist', 'Hx',
  'const spacesBy = id => spacesList().find(w => w.id === Number(id)) || null;\n' + part(edit, '  const wsBy = ', '  /* The spaces stand under each other here') + part(edit, '  const wsAbove = ', '  const taskPopValue') + part(page, '  const tasksGo = ', '  // The page is drawn again whenever') + 'return { tasksTree, tasksSpace, tasksWay, wsAbove, wsWithin };')(
  tk, () => seen, t => t.state === 'Finished', String, (ws, view) => '/tasks?ws=' + ws + (view ? '&view=' + view : ''), () => '', x => '[' + x + ']', () => '<grip>', () => '<twist>', (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()));
const data = () => ({ spaces: ['Cleaners', 'Outside', 'Canada', 'Genie', 'USA', 'Superhost'].map(h => ({ id: (tree().find(w => w.name === h) || { id: 50 }).id, handle: h, name: h, under: '', member: h !== 'Outside' })),
  tasks: [['Cleaners'], ['Cleaners'], ['Cleaners', 'Finished'], ['USA'], ['Superhost'], ['Outside'], [''], ['Canada', 'Pending', true]].map(([h, state = 'Pending', archived]) => ({ space: h ? { handle: h } : null, state, archived })) });

test('the spaces of Tasks stand where Spaces has them, and one that is not in the tree stands after them', () => {
  const tk = { data: data(), ws: '', view: '', side: {} }, s = side(tk, tree()); s.tasksTree();
  assert.deepStrictEqual(tk.data.spaces.map(w => w.handle + '<' + w.under), ['Genie<', 'Superhost<', 'USA<Superhost', 'Canada<Superhost', 'Cleaners<Canada', 'Outside<']);
});
test('a number holds the open tasks of a space and of every space under it, and in Archived the ones put away', () => {
  const tk = { data: data(), ws: '', view: '', side: {} }, s = side(tk, tree()), sums = () => { s.tasksTree(); return tree().map(w => w.name + ' ' + (tk.side.sum.get(w.id) || 0)).join(', '); };
  assert.strictEqual(sums(), 'Genie 0, Superhost 4, USA 1, Canada 2, Cleaners 2, Payroll 0'); assert.strictEqual(tk.side.sum.get(50), 1);
  tk.view = 'archived'; assert.strictEqual(sums(), 'Genie 0, Superhost 1, USA 0, Canada 1, Cleaners 0, Payroll 0');
});
test('a line leads to the tasks of its space at any level; one closed to the reader leads nowhere', () => {
  const tk = { data: data(), ws: 'canada', view: '', side: {} }, s = side(tk, tree()); s.tasksTree(); const line = name => s.tasksSpace(tree().find(w => w.name === name));
  assert.ok(line('Superhost').includes('href="/tasks?ws=Superhost"') && line('Superhost').includes('<b>4</b>') && line('Cleaners').includes('href="/tasks?ws=Cleaners"')); assert.ok(line('Canada').includes('aria-current="page"') && !line('Superhost').includes('aria-current'));
  assert.ok(!line('Payroll').includes('href') && line('Payroll').includes('[lock]')); assert.deepStrictEqual([...s.wsWithin('Superhost')].sort(), ['canada', 'cleaners', 'superhost', 'usa'], 'the list of a space holds the tasks of every space under it');
  assert.deepStrictEqual(tree().filter(s.tasksWay).map(w => w.name), ['Superhost', 'Canada'], 'what is on the way to the open one shows wherever it is folded away');
});
test('it is one tree: read, drawn, folded, carried and sorted by the code of Spaces, which this app does not say again', () => {
  for (const gone of ['data-tsfold', 'data-twsmenu', "do: 'move'", 'm.ws)']) assert.ok(!(page + edit).includes(gone), 'Tasks has a way of its own to do what Spaces does: ' + gone);
});
test('the page is drawn again around the tree, which stays with whatever is held or open in it', () => { const keep = part(page, '  function sideKeep() {', '\n  }\n'); assert.ok(keep.includes('ul.replaceWith(had)') && keep.indexOf('ul.replaceWith(had)') < keep.indexOf('spacesDraw()') && keep.includes('scrollTop = s.top')); });
(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } }
  console.log(process.exitCode ? 'the spaces beside the tasks: some tests failed' : 'the spaces beside the tasks: ' + n + ' tests passed'); })();
