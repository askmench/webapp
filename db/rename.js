// @ts-check
// https://mench.com/@4341 Interactions
// The three tables of what is active call their columns as the interactions do: `entity_creator` in all of them, and `entity_type` in the links. A database made when these were
// called `creator` and `type` takes the names of today, once, at the server's start. What Mench is, in full: https://mench.com/about
//
// Only names change: no interaction is written, no row is moved or changed. The server before this one goes on answering until this one takes its place, and asks by the older
// names. So beside each of the columns stands one that answers to its older name, worked out as it is read (from PostgreSQL 18 on; under an older one the server before is stopped
// first). Ten minutes later they are taken away: by this server, or by the one that starts next.
//
// All of it happens at one moment, because what writes the three tables (mench.project in db/schema.sql) writes them together. Who asks meanwhile waits, and nobody is refused: a
// lock is asked for so short a time that the database, which ends one of two that wait for each other, never comes to do it. Where one is not given, everybody passes, and it is tried again.
'use strict';
const { parts } = require('./keep');

const OLD = /** @type {Record<string, string[]>} */ ({ active_links: ['type', 'creator'], active_intents: ['creator'], active_entities: ['creator'] }), WHILE = 600000;      // in the order they are locked: first the one that is asked most
const id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
// the tables that have a column of an older name: the column itself (''), or the one that answers for that of today ('v')
const COLUMNS = (/** @type {'' | 'v'} */ kind) => `SELECT c.relname AS name, array_agg(a.attname::text ORDER BY a.attnum) AS has, max(col_description(c.oid, a.attnum)) AS until FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND a.attgenerated = '${kind}' AND (${Object.entries(OLD).map(([t, has]) => `(c.relname = '${t}' AND a.attname IN (${has.map(c => `'${c}'`).join(', ')}))`).join(' OR ')}) GROUP BY c.relname`;
// what keeps a column from being empty has a name of its own, from PostgreSQL 18 on
const RULES = `SELECT c.relname AS at, k.conname AS name, a.attname AS col FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = k.conkey[1] WHERE n.nspname = 'mench' AND k.contype = 'n' AND c.relname = ANY($1::text[]) AND a.attname IN ('type', 'creator')`;

/** Sent as one text: all of it at one moment, or nothing. Tried again after a pause for as long as somebody holds what it needs
    @param {any} pool @param {string[]} tables @param {string[]} says @param {{ tries: number, pause: number }} o @param {(n: number) => void} told */
async function atOnce(pool, tables, says, { tries, pause }, told) {
  const locks = tables.flatMap((t, i) => [`SET LOCAL lock_timeout = '${i ? 90 : 350}ms'`, `LOCK TABLE mench.${id(t)} IN ACCESS EXCLUSIVE MODE`]);
  for (let n = 1; ; n++) {
    const client = await pool.connect();
    try { return void await client.query(['BEGIN', `SET LOCAL lock_timeout = '300ms'`, 'SET LOCAL check_function_bodies = off', 'SELECT pg_advisory_xact_lock(64167)', ...locks, ...says, 'COMMIT'].join(';\n')); }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); if (!['55P03', '40P01'].includes(e && /** @type {any} */ (e).code) || n >= tries) throw e; if (n === 1 || n % 20 === 0) told(n); } finally { client.release(); }
    await wait(pause * (0.5 + Math.random()));
  }
}
/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number, most?: number }} [o] pause: how long everybody passes, about; most: for how long the older names answer
 * @returns {Promise<string[] | null>} the tables whose columns were renamed, or null where there was nothing to rename
 */
async function rename(pool, log = () => {}, { tries = 600, pause = 500, most = WHILE } = {}) {
  if (!(await pool.query(COLUMNS(''))).rows.length) return null;
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(64169), pg_advisory_lock(64170)');      // one server at a time says how the database is made (db/keep.js: the one before asks for the first of these, this one for the second), and another finds it done
    const has = new Map((await client.query(COLUMNS(''))).rows.map((/** @type {any} */ r) => [r.name, r.has])), tables = Object.keys(OLD).filter(t => has.has(t)); if (!tables.length) return null;
    const both = (await client.query(`SELECT current_setting('server_version_num')::int >= 180000 AS is`)).rows[0].is, rules = (await client.query(RULES, [tables])).rows, until = new Date(Date.now() + most).toISOString();
    const there = new Set((await client.query(`SELECT p.proname AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench'`)).rows.map((/** @type {any} */ f) => f.name)), functions = parts().functions.filter(f => !(f.name === 'words' && there.has('words')));      // (what two indexes are made of is never set again: db/keep.js)
    const says = [...tables.flatMap(t => [...has.get(t).map((/** @type {string} */ c) => `ALTER TABLE mench.${t} RENAME COLUMN ${c} TO entity_${c}`),
      ...rules.filter((/** @type {any} */ k) => k.at === t && k.name !== `${t}_entity_${k.col}_not_null`).map((/** @type {any} */ k) => `ALTER TABLE mench.${t} RENAME CONSTRAINT ${id(k.name)} TO ${t}_entity_${k.col}_not_null`),
      ...(both ? [`ALTER TABLE mench.${t} ` + has.get(t).map((/** @type {string} */ c) => `ADD COLUMN ${c} bigint GENERATED ALWAYS AS (entity_${c}) VIRTUAL`).join(', '), `COMMENT ON COLUMN mench.${t}.${has.get(t)[0]} IS '${until}'`] : [])]),
    'ALTER INDEX IF EXISTS mench.active_intents_creator RENAME TO active_intents_entity_creator', ...functions.map(f => f.sql)];
    let n = 1; await atOnce(pool, tables, says, { tries, pause }, x => { n = x; log('the tables of what is active are being read or written, and their columns take their names of today after that (' + x + ')'); });
    log('entity_creator and entity_type are the names of the columns of ' + tables.join(', ') + ' now, with ' + functions.length + ' functions' + (n > 1 ? ', after more than ' + n + ' tries' : '')); return tables;
  } finally { await client.query('SELECT pg_advisory_unlock(64170), pg_advisory_unlock(64169)').catch(() => {}); client.release(); }
}
/** The older names: taken away once their time is over, one table after the other @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number }} [o] @returns {Promise<number | null>} for how many ms they still answer, or null where they are gone */
async function older(pool, log = () => {}, { tries = 600, pause = 500 } = {}) {
  const all = (await pool.query(COLUMNS('v'))).rows; if (!all.length) return null;
  const left = Math.max(...all.map((/** @type {any} */ r) => Date.parse(r.until) || 0)) - Date.now(); if (left > 0) return left;
  for (const { name: t, has } of all) await atOnce(pool, [t], [`ALTER TABLE mench.${id(t)} ` + has.map((/** @type {string} */ c) => 'DROP COLUMN IF EXISTS ' + c).join(', ')], { tries, pause }, n => log('the table ' + t + ' is being read, and the older names of its columns go after that (' + n + ')'));
  log('the older names of the columns of ' + all.map((/** @type {any} */ r) => r.name).join(', ') + ' are taken away'); return null;
}
module.exports = { rename, older };
