// Tests for what the grid of a sheet works out by itself (apps/13790.page.grid.js): the form its columns hold, what goes to a spreadsheet and comes back, and where what was copied goes.
// What Mench is: https://mench.com/about. Run: node apps/13790.grid.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; } };
const src = fs.readFileSync(path.join(__dirname, '13790.page.grid.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const { grGrid, grCsv, grMath, grFit, grTiles } = new Function(cut('  function grFit(', '  /* Cells changed in one go') + cut('  const grMath = ', '\n') + cut('  const grCsv = ', ', grOut = ') + ';' + cut('  function grGrid(', '  const grClip = ') + ' return { grGrid, grCsv, grMath, grFit, grTiles };')();

test('a table goes into a spreadsheet and comes back as it was, with its line breaks, tabs and quotation marks', () => {
  const table = [['a', 'say "hi"', 'two\nlines'], ['', 'tab\there', '5']]; assert.deepStrictEqual(grGrid(table.map(l => l.map(grCsv).join('\t')).join('\n')), table); assert.deepStrictEqual(grGrid('1\t2\r\n3\t4\r\n'), [['1', '2'], ['3', '4']]);
});
test('a column of numbers is set, moved by an amount or by a part of each, and one that holds none stays as it is', () => {
  assert.deepStrictEqual([['90', '120'], ['90', '+10'], ['90', '-5'], ['90', '+10%'], ['5', '-20'], ['', '+10'], ['99.9', '−10%']].map(([v, by]) => grMath(v, by)), ['120', '100', '85', '99', '0', '', '89.91']);
});
test('what is typed or pasted is brought into the form its column holds, and what is none of that stays as it was written, for the server to say so', () => {
  const all = (is, list) => list.map(v => grFit(is, v));
  assert.deepStrictEqual(all('time', ['4 pm', '4:30 PM', '16:00', '11:00:00 a.m.', '12 am', '12pm', '9', 'late']), ['16:00', '16:30', '16:00', '11:00', '00:00', '12:00', '9', 'late']);
  assert.deepStrictEqual(all('number', ['$1,234.50', ' 90 ', '90%', 'CA$120.00', '-5', '119,50', 'ninety', '3 nights', '']), ['1234.5', '90', '90', '120', '-5', '119,50', 'ninety', '3 nights', '']);
  assert.deepStrictEqual(all('marks', ['TRUE', 'x', 'Yes', '✓', 'FALSE', '', 'no', 1, 0]), [1, 1, 1, 1, 0, 0, 0, 1, 0]); assert.deepStrictEqual(all('date', ['2027-01-31', 'Jan 5, 2027', 'soon']), ['2027-01-31', '2027-01-05', 'soon']); assert.strictEqual(grFit('words', ' two\r\nlines '), 'two\nlines');
});
test('one cell goes into all that are chosen, a block as often as it fits them, and else once from the first of them on', () => {
  const to = (h, w, H, W) => grTiles(h, w, H, W).map(t => t.join('')); assert.deepStrictEqual(to(1, 1, 3, 1), ['0000', '1000', '2000']); assert.deepStrictEqual(to(2, 1, 4, 1), ['0000', '1010', '2000', '3010']); assert.deepStrictEqual(to(2, 2, 1, 1), ['0000', '0101', '1010', '1111']); assert.deepStrictEqual(to(2, 1, 3, 2), ['0000', '0100', '1010', '1110']);
});
console.log('The grid of a sheet: ' + passed + ' tests passed');
