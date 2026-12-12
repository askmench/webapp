// Bringing the site key back from a copy of the database (12 December 2026). mench.keyring was dropped by mistake at about
// 12:10 pm; Render restored the database as it was before into a copy, mench-db-copy. When a start finds no mench.keyring
// and KEYRING_FROM names that copy, the server reads the table from the copy and writes it back here, rows and all, before
// the site key is opened. The key travels from one database to the other inside Render and is never logged.
//
// KEYRING_FROM: either the copy's internal connection string (put in by hand in the Render dashboard), or
// "<internal host>/<database name>", which takes the user and password of DATABASE_URL: a copy restored from a backup keeps
// the roles it had. With no mench.keyring here and nothing to read it from, nothing is done and the start says why.
'use strict';
const { Client } = require('pg');

function sources(from, own) {
  const out = [], base = (() => { try { return new URL(own); } catch (e) { return null; } })();
  if (/^postgres(ql)?:\/\//.test(from)) out.push(from);
  else if (base) {
    const [host, db] = String(from).split('/');
    for (const name of [...new Set([db, base.pathname.slice(1)].filter(Boolean))]) { const u = new URL(base.href); u.hostname = host; u.port = u.port || '5432'; u.pathname = '/' + name; out.push(u.href); }
  }
  return out;
}

async function restore(pool, { from, own, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  if ((await q(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`))[0].there) return 'there';
  if (!from) return 'missing';
  let rows = null, last = '';
  for (const url of sources(from, own)) {
    for (const ssl of [false, { rejectUnauthorized: false }]) {
      const c = new Client({ connectionString: url, ssl, connectionTimeoutMillis: 10000, statement_timeout: 10000 });
      try {
        await c.connect();
        if (!(await c.query(`SELECT to_regclass('mench.keyring') IS NOT NULL AS there`)).rows[0].there) { last = 'the copy has no mench.keyring either'; continue; }
        rows = (await c.query('SELECT user_id, key FROM mench.keyring ORDER BY user_id')).rows;
        break;
      } catch (e) { last = e.message.replace(/postgres(ql)?:\/\/\S+/g, '<address>'); }
      finally { await c.end().catch(() => {}); }
    }
    if (rows) break;
  }
  if (!rows) { log('mench.keyring was not read from the copy: ' + last); return 'unread'; }
  if (!rows.some(r => Number(r.user_id) === 0)) { log('the copy holds mench.keyring without the site key (row 0): nothing written'); return 'unread'; }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('CREATE TABLE IF NOT EXISTS mench.keyring (user_id bigint PRIMARY KEY, key bytea NOT NULL)');
    for (const r of rows) await client.query('INSERT INTO mench.keyring (user_id, key) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING', [r.user_id, r.key]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  log('mench.keyring written back from the copy: ' + rows.length + (rows.length === 1 ? ' row' : ' rows') + ', the site key among them');
  return 'restored';
}

module.exports = { restore, sources };
