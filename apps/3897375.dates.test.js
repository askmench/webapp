// A line of Tasks: a task with no due date shows a calendar with a star in the date's place, and the day a task starts after
// stands before the day it is due. Only the day it is due is changed there; when it may start is changed in the task's window
'use strict';
const assert = require('assert');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code();
const cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a >= 0 && b > a, from + ' is not there'); return page.slice(a, b); };
test('in a row the start is only said, before the day it is due, which is what is changed there; in the window both are changed', () => {
  const same = String, cell = new Function('W', 'Tx', 'Hx', 'esc', 'icon', 'whenBoth', 'whenSays', 'whenOf', 'rowWhen', 'wsIcon', 'peopleOf', 'nobody', 'avatar', cut('const T_FIELD = {', '  // The box at the top keeps') + ' return fieldCell;')(same, (h, t) => t, (h, t) => t, same, x => '[' + x + ']', same, same, same, same, () => '', () => '', () => '', () => '');
  const t = { hashtag: 'Clean', start: '2026-12-31 11:00', due: '2026-12-31 16:00', set: true, dates: true }, pressed = html => /^<button type="button"[^>]* data-tfield="(\w+)"/.exec(html);
  assert.strictEqual(pressed(cell(t, 'start')), null); assert.ok(/^<span class="tcell f-start"><time datetime="2026-12-31 11:00"/.test(cell(t, 'start'))); assert.strictEqual(pressed(cell(t, 'due'))[1], 'due');
  assert.deepStrictEqual(['start', 'due'].map(k => pressed(cell(t, k, false, true))[1]), ['start', 'due']); 
  const has = { ...t, set: false }; assert.deepStrictEqual(['start', 'due', 'space', 'people'].map(k => !!pressed(cell({ ...has, space: { handle: 'Homes', name: 'Homes' }, people: [{ handle: 'Bo' }] }, k, false, true))), [false, true, false, false], 'whoever has it says when it is due, and nothing else of these');
  assert.deepStrictEqual([/data-ttake="Clean"/.test(cell({ ...has, people: [], pick: true }, 'people')), /<button/.test(cell({ ...has, people: [] }, 'people'))], [true, false], 'one that nobody has is taken with a press, by whoever may');
  const row = cut('function taskRow(', "+ '</div></li>'"), start = row.indexOf("fieldCell(t, 'start')"); assert.ok(start > 0 && start < row.indexOf("fieldCell(t, 'due'") && row.indexOf('(t.start ? ') < start && !row.includes("t.set ? '<span class=\"tsa\">'"), 'a row with no start says nothing of it');
  assert.ok(!require('./7748583').plains().taskmenu.kids.some(e => e.key === 'start') && require('./7748583').plains().taskmenu.kids.some(e => e.key === 'due'), 'nor does the menu of a row (@TaskMenu)');
});
test('what is searched for is only put out of sight, so all of the list is back as soon as the box is cleared, whatever was drawn meanwhile', () => {
  const li = says => ({ textContent: says, hidden: false }), group = (...rows) => { const n = { textContent: '' }; return { hidden: false, rows, n, querySelectorAll: () => rows, querySelector: q => q === 'h2 button span' ? n : null }; };
  const today = group(li('Fix the lock PENDING'), li('Order linen')), later = group(li('Lock the gate')), none = { hidden: true, innerHTML: '' }; let grouped = 0, narrowed = null;
  const document = { querySelector: () => none, querySelectorAll: () => [today, later], addEventListener: (k, f) => { on[k] = f; } }, on = {}, box = { id: 'tfind', value: '', closest: () => ({ classList: { add() {} } }) };
  new Function('document', 'massGroups', 'narrows', 'nothingFits', 'Hx', 'n', cut("let taskFind = '';", "  document.addEventListener('click', e => {\n    const b = e.target.closest('[data-tgroup]')"))(document, () => { grouped++; }, (view, on) => { narrowed = on.keys.q; }, (view, more) => more, (h, t, ...v) => t.replace('{}', v[0]), String);
  const type = v => { box.value = v; on.input({ target: box }); return [[today, later].map(g => g.rows.map(r => !r.hidden)), [today, later].map(g => !g.hidden), [today.n.textContent, later.n.textContent], !none.hidden]; };
  assert.deepStrictEqual(type('LOCK'), [[[true, false], [true]], [true, true], [1, 1], false]); assert.deepStrictEqual(type('lock  pend'), [[[true, false], [false]], [true, false], [1, 0], false]); assert.deepStrictEqual(type('zebra'), [[[false, false], [false]], [false, false], [0, 0], true]);
  assert.deepStrictEqual(type(' '), [[[true, true], [true]], [true, true], [2, 1], false]); assert.strictEqual(grouped, 4, 'and the check of each group follows'); type('zebra'); assert.match(none.innerHTML, /^3 /, 'how many are out of sight is said'); assert.strictEqual(narrowed.get(), 'zebra', 'and its address is told what is looked for');
  assert.ok(page.includes('const rows = list.map(taskRow); if (!rows.length)'), 'the list is drawn whole, whatever stands in the box'); assert.ok(/side\(\); taskSift\(\);/.test(page), 'and what does not hold it is put out of sight again');
});
test('the check stands beside the title and the people under it, three at most', () => {
  const from = page.indexOf('function taskRow('), row = page.slice(from, page.indexOf("+ '</div></li>'", from)), at = s => row.indexOf(s);
  assert.ok(at('data-tsel=') > 0 && at('data-tsel=') < at('<span class="tt">') && at('<span class="tt">') < at('<span class="tp">') && at('<span class="tp">') < at('<div class="tinfo">'), 'the check, the title, the people, then the rest');
  const code = /const peopleOf = (list => [^\n]+);\n/.exec(page)[1], faces = n => Function('esc', 'avatar', 'return ' + code)(String, u => '[' + u.handle + ']')(Array.from({ length: n }, (x, i) => ({ handle: 'p' + (i + 1) })));
  assert.deepStrictEqual([1, 2, 3, 4, 9].map(n => faces(n).replace(/<[^>]+>/g, '')), ['[p1]', '[p1][p2]', '[p1][p2][p3]', '[p1][p2]+', '[p1][p2]+'], 'a fourth person makes the third face a plus');
});
console.log(passed + ' task date tests passed');
