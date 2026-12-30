// An error that comes back again and again (apps/3904955.errors.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), errors = require('./3904955.errors');
const HOUR = 3600000;

test('one kind is what is said without what differs from one time to the next, and holds nothing of anybody', () => {
  const same = (...lines) => assert.strictEqual(new Set(lines.map(errors.kindOf)).size, 1, lines.map(errors.kindOf).join(' | '));
  same('[ratings] the reading for member 1 failed: x is not a function', '[ratings] the reading for member 9182 failed: x is not a function');
  same('[mail] ana@example.com was not written to: 550 "no such box"', '[mail] ben.k+x@mail.org was not written to: 550 "gone"');
  same('[pms] @GuestyCanada: https://open.guesty.com/v1/a?b=1 answered 502', '[pms] @HostawayTwo: https://api.hostaway.com/ answered 502');
  same('[ai] #ANote was not read (interaction 7890123)', '[ai] #Other.x was not read (interaction 12)');
  assert.notStrictEqual(errors.kindOf('[ratings] the reading failed'), errors.kindOf('[mail] the reading failed'));
  assert.ok(!/ana|9182|550|7890123/.test(errors.kindOf('[mail] ana@example.com, member 9182: 550 (interaction 7890123)')));
  assert.strictEqual(errors.kindOf('one\n    at two (three.js:4:5)'), 'one', 'where it came from is in the log');
});
test('a kind that comes as often within a day as the number says is named, and no more once it stayed away', () => {
  let t = 1e12; const e = errors({ now: () => t });
  e.heard('[ratings]', new Error('no key for member 1')); t += HOUR / 2; e.heard('[ratings] no key for member 2'); e.heard('[other] once'); assert.deepStrictEqual(e.again(), []);
  t += HOUR / 2; e.heard('[ratings] no key for member 3'); assert.deepStrictEqual(e.again(), [{ kind: '[ratings] no key for member …', times: 3 }]);
  t += 23.4 * HOUR; assert.deepStrictEqual(e.again(), [], 'the first of them was more than a day ago');
});
test('the kinds that came last are the ones that are held', () => {
  const e = errors(), word = i => 'abcdefghij'[i % 10] + 'abcdefghij'[Math.floor(i / 10) % 10] + 'abcdefghij'[Math.floor(i / 100) % 10];
  for (let k = 0; k < 3; k++) e.heard('early'); for (let i = 0; i < 400; i++) e.heard('kind ' + word(i)); assert.deepStrictEqual(e.again(), []);
});
