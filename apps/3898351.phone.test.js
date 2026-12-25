'use strict';
// A message to a phone: locked as the standard's own example is, signed so that a push service can tell who sends it, and a device that is gone is forgotten
const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto');
const P = require('./3898351.phone'), un = s => Buffer.from(s, 'base64url');
const VEC = { words: 'When I grow up, I want to be a watermelon', mine: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', theirs: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg', salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  out: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN' };      // RFC 8291, Appendix A
// what a browser does with what it is sent
function opened(body, ec, auth) {
  const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest(), salt = body.subarray(0, 16), n = body[20], ours = body.subarray(21, 21 + n), rest = body.subarray(21 + n), one = Buffer.from([1]);
  const root = hmac(salt, hmac(hmac(auth, ec.computeSecret(ours)), Buffer.concat([Buffer.from('WebPush: info\0'), ec.getPublicKey(), ours, one]))), k = s => hmac(root, Buffer.concat([Buffer.from('Content-Encoding: ' + s + '\0'), one]));
  const d = crypto.createDecipheriv('aes-128-gcm', k('aes128gcm').subarray(0, 16), k('nonce').subarray(0, 12)); d.setAuthTag(rest.subarray(-16)); const words = Buffer.concat([d.update(rest.subarray(0, -16)), d.final()]); assert.strictEqual(words[words.length - 1], 2); return words.subarray(0, -1).toString();
}
const browser = (host = 'fcm.googleapis.com') => { const ec = crypto.createECDH('prime256v1'), auth = crypto.randomBytes(16); ec.generateKeys(); return { ec, auth, sub: { endpoint: 'https://' + host + '/fcm/send/' + crypto.randomBytes(12).toString('hex'), keys: { p256dh: ec.getPublicKey('base64url'), auth: auth.toString('base64url') } } }; };

test('it is locked as the standard says, and only that browser opens it', () => {
  const mine = crypto.createECDH('prime256v1'); mine.setPrivateKey(un(VEC.mine)); assert.strictEqual(P.pack({ p: VEC.theirs, a: VEC.auth }, VEC.words, { salt: un(VEC.salt), mine }).toString('base64url'), VEC.out);
  const b = browser(), other = browser(), body = P.pack({ p: b.sub.keys.p256dh, a: b.sub.keys.auth }, '{"title":"Zwei Stunden — fertig"}'); assert.strictEqual(opened(body, b.ec, b.auth), '{"title":"Zwei Stunden — fertig"}'); assert.throws(() => opened(body, other.ec, b.auth));
});
test('it says who sends it, with the same key at every start', () => {
  const seed = crypto.randomBytes(32), a = P.pairOf(seed); assert.strictEqual(P.pairOf(seed).pub, a.pub); assert.notStrictEqual(P.pairOf(crypto.randomBytes(32)).pub, a.pub); assert.strictEqual(un(a.pub).length, 65);
  const [, token, k] = /^vapid t=(\S+), k=(\S+)$/.exec(P.signed(a, 'https://web.push.apple.com/QabC', 'https://mench.com', 1e12)), [head, body, sign] = token.split('.'); assert.strictEqual(k, a.pub);
  assert.deepStrictEqual([JSON.parse(un(head)), JSON.parse(un(body))], [{ typ: 'JWT', alg: 'ES256' }, { aud: 'https://web.push.apple.com', exp: 1e9 + 43200, sub: 'https://mench.com' }]); assert.ok(crypto.verify('sha256', Buffer.from(head + '.' + body), { key: crypto.createPublicKey(a.key), dsaEncoding: 'ieee-p1363' }, un(sign)));
});
test('a device is an address of a push service there is, and its lines are kept one by one', () => {
  const a = browser(), b = browser('web.push.apple.com'), of = x => ({ sub: x.sub, kind: 'iphone', origin: 'https://mench.com' });
  assert.strictEqual(P.device(of(a)).n, 'iphone'); for (const bad of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.dev/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x', 'nothing']) assert.strictEqual(P.device({ ...of(a), sub: { ...a.sub, endpoint: bad } }), null, bad);
  assert.strictEqual(P.device({ ...of(a), sub: { ...a.sub, keys: { p256dh: 'AAAA', auth: a.sub.keys.auth } } }), null); assert.strictEqual(P.written({ sub: {} }, ''), undefined);
  const one = P.written(of(a), ''), two = P.written(of(b), one), again = P.written(of(a), two); assert.deepStrictEqual([one, two, again].map(v => P.devicesIn(v).length), [1, 2, 2]); assert.deepStrictEqual(P.devicesIn(P.written({ off: P.idOf(a.sub.endpoint) }, again)).map(d => d.e), [b.sub.endpoint]); assert.strictEqual(P.written({ off: P.idOf(a.sub.endpoint) }, one), '');
});
test('every device is told, and one its service no longer knows is forgotten', async () => {
  const a = browser(), b = browser('web.push.apple.com'), gone = browser('updates.push.services.mozilla.com'); let held = [a, b, gone].reduce((v, x) => P.written({ sub: x.sub, kind: 'mac', origin: 'https://mench.com' }, v), ''); const sent = [];
  const phone = P({ seed: async () => Buffer.alloc(32, 7), Say: Error, Refuse: Error, keeps: { value: async (id, what) => (assert.deepStrictEqual([id, what], [5, 'phones']), held), keep: async (site, me, what, given) => { held = P.written(given, held); } }, send: async (to, o) => { sent.push([to, o]); return { status: to === gone.sub.endpoint ? 410 : 201 }; } });
  assert.strictEqual(await phone.tell(5, { title: 'Claude answered', body: 'Two hours', to: '/TwoHours', tag: 'i9' }), 2); assert.strictEqual(P.devicesIn(held).length, 2); const to = x => sent.find(s => s[0] === x.sub.endpoint)[1];
  assert.deepStrictEqual(JSON.parse(opened(to(a).body, a.ec, a.auth)), { title: 'Claude answered', body: 'Two hours', to: '/TwoHours', tag: 'i9' }); assert.strictEqual(JSON.parse(opened(to(b).body, b.ec, b.auth)).always, true, 'Apple has to be shown everything'); assert.ok(/^vapid t=/.test(to(a).headers.authorization) && to(a).headers['content-encoding'] === 'aes128gcm');
  assert.deepStrictEqual((await phone.devices({ id: 5 })).devices.map(d => Object.keys(d)), [['id', 'kind', 'at'], ['id', 'kind', 'at']], 'its address and its keys are said to nobody'); await assert.rejects(() => phone.devices({ id: 5, viaKey: true }));
});
