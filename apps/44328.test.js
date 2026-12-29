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

test('a number is taken as people write one, and a phone number is its digits', () => {
  require('../numbers').use({ now: new Map([['charactersinawrittenanswer', 5000]]), lost: [], missing: [] }); const { clean } = require('./44328'), of = v => clean('number', v);
  for (const [typed, kept] of [['+1 (604) 555-0100', '16045550100'], ['604-555-0100', '6045550100'], ['604.555.0100', '6045550100'], ['+44 20 7946 0958', '442079460958'], ['1 000', '1000'], ['-5', '-5'], ['1,5', '1,5'], ['1234567.89', '1234567.89'], ['-1234567', '-1234567'], ['16045550100', '16045550100']]) assert.deepStrictEqual(of(typed), { v: kept }, typed);
  assert.ok(of('my number').bad); assert.ok(of('12a').bad); assert.deepStrictEqual(clean('text', '+1 (604) 555-0100'), { v: '+1 (604) 555-0100' }, 'words stay as they were written');
});
