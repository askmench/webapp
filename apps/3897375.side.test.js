// Tests for the left side of Tasks (apps/3897375.page.js): the spaces beside the tasks. Run: node apps/3897375.side.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), page = read('3897375.page.js'), edit = read('3897375.page.edit.js');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]), part = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from + ' is not there'); return src.slice(a, b); };

// a company as Spaces answers it: Genie before Superhost, USA before Canada, whatever numbers and dates they were made with
const tree = () => [[7, 'Genie', 0, 0], [3, 'Superhost', 0, 0], [5, 'USA', 3, 1], [4, 'Canada', 3, 1], [9, 'Cleaners', 4, 2], [8, 'Payroll', 3, 1, { shut: true }]].map(([id, name, under, depth, more]) => ({ id, handle: name, name, cover: '', under, depth, level: depth + 1, kids: 0, ...more }));
const side = (tk, seen) => new Function('tk', 'spacesList', 'taskClosed', 'esc', 'listHref', 'wsIcon', 'icon', 'spacesGrip', 'spacesTwist', 'Hx',
  'const spacesBy = id => spacesList().find(w => w.id === Number(id)) || null;\n' + part(edit, '  const wsBy = ', '  /* The spaces stand under each other here') + part(edit, '  const wsAbove = ', '  const taskPopValue') + part(page, '  const tasksGo = ', '  // The page is drawn again whenever') + 'return { tasksTree, tasksSpace, tasksWay, wsAbove, wsWithin };')(
  tk, () => seen, t => t.state === 'Finished', String, (ws, view) => '/tasks/@' + ws + (view ? '?view=' + view : ''), () => '', x => '[' + x + ']', () => '<grip>', () => '<twist>', (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()));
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
  assert.ok(line('Superhost').includes('href="/tasks/@Superhost"') && line('Superhost').includes('<b>4</b>') && line('Cleaners').includes('href="/tasks/@Cleaners"')); assert.ok(line('Canada').includes('aria-current="page"') && !line('Superhost').includes('aria-current'));
  assert.ok(!line('Payroll').includes('href') && line('Payroll').includes('[lock]')); assert.deepStrictEqual([...s.wsWithin('Superhost')].sort(), ['canada', 'cleaners', 'superhost', 'usa'], 'the list of a space holds the tasks of every space under it');
  assert.deepStrictEqual(tree().filter(s.tasksWay).map(w => w.name), ['Superhost', 'Canada'], 'what is on the way to the open one shows wherever it is folded away');
});
test('it is one tree: read, drawn, folded, carried and sorted by the code of Spaces, which this app does not say again', () => {
  for (const gone of ['data-tsfold', 'data-twsmenu', "do: 'move'", 'm.ws)']) assert.ok(!(page + edit).includes(gone), 'Tasks has a way of its own to do what Spaces does: ' + gone);
});
// the page of a list, drawn of these tasks for somebody
const list = (tasks, at = {}, may = '') => new Function('may', 'repIcon', 'tk', 'menuChoices', 'taskGroup', 'taskClosed', 'byDue', 'fieldCell', 'esc', 'W', 'Hx', 'Tx', 'icon', 'pic', 'empty', 'wsWithin', 'spacesBy', 'taskHref', 'listHref', 'urlOf', 'fold2', 'fold2Btn', 'sideStyle', 'sideGrip', 'taskPen', 'timeChip', 'stateIcon', 'doneStates', 'H', 'tasksGo', 'wsAbove', 'wsIcon', 'dayOf', 'kit', 'LEGEND',
  "const given = a => a === may, oneDay = () => false, T_FIELD = { start: () => '', due: () => '' }, taskShut = new Set(), taskFind = '', tGroups = () => [['today', 'Today']];" + part(page, '  const stateBtn = t => ', '  // who a task is given to, side by side') + part(page, '  const rowsMade = ', '  /* The spaces beside the tasks are the tree of Spaces') + part(page, '  function tasksHtml(r) {', '  async function tasksView(') + 'return tasksHtml;')(
  may, () => '', { sel: new Set(), view: '', ws: '', first: new Map(), side: {}, ...at }, k => k === 'tasks' ? ['open', 'free', 'done'].map(key => ({ key })) : [], () => 'today', t => t.state === 'Finished', (a, b) => a.due.localeCompare(b.due), () => '', String, String, (h, t) => t, (h, t) => t, () => '', () => '', x => 'EMPTY ' + x, h => new Set([h]), () => null, String, (ws, view) => ws + '?' + view, String, () => false, () => '', () => '', () => '', () => '', () => '', () => '', () => ['Finished'], String, () => '', () => [], () => '', () => '2026-12-31', false, {})({ tasks: tasks.map(t => ({ state: 'Pending', title: t.hashtag, space: { handle: 'Homes', name: 'Homes' }, ...t })), spaces: [{ handle: 'Homes', name: 'Homes', members: [] }] });
