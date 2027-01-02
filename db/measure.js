// @ts-check
// https://mench.com/@4341 Interactions
// Two readings of all of Mench, for an administrator (GET /api/interactions?compare=1 and ?measure=1). What Mench is: https://mench.com/about
//
//   compare   whether the three caches hold what Mench alone says, row by row and count by count (mench.compare, db/schema.sql)
//   measure   what Mench weighs, how it grows, what is on it twice, which index is used and which questions are slow
//
// Each is asked on a connection of its own with no time limit, so no page waits for it, and changes nothing.
'use strict';
const ID = require('../ids');
/** @typedef {(sql: string, args?: any[]) => Promise<any[]>} Run */
const N = Number, numbers = (/** @type {any} */ r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? N(v) : v]));

// A connection for a reading that takes its time: with no limit, and under a name by which Mench Tests knows that nothing hangs (TestDatabaseQuick)
const SLOWLY = 'a reading of all of Mench';
/** @template T @param {any} pool @param {(run: Run) => Promise<T>} work @returns {Promise<T>} */
async function slowly(pool, work) {
  const client = await pool.connect();
  try { await client.query('SET statement_timeout = 0'); await client.query("SET application_name = '" + SLOWLY + "'"); return await work(async (sql, args) => (await client.query(sql, args)).rows); }
  finally { await client.query('RESET statement_timeout').catch(() => {}); await client.query('RESET application_name').catch(() => {}); client.release(); }
}

/** @param {Run} run */
async function compare(run) {
  await run('BEGIN ISOLATION LEVEL REPEATABLE READ');       // one moment of Mench
  try { return { rows: (await run('SELECT * FROM mench.compare()')).map(numbers), interactions: N((await run('SELECT count(*) AS n FROM mench.interactions'))[0].n) }; } finally { await run('ROLLBACK'); }
}

