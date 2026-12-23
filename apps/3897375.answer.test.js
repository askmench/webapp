// What a step of a task asks for, answered on a phone. What stopped one, and must not again.
'use strict';
const assert = require('assert');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const { asSent } = require('./3897375');
test('photos stay in the order they were sent, whatever order the ledger answers in', () => {
  assert.deepStrictEqual(asSent(['Imagef1', 'image0a', 'Image77'], [{ handle: 'Image0a' }, { handle: 'Image77' }, { handle: 'Imagef1' }]), ['Imagef1', 'Image0a', 'Image77']);
  assert.deepStrictEqual(asSent(['Imagef1', 'Gone'], [{ handle: 'Imagef1' }]), ['Imagef1'], 'one that is not there is left out, so the answer can say so');
  assert.deepStrictEqual(asSent([], []), []);
});
console.log(passed + ' answers to a step tests passed');
