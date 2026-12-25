// Names in a text (publish.js): a reference reads by the name it has today, by the entity it was merged into, or by the last
// name it had when it was removed since. Run: node publish.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { lookup, named } = require('./publish');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
let asked = 0;
const q = async (sql, args) => { asked++; const ids = args[0].map(Number);
  if (/^SELECT id, hashtag/.test(sql)) return ids.filter(id => id === 20).map(id => ({ id, hashtag: 'Welcome' }));
  if (/^SELECT id, handle/.test(sql)) return ids.filter(id => id === 10).map(id => ({ id, handle: 'Ann', name: 'Ann', cover: '' }));
  if (/c\.entity_in AS id, substr/.test(sql)) { assert.ok(/c\.type = 12274 /.test(sql)); return ids.filter(id => id === 11).map(id => ({ id, name: 'BobWas' })); }
  if (/c\.intent_in AS id, substr/.test(sql)) { assert.ok(/c\.type = 12273 /.test(sql)); return ids.filter(id => id === 21).map(id => ({ id, name: 'OldNote' })); }
  return []; };

test('a removed entity or intent says its last name, and one the ledger never held stays a number', async () => {
  const text = 'Ask @10, @11 and @12\n#20\n#21\n;@11 a value\nmail a@11.com', names = await lookup(q, [text]), seen = new Set();
  assert.strictEqual(named(text, names, seen), 'Ask @Ann, @BobWas and @12\n#Welcome\n#OldNote\n;@BobWas a value\nmail a@11.com');
  assert.deepStrictEqual([...seen], ['@Ann', '#Welcome'], 'what was removed is not a reference any more');
});
test('a text to edit keeps the id of what was removed, so that saving it makes nothing new', async () => {
  const text = '@11 and #21', { pn, un } = await lookup(q, [text]); assert.strictEqual(named(text, { pn, un }), text);
});
test('what was found to be gone is not looked for again for a while', async () => {
  const before = asked; await lookup(q, ['@11 #21 @12']); assert.strictEqual(asked - before, 2);
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('publish: ' + passed + ' tests passed'); })();
