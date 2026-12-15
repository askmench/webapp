// A pass: who is signed in, signed by the server, made out to one host, good for a minute. Run with: node apps/3895572.test.js
'use strict';
const assert = require('assert');
const pass = require('./3895572');

let n = 0;
const test = (name, f) => { f(); n++; };
const key = pass.keyFrom('a secret for this test only, forty characters'), other = pass.keyFrom('another secret for this test, also long enough');
const T0 = 1800000000000, claims = { aud: 'app.example.org', sub: 42, handle: 'Robin', state: 'abcdefghijklmnop' };

test('the key is the same every time for one secret, and different for another', () => {
  assert.strictEqual(pass.keyFrom('a secret for this test only, forty characters').x, key.x);
  assert.notStrictEqual(other.x, key.x);
  assert.match(key.x, /^[A-Za-z0-9_-]{43}$/);
});
test('a pass is read back by whoever holds the public half', () => {
  const c = pass.verify(key.x, pass.issue(key, claims, T0), { aud: 'app.example.org', now: T0 + 1000 });
  assert.deepStrictEqual({ aud: c.aud, sub: c.sub, handle: c.handle, state: c.state, v: c.v }, { ...claims, v: 1 });
  assert.strictEqual(c.exp - c.iat, 60);
});
test('it is good for a minute and no longer', () => {
  const t = pass.issue(key, claims, T0);
  assert.ok(pass.verify(key.x, t, { aud: 'app.example.org', now: T0 + 59000 }));
  assert.strictEqual(pass.verify(key.x, t, { aud: 'app.example.org', now: T0 + 60000 }), null);
  assert.strictEqual(pass.verify(key.x, pass.issue(key, claims, T0 + 120000), { aud: 'app.example.org', now: T0 }), null);       // one dated ahead of its time
});
test('it is good for the host it was made out to and no other', () => {
  const t = pass.issue(key, claims, T0);
  assert.strictEqual(pass.verify(key.x, t, { aud: 'app.example.com', now: T0 }), null);
  assert.strictEqual(pass.verify(key.x, t, { now: T0 }), null);
});
test('a pass signed by anyone else, or changed on the way, is not a pass', () => {
  const t = pass.issue(key, claims, T0), [body, sig] = t.split('.');
  assert.strictEqual(pass.verify(other.x, t, { aud: 'app.example.org', now: T0 }), null);
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), sub: 1 })).toString('base64url');
  assert.strictEqual(pass.verify(key.x, forged + '.' + sig, { aud: 'app.example.org', now: T0 }), null);
  for (const bad of ['', 'x', body, body + '.', body + '.' + sig.slice(1), null, undefined, 42]) assert.strictEqual(pass.verify(key.x, bad, { aud: 'app.example.org', now: T0 }), null);
  assert.strictEqual(pass.verify('not a key', t, { aud: 'app.example.org', now: T0 }), null);
});
test('a pass names a member by number', () => {
  assert.strictEqual(pass.verify(key.x, pass.issue(key, { ...claims, sub: '42' }, T0), { aud: 'app.example.org', now: T0 }), null);
});
test('a pass is made out only to hosts this server knows', () => {
  const sites = pass.hostsIn('example.org, www.example.org another.example');
  assert.deepStrictEqual(sites, ['example.org', 'www.example.org', 'another.example']);
  assert.ok(pass.allowed('app.example.org', [], sites));
  assert.ok(pass.allowed('APP.Example.org', [], sites));
  assert.ok(pass.allowed('dash-1a2b.onrender.com', ['dash-1a2b.onrender.com'], sites));
  for (const no of ['example.org', 'evil.example', 'app.example.org.evil.example', 'xapp.example.org', 'app.example.org/x', 'app.example.org@evil.example', '', null]) assert.strictEqual(pass.allowed(no, ['dash-1a2b.onrender.com'], sites), false, String(no));
});
console.log(n + ' pass tests passed');
