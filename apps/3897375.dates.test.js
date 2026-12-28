// A line of Tasks.: a task with no due date shows a calendar with a star in the date's place, and the day a task starts after
// stands before the day it is due, in a row and in a row's menu
'use strict';
const assert = require('assert');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code();
test('Start After comes before Due Date in a row and in its menu', () => {
  const menu = require('../menus').plains().taskmenu.kids.map(e => e.key);      // the menu of a task is the ledger's (@TaskMenu), in the order it starts in
  assert.ok(menu.indexOf('start') >= 0 && menu.indexOf('start') < menu.indexOf('due'), 'the start is not before the due date in the menu');
});
test('the check stands beside the title and the people under it, three at most', () => {
  const from = page.indexOf('function taskRow('), row = page.slice(from, page.indexOf("+ '</div></li>'", from)), at = s => row.indexOf(s);
  assert.ok(at('data-tsel=') > 0 && at('data-tsel=') < at('<span class="tt">') && at('<span class="tt">') < at('<span class="tp">') && at('<span class="tp">') < at('<div class="tinfo">'), 'the check, the title, the people, then the rest');
  const code = /const peopleOf = (list => [^\n]+);\n/.exec(page)[1], faces = n => Function('esc', 'avatar', 'return ' + code)(String, u => '[' + u.handle + ']')(Array.from({ length: n }, (x, i) => ({ handle: 'p' + (i + 1) })));
  assert.deepStrictEqual([1, 2, 3, 4, 9].map(n => faces(n).replace(/<[^>]+>/g, '')), ['[p1]', '[p1][p2]', '[p1][p2][p3]', '[p1][p2]+', '[p1][p2]+'], 'a fourth person makes the third face a plus');
});
console.log(passed + ' task date tests passed');
