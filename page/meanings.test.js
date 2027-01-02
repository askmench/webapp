// https://mench.com/@7780728 Terminology
// What a word of Mench means, where it stands (page/meanings.js): which word stands for which entity, in one and in several, and two words that are one thing. How the card opens was tried in a browser.
// Run: node page/meanings.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'meanings.js'), 'utf8'), from = src.indexOf('  const meanOne = '), to = src.indexOf('  const meanAsk = ');
const { meanOne, meanFind } = new Function(src.slice(from, to) + ' return { meanOne, meanFind };')();
let passed = 0; const test = (what, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e.message); process.exitCode = 1; } };

test('a word in several is the word in one, by the rules of English', () => {
  assert.deepStrictEqual(['projects', 'entities', 'addresses', 'access', 'tasks', 'status', 'boxes', 'user'].map(meanOne), ['project', 'entity', 'address', 'access', 'task', 'statu', 'box', 'user']);
});
test('a word stands for the entity that is called so today, and two words that are one thing come before one', () => {
  const words = new Map([['projects', 'Projects'], ['project', 'Projects'], ['ai models', 'AIModels'], ['ai model', 'AIModels'], ['entities', 'Entities'], ['entity', 'Entities'], ['left menu', 'LeftMenu']]);
  const at = (text, k) => meanFind(words, text.split(' '), k);
  assert.deepStrictEqual(at('Nobody else is in this project', 5), { handle: 'Projects', from: 5, to: 5 });
  assert.deepStrictEqual(at('Two Projects you run', 1), { handle: 'Projects', from: 1, to: 1 }, 'with a capital, and in several');
  assert.deepStrictEqual([at('Choose an AI model first', 2), at('Choose an AI model first', 3)], [{ handle: 'AIModels', from: 2, to: 3 }, { handle: 'AIModels', from: 2, to: 3 }], 'from either of its two words');
  assert.deepStrictEqual(at('Pin it to your left menu', 4), { handle: 'LeftMenu', from: 4, to: 5 });
  assert.deepStrictEqual([at('Every entity has a handle', 1), at('Every entity has a handle', 4), at('It is so', 1)], [{ handle: 'Entities', from: 1, to: 1 }, null, null], 'a word Mench has no entity for means nothing here, nor one of two letters');
});
test('what people wrote themselves, and whatever is pressed or typed into, is left alone', () => {
  const not = /const MEAN_NOT = '([^']*)'/.exec(src)[1].split(', ');
  for (const s of ['a', 'button', 'input', 'textarea', '[contenteditable]', '.text', '.msg', '.glance', '.mw', '#nav']) assert.ok(not.includes(s), s);
});
console.log(passed + ' tests passed');
