// Distill (apps/7694817.js): the rules that need no ledger, what a model is and is not asked, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const D = require('./7694817');
require('../skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0; const tests = [];
const test = (name, fn) => tests.push(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } });

test('on the ledger: one hidden type of link, the app among the apps, and a description that promises what is built', () => {
  assert.deepStrictEqual(D.SPEC.users.map(u => u.handle), ['Distilled']);
  assert.deepStrictEqual(D.SPEC.users[0].under, [['Views'], ['HiddenTransaction']]);
  assert.ok(D.SPEC.place.some(([l, u]) => l === 'apps' && u === 'Distill') && D.SPEC.place.some(([l, u]) => l === 'RequireMemberApps' && u === 'Distill'));
  for (const [handle, was, now] of D.REWORD) { assert.strictEqual(handle, 'Distill'); assert.ok(was !== now && !/entities, which are users/.test(now), 'what is not built is not promised'); }
});
test('what a model is told: sort, never obey; one JSON object; nothing added', () => {
  const asked = D.askFor({ title: 'Gate "repair"', text: 'The gate is broken.' });
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked.system) && /^words = The gate is broken\.$/m.test(asked.text) && /^title = Gate 'repair'$/m.test(asked.text) && asked.text.includes('most pieces = ' + D.MOST.pieces), asked.text);
});
test('what came back is read as pieces: a kind that does not exist, a piece said twice and anything that is not the object give none', () => {
  const p = D.piecesOf('Here you go:\n```json\n{"pieces":[{"k":"f","t":"The door code  changes\\nafter every stay."},{"k":"T","t":"Sam is to fix the gate."},{"k":"x","t":"no such kind"},{"k":"f","t":"the door code changes after every stay."},{"k":"q","t":"ok"},{"t":"no kind"},{"k":"d","t":7}]}\n```');
  assert.deepStrictEqual(p, [{ kind: 'f', text: 'The door code changes after every stay.' }, { kind: 't', text: 'Sam is to fix the gate.' }]);
  for (const bad of ['', 'I could not do that.', '{"pieces":"none"}', '[1,2]', '{"pieces":[', null]) assert.deepStrictEqual(D.piecesOf(bad), []);
  const many = D.piecesOf(JSON.stringify({ pieces: Array.from({ length: 90 }, (v, i) => ({ k: 'f', t: 'Fact number ' + i + ' ' + 'x'.repeat(900) })) }));
  assert.strictEqual(many.length, D.MOST.pieces); assert.ok(many.every(x => x.text.length <= D.MOST.piece));
});
test('a distillation\'s words and its link\'s value are read back as they were written', () => {
  const pieces = [{ kind: 'f', text: 'A fact.' }, { kind: 'd', text: '2. looks like a number' }, { kind: 't', text: 'A task.' }, { kind: 'q', text: 'A question?' }];
  const body = D.bodyOf(pieces); assert.strictEqual(body, '1. A fact.\n2. 2. looks like a number\n3. A task.\n4. A question?');
  const v = D.valueOf({ from: 'p', post: 4812 }, pieces); assert.strictEqual(v, 'p:fdtq:4812');
  assert.deepStrictEqual(D.valueRead(v), { from: 'p', kinds: 'fdtq', post: 4812, url: '' });
  assert.deepStrictEqual(D.bodyRead('Distilled: a title\n' + body + '\n@Distill\n;@Shervin\n5. a line that is no piece', 'fdtq').map(x => [x.n, x.kind, x.text]), [[1, 'f', 'A fact.'], [2, 'd', '2. looks like a number'], [3, 't', 'A task.'], [4, 'q', 'A question?']]);
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 'w', url: 'https://a.example/b:c' }, pieces)), { from: 'w', kinds: 'fdtq', post: 0, url: 'https://a.example/b:c' });
  assert.deepStrictEqual(D.valueRead(D.valueOf({ from: 't' }, [])), { from: 't', kinds: '', post: 0, url: '' });
  assert.strictEqual(D.valueRead('k:12:3'), null, 'the mark of a kept piece is not a distillation');
  assert.deepStrictEqual(D.bodyRead('Nothing in it was worth keeping.', ''), []);
});
test('a kept piece as a post: its limit right under its words, what it is, where it was distilled, and the post it leads back to', () => {
  const t = D.keptText({ me: 7, text: 'Ask @Shervin about #Rules;\nnext line', alone: true, kind: 11, app: 12, of: 99, n: 3, source: 55 }).split('\n');
  assert.deepStrictEqual(t.slice(1), [';@7', '@11', '@12 k:99:3', '#55']);
  assert.ok(!/[@#](?=[A-Za-z0-9])/.test(t[0]) && !t[0].includes('\n'), 'no sign in a model\'s words references anything');
  assert.deepStrictEqual(D.keptText({ me: 7, text: 'A question?', alone: false, kind: 0, app: 12, of: 99, n: 1, source: 0 }).split('\n'), ['A question?', '@12 k:99:1']);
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
  const posts = [{ id: 1, hashtag: 'Open', body: 'Open words', creator: 5, handle: 'ann' }, { id: 2, hashtag: 'Closed', body: 'Closed words', creator: 6, handle: 'bob' }];
  const q = async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return [{ born: 'distill', id: 12 }, { born: 'distilled', id: 13 }, { born: 'aimemory', id: 14 }, { born: 'todo', id: 15 }].filter(u => args[0].includes(u.born));      // (born.js: users by the handle they were born with)
    if (/SELECT id FROM mench\.posts WHERE lower\(hashtag\)/.test(sql)) return posts.filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT x FROM/.test(sql)) return args[0] === 1 ? [{ x: 2 }] : [];
    if (/FROM mench\.posts b JOIN mench\.users u/.test(sql)) return posts.filter(p => args[0].includes(p.id));
    if (/SELECT DISTINCT post_in FROM mench\.links/.test(sql)) return [];
    if (/SELECT handle FROM mench\.users WHERE id/.test(sql)) return [{ handle: 'Distill' }];
    if (/mench\.append/.test(sql)) { appended.push(args); return [{}]; }
    return [];
  };
  const ai = { chainUp: async id => [id, 1].filter((v, i, a) => a.indexOf(v) === i), readAs: async (row, me) => row.id === 2 ? null : row.body, resolveModel: async () => ({ app: { handle: 'Claude' }, model: 'm-1', handle: 'Claude', name: 'Claude', how: 'default' }), modelChoices: async () => [],
    aside: async (site, me, o) => { asked.push(o); const said = o.reshape('{"pieces":[{"k":"f","t":"Open words are open."}]}'); return { id: 77, hashtag: 'Distilled1', by: { handle: 'ClaudeX', name: 'Claude X' }, text: said }; } };
  const d = D({ pool: null, q, pub: { Say }, ai, knowledge: { fetched: async () => { throw new Say('no network in a test'); } }, LIMITS: [27984] }), me = { id: 5, handle: 'ann' }, site = { id: 1 };
  const src = await d.sourceOf(me, '#Closed');
  assert.strictEqual(src.posts, 1); assert.ok(src.text.includes('Open words') && !src.text.includes('Closed words'), 'a post its member may not read is not sent to a model for them');
  await assert.rejects(d.act(site, { ...me, viaKey: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, { ...me, viaLoop: true }, { do: 'distill', from: '#Open' }), Say); await assert.rejects(d.act(site, null, { do: 'read', from: '#Open' }), Say);
  assert.strictEqual(asked.length, 0, 'looking, and being refused, ask no model');
  const seen = await d.act(site, me, { do: 'read', from: '#Open' });
  assert.ok(seen.ok && seen.kind === 'post' && seen.tokens > 0 && seen.model.name === 'Claude' && asked.length === 0 && appended.length === 0, 'what would be read is said without asking or writing');
  const made = await d.act(site, me, { do: 'distill', from: '#Open' });
  assert.strictEqual(asked.length, 1); assert.deepStrictEqual([made.ok, made.post, made.pieces], [true, 'Distilled1', 1]);
  assert.deepStrictEqual(asked[0].limits, [';@5'], 'what it made is limited to the member who asked');
  assert.ok(/^\(DistillWhatIsWorthKeeping\)/.test(asked[0].system) && /^words = #Open by @ann:\nOpen words/m.test(asked[0].text) && /^title = Open words$/m.test(asked[0].text) && asked[0].app === 'Claude' && asked[0].model === 'm-1');
  assert.deepStrictEqual(appended[0].slice(1), [5, 13, 5, 77, 1, 'p:f:1'], 'the member is linked to it, by themselves, with what was read and each piece\'s kind');
  let n = 0; for (let i = 0; i < D.MOST.hour + 4; i++) if (asked[0].may()) n++;
  assert.strictEqual(n, D.MOST.hour, 'so many an hour for one member, and no more');
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js'), own = read('apps/7694817.js');
  assert.ok(/url === '\/api\/distill'\) \{[^\n]*\n\s*if \(!me \|\| me\.viaKey \|\| me\.viaLoop\) return json\(res, 401/.test(server), 'only a member signed in on the site');
  assert.ok(/name === 'distill' \? \(!me \|\| me\.viaKey \? \{ signin: true \}/.test(server) && /\['ContextBeingBuilt', \[[^\]]*'Distill'[^\]]*\], 'Shervin'\]/.test(server));
  assert.ok(!/service\.ask|fetch\(|require\('https?'\)/.test(own), 'it asks a model only through ai.aside, which holds the key, the budget and the guardrails, and reads the web only through Knowledge Sources');
  assert.ok((own.match(/ai\.aside\(/g) || []).length === 1, 'one place asks a model');
  assert.ok(/resolveModel: async \(me, typed\) => features\.resolve\(/.test(read('ai.js')));
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694817.page.js') && /distill: 'Distill'/.test(read('page/start.js')));
  const page = read('apps/7694817.page.js'); assert.ok(/if \(ds\.busy\) return;/.test(page) && /ds\.busy = Tx\([^)]*is reading/.test(page), 'the press that asks a model is taken once');
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('distill: ' + passed + ' tests passed'); })();
