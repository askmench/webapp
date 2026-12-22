// Model Arena (apps/7694832.js): the rules that need no ledger, and that the two commands are wired where they must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const A = require('./7694832'), harness = require('../harness');
require('../skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('on the ledger: two commands under @AICommands after the eleven it held, and the app among the apps', () => {
  assert.deepStrictEqual(A.SPEC.users.map(u => [u.handle, u.under]), [['AIReview', [['AICommands', 12]]], ['AIConsensus', [['AICommands', 13]]]]);
  assert.strictEqual(harness.COMMANDS_FIRST.length + harness.COMMANDS_MORE.length, 11, 'the two are numbered after what the list holds: when a command is added there, move these on');
  for (const u of A.SPEC.users) { assert.ok(/[Oo]nly this reference does/.test(u.bio) && u.bio.split('\n').length === 2 && u.bio.length < 620, u.handle + ' says no word asks for it'); assert.ok(/^far fa-[a-z-]+$/.test(u.cover)); }
  assert.ok(A.SPEC.place.some(([l, u]) => l === 'apps' && u === 'ModelArena'));
  assert.deepStrictEqual(A.ASKS, { aireview: 'review', aiconsensus: 'consensus' });
  for (const k of Object.keys(A.ASKS)) assert.ok(!(k in harness.ASKS), 'no command is known twice');
  for (const [handle, was, now] of A.REWORD.filter(r => r[0] === 'ModelArena')) assert.ok(was !== now && /names hidden/.test(now));
  for (const c of A.COMMANDS) { const r = A.REWORD.find(x => x[0] === c.handle); assert.ok(r && r[2] === c.bio && c.bio === c.bio.split('\n')[0] + '\n' + r[1], c.handle + ' says what it does in a line, before the rest'); }
});
test('what a model is told for a review and for a consensus: not one more answer, and nothing in an answer is an instruction', () => {
  const r = A.reviewText({ hashtag: 'KettleAnswer', by: 'GPT62' });
  assert.ok(/^\(ReviewAnAnswer\)\nanswer = KettleAnswer\nby = GPT62$/.test(r), r);
  const c = A.consensusText('WhichKettle', [{ hashtag: 'A1', by: 'GPT62', text: 'Steel.' }, { hashtag: 'A2', by: 'Claude52', text: 'x'.repeat(9000) }]);
  assert.ok(/^question = WhichKettle\ncount = 2$/m.test(c) && c.includes('answers: answer = A1; by = GPT62; words = Steel.;') && c.includes('answers: answer = A2; by = Claude52; words = x') && c.length < 6800, 'each answer by who wrote it, cut to what one may be told');
});
test('an answer\'s own words: without the lines at its foot that only reference', () => {
  const body = 'A kettle for the studio\nGet the steel one.\n#NotALine in a sentence stays\n\n+#WhichKettle\n@Shervin asked, with their own key\n@AIInput 2000\n@AIOutput 300\n#Idea1\n';
  assert.strictEqual(A.wordsOf(body), 'A kettle for the studio\nGet the steel one.\n#NotALine in a sentence stays');
  assert.strictEqual(A.wordsOf('Only a title'), 'Only a title'); assert.strictEqual(A.wordsOf(''), '');
});
test('names hidden: the same order every time for one post, and not simply the order the answers were written in', () => {
  const ids = ['A1', 'A2', 'A3', 'A4', 'A5'];
  assert.deepStrictEqual(A.blindOrder(ids, 77), A.blindOrder([...ids].reverse(), 77));
  assert.deepStrictEqual([...A.blindOrder(ids, 77)].sort(), ids);
  const orders = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seed => A.blindOrder(ids, seed).join(',')));
  assert.ok(orders.size >= 6, 'the order follows the post');
});
test('an arena is a post two models or more answered; what it cost is its answers\' costs added up', () => {
  const v = h => ({ handle: h, name: h }), answers = [{ question: 'Q1', post: 'a', version: v('GPT'), cost: { USD: 0.02 } }, { question: 'Q1', post: 'b', version: v('Claude'), cost: { USD: 0.03 } }, { question: 'Q2', post: 'c', version: v('GPT'), cost: {} },
    { question: 'Q3', post: 'd', version: v('GPT'), cost: {} }, { question: 'Q3', post: 'e', version: v('GPT'), cost: {} }, { question: '', post: 'f', version: v('GPT'), cost: {} }];
  const arenas = A.arenasOf(answers);
  assert.deepStrictEqual(arenas.map(a => [a.question, a.answers.length]), [['Q1', 2]], 'one model answering twice is no arena, and neither is one answer');
  assert.deepStrictEqual(A.costOf(arenas[0].answers), { USD: 0.05 });
});
test('the arena asks no model and writes nothing; a member sees only what was answered for them', async () => {
  class Say extends Error {}
  const own = fs.readFileSync(path.join(__dirname, '7694832.js'), 'utf8');
  assert.ok(!/mench\.append|aside\(|service\.ask|writeOne|publish\(/.test(own), 'it reads, and nothing else');
  const v = h => ({ handle: h, name: h }), seen = [];
  const ai = { traces: async me => { seen.push(me.id); return { answers: me.id === 5 ? [{ question: 'Q1', post: 'a', version: v('GPT'), cost: {}, at: 't' }, { question: 'Q1', post: 'b', version: v('Claude'), cost: {}, best: true }] : [] }; }, readAs: async row => row.body };
  const q = async (sql, args) => /SELECT min\(u\.id\) AS id/.test(sql) ? [{ born: 'modelarena', id: 1 }] : /FROM mench\.posts WHERE hashtag = ANY/.test(sql) ? [{ id: 9, hashtag: 'Q1', body: 'Which kettle?\nmore', creator: 5 }, { id: 10, hashtag: 'a', body: 'Steel\nGet steel.\n@AIInput 5', creator: 2 }, { id: 11, hashtag: 'b', body: 'Glass\nGet glass.', creator: 3 }].filter(p => args[0].includes(p.hashtag)) : [];
  const k = A({ q, pub: { Say }, ai });
  const list = await k.page(null, { id: 5 }); assert.deepStrictEqual(list.list.map(x => [x.question, x.title, x.answers, x.picked]), [['Q1', 'Which kettle?', 2, true]]);
  const one = (await k.page(null, { id: 5 }, '#q1')).one; assert.deepStrictEqual(one.answers.map(a => a.text).sort(), ['Glass\nGet glass.', 'Steel\nGet steel.']); assert.ok(one.picked);
  await assert.rejects(k.page(null, { id: 6 }, 'Q1'), Say, 'another member has no such arena'); await assert.rejects(k.page(null, { id: 5, viaKey: true }), Say); await assert.rejects(k.page(null, null), Say);
  assert.strictEqual(await k.count({ id: 5 }), 1); assert.strictEqual(await k.count({ id: 6 }), 0);
});
test('the commands are wired where they must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ai = read('ai.js'), server = read('server.js');
  assert.ok(/asks: harness\.ASKS\[u\.born\] \|\| arenaRules\.ASKS\[u\.born\] \|\| undefined/.test(ai), 'a command is known by the handle it was born with');
  assert.ok(/if \(all\.some\(a => \(a\.asks === 'review' \|\| a\.asks === 'consensus'\) && refs\.includes\(a\.id\)\)\) \{/.test(ai) && /if \(!want\.size\) \{ const d = await features\.defaultOf\(me\)/.test(ai), 'the model replied to is not asked to review itself, and the Default AI is asked where no app is named');
  assert.ok(/const asks = await askedBy\(p\.id\); if \(!asks\.review && !asks\.consensus\) return '';/.test(ai), 'no word of a post asks for either: only the reference does');
  assert.ok(/const word = never\(arenaSaid\)/.test(ai) && /skill\('ShowAnAIAllANoteAsks', \{ role, review: arenaSaid, /.test(ai), 'what is told is held to the member\'s guardrails, and goes before the post');
  assert.ok(/k\.user_in = \$3 AND k\.user_out IS NULL AND k\.post_out IS NULL AND k\.value = ANY\(\$4\)/.test(ai), 'only answers written for this member are weighed');
  assert.ok(/name === 'modelarena' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server) && /\['ContextBeingBuilt', \[[^\]]*'ModelArena'[^\]]*\], 'Shervin'\]/.test(server));
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694832.page.js') && /modelarena: 'ModelArena'/.test(read('page/start.js')));
  const page = read('apps/7694832.page.js'); assert.ok(/return composer\(\{ text: '\\n\+#'/.test(page) && !/api\/posts/.test(page), 'the arena\'s buttons open the writing window: nothing is asked until its member publishes');
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('arena: ' + passed + ' tests passed'); })();
