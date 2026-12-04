// Reading a pass from Mench. Members sign in on Mench, with a one-time code and no password. Mench then sends them here
// with a pass: a short note it signed, saying who they are, made out to this app's own host and good for a minute.
// Checking it needs only the public half of Mench's key, which Mench publishes at /pass/key. This app holds no secret
// of Mench's and never sees a code, an address or a phone number.
'use strict';
const crypto = require('crypto');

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
  if (!c || c.v !== 1 || !aud || c.aud !== aud || !Number.isSafeInteger(c.sub) || c.sub < 1 || !(c.exp * 1000 > now) || !(c.iat * 1000 <= now + 30000)) return null;
  return c;
}
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };

module.exports = { verify, same };
