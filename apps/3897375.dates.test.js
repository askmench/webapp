// A line of Tasks. (Shervin, 9 December): a task with no due date shows a calendar with a star in the date's place, and the day a task
// starts after stands before the day it is due, in a row and in a row's menu
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code(), css = fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8');
test('an empty due date is the calendar with a star, a button that opens the calendar', () => {
  assert.ok(/const blank = what === 'due' \? \(icon\('calendar-star'\)/.test(page), 'the empty due date is not the calendar with a star');
  assert.ok(/\.trow:not\(\.fin\):not\(\.off\) > \.tinfo > span\.td > \.tcell\.f-due\.none \{ display: inline-flex; opacity: 1;/.test(css), 'the button is hidden until hovered');
});
test('the icon is drawn by the site and is a user on the ledger', () => {
  global.window = {}; require('../web/icons.js');
  assert.ok(Array.isArray(window.MENCH_ICONS['calendar-star']), 'the icon kit has no calendar-star');
  const r = require('../registry');
  assert.ok(r.ICONS.some(i => i[0] === 'calendar-star'), 'the icon has no user on the ledger');
  assert.strictEqual(r.iconHandle('calendar-star'), 'IconCalendarStar');
});
test('Start After comes before Due Date in a row and in its menu', () => {
  const row = page.slice(page.indexOf("+ '<div class=\"tinfo\">'"), page.indexOf("+ '</div></li>'"));
  assert.ok(row.indexOf('<span class="tsa"') > 0 && row.indexOf('<span class="tsa"') < row.indexOf('<span class="td"'), 'the start is not before the due date in a row');
  const menu = require('../menus').plains().taskmenu.kids.map(e => e.key);      // the menu of a task is the ledger's (@TaskMenu), in the order it starts in
  assert.ok(menu.indexOf('start') >= 0 && menu.indexOf('start') < menu.indexOf('due'), 'the start is not before the due date in the menu');
  assert.ok(page.includes("menuChoices('TaskMenu')"), 'the menu of a task is not drawn from the ledger');
});
// (Shervin, 22 December 2026, 2:13 pm)
test('the check stands beside the title and the people under it, three at most', () => {
  const row = page.slice(page.indexOf('function taskRow('), page.indexOf("+ '</div></li>'")), at = s => row.indexOf(s);
  assert.ok(at('data-tsel=') > 0 && at('data-tsel=') < at('<span class="tt">') && at('<span class="tt">') < at('<span class="tp">') && at('<span class="tp">') < at('<div class="tinfo">'), 'the check, the title, the people, then the rest');
  assert.ok(/\.tmain \.tlist \.trow \{[^}]*grid-template-areas: "c t m" "p i i"/.test(css), 'the check is not beside the title, with the people under it');
  const code = /const peopleOf = (list => [^\n]+);\n/.exec(page)[1], faces = n => Function('esc', 'avatar', 'return ' + code)(String, u => '[' + u.handle + ']')(Array.from({ length: n }, (x, i) => ({ handle: 'p' + (i + 1) })));
  assert.deepStrictEqual([1, 2, 3, 4, 9].map(n => faces(n).replace(/<[^>]+>/g, '')), ['[p1]', '[p1][p2]', '[p1][p2][p3]', '[p1][p2]+', '[p1][p2]+'], 'a fourth person makes the third face a plus');
});
console.log(passed + ' task date tests passed');
