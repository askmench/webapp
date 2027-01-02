// node apps/3904406.lays.test.js: a number the nightly check of the code moves onto Mench, as it is laid in the tray and for the tests
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), test = require('node:test'), vm = require('vm');
const make = require('./3904406.lays'), { laysIn } = make, { apply } = require('./3904406.coding');
require('../skills').stub();

// a Mench that holds these entities, with the lists of numbers: [id, handle, what it was born with, name, description, the place of the last that stands there]
const LISTS = [[101, 'AppLimits', 'applimits', 'App Limits', 'How much an app shows or takes.', 40], [102, 'RoomsOfTheServer', 'serverlimits', 'Server Limits', 'What the server takes on at once.', 7]];
function mench(held = ['LinesOfADay']) {
  const q = async (sql, args) => /FROM mench\.active_links l .*max\(l\.num\)|max\(l\.num\) AS last/.test(sql) ? LISTS.map(l => ({ list: String(l[0]), last: String(l[5]) })) : /u\.bio/.test(sql) ? LISTS.map(l => ({ id: String(l[0]), handle: l[1], born: l[2], name: l[3], bio: l[4] }))
    : /FROM mench\.active_entities u WHERE lower\(u\.handle\)/.test(sql) ? (held.some(h => h.toLowerCase() === args[0]) ? [{ id: 9 }] : []) : [];
  return make({ q, born: { BORN: () => 'born', idsOf: async () => ({ numbersthatdecide: 77 }), idOf: async (_, h) => (held.includes('was ' + h) ? 8 : 0) } });
}
const ROWS = { handle: 'RowsShownOfAPool', name: 'Rows Shown of a Pool', about: 'How many guests nobody has yet an intent for stand here before the rest wait behind one press.', list: 'AppLimits', much: '40' };
const TRAY = "'use strict';\nconst ID = { X: 1 };\nmodule.exports = {\n  /** @type {any[]} */ entities: [\n    { handle: 'RowsOfSomething', name: 'Rows', under: [['AppLimits', 43, '8']], bio: 'How many.' },\n  ],\n  links: [] };\n", TESTS = '{\n  "RowsOfSomething": 8,\n  "Several": [1, 2]\n}\n';
const files = (words = "const MAY = require('../numbers')({ rows: 'RowsShownOfAPool' });") => new Map([['tray.js', TRAY], ['numbers.test.json', TESTS], ['apps/1.js', words]]);
const trayOf = words => { const m = { exports: /** @type {any} */ ({}) }; vm.runInNewContext(words, { module: m, require: () => ({}) }); return m.exports; };

test('what an answer would lay is read as it says it, and an amount that is no number is none', () => {
  assert.deepStrictEqual(laysIn({ lays: [{ handle: '@RowsShownOfAPool', name: ' Rows  Shown ', about: 'How many\nrows.', list: '@AppLimits', value: 40 }, 'x', null, { handle: 'B', value: 'about 9' }, { handle: 'C', value: '10, 100, 1000' }, { handle: 'D', value: '0.8' }] }),
    [{ handle: 'RowsShownOfAPool', name: 'Rows Shown', about: 'How many rows.', list: 'AppLimits', much: '40' }, { handle: 'B', name: '', about: '', list: '', much: '' }, { handle: 'C', name: '', about: '', list: '', much: '10, 100, 1000' }, { handle: 'D', name: '', about: '', list: '', much: '0.8' }]);
  assert.deepStrictEqual(laysIn({}), []);
});

test('the lists a number can stand in are those of Mench, each by the handle it was born with where it has another today', async () => {
  assert.deepStrictEqual(await mench().lists(), [{ handle: 'AppLimits', name: 'App Limits', about: 'How much an app shows or takes.', last: 40 }, { handle: 'serverlimits', name: 'Server Limits', about: 'What the server takes on at once.', last: 7 }]);
});

