// The site key, and the plain forms of an email and a phone number.
//
// Nothing on the ledger is encrypted (Shervin, 10 December 2026): every value is written as it reads, and the database is
// kept private to whoever runs it. One secret is left, and it never protects a value on the ledger:
//
//   the site key   32 random bytes, row 0 of mench.keyring, made the first time a database starts. Kept plainly in the
//                  database itself, so nothing outside it (no MENCH_SECRET) is needed to start. From it come:
//     session      what signs a member's session cookie, a sign-in code and a website's verification token
//     index        the fingerprint of a value (blind below): the identity an import gives a record it brought in, so it
//                  finds that record again; and the mark by which a member is found from an email or an API key
//     files        the key of a file of a limited post: the file store is a public bucket, so such a file is kept there
//                  encrypted and handed only to a reader who may open the post (media.js)
//
// Until 10 December the site key was locked with MENCH_SECRET. The first start after that opens it with the secret once
// and keeps it open (open below); from then on MENCH_SECRET is not read.
'use strict';
const crypto = require('crypto');

const derive = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'mench:' + label, 32));

/* ---------- what a member types, in the one form it is stored and looked up in ---------- */
const email = s => { const e = String(s ?? '').trim().toLowerCase(); return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null; };
// Ten digits are read as a North American number. Anything longer is taken as already carrying its country code.
const phone = s => {
  const t = String(s ?? '').trim();
  if (/[^\d\s()+.\-]/.test(t)) return null;
  const d = t.replace(/\D/g, '');
  return d.length < 10 || d.length > 15 ? null : '+' + (d.length === 10 ? '1' + d : d);
};

/* ---------- the site key ---------- */
// q(sql, args) runs one statement and resolves to its rows. `secret`: MENCH_SECRET, read only while the key is still locked with it.
// `mayMake`: may this database be given a new key? A key is made for a database that has never had one (a new Mench).
// On a ledger that has members a missing key is a lost key (12 December 2026: production's keyring table was gone), and a
// new one must not quietly take its place: every session and API key would stop, the files of limited posts would stay
// locked, and an import would no longer find what it brought in, so it would write every record a second time.
const LOST = 'The site key is missing (row 0 of mench.keyring) on a ledger that has members. A new key is not made: it would sign every member out, stop every API key, lock the files of limited posts, and an import would no longer find what it brought in. Put that row back from a backup of this database';
async function open(q, secret, mayMake = async () => true) {
  const read = async () => (await q('SELECT key FROM mench.keyring WHERE user_id = 0'))[0];
  let row = await read();
  if (!row) {
    if (!(await mayMake())) throw new Error(LOST);
    await q('INSERT INTO mench.keyring (user_id, key) VALUES (0, $1) ON CONFLICT (user_id) DO NOTHING', [crypto.randomBytes(32)]);
    row = await read();
  }
  let root = row.key;
  if (root.length !== 32) {                                  // locked with MENCH_SECRET before 10 December: opened once, kept open
    if (!secret || String(secret).trim().length < 32) throw new Error('The site key is still locked with MENCH_SECRET: start once with it set, and from then on it is not needed');
    const host = derive(Buffer.from(String(secret).trim()), 'host'), d = crypto.createDecipheriv('aes-256-gcm', host, row.key.subarray(0, 12));
    d.setAAD(Buffer.from('site')); d.setAuthTag(row.key.subarray(row.key.length - 16));
    try { root = Buffer.concat([d.update(row.key.subarray(12, row.key.length - 16)), d.final()]); }
    catch (e) { throw new Error('MENCH_SECRET is not the one the site key was locked with'); }
    await q('UPDATE mench.keyring SET key = $1 WHERE user_id = 0 AND key = $2', [root, row.key]);
  }
  return { root, index: derive(root, 'index'), session: derive(root, 'session'), files: derive(root, 'files') };
}

/* ---------- the fingerprint ---------- */
// 63 bits of a keyed hash of a field and a text, kept in a link's num: the same text under the same field always gives the
// same number. It is how a record an import brought in is found again (pmsimport.js), and how a member is found from the
// mark of an API key. It says "the same value" and nothing else; the value itself is on the ledger as it reads.
const blind = (keys, field, text) => (crypto.createHmac('sha256', keys.index).update(field + ':' + text).digest().readBigUInt64BE(0) & 0x7fffffffffffffffn).toString();

/* ---------- the file of a limited post ---------- */
// Named by a keyed fingerprint of its hash, so its name says nothing about the file, and encrypted under a key made from the
// site key and that name. AES-256-CTR, so any part of a video opens on its own when a player asks for it.
const fileName = (keys, sha) => crypto.createHmac('sha256', keys.index).update('file:' + sha).digest('hex');
const fileKey = (keys, name) => derive(Buffer.concat([keys.files, Buffer.from(String(name))]), 'file');

module.exports = { email, phone, open, blind, fileName, fileKey };
