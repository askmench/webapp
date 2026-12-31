// https://mench.com/@3898679 Interface
// What a page needs of another company, sent from here (fromhere.js): asked for once, kept while there is room, and not asked again at once where it failed. Run: node fromhere.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fromHere = require('./fromhere'), { rules, says, woff2 } = fromHere;
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
const world = (most) => { const w = { asked: [], said: [], at: 1e6, down: false }; const here = fromHere({ ask: async url => { w.asked.push(url); if (w.down) throw new Error('nobody there'); return { status: /gone/.test(url) ? 404 : 200, body: Buffer.from('wOF2' + url) }; }, now: () => w.at, log: l => w.said.push(l), most }); return Object.assign(w, here); };
(async () => {
  await test('a file is asked for once however many wait for it, and never again while it is kept', async () => {
    const w = world(), [a, b] = await Promise.all([w.file('/a', 'https://x.example/a', woff2), w.file('/a', 'https://x.example/a', woff2)]); assert.ok(a === b && (await w.file('/a', 'https://x.example/a', woff2)) === a); assert.strictEqual(w.asked.length, 1);
  });
  await test('once there is no more room, the one asked for longest ago goes', async () => {
    const w = world(50); for (const x of ['a', 'b', 'a', 'c']) await w.file('/' + x, 'https://x.example/' + x, woff2); assert.strictEqual(w.asked.length, 3); await w.file('/a', 'https://x.example/a', woff2); assert.strictEqual(w.asked.length, 3, 'it was read after b'); await w.file('/b', 'https://x.example/b', woff2); assert.strictEqual(w.asked.length, 4);
  });
  await test('where it does not come, comes with something else or is not there, it is said once, and asked for again half a minute later', async () => {
    const w = world(); w.down = true; assert.strictEqual(await w.file('/a?key=secret', 'https://x.example/a', woff2), null); assert.strictEqual(await w.file('/a?key=secret', 'https://x.example/a', woff2), null); assert.strictEqual(w.asked.length, 1); assert.deepStrictEqual(w.said, ['/a did not come: nobody there'], 'and what stands behind the ? is said nowhere');
    w.down = false; w.at += 30001; assert.ok(await w.file('/a?key=secret', 'https://x.example/a', woff2)); assert.strictEqual(await w.file('/b', 'https://x.example/gone', woff2), null); assert.strictEqual(await w.file('/c', 'https://x.example/c', () => false), null); assert.ok(/answered 404/.test(w.said[1]) && /not what was asked for/.test(w.said[2]));
  });
  await test('a stylesheet is read rule by rule, and a sign in quotes or a comment is no sign', () => {
    assert.deepStrictEqual(rules('/* } */.a{b:"}"}@media x{.c{d:e}.f{g:h}}.i{}'), [['.a', 'b:"}"'], ['@media x', '.c{d:e}.f{g:h}'], ['.i', '']]); assert.deepStrictEqual(says(' src: url(https://x.example/a);\n font-weight : 400 ; '), { src: 'url(https://x.example/a)', 'font-weight': '400' });
  });
  console.log('what is sent from here: ' + n + ' tests passed');
})();
