// What a step of a task asks for, answered on a phone. What stopped one, and must not again.
'use strict';
const assert = require('assert');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const { asSent } = require('./3897375');
test('an answer takes as many photos as Mench says, with those it holds already, and what is left out is counted for whoever adds them', () => {
  const page = require('fs').readFileSync(require('path').join(__dirname, '3897375.page.task.js'), 'utf8'), line = /^ *const most = Number\(decides\('PhotosAtAStepOfATask'\)\).*$/m.exec(page)[0];
  const take = (chosen, held) => new Function('decides', 'e', 'st', line + ' return [list.length, all.length - list.length];')(() => '40', { target: { files: Array(chosen).fill(0), value: 'x' } }, { files: Array(held).fill(0) });
  assert.deepStrictEqual([take(25, 0), take(45, 0), take(10, 35), take(3, 40)], [[25, 0], [40, 5], [5, 5], [0, 3]]); assert.match(page, /if \(all\.length > list\.length\) \{[\s\S]{0,200}were left out/);
});
test('photos stay in the order they were sent, whatever order Mench answers in', () => {
  assert.deepStrictEqual(asSent(['Imagef1', 'image0a', 'Image77'], [{ handle: 'Image0a' }, { handle: 'Image77' }, { handle: 'Imagef1' }]), ['Imagef1', 'Image0a', 'Image77']);
  assert.deepStrictEqual(asSent(['Imagef1', 'Gone'], [{ handle: 'Imagef1' }]), ['Imagef1'], 'one that is not there is left out, so the answer can say so');
  assert.deepStrictEqual(asSent([], []), []);
});
console.log(passed + ' answers to a step tests passed');
