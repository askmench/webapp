// Tests for seal.js. Run: node seal.test.js
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const seal = require('./seal');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// a keyring table in memory, answering the four statements seal.js sends
function fakeDb() {
  const rows = new Map();
  const q = async (sql, args = []) => {
    if (/^SELECT key FROM mench\.keyring WHERE user_id = 0/.test(sql)) return rows.has('0') ? [{ key: rows.get('0') }] : [];
    if (/^SELECT key FROM mench\.keyring WHERE user_id = \$1/.test(sql)) return rows.has(String(args[0])) ? [{ key: rows.get(String(args[0])) }] : [];
    if (/^INSERT INTO mench\.keyring \(user_id, key\) VALUES \(0, \$1\)/.test(sql)) { if (!rows.has('0')) rows.set('0', args[0]); return []; }
    if (/^INSERT INTO mench\.keyring \(user_id, key\) VALUES \(\$1, \$2\)/.test(sql)) { if (!rows.has(String(args[0]))) rows.set(String(args[0]), args[1]); return []; }
    if (/^UPDATE mench\.keyring SET key = \$1 WHERE user_id = 0 AND key = \$2/.test(sql)) { if (rows.get('0').equals(args[1])) rows.set('0', args[0]); return []; }
    throw new Error('unexpected statement: ' + sql);
  };
  return { q, rows };
}
const SECRET = crypto.randomBytes(32).toString('base64');

