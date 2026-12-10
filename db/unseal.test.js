// Tests for db/unseal.js: values sealed the way they were until 10 December 2026 open again, each with its own key and
// label, and nothing else does. Run: node db/unseal.test.js
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const { opener, isSealed, TOKEN } = require('./unseal');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a value sealed as seal.js sealed it: padded to 32 bytes at a time, AES-256-GCM, tied to a label
function seal(key, label, text) {
  const plain = Buffer.from(String(text), 'utf8'), padded = Buffer.alloc(Math.max(32, Math.ceil(plain.length / 32) * 32));
  plain.copy(padded);
  const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, nonce);
  c.setAAD(Buffer.from(label));
  const body = Buffer.concat([c.update(padded), c.final(), c.getAuthTag()]);
  return 'enc:1:' + nonce.toString('base64url') + ':' + body.toString('base64url');
}
const keys = new Map([[12, crypto.randomBytes(32)], [13, crypto.randomBytes(32)], [900, crypto.randomBytes(32)]]);
const keyOf = id => keys.get(Number(id)) || null;

(async () => {
  await test('an email under its field opens with its member\'s key and the label field:member', async () => {
    const { open } = opener(keyOf, [900]);
    const r = { type: 4, creator: 12, user_in: 3288, user_out: 12, post_in: null, post_out: null, value: seal(keyOf(12), '3288:12', 'ada@example.com') };
    assert.ok(isSealed(r.value));
    assert.strictEqual(open(r), 'ada@example.com');
  });
  await test('a limited post keeps its first line and opens the rest with its author\'s key', async () => {
    const { open } = opener(keyOf, []);
    const r = { type: 12273, creator: 13, user_in: null, user_out: null, post_in: 777, post_out: null, value: '#S0a1b2c3d4e5f6a7\n' + seal(keyOf(13), 'post:13', 'Only for us.\n;@Ana') };
    assert.strictEqual(open(r), '#S0a1b2c3d4e5f6a7\nOnly for us.\n;@Ana');
  });
  await test('a link of a limited post opens with the key of the post\'s author', async () => {
    const { open } = opener(keyOf, []);
    const r = { type: 43939, creator: 12, user_in: 5000, user_out: null, post_in: 777, post_out: null, author_in: 13, value: seal(keyOf(13), 'link:13', '2026-12-31') };
    assert.strictEqual(open(r), '2026-12-31');
  });
  await test('what a connection brought in opens with the connection\'s key, which is not a member\'s', async () => {
    const { open } = opener(keyOf, [900]);
    const r = { type: 4, creator: 12, user_in: 61000, user_out: 62000, post_in: null, post_out: null, value: seal(keyOf(900), '61000:62000', 'Kitsilano Loft') };
    assert.strictEqual(open(r), 'Kitsilano Loft');
  });
  await test('a value moved to another member, or under another key, does not open, and is left as it is', async () => {
    const { open } = opener(keyOf, [900]);
    const v = seal(keyOf(12), '3288:12', 'ada@example.com');
    assert.strictEqual(open({ type: 4, creator: 13, user_in: 3288, user_out: 13, post_in: null, post_out: null, value: v }), null);
    assert.strictEqual(open({ type: 4, creator: 12, user_in: 3288, user_out: 12, post_in: null, post_out: null, value: seal(crypto.randomBytes(32), '3288:12', 'x@y.io') }), null);
    assert.strictEqual(open({ type: 4, creator: 12, user_in: 3288, user_out: 12, post_in: null, post_out: null, value: 'ada@example.com' }), null, 'a plain value is no sealed value');
  });
  await test('a long value and one with letters beyond ASCII come back whole', async () => {
    const { open } = opener(keyOf, []), long = 'zoë '.repeat(300);
    assert.strictEqual(open({ type: 4, creator: 12, user_in: 4783, user_out: 12, post_in: null, post_out: null, value: seal(keyOf(12), '4783:12', long) }), long);
  });
  await test('only a whole token at the end of a value counts as sealed', async () => {
    assert.ok(TOKEN.test('#Tag\n' + seal(keyOf(12), 'post:12', 'x')));
    assert.ok(!isSealed('enc:1:short:x') && !isSealed('talk about enc:1: here') && !isSealed(null));
  });
  console.log(passed + ' unseal tests passed' + (process.exitCode ? ', some failed' : ''));
})();
