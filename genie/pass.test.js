// Run with: node pass.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
const pass = require('./pass');

// a key pair made for this test, and passes written the way Mench writes them
const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519'), x = publicKey.export({ format: 'jwk' }).x;
const issue = (claims, now, key = privateKey) => { const at = Math.floor(now / 1000), body = Buffer.from(JSON.stringify({ v: 1, ...claims, iat: at, exp: at + 60 })).toString('base64url'); return body + '.' + crypto.sign(null, Buffer.from(body), key).toString('base64url'); };
const T0 = 1800000000000, claims = { aud: 'app.example.org', sub: 42, handle: 'Robin', state: 'abcdefghijklmnop' };
let n = 0;
const test = (name, f) => { f(); n++; };

test('a pass from Mench is read with the public half of its key', () => {
  const c = pass.verify(x, issue(claims, T0), { aud: 'app.example.org', now: T0 + 1000 });
  assert.strictEqual(c.sub, 42); assert.strictEqual(c.handle, 'Robin'); assert.strictEqual(c.state, 'abcdefghijklmnop');
});
test('it is good for a minute, for this host, and for nobody else\'s signature', () => {
  const t = issue(claims, T0), other = crypto.generateKeyPairSync('ed25519');
  assert.strictEqual(pass.verify(x, t, { aud: 'app.example.org', now: T0 + 60000 }), null);
  assert.strictEqual(pass.verify(x, t, { aud: 'elsewhere.example', now: T0 }), null);
  assert.strictEqual(pass.verify(x, t, { now: T0 }), null);
  assert.strictEqual(pass.verify(x, issue(claims, T0, other.privateKey), { aud: 'app.example.org', now: T0 }), null);
  assert.strictEqual(pass.verify(other.publicKey.export({ format: 'jwk' }).x, t, { aud: 'app.example.org', now: T0 }), null);
});
test('a pass changed on the way is not a pass', () => {
  const [body, sig] = issue(claims, T0).split('.');
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), sub: 1 })).toString('base64url');
  assert.strictEqual(pass.verify(x, forged + '.' + sig, { aud: 'app.example.org', now: T0 }), null);
  for (const bad of ['', 'x.y', body, body + '.', null, undefined, 42]) assert.strictEqual(pass.verify(x, bad, { aud: 'app.example.org', now: T0 }), null);
  assert.strictEqual(pass.verify('not a key', issue(claims, T0), { aud: 'app.example.org', now: T0 }), null);
  assert.strictEqual(pass.verify(x, issue({ ...claims, sub: '42' }, T0), { aud: 'app.example.org', now: T0 }), null);
  assert.strictEqual(pass.verify(x, issue({ ...claims, sub: 0 }, T0), { aud: 'app.example.org', now: T0 }), null);
});
test('two values are compared without telling how alike they are', () => {
  assert.strictEqual(pass.same('abc', 'abc'), true);
  for (const [a, b] of [['abc', 'abd'], ['abc', 'ab'], ['', ''], [null, null], ['abc', undefined]]) assert.strictEqual(pass.same(a, b), false);
});
console.log(n + ' pass tests passed');
