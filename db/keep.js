// @ts-check
// The database, kept as db/schema.sql has it: its own functions, and its indexes. What Mench is, in full: https://mench.com/about
//
// schema.sql says what a Mench database is, and a new one is made from it. One made before a function was changed, or an
// index added, is brought to it here at the server's start: a function whose words differ is set again, and an index that is
// not there is made while the site goes on reading and writing. No chain, and no row of a cache, is touched.
'use strict';
const fs = require('fs'), path = require('path');
const SCHEMA = path.join(__dirname, 'schema.sql');

/** The functions and the indexes schema.sql makes. */
function parts(text = fs.readFileSync(SCHEMA, 'utf8')) {
  const functions = [...text.matchAll(/^CREATE (FUNCTION mench\.(\w+)\([^;]*?\bAS\s(\$\w*\$))([\s\S]*?)\3;/gm)].map(m => ({ name: m[2], body: m[4], sql: 'CREATE OR REPLACE ' + m[1] + m[4] + m[3] }));
  const indexes = [...text.replace(/--[^\n]*/g, '').matchAll(/^\s*CREATE (UNIQUE )?INDEX (\w+)([^;]*);/gm)].map(m => ({ name: m[2], sql: 'CREATE ' + (m[1] || '') + 'INDEX CONCURRENTLY IF NOT EXISTS ' + m[2] + m[3].replace(/\s+/g, ' ') }));
  return { functions, indexes };
}
/** @param {any} pool @param {(line: string) => void} [log] @returns {Promise<{ functions: string[], indexes: string[] }>} what was set and what was made */
async function keep(pool, log = () => {}) {
  const client = await pool.connect(), q = async (/** @type {string} */ sql) => (await client.query(sql)).rows, want = parts(), done = { functions: /** @type {string[]} */ ([]), indexes: /** @type {string[]} */ ([]) };
  try {
    await q('SET statement_timeout = 0');                    // an index of millions of rows takes the minutes it takes
    if (!(await q('SELECT pg_try_advisory_lock(64168) AS mine'))[0].mine) return done;      // another server is at it: two that make one index stop each other
    const now = new Map((await q(`SELECT p.proname AS name, p.prosrc AS body FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench'`)).map((/** @type {any} */ r) => [r.name, r.body]));
    // (mench.words is made where it is missing and never set again: two indexes are made of it, and would no longer be right)
    for (const f of want.functions) if (f.name === 'words' ? !now.has('words') : now.get(f.name) !== f.body) { await q(f.sql); done.functions.push(f.name); }
    if (done.functions.length) log('the database\'s own functions are as db/schema.sql has them: ' + done.functions.join(', ') + ' set again');
    const held = new Map((await q(`SELECT c.relname AS name, i.indisvalid AS whole FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench'`)).map((/** @type {any} */ r) => [r.name, r.whole]));
    for (const i of want.indexes) if (!held.get(i.name)) try {
      if (held.has(i.name)) await q('DROP INDEX CONCURRENTLY IF EXISTS mench.' + i.name);      // one whose making was cut off: every write keeps it up, and no question reads it
      await q(i.sql); done.indexes.push(i.name); log('the index ' + i.name + ' was made');
    } catch (e) { log('the index ' + i.name + ' was not made: ' + String(e && /** @type {any} */ (e).message).slice(0, 200)); }
    return done;
  } finally { await q('SELECT pg_advisory_unlock(64168)').catch(() => {}); await q('RESET statement_timeout').catch(() => {}); client.release(); }
}
// The schema under a postfix: every object it makes in the schema `mench`, and every mention of one, takes the postfix; an index is named
// beside its table, so its name takes it too. The schema itself is there already.
/** @param {string} sql @param {string} postfix @param {string} [schema] what says which objects there are */
function under(sql, postfix, schema = fs.readFileSync(SCHEMA, 'utf8')) {
  const made = new Set([...schema.matchAll(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|SEQUENCE|FUNCTION|VIEW)\s+mench\.([a-z_0-9]+)/gi)].map(m => m[1]));
  return sql.replace(/^CREATE SCHEMA mench;\s*$/m, '')
    .replace(/\bmench\.([a-z_0-9]+)\b/g, (m, name) => made.has(name) ? 'mench.' + name + '_' + postfix : m)
    .replace(/\b(CREATE\s+(?:UNIQUE\s+)?INDEX\s+)([a-z_0-9]+)(\s+ON\s+mench\.)/gi, (m, a, name, b) => a + name + '_' + postfix + b);
}
module.exports = { keep, parts, under, SCHEMA };
