// The week and the day of the Calendar (apps/44349.page.js): what has a start and an end is one block over its hours, and what is at the same time stands side by side. Run: node apps/44349.week.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), page = fs.readFileSync(path.join(__dirname, '44349.page.js'), 'utf8');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const from = page.indexOf('  function calBoxes('), boxes = new Function(page.slice(from, page.indexOf('\n  }\n', from) + 4) + ' return calBoxes;')();
const at = (name, time, until, more = {}) => ({ name, time, until, kind: 'task', ...more }), draw = (list, first = 7) => boxes(list, first, x => x.kind).map(b => ({ names: b.items.map(x => x.name).join(' '), hour: b.hour, rows: [b.a, b.z], lane: b.lane + '/' + b.of + (b.wide > 1 ? ' wide ' + b.wide : '') }));

test('a block begins and ends at its own quarter of an hour; one of a few minutes is two rows high, so that its name can be read', () => {
  assert.deepStrictEqual(draw([at('Clean', '11:00', '16:00')]), [{ names: 'Clean', hour: undefined, rows: [16, 36], lane: '0/1' }]); assert.deepStrictEqual(draw([at('Late', '15:30', '18:15')])[0].rows, [34, 45]); assert.deepStrictEqual(draw([at('Keys', '08:45', '08:50')])[0].rows, [6, 8]);
  assert.deepStrictEqual(draw([at('Last', '23:50', '24:00')])[0].rows, [66, 68], 'the last one stays on the page');
});
test('what is before the hour the day starts at stands in its first rows', () => { assert.deepStrictEqual(draw([at('Early', '05:00', '06:30')])[0].rows, [0, 2]); assert.deepStrictEqual(draw([at('Into', '06:15', '08:00')])[0].rows, [0, 4]); assert.deepStrictEqual(draw([at('Call', '05:30')])[0], { names: 'Call', hour: 7, rows: [0, 4], lane: '0/1' }); assert.deepStrictEqual(draw([at('Early', '05:00', '06:30')], 0)[0].rows, [20, 26]); });
test('tasks of the very same hours share one block, and an event of those hours has one of its own', () => {
  assert.deepStrictEqual(draw([at('A', '11:00', '16:00'), at('B', '11:00', '16:00'), at('Lunch', '11:00', '16:00', { kind: 'ev' }), at('C', '11:00', '16:00')]).map(b => [b.names, b.lane]), [['A B C', '0/2'], ['Lunch', '1/2']]);
  const night = (name, starts) => at(name, '00:00', '08:00', { starts, ends: '2026-12-31 08:00' }); assert.strictEqual(draw([night('A', '2026-12-30 22:00'), night('B', '2026-12-30 23:00')]).length, 2, 'two that only end alike are two');
});
test('what is at the same time stands side by side, each as wide as there is room, and nothing else is made narrow by it', () => {
  const day = draw([at('Tub', '09:00', '13:00'), at('Clean', '11:00', '16:00'), at('Report', '12:00'), at('Pay', '12:30'), at('City', '15:00'), at('Late', '15:30', '18:00'), at('Plants', '20:00')]), of = name => day.find(b => b.names.includes(name));
  assert.deepStrictEqual(['Tub', 'Clean', 'Report', 'City', 'Late', 'Plants'].map(n => of(n).lane), ['0/3', '1/3', '2/3', '0/3', '2/3', '0/1']); assert.strictEqual(of('Report').names, 'Report Pay', 'what has one hour alone stands in the box of that hour, with the others of it');
  assert.deepStrictEqual(draw([at('A', '09:00', '12:00'), at('B', '09:00', '10:00'), at('C', '09:00', '09:30'), at('D', '11:00', '12:00')]).map(b => [b.names, b.lane]), [['A', '0/3'], ['B', '1/3'], ['C', '2/3'], ['D', '1/3 wide 2']]);
  for (const b of day) for (const o of day) if (b !== o && b.rows[0] < o.rows[1] && o.rows[0] < b.rows[1]) assert.notStrictEqual(b.lane.split('/')[0], o.lane.split('/')[0], b.names + ' lies over ' + o.names);
});
test('what has no hour is in none of them', () => assert.deepStrictEqual(draw([at('Whole day', '')]), []));
/* On a phone: a grid of 570px under heads of 26, whose 13 hours share what the row of what has no hour leaves them. What a cell holds and a block measures is made up; what is shown of it is calFit's to say */
const fit = (whole, hours = [], blocks = []) => {
  const vars = {}, style = o => ({ setProperty: (k, v) => { o[k] = v; } }), begin = page.indexOf('  function calFit()'), list = x => Object.assign(x, { item: i => x[i] });
  const hour = () => (570 - 26 - parseInt(vars['--whole'] || 0, 10)) / 13, cell = (n, day) => { const c = { its: {}, chips: list(Array.from({ length: n }, () => ({ hidden: false }))), more: { hidden: true, setAttribute() {} }, matches: () => day, querySelector: () => c.more, getElementsByClassName: () => c.chips, get clientHeight() { return Math.floor(day ? parseInt(vars['--whole'], 10) : hour()) - 1; } }; c.style = style(c.its); return c; };
  const cells = [...whole.map(n => cell(n, true)), ...hours.map(n => cell(n, false))], boxes = blocks.map(([w, h]) => { const b = { its: {}, offsetWidth: w, offsetHeight: h, on: new Set(), classList: { toggle: (k, on) => (on ? b.on.add(k) : b.on.delete(k)) } }; b.style = style(b.its); return b; });
  const grid = { style: style(vars), clientHeight: 570, firstElementChild: { offsetHeight: 26 }, getBoundingClientRect: () => ({ top: 184 }), querySelector: () => ({}), getElementsByClassName: k => (k === 'ctcell' ? cells : boxes) };
  new Function('document', 'scrollY', 'getComputedStyle', 'n', 'Tx', page.slice(begin, page.indexOf('\n  }\n', begin) + 4) + ' calFit();')({ querySelector: q => (q === '.cfit' ? grid : null) }, 0, () => ({ lineHeight: '11px' }), String, (h, t, v) => t.replace('{}', v));
  return { from: vars['--from'], whole: parseInt(vars['--whole'], 10), cells: cells.map(c => [c.its['--l'], c.chips.filter(x => !x.hidden).length, c.more.hidden ? '' : c.more.textContent].join(' ').trim()), blocks: boxes.map(b => [...b.on].sort().join(' ') + ' ' + b.its['--l']) };
};
test('on a phone the row of what has no hour is as high as its fullest day needs, up to two fifths of the week, or more where few things have an hour', () => {
  assert.deepStrictEqual([fit([0, 1], [1]).whole, fit([0, 3], [1]).whole, fit([38, 15, 5], [1, 1], [[48, 195], [48, 39]]).whole, fit([38, 15, 5], [1]).whole, fit([38]).whole, fit([0], [1]).whole], [38, 106, 218, 299, 381, 16]); assert.strictEqual(fit([1]).from, '184px', 'the week begins where the page leaves off');
});
test('a title has as many lines as there is room for, two at the least on a day; what does not fit is counted', () => {
  assert.deepStrictEqual(fit([38, 15, 5, 1], [1, 1, 1, 1]).cells.slice(0, 4), ['2 8 +30', '2 8 +7', '3 5', '4 1']); assert.deepStrictEqual(fit([38, 15, 5], [1]).cells.slice(0, 3), ['2 12 +26', '2 12 +3', '4 5']); assert.deepStrictEqual(fit([1], [1, 2, 3, 9]).cells, ['3 1', '3 1', '1 2', '1 3', '1 2 +7']);
});
test('what is higher than wide is written downwards, and what is too narrow for its hours leaves them out', () => assert.deepStrictEqual(fit([0], [], [[48, 195], [23, 150], [48, 39], [23, 20]]).blocks.map(b => b.replace(/ \d+$/, '').trim()), ['cup', 'cthin cup', '', 'cthin']));
console.log(process.exitCode ? 'the week of the calendar: some tests failed' : 'the week of the calendar: ' + passed + ' tests passed');
