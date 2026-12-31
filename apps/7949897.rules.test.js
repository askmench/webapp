// Rules (apps/7949897.rules.js): an intent read into what it asks and what follows, and where it holds
'use strict';
const assert = require('assert'), rules = require('./7949897.rules');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n', e); process.exitCode = 1; } };
const WHEN = new Map([[1, 'behind'], [2, 'next30']]), DOES = new Map([[3, 'base'], [4, 'sync'], [5, 'look']]);
// a Mench of a few intents: { id, body, creator, lines: [[entity, value]] }
const world = intents => async (sql, args) => /FROM mench\.active_links l JOIN/.test(sql) ? intents.filter(p => args[1].includes(p.creator)).map(p => ({ id: String(p.id), hashtag: 'R' + p.id, body: p.body }))
  : intents.flatMap(p => p.lines.map(([entity, value]) => ({ intent_in: String(p.id), entity_in: String(entity), value }))).filter(l => args[0].includes(Number(l.intent_in)));
const read = (...intents) => rules.read(world(intents), { of: 9, when: WHEN, does: DOES, by: [7] });
(async () => {
  await test('a line is a condition, or what follows, by the entity it opens with and the sign of its value', () => {
    assert.deepStrictEqual(['>= 15', '<60%', '≤ -3', '= 0', '15', 'under 15', '', null].map(v => rules.asked('k', v)), [{ key: 'k', op: '>=', n: 15 }, { key: 'k', op: '<', n: 60 }, { key: 'k', op: '<=', n: -3 }, { key: 'k', op: '=', n: 0 }, null, null, null, null]);
    assert.deepStrictEqual(['-10%', '+ 8 %', '−2.5%', '1', '100%', '', 'a little'].map(v => rules.follows('k', v)), [{ key: 'k', by: -10 }, { key: 'k', by: 8 }, { key: 'k', by: -2.5 }, { key: 'k', to: 1 }, { key: 'k', to: 100 }, { key: 'k' }, null]);
  });
  await test('an intent is read into its title, why it says so, its conditions and what follows, in the order it says them', async () => {
    const [r] = await read({ id: 11, creator: 7, body: 'Lower the price\n\nIt fills too slowly.\nThe price holds guests back.\n\n@1 >= 15\n@2 < 60\n@3 -10%\n@9', lines: [[1, '>= 15'], [2, '< 60'], [3, '-10%'], [9, null]] });
    assert.deepStrictEqual(r, { id: 11, h: 'R11', title: 'Lower the price', about: 'It fills too slowly. The price holds guests back.', when: [{ key: 'behind', op: '>=', n: 15 }, { key: 'next30', op: '<', n: 60 }], does: [{ key: 'base', by: -10 }], odd: [] });
  });
  await test('it holds where every condition does, and says what each measure is', async () => {
    const [r] = await read({ id: 11, creator: 7, body: 'A\n@1\n@2\n@3', lines: [[1, '>= 15'], [2, '< 60'], [3, '-10%']] });
    assert.deepStrictEqual(rules.holds(r, { behind: 20, next30: 40 }), [{ key: 'behind', op: '>=', n: 15, is: 20 }, { key: 'next30', op: '<', n: 60, is: 40 }]);
    for (const is of [{ behind: 14, next30: 40 }, { behind: 20, next30: 60 }, { behind: 20 }, { behind: 20, next30: null }, {}]) assert.strictEqual(rules.holds(r, is), null);
  });
  await test('a rule with a line that means nothing here holds nowhere, and says which', async () => {
    const [r] = await read({ id: 12, creator: 7, body: 'A\n@1\n@3', lines: [[1, 'a lot'], [2, '< 60'], [3, '-10%']] });
    assert.deepStrictEqual(r.odd, [{ id: 1, value: 'a lot' }]); assert.strictEqual(rules.holds(r, { behind: 99, next30: 1 }), null);
    const [bare] = await read({ id: 13, creator: 7, body: 'A\n@3', lines: [[3, '-10%']] }); assert.strictEqual(rules.holds(bare, {}), null, 'one that asks for nothing would hold everywhere');
  });
  await test('only those of whom the caller names, and an intent that names the kind and no line of it is none', async () => {
    assert.deepStrictEqual((await read({ id: 1, creator: 8, body: 'A', lines: [[1, '> 1'], [3, '-1%']] }, { id: 2, creator: 7, body: 'About the rules', lines: [[9, null]] }, { id: 3, creator: 7, body: 'B', lines: [[1, '> 1'], [5, null]] })).map(r => [r.id, r.does]), [[3, [{ key: 'look' }]]]);
    assert.deepStrictEqual(await rules.read(async () => { throw new Error('asked'); }, { of: 0, when: WHEN, does: DOES, by: [7] }), []);
  });
  console.log('rules: ' + passed + ' tests passed');
})();
