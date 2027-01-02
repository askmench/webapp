// A line of Tasks: a task with no due date shows a calendar with a star in the date's place, and the day a task starts after
// stands before the day it is due, or its hour in front of the other where they are one day. Only the day it is due is changed there, by whoever was given that; when it may start is changed in the task's window
'use strict';
const assert = require('assert');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code();
const cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a >= 0 && b > a, from + ' is not there'); return page.slice(a, b); };
const months = (k, m) => 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m - 1], dated = new Function('menuSay', 'Tx', cut('  const month3 = ', '  const byDue = ') + ' return { oneDay, rowSpan, rowWhen };')(months, (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()));
test('one that may begin and is due on the same day says that day once, with its hours from the one to the other', () => {
  const y = new Date().getFullYear(), says = (start, due) => { const t = { start: start && y + '-' + start, due: due && y + '-' + due }; return dated.oneDay(t) ? dated.rowSpan(t) : [t.start, t.due].filter(Boolean).map(dated.rowWhen).join(' and '); };
  assert.deepStrictEqual([says('12-15 11:00', '12-15 16:00'), says('12-15 11:30', '12-15 16:45'), says('12-15', '12-15 16:00'), says('12-15 09:00', '12-15'), says('12-15', '12-15')], ['Dec 15, 11a–4p', 'Dec 15, 11:30a–4:45p', 'Dec 15, 4p', 'Dec 15, from 9a', 'Dec 15']);
  assert.deepStrictEqual([says('12-15 11:00', '12-16 16:00'), says('12-15 18:00', '12-15 16:00'), says('', '12-15 16:00'), says('12-15 09:00', '')], ['Dec 15, 11a and Dec 16, 4p', 'Dec 15, 6p and Dec 15, 4p', 'Dec 15, 4p', 'Dec 15, 9a'], 'two days are two dates, as two hours that cannot be one span are');
});
test('in a row the start is only said, before the day it is due, which is what is changed there; in the window both are changed', () => {
  const same = String, cellFor = may => new Function('W', 'Tx', 'Hx', 'esc', 'icon', 'whenBoth', 'whenSays', 'whenOf', 'rowWhen', 'wsIcon', 'peopleOf', 'nobody', 'avatar', 'given', 'oneDay', 'rowSpan', cut('const T_FIELD = {', '  // The box at the top keeps') + ' return fieldCell;')(same, (h, t) => t, (h, t) => t, same, x => '[' + x + ']', same, same, same, same, () => '', () => '', () => '', () => '', () => may, dated.oneDay, dated.rowSpan), cell = cellFor(true);
  const t = { hashtag: 'Clean', start: '2026-12-31 11:00', due: '2026-12-31 16:00', set: true, dates: true }, pressed = html => /^<button type="button"[^>]* data-tfield="(\w+)"/.exec(html);
  assert.strictEqual(pressed(cell(t, 'start')), null); assert.ok(/^<span class="tcell f-start"><time datetime="2026-12-31 11:00"/.test(cell(t, 'start'))); assert.strictEqual(pressed(cell(t, 'due'))[1], 'due');
  assert.deepStrictEqual(['start', 'due'].map(k => pressed(cell(t, k, false, true))[1]), ['start', 'due']); 
  assert.deepStrictEqual([pressed(cellFor(false)(t, 'due')), /data-tfield="due"/.test(cellFor(false)(t, 'due', false, true)), pressed(cellFor(true)({ ...t, dates: false }, 'due'))], [null, true, null], 'whoever was not given that opens the task with a press there, and changes the day in it');
  const has = { ...t, set: false }; assert.deepStrictEqual(['start', 'due', 'space', 'people'].map(k => !!pressed(cell({ ...has, space: { handle: 'Homes', name: 'Homes' }, people: [{ handle: 'Bo' }] }, k, false, true))), [false, true, false, false], 'whoever has it says when it is due, and nothing else of these');
  assert.deepStrictEqual([/data-ttake="Clean"/.test(cell({ ...has, people: [], pick: true }, 'people')), /<button/.test(cell({ ...has, people: [] }, 'people'))], [true, false], 'one that nobody has is taken with a press, by whoever may');
  const row = cut('function taskRow(', "+ '</div></li>'"), start = row.indexOf("fieldCell(t, 'start')"); assert.ok(start > 0 && start < row.indexOf("fieldCell(t, 'due'") && row.indexOf('(t.start && !oneDay(t) ? ') < start && !row.includes("t.set ? '<span class=\"tsa\">'"), 'a row with no start says nothing of it');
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
  assert.ok(page.includes('const rows = list.map(taskRow); if (!rows.length)'), 'the list is drawn whole, whatever stands in the box'); assert.ok(/if \(taskFind\.trim\(\)\) taskSift\(\);/.test(require('fs').readFileSync(require('path').join(__dirname, '3897375.page.atonce.js'), 'utf8')), 'and what does not hold it is put out of sight again');
});
test('the check stands alone at the left, and the people under the title, three at most; the check of a group stands behind its name', () => {
  const css = require('../pageparts').styles(), group = cut('    const section = (key, label, list) => {', '    const at$ = '); assert.ok(/\.tmain \.tlist \.trow \{ grid-template-columns: var\(--tc, 36px\) auto minmax\(0, 1fr\) 30px; grid-template-areas: "c t t m" "c p i i";/.test(css) && group.indexOf('data-tgroup=') > 0 && group.indexOf('data-tgroup=') < group.indexOf('data-tgsel='));
  const from = page.indexOf('function taskRow('), row = page.slice(from, page.indexOf("+ '</div></li>'", from)), at = s => row.indexOf(s);
  assert.ok(at('data-tsel=') > 0 && at('data-tsel=') < at('<span class="tt">') && at('<span class="tt">') < at('<span class="tp">') && at('<span class="tp">') < at('<div class="tinfo">'), 'the check, the title, the people, then the rest');
  const code = /const peopleOf = (\(list, seen = ''\) => [^\n]+);\n/.exec(page)[1], faces = n => Function('esc', 'avatar', 'return ' + code)(String, u => '[' + u.handle + ']')(Array.from({ length: n }, (x, i) => ({ handle: 'p' + (i + 1) })));
  assert.deepStrictEqual([1, 2, 3, 4, 9].map(n => faces(n).replace(/<[^>]+>/g, '')), ['[p1]', '[p1][p2]', '[p1][p2][p3]', '[p1][p2]+', '[p1][p2]+'], 'a fourth person makes the third face a plus');
});
test('left of the titles stand the checks of the tasks and nothing else: all the rest of the list begins where a title does', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '3897375.css'), 'utf8').replace(/\/\*[^]*?\*\//g, ''), at = Number(/\.tmain \{ --at: (\d+)px;/.exec(css)[1]), row = /\.tmain \.trow \{[^}]*column-gap: (\d+)px;[^}]*padding: \d+px \d+px \d+px (\d+)px; \}/.exec(css);
  // (how far in a title begins: the edge of the line, the column of its check, and what parts the two)
  assert.deepStrictEqual([...css.matchAll(/\.tmain \.tlist \.trow \{ grid-template-columns: var\(--tc, (\d+)px\) [^;]*; grid-template-areas: "(\w) (\w)/g)].map(m => [Number(row[2]) + Number(m[1]) + Number(row[1]), m[2], m[3]]), [[at, 'c', 't'], [at, 'c', 't']], 'a title stands right behind its check, on two lines and on one');
  for (const one of ['.tmain .tfind, .tmain .nofit {', '.tmain > .hint.pad {', '.twshead { display: flex;', '.tnow {', '.tgroup h2 button {', '.tfindrow { display: flex;', '.twshead { padding:']) assert.ok(css.includes(one) && css.slice(css.indexOf(one)).split('}')[0].includes('var(--at)'), one + ' begins elsewhere');
  const group = cut('    const section = (key, label, list) => {', '    const at$ = '), day = group.indexOf('<b>'); assert.ok(day > 0 && day < group.indexOf("icon('chevron-down')"), 'the arrow of a day stands behind its name, which is in line with the titles');
});
console.log(passed + ' task date tests passed');
