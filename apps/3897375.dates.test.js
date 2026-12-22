// Tasks (Shervin, 9 December): a task with no due date shows a calendar with a star in the date's place, and the day a task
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
console.log(passed + ' task date tests passed');
