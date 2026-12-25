// @ts-check
// A database made while an entity was called a user, and an intent a post: its tables, columns, indexes, functions and views take the names
// of today, once. What Mench is, in full: https://mench.com/about
//
// Only names change. No chain is written, none is changed, and no row is moved: PostgreSQL renames a column of millions of rows in an
// instant. It is all of it or none (one transaction, under the writer lock), it waits for the queries under way, and a database that has
// the names of today is left alone. The forks beside the ledger (the same tables with a postfix) are renamed with it, each as it stands:
// a function or a view says today's names and does what it did. What the site's own should do is then keep.js's to see to.
'use strict';
const together = require('../together');

const PAIRS = /** @type {[RegExp, string][]} */ ([[/users/g, 'entities'], [/posts/g, 'intents'], [/user/g, 'entity'], [/post/g, 'intent']]);
/** a name of the database as it is today @param {string} name */
const today = name => PAIRS.reduce((s, [was, is]) => s.replace(was, is), name);
// what PostgreSQL itself calls so
const THEIRS = /^(current_user|session_user|system_user|postgres)$/;
/** what a function or a view says, with its names as they are today @param {string} sql */
const text = sql => sql.replace(/[a-z_][a-z0-9_]*/g, w => /user|post/.test(w) && !THEIRS.test(w) ? today(w) : w);
const OLD = '(user|post)', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));

/** @param {Mench.Query} q @returns {Promise<{ tables: string[], columns: number, indexes: number, functions: number }>} */
async function once(q) {
  const id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', HERE = `n.nspname = 'mench'`, done = { tables: /** @type {string[]} */ ([]), columns: 0, indexes: 0, functions: 0 };
  const olds = (await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'r' AND c.relname ~ '^(users|posts)(_[a-z][a-z0-9]{1,15})?$' ORDER BY 1`)).map(r => String(r.name));
  if (!olds.length) return done;
  await q('SET LOCAL check_function_bodies = off');                    // (each is made again as it was, in whatever order, over tables that are being renamed)
  const views = await q(`SELECT c.relname AS name, pg_get_viewdef(c.oid) AS sql FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'v' ORDER BY c.oid`);
  const functions = await q(`SELECT p.oid::regprocedure::text AS sign, pg_get_functiondef(p.oid) AS sql, pg_get_function_arguments(p.oid) || ' ' || pg_get_function_result(p.oid) ~ $1 AS signed
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE ${HERE} AND p.prokind = 'f' AND l.lanname IN ('sql', 'plpgsql') ORDER BY p.oid`, [OLD]);
  for (const v of [...views].reverse()) await q(`DROP VIEW mench.${id(v.name)}`);
  for (const f of functions) if (f.signed) await q(`DROP FUNCTION ${f.sign}`);      // (what it is handed cannot be renamed where it stands)
  for (const c of await q(`SELECT c.relname AS at, a.attname AS name FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped AND a.attname ~ '^(user|post)_(in|out)$' ORDER BY 1, a.attnum`)) {
    await q(`ALTER TABLE mench.${id(c.at)} RENAME COLUMN ${id(c.name)} TO ${id(today(c.name))}`); done.columns++; }
  for (const t of olds) { await q(`ALTER TABLE mench.${id(t)} RENAME TO ${id(today(t))}`); done.tables.push(today(t)); }
  for (const i of await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'i' AND c.relname ~ $1 ORDER BY 1`, [OLD])) { await q(`ALTER INDEX mench.${id(i.name)} RENAME TO ${id(today(i.name))}`); done.indexes++; }      // (a key goes with its index)
  for (const k of await q(`SELECT k.conname AS name, c.relname AS at FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND k.conname ~ $1`, [OLD])) await q(`ALTER TABLE mench.${id(k.at)} RENAME CONSTRAINT ${id(k.name)} TO ${id(today(k.name))}`);
  for (const t of await q(`SELECT t.tgname AS name, c.relname AS at FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND NOT t.tgisinternal AND t.tgname ~ $1`, [OLD])) await q(`ALTER TRIGGER ${id(t.name)} ON mench.${id(t.at)} RENAME TO ${id(today(t.name))}`);
  for (const f of functions) if (f.signed || text(f.sql) !== f.sql) { await q(text(f.sql)); done.functions++; }
  for (const v of views) await q(`CREATE VIEW mench.${id(today(v.name))} AS ${text(v.sql)}`);
  return done;
}
/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number }} [o]
 * @returns {Promise<Awaited<ReturnType<typeof once>> | null>} what was renamed, or null where there was nothing to rename
 */
async function rename(pool, log = () => {}, { tries = 40, pause = 3000 } = {}) {
  const there = async () => (await pool.query(`SELECT to_regclass('mench.users') IS NOT NULL OR to_regclass('mench.posts') IS NOT NULL AS old`)).rows[0].old;
  if (!(await there())) return null;
  for (let n = 1; ; n++) {
    try {                                                              // (who writes a chain waits, and writes it under the new names)
      const done = await together(pool, async q => { await q(`SET LOCAL lock_timeout = '15s'`); return once(q); });
      if (done.tables.length) log('the database says entity and intent: ' + done.tables.join(', ') + ' and ' + done.columns + ' columns, ' + done.indexes + ' indexes and ' + done.functions + ' functions have their names of today');
      return done;
    } catch (e) {                                                      // a query of the server before this one holds a table, or the two waited for each other: tried again
      if (!['55P03', '40P01', '57014'].includes((e && /** @type {any} */ (e).code)) || n >= tries) throw e;
      log('the database\'s names wait for a query under way (' + n + ')');
    }
    await wait(pause);
  }
}
module.exports = { rename, today, text };
