'use strict';
// Several answers kept as one value (answers.js)
const assert = require('assert');
const { MARK, pack, unpack, partOf, plain } = require('./answers');
let n = 0; const test = (name, fn) => { fn(); n++; };
test('several answers are one value that begins with the mark, a part for each', () => {
  const v = pack({ url: 'https://example.com/a', text: 'We arrive late', number: '3' });
  assert.strictEqual(v, MARK + '{"text":"We arrive late","number":"3","url":"https://example.com/a"}');
  assert.deepStrictEqual(unpack(v), { text: 'We arrive late', number: '3', url: 'https://example.com/a' });
});
test('the same answers give the same value, whatever order they came in', () => {
  assert.strictEqual(pack({ text: 'a', date: '2026-12-14' }), pack({ date: '2026-12-14', text: 'a' }));
});
test('empty parts are left out, and nothing at all is no value', () => {
  assert.strictEqual(pack({ text: 'a', url: '' }), MARK + '{"text":"a"}');
  assert.strictEqual(pack({ text: '', url: null }), ''); assert.strictEqual(pack(null), '');
});
test('the plain words of one answer are never read as several, even when they look like it', () => {
  for (const v of ['We arrive late', '{"text":"typed by a member"}', '', MARK + 'abc', MARK + '{not json', MARK + '[1,2]', MARK + '0123456789abcdef0123456789abcdef']) assert.strictEqual(unpack(v), null, v);
  assert.strictEqual(unpack(null), null);
});
test('words with quotes, new lines and other scripts come back as written', () => {
  const text = 'She said "yes"\nand then: {maybe}\n日本語 ✓';
  assert.strictEqual(unpack(pack({ text, url: 'https://a.b' })).text, text);
});
test('one part is read from either kind of value', () => {
  const v = pack({ text: 'late', sign: 'Ada Lovelace\nM1 2L3 4' });
  assert.strictEqual(partOf(v, 'sign'), 'Ada Lovelace\nM1 2L3 4'); assert.strictEqual(partOf(v, 'url'), '');
  assert.strictEqual(partOf('Ada Lovelace', 'sign'), 'Ada Lovelace');
});
test('in a list it reads as its parts, a signature by its name', () => {
  assert.strictEqual(plain(pack({ text: 'late', number: '3', sign: 'Ada Lovelace\nM1 2L3 4' })), 'late · 3 · Ada Lovelace');
  assert.strictEqual(plain('just words'), 'just words');
});
test('parts that are not written answers are not kept', () => {
  assert.deepStrictEqual(unpack(MARK + '{"text":"a","evil":"x","url":5}'), { text: 'a' });
});
console.log('answers: ' + n + ' tests passed');
