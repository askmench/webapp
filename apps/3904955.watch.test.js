// Tests for apps/3904955.watch.js: who is told when a test case starts failing. Run: node apps/3904955.watch.test.js
'use strict';
const assert = require('assert');
const watch = require('./3904955.watch');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const MIN = 60000, T0 = 1766000000000, fails = names => names.map(h => ({ handle: h, name: 'what ' + h + ' says', says: 'it broke', ok: false }));
// a site with a clock, whose looks find what they are given. mail: what was sent; ledger: what stands told
function site({ told = null, to = 1, sends = true } = {}) {
  let t = T0; const mail = [], soon = [], said = [], ledger = { open: told, writes: 0 };
  const w = watch({ now: () => t, site: 'Mench', link: 'https://mench.com/testcases', log: l => said.push(l), soon: ms => soon.push(ms / MIN), read: async () => ledger.open, keep: async o => { ledger.open = o && { ...o }; ledger.writes++; },
    ready: async () => ({ to, send: async (subject, text) => { if (!sends) throw new Error('refused owner@example.com'); mail.push({ subject, text }); } }) });
  return { w, mail, soon, said, ledger, wait: m => { t += m * MIN; }, look: async names => w.after({ total: 144, groups: [{ cases: [...fails(names), { handle: 'Fine', name: 'fine', ok: true }] }] }) };
}
const many = n => Array.from({ length: n }, (_, i) => 'Case' + i);

(async () => {
  await test('a short hold-up is told to nobody: what fails is looked at again five minutes later', async () => {
    const s = site(); await s.look(['Supplies']); assert.deepStrictEqual([s.mail.length, s.soon], [0, [5]]);
    s.wait(5); await s.look([]); s.wait(15); await s.look(['Supplies']); assert.strictEqual(s.mail.length, 0, 'it passed in between: this is the first time again');
  });
  await test('one look shown twice is one look', async () => {
    const s = site(), run = { at: 'then', total: 144, groups: [{ cases: fails(['A']) }] }; await s.w.after(run); s.wait(5); await s.w.after(run); assert.strictEqual(s.mail.length, 0); s.wait(5); await s.w.after({ ...run, at: 'now' }); assert.strictEqual(s.mail.length, 1);
  });
  await test('one that fails both times is told once, with what it found, and no more while it lasts', async () => {
    const s = site(); await s.look(['Supplies', 'Feed']); s.wait(5); await s.look(['Supplies', 'Feed', 'About']);
    assert.strictEqual(s.mail.length, 1); assert.strictEqual(s.mail[0].subject, 'Mench: 2 test cases are failing', 'the third one failed for the first time: it is not sure yet');
    assert.ok(/2 of the 144 test cases failed twice/.test(s.mail[0].text) && /It began 5 minutes ago/.test(s.mail[0].text) && s.mail[0].text.includes('- what Supplies says: it broke') && s.mail[0].text.includes('https://mench.com/testcases') && /Mute Test Cases/.test(s.mail[0].text), s.mail[0].text);
    for (let i = 0; i < 8; i++) { s.wait(15); await s.look(['Supplies', 'Feed', 'About']); }
    assert.strictEqual(s.mail.length, 1); assert.deepStrictEqual(s.ledger.open, { since: T0, count: 2, grew: false });
  });
  await test('when it grows to ten and to three times what was told, that is told, once', async () => {
    const s = site(); await s.look(['A']); s.wait(5); await s.look(['A']); s.wait(15); await s.look(many(12)); s.wait(5); await s.look(many(12)); s.wait(15); await s.look(many(60)); s.wait(5); await s.look(many(60));
    assert.deepStrictEqual(s.mail.map(m => m.subject), ['Mench: 1 test case is failing', 'Mench: 12 test cases are failing']);
    assert.ok(/It has grown: 12 of the 144 test cases fail now, 25 minutes after the first/.test(s.mail[1].text) && /and 2 more/.test(s.mail[1].text), s.mail[1].text);
  });
  await test('well again is told once nothing has failed for an hour; what comes and goes meanwhile is one trouble', async () => {
    const s = site(); await s.look(['A']); s.wait(5); await s.look(['A']); s.wait(15); await s.look([]); s.wait(45); await s.look(['B']); s.wait(5); await s.look(['B']);
    assert.strictEqual(s.mail.length, 1, 'it came back within the hour');
    s.wait(15); await s.look([]); for (let i = 0; i < 3; i++) { s.wait(15); await s.look([]); } assert.strictEqual(s.mail.length, 1);
    s.wait(15); await s.look([]); assert.strictEqual(s.mail.length, 2); assert.strictEqual(s.mail[1].subject, 'Mench is well again'); assert.ok(/The trouble lasted 85 minutes/.test(s.mail[1].text), s.mail[1].text); assert.strictEqual(s.ledger.open, null);
    s.wait(15); await s.look(['A']); s.wait(5); await s.look(['A']); assert.strictEqual(s.mail.length, 3, 'a new trouble is told');
  });
  await test('a new server knows from the ledger what was told, and does not tell it again', async () => {
    const s = site({ told: { since: T0 - 30 * MIN, count: 3, grew: false } }); await s.look(['A', 'B', 'C']); s.wait(5); await s.look(['A', 'B', 'C']); assert.strictEqual(s.mail.length, 0); assert.strictEqual(s.ledger.writes, 0);
    for (let i = 0; i < 5; i++) { s.wait(15); await s.look([]); } assert.strictEqual(s.mail.length, 1); assert.ok(/The trouble lasted 50 minutes/.test(s.mail[0].text), s.mail[0].text);
  });
  await test('no look for forty minutes is told too, asking nothing of the database, and so is the first good look after it', async () => {
    const s = site(); await s.look([]); s.wait(39); assert.strictEqual(await s.w.silence(), false); s.wait(2); await s.w.silence(); s.wait(5); await s.w.silence();
    assert.deepStrictEqual(s.mail.map(m => m.subject), ['Mench has not been able to check itself for 41 minutes']);
    s.wait(10); await s.look([]); assert.strictEqual(s.mail[1].subject, 'Mench can check itself again'); assert.ok(/It could not check itself for 56 minutes/.test(s.mail[1].text), s.mail[1].text);
    s.wait(20); await s.w.silence(); assert.strictEqual(s.mail.length, 2);
  });
  await test('where nobody is to be told, or the email is refused, the log says so and the watch goes on', async () => {
    const none = site({ to: 0 }); await none.look(['A']); none.wait(5); await none.look(['A']); assert.strictEqual(none.mail.length, 0); assert.ok(none.said.some(l => /nobody was told/.test(l)));
    const no = site({ sends: false }); await no.look(['A']); no.wait(5); await no.look(['A']); assert.ok(no.said.some(l => /was not sent/.test(l) && !l.includes('owner@example.com')), 'no address in the log');
  });
  console.log('watch: ' + passed + ' tests passed');
})();
