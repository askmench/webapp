// Private values. An email, a phone number or a service credential is sealed before it reaches the ledger,
// so the ledger can be copied and published and still say nothing about how to reach anyone.
//
//   value   enc:1:<nonce>:<ciphertext>   AES-256-GCM under the member's own key
//   num     a blind index                a keyed fingerprint of the text, so a member can be found by email without storing it
//
// Keys live in mench.keyring, the one table that is never published:
//   row 0   the site key: 32 random bytes made on first use, locked with MENCH_SECRET when that is set
//   row N   member N's key, locked with the site key. Deleting the row makes that member's sealed values unreadable for good.
'use strict';
const crypto = require('crypto');

const SEALED = /^enc:1:([A-Za-z0-9_-]{16}):([A-Za-z0-9_-]{22,})$/;
const SEALED_SQL = '^enc:1:[A-Za-z0-9_-]{16}:[A-Za-z0-9_-]{22,}$';           // the same test, for PostgreSQL

const derive = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'mench:' + label, 32));
function lock(key, plain, about) {
  const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, nonce);
  c.setAAD(Buffer.from(about));
  return { nonce, body: Buffer.concat([c.update(plain), c.final(), c.getAuthTag()]) };
}
function unlock(key, nonce, body, about) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  d.setAAD(Buffer.from(about));
  d.setAuthTag(body.subarray(body.length - 16));
  return Buffer.concat([d.update(body.subarray(0, body.length - 16)), d.final()]);
}
// a key at rest: nonce + locked key, 60 bytes
const wrap = (key, inner, about) => { const { nonce, body } = lock(key, inner, about); return Buffer.concat([nonce, body]); };
const unwrap = (key, blob, about) => unlock(key, blob.subarray(0, 12), blob.subarray(12), about);

/* ---------- what a member types, in the one form it is stored and looked up in ---------- */
const email = s => { const e = String(s ?? '').trim().toLowerCase(); return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null; };
// Ten digits are read as a North American number. Anything longer is taken as already carrying its country code.
const phone = s => {
  const t = String(s ?? '').trim();
  if (/[^\d\s()+.\-]/.test(t)) return null;
  const d = t.replace(/\D/g, '');
  return d.length < 10 || d.length > 15 ? null : '+' + (d.length === 10 ? '1' + d : d);
};

/* ---------- the keyring ---------- */
// q(sql, args) runs one statement and resolves to its rows. secret is MENCH_SECRET, or empty.
async function openKeyring(q, secret) {
  let host = null;
  if (secret) {
    if (String(secret).trim().length < 32) throw new Error('MENCH_SECRET is too short: use at least 32 random characters');
    host = derive(Buffer.from(String(secret).trim()), 'host');
  }
  const read = async () => (await q('SELECT key FROM mench.keyring WHERE user_id = 0'))[0];
  let row = await read();
  if (!row) {
    const fresh = crypto.randomBytes(32);
    await q('INSERT INTO mench.keyring (user_id, key) VALUES (0, $1) ON CONFLICT (user_id) DO NOTHING', [host ? wrap(host, fresh, 'site') : fresh]);
    row = await read();
  }
  let site;
  if (row.key.length === 32) {                                            // made before MENCH_SECRET was set: lock it now
    site = row.key;
    if (host) await q('UPDATE mench.keyring SET key = $1 WHERE user_id = 0 AND key = $2', [wrap(host, site, 'site'), site]);
  } else {
    if (!host) throw new Error('MENCH_SECRET is not set, and the site key is locked with it');
    try { site = unwrap(host, row.key, 'site'); } catch (e) { throw new Error('MENCH_SECRET is not the one the site key was locked with'); }
  }
  return { index: derive(site, 'index'), wrap: derive(site, 'wrap'), session: derive(site, 'session'), files: derive(site, 'files'), locked: !!host };
}

