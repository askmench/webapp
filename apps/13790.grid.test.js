// Tests for what the grid of a sheet works out by itself (apps/13790.page.grid.js): the form its columns hold, what goes to a spreadsheet and comes back, where what was copied goes, and how an open sheet takes what is new on Mench.
// What Mench is: https://mench.com/about. Run: node apps/13790.grid.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0, all = Promise.resolve(); const test = (what, fn) => { all = all.then(fn).then(() => { passed++; }, e => { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; }); };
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

/* ---- an open sheet follows Mench: a grid of three columns and three lines, with what it draws written down (`drew`) ---- */
const col = (k, more = {}) => ({ p: '', k, ...more }), row = (id, c, more = {}) => ({ id, c, ...more });
function open({ ask = () => null, dialog = false } = {}) {
  let clock = 1000; const drew = [], data = { at: 'm1', rows: [row(1, { a: 'x', b: 1 }), row(2, { a: 'y' }, { w: 'waits' }), row(3, { a: 'z' })] }, state = { cols: ['a', 'b', 'c'].map(k => col(k)), busy: false, wrote: 0, took: 0, dialog }, cls = [];
  const on = { all: () => state.cols, rows: () => data.rows.filter(r => r.c.a !== 'hidden'), cols: () => state.cols.map((c, i) => i).filter(i => !state.cols[i].out), id: r => r.id, live: { held: () => data, line: x => x, id: r => r.id, url: at => '/sheet?since=' + at, cols: over => over.cols, over: x => { state.title = x.title; state.cols = x.cols; }, says: (r, c) => JSON.stringify(r.c[c.k]), busy: () => state.busy, wrote: () => state.wrote, took: () => { state.took++; } } };
  const gr = { on, all: state.cols, rows: [...data.rows], cols: [0, 1, 2], line: new Map(data.rows.map((r, y) => [r.id, y])), sort: -1, turn: 0, late: false, seen: { y0: 0, y1: 9 }, open: null, bar: null, drag: null }, box = { scrollTop: 0 };
  const does = { grDraw: () => { drew.push('all'); gr.all = on.all(); gr.rows = on.rows(); gr.cols = on.cols(); gr.line = new Map(gr.rows.map((r, y) => [r.id, y])); }, grHeads: () => drew.push('heads'), grBody: force => drew.push(force ? 'lines' : 'moved'), grSel: () => {}, grEcho: () => {}, grSpot: (y, i) => ({ classList: { add: c => cls.push([gr.rows[y].id, gr.all[i].k]) } }) };
  const names = ['gr', 'document', '$', 'GR', 'grKey', 'grHere', ...Object.keys(does), 'ask', 'render', 'Date', 'setTimeout'], made = new Function(...names, cut('  const grRest = ', '  // the lines in the order of the column they are sorted by') + ' return { grNews, grFollow };')(gr, { hidden: false, querySelector: () => (state.dialog ? {} : null) }, () => box, { high: () => 30 }, c => c.p + c.k, () => !state.left, ...Object.values(does), ask, () => drew.push('page'), { now: () => clock }, (f, ms) => { clock += ms; setImmediate(f); });
  return { ...made, gr, data, state, drew, cls, box, pass: ms => { clock += ms; } };
}
test('a line that says something else is put where it stands, the same line as before, and only what it says anew shines', () => {
  const s = open(), line = s.data.rows[1]; assert.strictEqual(s.grNews({ ok: true, at: 'm2', since: 'm1', rows: [row(2, { a: 'new', b: 1 })] }), true); assert.strictEqual(s.data.rows[1], line, 'whatever points at it goes on doing so'); assert.deepStrictEqual(line, row(2, { a: 'new', b: 1 }), 'and what it says no more is gone');
  assert.deepStrictEqual([s.data.at, s.drew, s.cls, s.state.took], ['m2', ['heads', 'lines'], [[2, 'a'], [2, 'b']], 1]);
});
test('lines that come and go are drawn with the whole sheet, in the order Mench has them in, and what was in sight stays there', () => {
  const s = open(); s.box.scrollTop = 65; assert.strictEqual(s.grNews({ at: 'm2', since: 'm1', rows: [row(9, { a: 'first' })], gone: [1], order: [9, 8, 2, 3] }), true); assert.deepStrictEqual([s.gr.rows.map(r => r.id), s.drew, s.box.scrollTop], [[9, 2, 3], ['all'], 65]); assert.deepStrictEqual(s.cls, [[9, 'a'], [9, 'b'], [9, 'c']]);
  const t = open(); t.box.scrollTop = 65; t.grNews({ at: 'm2', since: 'm1', rows: [row(9, { a: 'first' })], order: [9, 1, 2, 3] }); assert.deepStrictEqual([t.box.scrollTop, t.drew], [95, ['all', 'moved']], 'one more line stands over them');
});
test('a cell in hand is left alone: what is beside it comes, what needs the sheet drawn anew waits to be drawn, and where that very cell, its line or its column is another nothing is taken', () => {
  const s = open(), hand = s.gr.open = { r: s.data.rows[1], i: 0 }; assert.strictEqual(s.grNews({ at: 'm2', since: 'm1', rows: [row(1, { a: 'other' }), row(2, { a: 'y', c: 5 })] }), true); assert.deepStrictEqual([s.data.rows[0].c.a, s.data.rows[1].c.c, s.gr.late], ['other', 5, false]);
  assert.strictEqual(s.grNews({ at: 'm3', since: 'm2', rows: [row(9, { a: 'n' })], order: [9, 1, 2, 3] }), true); assert.deepStrictEqual([s.gr.late, s.drew.includes('all'), s.gr.rows.length, s.data.rows.length], [true, false, 3, 4]);
  for (const no of [{ rows: [row(2, { a: 'theirs' })] }, { gone: [2], order: [9, 1, 3] }, { head: { cols: [col('b'), col('c')] } }]) { assert.strictEqual(s.grNews({ at: 'm4', since: 'm3', ...no }), false); assert.deepStrictEqual([s.data.at, hand.r.c.a, s.data.rows.length], ['m3', 'y', 4]); }
  const t = open({ dialog: true }); assert.deepStrictEqual([t.grNews({ at: 'm2', since: 'm1', rows: [row(1, { a: 'other' })] }), t.data.rows[0].c.a], [false, 'x'], 'nor under a window');
});
test('columns that have other places among all of them stand where they stood, and so do the one it is sorted by and the one in hand', () => {
  const s = open(); s.gr.sort = 1; s.gr.open = { r: s.data.rows[0], i: 2 }; s.state.cols.forEach(c => { c.n = 1; }); const on = s.gr.on, shown = ['a', 'b', 'c']; on.cols = () => shown.map(k => on.all().findIndex(c => c.k === k)).filter(i => i >= 0);
  assert.strictEqual(s.grNews({ at: 'm2', since: 'm1', rows: [], head: { cols: [col('c'), col('a'), col('b')] } }), true); assert.deepStrictEqual([s.gr.cols, s.gr.sort, s.gr.open.i, s.gr.late, s.drew], [[1, 2, 0], 2, 0, false, ['heads', 'lines']]);
  s.gr.open = null; shown.push('d'); s.grNews({ at: 'm3', since: 'm2', rows: [row(1, { a: 'x', b: 1, d: 7 })], head: { cols: [col('c'), col('d'), col('a'), col('b')] } }); assert.deepStrictEqual([s.gr.cols, s.gr.sort, s.drew.slice(2)], [[2, 3, 0, 1], 3, ['all']]); assert.ok(s.cls.some(([id, k]) => id === 1 && k === 'd'));
});
test('the whole sheet, where the server does not know the mark, is taken as what is new: a line that is not in it is gone', () => {
  const s = open(); s.grNews({ ok: true, at: 'm7', title: 'Join', cols: [col('a'), col('b'), col('c')], rows: [row(3, { a: 'z' }), row(2, { a: 'y' }, { w: 'waits' })] }); assert.deepStrictEqual([s.data.rows.map(r => r.id), s.cls, s.state.title, s.data.at], [[3, 2], [], 'Join', 'm7']);
});
test('an open sheet asks with its mark, again and again, and an answer that may not know of what was written here meanwhile is asked for anew', async () => {
  const asked = [], says = [], s = open({ ask: async url => { asked.push(url.split('=')[1]); return says.shift()(); } }), two = { at: 'm2', since: 'm1', rows: [row(2, { a: 'new' })] };
  says.push(() => ({ at: 'm1', since: 'm1', same: true }), () => { s.pass(50); s.state.wrote = 1e9; setImmediate(() => { s.state.wrote = 0; }); return two; }, () => null, () => two, () => { s.state.left = true; return null; }); await s.grFollow();
  assert.deepStrictEqual([asked, s.data.rows[1].c.a, s.drew], [['m1', 'm1', 'm1', 'm1', 'm2'], 'new', ['heads', 'lines']]); const t = open({ ask: async () => { t.state.left = true; return { locked: true }; } }); await t.grFollow(); const u = open({ ask: async () => ({ locked: true }) }); await u.grFollow(); assert.deepStrictEqual([t.drew, u.drew], [[], ['page']], 'one that is theirs no more leaves the screen');
});
all.then(() => console.log('The grid of a sheet: ' + passed + ' tests passed'));