(async () => {
  await test('emails are trimmed and lowercased; anything else is refused', () => {
    assert.strictEqual(seal.email('  Ada@Example.COM '), 'ada@example.com');
    for (const bad of ['', 'ada', 'ada@', 'ada@example', 'a b@example.com', '@example.com', null, undefined]) assert.strictEqual(seal.email(bad), null, String(bad));
  });
  await test('phone numbers come out in one international form', () => {
    assert.strictEqual(seal.phone('604 555 0142'), '+16045550142');
    assert.strictEqual(seal.phone('(604) 555-0142'), '+16045550142');
    assert.strictEqual(seal.phone('1-604-555-0142'), '+16045550142');
    assert.strictEqual(seal.phone('+1 604.555.0142'), '+16045550142');
    assert.strictEqual(seal.phone('+44 20 7946 0958'), '+442079460958');
    for (const bad of ['', '555 0142', 'call me', 'ada@example.com', '1234567890123456', null]) assert.strictEqual(seal.phone(bad), null, String(bad));
  });

  await test('a sealed value opens only with its key, its field and its member', async () => {
    const { q } = fakeDb(), keys = await seal.openKeyring(q, SECRET), key = await seal.memberKey(q, keys, 12, true);
    const value = seal.seal(key, 3288, 12, 'ada@example.com');
    assert.ok(seal.isSealed(value) && new RegExp(seal.SEALED_SQL).test(value), value);
    assert.ok(!value.includes('ada') && !value.includes('example'));
    assert.strictEqual(seal.open(key, 3288, 12, value), 'ada@example.com');
    assert.throws(() => seal.open(key, 3288, 13, value), 'another member');
    assert.throws(() => seal.open(key, 4783, 12, value), 'another field');
    assert.throws(() => seal.open(crypto.randomBytes(32), 3288, 12, value), 'another key');
    const bent = value.slice(0, -2) + (value.endsWith('AA') ? 'BB' : 'AA');
    assert.throws(() => seal.open(key, 3288, 12, bent), 'a changed value');
    assert.strictEqual(seal.open(key, 3288, 12, 'ada@example.com'), null);          // not sealed: nothing to open
  });
  await test('sealing the same text twice gives two different values of the same length', async () => {
    const { q } = fakeDb(), keys = await seal.openKeyring(q, SECRET), key = await seal.memberKey(q, keys, 12, true);
    const a = seal.seal(key, 3288, 12, 'ada@example.com'), b = seal.seal(key, 3288, 12, 'ada@example.com'), c = seal.seal(key, 3288, 12, 'b@c.io');
    assert.notStrictEqual(a, b);
    assert.strictEqual(a.length, b.length);
    assert.strictEqual(a.length, c.length, 'short texts are padded to the same length');
    const long = 'a-rather-long-address-that-runs-past-thirty-two-bytes@example.com';
    assert.strictEqual(seal.open(key, 3288, 12, seal.seal(key, 3288, 12, long)), long);
    assert.strictEqual(seal.open(key, 3288, 12, seal.seal(key, 3288, 12, 'x'.repeat(32))), 'x'.repeat(32));
    assert.strictEqual(seal.open(key, 3288, 12, seal.seal(key, 3288, 12, 'zoë@example.com')), 'zoë@example.com');
  });
  await test('the blind index is stable, differs by field and by site, and fits a bigint', async () => {
    const a = fakeDb(), b = fakeDb(), ka = await seal.openKeyring(a.q, SECRET), kb = await seal.openKeyring(b.q, SECRET);
    const n = seal.blind(ka, 3288, 'ada@example.com');
    assert.strictEqual(n, seal.blind(ka, 3288, 'ada@example.com'));
    assert.notStrictEqual(n, seal.blind(ka, 4783, 'ada@example.com'));
    assert.notStrictEqual(n, seal.blind(ka, 3288, 'ben@example.com'));
    assert.notStrictEqual(n, seal.blind(kb, 3288, 'ada@example.com'), 'two sites never share an index');
    assert.ok(/^\d+$/.test(n) && BigInt(n) >= 0n && BigInt(n) <= 9223372036854775807n);
  });

  await test('the site key is made once and comes back the same', async () => {
    const { q, rows } = fakeDb();
    const first = await seal.openKeyring(q, SECRET), again = await seal.openKeyring(q, SECRET);
    assert.ok(first.index.equals(again.index) && first.wrap.equals(again.wrap) && first.session.equals(again.session));
    assert.strictEqual(rows.get('0').length, 60, 'stored locked');
    assert.ok(first.locked);
  });
  await test('a site key made without MENCH_SECRET is locked the first time the secret is present', async () => {
    const { q, rows } = fakeDb();
    const bare = await seal.openKeyring(q, '');
    assert.strictEqual(rows.get('0').length, 32);
    assert.ok(!bare.locked);
    const key = await seal.memberKey(q, bare, 7, true), value = seal.seal(key, 3288, 7, 'ada@example.com');
    const locked = await seal.openKeyring(q, SECRET);
    assert.strictEqual(rows.get('0').length, 60);
    assert.ok(locked.index.equals(bare.index), 'the keys themselves do not change');
    assert.strictEqual(seal.open(await seal.memberKey(q, locked, 7), 3288, 7, value), 'ada@example.com');
  });
  await test('a missing, wrong or short MENCH_SECRET is refused once the site key is locked', async () => {
    const { q } = fakeDb();
    await seal.openKeyring(q, SECRET);
    await assert.rejects(seal.openKeyring(q, ''), /not set/);
    await assert.rejects(seal.openKeyring(q, crypto.randomBytes(32).toString('base64')), /not the one/);
    await assert.rejects(seal.openKeyring(fakeDb().q, 'too short'), /too short/);
  });
  await test('deleting a member key leaves the sealed value unreadable', async () => {
    const { q, rows } = fakeDb(), keys = await seal.openKeyring(q, SECRET);
    const key = await seal.memberKey(q, keys, 12, true), value = seal.seal(key, 3288, 12, 'ada@example.com');
    assert.ok((await seal.memberKey(q, keys, 12)).equals(key), 'the same key comes back');
    rows.delete('12');
    assert.strictEqual(await seal.memberKey(q, keys, 12), null);
    const fresh = await seal.memberKey(q, keys, 12, true);
    assert.throws(() => seal.open(fresh, 3288, 12, value));
    await assert.rejects(seal.memberKey(q, keys, 0, true), /No such member/);
  });
  await test('a member key cannot be moved to another member', async () => {
    const { q, rows } = fakeDb(), keys = await seal.openKeyring(q, SECRET);
    await seal.memberKey(q, keys, 12, true);
    rows.set('13', rows.get('12'));
    await assert.rejects(seal.memberKey(q, keys, 13));
  });

  console.log(passed + ' sealing tests passed' + (process.exitCode ? ', some failed' : ''));
})();
