// Send Preview (sendpreview.js): what needs no ledger, and that previewing can neither ask a model nor write.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const preview = require('./sendpreview');

const ref = (sign, id, type, more = {}) => ({ sign, as: { id: type }, node: { id }, ...more });
const TYPES = { mention: [100, 101], replies: [31834, 42337, 1734047], next: 4228, limits: [27984, 900] };

test('a draft\'s references are read from what the parser made of its words', () => {
  const d = preview.refsOf({ refs: [ref('@', 7, 100), ref('@', 8, 555), ref('#', 20, 31834), ref('#', 21, 4228), ref('#', 22, 777), ref('@', 7, 100), ref('#', 30, 4228, { creates: true }), ref('@', 9, 27984)] }, TYPES);
  assert.deepStrictEqual(d.mentions, [7], 'only a link of a kind that names a user asks an AI app');
  assert.deepStrictEqual(d.users, [7, 8, 9], 'every user referenced, each once');
  assert.deepStrictEqual(d.replies, [20]);
  assert.deepStrictEqual(d.leads, [21], 'a post it would start is no post yet');
  assert.deepStrictEqual(d.posts, [20, 21, 22]);
  assert.strictEqual(d.limits, '27984:9:', 'a limit is said as brief.js compares limits: type, user, post');
});

test('limits are sorted and said once, for a user and for a post', () => {
  const d = preview.refsOf({ refs: [ref('#', 40, 900), ref('@', 9, 27984), ref('@', 9, 27984)] }, TYPES);
  assert.strictEqual(d.limits, '27984:9: 900::40');
  assert.strictEqual(preview.refsOf({ refs: [] }, TYPES).limits, '');
  assert.strictEqual(preview.refsOf(null, TYPES).limits, '');
});

test('what is left out is a list of post ids, each once, forty at the most', () => {
  assert.deepStrictEqual(preview.withoutOf([5, '6', 5, 'x', -1, 0, 1.5, null, '7; DROP', {}]), [5, 6]);
  assert.deepStrictEqual(preview.withoutOf('5'), []);
  assert.deepStrictEqual(preview.withoutOf(undefined), []);
  assert.strictEqual(preview.withoutOf(Array.from({ length: 90 }, (_, i) => i + 1)).length, preview.OUT_MOST);
});

test('a size in tokens is the characters divided by four, and a part counted in tokens alone adds them', () => {
  assert.strictEqual(preview.tokensOf(0), 0);
  assert.strictEqual(preview.tokensOf(9), 3);
  assert.deepStrictEqual(preview.sumOf([{ chars: 400 }, { chars: 5 }, { tokens: 1100 }]), { chars: 405, tokens: 102 + 1100 });
});

test('the ledger is asked for the feature under Assemble Context and for one hidden type', () => {
  const [feature, out] = preview.SPEC.users;
  assert.strictEqual(feature.handle, 'SendPreview');
  assert.deepStrictEqual(feature.under, [['ContextAssemble', 4]], 'the About page lists it by reading that list');
  assert.strictEqual(out.handle, 'AIContextLeftOut');
  assert.deepStrictEqual(out.under, [['Views'], ['HiddenTransaction']], 'what a member left out is theirs alone to see');
  assert.strictEqual(preview.BORN.out, out.handle.toLowerCase());
});

// the source of one function of ai.js, without its comments
const fnOf = (src, head) => { const at = src.indexOf(head); assert.ok(at >= 0, head + ' is no longer in ai.js'); const end = src.indexOf('\n  }\n', at); return src.slice(at, end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); };

test('previewing asks no model, spends nothing and writes nothing', () => {
  const ai = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8'), fn = fnOf(ai, '  async function previewDraft(site, me, body) {');
  for (const no of ['mench.append', 'last.set(', 'failedAt(', 'service.ask(', '.ask(', 'askIt(', 'answer(', 'answerNow(', 'aside(', 'wake(', 'wakeApps(', 'flowRun(', 'teamRun(', 'rankRun(', 'modelUser(', 'turnOf(', 'toldAt(', 'write(', 'INSERT ', 'UPDATE ', 'DELETE '])
    assert.ok(!fn.includes(no), 'the preview calls ' + no);
  assert.ok(/me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(fn), 'only a member signed in on the site previews');
});

test('what is left out is written for the writer\'s own post, by them signed in, and only for what is theirs to switch', () => {
  const src = fs.readFileSync(path.join(__dirname, 'sendpreview.js'), 'utf8');
  assert.ok(/me\.viaKey \|\| me\.viaLoop/.test(src) && /N\(p\.creator\) !== me\.id\) return 0/.test(src) && /mine\.has\(id\)/.test(src));
  const brief = fs.readFileSync(path.join(__dirname, 'brief.js'), 'utf8');
  assert.ok(/leftOutFor\(me, p\.id\)/.test(brief) && /num = \$3/.test(brief), 'an answer no longer reads what was left out for its post');
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), at = server.indexOf('await ai.leaveOut(site, me, done, body.without)');
  assert.ok(at > 0 && at < server.indexOf('done.asks = await ai.wake(site, me, done)'), 'what is left out must be written before any AI is asked');
});

test('the page part is joined after the writing window, and the post carries what was left out', () => {
  const order = JSON.parse(fs.readFileSync(path.join(__dirname, 'page/order.json'), 'utf8'));
  assert.ok(order.indexOf('page/sendpreview.js') > order.indexOf('page/composer.js'));
  assert.ok(fs.readFileSync(path.join(__dirname, 'page/typing.js'), 'utf8').includes('{ without: draft.without }'));
  assert.ok(fs.readFileSync(path.join(__dirname, 'page/writing.js'), 'utf8').includes('spvLine()'));
});
