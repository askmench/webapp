/* What an AI model is told of what is connected (apps/44403.ai.js, connectionsLine): made for whoever asks, once for every model that answers, and anew once something of theirs changed. What Mench is: https://mench.com/about */
'use strict';
const assert = require('assert'), memory = require('../memory'), { remembers } = require('../tools/standin');
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
const make = (set = {}) => {
  const asked = [], here = { harnessOf: async () => ({ line: true, actions: 'ask', ...set }), sharedFor: async () => [], apps: async () => [], acts: { lineFor: async (me, o) => { asked.push([me.id, o.spaces.map(t => t.id), o.reads, o.outside]); return { text: 'Guesty: 3 things to look up', n: 1, chars: 27, list: [{ handle: 'Guesty', name: 'Guesty', service: 'PMS', own: true, reads: [1, 2, 3], proposes: [] }] }; } } };
  return { ...require('./44403.ai')({ pub: { Say: Error, Refuse: Error }, q: async () => [], log: () => {}, features: [], held: {}, ...here }), asked };
};
(async () => {
  await test('whoever asks an AI model has it told what is connected, and once for all the models of one intent', async () => {
    remembers(); const w = make(), [a, b] = await Promise.all([1, 2].map(() => w.connectionsLine({ me: { id: 7 }, alone: true }))); assert.deepStrictEqual([a.text, a.n, a.list[0].reads, b.text, w.asked], ['Guesty: 3 things to look up', 1, 3, a.text, [[7, [], true, false]]]);
  });
  await test('an app outside Mench is told it too, and nobody is where they chose so, nor a key or a loop', async () => {
    remembers(); assert.ok((await make().connectionsLine({ me: { id: 7 }, outside: true })).text); assert.strictEqual(await make({ line: false }).connectionsLine({ me: { id: 7 } }), null); assert.strictEqual(await make({ actions: 'off' }).connectionsLine({ me: { id: 7 } }), null);
    for (const me of [null, { id: 7, viaKey: 1 }, { id: 7, viaLoop: 1 }]) assert.strictEqual(await make().connectionsLine({ me }), null);
  });
  memory.use(null); console.log('what an AI model is told of what is connected: ' + n + ' tests passed');
})();
