'use strict';
// One order for a list on the ledger (ledgerorder.js), held by reading every file: no query orders by a link's number by
// hand, so no page can again show a list in another order than the followers of the entity it is drawn from.
const fs = require('fs'), path = require('path'), assert = require('assert');
const order = require('./ledgerorder');
let passed = 0;
const test = (name, fn) => { fn(); passed++; };

test('the order of what stands under an entity is the one its followers are shown in', () => {
  assert.strictEqual(order.UNDER('l'), 'nullif(l.num, 0) NULLS LAST, l.id DESC');
  assert.strictEqual(order.UNDER(''), 'nullif(num, 0) NULLS LAST, id DESC');
  assert.strictEqual(order.LEADS('n'), 'n.num NULLS LAST, n.id');
  assert.strictEqual(order.BACK('n'), 'n.num DESC NULLS LAST, n.id DESC');
});

test('read in JavaScript, the same order: numbered first, equal numbers and the rest the newest first, 0 as no number', () => {
  const rows = [{ id: 1, num: 0 }, { id: 2, num: 2 }, { id: 3, num: 1 }, { id: 4, num: null }, { id: 5, num: 1 }, { id: 6 }];
  assert.deepStrictEqual(order.under(rows).map(r => r.id), [5, 3, 2, 6, 4, 1]);
});

test('no file orders by a link\'s number by hand', () => {
  const root = __dirname, files = [...fs.readdirSync(root).filter(f => f.endsWith('.js')), ...fs.readdirSync(path.join(root, 'db')).filter(f => f.endsWith('.js')).map(f => 'db/' + f)]
    .filter(f => !f.endsWith('.test.js') && f !== 'ledgerorder.js');
  const HAND = [/\bnum\s+(?:ASC\s+|DESC\s+)?NULLS\s+(?:LAST|FIRST)/i, /nullif\(\s*(?:\w+\.)?num\s*,\s*0\s*\)/i, /ORDER BY\s+(?:[^`;)]*?,\s*)?(?:\w+\.)?num\b(?!\s*[=<>])/i, /OVER\s*\([^)]*ORDER BY[^)]*\bnum\b/i];
  const found = [];
  for (const f of files) fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*\/\//.test(line)) return;
    for (const re of HAND) if (re.test(line)) { found.push(f + ':' + (i + 1) + '  ' + line.trim().slice(0, 140)); break; }
  });
  assert.deepStrictEqual(found, [], 'ordered by hand, not with ledgerorder.js:\n' + found.join('\n'));
});

test('names stand in the order a reader expects, and are never compared by a collator made for each pair', () => {
  assert.deepStrictEqual(['unit 10', 'Élan', 'Unit 2', 'zebra', 'elan 2'].sort(order.titles), ['Élan', 'elan 2', 'Unit 2', 'unit 10', 'zebra']);
  assert.deepStrictEqual(['b10', 'B2', 'á', 'A1'].sort(order.names), ['á', 'A1', 'b10', 'B2']);
  const found = []; for (const dir of ['', 'apps/', 'engine/', 'db/']) for (const f of fs.readdirSync(path.join(__dirname, dir))) if (/\.js$/.test(f) && !/\.test\.js$|\.page\./.test(f))
    fs.readFileSync(path.join(__dirname, dir, f), 'utf8').split('\n').forEach((l, i) => { if (/localeCompare\([^;]*, undefined, \{/.test(l)) found.push(dir + f + ':' + (i + 1)); });
  assert.deepStrictEqual(found, [], 'use ledgerOrder.names or ledgerOrder.titles');
});

test('every file that orders a list asks ledgerorder.js for it', () => {
  const root = __dirname;
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.js') && !f.endsWith('.test.js') && f !== 'ledgerorder.js')) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    if (/ledgerOrder\.(UNDER|LEADS|BACK)\(/.test(s)) assert.ok(/const ledgerOrder = require\('\.\/ledgerorder'\)/.test(s), f + ' uses ledgerOrder without requiring it');
  }
});

console.log('ledgerorder: ' + passed + ' tests passed');