const newMemberKey = (keys, id) => { const key = crypto.randomBytes(32); return { key, stored: wrap(keys.wrap, key, 'member:' + id) }; };
const readMemberKey = (keys, id, stored) => unwrap(keys.wrap, stored, 'member:' + id);
async function memberKey(q, keys, id, create = false) {
  if (!(Number(id) > 0)) throw new Error('No such member');
  const read = async () => (await q('SELECT key FROM mench.keyring WHERE user_id = $1', [id]))[0];
  let row = await read();
  if (!row && create) {
    await q('INSERT INTO mench.keyring (user_id, key) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING', [id, newMemberKey(keys, id).stored]);
    row = await read();
  }
  return row ? readMemberKey(keys, id, row.key) : null;
}

/* ---------- sealing ---------- */
// The blind index: 63 bits of a keyed hash, stored in the chain's num. The same text under the same field always gives the same number.
const blind = (keys, field, text) => (crypto.createHmac('sha256', keys.index).update(field + ':' + text).digest().readBigUInt64BE(0) & 0x7fffffffffffffffn).toString();

// The value is tied to its field and its member, so a sealed value copied onto another member's chain does not open.
function seal(key, field, member, text) {
  const plain = Buffer.from(String(text), 'utf8');
  if (plain.includes(0)) throw new Error('A sealed value cannot hold a zero byte');
  const padded = Buffer.alloc(Math.max(32, Math.ceil(plain.length / 32) * 32));   // padded to 32 bytes at a time, so its length says little
  plain.copy(padded);
  const { nonce, body } = lock(key, padded, field + ':' + member);
  return 'enc:1:' + nonce.toString('base64url') + ':' + body.toString('base64url');
}
function open(key, field, member, value) {
  const m = SEALED.exec(String(value ?? ''));
  if (!m) return null;
  const plain = unlock(key, Buffer.from(m[1], 'base64url'), Buffer.from(m[2], 'base64url'), field + ':' + member);
  let end = plain.length;
  while (end && plain[end - 1] === 0) end--;
  return plain.subarray(0, end).toString('utf8');
}
const isSealed = value => SEALED.test(String(value ?? ''));

/* ---------- finding and reading on the ledger's link cache ---------- */
// Which member has this text under this field? The blind index narrows it to a handful of links; opening them settles it.
// When several members share the text, the one who had it first is returned.
async function findBy(q, keys, field, text) {
  const rows = await q(`SELECT l.user_out AS id, l.value FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.num = $2 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 8`, [field, blind(keys, field, text)]);
  for (const r of rows) {
    try { const key = await memberKey(q, keys, r.id); if (key && open(key, field, r.id, r.value) === text) return Number(r.id); }
    catch (e) { /* a value this site cannot open is not a match */ }
  }
  return null;
}
// A member's own values under a field, newest first.
async function readOf(q, keys, field, member) {
  const key = await memberKey(q, keys, member), out = [];
  if (!key) return out;
  const rows = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND post_in IS NULL AND post_out IS NULL AND value ~ $3 ORDER BY id DESC LIMIT 4`, [field, member, SEALED_SQL]);
  for (const r of rows) { try { out.push(open(key, field, member, r.value)); } catch (e) { /* skip what does not open */ } }
  return out;
}

// A file sent sealed (a photo or a video in a message): named by a keyed fingerprint of its hash, so the name says nothing about
// the file, and sealed under a key made from the site's key and that name, so whoever holds the name and not the keyring
// cannot open it. AES-256-CTR, so any part of a video opens on its own when a player asks for it.
const fileName = (keys, sha) => crypto.createHmac('sha256', keys.index).update('file:' + sha).digest('hex');
const fileKey = (keys, name) => derive(Buffer.concat([keys.files, Buffer.from(String(name))]), 'file');
module.exports = { fileName, fileKey, SEALED_SQL, email, phone, openKeyring, memberKey, newMemberKey, readMemberKey, blind, seal, open, isSealed, findBy, readOf };
