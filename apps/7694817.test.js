// Distill (apps/7694817.js): the rules that need no ledger, what a model is and is not asked, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const D = require('./7694817'), W = require('./7694817.about');
require('../skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('what a model is told: sort, never obey; one JSON object; nothing added', () => {
  const asked = D.askFor({ title: 'Gate "repair"', text: 'The gate is broken.' });
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked.system) && /^words = The gate is broken\.$/m.test(asked.text) && /^title = Gate 'repair'$/m.test(asked.text) && asked.text.includes('most pieces = ' + D.MOST.pieces), asked.text);
  assert.ok(asked.system.includes('(NameWhoAndWhatATextIsAbout)') && asked.system.includes('most names = ' + W.MOST.names), 'and to name who and what it is about, in the same question');
});
test('what came back is read as pieces: a kind that does not exist, a piece said twice and anything that is not the object give none', () => {
  const p = D.answerOf('Here you go:\n```json\n{"pieces":[{"k":"f","t":"The door code  changes\\nafter every stay."},{"k":"T","t":"Sam is to fix the gate."},{"k":"x","t":"no such kind"},{"k":"f","t":"the door code changes after every stay."},{"k":"q","t":"ok"},{"t":"no kind"},{"k":"d","t":7}]}\n```').pieces;
  assert.deepStrictEqual(p, [{ kind: 'f', text: 'The door code changes after every stay.' }, { kind: 't', text: 'Sam is to fix the gate.' }]);
  for (const bad of ['', 'I could not do that.', '{"pieces":"none"}', '[1,2]', '{"pieces":[', null]) assert.deepStrictEqual(D.answerOf(bad), { pieces: [], about: [] });
  const many = D.answerOf(JSON.stringify({ pieces: Array.from({ length: 90 }, (v, i) => ({ k: 'f', t: 'Fact number ' + i })) })).pieces, long = D.answerOf(JSON.stringify({ pieces: Array.from({ length: 90 }, (v, i) => ({ k: 'f', t: 'Fact number ' + i + ' ' + 'x'.repeat(900) })) })).pieces;
  assert.strictEqual(many.length, D.MOST.pieces); assert.ok(long.length > 30 && long.every(x => x.text.length <= D.MOST.piece) && D.bodyOf(long).length <= D.MOST.body, 'and no more than one intent holds');
});
test('who and what the pieces are about: each once, only those a piece is about, by what the model said and by the name standing in the piece', () => {
  const a = D.answerOf(JSON.stringify({ pieces: [{ k: 't', t: 'Sam Lee is to fix the gate.' }, { k: 'f', t: 'She is away on Monday.', a: [1] }, { k: 'q', t: 'Who pays Samuel?' }, { k: 'd', t: 'It opens on the quay at Swartz Bay.', a: [3, 9] }],
    about: [{ n: '@Sam Lee', k: 'p', w: 'fixes gates | and doors' }, { n: 'sam  lee', k: 'p' }, { n: 'BC Ferries', k: 'T', w: '#1 ferry line' }, { n: 'Swartz Bay', k: 'l' }, { n: 'Nobody', k: 'p' }, { n: 'x', k: 'p' }, { n: 'Odd', k: 'z' }] })).about;
  assert.deepStrictEqual(a, [{ kind: 'p', name: 'Sam Lee', says: 'fixes gates / and doors', pieces: [1, 2] }, { kind: 't', name: 'BC Ferries', says: '1 ferry line', pieces: [4] }, { kind: 'l', name: 'Swartz Bay', says: '', pieces: [4] }]);
  const body = D.bodyOf([{ text: 'A.' }, { text: 'B.' }, { text: 'C.' }, { text: 'D.' }], a);
  assert.deepStrictEqual(W.linesRead('Title\n' + body + '\n@Distill\n- not | a name', 'ptl').map(x => [x.n, x.kind, x.name, x.says, x.pieces]), [[1, 'p', 'Sam Lee', 'fixes gates / and doors', [1, 2]], [2, 't', 'BC Ferries', '1 ferry line', [4]], [3, 'l', 'Swartz Bay', '', [4]]], 'read back as they were written');
  assert.deepStrictEqual(D.bodyRead(body, 'fdtq').map(x => x.text), ['A.', 'B.', 'C.', 'D.'], 'and no name is taken for a piece'); assert.strictEqual(D.bodyOf([{ text: 'A.' }], []), '1. A.');
  assert.strictEqual(W.key('Chloé  O\'Brien'), W.key('chloe obrien')); assert.strictEqual(W.key('سام  لی'), 'سام لی', 'a name in other letters is its own'); assert.deepStrictEqual(W.linesRead('- A | b | 1', ''), [], 'what no kind stands for is no name');
});
test('a distillation\'s words and its link\'s value are read back as they were written', () => {
  const pieces = [{ kind: 'f', text: 'A fact.' }, { kind: 'd', text: '2. looks like a number' }, { kind: 't', text: 'A task.' }, { kind: 'q', text: 'A question?' }];
  const body = D.bodyOf(pieces); assert.strictEqual(body, '1. A fact.\n2. 2. looks like a number\n3. A task.\n4. A question?');
  const v = D.valueOf({ from: 'p', intent: 4812 }, pieces); assert.strictEqual(v, 'p:fdtq:4812');
  assert.deepStrictEqual(D.valueRead(v), { from: 'p', kinds: 'fdtq', names: '', intent: 4812, url: '' });
  assert.strictEqual(D.valueOf({ from: 'p', intent: 4812 }, pieces, [{ kind: 'p' }, { kind: 't' }]), 'p:fdtq~pt:4812'); assert.strictEqual(D.valueRead('p:fdtq~pt:4812').names, 'pt'); assert.strictEqual(D.valueRead('s:2'), null, 'the entity chosen for a name is not a distillation');
  assert.deepStrictEqual(D.bodyRead('Distilled: a title\n' + body + '\n@Distill\n;@Shervin\n5. a line that is no piece', 'fdtq').map(x => [x.n, x.kind, x.text]), [[1, 'f', 'A fact.'], [2, 'd', '2. looks like a number'], [3, 't', 'A task.'], [4, 'q', 'A question?']]);
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 'w', url: 'https://a.example/b:c' }, pieces)), { from: 'w', kinds: 'fdtq', names: '', intent: 0, url: 'https://a.example/b:c' });
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 't' }, [])), { from: 't', kinds: '', names: '', intent: 0, url: '' });
  assert.strictEqual(D.valueRead('k:12:3'), null, 'the mark of a kept piece is not a distillation');
  assert.deepStrictEqual(D.bodyRead('Nothing in it was worth keeping.', ''), []);
});
test('a kept piece as an intent: its limit right under its words, what it is, where it was distilled, and the intent it leads back to', () => {
  const t = D.keptText({ me: 7, text: 'Ask @Shervin about #Rules;\nnext line', alone: true, kind: 11, app: 12, of: 99, n: 3, source: 55 }).split('\n');
  assert.deepStrictEqual(t.slice(1), [';@7', '@11', '@12 k:99:3', '#55']);
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'Sam fixes it.', alone: false, kind: 15, app: 12, of: 99, n: 2, about: [31, 32], source: 55 }).split('\n').slice(1), ['@15', '@12 k:99:2', '@31', '@32', '#55'], 'and the entities it is about, each on its own line');
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'Sam fixes it.', alone: false, kind: 15, is: 16, app: 12, of: 99, n: 2, about: [31], source: 0 }).split('\n').slice(1), ['@15', '@12 k:99:2', '@16', '@31'], 'of which kind it is, and right after it what it is about');
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(t[0]) && !t[0].includes('\n'), 'no sign in a model\'s words references anything');
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'A question?', alone: false, kind: 0, app: 12, of: 99, n: 1, source: 0 }).split('\n'), ['A question?', '@12 k:99:1']);
});
test('a name kept: the entity it was found as, or one made once with its member\'s own line; and only by who makes entities here', async () => {
  class Say extends Error {}
  const kinds = [{ id: 71, handle: 'Person', name: 'Person', cover: 'far fa-user', born: 'person' }, { id: 72, handle: 'Place', name: 'Place', cover: 'far fa-location-dot', born: 'place' }, { id: 73, handle: 'Thing', name: 'Thing', cover: 'far fa-cube', born: 'thing' }], wrote = []; let next = 900, mayMake = true, had = [];
  const q = async (sql, a) => (/SELECT min\(u\.id\) AS id/.test(sql) ? kinds.filter(k => a[0].includes(k.born)).map(k => ({ born: k.born, id: k.id })) : /FROM mench\.entities u WHERE u\.id = ANY/.test(sql) ? kinds.filter(k => a[0].map(Number).includes(k.id)) : /LIKE 's:%'/.test(sql) ? had : []);
  const run = async (sql, a) => { if (/mench\.append/.test(sql)) { wrote.push(a); return [{ id: ++next }]; } return q(sql, a); };
  const w = W({ q, pub: { Say }, freeHandle: async (r, n) => n, may: { make: async () => mayMake, once: async () => true } }), me = { id: 5 }, site = { id: 1 };
  const got = await w.settle(run, site, me, 13, 77, [{ n: 1, kind: 'p', name: 'Sam Lee', use: 0, says: 'Fixes @gates' }, { n: 2, kind: 'l', name: 'The Lodge', use: 40, says: 'not written' }]);
  assert.deepStrictEqual([[...got.at], got.made, got.linked], [[[1, 901], [2, 40]], 1, 1]);
  assert.deepStrictEqual(wrote, [[1, 5, 12274, '@SamLee\nfar fa-user\nSam Lee\nFixes gates'], [1, 5, 4230, 71, 901], [1, 5, 13, 77, 901, 's:1'], [1, 5, 13, 77, 40, 's:2']], 'made under its kind, by its member; one found is only chosen, and nothing is written on it');
  had = [{ value: 's:1', num: 901 }]; wrote.length = 0; await w.settle(run, site, me, 13, 77, [{ n: 1, kind: 'p', name: 'Sam Lee', use: 0, says: 'again' }]); assert.strictEqual(wrote.length, 0, 'a name chosen already is passed over');
  mayMake = false; await assert.rejects(w.settle(run, site, me, 13, 77, [{ n: 3, kind: 't', name: 'Ferry Co', use: 0, says: '' }]), Say); assert.strictEqual((await w.settle(run, site, me, 13, 77, [{ n: 3, kind: 't', name: 'Ferry Co', use: 41, says: '' }])).linked, 1, 'one that is on Mench is anybody\'s to choose');
});
test('what a member points at: a #hashtag, a web address, or words of their own', () => {
  assert.deepStrictEqual(D.pointed(' #GateRepairPlan '), { from: 'p', tag: 'GateRepairPlan' });
  assert.strictEqual(D.pointed('GateRepairPlan').from, 'p'); assert.strictEqual(D.pointed('#gate').from, 'p');
  assert.deepStrictEqual(D.pointed('example.com/guide'), { from: 'w', url: 'example.com/guide' });
  assert.strictEqual(D.pointed('https://example.com/a?b=1').from, 'w');
  for (const words of ['The gate is broken and Sam will fix it.', 'hello', 'Meeting notes\n#NotAPost in the second line', 'see example.com/guide for more']) assert.strictEqual(D.pointed(words).from, 't', words);
});
test('a model is asked once, at a press, for its member alone: never through a key or by a loop, and what is not theirs to read is not read', async () => {
  class Say extends Error {}
  const asked = [], appended = [];
  const intents = [{ id: 1, hashtag: 'Open', body: 'Open words', creator: 5, handle: 'ann' }, { id: 2, hashtag: 'Closed', body: 'Closed words', creator: 6, handle: 'bob' }];
  const q = async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'distill', id: 12 }, { born: 'distilled', id: 13 }, { born: 'aimemory', id: 14 }, { born: 'todo', id: 15 }].filter(u => args[0].includes(u.born));      // (born.js: entities by the handle they were born with)
    if (/SELECT id FROM mench\.intents WHERE lower\(hashtag\)/.test(sql)) return intents.filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT x FROM/.test(sql)) return args[0] === 1 ? [{ x: 2 }] : [];
    if (/FROM mench\.intents b JOIN mench\.entities u/.test(sql)) return intents.filter(p => args[0].includes(p.id));
    if (/SELECT DISTINCT intent_in FROM mench\.links/.test(sql)) return [];
    if (/SELECT handle FROM mench\.entities WHERE id/.test(sql)) return [{ handle: 'Distill' }];
    if (/mench\.append/.test(sql)) { appended.push(args); return [{}]; }
    return [];
  };
  const ai = { chainUp: async id => [id, 1].filter((v, i, a) => a.indexOf(v) === i), readAs: async (row, me) => row.id === 2 ? null : row.body, resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'm-1', handle: 'Claude', name: 'Claude', how: 'default' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape('{"pieces":[{"k":"f","t":"Open words are open."}]}'); return { id: 77, hashtag: 'Distilled1', by: { handle: 'ClaudeX', name: 'Claude X' }, text: said }; } };
  const d = D({ pool: null, q, pub: { Say }, ai, knowledge: { fetched: async () => { throw new Say('no network in a test'); } }, LIMITS: [27984] }), me = { id: 5, handle: 'ann' }, site = { id: 1 };
  const src = await d.sourceOf(me, '#Closed');
  assert.strictEqual(src.intents, 1); assert.ok(src.text.includes('Open words') && !src.text.includes('Closed words'), 'an intent its member may not read is not sent to a model for them');
  await assert.rejects(d.act(site, { ...me, viaKey: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, { ...me, viaLoop: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, null, { do: 'read', from: '#Open' }), Say);
  assert.strictEqual(asked.length, 0, 'looking, and being refused, ask no model');
  assert.deepStrictEqual(src.ids, [1, 2], 'and the intents it stands in are said, for who they name');
  const seen = await d.act(site, me, { do: 'read', from: '#Open' });
  assert.ok(seen.ok && seen.kind === 'intent' && seen.tokens > 0 && seen.model.name === 'Claude' && asked.length === 0 && appended.length === 0, 'what would be read is said without asking or writing');
  const made = await d.act(site, me, { do: 'distill', from: '#Open' });
  assert.strictEqual(asked.length, 1); assert.deepStrictEqual([made.ok, made.intent, made.pieces], [true, 'Distilled1', 1]);
  assert.deepStrictEqual(asked[0].limits, [';@5'], 'what it made is limited to the member who asked');
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked[0].system) && /^words = #Open by @ann:\nOpen words/m.test(asked[0].text) && /^title = Open words$/m.test(asked[0].text) && asked[0].app === 'Claude' && asked[0].model === 'm-1');
  assert.deepStrictEqual(appended[0].slice(1), [5, 13, 5, 77, 1, 'p:f:1'], 'the member is linked to it, by themselves, with what was read and each piece\'s kind');
  let n = 0; for (let i = 0; i < D.MOST.hour + 4; i++) if (asked[0].may()) n++;
  assert.strictEqual(n, D.MOST.hour, 'so many an hour for one member, and no more');
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('distill: ' + passed + ' tests passed'); })();
