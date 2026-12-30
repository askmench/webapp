// What an intent would be answered with (apps/7724804.js): what needs no database, and that previewing can neither ask a model nor write.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const preview = require('./7724804');

const ref = (sign, id, type, more = {}) => ({ sign, as: { id: type }, node: { id }, ...more });
const TYPES = { mention: [100, 101], replies: [31834, 42337], next: 4228, limits: [27984, 900] };

test('a draft\'s references are read from what the parser made of its words', () => {
  const d = preview.refsOf({ refs: [ref('@', 7, 100), ref('@', 8, 555), ref('#', 20, 31834), ref('#', 21, 4228), ref('#', 22, 777), ref('@', 7, 100), ref('#', 30, 4228, { creates: true }), ref('@', 9, 27984)] }, TYPES);
  assert.deepStrictEqual(d.mentions, [7], 'only a link of a kind that names an entity asks an AI app');
  assert.deepStrictEqual(d.entities, [7, 8, 9], 'every entity referenced, each once');
  assert.deepStrictEqual([d.replies, d.asking], [[20], [20]]); { const c = preview.refsOf({ refs: [ref('#', 20, 42337)] }, { ...TYPES, asking: [31834] }); assert.deepStrictEqual([c.replies, c.asking], [[20], []], 'a community intent answers an intent and asks nobody'); }
  assert.deepStrictEqual(d.links, [[100, 7], [555, 8], [100, 7], [27984, 9]], 'each entity with the type of its link');
  assert.deepStrictEqual(d.leads, [21], 'an intent it would start is no intent yet');
  assert.deepStrictEqual(d.intents, [20, 21, 22]);
  assert.strictEqual(d.limits, '27984:9:', 'a limit is said as readers.js compares limits: type, entity, intent');
});

test('limits are sorted and said once, for an entity and for an intent', () => {
  const d = preview.refsOf({ refs: [ref('#', 40, 900), ref('@', 9, 27984), ref('@', 9, 27984)] }, TYPES);
  assert.strictEqual(d.limits, '27984:9: 900::40');
  assert.strictEqual(preview.refsOf({ refs: [] }, TYPES).limits, '');
  assert.strictEqual(preview.refsOf(null, TYPES).limits, '');
});

test('a size in tokens is the characters divided by four, and a part counted in tokens alone adds them', () => {
  assert.strictEqual(preview.tokensOf(0), 0);
  assert.strictEqual(preview.tokensOf(9), 3);
  assert.deepStrictEqual(preview.sumOf([{ chars: 400 }, { chars: 5 }, { tokens: 1100 }]), { chars: 405, tokens: 102 + 1100 });
});

// the source of one function of a file, without its comments
const fnOf = (src, head) => { const at = src.indexOf(head); assert.ok(at >= 0, head + ' is no longer there'); const end = src.indexOf('\n  }\n', at); return src.slice(at, end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); };

test('previewing asks no model, spends nothing and writes nothing', () => {
  const ai = fs.readFileSync(path.join(__dirname, '44403.ai.js'), 'utf8'), fn = fnOf(ai, '  async function previewDraft(site, me, body) {');
  for (const no of ['mench.append', 'last.set(', 'failedAt(', 'service.ask(', '.ask(', 'askIt(', 'answer(', 'answerNow(', 'aside(', 'wake(', 'wakeApps(', 'flowRun(', 'teamRun(', 'rankRun(', 'modelEntity(', 'turnOf(', 'toldAt(', 'write(', 'INSERT ', 'UPDATE ', 'DELETE '])
    assert.ok(!fn.includes(no), 'the preview calls ' + no);
  assert.ok(/me\.viaKey \|\| me\.viaLoop\) throw new Refuse/.test(fn), 'only a member signed in on the site previews');
});

test('the page part is joined after the writing window', () => {
  const order = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'page/order.json'), 'utf8'));
  assert.ok(order.indexOf('apps/7724804.page.js') > order.indexOf('apps/44403.page.window.js'));
});
