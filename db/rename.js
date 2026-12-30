// @ts-check
// A database made while an interaction was called a chain: its table, columns, indexes, functions and triggers take the names of today, once.
// What Mench is, in full: https://mench.com/about
//
// Only names change. No interaction is written, none is changed, and no row is moved: PostgreSQL renames a column of millions of rows in an
// instant. It is all of it or none (one transaction, under the writer lock), it waits for the queries under way, and a database that has the
// names of today is left alone. The forks beside it (the same tables with a postfix) are renamed with it, each as it stands. What the site's
// own functions should do is then keep.js's to see to.
//
// The server before this one goes on answering until this one takes its place, and asks by the older names. So for a while there is a view and a
// function under them (OLDER), which are taken away ten minutes on, or at the next start.
'use strict';
const together = require('../together');

const PAIRS = /** @type {[RegExp, string][]} */ ([[/chains_voids/g, 'interactions_replaces'], [/voids/g, 'replaces'], [/chain/g, 'interaction']]);
/** a name of the database as it is today @param {string} name */
const today = name => PAIRS.reduce((s, [was, is]) => s.replace(was, is), name);
/** what a function says, with its names as they are today @param {string} sql */
const text = sql => sql.replace(/[a-z_][a-z0-9_]*/g, w => /chain|voids/.test(w) ? today(w) : w);
const OLD = '(chain|voids)', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
// what the server before this one asks by: it names the app as a plain number, and this one as a bigint (applayer.js), so the database tells the two apart
const WRITES = '(p_app integer, p_domain bigint, p_creator bigint, p_type bigint, p_entity_in bigint DEFAULT NULL, p_entity_out bigint DEFAULT NULL, p_intent_in bigint DEFAULT NULL, p_intent_out bigint DEFAULT NULL, p_num bigint DEFAULT NULL, p_value text DEFAULT NULL, p_voids bigint DEFAULT NULL, p_id bigint DEFAULT NULL, p_time timestamptz DEFAULT NULL)';
const OLDER = ['CREATE VIEW mench.chains AS SELECT id, time, domain, creator, type, entity_in, entity_out, intent_in, intent_out, num, replaces AS voids, value, app FROM mench.interactions',
  `CREATE FUNCTION mench.append_via${WRITES} RETURNS bigint LANGUAGE sql AS $$ SELECT mench.append_via(p_app::bigint, p_domain, p_creator, p_type, p_entity_in, p_entity_out, p_intent_in, p_intent_out, p_num, p_value, p_voids, p_id, p_time) $$`];
const DROPS = ['DROP VIEW IF EXISTS mench.chains', 'DROP FUNCTION IF EXISTS mench.append_via(integer, bigint, bigint, bigint, bigint, bigint, bigint, bigint, bigint, text, bigint, bigint, timestamptz)'];

/** @param {Mench.Query} q @returns {Promise<{ tables: string[], columns: number, indexes: number, functions: number }>} */
async function once(q) {
  const id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', HERE = `n.nspname = 'mench'`, done = { tables: /** @type {string[]} */ ([]), columns: 0, indexes: 0, functions: 0 };
  const olds = (await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'r' AND c.relname ~ '^chains(_[a-z][a-z0-9]{1,15})?$' ORDER BY 1`)).map(r => String(r.name));
  if (!olds.length) return done;
  await q('SET LOCAL check_function_bodies = off');                    // (each is made again as it was, in whatever order, over tables that are being renamed)
  for (const v of await q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = 'v' AND c.relname ~ '^ledger(_[a-z][a-z0-9]{1,15})?$'`)) await q(`DROP VIEW mench.${id(v.name)}`);      // nobody read it
  const functions = await q(`SELECT p.oid::regprocedure::text AS sign, p.proname AS name, pg_get_functiondef(p.oid) AS sql, pg_get_function_arguments(p.oid) ~ 'p_(voids|chain)' AS signed
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE ${HERE} AND p.prokind = 'f' AND l.lanname IN ('sql', 'plpgsql') ORDER BY p.oid`);
  for (const f of functions) if (f.signed) await q(`DROP FUNCTION ${f.sign}`); else if (today(f.name) !== f.name) await q(`ALTER FUNCTION ${f.sign} RENAME TO ${id(today(f.name))}`);      // (the name of what it is handed cannot be changed where it stands)
  for (const t of olds) {
    await q(`ALTER TABLE mench.${id(t)} RENAME COLUMN voids TO replaces`); done.columns++;
    await q(`ALTER TABLE mench.${id(t)} RENAME TO ${id(today(t))}`); done.tables.push(today(t));
  }
  const named = (/** @type {string} */ kind) => q(`SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND c.relkind = $1 AND c.relname ~ $2 ORDER BY 1`, [kind, OLD]);
  for (const s of await named('S')) await q(`ALTER SEQUENCE mench.${id(s.name)} RENAME TO ${id(today(s.name))}`);
  for (const i of await named('i')) { await q(`ALTER INDEX mench.${id(i.name)} RENAME TO ${id(today(i.name))}`); done.indexes++; }      // (a key goes with its index)
  for (const k of await q(`SELECT k.conname AS name, c.relname AS at FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND k.conname ~ $1`, [OLD])) await q(`ALTER TABLE mench.${id(k.at)} RENAME CONSTRAINT ${id(k.name)} TO ${id(today(k.name))}`);
  for (const t of await q(`SELECT t.tgname AS name, c.relname AS at FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${HERE} AND NOT t.tgisinternal AND t.tgname ~ $1`, [OLD])) await q(`ALTER TRIGGER ${id(t.name)} ON mench.${id(t.at)} RENAME TO ${id(today(t.name))}`);
  for (const f of functions) if (f.signed || text(f.sql) !== f.sql) { await q(text(f.sql)); done.functions++; }
  if (olds.includes('chains')) for (const sql of OLDER) await q(sql);
  return done;
}
/** what the server before this one asked by is taken away: nothing where it is gone already @param {any} pool */
const letGo = pool => together(pool, async q => { await q(`SET LOCAL lock_timeout = '15s'`); for (const sql of DROPS) await q(sql); });
/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number }} [o]
 * @returns {Promise<Awaited<ReturnType<typeof once>> | null>} what was renamed, or null where there was nothing to rename
 */
async function rename(pool, log = () => {}, { tries = 40, pause = 3000 } = {}) {
  const [{ kind }] = (await pool.query(`SELECT (SELECT c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = 'chains') AS kind`)).rows;
  if (kind === 'v') await letGo(pool).then(() => log('what the server of the older names asked by is taken away'), e => log('what the server of the older names asked by was not taken away: ' + String(e && e.message).slice(0, 160)));
  if (kind !== 'r') return null;
  for (let n = 1; ; n++) {
    try {                                                              // (who writes waits, and writes under the new names)
      const done = await together(pool, async q => { await q(`SET LOCAL lock_timeout = '15s'`); return once(q); });
      if (done.tables.length) log('the database says interaction: ' + done.tables.join(', ') + ', ' + done.indexes + ' indexes and ' + done.functions + ' functions have their names of today');
      return done;
    } catch (e) {                                                      // a query of the server before this one holds a table, or the two waited for each other: tried again
      if (!['55P03', '40P01', '57014'].includes((e && /** @type {any} */ (e).code)) || n >= tries) throw e;
      log('the database\'s names wait for a query under way (' + n + ')');
    }
    await wait(pause);
  }
}
module.exports = { rename, letGo, today, text };