test('what nobody has taken stands under what the reader has to do, each with a button to take it; whoever may give it to anybody finds it under Unassigned', () => {
  const says = html => [...html.matchAll(/<section class="tgroup g-(\w+)|<li class="trow[^>]*data-task="(\w+)"|data-(ttake|tstate)="/g)].map(m => m[1] ? m[1] + ':' : m[2] || m[3]).join(' ');
  const mine = { hashtag: 'Mine', due: '3', forMe: true, on: true }, late = { hashtag: 'Late', due: '2', unassigned: true, pick: true }, soon = { hashtag: 'Soon', due: '1', unassigned: true, pick: true }, theirs = { hashtag: 'Theirs', due: '1', people: [1] }, done = { hashtag: 'Done', due: '1', unassigned: true, pick: true, state: 'Finished' };
  assert.strictEqual(says(list([mine, late, soon, theirs, done])), 'today: Mine tstate free: Soon ttake Late ttake', 'the one due first stands first');
  assert.strictEqual(says(list([late])), 'free: Late ttake', 'also where they have nothing to do'); assert.match(list([theirs]), /EMPTY No \{tasks\} yet/);
  assert.strictEqual(says(list([mine, { ...late, give: true, on: true }])), 'today: Mine tstate', 'who runs the space gives it to anybody'); assert.strictEqual(says(list([mine, { ...late, give: true, on: true }], { view: 'free' })), 'today: Late tstate');
  assert.strictEqual(says(list([mine, late], { ws: 'Homes' })), 'today: Late ttake Mine tstate', 'in the list of its space it stands among the others');
});
test('only whoever was given Mass Task Editor has the checks that choose several tasks; everybody else has a plain list that begins with the titles', () => {
  const mine = { hashtag: 'Mine', due: '3', forMe: true, on: true }, count = (html, what) => html.split(what).length - 1, plain = list([mine]), whole = list([mine], {}, 'MayMassEditTasks');
  assert.deepStrictEqual([count(plain, 'data-tsel='), count(plain, 'data-tgsel='), count(plain, '<div class="tmain plain">'), count(plain, 'data-task="Mine"'), count(plain, 'id="tmass"')], [0, 0, 1, 1, 1], 'no check on a task and none on a group, and the task is there');
  assert.deepStrictEqual([count(whole, 'data-tsel='), count(whole, 'data-tgsel='), count(whole, '<div class="tmain">')], [1, 1, 1], 'with it, both are there');
  const css = read('3897375.css'); assert.ok(/\.tmain\.plain, \.tmain\.plain > \* \{ --at: 24px; --tc: 0px; \}/.test(css) && css.split('var(--tc, ').length === 5, 'the column of the checks takes no room where there are none, in each of the four shapes of a row');
});
test('over a list stands its search and nothing to write in, and on a phone the button that says which list is open; the first list is My Tasks', () => {
  const mine = { hashtag: 'Mine', due: '3', forMe: true, on: true, space: { handle: 'Homes', name: 'Homes' } }, over = html => html.slice(html.indexOf('<div class="tmain'), html.indexOf('<section'));
  const html = list([mine]), top = over(html); assert.ok(top.includes('id="tfind"') && /data-tstog aria-expanded="false"><span>MyTasks<\/span>/.test(top)); assert.ok(!/<textarea|<form|<select/.test(html), 'a new task is written in its window alone');
  assert.match(html, /<div class="tslists"><a href="tasks" aria-current="page" title="MyTasks"><span>MyTasks<\/span><b>1<\/b>/); assert.match(over(list([mine], { ws: 'Homes' })), /data-tstog[^>]*><span>Homes<\/span>/);
  assert.match(list([mine], { side: { open: true } }), /class="tside open"[^]*data-tstog aria-expanded="true"/, 'one that is open stays open as the page is drawn again');
});
test('a row is made once for what it says: drawn again, the list names each by its mark, and the page asks for one it does not have yet', () => {
  let made = 0; const tk = { sel: new Set(), ws: '', view: '' }, { taskRow, rows$ } = new Function('tk', 'taskClosed', 'rowMade$', 'esc', 'dayOf', part(page, '  const rowsMade = ', '  function rowMade(t, v) {') + 'const rowMade = rowMade$; return { taskRow, rows$ };')(tk, () => false, (t, v) => { made++; return '<li data-v="' + v + '">' + t.hashtag + '</li>'; }, String), loft = { hashtag: 'Loft' }, clock = { hashtag: 'Hall', tracked: { live: [1] } };
  const first = taskRow(loft), mark = /data-v="(\d+)"/.exec(first)[1]; taskRow(loft); assert.strictEqual(made, 1); rows$.brief = new Map(); assert.strictEqual(taskRow(loft), '<li data-key="t/Loft" data-v="' + mark + '"></li>'); assert.strictEqual(rows$.brief.get('t/Loft')(), first); assert.strictEqual(made, 1);
  tk.sel.add('Loft'); assert.ok(!taskRow(loft).includes('data-v="' + mark + '"'), 'chosen, it is another row'); tk.sel.clear(); taskRow(clock); rows$.brief.get('t/Hall')(); rows$.brief.get('t/Hall')(); assert.strictEqual(made, 3, 'one with a clock running says the time it has as it comes'); rows$.brief = null; rows$.for = 'another list'; taskRow(loft); assert.strictEqual(made, 4);
});
test('over the spaces beside them stands the button that makes a new one, for whoever may start one', () => { const of = may => /<h2><a href="spaces">[^]*?<\/div>/.exec(list([], {}, may))[0]; assert.match(of('MayStartSpaces'), /<button[^>]* data-twsnew /); assert.doesNotMatch(of(''), /<button/); });
test('the page is drawn again around the tree, which stays with whatever is held or open in it', () => { const keep = part(page, '  function sideKeep() {', '\n  }\n'); assert.ok(keep.includes('ul.replaceWith(had)') && keep.indexOf('ul.replaceWith(had)') < keep.indexOf('spacesDraw()') && keep.includes('scrollTop = s.top')); });
(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } }
  console.log(process.exitCode ? 'the spaces beside the tasks: some tests failed' : 'the spaces beside the tasks: ' + n + ' tests passed'); })();
