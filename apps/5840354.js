// @ts-check
// App 5840354 on mench.com: Credentials (@Credentials).
'use strict';
// The lock of the site's own, which a credential had before its member made one that only they open (extension/seal.js): AES-256-GCM under a key
// made from the site key for this purpose alone. It keeps a credential from whoever reads the ledger or holds the database alone, and
// not from the server. What still lies under it is opened for its owner until they have a lock, and nothing new is locked with it.
const crypto = require('crypto');
const keyOf = root => Buffer.from(crypto.hkdfSync('sha256', root, Buffer.alloc(0), 'mench credentials vault v1', 32));
const aad = owner => Buffer.from('vault:' + Number(owner));
function lock(root, owner, entry) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyOf(root), iv); c.setAAD(aad(owner));
  const body = Buffer.concat([c.update(JSON.stringify(entry), 'utf8'), c.final()]);
  return 'v1.' + Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
function open(root, owner, value) {
  const s = String(value || ''); if (!s.startsWith('v1.')) throw new Error('not a locked credential');
  const raw = Buffer.from(s.slice(3), 'base64'), d = crypto.createDecipheriv('aes-256-gcm', keyOf(root), raw.subarray(0, 12)); d.setAAD(aad(owner)); d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
}
module.exports = { lock, open };
