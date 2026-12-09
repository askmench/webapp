// Tests for the parts of ai.js that need no ledger: how a service is called, how the model that makes a picture or a
// video is chosen for a key, and what a refusal is said as. Run: node ai.test.js
'use strict';
const assert = require('assert'), http = require('http');
const { call, drawModel, why } = require('./ai');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a service that hangs up on the first `drops` requests without a word, then answers; `slow` makes it wait before answering
const service = ({ drops = 0, slow = 0 } = {}) => new Promise(ready => {
  const seen = [];
  const s = http.createServer((req, res) => {
    seen.push(req.method);
    if (seen.length <= drops) return req.socket.destroy();
    setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ data: [{ id: 'grok-imagine-image-2.0' }] })); }, slow);
  });
  s.listen(0, '127.0.0.1', () => ready({ url: 'http://127.0.0.1:' + s.address().port + '/models', seen, close: () => new Promise(done => { s.closeAllConnections(); s.close(done); }) }));
});

(async () => {
  await test('a list that fails on the line at once is asked for once more', async () => {
    const s = await service({ drops: 1 }), r = await call(s.url);
    assert.strictEqual(r.status, 200); assert.deepStrictEqual(s.seen, ['GET', 'GET']);
    await s.close();
  });
  await test('...and only once more: a service that keeps hanging up is said to be out of reach', async () => {
    const s = await service({ drops: 5 }), r = await call(s.url);
    assert.deepStrictEqual([r.status, r.data, s.seen.length], [0, null, 2]);
    await s.close();
  });
  await test('nothing that writes is sent twice', async () => {
    const s = await service({ drops: 1 }), r = await call(s.url, { method: 'POST', body: { prompt: 'a cat' } });
    assert.deepStrictEqual([r.status, s.seen], [0, ['POST']]);
    await s.close();
  });
  await test('a service that takes too long is not asked again', async () => {
    const s = await service({ slow: 400 }), r = await call(s.url, { ms: 80 });
    assert.deepStrictEqual([r.status, s.seen.length], [0, 1]);
    await s.close();
  });

  const ORDER = [/^grok-imagine-image(?!.*video)/, /^grok-.*image/], LEDGER = ['grok-imagine-image-2.0', 'grok-imagine-image'];
  await test('the model for a key: the first on the ledger\'s list that the key offers', async () => {
    assert.strictEqual(await drawModel('t1', 'key-a', async () => ['grok-4.7', 'grok-imagine-image'], ORDER, LEDGER), 'grok-imagine-image');
    assert.strictEqual(await drawModel('t1', 'key-b', async () => ['grok-imagine-image-2.0-20261101', 'grok-imagine-image'], ORDER, LEDGER), 'grok-imagine-image-2.0', 'a dated release is the model itself');
  });
  await test('when the key offers none of the ledger\'s: the best of its own, then the ledger\'s first', async () => {
    assert.strictEqual(await drawModel('t2', 'key-a', async () => ['grok-4.7', 'grok-imagine-image-3.0'], ORDER, LEDGER), 'grok-imagine-image-3.0');
    assert.strictEqual(await drawModel('t2', 'key-b', async () => ['grok-4.7'], ORDER, LEDGER), 'grok-imagine-image-2.0');
    assert.strictEqual(await drawModel('t2', 'key-c', async () => ['grok-4.7'], ORDER, []), '', 'with nothing on the ledger and nothing in the key\'s list there is no model');
  });
  await test('a list that did not arrive says nothing about the key: the ledger\'s first model is tried, and the list is asked for again next time', async () => {
    let asked = 0;
    const gone = async () => { asked++; return null; };
    assert.strictEqual(await drawModel('t3', 'key-a', gone, ORDER, LEDGER), 'grok-imagine-image-2.0');
    assert.strictEqual(await drawModel('t3', 'key-a', gone, ORDER, LEDGER), 'grok-imagine-image-2.0');
    assert.strictEqual(asked, 2, 'a failed list is not remembered');
    assert.strictEqual(await drawModel('t3', 'key-a', async () => { asked++; return ['grok-imagine-image']; }, ORDER, LEDGER), 'grok-imagine-image');
    assert.strictEqual(await drawModel('t3', 'key-a', gone, ORDER, LEDGER), 'grok-imagine-image', 'a list that arrived is remembered for ten minutes');
    assert.strictEqual(asked, 3);
    assert.strictEqual(await drawModel('t3', 'key-z', gone, ORDER, []), '');
  });
  await test('a refusal is said in words a member can act on, and payment is said as payment', async () => {
    assert.ok(/asks for payment/.test(why(402, 'Meta')) && /Meta/.test(why(402, 'Meta')) && !/Try again/.test(why(402, 'Meta')));
    assert.ok(/did not accept that key/.test(why(401, 'xAI')) && /over its limit/.test(why(429, 'xAI')) && /could not be reached/.test(why(0, 'xAI')) && /\(500\)/.test(why(500, 'xAI')));
  });

  console.log(process.exitCode ? 'ai: some tests failed' : 'ai: ' + passed + ' tests passed');
})();