const HEAD = `(SELECT '@' || u.handle FROM mench.active_entities u WHERE u.id = x.id) AS name`;
const ASK = {
  database: `SELECT pg_database_size(current_database()) AS bytes, d.blks_hit, d.blks_read, d.temp_files, d.temp_bytes, d.deadlocks, d.stats_reset, current_setting('shared_buffers') AS shared_buffers, current_setting('work_mem') AS work_mem, current_setting('server_version') AS version FROM pg_stat_database d WHERE d.datname = current_database()`,
  // the database's own journal lies on the same disk: how large it may grow, and how large it is (which not every database tells)
  journal: `SELECT current_setting('max_wal_size') AS most, current_setting('wal_keep_size') AS kept, current_setting('checkpoint_timeout') AS every, current_setting('maintenance_work_mem') AS for_an_index, current_setting('max_connections') AS connections`,
  journaled: `SELECT count(*) AS files, sum(size) AS bytes FROM pg_ls_waldir()`,
  tables: `SELECT c.relname AS name, c.reltuples::bigint AS rows, pg_total_relation_size(c.oid) - pg_indexes_size(c.oid) AS bytes, pg_indexes_size(c.oid) AS indexes, s.seq_scan, s.seq_tup_read, s.idx_scan, s.n_tup_ins, s.n_tup_upd, s.n_tup_del, s.n_dead_tup, s.last_autovacuum
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_stat_all_tables s ON s.relid = c.oid WHERE n.nspname = 'mench' AND c.relkind = 'r' ORDER BY 3 DESC`,
  indexes: `SELECT s.indexrelname AS name, s.relname AS of, pg_relation_size(s.indexrelid) AS bytes, s.idx_scan AS used, s.last_idx_scan AS last, i.indisvalid AS whole, substring(pg_get_indexdef(s.indexrelid) from ' USING (.*)$') AS made FROM pg_stat_all_indexes s JOIN pg_index i ON i.indexrelid = s.indexrelid WHERE s.schemaname = 'mench' ORDER BY 3 DESC`,
  // every table and view there is, the site's own and any other, with its columns in their order as the database itself has them
  columns: `SELECT n.nspname AS schema, c.relname AS name, c.relkind AS kind, string_agg(a.attname, ' ' ORDER BY a.attnum) AS columns, count(*) AS n FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname !~ '^pg_(toast|temp)' AND c.relkind IN ('r', 'v', 'm', 'p', 'f') AND a.attnum > 0 AND NOT a.attisdropped GROUP BY 1, 2, 3 ORDER BY 1, 2`,
  days: `SELECT to_char(time, 'YYYY-MM-DD') AS day, count(*) AS interactions, sum(octet_length(value)) AS bytes, count(*) FILTER (WHERE replaces IS NOT NULL) AS removing FROM mench.interactions WHERE time > now() - interval '40 days' GROUP BY 1 ORDER BY 1`,
  // by type: every interaction, those of the last seven days, how much their values hold, and how many links of it stand
  types: `SELECT x.id, ${HEAD}, x.interactions, x.week, x.bytes, coalesce(l.n, 0) AS stand FROM (SELECT entity_type AS id, count(*) AS interactions, count(*) FILTER (WHERE time > now() - interval '7 days') AS week, sum(octet_length(value)) AS bytes FROM mench.interactions GROUP BY 1) x
      LEFT JOIN (SELECT entity_type AS type, count(*) AS n FROM mench.active_links GROUP BY 1) l ON l.type = x.id ORDER BY 3 DESC LIMIT 60`,
  // which of the four places the links of each type fill: up, down, left, right
  ends: `SELECT x.id, ${HEAD}, x.ends, x.n FROM (SELECT entity_type AS id, concat_ws(' ', CASE WHEN entity_in IS NOT NULL THEN 'entity_in' END, CASE WHEN entity_out IS NOT NULL THEN 'entity_out' END, CASE WHEN intent_in IS NOT NULL THEN 'intent_in' END, CASE WHEN intent_out IS NOT NULL THEN 'intent_out' END) AS ends, count(*) AS n
      FROM mench.active_links GROUP BY 1, 2) x ORDER BY 1, 4 DESC`,
  apps: `SELECT x.id, ${HEAD}, x.interactions, x.week, x.bytes FROM (SELECT entity_app AS id, count(*) AS interactions, count(*) FILTER (WHERE time > now() - interval '7 days') AS week, sum(octet_length(value)) AS bytes FROM mench.interactions GROUP BY 1) x ORDER BY 4 DESC LIMIT 40`,
  creators: `SELECT count(*) AS creators, max(n) AS most FROM (SELECT entity_creator AS creator, count(*) AS n FROM mench.interactions GROUP BY 1) x`,
  // what stands under the most entities: a kind (the entities placed under it) and a field (the entities that hold a value of it)
  fields: `SELECT x.id, ${HEAD}, x.n, x.bytes, x.typed FROM (SELECT entity_in AS id, count(*) AS n, sum(octet_length(value)) AS bytes, count(DISTINCT entity_type) AS typed FROM mench.active_links WHERE entity_in IS NOT NULL AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL GROUP BY 1) x ORDER BY 3 DESC LIMIT 130`,
  named: `SELECT x.id, ${HEAD}, x.n, x.bytes FROM (SELECT entity_in AS id, count(*) AS n, sum(octet_length(value)) AS bytes FROM mench.active_links WHERE entity_in IS NOT NULL AND intent_in IS NOT NULL GROUP BY 1) x ORDER BY 3 DESC LIMIT 50`,
  // links that stand more than once, word for word; versions that say what the one they took the place of said; values held many times
  twice: `SELECT x.id, ${HEAD}, x.n FROM (SELECT type AS id, sum(n - 1) AS n FROM (SELECT entity_type AS type, count(*) AS n FROM mench.active_links GROUP BY entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value HAVING count(*) > 1) g GROUP BY 1) x ORDER BY 3 DESC LIMIT 25`,
  same: `SELECT x.id, ${HEAD}, x.n FROM (SELECT c.entity_type AS id, count(*) AS n FROM mench.interactions c JOIN mench.interactions o ON o.id = c.replaces WHERE c.entity_type = o.entity_type AND (c.value, c.num, c.entity_in, c.entity_out, c.intent_in, c.intent_out) IS NOT DISTINCT FROM (o.value, o.num, coalesce(o.entity_in, CASE WHEN o.entity_type = ${ID.ENTITY} THEN o.id END), o.entity_out, coalesce(o.intent_in, CASE WHEN o.entity_type = ${ID.INTENT} THEN o.id END), o.intent_out) GROUP BY 1) x ORDER BY 3 DESC LIMIT 25`,
  // what the removals of the last seven days took away, and how often the same link was written anew beside it: a change written as two interactions
  taken: `SELECT x.id, ${HEAD}, (SELECT '@' || a.handle FROM mench.active_entities a WHERE a.id = x.app) AS app, x.n, x.anew FROM (SELECT t.entity_type AS id, v.entity_app AS app, count(*) AS n, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM mench.interactions n
      WHERE n.id BETWEEN v.id - 300 AND v.id + 300 AND n.id <> t.id AND n.entity_type = t.entity_type AND (n.entity_in, n.entity_out, n.intent_in, n.intent_out) IS NOT DISTINCT FROM (t.entity_in, t.entity_out, t.intent_in, t.intent_out))) AS anew
      FROM mench.interactions v JOIN mench.interactions t ON t.id = v.replaces WHERE v.entity_type = ${ID.REMOVAL} AND v.time > now() - interval '7 days' GROUP BY 1, 2) x ORDER BY 4 DESC LIMIT 25`,
  // the fields whose values changed most in those seven days
  changing: `SELECT x.id, ${HEAD}, x.n FROM (SELECT t.entity_in AS id, count(*) AS n FROM mench.interactions v JOIN mench.interactions t ON t.id = v.replaces WHERE v.time > now() - interval '7 days' AND t.entity_in IS NOT NULL AND t.entity_out IS NOT NULL AND t.entity_type <> ${ID.ENTITY} GROUP BY 1) x ORDER BY 3 DESC LIMIT 40`,
  // how many links one thing takes: an entity of a kind, by the links that name it; an intent that names an entity, by the links it holds
  entities: `SELECT x.id, ${HEAD}, x.n, x.links, x.bytes FROM (SELECT k.entity_in AS id, count(DISTINCT k.entity_out) AS n, count(l.id) AS links, sum(octet_length(l.value)) AS bytes FROM mench.active_links k JOIN mench.active_links l ON l.entity_out = k.entity_out AND l.intent_in IS NULL AND l.intent_out IS NULL
      WHERE k.entity_type = ${ID.INCLUDE} AND k.entity_in IN (SELECT id FROM mench.active_entities WHERE lower(handle) IN ('reservations', 'guests', 'listings', 'apps', 'activeusers')) AND k.intent_in IS NULL AND k.intent_out IS NULL GROUP BY 1) x ORDER BY 3 DESC`,
  intents: `SELECT x.id, ${HEAD}, x.n, x.links, x.kinds FROM (SELECT m.entity_in AS id, count(DISTINCT m.intent_in) AS n, count(l.id) AS links, (SELECT string_agg('@' || u.handle || ' ' || g.n, ', ' ORDER BY g.n DESC) FROM (SELECT type, count(*) AS n FROM (SELECT DISTINCT b.id, b.entity_type AS type FROM mench.active_links a JOIN mench.active_links b ON b.intent_in = a.intent_in WHERE a.entity_in = m.entity_in AND a.intent_in > (SELECT max(id) FROM mench.active_intents) - 400000) d GROUP BY 1) g JOIN mench.active_entities u ON u.id = g.type) AS kinds
      FROM mench.active_links m JOIN mench.active_links l ON l.intent_in = m.intent_in WHERE m.entity_in IN (SELECT id FROM mench.active_entities WHERE lower(handle) IN ('pmsmessageat', 'conversations', 'guestreviews', 'todo')) AND m.intent_in IS NOT NULL GROUP BY 1) x ORDER BY 3 DESC`,
  values: `SELECT count(*) AS different, sum(n) AS held, sum(n * bytes) AS bytes, sum((n - 1) * bytes) AS again FROM (SELECT octet_length(value) AS bytes, count(*) AS n FROM mench.interactions WHERE value IS NOT NULL GROUP BY md5(value), 1) x`,
  // who uses Mench: the members (whoever keeps an email or a phone number here) who did or opened something, and who wrote an intent, week by week
  weeks: `WITH m AS (SELECT DISTINCT entity_out AS id FROM mench.active_links WHERE entity_in IN (${ID.EMAIL}, ${ID.PHONE}) AND entity_out IS NOT NULL)
      SELECT to_char(date_trunc('week', c.time), 'YYYY-MM-DD') AS week, count(DISTINCT c.entity_creator) AS members, count(DISTINCT c.entity_creator) FILTER (WHERE c.entity_type = ${ID.INTENT}) AS writers, count(*) FILTER (WHERE c.entity_type = ${ID.INTENT} AND c.intent_in = c.id) AS intents, count(DISTINCT c.entity_creator) FILTER (WHERE c.entity_creator = c.entity_out AND c.entity_type = ${ID.SEEN_APP}) AS opened
      FROM mench.interactions c JOIN m ON m.id = c.entity_creator WHERE c.time > now() - interval '3 years' GROUP BY 1 ORDER BY 1 DESC LIMIT 160`,
  // the members who did most in the last thirty days, without a name: how many interactions, on how many days, how many intents
  busiest: `SELECT count(*) AS interactions, count(DISTINCT c.time::date) AS days, count(*) FILTER (WHERE c.entity_type = ${ID.INTENT} AND c.intent_in = c.id) AS intents, count(DISTINCT c.entity_app) AS apps FROM mench.interactions c
      WHERE c.time > now() - interval '30 days' AND EXISTS (SELECT 1 FROM mench.active_links e WHERE e.entity_in IN (${ID.EMAIL}, ${ID.PHONE}) AND e.entity_out = c.entity_creator) GROUP BY c.entity_creator ORDER BY 2 DESC, 1 DESC LIMIT 40`,
  // the answers of AI models, week by week, and how many members they were written for (the member an answer names with _@, else who wrote what it answers)
  answers: `SELECT to_char(date_trunc('week', c.time), 'YYYY-MM-DD') AS week, count(DISTINCT t.intent_in) AS answers, count(DISTINCT c.entity_creator) AS models, count(DISTINCT coalesce((SELECT a.entity_in FROM mench.active_links a WHERE a.intent_in = t.intent_in AND a.entity_type = ${ID.GRANT} LIMIT 1), (SELECT o.entity_creator FROM mench.active_links r JOIN mench.active_intents o ON o.id = r.intent_out WHERE r.intent_in = t.intent_in AND r.entity_type = ${ID.REPLY} LIMIT 1))) AS members
      FROM mench.active_links t JOIN mench.interactions c ON c.id = t.intent_in WHERE t.entity_in IN (SELECT id FROM mench.active_entities WHERE lower(handle) = 'inputtokens') AND t.intent_in IS NOT NULL GROUP BY 1 ORDER BY 1 DESC LIMIT 20`,
  // are interactions numbered in the order of their time? How many say a time before that of one numbered lower, by how much at the most, and which is the last of them
  order: `SELECT count(*) FILTER (WHERE x.back > interval '0') AS back, extract(epoch FROM max(x.back)) AS seconds, max(x.id) FILTER (WHERE x.back > interval '0') AS last, max(x.id) FILTER (WHERE x.back > interval '1 second') AS last_far, count(*) FILTER (WHERE x.back > interval '1 second') AS far
      FROM (SELECT id, max(time) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) - time AS back FROM mench.interactions) x`,
  versions: `SELECT CASE WHEN entity_in IS NOT NULL THEN 'entities' ELSE 'intents' END AS of, count(*) AS versions, count(DISTINCT coalesce(entity_in, intent_in)) AS nodes, sum(octet_length(value)) AS bytes FROM mench.interactions WHERE num_nonnulls(entity_in, entity_out, intent_in, intent_out) = 1 GROUP BY 1`,
};
const SLOW = (/** @type {string} */ by) => `SELECT calls, round(mean_exec_time::numeric, 1) AS mean, round(max_exec_time::numeric) AS max, round(total_exec_time::numeric / 1000) AS seconds, rows, left(regexp_replace(query, '\\s+', ' ', 'g'), 420) AS asked
  FROM pg_stat_statements s JOIN pg_database d ON d.oid = s.dbid WHERE d.datname = current_database() ORDER BY ${by} DESC LIMIT 25`;

