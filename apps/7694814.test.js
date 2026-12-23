// Context Hub with Context Costs (apps/7694814.js): the rules that need no ledger, and that it is wired where it must be.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const H = require('./7694814');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('what a told link says: the characters, then the cost at the input price where there is one', () => {
  assert.strictEqual(H.tokensOf(0), 0); assert.strictEqual(H.tokensOf(1), 1); assert.strictEqual(H.tokensOf(400), 100); assert.strictEqual(H.tokensOf(401), 101);
  assert.strictEqual(H.toldValue(400, 3), '400 0.000300', '100 tokens at $3 a million');
  assert.strictEqual(H.toldValue(400, null), '400', 'a model with no price in US dollars: the characters alone');
  assert.strictEqual(H.toldValue(400, undefined), '400');
  assert.strictEqual(H.toldValue(400, 0), '400 0.000000', 'a free model costs nothing, and says so');
  assert.strictEqual(H.toldValue(-5, 3), '0 0.000000');
  assert.deepStrictEqual(H.toldRead('400 0.000300'), { chars: 400, cost: 0.0003 });
  assert.deepStrictEqual(H.toldRead('400'), { chars: 400, cost: null });
  assert.deepStrictEqual(H.toldRead(''), { chars: 0, cost: null });
  assert.deepStrictEqual(H.toldRead('abc def'), { chars: 0, cost: null }, 'a value that is no number counts for nothing');
});
test('what is worth a look: cut short, repeated, unused', () => {
  const item = { on: true, chars: 100, each: 600, told: 0, age: 40, same: false };
  assert.deepStrictEqual(H.flagsOf(item, 40), ['unused']);
  assert.deepStrictEqual(H.flagsOf(item, null), [], 'nothing was ever counted: nothing is said to be unused');
  assert.deepStrictEqual(H.flagsOf(item, 3), [], 'counting began three days ago: too soon to say');
  assert.deepStrictEqual(H.flagsOf({ ...item, age: 2 }, 40), [], 'a new item is not unused yet');
  assert.deepStrictEqual(H.flagsOf({ ...item, told: 1 }, 40), []);
  assert.deepStrictEqual(H.flagsOf({ ...item, on: false }, 40), [], 'an item switched off is not told on purpose');
  assert.deepStrictEqual(H.flagsOf({ ...item, chars: 601, told: 2 }, 40), ['cut']);
  assert.deepStrictEqual(H.flagsOf({ ...item, same: true, told: 2 }, 40), ['repeated']);
  assert.strictEqual(H.sameKey('  Reply in  British English! '), H.sameKey('reply in british english'));
  assert.notStrictEqual(H.sameKey('Reply in British English'), H.sameKey('Reply in American English'));
});
test('it is wired where it must be', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), brief = read('brief.js');
  assert.ok(JSON.parse(read('page/order.json')).includes('apps/7694814.page.js'));
  // Project Context: what those who ran a team wrote then, naming it, is told for a note that names the team or one under it, and is nobody's to switch off but theirs
  assert.ok(!/SWITCHED = new Set\(\[[^\]]*'project'/.test(brief), 'a member does not switch off what their project sets');
});
// Sources on an answer
// Add any post to your context
test('Add to My Context: somebody else\'s post opens as a new post of one\'s own in which no sign references anything but the kind and the post it came from', () => {
  const t = H.copyText({ words: 'Call @Sam about #Rules\n;@Ann\n+#Above\n@AIInstructions\nthe gate code is by the door', kind: 'AIMemory', source: 'GateNote', alone: ';@Shervin' }).split('\n');
  assert.deepStrictEqual(t.slice(-3), ['@AIMemory', '#GateNote', ';@Shervin'], 'the kind, the post it came from, and its limit: the only lines that reference');
  for (const l of t.slice(0, -3)) assert.ok(!/(^|[^\u2060])[@#](?=[A-Za-z0-9])/.test(l) || /[@#]\u2060/.test(l), l);
  assert.ok(!/[@#][A-Za-z0-9]/.test(t.slice(0, -3).join('\n')), 'no sign in the copied words is followed by a name');
  assert.ok(H.copyText({ words: 'w '.repeat(900), kind: 'AIMemory', source: 'X' }).split('\n')[0].length <= H.COPY_MOST + 2, 'as long as one memory is told, and no longer');
  assert.deepStrictEqual(H.copyText({ words: 'An open note', kind: 'AIMemory', source: 'N', alone: '' }).split('\n'), ['An open note', '@AIMemory', '#N'], 'an open post is kept open');
  assert.deepStrictEqual(H.leadText({ title: 'House rules for @Guests\nline two', kind: 'AIKnowledge', source: 'Rules', alone: ';@Shervin' }).split('\n'), ['House rules for @\u2060Guests', '@AIKnowledge', '#Rules', ';@Shervin'], 'as knowledge it leads to the post: no word of it is copied but its first line as a title');
});
// Expiry and review dates
test('a date on an item: kept as what happens and the instant, read back, and past only once its instant has come', () => {
  const now = new Date('2026-12-18T11:00:00.000Z'), end = '2026-12-19T07:59:59.999Z';      // the end of 18 December in Vancouver
  assert.strictEqual(H.untilValue('expires', end, now), 'e:' + end); assert.strictEqual(H.untilValue('review', end, now), 'r:' + end);
  for (const [kind, at] of [['expires', '2026-12-18T10:59:59.000Z'], ['expires', '2026-12-18T11:00:00.000Z'], ['expires', 'soon'], ['expires', ''], ['expires', null], ['expires', '2026-12-19'], ['forever', end], ['', end], ['expires', '2037-01-01T00:00:00.000Z']])
    assert.strictEqual(H.untilValue(kind, at, now), '', kind + ' ' + at + ' is not a date to keep');
  const u = H.untilRead('e:' + end); assert.deepStrictEqual([u.kind, u.at.toISOString()], ['expires', end]); assert.strictEqual(H.untilRead('r:' + end).kind, 'review');
  for (const bad of ['', null, undefined, 'e:tomorrow', 'x:' + end, 'e:2026-13-45T99:99:99.999Z', end]) assert.strictEqual(H.untilRead(bad), null, String(bad));
  // around midnight where the member is: one second before the day ends it stands, at its end it has come
  assert.strictEqual(H.untilPast(u, new Date('2026-12-19T07:59:58.999Z')), false); assert.strictEqual(H.untilPast(u, new Date('2026-12-19T07:59:59.999Z')), true); assert.strictEqual(H.untilPast(u, new Date('2026-12-19T08:00:00.000Z')), true);
  assert.strictEqual(H.untilPast(null), false);
  // what the list says of it
  assert.deepStrictEqual(H.flagsOf({ on: false, until: { kind: 'expires', past: true } }, null), ['lapsed']); assert.deepStrictEqual(H.flagsOf({ on: true, until: { kind: 'review', past: true } }, null), ['review']);
  assert.deepStrictEqual(H.flagsOf({ on: true, until: { kind: 'expires', past: false } }, null), []); assert.deepStrictEqual(H.flagsOf({ on: true }, null), []);
});
test('a page or a selection saved from the browser becomes a post to read: a memory, or a document when it is long, limited to its writer', () => {
  const WJ = '\u2060', K = { me: 'Shervin', memory: 'AIMemory', knowledge: 'AIKnowledge' };
  const short = H.keepText({ ...K, url: 'https://user:pw@example.com/a b?x=@1#frag', title: 'About #herons', text: 'Call @sam about #tide\r\n  second   line  ', description: 'unused' });
  assert.deepStrictEqual(short, { text: 'Call @' + WJ + 'sam about #' + WJ + 'tide\nsecond line\nhttps://example.com/a%20b?x=%401\n@AIMemory\n;@Shervin', kind: 'memory', cut: false });
  assert.ok(!/pw|frag|user:/.test(short.text), 'a name, a password and what follows the # are no part of where it is from');
  const none = H.keepText({ ...K, url: 'https://example.com/p', title: '  A page   title ', description: 'What it says of itself' });
  assert.strictEqual(none.text, 'A page title\nWhat it says of itself\nhttps://example.com/p\n@AIMemory\n;@Shervin'); assert.strictEqual(none.kind, 'memory');
  const long = H.keepText({ ...K, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(300) });
  assert.strictEqual(long.kind, 'knowledge'); assert.ok(long.text.startsWith('A report\n\nword word') && long.text.endsWith('\nhttps://example.com/p\n@AIKnowledge\n;@Shervin') && long.cut === false);
  const huge = H.keepText({ ...K, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(4000) });
  assert.ok(huge.cut === true && huge.text.length < H.KEEP_MOST.knowledge + 200 && / …\nhttps:/.test(huge.text), 'a selection longer than is kept is cut, and says so');
  const noDocs = H.keepText({ me: 'S', memory: 'AIMemory', knowledge: '', url: 'https://example.com/p', title: 't', text: 'word '.repeat(300) });
  assert.ok(noDocs.kind === 'memory' && noDocs.cut === true, 'on a ledger without documents a long selection is a memory, cut');
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'chrome://settings', '', 'not an address', 'https://example.com/' + 'a'.repeat(700)]) assert.strictEqual(H.keepText({ ...K, url: bad, title: 't', text: 'x' }), null, bad);
  assert.strictEqual(H.keepText({ ...K, url: 'https://example.com/p' }), null, 'with neither a title nor a selection there is nothing to keep');
  assert.strictEqual(H.addressOf('http://example.com/x y#z'), 'http://example.com/x%20y');
  // every line that could reference is inert, and the only lines of the ledger's are the three the draft ends with
  const lines = short.text.split('\n'); assert.ok(lines.slice(0, -3).every(l => !/(^|[^\u2060])[@#][A-Za-z0-9]/.test(l.replace(/[@#]\u2060/g, ''))));
});
if (!process.exitCode) console.log('contexthub: ' + passed + ' tests passed');
