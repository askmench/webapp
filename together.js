// @ts-check
// https://mench.com/@4341 Interactions
// One change on Mench, all of it or none. What is written in `work` stands together or not at all, and is made under the writer
// lock, so nothing is written between what it reads and what it writes. What Mench is: https://mench.com/about
//
//   await together(pool, async run => { … })     run(sql, args) gives the rows. What the work gives back is given back once it stands
'use strict';
/** @template T @param {import('pg').Pool} pool @param {(run: Mench.Query) => Promise<T>} work @returns {Promise<T>} */
module.exports = async (pool, work) => {
  const client = await pool.connect(), run = /** @param {string} sql @param {any[]} [args] */ async (sql, args) => (await client.query(sql, args)).rows;
  try { await run('BEGIN'); await run('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await run('COMMIT'); return out; }
  catch (e) { await run('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
};
