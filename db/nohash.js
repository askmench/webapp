// No hash (Shervin, 10 December 2026): "delete the chain hash as well since we don't need to prove anything to anyone".
// A database made before then has a hash column and the functions that fold it; this brings it to db/schema.sql as it is
// now, once, at the server's start. The functions are taken from db/schema.sql itself, so the two never differ.
//
//   1. the write path as db/schema.sql has it (db/app.js: mench.append_via and mench.append, which read and write no hash)
//   2. mench.chains_guard and mench.takedown as db/schema.sql writes them
//   3. the hash's own functions dropped, and the view that showed it (the server makes mench.ledger again without it)
//   4. the hash column dropped
// A ledger that has no hash column is not touched: its write path is db/app.js's to keep, at every start.
'use strict';
const fs = require('fs'), path = require('path');
const { definition, addApp } = require('./app');

const SCHEMA = path.join(__dirname, 'schema.sql');

async function dropHash(pool, log = () => {}) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const [col] = await q(`SELECT 1 AS there FROM information_schema.columns WHERE table_schema = 'mench' AND table_name = 'chains' AND column_name = 'hash'`);
  if (!col) return false;
  await addApp(pool, log);      // the write path that folds no hash, with the column it writes its app into
  const text = fs.readFileSync(SCHEMA, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL lock_timeout = '20s'`);
    for (const name of ['chains_guard', 'takedown']) await client.query(definition(text, name));
    await client.query('DROP VIEW IF EXISTS mench.ledger');
    await client.query('DROP FUNCTION IF EXISTS mench.verify()');
    await client.query('DROP FUNCTION IF EXISTS mench.chain_hash(bytea, mench.chains, text)');
    await client.query('DROP FUNCTION IF EXISTS mench.value_hash(text)');
    await client.query('ALTER TABLE mench.chains DROP COLUMN hash');
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  log('the chain hash is gone: its column, its functions, and the check of it at each start');
  return true;
}

module.exports = { dropHash, definition };