/** @param {Run} run */
async function measure(run) {
  const out = /** @type {any} */ ({}), try_ = async (/** @type {string} */ k, /** @type {string} */ sql) => { const t = Date.now(); try { out[k] = (await run(sql)).map(numbers); } catch (e) { out[k] = String(e && /** @type {any} */ (e).message).slice(0, 200); } (out.took = out.took || {})[k] = Date.now() - t; };
  for (const [k, sql] of Object.entries(ASK)) await try_(k, sql);
  // (the database counts its own questions where it was started with pg_stat_statements; the view on them is made once)
  await run('CREATE EXTENSION IF NOT EXISTS pg_stat_statements').catch(() => {});
  await try_('slowest', SLOW('mean_exec_time')); await try_('longest', SLOW('max_exec_time')); await try_('heaviest', SLOW('total_exec_time'));
  return out;
}
/** What Mench weighs, in a few numbers, for the line the server writes of it each week (JobMeasureDatabase, server.js): bytes in all, of the tables, of the indexes and of what the database keeps in memory;
    every interaction and those of seven days; and how many questions that were asked twenty times or more take over a second each time (null where the database does not count its questions), with the day
    that count began. Then the count begins anew, so that each week's is of the code of that week: questions of code that is long gone stood in it for good otherwise @param {Run} run */
