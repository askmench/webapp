// Unseal (Shervin, 10 December 2026): "remove the entire seal logic by unsealing all the values you sealed and placing
// them back on chain". The ledger is not published; the database stays private to whoever runs it, so a value is written
// as it reads and can be searched like any other.
//
// Every value sealed since 7 December (an email or a phone number, an AI key, a connection's credentials, what a connection
// brought in, the words of a limited post and of its links) is opened here and written back in place: on mench.chains and
// on the caches (mench.links.value, mench.posts.body). Nothing else on the chain changes: not its id, its time, its num or
// who wrote it. A value that does not open is left as it is and named in the log.
//
// A value was sealed as `enc:1:<nonce>:<ciphertext>` (AES-256-GCM), under the key of one member or one connection, and tied
// to a label "<field>:<member>". Which key and which label is not written beside it, so each is tried from what the chain
// itself names (its two users, its writer, the author of its post), then from the keys of the connections: the cipher says
// when it is the right one. What worked for one kind of chain is tried first for the next.
//
// It runs at every start until nothing sealed is left (the server says so in its log), then deletes the member keys, which
// open nothing any more. This file can be deleted once production has said "nothing sealed is left".
'use strict';
const crypto = require('crypto');

const TOKEN = /(^|\n)enc:1:([A-Za-z0-9_-]{16}):([A-Za-z0-9_-]{22,})$/;
const TOKEN_SQL = `(^|\n)enc:1:[A-Za-z0-9_-]{16}:[A-Za-z0-9_-]{22,}$`;
const derive = (key, label) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'mench:' + label, 32));
function unlock(key, nonce, body, about) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  d.setAAD(Buffer.from(about));
  d.setAuthTag(body.subarray(body.length - 16));
  return Buffer.concat([d.update(body.subarray(0, body.length - 16)), d.final()]);
}
const isSealed = v => TOKEN.test(String(v ?? ''));

// What opens one chain. keyOf(id): the key of a member or a connection, or null. others: the ids of the keys that are not a
// member's (connections). Gives open(row) → the value as it reads, or null; and pattern(row), the kind of chain it is.
// row: { type, creator, user_in, user_out, post_in, post_out, value, author_in, author_out }.
function opener(keyOf, others = []) {
  const learned = new Map();                                    // a kind of chain → [owner, label] that opened the last one
  const pattern = r => r.type + '|' + (r.user_in ?? '-') + '|' + (r.post_in || r.post_out ? 'p' : '-');
  const role = (r, name) => ({ user_out: r.user_out, user_in: r.user_in, creator: r.creator, author_in: r.author_in, author_out: r.author_out })[name];
  const LABELS = [['pair', r => r.user_in + ':' + r.user_out], ['post', (r, o) => 'post:' + o], ['link', (r, o) => 'link:' + o], ['back', r => r.user_out + ':' + r.user_in], ['field', (r, o) => r.user_in + ':' + o]];
  const tryOpen = (r, nonce, body, ownerName, ownerId, label) => {
    if (!ownerId) return null;
    const key = keyOf(ownerId); if (!key) return null;
    const about = label[1](r, ownerId); if (/null|undefined/.test(about)) return null;
    try { const plain = unlock(key, nonce, body, about); let end = plain.length; while (end && plain[end - 1] === 0) end--; return plain.subarray(0, end).toString('utf8'); }
    catch (e) { return null; }
  };
  function open(r) {
    const m = TOKEN.exec(r.value); if (!m) return null;
    const nonce = Buffer.from(m[2], 'base64url'), body = Buffer.from(m[3], 'base64url'), head = r.value.slice(0, m.index + m[1].length);
    const was = learned.get(pattern(r));
    if (was) { const id = was.owner.startsWith('#') ? was.owner.slice(1) : role(r, was.owner), t = tryOpen(r, nonce, body, was.owner, id, LABELS.find(l => l[0] === was.label)); if (t !== null) return head + t; }
    for (const name of ['user_out', 'author_in', 'creator', 'user_in', 'author_out']) for (const label of LABELS) {
      const t = tryOpen(r, nonce, body, name, role(r, name), label); if (t !== null) { learned.set(pattern(r), { owner: name, label: label[0] }); return head + t; }
    }
    for (const id of others) for (const label of LABELS) {
      const t = tryOpen(r, nonce, body, '#' + id, id, label); if (t !== null) { learned.set(pattern(r), { owner: '#' + id, label: label[0] }); return head + t; }
    }
    return null;
  }
  return { open, pattern };
}

