// What the words of other services mean here (theirwords.js). Run: node --test theirwords.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), { means, come, comes } = require('./theirwords');

test('an address that only looks for something is known by its words', async () => {
  await come(); assert.deepStrictEqual([means('looks', 'search'), means('looks', 'market'), means('looks', 'search reservations')], [true, false, true]);
});
test('the words are waited for while a server starts, and no second time where they never come', async () => {
  let asked = 0, rests = 0, there = false; const wait = comes({ has: () => there, ask: async () => { if (++asked === 3) there = true; if (asked === 1) throw new Error('not yet'); }, rest: async () => { rests++; }, most: 5 });
  await wait(); assert.deepStrictEqual([asked, rests], [3, 2]); await wait(); assert.strictEqual(asked, 3, 'they are there');
  let tries = 0; const never = comes({ has: () => false, ask: async () => { tries++; }, rest: async () => {}, most: 5 }); await never(); await never(); assert.strictEqual(tries, 5);
});
