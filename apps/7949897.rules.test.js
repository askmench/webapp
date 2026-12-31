// Rules (apps/7949897.rules.js): an intent read into what it asks and what follows, and where it holds
'use strict';
const assert = require('assert'), rules = require('./7949897.rules'), { MENTION } = require('../ids');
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
  await test('an update of the site names what it changed, a kind of rules and what they speak of among it, and is no rule', async () => {
    const changed = require('../named')({ changed: 'ChangedByAnUpdate' }).changed, body = 'The rules say more\n@9 ' + changed + '\n@5 ' + changed, lines = [[9, changed], [5, changed], [1, changed]];
    assert.deepStrictEqual((await read({ id: 14, creator: 7, body, lines }, { id: 15, creator: 7, body: 'A\n@1 > 1\n@5', lines: [[1, '> 1'], [5, null]] })).map(r => [r.id, r.odd]), [[15, []]]);
  });
  await test('only those of whom the caller names, and an intent that names the kind and no line of it is none', async () => {
    assert.deepStrictEqual((await read({ id: 1, creator: 8, body: 'A', lines: [[1, '> 1'], [3, '-1%']] }, { id: 2, creator: 7, body: 'About the rules', lines: [[9, null]] }, { id: 3, creator: 7, body: 'B', lines: [[1, '> 1'], [5, null]] })).map(r => [r.id, r.does]), [[3, [{ key: 'look' }]]]);
    assert.deepStrictEqual(await rules.read(async () => { throw new Error('asked'); }, { of: 0, when: WHEN, does: DOES, by: [7] }), []);
  });
  await test('a field that holds words is asked what it says, or does not say, and one nobody filled says nothing', () => {
    assert.deepStrictEqual(['= Yes', '!= Yes', '≠ no', '=', '>= 3', 'Yes'].map(v => rules.saying('k', v)), [{ key: 'k', op: '=', says: 'Yes' }, { key: 'k', op: '!=', says: 'Yes' }, { key: 'k', op: '!=', says: 'no' }, null, null, null]);
    const rule = c => ({ when: [c], does: [{ key: 'base', by: -1 }], odd: [] }), at = (c, v) => !!rules.holds(rule(c), { k: v }), is = rules.saying('k', '= Yes'), not = rules.saying('k', '!= Yes');
    assert.deepStrictEqual([['yes ', at(is, 'yes ')], ['No', at(is, 'No')], [undefined, at(is)], ['Yes', at(not, 'Yes')], ['No', at(not, 'No')], [undefined, at(not)]].map(x => x[1]), [true, false, false, false, true, true]);
  });
  await test('a rule that asks for nothing holds everywhere only where its kind says what it is for', () => {
    const bare = { when: [], does: [{ key: 'base', by: -1 }], odd: [] }; assert.deepStrictEqual([rules.holds(bare, {}), rules.holds(bare, {}, { every: true }), rules.holds({ ...bare, odd: [{ id: 1 }] }, {}, { every: true })], [null, [], null]);
  });
  await test('a rule that names a space is of that space alone, where whoever runs it wrote it', async () => {
    const its = [{ id: 21, creator: 7, version: 1, body: 'For everybody', lines: [[1, '> 1'], [5, null]] }, { id: 22, creator: 8, version: 2, body: 'Of the space 40', lines: [[1, '> 1'], [5, null], [40, null, 99]] }, { id: 23, creator: 9, version: 3, body: 'Somebody else about the space 40', lines: [[1, '> 1'], [5, null], [40, null]] },
      { id: 24, creator: 9, version: 4, body: 'Somebody else for everybody', lines: [[1, '> 1'], [5, null]] }, { id: 25, creator: 7, version: 5, body: 'By whoever may change any', lines: [[1, '> 1'], [5, null], [41, null]] }];
    const q = async sql => (/FROM mench\.active_links l JOIN/.test(sql) ? its.map(p => ({ id: String(p.id), hashtag: 'R' + p.id, body: p.body, version: String(p.version), creator: String(p.creator) })) : its.flatMap(p => p.lines.map(([entity, value, type]) => ({ intent_in: String(p.id), entity_in: String(entity), value, type: String(type || MENTION) }))));
    const spaces = { now: async () => ({ byId: new Map([[40, {}], [41, {}]]) }), ran: async id => who => id === 40 && who === 8 }, got = await rules.read(q, { of: 9, when: WHEN, does: DOES, by: [7], spaces });
    assert.deepStrictEqual(got.map(r => [r.id, r.spaces, r.does.length]), [[21, [], 1], [22, [40], 1], [25, [41], 1]]);
  });
  console.log('rules: ' + passed + ' tests passed');
})();
