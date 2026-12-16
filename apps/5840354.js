// @ts-check
// App 5840354 on mench.com: Credentials (@Credentials), as it was named on 15 December 2026. Until then this file was vault.js.
'use strict';
// The credentials vault (Shervin, 11 and 12 December 2026): what a member keeps to sign in elsewhere. Each credential is
// one link on the ledger whose value is locked: AES-256-GCM under a key made from the site key for this purpose alone, so
// what the ledger, its history, a search, an export or a fork holds of it cannot be read. It is opened only for its owner,
// signed in on the site, one credential at a time. The site key is a setting of the server (MENCH_SITE_KEY, since
// 12 December 2026) and is not in the database: a credential is kept from everyone who reads the ledger and from
// someone who holds the database alone, and not from someone who holds the site key as well.
const crypto = require('crypto');
const FIELDS = ['title', 'url', 'username', 'password', 'notes'], MOST = { title: 200, url: 2000, username: 500, password: 2000, notes: 8000 };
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
// one credential as it is kept: every field a trimmed string within its length; null when it has neither a name nor anything to sign in with
function clean(e) {
  const out = {}; for (const f of FIELDS) out[f] = String((e && e[f]) ?? '').replace(/\u0000/g, '').slice(0, MOST[f]); for (const f of ['title', 'url', 'username']) out[f] = out[f].trim();
  if (!out.title) out.title = out.url.replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '') || out.username;
  return out.title && (out.username || out.password || out.notes || out.url) ? out : null;
}
// A pasted table (cells apart by tabs, as copied from a spreadsheet, or by commas or semicolons, as a password manager exports) to rows of cells
function table(text) {
  const s = String(text || '').replace(/^﻿/, ''), first = s.split(/\r?\n/, 1)[0] || '', sep = first.includes('\t') ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (quoted) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; continue; }
    if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(c => c.trim())) rows.push(row); row = []; }
    else cell += ch; }
  row.push(cell); if (row.some(c => c.trim())) rows.push(row);
  return rows;
}
// Which column is which, by its heading: the names LastPass, Apple Passwords, Chrome, Bitwarden, 1Password, Dashlane and a
// hand-made sheet use. { title, url, username, password, notes } each a column number or -1; `headed` false when the first row is no heading.
const HEADS = { title: /^(name|title|account|site ?name|service|entry|item|label)$/, url: /^(url|uri|website|web ?site|site|login_?uri|address|link|web ?address|domain|location)$/,
  username: /^(user ?name|user|login|login_?name|login_?username|e-?mail|email ?address|user ?id|account ?name|id)$/, password: /^(password|pass|pwd|login_?password|pass ?word|secret|passcode)$/, notes: /^(notes?|extra|comments?|description|memo|remarks?)$/ };
function columns(rows) {
  const head = (rows[0] || []).map(c => String(c).trim().toLowerCase()), map = { title: -1, url: -1, username: -1, password: -1, notes: -1 };
  for (const f of FIELDS) map[f] = head.findIndex((h, i) => HEADS[f].test(h) && !Object.values(map).includes(i));
  const headed = map.password >= 0 || (map.username >= 0 && map.url >= 0);
  if (!headed) { const n = Math.max(0, ...rows.slice(0, 5).map(r => r.length));      // no heading: the usual order of a hand-made sheet
    return { headed: false, map: n >= 4 ? { title: 0, url: 1, username: 2, password: 3, notes: n > 4 ? 4 : -1 } : n === 3 ? { title: 0, url: -1, username: 1, password: 2, notes: -1 } : { title: 0, url: -1, username: -1, password: 1, notes: -1 } }; }
  return { headed: true, map };
}
const entries = (rows, { headed, map }) => rows.slice(headed ? 1 : 0).map(r => clean(Object.fromEntries(FIELDS.map(f => [f, map[f] >= 0 ? r[map[f]] ?? '' : ''])))).filter(Boolean);
module.exports = { FIELDS, lock, open, clean, table, columns, entries };
