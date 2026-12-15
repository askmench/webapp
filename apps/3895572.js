// App 3895572 on mench.com: Pass (@pass), as it was named on 15 December 2026. Until then this file was pass.js.
// A pass: a short note, signed by this server, that says which member is signed in here. An app that runs beside Mench
// and reads the same ledger (a site's own dashboard, say) takes a pass in place of a sign-in of its own, so a member has
// one way in and no second password.
//
//   1. The app sends the reader to  /pass?to=<the app's host>&state=<a number it just made up>
//   2. A reader who is not signed in signs in first. Then this server sends them on to
//      https://<the app's host>/auth?ticket=<the pass>&state=<the same number>
//   3. The app checks the signature with the key at /pass/key, that the pass is made out to its own host, that it has
//      not run out (a minute), and that the number is the one it made up. Then it keeps its own session.
//
// The key is an Ed25519 pair worked out from the site key (sitekey.js; until 10 December 2026, from MENCH_SECRET), so there
// is nothing more to keep safe or to share: the app needs only the public half, which anyone may read. A pass is made out to hosts this server knows: the ones named in
// PASS_HOSTS, and "app." in front of the domain of any site on the ledger.
'use strict';
const crypto = require('crypto');

const b64 = b => Buffer.from(b).toString('base64url');
const PKCS8 = Buffer.from('302e020100300506032b657004220420', 'hex');      // how every Ed25519 private key opens when written as PKCS#8

function keyFrom(secret) {                                  // secret: the bytes of the site key, or a text
  const seed = Buffer.from(crypto.hkdfSync('sha256', Buffer.isBuffer(secret) ? secret : Buffer.from(String(secret)), Buffer.from('mench'), Buffer.from('pass v1'), 32));
  const priv = crypto.createPrivateKey({ key: Buffer.concat([PKCS8, seed]), format: 'der', type: 'pkcs8' });
  return { priv, x: crypto.createPublicKey(priv).export({ format: 'jwk' }).x };      // x: the public half, as 43 letters
}
function issue(key, claims, now = Date.now(), seconds = 60) {
  const at = Math.floor(now / 1000), body = b64(JSON.stringify({ v: 1, ...claims, iat: at, exp: at + seconds }));
  return body + '.' + b64(crypto.sign(null, Buffer.from(body), key.priv));
}
// The claims of a pass that is whole, signed by the holder of x, made out to `aud` and still good. Otherwise null.
function verify(x, ticket, { aud, now = Date.now() } = {}) {
  const m = /^([A-Za-z0-9_-]{20,4000})\.([A-Za-z0-9_-]{86})$/.exec(String(ticket || ''));
  if (!m) return null;
  let c;
  try {
    const pub = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: String(x) }, format: 'jwk' });
    if (!crypto.verify(null, Buffer.from(m[1]), pub, Buffer.from(m[2], 'base64url'))) return null;
    c = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
  } catch (e) { return null; }
  if (!c || c.v !== 1 || !aud || c.aud !== aud || !Number.isSafeInteger(c.sub) || !(c.exp * 1000 > now) || !(c.iat * 1000 <= now + 30000)) return null;
  return c;
}
const HOST = /^(?=.{4,253}$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{2,5})?$/;
const STATE = /^[A-Za-z0-9_-]{16,128}$/;
// May a pass be made out to this host? listed: the hosts in PASS_HOSTS. siteHosts: the domains of the sites on the ledger.
function allowed(host, listed, siteHosts) {
  const h = String(host || '').toLowerCase();
  return HOST.test(h) && ((listed || []).includes(h) || (siteHosts || []).some(s => s && h === 'app.' + s));
}
const hostsIn = text => String(text || '').toLowerCase().split(/[^a-z0-9.:-]+/).filter(Boolean);

module.exports = { keyFrom, issue, verify, allowed, hostsIn, HOST, STATE };
