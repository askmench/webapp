// Save from the browser (apps/7722704.keep.js): the intent a page or a selection becomes. Run: node apps/7722704.keep.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { keepText, addressOf, MOST } = require('./7722704.keep'), WJ = '\u2060', me = 'Shervin';
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

test('a page or a selection becomes an intent about its writer, kept to them, with where it is from', () => {
  const short = keepText({ me, url: 'https://user:pw@example.com/a b?x=@1#frag', title: 'About #herons', text: 'Call @sam about #tide\r\n  second   line  ', description: 'unused' });
  assert.deepStrictEqual(short, { text: 'Call @' + WJ + 'sam about #' + WJ + 'tide\nsecond line\nhttps://example.com/a%20b?x=%401\n@Shervin\n;@Shervin', cut: false });
  assert.ok(!/pw|frag|entity:/.test(short.text), 'a name, a password and what follows the # are no part of where it is from');
  assert.strictEqual(keepText({ me, url: 'https://example.com/p', title: '  A page   title ', description: 'What it says of itself' }).text, 'A page title\nWhat it says of itself\nhttps://example.com/p\n@Shervin\n;@Shervin');
  const lines = short.text.split('\n'); assert.ok(lines.slice(0, -2).every(l => !/(^|[^\u2060])[@#][A-Za-z0-9]/.test(l.replace(/[@#]\u2060/g, ''))), 'the only lines that reference are the two it ends with');
});
test('a long selection stands under the title of its page, and one longer than is kept is cut and says so', () => {
  const long = keepText({ me, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(300) }); assert.ok(long.text.startsWith('A report\n\nword word') && !long.cut);
  const huge = keepText({ me, url: 'https://example.com/p', title: 'A report', text: 'word '.repeat(4000) }); assert.ok(huge.cut && huge.text.length < MOST.words + 200 && / …\nhttps:/.test(huge.text));
});
test('nothing without a web address, or with neither a title nor a selection', () => {
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'chrome://settings', '', 'not an address', 'https://example.com/' + 'a'.repeat(700)]) assert.strictEqual(keepText({ me, url: bad, title: 't', text: 'x' }), null, bad);
  assert.strictEqual(keepText({ me, url: 'https://example.com/p' }), null); assert.strictEqual(addressOf('http://example.com/x y#z'), 'http://example.com/x%20y');
});
if (!process.exitCode) console.log('keep: ' + passed + ' tests passed');
