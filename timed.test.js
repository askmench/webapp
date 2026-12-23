'use strict';
const assert = require('assert'), timed = require('./timed');
// a clock of its own: two questions side by side count once, and what is still on its way counts up to now
let t = 1000; const took = timed(() => t);
const one = took.asks(); t += 10; const two = took.asks(); t += 20; one(); t += 5; two(); t += 100; const three = took.asks(); t += 7;
const said = took.says().split(', q');
assert.strictEqual(said[0], 'whole;dur=142, database;dur=42;desc="3 questions"');
assert.ok(/^1;dur=30;desc="timed\.test\.js:\d+, 0 ms in"$/.test(said[1]), said[1]); assert.ok(/^2;dur=25;desc="timed\.test\.js:\d+, 10 ms in"$/.test(said[2]), said[2]);
three(); assert.ok(/q3;dur=7;/.test(took.says()));
console.log('timed: what took the time of a page, by the line that asks');