// pool: a pg Pool. root: the site key (sitekey.js). log(line). Answers { opened, failed, left, fields, keysDeleted }.
async function unseal(pool, root, log = () => {}, { batch = 1000, members = 4430, follow = 3453406, contact = [3288, 4783] } = {}) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, started = Date.now();
  const wrapKey = derive(root, 'wrap');
  if (!(await q(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`))[0].there) return { opened: 0, failed: 0, left: 0, fields: [] };
  // every key the keyring still holds, opened as it is first needed
  const stored = new Map((await q('SELECT user_id, key FROM mench.keyring WHERE user_id <> 0')).map(r => [String(r.user_id), r.key])), opened$ = new Map();
  const keyOf = id => {
    const k = String(id);
    if (!opened$.has(k)) { let key = null; const s = stored.get(k); if (s) try { key = unlock(wrapKey, s.subarray(0, 12), s.subarray(12), 'member:' + k); } catch (e) { /* not this site's */ } opened$.set(k, key); }
    return opened$.get(k);
  };
  // the keys of what is not a member: connections, which sealed what they brought in under their own key
  const memberIds = new Set((await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [members])).map(r => String(r.user_out)));
  const others = [...stored.keys()].filter(id => !memberIds.has(id));
  const { open, pattern } = opener(keyOf, others);

  let after = 0, opened = 0, said = 0;
  const failed = [], fields = new Set();
  for (;;) {
    const rows = await q(`SELECT c.id, c.type, c.creator, c.user_in, c.user_out, c.post_in, c.post_out, c.value,
        (SELECT a.creator FROM mench.chains a WHERE a.id = c.post_in) AS author_in, (SELECT a.creator FROM mench.chains a WHERE a.id = c.post_out) AS author_out
      FROM mench.chains c WHERE c.id > $1 AND strpos(c.value, 'enc:1:') > 0 AND c.value ~ $2 ORDER BY c.id LIMIT ${batch}`, [after, TOKEN_SQL]);
    if (!rows.length) break;
    after = Number(rows[rows.length - 1].id);
    const ids = [], values = [], posts = [];
    for (const r of rows) {
      const plain = open(r);
      if (plain === null) { failed.push(r); continue; }
      ids.push(String(r.id)); values.push(plain); posts.push(r.post_in && !r.user_in && !r.user_out && !r.post_out ? String(r.post_in) : null);
      if (r.post_in === null && r.post_out === null && r.user_in !== null && r.user_out !== null && Number(r.type) !== follow && !contact.includes(Number(r.user_in))) fields.add(Number(r.user_in));
    }
    if (ids.length) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(`UPDATE mench.chains c SET value = s.value FROM unnest($1::bigint[], $2::text[]) AS s(id, value) WHERE c.id = s.id AND c.value ~ $3`, [ids, values, TOKEN_SQL]);
        await client.query(`UPDATE mench.links l SET value = s.value FROM unnest($1::bigint[], $2::text[]) AS s(id, value) WHERE l.id = s.id`, [ids, values]);
        await client.query(`UPDATE mench.posts p SET body = nullif(substr(s.value, strpos(s.value, E'\\n') + 1), s.value)
          FROM unnest($1::bigint[], $2::text[], $3::bigint[]) AS s(id, value, post) WHERE s.post IS NOT NULL AND p.id = s.post AND p.version = s.id`, [ids, values, posts]);
        await client.query('COMMIT');
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
      opened += ids.length;
    }
    if (opened - said >= 20000) { said = opened; log(opened + ' values opened and written back so far (' + Math.round((Date.now() - started) / 1000) + ' s)'); }
  }
  const left = Number((await q(`SELECT count(*) AS n FROM mench.chains WHERE strpos(value, 'enc:1:') > 0 AND value ~ $1`, [TOKEN_SQL]))[0].n);
  if (opened || failed.length) log(opened + ' values opened and written back as they read, in ' + Math.round((Date.now() - started) / 1000) + ' s' + (failed.length ? '; ' + failed.length + ' did not open and were left as they are' : ''));
  if (failed.length) {
    const kinds = new Map(); for (const r of failed) kinds.set(pattern(r), (kinds.get(pattern(r)) || 0) + 1);
    log('did not open, by type|field|post: ' + [...kinds].slice(0, 20).map(([k, n]) => k + ' ×' + n).join(', ') + '; chains ' + failed.slice(0, 12).map(r => r.id).join(', '));
  }
  return { opened, failed: failed.length, left, fields: [...fields] };
}

// Once nothing sealed is left: the member keys open nothing, and are deleted. The site key (row 0) stays.
async function dropMemberKeys(pool) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const [n] = await q(`SELECT count(*) AS n FROM mench.chains WHERE strpos(value, 'enc:1:') > 0 AND value ~ $1`, [TOKEN_SQL]);
  if (Number(n.n)) return 0;
  return (await pool.query('DELETE FROM mench.keyring WHERE user_id <> 0')).rowCount;
}

module.exports = { unseal, dropMemberKeys, opener, unlock, derive, isSealed, TOKEN, TOKEN_SQL };
