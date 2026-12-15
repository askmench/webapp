// The site key, and the plain forms of an email and a phone number.
//
// Nothing on the ledger is encrypted (Shervin, 10 December 2026): every value is written as it reads, and the database is
// kept private to whoever runs it. One secret is left, and it protects one kind of value on the ledger only, a member's
// credentials (the vault, below):
//
//   the site key   32 random bytes, in the setting MENCH_SITE_KEY: in base64 (44 characters), or in hex (64 characters,
//                  with or without the 0x or \x a database tool puts in front of a bytea). From it come:
//     session      what signs a member's session cookie, a sign-in code and a website's verification token
//     index        the fingerprint of a value (blind below): the identity an import gives a record it brought in, so it
//                  finds that record again; and the mark by which a member is found from an email or an API key
//     files        the key of a file of a limited post: the file store is a public bucket, so such a file is kept there
//                  encrypted and handed only to a reader who may open the post (media.js)
//     vault        the key of the credentials a member keeps (apps/5840354.js, 12 December 2026): each is locked before it is
//                  written, so a copy of the database without this key opens none of them
//
// Where it is kept (Shervin, 12 December 2026). Until then it was row 0 of the table mench.keyring, and that table was
// dropped by mistake that day (it was put back from a copy of the database). It now lives outside the database, in the
// host's settings, where no change to the database can lose it and no copy of the database (a backup, a fork) carries it.
// Until the setting is made the key is read from mench.keyring as before. The first start that has both checks that they
// hold the same key, and then drops the table: from then on the setting is the only place the key is. If they differ (or
// the setting is not a key at all), the site goes on with the key in the table, drops nothing, and says so at every start
// until the setting is put right: a different key would sign every member out, stop every API key, lock the files of
// limited posts and make an import write every record a second time.
//
// Whoever runs the site keeps a copy of the key somewhere safe (a password manager): lost, it cannot be made again.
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
// q(sql, args) runs one statement and resolves to its rows. The rest:
//   given      MENCH_SITE_KEY as it is set (base64), or nothing
//   mayMake    may this site be given a key of its own for the run? Only one with no member yet (a new Mench) may
//   temporary  MENCH_DEV on a computer of one's own: with no key set, a key for this run only (sign-ins end when it stops)
//   log        where it says what it did
// On a ledger that has members a missing key is a lost key (12 December 2026), and a new one never quietly takes its place.
const LOST = 'The site key is missing on a ledger that has members: MENCH_SITE_KEY is not set and mench.keyring holds no key. A new key is not made: it would sign every member out, stop every API key, lock the files of limited posts and make an import write every record a second time. Set MENCH_SITE_KEY to the key this site had (from the copy you kept, or from a backup of the database, row 0 of mench.keyring), or, to start over on purpose, MENCH_NEW_SITE_KEY=yes with a new one.';
const NONE = 'There is no site key. Make one (openssl rand -base64 32), keep a copy somewhere safe, and set it as MENCH_SITE_KEY.';
const DIFFERENT = 'MENCH_SITE_KEY is not the key mench.keyring holds, so the key in the table is used and the table is kept. Set MENCH_SITE_KEY to the key in mench.keyring (row 0, in base64 or hex, no quotes), and the next start drops the table.';
const LOCKED = 'The site key in mench.keyring is still locked with MENCH_SECRET, as it was before 10 December 2026: it cannot be read by this version.';
function decode(given) {
  const t = String(given).trim(), hex = /^(?:0x|\\x)?([0-9a-fA-F]{64})$/.exec(t);      // as DataGrip or psql shows a bytea: 0xFB09… or \xfb09…
  const b = hex ? Buffer.from(hex[1], 'hex') : /^[A-Za-z0-9+/_-]+={0,2}$/.test(t) ? Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64') : Buffer.alloc(0);
  if (b.length !== 32) throw new Error('MENCH_SITE_KEY is not a site key: it has to be 32 bytes, in base64 (44 characters, as openssl rand -base64 32 makes them) or in hex (64 characters).');
  return b;
}
const keysOf = root => ({ root, index: derive(root, 'index'), session: derive(root, 'session'), files: derive(root, 'files') });
async function open(q, { given, mayMake = async () => true, temporary = false, log = () => {} } = {}) {
  const there = !!(await q(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`))[0].there;
  const row = there ? (await q('SELECT key FROM mench.keyring WHERE user_id = 0'))[0] : null;
  if (row && row.key.length !== 32) throw new Error(LOCKED);
  let set = null;
  try { set = given ? decode(given) : null; } catch (e) { if (!row) throw e; log(e.message + ' ' + DIFFERENT); return keysOf(row.key); }
  if (set) {
    if (row && !crypto.timingSafeEqual(row.key, set)) { log(DIFFERENT); return keysOf(row.key); }
    if (there) {
      await q('DROP TABLE IF EXISTS mench.keyring');
      log(row ? 'MENCH_SITE_KEY is the key mench.keyring held: the table is dropped, and the key is read from the setting alone' : 'mench.keyring held no key: the table is dropped');
    }
    return keysOf(set);
  }
  if (row) { log('the site key is read from mench.keyring: copy it into the setting MENCH_SITE_KEY, and the next start drops the table'); return keysOf(row.key); }
  if (!(await mayMake())) throw new Error(LOST);
  if (temporary) { log('no MENCH_SITE_KEY: a key for this run only (MENCH_DEV), so sign-ins end when it stops'); return keysOf(crypto.randomBytes(32)); }
  throw new Error(NONE);
}

/* ---------- the fingerprint ---------- */
// 63 bits of a keyed hash of a field and a text, kept in a link's num: the same text under the same field always gives the
// same number. It is how a record an import brought in is found again (apps/3900164.pmsimport.js), and how a member is found from the
// mark of an API key. It says "the same value" and nothing else; the value itself is on the ledger as it reads.
const blind = (keys, field, text) => (crypto.createHmac('sha256', keys.index).update(field + ':' + text).digest().readBigUInt64BE(0) & 0x7fffffffffffffffn).toString();

/* ---------- the file of a limited post ---------- */
// Named by a keyed fingerprint of its hash, so its name says nothing about the file, and encrypted under a key made from the
// site key and that name. AES-256-CTR, so any part of a video opens on its own when a player asks for it.
const fileName = (keys, sha) => crypto.createHmac('sha256', keys.index).update('file:' + sha).digest('hex');
const fileKey = (keys, name) => derive(Buffer.concat([keys.files, Buffer.from(String(name))]), 'file');

module.exports = { email, phone, open, blind, fileName, fileKey };
