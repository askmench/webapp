// What changed between a text and other versions of it (apps/7775451.page.changes.js): its parts, the text put together again from what was
// chosen, and the words marked. Run: node apps/7775451.page.changes.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const C = new Function('esc', fs.readFileSync(path.join(__dirname, '7775451.page.changes.js'), 'utf8') + '\nreturn { chPieces, chParts, chWhole, chMarks };')(esc);
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NOTE = 'Check the flat on arrival. Ask Nadine for the code if the door does not open.\n\nVacuum every floor, also under the beds. Mop the hard floors after that.\n- Restock the kitchen\n- Restock the bathroom\n#CleanFloors\n\n1. Take photos of every room when you are done. Lock up.';
const ONE = 'Check the flat on arrival. If the door does not open, ask Nadine for the code.\n\nVacuum every floor, also under the beds, then mop the hard floors.\n- Restock the kitchen\n- Restock the bathroom\n#CleanFloors\n\n1. Photograph every room when done. Lock up.';
const TWO = 'Check the flat first. Ask Nadine for the code if needed.\n\nVacuum and mop.\n- Restock kitchen and bathroom\n#CleanFloors\n\n1. Take photos of every room. Lock up. Leave the key in the box.';
const all = (parts, c) => C.chWhole(parts, parts.map(() => c));

test('choosing all of one version gives that version, and choosing none gives the text', () => {
  const p = C.chParts(NOTE, [ONE, TWO]); assert.strictEqual(all(p, 0), NOTE); assert.strictEqual(all(p, 1), ONE); assert.strictEqual(all(p, 2), TWO);
  for (const odd of ['One word', 'A new text that shares nothing', NOTE + '\n\nOne more line.', 'First.\n' + NOTE, NOTE.replace(/\n/g, ' ')]) assert.strictEqual(all(C.chParts(NOTE, [odd]), 1), odd);
  assert.deepStrictEqual(C.chParts('', ['Words']), [{ base: '', alts: ['Words'], same: false }]);
});

test('a sentence said another way is a part by itself, and what did not change is one', () => {
  const p = C.chParts(NOTE, [ONE]), changed = p.filter(x => !x.same);
  assert.strictEqual(changed.length, 4); assert.ok(changed[0].base.startsWith('Ask Nadine') && changed[0].alts[0].startsWith('If the door')); assert.strictEqual(changed[2].alts[0], '', 'a sentence taken into the one before it');
  assert.ok(p[0].same && p[0].base.trim() === 'Check the flat on arrival.');
});

test('one part is kept and another refused, and a line that is left out leaves its line end', () => {
  const p = C.chParts('First point.\nSecond point.\nThird point.', ['First point, in short.\nThird point.']), i = p.findIndex(x => x.base.startsWith('First')), j = p.findIndex(x => x.base.startsWith('Second'));
  const pick = (a, b) => C.chWhole(p, p.map((x, k) => k === i ? a : k === j ? b : 0));
  assert.strictEqual(pick(1, 0), 'First point, in short.\nSecond point.\nThird point.'); assert.strictEqual(pick(0, 1), 'First point.\nThird point.');
});

test('a number and a dash belong to the words after them, and a character nobody sees is no change', () => {
  assert.deepStrictEqual(C.chPieces('1. Do this. 2. Do that.\n- One\n- Two').map(x => x.t), ['1. Do this.', '2. Do that.', '- One', '- Two']);
  assert.ok(C.chParts('Ask @Ann.', ['Ask @\u2060Ann.']).every(x => x.same));
});

test('a line end more or less is a change, and is shown; after the last words it is none', () => {
  const p = C.chParts('Pack it. Tape it. Lift it.', ['Pack it.\nTape it.\nLift it.']); assert.deepStrictEqual(p.map(x => x.same), [false, false, true]);
  assert.deepStrictEqual(C.chMarks(p[0].base, p[0].alts[0]), ['Pack it.', 'Pack it. <ins>↵</ins>']); assert.strictEqual(C.chWhole(p, [1, 0, 0]), 'Pack it.\nTape it. Lift it.');
  assert.ok(C.chParts('One.\nTwo.', ['One.'])[0].same);
});

test('the words that went and the new ones are marked, and what a text says is never HTML', () => {
  assert.deepStrictEqual(C.chMarks('Take photos of every room.', 'Photograph every <b>room</b>.'), ['<del>Take photos of</del> every room.', '<ins>Photograph</ins> every <ins>&lt;b></ins>room<ins>&lt;/b></ins>.']);
  assert.deepStrictEqual(C.chMarks('', 'New.'), ['', 'New.']);
});

test('a long intent is compared at once', () => {
  const long = Array.from({ length: 280 }, (x, i) => 'Sentence ' + i + ' says something of room ' + (i % 7) + '.').join(' '), v = long.replace(/something/g, 'a thing'), t = Date.now();
  assert.strictEqual(all(C.chParts(long, [v, v.replace(/room/g, 'area')]), 2), v.replace(/room/g, 'area')); assert.ok(Date.now() - t < 2500, (Date.now() - t) + ' ms');
});

console.log('changes: ' + passed + ' tests passed');
