// Tests for sitekey.js. Run: node sitekey.test.js
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const sitekey = require('./sitekey');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a database kept in memory, answering the statements sitekey.js sends: whether mench.keyring is there, its row 0, dropping it
function fakeDb(row0) {
  const db = { table: row0 !== undefined, rows: new Map(row0 ? [[0, row0]] : []), sent: [] };
  db.q = async sql => {
    db.sent.push(sql);
    if (/to_regclass\('mench\.keyring'\)/.test(sql)) return [{ there: db.table }];
    if (/^SELECT key FROM mench\.keyring WHERE user_id = 0/.test(sql)) { if (!db.table) throw new Error('relation "mench.keyring" does not exist'); return db.rows.has(0) ? [{ key: db.rows.get(0) }] : []; }
    if (/^DROP TABLE IF EXISTS mench\.keyring/.test(sql)) { db.table = false; db.rows.clear(); return []; }
    throw new Error('not expected: ' + sql);
  };
  return db;
}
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
    const root = crypto.randomBytes(32), db = fakeDb(), k = await sitekey.open(db.q, { given: b64(root) }), again = await sitekey.open(db.q, { given: ' ' + b64(root) + '\n' });
    assert.ok(k.root.equals(root) && again.session.equals(k.session) && again.index.equals(k.index) && again.files.equals(k.files));
    assert.ok(k.session.equals(derive(root, 'session')) && k.index.equals(derive(root, 'index')) && k.files.equals(derive(root, 'files')), 'sessions, fingerprints and file keys are the ones made from the table before');
    assert.strictEqual(new Set([k.root, k.session, k.index, k.files].map(b => b.toString('hex'))).size, 4);
    assert.ok(!db.sent.some(s => /DROP|INSERT|UPDATE/.test(s)), 'nothing is written when there is no table');
  });
  await test('with no table to fall back on, a setting that is not 32 bytes stops the start, and says what it has to be', async () => {
    for (const bad of ['hello', b64(crypto.randomBytes(16)), b64(crypto.randomBytes(48)), 'not base64 at all!!', '0x' + crypto.randomBytes(31).toString('hex'), '0x' + 'g'.repeat(64)]) await assert.rejects(sitekey.open(fakeDb().q, { given: bad }), /has to be 32 bytes/, bad);
  });
  await test('the key is taken in hex too, as a database tool shows a bytea (0x…, \\x…, or bare), and it is the same key', async () => {
    const root = crypto.randomBytes(32), hex = root.toString('hex');
    for (const given of ['0x' + hex.toUpperCase(), '\\x' + hex, hex, ' 0x' + hex + '\n']) assert.ok((await sitekey.open(fakeDb().q, { given })).root.equals(root), given.slice(0, 6));
    const db = fakeDb(root), said = [];
    const k = await sitekey.open(db.q, { given: '0x' + hex.toUpperCase(), log: l => said.push(l) });
    assert.ok(k.root.equals(root) && !db.table && /the table is dropped/.test(said.join(' ')), 'a hex setting that matches the table drops it');
    const other = fakeDb(root);
    assert.ok((await sitekey.open(other.q, { given: '0x' + crypto.randomBytes(32).toString('hex') })).root.equals(root) && other.table, 'one that does not match keeps the table and its key');
  });
  await test('until the setting is made, the key is read from mench.keyring as before, and the table is kept', async () => {
    const root = crypto.randomBytes(32), db = fakeDb(root), said = [];
    const k = await sitekey.open(db.q, { log: l => said.push(l) });
    assert.ok(k.root.equals(root) && db.table && db.rows.get(0).equals(root));
    assert.ok(/copy it into the setting MENCH_SITE_KEY/.test(said.join(' ')));
  });
  await test('the first start that has both checks they match, then drops the table: the key is in the setting alone', async () => {
    const root = crypto.randomBytes(32), db = fakeDb(root), said = [];
    const k = await sitekey.open(db.q, { given: b64(root), log: l => said.push(l) });
    assert.ok(k.root.equals(root) && !db.table, 'the table is gone');
    assert.ok(/the table is dropped/.test(said.join(' ')));
    assert.ok((await sitekey.open(db.q, { given: b64(root), mayMake: async () => false })).root.equals(root), 'and the next start reads the setting');
  });
  await test('a setting that differs from the table, or is no key at all, keeps the site on the table\'s key and drops nothing', async () => {
    for (const bad of [b64(crypto.randomBytes(32)), '"' + b64(crypto.randomBytes(32)) + '"', 'hello']) {
      const root = crypto.randomBytes(32), db = fakeDb(root), said = [];
      const k = await sitekey.open(db.q, { given: bad, log: l => said.push(l) });
      assert.ok(k.root.equals(root), 'the key members are signed in with');
      assert.ok(db.table && db.rows.get(0).equals(root) && !db.sent.some(s => /DROP/.test(s)), 'the table stays');
      assert.ok(/not the key mench\.keyring holds[\s\S]*the table is kept/.test(said.join(' ')), bad);
    }
  });
  await test('a ledger that has members is never given a new key: a missing key there is a lost one', async () => {
    for (const db of [fakeDb(), fakeDb(null)]) {                                      // no table, or a table with no row 0
      await assert.rejects(sitekey.open(db.q, { mayMake: async () => false }), /site key is missing[\s\S]*A new key is not made/);
      await assert.rejects(sitekey.open(db.q, { mayMake: async () => false, temporary: true }), /A new key is not made/, 'not even for one run');
    }
  });
  await test('a new Mench with no key set is told how to make one, or on a computer of its own (MENCH_DEV) runs on a key for this run only', async () => {
    await assert.rejects(sitekey.open(fakeDb().q, {}), /openssl rand -base64 32[\s\S]*MENCH_SITE_KEY/);
    const a = await sitekey.open(fakeDb().q, { temporary: true }), b = await sitekey.open(fakeDb().q, { temporary: true });
    assert.ok(a.root.length === 32 && !a.root.equals(b.root), 'a new one each run, kept nowhere');
  });
  await test('a key still locked with MENCH_SECRET (before 10 December) is refused, not guessed at', async () => {
    await assert.rejects(sitekey.open(fakeDb(crypto.randomBytes(60)).q, {}), /still locked with MENCH_SECRET/);
  });
  await test('a fingerprint says "the same value" under the same field of the same site, and nothing else', async () => {
    const a = await sitekey.open(fakeDb().q, { given: b64(crypto.randomBytes(32)) }), b = await sitekey.open(fakeDb().q, { given: b64(crypto.randomBytes(32)) });
    const n = sitekey.blind(a, 3288, 'ada@example.com');
    assert.ok(/^\d{1,19}$/.test(n) && BigInt(n) < 2n ** 63n);
    assert.strictEqual(n, sitekey.blind(a, 3288, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 4783, 'ada@example.com'));
    assert.notStrictEqual(n, sitekey.blind(a, 3288, 'ben@example.com'));
    assert.notStrictEqual(n, sitekey.blind(b, 3288, 'ada@example.com'), 'two sites never share a fingerprint');
  });
  await test('the file of a limited post has a name that says nothing, and a key of its own', async () => {
    const k = await sitekey.open(fakeDb().q, { given: b64(crypto.randomBytes(32)) }), name = sitekey.fileName(k, 'a'.repeat(64));
    assert.ok(/^[0-9a-f]{64}$/.test(name) && name !== 'a'.repeat(64));
    assert.strictEqual(name, sitekey.fileName(k, 'a'.repeat(64)));
    assert.strictEqual(sitekey.fileKey(k, name).length, 32);
    assert.ok(!sitekey.fileKey(k, name).equals(sitekey.fileKey(k, sitekey.fileName(k, 'b'.repeat(64)))));
  });
  console.log(passed + ' site key tests passed' + (process.exitCode ? ', some failed' : ''));
})();
