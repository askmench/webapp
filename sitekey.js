// https://mench.com/@5703569 Private Values
// The site key, and the plain forms of an email and a phone number.
//
// What is on Mench is written as it reads, and the database is kept private to whoever runs it. Two kinds of value are the exception, and lie
// locked: what a connection holds of the service it is to (`connections`, below), and the credentials a member keeps (apps/5840354.keep.js), locked in
// their own browser with a key only they have. One secret is behind the first:
//
//   the site key   32 random bytes, in the setting MENCH_SITE_KEY: in base64 (44 characters), or in hex (64 characters,
//                  with or without the 0x or \x a database tool puts in front of a bytea). From it come:
//     session      what signs a member's session cookie, a sign-in code and a website's verification token
//     index        the fingerprint of a value (blind below): the identity an import gives a record it brought in, so it
//                  finds that record again; and the mark by which a member is found from an email or an API key
//     files        the key of a file of a limited intent: the file store is a public bucket, so such a file is kept there
//                  encrypted and handed only to a reader who may open the intent (apps/12524.js)
//     connections  the lock of what a connection holds: its keys, its passwords and its tokens (lock and unlock below), so a copy of
//                  the database without this key opens none of them
//     vault        the lock a member's credentials had before they made one of their own (apps/5840354.js)
//     copies       the key of the copies of Mench that are kept in the file store every night (apps/7880109.js)
//     phones       what the messages to members' phones and computers are signed with (apps/3541686.phone.js)
//
// It lives outside the database, in the host's settings, where no change to the database can lose it and no copy of the
// database (a backup, a fork) carries it. Another key would sign every member out, stop every API key, open no connection any more,
// lock the files of limited intents and make an import write every record a second time.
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

// the same as it is read: a North American number in its parts
const spaced = v => String(v || '').replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '+1 $1 $2 $3');

/* ---------- the site key ---------- */
//   given      MENCH_SITE_KEY as it is set (base64 or hex), or nothing
//   mayMake    may this site be given a key of its own for the run? Only one with no member yet (a new Mench) may
//   temporary  MENCH_DEV on a computer of one's own: with no key set, a key for this run only (sign-ins end when it stops)
//   log        where it says what it did
// On a Mench that has members a missing key is a lost key, and a new one never quietly takes its place.
const LOST = 'The site key is missing on a Mench that has members: MENCH_SITE_KEY is not set. A new key is not made: it would sign every member out, stop every API key and every connection, lock the files of limited intents and make an import write every record a second time. Set MENCH_SITE_KEY to the key this site had (from the copy you kept), or, to start over on purpose, MENCH_NEW_SITE_KEY=yes with a new one.';
const NONE = 'There is no site key. Make one (openssl rand -base64 32), keep a copy somewhere safe, and set it as MENCH_SITE_KEY.';
function decode(given) {
  const t = String(given).trim(), hex = /^(?:0x|\\x)?([0-9a-fA-F]{64})$/.exec(t);      // as DataGrip or psql shows a bytea: 0xFB09… or \xfb09…
  const b = hex ? Buffer.from(hex[1], 'hex') : /^[A-Za-z0-9+/_-]+={0,2}$/.test(t) ? Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64') : Buffer.alloc(0);
  if (b.length !== 32) throw new Error('MENCH_SITE_KEY is not a site key: it has to be 32 bytes, in base64 (44 characters, as openssl rand -base64 32 makes them) or in hex (64 characters).');
  return b;
}
const keysOf = root => ({ root, index: derive(root, 'index'), session: derive(root, 'session'), files: derive(root, 'files'), copies: derive(root, 'copies'), phones: derive(root, 'phones'), connections: derive(root, 'connections') });
async function open({ given, mayMake = async () => true, temporary = false, log = () => {} } = {}) {
  if (given) return keysOf(decode(given));
  if (!(await mayMake())) throw new Error(LOST);
  if (temporary) { log('no MENCH_SITE_KEY: a key for this run only (MENCH_DEV), so sign-ins end when it stops'); return keysOf(crypto.randomBytes(32)); }
  throw new Error(NONE);
}

/* ---------- the fingerprint ---------- */
// 63 bits of a keyed hash of a field and a text, kept in a link's num: the same text under the same field always gives the
// same number. It is how a record an import brought in is found again (apps/3900164.pmsimport.js), and how a member is found from the
// mark of an API key. It says "the same value" and nothing else; the value itself is on Mench as it reads.
const blind = (keys, field, text) => (crypto.createHmac('sha256', keys.index).update(field + ':' + text).digest().readBigUInt64BE(0) & 0x7fffffffffffffffn).toString();

/* ---------- what a connection holds ---------- */
// What a member gave to connect a service, and what that service gave for it: locked before it is written (AES-256-GCM), with the connection's own number in
// the lock, so that it opens for that connection alone. Read back, it is a text, as it was; null where this key does not open it. One without a lock is read as it stands.
const LOCKED = 'k1.', whose = conn => Buffer.from('connection:' + Number(conn));
const lock = (keys, conn, text) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keys.connections, iv).setAAD(whose(conn)), body = Buffer.concat([c.update(String(text), 'utf8'), c.final()]); return LOCKED + Buffer.concat([iv, c.getAuthTag(), body]).toString('base64'); };
const isLocked = value => String(value ?? '').startsWith(LOCKED);
const unlock = (keys, conn, value) => {
  if (!isLocked(value)) return String(value ?? '');
  try { const raw = Buffer.from(String(value).slice(LOCKED.length), 'base64'), d = crypto.createDecipheriv('aes-256-gcm', keys.connections, raw.subarray(0, 12)).setAAD(whose(conn)).setAuthTag(raw.subarray(12, 28)); return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'); }
  catch (e) { return null; }
};

/* ---------- the file of a limited intent ---------- */
// Named by a keyed fingerprint of its hash, so its name says nothing about the file, and encrypted under a key made from the
// site key and that name. AES-256-CTR, so any part of a video opens on its own when a player asks for it.
const fileName = (keys, sha) => crypto.createHmac('sha256', keys.index).update('file:' + sha).digest('hex');
const fileKey = (keys, name) => derive(Buffer.concat([keys.files, Buffer.from(String(name))]), 'file');

module.exports = { email, phone, spaced, open, blind, LOCKED, lock, unlock, isLocked, fileName, fileKey };
