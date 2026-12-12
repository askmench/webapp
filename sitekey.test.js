// Tests for sitekey.js. Run: node sitekey.test.js
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const sitekey = require('./sitekey');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a keyring table kept in memory, answering the three statements sitekey.js sends
function fakeDb(rows = new Map()) {
  const q = async (sql, args = []) => {
    if (/^SELECT key FROM mench\.keyring WHERE user_id = 0/.test(sql)) return rows.has(0) ? [{ key: rows.get(0) }] : [];
    if (/^INSERT INTO mench\.keyring/.test(sql)) { if (!rows.has(0)) rows.set(0, args[0]); return []; }
    if (/^UPDATE mench\.keyring SET key = \$1 WHERE user_id = 0 AND key = \$2/.test(sql)) { if (rows.has(0) && rows.get(0).equals(args[1])) rows.set(0, args[0]); return []; }
    throw new Error('not expected: ' + sql);
  };
  return { q, rows };
}
// the site key as it was kept until 10 December 2026: locked with MENCH_SECRET
const derive = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'mench:' + label, 32));
function lockedWith(secret, root) {
  const host = derive(Buffer.from(secret), 'host'), nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', host, nonce);
  c.setAAD(Buffer.from('site'));
  return Buffer.concat([nonce, c.update(root), c.final(), c.getAuthTag()]);
}
const SECRET = 'a secret for this test only, forty characters';

(async () => {
  await test('an email and a phone number are kept in one plain form', async () => {
    assert.strictEqual(sitekey.email('  Ada@Example.COM '), 'ada@example.com');
    for (const bad of ['', 'ada', 'ada@', 'ada@example', 'a b@example.com', '@example.com', null, undefined]) assert.strictEqual(sitekey.email(bad), null, String(bad));
    assert.strictEqual(sitekey.phone('604 555 0142'), '+16045550142');
    assert.strictEqual(sitekey.phone('(604) 555-0142'), '+16045550142');
    assert.strictEqual(sitekey.phone('+44 20 7946 0958'), '+442079460958');
    for (const bad of ['', '555 0142', 'call me', 'ada@example.com', '1234567890123456', null]) assert.strictEqual(sitekey.phone(bad), null, String(bad));
  });
  await test('a new database gets a site key of its own, kept plainly, and needs no secret', async () => {
    const { q, rows } = fakeDb(), k = await sitekey.open(q, '');
    assert.strictEqual(rows.get(0).length, 32);
    assert.ok(k.root.equals(rows.get(0)));
    const again = await sitekey.open(q, undefined);
    assert.ok(again.root.equals(k.root) && again.session.equals(k.session) && again.index.equals(k.index) && again.files.equals(k.files), 'the same keys at every start');
    assert.strictEqual(new Set([k.root, k.session, k.index, k.files].map(b => b.toString('hex'))).size, 4, 'each use has a key of its own');
  });
  await test('a site key locked with MENCH_SECRET is opened once and kept open: the same key as before', async () => {
    const root = crypto.randomBytes(32), { q, rows } = fakeDb(new Map([[0, lockedWith(SECRET, root)]]));
    await assert.rejects(sitekey.open(q, ''), /still locked with MENCH_SECRET/);
    await assert.rejects(sitekey.open(q, 'another secret for this test, also long enough'), /not the one/);
    assert.strictEqual(rows.get(0).length, 60, 'nothing is changed by a start that could not open it');
    const k = await sitekey.open(q, SECRET);
    assert.ok(k.root.equals(root) && rows.get(0).equals(root), 'kept open in the database');
    assert.ok(k.session.equals(derive(root, 'session')) && k.index.equals(derive(root, 'index')) && k.files.equals(derive(root, 'files')), 'sessions, fingerprints and file keys are the ones made before');
    assert.ok((await sitekey.open(q, '')).root.equals(root), 'from then on no secret is needed');
  });
  await test('a fingerprint says "the same value" under the same field of the same site, and nothing else', async () => {
    const a = await sitekey.open(fakeDb().q), b = await sitekey.open(fakeDb().q);
    const n = sitekey.blind(a, 3288, 'ada@example.com');
    assert.ok(/^\d{1,19}$/.test(n) && BigInt(n) < 2n ** 63n);
    assert.strictEqual(n, sitekey.blind(a, 3288, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 4783, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 3288, 'ben@example.com'));
    assert.notStrictEqual(n, sitekey.blind(b, 3288, 'ada@example.com'), 'two sites never share a fingerprint');
  });
  await test('the file of a limited post has a name that says nothing, and a key of its own', async () => {
    const k = await sitekey.open(fakeDb().q), name = sitekey.fileName(k, 'a'.repeat(64));
    assert.ok(/^[0-9a-f]{64}$/.test(name) && name !== 'a'.repeat(64));
    assert.strictEqual(name, sitekey.fileName(k, 'a'.repeat(64)));
    assert.strictEqual(sitekey.fileKey(k, name).length, 32);
    assert.ok(!sitekey.fileKey(k, name).equals(sitekey.fileKey(k, sitekey.fileName(k, 'b'.repeat(64)))));
  });
  await test('a ledger that has members is never given a new key: a missing key there is a lost one', async () => {
    const { q, rows } = fakeDb();
    await assert.rejects(sitekey.open(q, '', async () => false), /site key is missing[\s\S]*A new key is not made/);
    assert.strictEqual(rows.size, 0, 'nothing was written');
    const made = await sitekey.open(q, '', async () => true);                     // a new Mench: no member yet, so its key is made
    assert.strictEqual(made.root.length, 32);
    assert.ok((await sitekey.open(q, '', async () => false)).root.equals(made.root), 'and a key that is there is read whoever asks');
  });
  console.log(passed + ' site key tests passed' + (process.exitCode ? ', some failed' : ''));
})();
