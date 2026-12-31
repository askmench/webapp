// @ts-check
// https://mench.com/@4341 Interactions
// The database, kept as db/schema.sql has it: its own functions, and its indexes. What Mench is, in full: https://mench.com/about
//
// schema.sql says what a Mench database is, and a new one is made from it. One made before a function was changed, or an
// index added, is brought to it here at the server's start: a function whose words differ is set again, an index that is
// not there is made while the site goes on reading and writing, and one the schema had once is taken away. No interaction, and no row of a cache, is touched.
'use strict';
const fs = require('fs'), path = require('path');
const SCHEMA = path.join(__dirname, 'schema.sql');

// the indexes the schema had once: the words of every version there ever was, and how long each value is. Taken away once the ones it has now are there
const ONCE = ['interactions_value_like', 'interactions_size'];
// What of a link's value is found by the words inside it (active_links_value_like): anything but a long number and a moment (a date with its time). A question says the same, else that index is not used
const SAYS = (a = 'l') => `${a}.value !~ '^[0-9]{10}' AND ${a}.value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T'`;

/** The functions and the indexes schema.sql makes. trgm: the schema the extension pg_trgm lives in, for the indexes made by it ('' where there is none). */
function parts(text = fs.readFileSync(SCHEMA, 'utf8'), trgm = '') {
  const functions = [...text.matchAll(/^CREATE (FUNCTION mench\.(\w+)\([^;]*?\bAS\s(\$\w*\$))([\s\S]*?)\3;/gm)].map(m => ({ name: m[2], body: m[4], sql: 'CREATE OR REPLACE ' + m[1] + m[4] + m[3] }));
  const indexes = [...text.replace(/--[^\n]*/g, '').matchAll(/^\s*CREATE (UNIQUE )?INDEX (\w+)((?:[^;']|'[^']*')*);/gm)].map(m => ({ name: m[2], sql: 'CREATE ' + (m[1] || '') + 'INDEX CONCURRENTLY IF NOT EXISTS ' + m[2] + m[3].replace(/\s+/g, ' ') }));
  if (trgm) for (const m of text.matchAll(/EXECUTE format\('CREATE INDEX (\w+)((?:[^']|'')*)', at\);/g)) indexes.push({ name: m[1], sql: 'CREATE INDEX CONCURRENTLY IF NOT EXISTS ' + m[1] + m[2].replace(/''/g, "'").replace(/%I/g, '"' + trgm + '"') });
  return { functions, indexes };
}
/** @param {any} pool @param {(line: string) => void} [log] @returns {Promise<{ functions: string[], indexes: string[] }>} what was set and what was made */
async function keep(pool, log = () => {}) {
  const client = await pool.connect(), q = async (/** @type {string} */ sql) => (await client.query(sql)).rows, done = { functions: /** @type {string[]} */ ([]), indexes: /** @type {string[]} */ ([]) };
  try {
    await q('SET statement_timeout = 0');                    // an index of millions of rows takes the minutes it takes
    if (!(await q('SELECT pg_try_advisory_lock(64169) AS mine'))[0].mine) return done;      // another server is at it: two that make one index stop each other
    const [ext] = await q(`SELECT n.nspname AS at FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm'`), want = parts(undefined, ext ? ext.at : '');
    const now = new Map((await q(`SELECT p.proname AS name, p.prosrc AS body FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench'`)).map((/** @type {any} */ r) => [r.name, r.body]));
    // (mench.words is made where it is missing and never set again: two indexes are made of it, and would no longer be right)
    for (const f of want.functions) if (f.name === 'words' ? !now.has('words') : now.get(f.name) !== f.body) { await q(f.sql); done.functions.push(f.name); }
    if (done.functions.length) log('the database\'s own functions are as db/schema.sql has them: ' + done.functions.join(', ') + ' set again');
    const held = new Map((await q(`SELECT c.relname AS name, i.indisvalid AS whole FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench'`)).map((/** @type {any} */ r) => [r.name, r.whole]));
    for (const i of want.indexes) if (!held.get(i.name)) try {
      if (held.has(i.name)) await q('DROP INDEX CONCURRENTLY IF EXISTS mench.' + i.name);      // one whose making was cut off: every write keeps it up, and no question reads it
      await q(i.sql); done.indexes.push(i.name); log('the index ' + i.name + ' was made');
    } catch (e) { log('the index ' + i.name + ' was not made: ' + String(e && /** @type {any} */ (e).message).slice(0, 200)); }
    // what the schema had once, and what a making again that was cut off left behind (tidy, below)
    for (const [name, whole] of held) if (ONCE.includes(name) || (!whole && /_cc(new|old)\d*$/.test(name))) { await q('DROP INDEX CONCURRENTLY IF EXISTS mench.' + name); log('the index ' + name + ' was taken away'); }
    return done;
  } finally { await q('SELECT pg_advisory_unlock(64169)').catch(() => {}); await q('RESET statement_timeout').catch(() => {}); client.release(); }
}
// Every index made again, one by one, the largest first, while the site goes on: what was taken out of the caches leaves holes in them. → how many, and what they weighed before and after
/** @param {any} pool @param {(line: string) => void} [log] */
async function tidy(pool, log = () => {}) {
  const { slowly } = require('./measure');
  return slowly(pool, async run => {
    const LIST = `SELECT s.indexrelname AS name, pg_relation_size(s.indexrelid) AS bytes FROM pg_stat_all_indexes s JOIN pg_index i ON i.indexrelid = s.indexrelid WHERE s.schemaname = 'mench' AND s.relname IN ('interactions', 'active_entities', 'active_intents', 'active_links') AND i.indisvalid ORDER BY 2 DESC`, weigh = (/** @type {any[]} */ rows) => rows.reduce((a, r) => a + Number(r.bytes), 0);
    const list = await run(LIST), before = weigh(list); let n = 0;
    for (const i of list) try { await run('REINDEX INDEX CONCURRENTLY mench.' + i.name); n++; } catch (e) { log('the index ' + i.name + ' was not made again: ' + String(e && /** @type {any} */ (e).message).slice(0, 200)); }
    return { n, before, after: weigh(await run(LIST)) };
  });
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
module.exports = { keep, tidy, parts, under, SCHEMA, SAYS };
