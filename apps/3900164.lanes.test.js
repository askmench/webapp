// How a connection spaces what it asks (apps/3900164.lanes.js). Run: node apps/3900164.lanes.test.js
'use strict';
const assert = require('assert'), lanes = require('./3900164.lanes');
(async () => {
  let t = 0; const slept = [], sleep = async ms => { slept.push(ms); t += ms; }, laneFor = lanes({ gap: 100, sleep, now: () => t });
  const a = laneFor('a'), at = []; await Promise.all([1, 2, 3].map(n => a.enter().then(() => at.push([n, t]))));
  assert.deepStrictEqual(at, [[1, 0], [2, 100], [3, 200]], 'a gap apart, in the order they came'); assert.strictEqual(a.made, 3); assert.strictEqual(laneFor('a'), a, 'one lane to an account');
  await laneFor('b').enter(); assert.strictEqual(t, 200, 'another account waits for nobody');
  a.until = 1000; await a.enter(); assert.strictEqual(t, 1000, 'none before the service asked to be left alone until');
  const two = lanes({ gap: 0, atOnce: 2, sleep, now: () => t })('c'), out = []; const jobs = [1, 2, 3].map(async n => { await two.take(); out.push('in ' + n); });
  await jobs[0]; await jobs[1]; await null; assert.deepStrictEqual(out, ['in 1', 'in 2'], 'two at once'); two.give(); await jobs[2]; assert.deepStrictEqual(out, ['in 1', 'in 2', 'in 3']);
  console.log('lanes: a gap apart, in order, and no more at once than may be');
})().catch(e => { console.error(e); process.exit(1); });
