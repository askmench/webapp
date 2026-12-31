// A thing said as a fact for each thing at its end, and put together again (facts.js). Run: node --test facts.test.js
'use strict';
const test = require('node:test'), assert = require('node:assert'), { facts, given } = require('./facts');

test('each thing at its end is a fact, and together they are the thing as it was', () => {
  const is = { full: 'askmench/webapp', number: 7, sure: true, none: null, words: '7', quoted: '"so"', said: 'two\nlines: and more', nothing: '', list: [], part: {}, changes: [{ path: 'a.js', find: 'x', put: '' }, { path: 'b.js', delete: true }], found: { 'apps/a.js': 'c0ffee', 'two words': [1, [2, 'three']] }, 'in-line': 'y' };
  const said = facts(is); assert.deepStrictEqual(said.slice(0, 8), ['full: askmench/webapp', 'number: 7', 'sure: true', 'none: null', 'words: "7"', 'quoted: "\\"so\\""', 'said: two\nlines: and more', 'nothing: ']);
  assert.ok(said.includes('changes[1].path: b.js') && said.includes('found["apps/a.js"]: c0ffee') && said.includes('found["two words"][1][1]: three'), said.join(' | ')); assert.deepStrictEqual(given(said), is);
  const lines = facts(is, { lines: true }); assert.ok(lines.every(l => !/\n/.test(l)) && lines.includes('said: "two\\nlines: and more"')); assert.deepStrictEqual(given(lines.join('\n').split('\n')), is, 'as the lines of one text too');
  assert.deepStrictEqual(given(facts({ a: undefined, b: [undefined, 1] })), { b: [null, 1] }); assert.deepStrictEqual([given([]), facts({}), given(['no fact', ': none', 'a b: c'])], [{}, [], {}]);
});
test('whatever somebody calls a thing is a name and no more', () => {
  const odd = given(facts(JSON.parse('{"__proto__":{"admin":true},"constructor":{"prototype":{"x":1}},"toString":"y"}'))); assert.deepStrictEqual([Object.keys(odd), ({}).admin, ({}).x, odd.toString], [['__proto__', 'constructor', 'toString'], undefined, undefined, 'y']);
});
