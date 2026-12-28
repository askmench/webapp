// Tests for sitekey.js. Run: node sitekey.test.js
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const sitekey = require('./sitekey');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const derive = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'mench:' + label, 32));
const b64 = b => b.toString('base64');

(async () => {
  await test('an email and a phone number are kept in one plain form', async () => {
    assert.strictEqual(sitekey.email('  Ada@Example.COM '), 'ada@example.com');
    for (const bad of ['', 'ada', 'ada@', 'ada@example', 'a b@example.com', '@example.com', null, undefined]) assert.strictEqual(sitekey.email(bad), null, String(bad));
    assert.strictEqual(sitekey.phone('604 555 0142'), '+16045550142');
    assert.strictEqual(sitekey.phone('(604) 555-0142'), '+16045550142');
    assert.strictEqual(sitekey.phone('+44 20 7946 0958'), '+442079460958');
    for (const bad of ['', '555 0142', 'call me', 'ada@example.com', '1234567890123456', null]) assert.strictEqual(sitekey.phone(bad), null, String(bad));
  });
  await test('the key in MENCH_SITE_KEY is the site key: the same keys at every start, one for each use', async () => {
    const root = crypto.randomBytes(32), k = await sitekey.open({ given: b64(root) }), again = await sitekey.open({ given: ' ' + b64(root) + '\n' });
    assert.ok(k.root.equals(root) && again.session.equals(k.session) && again.index.equals(k.index) && again.files.equals(k.files));
    assert.ok(k.session.equals(derive(root, 'session')) && k.index.equals(derive(root, 'index')) && k.files.equals(derive(root, 'files')), 'sessions, fingerprints and file keys are the ones made from the table before');
    assert.strictEqual(new Set([k.root, k.session, k.index, k.files].map(b => b.toString('hex'))).size, 4);
  });
  await test('a setting that is not 32 bytes stops the start, and says what it has to be', async () => {
    for (const bad of ['hello', b64(crypto.randomBytes(16)), b64(crypto.randomBytes(48)), 'not base64 at all!!', '0x' + crypto.randomBytes(31).toString('hex'), '0x' + 'g'.repeat(64)]) await assert.rejects(sitekey.open({ given: bad }), /has to be 32 bytes/, bad);
  });
  await test('the key is taken in hex too, as a database tool shows a bytea (0x…, \\x…, or bare), and it is the same key', async () => {
    const root = crypto.randomBytes(32), hex = root.toString('hex');
    for (const given of ['0x' + hex.toUpperCase(), '\\x' + hex, hex, ' 0x' + hex + '\n']) assert.ok((await sitekey.open({ given })).root.equals(root), given.slice(0, 6));
  });
  await test('a ledger that has members is never given a new key: a missing key there is a lost one', async () => {
    await assert.rejects(sitekey.open({ mayMake: async () => false }), /site key is missing[\s\S]*A new key is not made/);
    await assert.rejects(sitekey.open({ mayMake: async () => false, temporary: true }), /A new key is not made/, 'not even for one run');
  });
  await test('a new Mench with no key set is told how to make one, or on a computer of its own (MENCH_DEV) runs on a key for this run only', async () => {
    await assert.rejects(sitekey.open({}), /openssl rand -base64 32[\s\S]*MENCH_SITE_KEY/);
    const a = await sitekey.open({ temporary: true }), b = await sitekey.open({ temporary: true });
    assert.ok(a.root.length === 32 && !a.root.equals(b.root), 'a new one each run, kept nowhere');
  });
  await test('a fingerprint says "the same value" under the same field of the same site, and nothing else', async () => {
    const a = await sitekey.open({ given: b64(crypto.randomBytes(32)) }), b = await sitekey.open({ given: b64(crypto.randomBytes(32)) });
    const n = sitekey.blind(a, 3288, 'ada@example.com');
    assert.ok(/^\d{1,19}$/.test(n) && BigInt(n) < 2n ** 63n);
    assert.strictEqual(n, sitekey.blind(a, 3288, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 4783, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 3288, 'ben@example.com'));
    assert.notStrictEqual(n, sitekey.blind(b, 3288, 'ada@example.com'), 'two sites never share a fingerprint');
  });
  await test('the file of a limited intent has a name that says nothing, and a key of its own', async () => {
    const k = await sitekey.open({ given: b64(crypto.randomBytes(32)) }), name = sitekey.fileName(k, 'a'.repeat(64));
    assert.ok(/^[0-9a-f]{64}$/.test(name) && name !== 'a'.repeat(64));
    assert.strictEqual(name, sitekey.fileName(k, 'a'.repeat(64)));
    assert.strictEqual(sitekey.fileKey(k, name).length, 32);
    assert.ok(!sitekey.fileKey(k, name).equals(sitekey.fileKey(k, sitekey.fileName(k, 'b'.repeat(64)))));
  });
  await test('what a connection holds is locked for that connection, and opens with this key alone', async () => {
    const k = await sitekey.open({ given: b64(crypto.randomBytes(32)) }), other = await sitekey.open({ given: b64(crypto.randomBytes(32)) }), said = '{"t":"tök €n","u":17}', value = sitekey.lock(k, 77, said);
    assert.ok(value.startsWith(sitekey.LOCKED) && sitekey.isLocked(value) && !value.includes('tök') && !Buffer.from(value.slice(3), 'base64').toString('utf8').includes('"u":17'));
    assert.notStrictEqual(value, sitekey.lock(k, 77, said), 'the same words never look the same twice');
    assert.deepStrictEqual([sitekey.unlock(k, 77, value), sitekey.unlock(k, '77', value)], [said, said]);
    assert.deepStrictEqual([sitekey.unlock(k, 78, value), sitekey.unlock(other, 77, value), sitekey.unlock(k, 77, value.slice(0, -8) + 'AAAAAAAA'), sitekey.unlock(k, 77, 'k1.'), sitekey.unlock(null, 77, value)], [null, null, null, null, null], 'another connection, another site, a value somebody changed');
    assert.deepStrictEqual([sitekey.unlock(k, 77, 'sk-plain'), sitekey.unlock(null, 77, 'sk-plain'), sitekey.unlock(k, 77, null)], ['sk-plain', 'sk-plain', ''], 'one with no lock is read as it stands');
  });
  console.log(passed + ' site key tests passed' + (process.exitCode ? ', some failed' : ''));
})();
