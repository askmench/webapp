// Merging users on the ledger (Shervin, 14 December 2026, 6:27 pm): mench.project as db/schema.sql has it now, which reads
// a link from a user to another user that voids the first one's own version as "this user was merged into that one"
// (see merge.js). Set at every start, so the database's write path never differs from db/schema.sql.
//
// The first time, before it is set, the ledger is asked whether it already holds a chain of that shape: written before the
// shape meant a merge, it was read then as a plain link, and a rebuild of the caches would read it as a merge. If one is
// there, nothing is set, merging stays off, and the log says so. Nothing else of the ledger is touched.
//
// It goes in one transaction, its waits cut short: a ledger in use is asked again later (server.js), and until then the
// write path is exactly what it was.
'use strict';
const fs = require('fs'), path = require('path');
const { definition } = require('./app');
const SCHEMA = path.join(__dirname, 'schema.sql');
const sleep = ms => new Promise(done => setTimeout(done, ms));
const MARK = 'merged := true';                               // what the merging mench.project has that the earlier one had not

// Whether mench.project merges already
async function merges(q) {
  const [r] = await q(`SELECT p.prosrc AS src FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname = 'project'`);
  return !!r && String(r.src).includes(MARK);
}
// How many chains already have the merge's shape
const CLASH = `SELECT count(*) AS n FROM mench.chains m JOIN mench.chains v ON v.id = m.voids
  WHERE m.voids IS NOT NULL AND m.user_in IS NOT NULL AND m.user_out IS NOT NULL AND m.post_in IS NULL AND m.post_out IS NULL AND m.user_out <> m.user_in
    AND v.user_in = m.user_in AND v.user_out IS NULL AND v.post_in IS NULL AND v.post_out IS NULL`;

// Returns { set: true } once mench.project merges ({ first: true } when this start set it for the first time), or
// { set: false, clash: n } when chains of the shape are already there. Throws when the ledger could not be had.
async function installMerge(pool, log = () => {}, { tries = 4, wait = 3000, lock = '5s' } = {}) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const had = await merges(q);
  if (!had) {
    const [c] = await q(CLASH);
    if (Number(c.n) > 0) { log('merging users is off: the ledger holds ' + c.n + ' chains of the merge\'s shape written before it meant a merge'); return { set: false, clash: Number(c.n) }; }
  }
  const def = definition(fs.readFileSync(SCHEMA, 'utf8'), 'project');
  let last = null;
  for (let n = 1; n <= tries; n++) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SET LOCAL lock_timeout = '${String(lock).replace(/[^0-9a-z]/gi, '')}'`);
      await client.query(def);
      await client.query('COMMIT');
      if (!had) log('users can be merged: mench.project reads a merge');
      return { set: true, first: !had };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); last = e; } finally { client.release(); }
    if (n < tries) await sleep(wait);
  }
  throw last;
}

module.exports = { installMerge, merges, CLASH, MARK };
