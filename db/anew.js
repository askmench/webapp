// @ts-check
// https://mench.com/@4341 Interactions
// The table of interactions, written anew beside itself, with its columns in the order db/schema.sql has them, and put in the place of the older one at one moment. A database whose
// table has that order already is left alone. What Mench is, in full: https://mench.com/about
//
// What an interaction says is not changed by it, but for one thing: the oldest, from before a site was written down, name none (`entity_domain` 0), and name @MENCH from then on.
//
// It goes on beside everything else, in the background, a part at a time, and takes up what a server before this one began. The new table is filled first, in the order of the
// numbers; then it gets its indexes; then every row of the one is held against the row of the other. Only then the two change places: what was written since is copied, and both take
// their new names, in one change that nobody waits for longer than half a second. The older table stays until all of it is held against the new one once more, and is dropped then.
//
// Whoever writes waits for their turn inside the function that writes (append_via), and would go on after it by the words that function had when it was called, which are of a row
// of the older table. So a moment before, what it does once its turn has come moves into a function of its own, append_turn, which is read only then.
'use strict';
const fs = require('fs'), { parts, SCHEMA } = require('./keep'), { SLOWLY } = require('./measure'), { MENCH } = require('../ids');

const T = 'mench.interactions', ANEW = 'mench.interactions__anew', WAS = 'mench.interactions__was', PART = 20000, ONCE = 250000, DISK = 8.5e9;      // PART: how many are copied at once. ONCE: how many numbers are held against each other at once. DISK: how large the database and its journal may be together, in bytes
const N = Number, id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms)), of = (/** @type {string} */ t) => t.slice('mench.'.length);

/** The table as db/schema.sql makes it: { sql, columns: in their order } @param {string} [text] */
function made(text = fs.readFileSync(SCHEMA, 'utf8')) {
  const m = /^CREATE TABLE mench\.interactions \(\n([\s\S]*?)\n\);/m.exec(text); if (!m) throw new Error('db/schema.sql makes no table of interactions');
  return { sql: m[0], columns: [...m[1].matchAll(/^ {2}([a-z_]+) +(?:bigint|timestamptz|text)\b/gm)].map(x => x[1]), triggers: [...text.matchAll(/^CREATE TRIGGER \w+ [^;]*? ON mench\.interactions [^;]*;/gm)].map(x => x[0]) };
}
const COLUMNS = `SELECT a.attname AS name FROM pg_attribute a WHERE a.attrelid = to_regclass($1) AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`;
const INDEXES = `SELECT i.relname AS name FROM pg_index x JOIN pg_class i ON i.oid = x.indexrelid WHERE x.indrelid = to_regclass($1) ORDER BY 1`;
const RULES = `SELECT k.conname AS name FROM pg_constraint k WHERE k.conrelid = to_regclass($1) AND k.contype = 'n' ORDER BY 1`;      // (what keeps a column from being empty has a name of its own, from PostgreSQL 18 on)
// what is written so that a row of the table is given or taken: those functions are made again with the table
const TAKES = `SELECT p.oid::regprocedure::text AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND (SELECT c.reltype FROM pg_class c WHERE c.oid = to_regclass($1)) = ANY(p.proargtypes::oid[] || p.prorettype)`;
const TURN = `SELECT p.proname AS name, pg_get_functiondef(p.oid) AS sql, array_to_string(p.proargnames, ', ') AS given FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname IN ('append_via', 'append_turn')`;

/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ part?: number, rest?: number, least?: number, pause?: number, tries?: number, keep?: number, disk?: number, stopping?: () => boolean }} [o]
 *   rest: how long it pauses after each part, for each ms the part took; least: at least so many ms. pause: how long everybody passes before it tries to change the places again. keep: for how long the older table stays, in ms. stopping: whether the server ends
 * @returns {Promise<string>} 'as it is': there was nothing to do; 'done'; 'another': a server is at it; 'later': it goes on another time
 */