async function weigh(run) {
  const [d] = await run(`SELECT pg_database_size(current_database()) AS bytes, (SELECT setting::bigint * 8192 FROM pg_settings WHERE name = 'shared_buffers') AS memory`), tables = (await run(ASK.tables)).map(numbers);
  const [w] = await run(`SELECT count(*) AS n FROM mench.interactions WHERE time > now() - interval '7 days'`), all = tables.find(t => t.name === 'interactions');
  await run('CREATE EXTENSION IF NOT EXISTS pg_stat_statements').catch(() => {});
  const [slow] = await run(`SELECT count(*) AS n, coalesce(max(s.mean_exec_time), 0) AS worst FROM pg_stat_statements s JOIN pg_database b ON b.oid = s.dbid WHERE b.datname = current_database() AND s.calls >= 20 AND s.mean_exec_time > 1000`).catch(() => [null]);
  const [began] = slow ? await run('SELECT stats_reset AS at FROM pg_stat_statements_info').catch(() => [null]) : [null]; if (slow) await run('SELECT pg_stat_statements_reset()').catch(() => {});
  return { since: began && began.at ? new Date(began.at).toISOString().slice(0, 10) : '', bytes: N(d.bytes), memory: N(d.memory), tables: tables.reduce((a, t) => a + N(t.bytes), 0), indexes: tables.reduce((a, t) => a + N(t.indexes), 0), interactions: all ? N(all.rows) : 0, week: N(w.n), slow: slow ? N(slow.n) : null, worst: slow ? N(slow.worst) : 0 };
}
module.exports = { compare, measure, weigh, slowly, SLOWLY };
