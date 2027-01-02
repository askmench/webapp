// A message that was begun and is not sent yet, as its page keeps it and as others see it (apps/3541686.page.begun.js). Run: node apps/3541686.page.begun.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '3541686.page.begun.js'), 'utf8'), wait = () => new Promise(r => setImmediate(r));
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// a page whose clock is turned by hand: what it tells the server, and when
function page() {
  const p = { now: 1e6, timers: [], told: [], drawn: 0 }, Clock = class extends Date { static now() { return p.now; } };
  const has = { Date: Clock, document: { addEventListener() {}, querySelector: () => null, activeElement: null }, addEventListener() {}, chatState: { key: 'in:T1' }, standsOff: x => x || '', standsFor: x => x, post: async (to, body) => { p.told.push([p.now - 1e6, body.text]); return { ok: true }; }, setTimeout: (f, ms) => { p.timers.push({ f, at: p.now + ms }); return p.timers.length; },
    clearTimeout: id => { if (id) p.timers[id - 1].off = true; }, msgSide: p.side = { rows: new Map() }, talk: p.talk = { t: null }, route: () => ['messages'], msgSoon: () => { p.drawn++; }, esc: x => x, Hx: (h, t, v) => t.replace('{}', v), avatar: w => '(' + w.handle + ')', decides: h => ({ SecondsAMessageBegunRestsBeforeItIsKept: 8 }[h]) };
  Object.assign(p, new Function(...Object.keys(has), src + '\nreturn { begunSay, begunTake, begunSent, begunKeep, inWriting, writesNow, writesWho, writesOver };')(...Object.values(has)));
  p.pass = async ms => { const end = p.now + ms; for (;;) { const next = p.timers.filter(t => !t.off && !t.gone && t.at <= end).sort((a, b) => a.at - b.at)[0]; if (!next) break; p.now = next.at; next.gone = true; next.f(); await wait(); } p.now = end; };
  p.types = async (key, text, each = 200) => { for (let i = 1; i <= text.length; i++) { p.begunSay(key, text.slice(0, i)); await p.pass(each); } }; return p;
}

(async () => {
  await test('an answer to a guest is kept as soon as it is begun, though its writer goes on, then once they stop for a while, and at once as they let go of it', async () => {
    const p = page(); p.begunTake('in:T1', { keeps: true }); await p.types('in:T1', 'Good morning'); assert.deepStrictEqual(p.told, [[700, 'Good']]); await p.pass(8000); assert.deepStrictEqual(p.told.slice(1), [[2200 + 8000, 'Good morning']]); p.told.length = 0;
    p.begunSay('in:T1', ''); await p.pass(1000); assert.deepStrictEqual(p.told.map(x => x[1]), ['']); await p.pass(20000); assert.strictEqual(p.told.length, 1);
  });
  await test('whoever writes on without a pause is heard of every other minute', async () => {
    const p = page(); p.begunTake('in:T1', { keeps: true }); await p.types('in:T1', 'x'.repeat(300), 1000); assert.deepStrictEqual(p.told.map(x => Math.round(x[0] / 1000)), [1, 121, 241]);
  });
  await test('one that is sent before it was kept is not kept, and one that was is taken back', async () => {
    const p = page(); p.begunTake('in:T1', { keeps: true }); p.begunSay('in:T1', 'Yes'); p.begunSent('in:T1'); await p.pass(20000); assert.deepStrictEqual(p.told, []); await p.types('in:T1', 'Once more'); p.begunSent('in:T1'); await p.pass(20000); assert.deepStrictEqual(p.told.map(x => x[1]), ['Once', '']);
  });
  await test('a chat with a colleague is kept once its writer stops, as nobody there is told', async () => {
    const p = page(); p.begunTake('Ana', { keeps: true }); await p.types('Ana', 'Hello'); assert.deepStrictEqual(p.told, []); await p.pass(8000); assert.deepStrictEqual(p.told.map(x => x[1]), ['Hello']); const not = page(); not.begunTake('in:T1', {}); await not.types('in:T1', 'Hello'); await not.pass(9000); assert.deepStrictEqual(not.told, [], 'nor where Mench keeps none');
  });
  await test('who else is writing stands there until the moment the server names, and what shows it is drawn again then', async () => {
    const p = page(), at = ms => new Date(1e6 + ms).toISOString(), ana = { handle: 'ana', name: 'Ana', until: at(60000) }, bo = { handle: 'bo', name: 'Bo', until: at(20000) };
    assert.strictEqual(p.inWriting({}), ''); assert.ok(/\(ana\)<span>Ana is writing</.test(p.inWriting({ writing: [ana] }))); assert.ok(/Ana, Bo are writing/.test(p.inWriting({ writing: [ana, bo] }))); p.side.rows.set('T1', { writing: [ana, bo] }); p.writesOver(); await p.pass(20600); assert.strictEqual(p.drawn, 1); assert.strictEqual(p.writesWho({ writing: [ana, bo] }), 'ana');
    p.writesOver(); await p.pass(60000); assert.strictEqual(p.drawn, 2); assert.strictEqual(p.inWriting({ writing: [ana, bo] }), ''); p.writesOver(); await p.pass(60000); assert.strictEqual(p.drawn, 2);
  });
  console.log('a message that was begun: ' + passed + ' tests passed');
})();
