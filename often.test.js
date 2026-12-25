// How often somebody may do a thing (often.js). Run: node often.test.js
'use strict';
const assert = require('assert'), often = require('./often');
let t = 0; const may = often(2, { now: () => t });
assert.deepStrictEqual([may('a'), may('a'), may('a'), may('b')], [true, true, false, true], 'twice an hour, each for themselves');
t = 3599999; assert.strictEqual(may('a'), false); t = 3600000; assert.strictEqual(may('a'), true, 'an hour later again'); assert.deepStrictEqual(may.did('a'), [3600000]);
assert.strictEqual(may('a', 1), false, 'another most, this time'); assert.strictEqual(may('c', 10, 3), true); assert.strictEqual(may.did('c').length, 3, 'several at once');
may.back('c'); assert.strictEqual(may.did('c').length, 2, 'the last is not counted after all'); may.back('c'); may.back('c'); may.back('nobody'); assert.deepStrictEqual(may.did('c'), []); assert.ok(may('c') && may('c') && !may('c'));
const minute = often(1, { span: 60000, now: () => t }); assert.strictEqual(minute(1), true); t += 60000; assert.strictEqual(minute(1), true);
for (let i = 0; i < 6000; i++) may('x' + i); t += 3600000; may('y'); assert.deepStrictEqual(may.did('x1'), [], 'whoever did nothing within the hour is forgotten');
console.log('often: so many in an hour, each for themselves');
