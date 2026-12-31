// @ts-check
// https://mench.com/@4341 Interactions
// A database made while the three caches were called entities, intents and links: they take their names of today, active_entities, active_intents and active_links, once,
// and with them their indexes, their rules, and what the database's own functions call them. What Mench is, in full: https://mench.com/about
//
// Only names change: no interaction is written, no row is moved or changed. A database that has the names of today is left alone. The forks beside it (the same tables with a
// postfix) are renamed with it.
//
// The server before this one goes on answering until this one takes its place, and asks by the older names. So a view stands under each of the three for a day, which answers
// as the table did. Then they are taken away: by this server, or by the one that starts next.
//
// Nobody is refused an answer meanwhile. The tables are renamed one after the other, each with its view in one transaction, so that who asks finds all three at every moment;
// and never two in one, because a question that reads both would wait for this and this for it. It waits for the questions under way on a table for less than a second at a
// time, and lets everybody pass before it tries again: whoever asks waits as long, and the database, which ends one of two that wait for each other, never comes to do it.
'use strict';
const together = require('../together');

const OLD = ['entities', 'intents', 'links'], FORK = '(_[a-z][a-z0-9]{1,15})?', DAY = 86400000, NAMED = new RegExp('\\bmench\\.(' + OLD.join('|') + ')(?=' + FORK + '\\b)', 'g');
/** what a function says, with the tables by their names of today @param {string} sql */
const today = sql => sql.replace(NAMED, 'mench.active_$1');
const id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
// what stands in the schema of Mench under one of the older names, of this kind: a table ('r') or a view ('v')
const LIST = (/** @type {'r' | 'v'} */ kind) => `SELECT c.relname AS name, obj_description(c.oid) AS until FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = '${kind}' AND c.relname ~ '^(${OLD.join('|')})${FORK}$' ORDER BY 1`;
const FUNCTIONS = `SELECT pg_get_functiondef(p.oid) AS sql FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND p.prokind = 'f' AND l.lanname IN ('sql', 'plpgsql') ORDER BY p.oid`;

/** One table, with its indexes and its rules, and the view under its older name @param {Mench.Query} q @param {string} t @param {number} until when the view goes, in ms @returns {Promise<number | null>} how many indexes, or null where another server was first */
async function table(q, t, until) {
  if (!(await q(LIST('r'))).some(r => r.name === t)) return null;
  const now = 'active_' + t, of = `JOIN pg_class c ON c.oid = x.at JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = $1`;
  await q(`LOCK TABLE mench.${id(t)} IN ACCESS EXCLUSIVE MODE`); await q(`ALTER TABLE mench.${id(t)} RENAME TO ${id(now)}`);
  const indexes = await q(`SELECT i.relname AS name FROM (SELECT indexrelid, indrelid AS at FROM pg_index) x JOIN pg_class i ON i.oid = x.indexrelid ${of} AND i.relname !~ '^active_' ORDER BY 1`, [now]);
  for (const i of indexes) await q(`ALTER INDEX mench.${id(i.name)} RENAME TO ${id('active_' + i.name)}`);      // (a key goes with its index)
  for (const k of await q(`SELECT x.name FROM (SELECT conname AS name, conrelid AS at FROM pg_constraint) x ${of} AND x.name !~ '^active_' ORDER BY 1`, [now])) await q(`ALTER TABLE mench.${id(now)} RENAME CONSTRAINT ${id(k.name)} TO ${id('active_' + k.name)}`);
  if (OLD.includes(t)) { await q(`CREATE VIEW mench.${t} AS SELECT * FROM mench.${now}`); await q(`COMMENT ON VIEW mench.${t} IS '${new Date(until).toISOString()}'`); }      // (a fork is asked by nobody but the server of its own)
  return indexes.length;
}
/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number, day?: number }} [o] pause: how long everybody passes before it tries again
 * @returns {Promise<{ tables: string[], indexes: number, functions: number } | null>} what was renamed, or null where there was nothing to rename
 */
async function rename(pool, log = () => {}, { tries = 400, pause = 1000, day = DAY } = {}) {
  const olds = (await pool.query(LIST('r'))).rows.map((/** @type {any} */ r) => String(r.name)), stale = (await pool.query(FUNCTIONS)).rows.some((/** @type {any} */ f) => today(f.sql) !== f.sql);
  if (!olds.length && !stale) return null;
  const done = { tables: /** @type {string[]} */ ([]), indexes: 0, functions: 0 }, [{ ms }] = (await pool.query(`SELECT setting::int AS ms FROM pg_settings WHERE name = 'deadlock_timeout'`)).rows, hold = Math.floor(Math.min(800, ms * 0.8));
  for (const t of olds) for (let n = 1; ; n++) {
    try {                                                              // (who writes waits, and writes on after it)
      const n = await together(pool, async q => { await q(`SET LOCAL lock_timeout = '${hold}ms'`); return table(q, t, Date.now() + day); });
      if (n !== null) { done.indexes += n; done.tables.push('active_' + t); } break;
    } catch (e) {                                                      // a question of the server before this one holds the table: tried again
      if (!['55P03', '40P01', '57014'].includes(e && /** @type {any} */ (e).code) || n >= tries) throw e;
      if (n === 1 || n % 20 === 0) log('the table ' + t + ' is being read, and takes its name of today after that (' + n + ')');
    }
    await wait(pause);
  }
  await together(pool, async q => {
    await q('SET LOCAL check_function_bodies = off');                  // (each is set again as it was, whatever the order)
    for (const f of await q(FUNCTIONS)) if (today(f.sql) !== f.sql) { await q(today(f.sql)); done.functions++; }
  });
  log('the caches have their names of today: ' + (done.tables.length ? done.tables.join(', ') + ', with ' + done.indexes + ' indexes and ' : '') + done.functions + ' functions');
  return done;
}
/** The older names: taken away where their day is over @param {any} pool @param {(line: string) => void} [log] @returns {Promise<number | null>} for how many ms they still answer, or null where they are gone */
async function older(pool, log = () => {}) {
  const views = (await pool.query(LIST('v'))).rows; if (!views.length) return null;
  const left = Math.max(...views.map((/** @type {any} */ v) => Date.parse(v.until) || 0)) - Date.now(); if (left > 0) return left;
  await together(pool, async q => { await q(`SET LOCAL lock_timeout = '800ms'`); for (const v of views) await q('DROP VIEW IF EXISTS mench.' + id(v.name)); });
  log('the older names of the caches are taken away'); return null;
}
module.exports = { rename, older, today };