async function anew(pool, log = () => {}, { part = PART, rest = 1, least = 100, pause = 700, tries = 900, keep = 300000, disk = DISK, stopping = () => false } = {}) {
  const { sql, columns, triggers } = made(), names = async (/** @type {any} */ c, /** @type {string} */ text, /** @type {string} */ t) => (await c.query(text, [t])).rows.map((/** @type {any} */ r) => String(r.name)), right = (/** @type {string[]} */ has) => has.join() === columns.join();
  const there = async (/** @type {any} */ c) => ({ now: await names(c, COLUMNS, T), anew: await names(c, COLUMNS, ANEW), was: await names(c, COLUMNS, WAS) }), first = await there(pool);
  if (right(first.now) && !first.anew.length && !first.was.length) return 'as it is';
  if (!right(first.now) && [...first.now].sort().join() !== [...columns].sort().join()) { log('[anew] the table of interactions has other columns than db/schema.sql says, and is left as it is: ' + first.now.join(', ')); return 'later'; }
  const client = await pool.connect(), q = async (/** @type {string} */ text, /** @type {any[]} */ args) => (await client.query(text, args)).rows, began = Date.now(), took = () => Math.round((Date.now() - began) / 1000) + ' s';
  // a part of the work, and then a pause as long as it took: at most half of what the database can do goes into it
  const step = async (/** @type {string} */ text, /** @type {any[]} */ args) => { const t = Date.now(), rows = await q(text, args); await wait(Math.max(least, (Date.now() - t) * rest)); if (stopping()) throw Object.assign(new Error('the server ends'), { later: true }); return rows; };
  // the disk: the database and its journal, as far as the database tells how large that is, else what it may grow to
  const room = async (/** @type {number} */ more, /** @type {string} */ what) => {
    const [{ db, most }] = await q(`SELECT pg_database_size(current_database()) AS db, pg_size_bytes(current_setting('max_wal_size')) AS most`, []), wal = await q('SELECT sum(size) AS n FROM pg_ls_waldir()', []).then(r => N(r[0].n), () => N(most)), all = N(db) + wal + more;
    if (all > disk) { log('[anew] ' + what + ' waits: the database (' + Math.round(N(db) / 1e6) + ' MB) and its journal (' + Math.round(wal / 1e6) + ' MB) leave no room for ' + Math.round(more / 1e6) + ' MB more'); throw Object.assign(new Error('no room'), { later: true }); }
    return { db: N(db), wal };
  };
  const LIST = columns.join(', '), SAYS = (/** @type {string} */ a) => columns.map(c => (c === 'entity_domain' ? `CASE WHEN ${a}.entity_domain = 0 THEN ${MENCH} ELSE ${a}.entity_domain END` : a + '.' + c)).join(', ');
  // is each row of the one, up to a number, the row of the other? How many there are, how many are not the same, and how many of the one named `blank` were blanked meanwhile: that is said by
  // an interaction that names it, and any other that says less than its twin is not the same
  const REST = columns.filter(c => c !== 'value'), REST_OF = (/** @type {string} */ a) => SAYS(a).slice(0, -(', ' + a + '.value').length);
  const same = async (/** @type {string} */ from, /** @type {string} */ to, /** @type {number} */ upto, /** @type {'o' | 'a'} */ blank) => {
    const full = blank === 'o' ? 'a' : 'o'; let n = 0, differ = 0, blanked = 0;
    for (let at = 0; at < upto; at += ONCE) {
      const [r] = await step(`SELECT count(*) AS n, count(*) FILTER (WHERE x.is = 'other') AS differ, count(*) FILTER (WHERE x.is = 'blank') AS blanked FROM (
        SELECT CASE WHEN o.id IS NULL OR a.id IS NULL OR (${REST_OF('o')}) IS DISTINCT FROM (${REST.map(c => 'a.' + c).join(', ')}) THEN 'other' WHEN o.value IS NOT DISTINCT FROM a.value THEN 'same'
          WHEN ${blank}.value IS NULL AND ${full}.value IS NOT NULL AND EXISTS (SELECT 1 FROM ${T} r WHERE r.replaces = o.id) THEN 'blank' ELSE 'other' END AS is
          FROM (SELECT * FROM ${from} WHERE id > $1 AND id <= $2) o FULL JOIN (SELECT * FROM ${to} WHERE id > $1 AND id <= $2) a ON a.id = o.id) x`, [at, Math.min(at + ONCE, upto)]);
      n += N(r.n); differ += N(r.differ); blanked += N(r.blanked);
    }
    return { n, differ, blanked };
  };
  // what was blanked while it was copied (mench.takedown writes an interaction that says so, and names the one it blanks), since the interaction with that number
  const BLANK = (/** @type {number} */ since) => `UPDATE ${ANEW} a SET value = NULL FROM ${T} r JOIN ${T} o ON o.id = r.replaces WHERE r.id > ${since} AND o.value IS NULL AND a.id = o.id AND a.value IS NOT NULL`;
  try {
    if (!(await q('SELECT pg_try_advisory_lock(64171) AS mine', []))[0].mine) return 'another';
    await q('SET statement_timeout = 0', []); await q(`SET application_name = '${SLOWLY}'`, []);      // (by that name Test Cases knows that nothing hangs)
    await q(`SET maintenance_work_mem = '512MB'`, []); await q('SET max_parallel_maintenance_workers = 1', []);
    let is = await there(client);
    if (!right(is.now)) {
      if (is.anew.length && !right(is.anew)) { await q('DROP TABLE ' + ANEW, []); is.anew = []; }
      const [{ all, last }] = await q(`SELECT pg_total_relation_size($1::regclass) AS all, (SELECT max(id) FROM ${T}) AS last`, [T]), lacks = async () => N(all) - N((await q('SELECT pg_total_relation_size($1::regclass) AS n', [ANEW]))[0].n);      // (how much the new table lacks to be as large as the older one)
      if (!is.anew.length) { const r = await room(N(all), 'the table of interactions'); await q(sql.replace(T + ' (', ANEW + ' (').replace(/\);$/, ') WITH (autovacuum_enabled = off);'), []); await q(`COMMENT ON TABLE ${ANEW} IS '${N(last)}'`, []); log('[anew] the table of interactions is written anew beside itself, its columns in the order ' + columns.join(', ') + '. The database holds ' + Math.round(r.db / 1e6) + ' MB, its journal ' + Math.round(r.wal / 1e6) + ' MB'); }
      const since = N((await q(`SELECT obj_description($1::regclass) AS n`, [ANEW]))[0].n);      // (from the interaction with this number on, one may have been blanked after it was copied)
      // 1. filled, in the order of the numbers. Every tenth part what was copied is marked as seen by all, while it is at hand
      const COPY = `WITH b AS (INSERT INTO ${ANEW} (${LIST}) SELECT ${SAYS('c')} FROM ${T} c WHERE c.id > $1 ORDER BY c.id LIMIT ${part} RETURNING id) SELECT max(id) AS last, count(*) AS n FROM b`;
      let at = N((await q(`SELECT max(id) AS id FROM ${ANEW}`, []))[0].id), copied = 0; const from = at;
      for (let n = 1; ; n++) { const [r] = await step(COPY, [at]); copied += N(r.n); if (N(r.n)) at = N(r.last); if (n % 10 === 0) await step('VACUUM ' + ANEW, []); if (n % 50 === 0) { await room(await lacks(), 'the rest of it'); log('[anew] copied up to ' + at + ' of ' + last + ', after ' + took()); } if (N(r.n) < part) break; }
      if (copied > part) log('[anew] ' + copied + ' interactions are copied, from ' + from + ' to ' + at + ', after ' + took());
      // 2. its indexes, each made when it is not there
      const has = new Set(await names(client, INDEXES, ANEW));
      for (const i of parts().indexes.filter(i => i.sql.includes(' ON ' + T + ' '))) { const name = i.name.replace('interactions_', of(ANEW) + '_'); if (has.has(name)) continue; await room(0.25e9, 'the index ' + i.name); await step(i.sql.replace('CONCURRENTLY IF NOT EXISTS ' + i.name, name).replace(' ON ' + T + ' ', ' ON ' + ANEW + ' '), []); log('[anew] the index ' + i.name + ' of the new table is made, after ' + took()); }
      for (const t of triggers) await q(t.replace(' ON ' + T + ' ', ' ON ' + ANEW + ' ').replace('CREATE TRIGGER', 'CREATE OR REPLACE TRIGGER'), []);
      await step(BLANK(since), []); await step('VACUUM (ANALYZE) ' + ANEW, []);
      // 3. every row held against the row it was copied from
      const upto = N((await q(`SELECT max(id) AS id FROM ${ANEW}`, []))[0].id), seen = await same(T, ANEW, upto, 'o'); if (seen.differ) { log('[anew] ' + seen.differ + ' of ' + seen.n + ' interactions are not what they are in the older table: it is left as it is, and nothing changes'); return 'later'; }
      log('[anew] ' + seen.n + ' interactions say the same in both tables' + (seen.blanked ? ', but for ' + seen.blanked + ' that were blanked meanwhile and are blanked at the change' : '') + ', after ' + took());
      // 4. the two change places. One server at a time says how the database is made (db/keep.js)
      await q('SELECT pg_advisory_lock(64170)', []);
      try {
        const fns = (await q(TURN, [])), via = fns.find(f => f.name === 'append_via'), head = via.sql.slice(0, via.sql.indexOf('AS $function$')), turn = (/** @type {string} */ s) => s.replace('mench.append_via(', 'mench.append_turn(');
        if (!fns.some(f => f.name === 'append_turn')) { await client.query([turn(via.sql), head + `AS $turn$ BEGIN PERFORM pg_advisory_xact_lock(64167); PERFORM 1 FROM ${T} LIMIT 0; RETURN mench.append_turn(${via.given}); END $turn$`].join(';\n')); await wait(pause); }      // (reading the table tells who has waited that something changed meanwhile. Whoever was called before that has had their turn after the pause)
        const olds = await names(client, INDEXES, T), news = await names(client, INDEXES, ANEW), rules = [await names(client, RULES, T), await names(client, RULES, ANEW)], takes = await names(client, TAKES, T), functions = parts().functions.filter(f => f.name !== 'words').map(f => f.sql);
        const text = (/** @type {number} */ last) => ['BEGIN', `SET LOCAL lock_timeout = '300ms'`, 'SET LOCAL check_function_bodies = off', 'SELECT pg_advisory_xact_lock(64167)', `SET LOCAL lock_timeout = '400ms'`, `LOCK TABLE ${T} IN ACCESS EXCLUSIVE MODE`, `LOCK TABLE ${ANEW} IN ACCESS EXCLUSIVE MODE`,
          `INSERT INTO ${ANEW} (${LIST}) SELECT ${SAYS('c')} FROM ${T} c WHERE c.id > ${last} ORDER BY c.id`, BLANK(since),
          `DO $check$ BEGIN IF (SELECT (max(id), count(*)) FROM ${T} WHERE id > ${upto}) IS DISTINCT FROM (SELECT (max(id), count(*)) FROM ${ANEW} WHERE id > ${upto}) THEN RAISE EXCEPTION 'the two tables of interactions do not hold the same'; END IF; END $check$`,
          ...takes.map(f => 'DROP FUNCTION ' + f), `ALTER TABLE ${T} RENAME TO ${of(WAS)}`, ...olds.map(i => `ALTER INDEX mench.${id(i)} RENAME TO ${id(i.replace(/^interactions_/, of(WAS) + '_'))}`), ...rules[0].map(k => `ALTER TABLE ${WAS} RENAME CONSTRAINT ${id(k)} TO ${id(k.replace(/^interactions_/, of(WAS) + '_'))}`),
          `ALTER TABLE ${ANEW} RENAME TO ${of(T)}`, ...news.map(i => `ALTER INDEX mench.${id(i)} RENAME TO ${id(i.replace(of(ANEW) + '_', 'interactions_'))}`), ...rules[1].map(k => `ALTER TABLE ${T} RENAME CONSTRAINT ${id(k)} TO ${id(k.replace(of(ANEW) + '_', 'interactions_'))}`),
          `ALTER TABLE ${T} RESET (autovacuum_enabled)`, `COMMENT ON TABLE ${T} IS NULL`, `COMMENT ON TABLE ${WAS} IS '${new Date(Date.now() + keep).toISOString()}'`, `ALTER SEQUENCE mench.interactions_id_seq OWNED BY ${T}.id`, ...functions, turn(head) + `AS $turn$ BEGIN RETURN mench.append_via(${via.given}); END $turn$`, 'COMMIT'].join(';\n');
        for (let n = 1; ; n++) {
          const [r] = await q(COPY, [at]); if (N(r.n)) at = N(r.last);      // what was written since, so that little is left for the moment itself
          if (stopping()) throw Object.assign(new Error('the server ends'), { later: true });
          const t = Date.now(); try { await client.query(text(at)); log('[anew] the new table of interactions stands in the place of the older one, at try ' + n + ', in ' + (Date.now() - t) + ' ms, after ' + took()); break; }
          catch (e) { await client.query('ROLLBACK').catch(() => {}); if (!['55P03', '40P01'].includes(e && /** @type {any} */ (e).code) || n >= tries) throw e; if (n === 1 || n % 20 === 0) log('[anew] the interactions are being read or written, and the two tables change places after that (' + n + ')'); }
          await wait(pause * (0.5 + Math.random()));
        }
      } finally { await q('SELECT pg_advisory_unlock(64170)', []).catch(() => {}); }
      is = await there(client);
    }
    // 5. the older table, held against the new one once more, and dropped. One that was begun and is not needed goes too
    if (is.anew.length) await q('DROP TABLE ' + ANEW, []);
    if (is.was.length) {
      const until = Date.parse((await q('SELECT obj_description($1::regclass) AS at', [WAS]))[0].at) || 0; while (Date.now() < until) { if (stopping()) return 'later'; await wait(Math.min(2000, until - Date.now() + 5)); }
      const last = N((await q(`SELECT max(id) AS id FROM ${WAS}`, []))[0].id), seen = await same(WAS, T, last, 'a'); if (seen.differ) { log('[anew] ' + seen.differ + ' of ' + seen.n + ' interactions are not what they were in the older table, which stays'); return 'later'; }
      await q('DROP TABLE ' + WAS, []); await q('DROP FUNCTION IF EXISTS mench.append_turn', []).catch(() => {}); const [{ db }] = await q('SELECT pg_database_size(current_database()) AS db', []); log('[anew] all ' + seen.n + ' interactions of the older table stand in the new one, and it is dropped. The database holds ' + Math.round(N(db) / 1e6) + ' MB, after ' + took());
    }
    return 'done';
  } catch (e) { if (e && /** @type {any} */ (e).later) return 'later'; throw e; } finally { for (const s of ['SELECT pg_advisory_unlock(64171)', 'RESET statement_timeout', 'RESET application_name', 'RESET maintenance_work_mem', 'RESET max_parallel_maintenance_workers']) await client.query(s).catch(() => {}); client.release(); }
}
module.exports = { anew, made };