test('a number is laid in the tray at the end of its list, and for the tests, and both files still hold together', async () => {
  const it = mench(), all = await it.lists(), two = { ...ROWS, handle: 'SharesOfAPool', name: 'Shares of a Pool', much: '0.5, 1', list: 'applimits' }, held = files("use('RowsShownOfAPool', 'SharesOfAPool')");
  const out = await it.changes([ROWS, two], held, 'apps/1.js', all), done = apply(held, out.changes); assert.strictEqual(done.why, undefined);
  const laid = JSON.parse(JSON.stringify(trayOf(done.next.get('tray.js')).entities)); assert.deepStrictEqual(laid.map(e => e.handle), ['RowsShownOfAPool', 'SharesOfAPool', 'RowsOfSomething']);
  assert.deepStrictEqual([laid[0].under, laid[1].under], [[['AppLimits', 44, '40']], [['AppLimits', 45, '0.5, 1']]], 'after the last that stands there on Mench or waits in the tray');
  assert.deepStrictEqual(JSON.parse(done.next.get('numbers.test.json')), { RowsShownOfAPool: 40, SharesOfAPool: [0.5, 1], RowsOfSomething: 8, Several: [1, 2] });
  assert.match(done.next.get('tray.js'), /out of apps\/1\.js\n/);
  assert.match(laid[0].bio, /^How many \{guests\} nobody has yet \{an intent\} for/, 'what Mench calls something is said in braces');
});

test('each part of the code lays its numbers at a place of its own, before what begins something else there', async () => {
  const it = mench(), all = await it.lists(), names = ['RowsOfOne', 'RowsOfTwo', 'RowsOfThree', 'RowsOfFour', 'RowsOfFive'], groups = Array.from({ length: 30 }, (_, i) => '    // group ' + i + '\n    { handle: \'G' + i + '\', name: \'G\' },\n').join(''), held = files(names.map(h => "'" + h + "'").join(' '));
  held.set('tray.js', TRAY.replace("    { handle: 'RowsOfSomething'", groups + "    { handle: 'RowsOfSomething'")); held.set('numbers.test.json', '{\n' + names.map((h, i) => '  "Was' + i + '": ' + i + ',\n').join('') + '  "Last": 1\n}\n'); const at = new Set();
  for (const handle of names) { const out = await it.changes([{ ...ROWS, handle }], held, 'apps/1.js', all), done = apply(held, out.changes); assert.strictEqual(done.why, undefined); at.add(out.changes[0].find); assert.match(out.changes[0].find, /^    \/\/ group \d+\n$/); assert.strictEqual(trayOf(done.next.get('tray.js')).entities.length, 32); assert.strictEqual(JSON.parse(done.next.get('numbers.test.json'))[handle], 40); }
  assert.ok(at.size > 2, [...at].join(''));
});

test('what cannot be laid says why, and then nothing is laid at all', async () => {
  const no = async (x, held = [], words = undefined) => { const it = mench(held), out = await it.changes([ROWS, { ...ROWS, handle: 'RowsOfAnother', ...x }], files(words || "use('RowsShownOfAPool', 'RowsOfAnother')"), 'apps/1.js', await it.lists()); assert.strictEqual(out.changes, undefined); return out.why; };
  assert.match(await no({ list: 'Nowhere' }), /no such list/); assert.match(await no({ much: '' }), /says no number/); assert.match(await no({ about: 'How many.' }), /needs a name/); assert.match(await no({ handle: 'rows of' }), /needs a name/);
  assert.match(await no({}, [], "use('RowsShownOfAPool')"), /does not ask for it/); assert.match(await no({}, ['RowsOfAnother']), /taken/); assert.match(await no({}, ['was RowsOfAnother']), /taken/); assert.match(await no({ handle: 'RowsShownOfAPool' }), /taken/, 'nor twice in one answer');
  const it = mench(); assert.match((await it.changes([ROWS], new Map([...files(), ['numbers.test.json', '{}']]), 'apps/1.js', await it.lists())).why, /could not be added to/);
});

test('the tray and the numbers of the tests are written as this adds to them', async () => {
  const at = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), it = mench([]), held = new Map([['tray.js', at('tray.js')], ['numbers.test.json', at('numbers.test.json')], ['apps/1.js', "use('RowsShownOfAPool')"]]);
  const out = await it.changes([ROWS], held, 'apps/1.js', await it.lists()); assert.ok(out.changes, out.why); const done = apply(held, out.changes); assert.strictEqual(done.why, undefined);
  assert.strictEqual(JSON.parse(done.next.get('numbers.test.json')).RowsShownOfAPool, 40);
});
