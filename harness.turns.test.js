// Turns (harness.js): what many AI answers do to the ledger at once is done by a few at a time, in the order they came.
// What Mench is, in full: https://mench.com/about. Run: node harness.turns.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { turns } = require('./harness');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await test('never more than the most hold a turn, and everything asked for is done', async () => {
    const t = turns(3); let now = 0, top = 0; const done = [];
    await Promise.all(Array.from({ length: 20 }, (_, i) => t.run(async () => { now++; top = Math.max(top, now); await wait(5 + (i % 4)); now--; done.push(i); })));
    assert.strictEqual(top, 3); assert.strictEqual(done.length, 20); assert.strictEqual(t.busy(), 0); assert.strictEqual(t.waiting(), 0);
  });
  await test('turns are given in the order they were asked for', async () => {
    const t = turns(1), order = [];
    await Promise.all([0, 1, 2, 3, 4].map(i => t.run(async () => { order.push(i); await wait(i === 0 ? 15 : 1); })));
    assert.deepStrictEqual(order, [0, 1, 2, 3, 4]);
  });
  await test('work that fails gives its turn back, and its failure is its caller\'s', async () => {
    const t = turns(1);
    await assert.rejects(t.run(async () => { throw new Error('no'); }), /no/);
    assert.strictEqual(t.busy(), 0);
    assert.strictEqual(await t.run(async () => 'after'), 'after');
  });
  await test('a turn given back twice counts once', async () => {
    const t = turns(2), a = await t.take(), b = await t.take();
    assert.strictEqual(t.busy(), 2);
    a(); a(); a();
    assert.strictEqual(t.busy(), 1);
    const c = await t.take(); assert.strictEqual(t.busy(), 2);
    b(); c(); assert.strictEqual(t.busy(), 0);
  });
  await test('who waits is counted, and the longest wait is said once', async () => {
    const t = turns(1), first = await t.take(); let got = false;
    const second = t.take().then(g => { got = true; return g; });
    await wait(20); assert.strictEqual(t.waiting(), 1); assert.strictEqual(got, false);
    first(); const g = await second; assert.strictEqual(got, true);
    const ms = t.longest(); assert.ok(ms >= 15, 'it waited ' + ms + ' ms'); assert.strictEqual(t.longest(), 0);
    g();
  });
  // every chain says the app its work belongs to (applayer.js), which is kept by AsyncLocalStorage: work that waited for
  // its turn must still be in its own context, although the turn was given to it from inside another's
  await test('work that waited in line runs in its own context, not in that of whoever gave it the turn', async () => {
    const { AsyncLocalStorage } = require('async_hooks'), store = new AsyncLocalStorage(), t = turns(1), seen = [];
    await Promise.all(['Tasks', 'Loops', 'Post', 'API'].map((app, i) => store.run(app, () => t.run(async () => { await wait(3 + i); seen.push([app, store.getStore()]); await wait(1); seen.push([app, store.getStore()]); }))));
    assert.strictEqual(seen.length, 8);
    for (const [app, was] of seen) assert.strictEqual(was, app);
    const give = await store.run('Post', () => t.take()); const mine = store.run('Loops', () => t.take().then(g => { const at = store.getStore(); g(); return at; }));
    store.run('API', () => give());
    assert.strictEqual(await mine, 'Loops');
  });
  // how ai.js uses it: an answer's reading takes a turn that is given back before its model is asked, and each post it writes takes one
  await test('ai.js reads by turns and writes by turns, and never holds a turn while a model answers', async () => {
    const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8');
    assert.ok(/const reading = harness\.turns\(READ_AT_ONCE\), writing = harness\.turns\(WRITE_AT_ONCE\);/.test(src), 'the two lines');
    assert.ok(/const READ_AT_ONCE = 6, WRITE_AT_ONCE = 2;/.test(src), 'six read, two write');
    const answer = src.slice(src.indexOf('async function answer(site, me, p, app, h, opts) {'), src.indexOf('async function answerNow('));
    assert.ok(/air\.read = await reading\.take\(\);/.test(answer), 'an answer takes its turn to read');
    assert.ok(/finally \{ air\.read\(\);/.test(answer), 'and gives it back however it ends');
    const now = src.slice(src.indexOf('async function answerNow('));
    const asks = now.indexOf('await app.service.ask('), gives = now.indexOf('air.read();');
    assert.ok(gives > 0 && asks > 0 && gives < asks, 'the turn to read is given back before the model is asked');
    assert.ok(/writing\.run\(async \(\) => \{[\s\S]{0,400}?pub\.publish\(wpool, wq, /.test(now), 'each post of an answer is written in its turn, through the connections answers are written with');
  });
  if (!process.exitCode) console.log('harness.turns: ' + passed + ' tests passed');
})();
