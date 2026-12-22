// Thread Memory (threadmemory.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const T = require('./threadmemory');
require('./skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('two hidden types of view, and the feature found by the handle it was born with', () => {
  assert.deepStrictEqual(T.SPEC.users.map(u => u.handle), ['ThreadMemoryOf', 'ThreadPin']);
  for (const u of T.SPEC.users) { assert.deepStrictEqual(u.under, [['Views'], ['HiddenTransaction']]); assert.ok(u.name && u.bio && /^fa[rsb] fa-[a-z-]+$/.test(u.cover)); }
  assert.deepStrictEqual(T.BORN, { feature: 'threadmemory', of: 'threadmemoryof', pin: 'threadpin' });
});
test('a summary is due once the conversation is longer than what the next answer is told whole, and four posts came since the last', () => {
  assert.strictEqual(T.due({ depth: 4, fresh: 4 }), false, 'two turns: the next answer is told all of it');
  assert.strictEqual(T.due({ depth: 5, fresh: 5 }), false);
  assert.strictEqual(T.due({ depth: 6, fresh: 6 }), true, 'three turns: the first post would fall out of sight');
  assert.strictEqual(T.due({ depth: 8, fresh: 2 }), false, 'two posts since the summary: still among the four told whole');
  assert.strictEqual(T.due({ depth: 10, fresh: 4 }), true);
  assert.strictEqual(T.MOST.every, T.MOST.window, 'so nothing is ever in neither: what the summary lacks is among the posts told whole');
});
test('what the model reads, and what is kept of what it wrote', () => {
  const t = T.ask({ before: 'They want a quote.', posts: [{ by: '@Ann', text: 'How much for 20?' }, { by: 'Bot', text: 'x'.repeat(5000) }], skipped: 3 }).text;
  assert.ok(/^before = They want a quote\.$/m.test(t) && /^skipped = 3$/m.test(t) && /@Ann:\nHow much for 20\?/.test(t) && !/@@Ann/.test(t), t);
  assert.ok(t.length < 3200, 'each post is cut');
  assert.ok(!/before = /.test(T.ask({ posts: [{ by: 'a', text: 'b' }] }).text));
  assert.strictEqual(T.ask({ posts: Array.from({ length: 30 }, (_, i) => ({ by: 'u', text: 'p' + i })) }).text.split('@u:').length - 1, T.MOST.posts, 'the newest posts only');
  assert.strictEqual(T.clean('```\nSummary:\nThey agreed on Friday.\n```'), 'They agreed on Friday.');
  assert.strictEqual(T.clean('  They agreed.  '), 'They agreed.');
  assert.ok(T.clean('w '.repeat(3000)).length <= T.MOST.summary + 2);
});
test('pins as a member types them, and what an answer is told', () => {
  assert.deepStrictEqual(T.pinsFrom('#One\n#Two, #one  Three'), ['One', 'Two', 'Three']);
  assert.strictEqual(T.pinsFrom(Array.from({ length: 12 }, (_, i) => '#P' + i).join('\n')).length, T.MOST.pins);
  assert.deepStrictEqual(T.pinsFrom(''), []);
  assert.strictEqual(T.toldText({}), '(RecallTheConversation)', 'nothing kept, nothing told');
  const told = T.toldText({ memory: { text: 'They agreed on Friday.' }, pins: [{ hashtag: 'Quote', by: 'Ann', text: 'The quote is 400.' }], member: 'Shervin' });
  assert.ok(/^summary = They agreed on Friday\.$/m.test(told) && /^pinned = #Quote by @Ann:\nThe quote is 400\.$/m.test(told) && /^member = Shervin$/m.test(told), told);
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), ai = read('ai.js'), feats = read('apps/3895805.js');
  assert.ok(/FEATURES\.push\(\{ handle: 'ThreadMemory'[^\n]*optIn: true/.test(feats), 'it spends tokens, so it is off until its member turns it on');
  assert.ok(/if \(!me\.viaKey && !me\.viaLoop && !offRecord\) try \{ tmDoer = await featureDoer\(me, threads\.BORN\.feature\); if \(tmDoer\) tm = await threadOf\(me, p\.id\); \}/.test(ai), 'read only where the feature is on, and never for a post written through a key or by a loop');
  assert.ok(/if \(tm && tmDoer\) threadKeep\(site, me, done, tm, tmDoer\)\.catch\(/.test(ai), 'written after the answer, which does not wait for it');
  assert.ok(/made = await aside\(site, me, \{ app: d\.app\.handle, model: d\.h\.model, may: \(\) => within\(threadsKept, me\.id, 40\), \.\.\.threads\.ask\(/.test(ai), 'each summary is one use of the feature, kept as a post with what it took');
  assert.ok(/limits: \[alone\], reshape: threads\.clean/.test(ai), 'limited to its member');
  assert.ok(/never\(say\(p\.body\) \+ '\\n' \+ thread\.join\('\\n'\) \+ '\\n' \+ tmSaid/.test(ai), 'what is kept is held to the member\'s guardrails as the posts above are');
});
if (!process.exitCode) console.log('threadmemory: ' + passed + ' tests passed');
