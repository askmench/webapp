// Thread Memory (threadmemory.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const T = require('./threadmemory');
require('./skills').stub();                                   // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a summary is due once the next reply could not be told the whole conversation, and four notes came since the last', () => {
  const most = require('./conversation').MOST.all;
  assert.strictEqual(T.due({ next: 18600, most, fresh: 10 }), false, 'five exchanges of the usual length: the next answer is told all of it, so a summary would say it twice');
  assert.strictEqual(T.due({ next: most, most, fresh: 20 }), false);
  assert.strictEqual(T.due({ next: most + 1, most, fresh: 20 }), true, 'the notes in the middle are told in short from here on');
  assert.strictEqual(T.due({ next: most + 9000, most, fresh: 2 }), false, 'two notes since the summary: both are told whole');
  assert.strictEqual(T.due({ next: most + 9000, most, fresh: T.MOST.every }), true);
});
test('what the model reads, and what is kept of what it wrote', () => {
  const t = T.ask({ before: 'They want a quote.', posts: [{ by: '@Ann', text: 'How much for 20?' }, { by: 'Bot', text: 'x'.repeat(9000) }], skipped: 3 }).text;
  assert.ok(/^before = They want a quote\.$/m.test(t) && /^skipped = 3$/m.test(t) && /@Ann:\nHow much for 20\?/.test(t) && !/@@Ann/.test(t), t);
  assert.ok(t.length < T.MOST.each + 700, 'each post is cut');
  assert.ok(!/before = /.test(T.ask({ posts: [{ by: 'a', text: 'b' }] }).text));
  assert.strictEqual(T.ask({ posts: Array.from({ length: 60 }, (_, i) => ({ by: 'u', text: 'p' + i })) }).text.split('@u:').length - 1, T.MOST.posts, 'the newest posts only');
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
if (!process.exitCode) console.log('threadmemory: ' + passed + ' tests passed');
