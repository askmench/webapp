// Model Arena (apps/7694832.js): the rules that need no ledger, and that the two commands are wired where they must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const A = require('./7694832'), harness = require('../harness');
require('../skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('what a model is told for a review and for a consensus: not one more answer, and nothing in an answer is an instruction', () => {
  const r = A.reviewText({ hashtag: 'KettleAnswer', by: 'GPT62' });
  assert.ok(/^\(ReviewAnAnswer\)\nanswer = KettleAnswer\nby = GPT62$/.test(r), r);
  const c = A.consensusText('WhichKettle', [{ hashtag: 'A1', by: 'GPT62', text: 'Steel.' }, { hashtag: 'A2', by: 'Claude52', text: 'x'.repeat(9000) }]);
  assert.ok(/^question = WhichKettle\ncount = 2$/m.test(c) && c.includes('answers: answer = A1; by = GPT62; words = Steel.;') && c.includes('answers: answer = A2; by = Claude52; words = x') && c.length < 6800, 'each answer by who wrote it, cut to what one may be told');
});
test('a check: the words an idea of it is about are the first it quotes, and a model is of another maker by who made it and not by who offers it', () => {
  assert.strictEqual(A.checkText({ hashtag: 'KettleAnswer', by: 'GPT62' }).split('\n')[1], 'answer = KettleAnswer');
  assert.deepStrictEqual(['It is 90 minutes\n\u201cabout two hours\u201d: the cleaners say 90.', 'x\n"about two hours" is too long', '\u00ab environ deux heures \u00bb : non', 'A title\n\u201c\u2026two hours in all.\u201d No.', 'Nothing is quoted here', ''].map(A.quoteOf), ['about two hours', 'about two hours', 'environ deux heures', 'two hours in all', '', '']);
  const app = who => ({ handle: 'X', service: { who } }), late = { toString: () => 'OpenAI' };
  assert.deepStrictEqual([A.makerOf(app('Anthropic'), 'claude-opus-5-6'), A.makerOf(app('OpenRouter'), 'anthropic/claude-opus-5.6'), A.makerOf(app(late), 'gpt-6'), A.makerOf(app('OpenRouter'), 'openai/gpt-6'), A.makerOf(app('xAI'), 'grok-4.7'), A.makerOf(app('OpenRouter'), 'x-ai/grok-4.7'), A.makerOf(app('OpenRouter'), 'meta-llama/muse')], ['anthropic', 'anthropic', 'openai', 'openai', 'xai', 'xai', 'meta']);
});
test('an answer\'s own words: without the lines at its foot that only reference', () => {
  const body = 'A kettle for the studio\nGet the steel one.\n#NotALine in a sentence stays\n\n+#WhichKettle\n@Shervin asked, with their own key\n@AIInput 2000\n@AIOutput 300\n#Idea1\n';
  assert.strictEqual(A.wordsOf(body), 'A kettle for the studio\nGet the steel one.\n#NotALine in a sentence stays');
  assert.strictEqual(A.wordsOf('Only a title'), 'Only a title'); assert.strictEqual(A.wordsOf(''), '');
});
test('names hidden: the same order every time for one intent, and not simply the order the answers were written in', () => {
  const ids = ['A1', 'A2', 'A3', 'A4', 'A5'];
  assert.deepStrictEqual(A.blindOrder(ids, 77), A.blindOrder([...ids].reverse(), 77));
  assert.deepStrictEqual([...A.blindOrder(ids, 77)].sort(), ids);
  const orders = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seed => A.blindOrder(ids, seed).join(',')));
  assert.ok(orders.size >= 6, 'the order follows the intent');
});
test('an arena is an intent two models or more answered; what it cost is its answers\' costs added up', () => {
  const v = h => ({ handle: h, name: h }), answers = [{ question: 'Q1', intent: 'a', version: v('GPT'), cost: { USD: 0.02 } }, { question: 'Q1', intent: 'b', version: v('Claude'), cost: { USD: 0.03 } }, { question: 'Q2', intent: 'c', version: v('GPT'), cost: {} },
    { question: 'Q3', intent: 'd', version: v('GPT'), cost: {} }, { question: 'Q3', intent: 'e', version: v('GPT'), cost: {} }, { question: '', intent: 'f', version: v('GPT'), cost: {} }];
  const arenas = A.arenasOf(answers);
  assert.deepStrictEqual(arenas.map(a => [a.question, a.answers.length]), [['Q1', 2]], 'one model answering twice is no arena, and neither is one answer');
  assert.deepStrictEqual(A.costOf(arenas[0].answers), { USD: 0.05 });
});
test('the arena asks no model and writes nothing; a member sees only what was answered for them', async () => {
  class Say extends Error {}
  const own = fs.readFileSync(path.join(__dirname, '7694832.js'), 'utf8');
  assert.ok(!/mench\.append|aside\(|service\.ask|writeOne|publish\(/.test(own), 'it reads, and nothing else');
  const v = h => ({ handle: h, name: h }), seen = [];
  const ai = { traces: async me => { seen.push(me.id); return { answers: me.id === 5 ? [{ question: 'Q1', intent: 'a', version: v('GPT'), cost: {}, at: 't' }, { question: 'Q1', intent: 'b', version: v('Claude'), cost: {}, best: true }] : [] }; }, readAs: async row => row.body };
  const q = async (sql, args) => /SELECT min\(u\.id\) AS id/.test(sql) ? [{ born: 'modelarena', id: 1 }] : /FROM mench\.intents p WHERE p\.hashtag = ANY/.test(sql) ? [{ id: 9, hashtag: 'Q1', body: 'Which kettle?\nmore', creator: 5 }, { id: 10, hashtag: 'a', body: 'Steel\nGet steel.\n@AIInput 5', creator: 2 }, { id: 11, hashtag: 'b', body: 'Glass\nGet glass.', creator: 3 }].filter(p => args[0].includes(p.hashtag)) : [];
  const k = A({ q, pub: { Say }, ai });
  const list = await k.page(null, { id: 5 }); assert.deepStrictEqual(list.list.map(x => [x.question, x.title, x.answers, x.picked]), [['Q1', 'Which kettle?', 2, true]]);
  const one = (await k.page(null, { id: 5 }, '#q1')).one; assert.deepStrictEqual(one.answers.map(a => a.text).sort(), ['Glass\nGet glass.', 'Steel\nGet steel.']); assert.ok(one.picked);
  await assert.rejects(k.page(null, { id: 6 }, 'Q1'), Say, 'another member has no such arena'); await assert.rejects(k.page(null, { id: 5, viaKey: true }), Say); await assert.rejects(k.page(null, null), Say);
  assert.strictEqual(await k.count({ id: 5 }), 1); assert.strictEqual(await k.count({ id: 6 }), 0);
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('arena: ' + passed + ' tests passed'); })();
