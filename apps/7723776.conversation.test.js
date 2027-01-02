// node apps/7723776.conversation.test.js: what of a conversation is told to an AI, and in what length
'use strict';
const { SAID } = require('./3895805.tally');      // what stands beside whoever asked
const assert = require('assert');
const talks = require('./7723776.conversation'), PAGE = require('../named')({ page: 'KnowledgePage' }, { marks: true }).page;
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const quiet = new Set([10, 11, 12]), says = new Set([SAID.asked, SAID.paid]);
const own = body => talks.own(body, { quiet, says });

(async () => {
  await test('an answer is told in its own words: not what it took, whom it answered or who asked', () => {
    assert.strictEqual(own('Quartz\nIt needs no sealing.\n+#501\n#502\n#503\n@1 ' + SAID.asked + '\n@10 4120\n@11 0.0006\n;@7'), 'Quartz\nIt needs no sealing.');
    assert.strictEqual(own('Ranked\n@55 1\n@56 2\n@12 Found nothing to rank here\n@1 ' + SAID.asked), 'Ranked\n@55 1\n@56 2', 'a thing of a ranking and its place stay');
  });
  await test('an intent a person wrote keeps the words after a command, and loses a command that is only a number or stands alone', () => {
    assert.strictEqual(own('@12 these three hotels\n@10 0.10\n@11'), '@12 these three hotels');
    assert.strictEqual(own('See #501 for the plan\n#501 the plan\n+#500'), 'See #501 for the plan\n#501 the plan');
    assert.strictEqual(own(null), '');
    assert.deepStrictEqual(talks.aloneIn(['When is it?\n@12\n@7 Friday\n;@9\nAsk @8\n@5 ' + PAGE + ' 9f https://example.org', null]), [12, 9, 5]); assert.strictEqual(talks.own('When is it?\n@12\n@7\n@12 Friday', { alone: new Set([12]) }), 'When is it?\n@7\n@12 Friday', 'an AI model it only asked says nothing of it'); assert.strictEqual(talks.own('A guide\n@5 ' + PAGE + ' 9f https://example.org\n@6 @8 one', { alone: new Set([5, 6]) }), 'A guide\n@6 @8 one', 'nor does a mark an app finds it by');
  });
  const intent = (i, size, more) => ({ hashtag: 'N' + i, words: String(i).padEnd(size, 'x'), ideas: [], hidden: false, ...more });
  await test('a conversation of a usual length is told whole, and says so', () => {
    const f = talks.fit(Array.from({ length: 10 }, (_, i) => intent(i, i % 2 ? 3300 : 180)));
    assert.deepStrictEqual([f.intents.length, f.left, f.short, f.whole], [10, 0, 0, true]);
    assert.deepStrictEqual(talks.fit([]), { intents: [], left: 0, short: 0, whole: true, chars: 0 });
  });
  await test('of a long one the first intent and the last ones are whole, those between short, and the rest are counted where they were', () => {
    const f = talks.fit(Array.from({ length: 80 }, (_, i) => intent(i, i % 2 ? 6600 : 380, i % 2 ? { ideas: [{ hashtag: 'I' + i, words: 'an idea' }] } : {}))), all = f.intents;
    assert.ok(f.chars <= talks.MOST.all, String(f.chars));
    assert.ok(all[0].hashtag === 'N0' && !all[0].short && all[all.length - 1].hashtag === 'N79' && !all[all.length - 1].short && all[all.length - 1].ideas.length === 1);
    assert.ok(f.short > 0 && f.left > 0 && !f.whole);
    assert.strictEqual(all.reduce((a, x) => a + (x.gap || 0), 0), f.left, 'every intent left out is counted right before the next one told');
    for (const x of all.filter(y => y.short)) assert.ok(x.words.length <= talks.MOST.short && x.words.endsWith('…') && !x.ideas.length);
  });
  await test('one very long intent does not push the others out of sight', () => {
    const f = talks.fit([intent(0, 120), intent(1, 8000), intent(2, 90), intent(3, 60000)]);
    assert.ok(!f.intents[f.intents.length - 1].short && f.intents[f.intents.length - 1].hashtag === 'N3', 'what the reply is to is told whole, whatever its length');
    assert.strictEqual(f.intents[0].hashtag, 'N0');
  });
  await test('an intent its reader may not read is told as one, and a short intent between two long ones is not called shortened', () => {
    const f = talks.fit([intent(0, 100), intent(1, 59000), { ...intent(2, 100), hidden: true, words: '' }, intent(3, 900)]);
    assert.ok(f.intents.some(x => x.hidden && !x.short));
    assert.ok(!talks.fit(Array.from({ length: 30 }, (_, i) => intent(i, i % 2 ? 6600 : 180))).intents.some(x => x.short && x.words.length < 200));
  });

  // Mench's part, against a Mench of made-up rows: a question, its answer with two ideas, the second of which leads on to a step, and a reply to that idea
  const intents = { 1: ['Q', 'Which countertop?\n@9', 100], 2: ['A', 'Quartz\n+#1\n#3\n#4\n@100 ' + SAID.asked, 9], 3: ['I1', 'Quartz outlasts\n@100 ' + SAID.asked, 9], 4: ['I2', 'Granite needs care\n#6\n@100 ' + SAID.asked, 9], 6: ['S', 'Seal it\nevery year', 9], 5: ['R', 'How much care?\n+#4', 100] };
  const q = shut => async (sql, args) => {
    if (/^WITH RECURSIVE up/.test(sql)) return args[0] === 5 ? [{ id: 4, how: 'answers' }, { id: 2, how: 'holds' }, { id: 1, how: 'answers' }] : args[0] === 4 ? [{ id: 2, how: 'holds' }, { id: 1, how: 'answers' }] : [];
    if (/^SELECT l\.intent_out AS id/.test(sql)) return [{ id: 4 }];
    const row = id => ({ id, hashtag: intents[id][0], body: intents[id][1], creator: intents[id][2], handle: intents[id][2] === 9 ? 'Claude' : 'Shervin' });
    if (/^SELECT l\.intent_in AS up/.test(sql)) return [[2, 3], [2, 4], [4, 6]].filter(([up]) => args[0].includes(up)).map(([up, id]) => ({ up, ...row(id) }));
    if (/^SELECT p\.id, p\.hashtag, p\.body, p\.entity_creator AS creator, p\.version, u\.handle/.test(sql)) return args[0].map(row);
    throw new Error('not asked here: ' + sql);
  };
  const talk = (shut = []) => { const at = { q: q(shut), pub: { lookup: async () => new Map(), named: t => t }, bodies: async rows => new Map(rows.map(r => [String(r.id), r.body])), readers: { tells: async (them, ids) => new Set(ids.map(Number).filter(id => !them.open || !shut.includes(id))) }, files: async ids => new Map(ids.includes(1) ? [[1, [{ handle: 'Photo', kind: 'image' }]]] : []), quiet: async () => new Set(), says };
    return talks({ ...at, down: require('./7723776.context')(at).down }); };
  await test('a reply to one idea is told the question, the whole answer, and which of its ideas it is about', async () => {
    const r = await talk().read({ id: 100 }, 5);
    assert.deepStrictEqual(r.intents.map(x => [x.hashtag, x.by, x.answers, x.idea]), [['Q', 'Shervin', '', ''], ['A', 'Claude', 'Q', 'I2']]);
    assert.deepStrictEqual(r.intents[1].ideas.map(x => [x.hashtag, x.words]), [['I1', 'Quartz outlasts'], ['I2', 'Granite needs care\n  1 #S: Seal it\n    every year']], 'each idea with all it leads to, to the last intent');
    assert.strictEqual(r.intents[1].words, 'Quartz');
    assert.deepStrictEqual(r.intents[0].files.map(f => f.handle), ['Photo'], 'the photo of the first question is there to be shown again');
    assert.deepStrictEqual(r.ids.sort(), [1, 2, 3, 4, 6], 'and none of them is told a second time as an intent about an entity');
  });
  await test('what an intent with fewer readers says is not told to an answer everyone reads', async () => {
    const open = await talk([1]).read({ id: 100 }, 5), kept = await talk([1]).read({ id: 100 }, 5, { them: { who: [1] } });
    assert.ok(open.intents[0].hidden && open.intents[0].words === '' && !open.intents[0].files.length);
    assert.strictEqual(kept.intents[0].words.split('\n')[0], 'Which countertop?');
  });
  await test('a draft that answers an intent is told the same as the reply it will be', async () => {
    const r = await talk().read({ id: 100 }, 4, { from: true });
    assert.deepStrictEqual(r.intents.map(x => [x.hashtag, x.idea]), [['Q', ''], ['A', 'I2']]);
  });
  if (!process.exitCode) console.log('conversation: ' + passed + ' tests passed');
})();
