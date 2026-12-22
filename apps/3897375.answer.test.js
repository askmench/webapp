// What a step of a task asks for, answered on a phone (Shervin, 22 December 2026, 1:30 pm: "Do one cleaning yourself on a phone, as
// the cleaner and then as the manager, and list what would stop a busy cleaner"). What stopped one, and must not again.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const page = require('../pageparts').code(), css = fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8'), server = fs.readFileSync(path.join(__dirname, '3897375.js'), 'utf8');
const { asSent } = require('./3897375');
test('photos stay in the order they were sent, whatever order the ledger answers in', () => {
  assert.deepStrictEqual(asSent(['Imagef1', 'image0a', 'Image77'], [{ handle: 'Image0a' }, { handle: 'Image77' }, { handle: 'Imagef1' }]), ['Imagef1', 'Image0a', 'Image77']);
  assert.deepStrictEqual(asSent(['Imagef1', 'Gone'], [{ handle: 'Imagef1' }]), ['Imagef1'], 'one that is not there is left out, so the answer can say so');
  assert.deepStrictEqual(asSent([], []), []);
});
test('Send pressed while photos are on their way sends once they are there, and says so', () => {
  const send = page.slice(page.indexOf("e.target.closest('#tdlg form.tans'); if (!f) return;\n    e.preventDefault();"));
  assert.ok(/if \(st\.busy\) \{ st\.want = true;/.test(send), 'the press is forgotten');
  assert.ok(/if \(st\.want && !st\.busy\) \{ st\.want = false; .*requestSubmit\(\)/.test(page), 'nothing sends it when the last photo has arrived');
  assert.ok(/finally \{ st\.busy--; \}/.test(page), 'a photo that fails would leave the form waiting for good');
});
test('a line checked while the task is being read again stays checked', () => {
  assert.ok(/for \(const s of \(t && t\.steps\) \|\| \[\]\) \{ const p = TICKS\.get\(tansKey\(s\)\);/.test(page), 'an answer made before the press takes the check off for a moment');
  assert.ok(/if \(TICKS\.get\(key\) === mark\) TICKS\.delete\(key\);/.test(page), 'a second press on the same line would be forgotten by the end of the first');
});
test('how many photos a step asks for is said once, by its form, and not again as a line of its words', () => {
  assert.ok(/if \(a\.min && minH\) e\.text = /.test(server));
  assert.ok(/\.tdlg form:not\(\.tans\), \.tmdlg form \{ padding: 0; \}/.test(css), 'what a step asks has lost its frame');
});
console.log(passed + ' answers to a step tests passed');
