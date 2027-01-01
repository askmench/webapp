// Which of what guides an agent disagree (apps/7694826.disagree.js). Run: node apps/7694826.disagree.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), D = require('./7694826.disagree'), S = require('../skills'); S.stub();
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
(async () => {
  const parts = [['rule', 'NoMoney', 'Never promise money'], ['skill', 'Refund', 'Refund a night at once'], ['skill', 'Early', 'Say yes to an early arrival']].map(([kind, tag, title]) => ({ kind, tag, title, words: title + '\n\nAlways.' }));
  await test('a model names them by the numbers it was shown; what it was not shown, one with itself and the same two twice are left out', () => {
    const raw = '```json\n' + JSON.stringify({ pairs: [{ a: 1, b: 2, why: 'A guest asks for a night back:\n the skill pays, the rule forbids it.', fix: 'Have the skill ask a person.' }, { a: 2, b: 1, why: 'again' }, { a: 3, b: 3, why: 'itself' }, { a: 1, b: 9, why: 'not shown' }, { a: 1, b: 3 }] }) + '\n```', got = D.pairsOf(raw, parts);
    assert.deepStrictEqual(got.map(p => [p.a.tag, p.b.tag, p.why, p.fix]), [['NoMoney', 'Refund', 'A guest asks for a night back: the skill pays, the rule forbids it.', 'Have the skill ask a person.']]); assert.deepStrictEqual([D.pairsOf('{"pairs": []}', parts), D.pairsOf('no idea', parts), D.pairsOf('{"x": 1}', parts)], [[], null, null]);
    assert.strictEqual(D.saidOf(got), '“Never promise money” and “Refund a night at once”: A guest asks for a night back: the skill pays, the rule forbids it. Have the skill ask a person.'); assert.strictEqual(D.saidOf([]), 'Nothing here disagrees.');
  });
  class Say extends Error {} class Refuse extends Error {} const asked = [], me = { id: 1, handle: 'Ann' };
  const d = D({ ai: { resolveModel: async (who, to) => (to === 'none' ? null : { app: { handle: 'Claude' }, model: 'm1' }), aside: async (site, who, o) => { assert.ok(o.may()); asked.push(o); const text = o.reshape('{"pairs": [{"a": 1, "b": 2, "why": "They clash.", "fix": ""}]}'); return { text, hashtag: 'Found', more: o.more(text), by: { handle: 'm1', name: 'M1' }, cost: 0.01 }; } }, parts: async (who, handle) => ({ agent: { handle, name: 'Turnover' }, parts: handle === 'Empty' ? parts.slice(0, 1) : parts }), Say, Refuse });
  await test('a press asks one question with everything that guides it, keeps what came of it for whoever asked alone, and leads from there to each it names', async () => {
    const r = await d.find({ id: 9 }, me, { agent: 'Turnover' }); assert.deepStrictEqual([r.looked, r.pairs.map(p => [p.a.tag, p.b.tag]), r.kept, asked.length], [3, [['NoMoney', 'Refund']], 'Found', 1]); const o = asked[0]; assert.ok(/number = 2/.test(o.system + o.text) && /Refund a night at once/.test(o.system + o.text)); assert.deepStrictEqual([o.limits, o.refs, o.more()], [[';@1'], ['Turnover'], ['#NoMoney', '#Refund']]);
  });
  await test('nothing is asked where there is nothing to compare, by nobody who is not signed in, through no key, and without a model of their own', async () => {
    assert.deepStrictEqual((await d.find({ id: 9 }, me, { agent: 'Empty' })).pairs, []); assert.strictEqual(asked.length, 1); await assert.rejects(d.find({ id: 9 }, null, { agent: 'Turnover' }), Refuse); await assert.rejects(d.find({ id: 9 }, { ...me, viaKey: true }, { agent: 'Turnover' }), Say); await assert.rejects(d.find({ id: 9 }, me, { agent: 'Turnover', to: 'none' }), Say); assert.strictEqual(asked.length, 1);
  });
  if (!process.exitCode) console.log('what disagrees: ' + passed + ' tests passed');
})();
