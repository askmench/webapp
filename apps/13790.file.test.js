// Tests for a table taken along as a file of a spreadsheet (apps/13790.page.file.js): what a cell is once it is there, how a table of the page is read, and that the file opens again with what was put in it.
// What Mench is: https://mench.com/about. Run: node apps/13790.file.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const K = require('./7694820.browser.js'), lib = require('./7663199.browser.js');      // (Knowledge reads such files)
let passed = 0, all = Promise.resolve(); const test = (what, fn) => { all = all.then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; }); };
const src = fs.readFileSync(path.join(__dirname, '13790.page.file.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), low = s => String(s || '').toLowerCase();
const { sfValue } = new Function(cut('  const SF_SIGNS = ', '  // the words of a cell') + ' return { sfValue };')(), sfTable = new Function('sfWords', 'sfValue', cut('  function sfTable(', '  // the rest of a list') + ' return sfTable;')(c => c.says, sfValue);
const book = plain => new Function('esc', 'low', 'SITE', 'CompressionStream', cut('  const sfText = ', '  // such a file is a .zip') + src.slice(src.indexOf('  // such a file is a .zip')) + ' return sfBook;')(esc, low, { name: 'MENCH' }, plain ? undefined : CompressionStream);

test('an amount, a share and a number are what they are, and a code, a phone number or an unfinished number stays words', () => {
  assert.deepStrictEqual(['1,234', 'CA$1,204.50', '-$12', 'CAD 1,200', '73%', '−5.5%', '4.87', '0'].map(sfValue), [1234, { v: 1204.5, cur: 'CA$' }, { v: -12, cur: '$' }, { v: 1200, cur: 'CAD' }, { v: 0.73, share: 1 }, { v: -0.055, share: 1 }, 4.87, 0]);
  for (const s of ['0012', '6045551234', '+1 604 555 0199', '12 nights', '1,23', '1.2.3', 'HM12345', '$', '=1+1', '']) assert.strictEqual(sfValue(s), s, s);
});
test('the file opens again with what was put in it, packed or not, each table a tab of its own name', async () => {
  const sheets = [{ name: 'Reservations [all]', cols: ['Guest', 'Check-in', 'Total', 'Share', 'Notes'], rows: [['=SUM(A1)', { day: '2027-01-14' }, { v: 1204.5, cur: 'CAD' }, { v: 0.735, share: 1 }, 'two\nlines & <more>'], ['Ana “Ö”', { day: '' }, { v: null, cur: 'USD' }, 3, ['a', '', 'b']]] }, { name: 'Reservations [all]', cols: ['Home'], rows: [['Loft']] }];
  for (const plain of [false, true]) {
    const b = await book(plain)(sheets), r = await K.tables(new File([b], 'x.xlsx'), lib); assert.deepStrictEqual(r.sheets.map(s => s.name), ['Reservations all', 'Reservations all 2']);
    const [one, two] = r.sheets.map(s => s.rows); assert.deepStrictEqual(one[0], sheets[0].cols); assert.strictEqual(one[1][0], '=SUM(A1)', 'words, and no formula'); assert.match(one[1][1], /2027/); assert.match(String(one[1][2]), /1,?204\.5/); assert.strictEqual(one[1][4].replace(/\s+/g, ' '), 'two lines & <more>'); assert.strictEqual(one[2][0], 'Ana “Ö”'); assert.strictEqual(one[2][4], 'a, b'); assert.deepStrictEqual(two, [['Home'], ['Loft']]);
  }
});
test('a table of the page is read by what stands over its columns: one with nothing in it is left out, and so is a line that only parts the table', async () => {
  const cell = (says, colSpan = 1, rowSpan = 1) => ({ says, colSpan, rowSpan }), t = { caption: null, closest: s => (s === 'table' ? t : null), querySelector: () => null, previousElementSibling: { tagName: 'H2', textContent: ' Team  pay ' } }, row = (...cells) => ({ cells, hidden: false, closest: () => t });
  const heads = [row(cell('Person', 1, 2), cell('December', 2), cell('', 1, 2)), row(cell('Hours'), cell('Pay'))]; t.rows = [...heads, row(cell('Ana'), cell('1,204'), cell('$30'), cell('')), row(cell('Up to here', 4)), row(cell('Ben'), cell('8'), cell('–'), cell(''))]; t.tHead = { rows: heads };
  const got = sfTable(t); assert.strictEqual(got.name, 'Team pay'); assert.strictEqual(got.n, 2); assert.deepStrictEqual(got.cols.map(c => c[0]), ['Person', 'December Hours', 'December Pay']);
  assert.deepStrictEqual((await got.rows()).map(l => got.cols.map(c => c[1](l))), [['Ana', 1204, { v: 30, cur: '$' }], ['Ben', 8, '–']]);
});
all.then(() => console.log(process.exitCode ? 'a table as a spreadsheet: some tests failed' : 'a table as a spreadsheet: ' + passed + ' tests passed'));
