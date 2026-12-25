// What an intent asks of whoever walks through it, as its references say (apps/44328.js). Run: node apps/44328.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { test } = require('node:test');
const TICKET = 26560, MAX = 29651, LEAST = 31008, STOCK = 26189, REQUIRED = 28239, INVOICE = 43758;
const make = rows => require('./44328')({ pool: null, q: async () => rows.map(([intent_in, entity_in, value]) => ({ intent_in, entity_in, value })), pub: { Say: class extends Error {} }, LIMITS: [], OPEN: 'true' });

test('a ticket asks how many only where a member may take more than one', async () => {
  const m = await make([[1, TICKET], [1, MAX, '4'], [1, LEAST, '2'], [1, STOCK, '40'], [2, TICKET], [2, MAX, '1'], [3, MAX, '4'], [3, STOCK, '9'], [4, TICKET], [4, STOCK, '0'], [5, INVOICE], [5, REQUIRED]]).marksOf(['1', '2', '3', '4', '5']);
  const of = id => { const x = m.get(id) || {}; return [x.input || null, !!x.required, x.most, x.least, x.stock]; };
  assert.deepStrictEqual(of('1'), ['number', true, 4, 2, 40]);
  assert.deepStrictEqual(of('2'), [null, false, undefined, undefined, undefined], 'one each: gone through, nothing asked');
  assert.deepStrictEqual(of('3'), [null, false, undefined, undefined, undefined], 'no ticket: the words stand alone');
  assert.deepStrictEqual(of('4'), [null, false, undefined, undefined, 0], 'none left');
  assert.strictEqual(m.get('5').invoice, true); assert.strictEqual(m.get('1').pay, true);
});
