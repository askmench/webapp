// One-off, after db/migrate_legacy.sql. The server runs it on its first start with a database;
// by hand it is: DATABASE_URL=... MENCH_SECRET=... node db/seal_contacts.js
//
// The legacy migration carries every email and phone number over as it was. This seals each one, including
// the versions a member later replaced, and then recomputes every hash, because a chain's hash covers its value.
// It is one transaction: the ledger ends up sealed and verified, or untouched. Running it again finds nothing to do.
'use strict';
const seal = require('../seal');

const FIELDS = { 3288: seal.email, 4783: seal.phone };                       // @EmailAddress and @Phone on the legacy ledger
const OPEN = `user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL
  AND btrim(coalesce(value, '')) <> '' AND value !~ $2`;                     // a contact chain whose value is still readable

// Every hash again, in id order, each over the one before it: the same fold mench.append() does one chain at a time.
// A value blanked by mench.takedown() keeps the fingerprint written in its receipt, exactly as mench.verify() reads it.
const REHASH = [
  `CREATE FUNCTION pg_temp.mench_next_hash(before bytea, c mench.chains) RETURNS bytea LANGUAGE plpgsql STABLE AS $f$
   DECLARE receipt text;
   BEGIN
     IF c.value IS NULL THEN
       SELECT left(r.value, 64) INTO receipt FROM mench.chains r
        WHERE r.voids = c.id AND r.value ~ '^[0-9a-f]{64}' AND num_nonnulls(r.user_in, r.user_out, r.post_in, r.post_out) = 0 ORDER BY r.id LIMIT 1;
     END IF;
     RETURN mench.chain_hash(before, c, coalesce(receipt, mench.value_hash(c.value)));
   END $f$`,
  `CREATE AGGREGATE pg_temp.mench_chain(mench.chains) (SFUNC = pg_temp.mench_next_hash, STYPE = bytea)`,
  `UPDATE mench.chains c SET hash = h.hash
     FROM (SELECT x.id, pg_temp.mench_chain(x) OVER (ORDER BY x.id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS hash FROM mench.chains x) h
    WHERE c.id = h.id AND c.hash <> h.hash`,
  `DROP AGGREGATE pg_temp.mench_chain(mench.chains)`,
  `DROP FUNCTION pg_temp.mench_next_hash(bytea, mench.chains)`
];

const openCount = async (q, fields) => Number((await q(`SELECT count(*) AS n FROM mench.chains WHERE ${OPEN}`, [fields, seal.SEALED_SQL]))[0].n);

async function sealContacts(pool, keys, log = () => {}) {
  const fields = Object.keys(FIELDS).map(Number), started = Date.now();
  const client = await pool.connect();
  const q = async (sql, args) => (await client.query(sql, args)).rows;
  let out;
  try {
    await client.query('BEGIN');
    if (!(await q('SELECT pg_try_advisory_xact_lock(64167) AS free'))[0].free) { await client.query('ROLLBACK'); return { sealed: 0, busy: true }; }
    const rows = await q(`SELECT id, user_in AS field, user_out AS member, value FROM mench.chains WHERE ${OPEN} ORDER BY id`, [fields, seal.SEALED_SQL]);
    if (!rows.length) { await client.query('ROLLBACK'); return { sealed: 0 }; }
    log('sealing ' + rows.length + ' contact values');

    // a key for every member who has one of these values
    const members = [...new Set(rows.map(r => String(r.member)))];
    const key = new Map((await q('SELECT user_id, key FROM mench.keyring WHERE user_id = ANY($1)', [members])).map(r => [String(r.user_id), seal.readMemberKey(keys, r.user_id, r.key)]));
    const fresh = members.filter(m => !key.has(m)).map(m => ({ id: m, ...seal.newMemberKey(keys, m) }));
    if (fresh.length) await q('INSERT INTO mench.keyring (user_id, key) SELECT * FROM unnest($1::bigint[], $2::bytea[])', [fresh.map(f => f.id), fresh.map(f => f.stored)]);
    for (const f of fresh) key.set(f.id, f.key);

    // a value that reads as an email or a phone number is stored in its one plain form; anything else is sealed as written
    const ids = [], nums = [], values = [], texts = [];
    for (const r of rows) {
      const text = FIELDS[r.field](r.value) || String(r.value).trim();
      ids.push(String(r.id)); texts.push(text);
      nums.push(seal.blind(keys, r.field, text.toLowerCase()));
      values.push(seal.seal(key.get(String(r.member)), r.field, r.member, text));
    }

    await client.query('ALTER TABLE mench.chains DISABLE TRIGGER chains_guard');   // the ledger is append-only; this is the one rewrite, before launch
    await q(`UPDATE mench.chains c SET value = s.value, num = s.num FROM unnest($1::bigint[], $2::bigint[], $3::text[]) AS s(id, num, value) WHERE c.id = s.id`, [ids, nums, values]);
    log('recomputing every hash');
    let rehashed = 0;
    for (const sql of REHASH) { const r = await client.query(sql); if (/^UPDATE/.test(sql)) rehashed = r.rowCount; }
    await client.query('ALTER TABLE mench.chains ENABLE TRIGGER chains_guard');
    await q(`UPDATE mench.links l SET value = c.value, num = c.num FROM mench.chains c WHERE c.id = l.id AND l.id = ANY($1)`, [ids]);

    // nothing is kept unless all of it checks out: every stored value opens to the text it was made from, no value is left open, every hash follows
    const stored = new Map((await q('SELECT id, user_in AS field, user_out AS member, num, value FROM mench.chains WHERE id = ANY($1)', [ids])).map(r => [String(r.id), r]));
    ids.forEach((id, i) => {
      const r = stored.get(id);
      if (!r || String(r.num) !== nums[i] || seal.open(key.get(String(r.member)), r.field, r.member, r.value) !== texts[i]) throw new Error('chain ' + id + ' did not read back');
    });
    const left = await openCount(q, fields), [v] = await q('SELECT chains, bad FROM mench.verify()');
    if (left || Number(v.bad)) throw new Error('check failed: ' + left + ' values still open, ' + v.bad + ' hashes do not follow');
    await client.query('COMMIT');
    out = { sealed: ids.length, members: members.length, rehashed, chains: Number(v.chains) };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
  // the rows as they were still sit in the table files until the tables are rewritten
  for (const table of ['mench.chains', 'mench.links']) await pool.query('VACUUM (FULL, ANALYZE) ' + table);
  return { ...out, seconds: Math.round((Date.now() - started) / 1000) };
}

// what the status page shows: how many contact values are sealed, and how many are still open
async function contactCounts(q) {
  const fields = Object.keys(FIELDS).map(Number);
  const [r] = await q(`SELECT count(*) FILTER (WHERE value ~ $2) AS sealed, count(*) FILTER (WHERE btrim(coalesce(value, '')) <> '' AND value !~ $2) AS open
    FROM mench.chains WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [fields, seal.SEALED_SQL]);
  return { sealed: Number(r.sealed), open: Number(r.open) };
}

module.exports = { sealContacts, contactCounts, FIELDS };

if (require.main === module) (async () => {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  if (!url) { console.error('Set DATABASE_URL'); process.exit(1); }
  const pool = new Pool({ connectionString: url, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false });
  try {
    const keys = await seal.openKeyring(async (sql, args) => (await pool.query(sql, args)).rows, process.env.MENCH_SECRET);
    console.log(await sealContacts(pool, keys, console.log), await contactCounts(async (sql, args) => (await pool.query(sql, args)).rows));
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await pool.end(); }
})();
