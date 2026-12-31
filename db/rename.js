// @ts-check
// https://mench.com/@4341 Interactions
// A database made under older names takes those of today, once, at the server's start: the three caches, which were called entities, intents and links, with their indexes, their
// rules and what the database's own functions call them; and four columns of the interactions, which were called domain, creator, type and app. What Mench is, in full: https://mench.com/about
//
// Only names change: no interaction is written, no row is moved or changed. A database that has the names of today is left alone. The forks beside it (the same tables with a
// postfix) are renamed with it.
//
// The server before this one goes on answering until this one takes its place, and asks by the older names. So they answer meanwhile: a view stands under the older name of each
// cache, and beside each of the four columns one that is worked out as it is read (from PostgreSQL 18 on; under an older one the server before is stopped first). The next
// server that starts takes them away.
//
// Nobody is refused an answer meanwhile. The tables are renamed one after the other, each with its view in one transaction, so that who asks finds all three at every moment;
// and never two in one, because a question that reads both would wait for this and this for it. It waits for the questions under way on a table for less than a second at a
// time, and lets everybody pass before it tries again: whoever asks waits as long, and the database, which ends one of two that wait for each other, never comes to do it.
'use strict';
const fs = require('fs'), together = require('../together'), { parts, under, SCHEMA } = require('./keep'), { ENTITY } = require('../ids');

const OLD = ['entities', 'intents', 'links'], SHORT = ['domain', 'creator', 'type', 'app'], FORK = '(_[a-z][a-z0-9]{1,15})?', DAY = 86400000, NAMED = new RegExp('\\bmench\\.(' + OLD.join('|') + ')(?=' + FORK + '\\b)', 'g');
/** what a function says, with the tables by their names of today @param {string} sql */
const today = sql => sql.replace(NAMED, 'mench.active_$1');
const id = (/** @type {string} */ s) => '"' + s.replace(/"/g, '""') + '"', wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
// what stands in the schema of Mench under one of the older names, of this kind: a table ('r') or a view ('v')
const LIST = (/** @type {'r' | 'v'} */ kind) => `SELECT c.relname AS name, obj_description(c.oid) AS until FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = '${kind}' AND c.relname ~ '^(${OLD.join('|')})${FORK}$' ORDER BY 1`;
const FUNCTIONS = `SELECT pg_get_functiondef(p.oid) AS sql FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang WHERE n.nspname = 'mench' AND p.prokind = 'f' AND l.lanname IN ('sql', 'plpgsql') ORDER BY p.oid`;
// the tables of interactions with a column of an older name: the column itself (''), or the one that answers for that of today ('v')
const COLUMNS = (/** @type {'' | 'v'} */ kind) => `SELECT c.relname AS name, array_agg(a.attname::text ORDER BY a.attnum) AS has, max(col_description(c.oid, a.attnum)) AS until FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relkind = 'r' AND c.relname ~ '^interactions${FORK}$' AND a.attname = ANY('{${SHORT.join(',')}}') AND a.attgenerated = '${kind}' GROUP BY c.relname ORDER BY 1`;

/** Done as soon as nobody else holds what it needs: until then it is tried again after a pause, in which everybody passes
    @template T @param {() => Promise<T>} work @param {{ tries: number, pause: number }} o @param {(n: number) => void} told @returns {Promise<T>} */
async function again(work, { tries, pause }, told) {
  for (let n = 1; ; n++) {
    try { return await work(); } catch (e) { if (!['55P03', '40P01', '57014'].includes(e && /** @type {any} */ (e).code) || n >= tries) throw e; if (n === 1 || n % 20 === 0) told(n); }
    await wait(pause);
  }
}
/** for how long it waits for a lock at most, in ms: less than the database lets two wait for each other @param {any} pool @returns {Promise<number>} */
const patience = async pool => Math.floor(Math.min(800, (await pool.query(`SELECT setting::int AS ms FROM pg_settings WHERE name = 'deadlock_timeout'`)).rows[0].ms * 0.8));
/** What changes a table of interactions, sent as one text: all of it at one moment, or nothing. No one writes meanwhile, and no one reads: the one lock is taken after the other, both within that time
    @param {any} pool @param {string} t @param {number} hold @param {string[]} says */
async function atOnce(pool, t, hold, says) {
  const client = await pool.connect();
  try {
    await client.query(['BEGIN', `SET LOCAL lock_timeout = '${Math.floor(hold * 0.4)}ms'`, 'SET LOCAL check_function_bodies = off', 'SELECT pg_advisory_xact_lock(64167)',
      `SET LOCAL lock_timeout = '${Math.floor(hold * 0.5)}ms'`, `LOCK TABLE mench.${id(t)} IN ACCESS EXCLUSIVE MODE`, ...says, 'COMMIT'].join(';\n'));
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}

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

// The four columns of a table of interactions, all of it at one moment: the columns and their indexes, the columns that answer to the older names, and the functions that read
// them, as db/schema.sql has them.
//
// Whoever writes waits for their turn inside the function that writes (append_via), and would go on after it by the words that function had when it was called, which name columns
// that are no longer there. So a moment before, what it does once its turn has come moves into a function of its own, append_turn, which is read only then: whoever is waiting while
// the columns are renamed goes on by the words of after. It goes with the older names.
const TURN = `SELECT p.proname AS name, pg_get_functiondef(p.oid) AS sql, array_to_string(p.proargnames, ', ') AS given FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname IN ('append_via', 'append_turn') ORDER BY p.pronargs DESC`;
/** @param {any} client @param {number} pause @returns {Promise<string[]>} what append_turn does from then on */
async function turned(client, pause) {
  const all = (await client.query(TURN)).rows, via = all.find((/** @type {any} */ f) => f.name === 'append_via'); if (!via) return [];
  const head = via.sql.slice(0, via.sql.indexOf('AS $function$')), turn = (/** @type {string} */ s) => s.replace('mench.append_via(', 'mench.append_turn(');
  if (!all.some((/** @type {any} */ f) => f.name === 'append_turn')) {      // (reading the table tells who has waited that something changed meanwhile)
    await client.query([turn(via.sql), head + `AS $turn$ BEGIN PERFORM pg_advisory_xact_lock(64167); PERFORM 1 FROM mench.interactions LIMIT 0; RETURN mench.append_turn(${via.given}); END $turn$`].join(';\n'));
    await wait(pause);                                                 // whoever was called before that has had their turn
  }
  return [turn(head) + `AS $turn$ BEGIN RETURN mench.append_via(${via.given}); END $turn$`];
}
/** @param {any} pool @param {{ tries: number, pause: number, day: number, hold: number }} o @param {(line: string) => void} log @returns {Promise<string[]>} the tables whose columns were renamed */
async function columns(pool, o, log) {
  if (!(await pool.query(COLUMNS(''))).rows.length) return [];
  const client = await pool.connect(), q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => (await client.query(sql, args)).rows, done = [], text = fs.readFileSync(SCHEMA, 'utf8');
  try {
    await client.query('SELECT pg_advisory_lock(64169)');              // one server at a time says how the database is made (db/keep.js), and another finds it done
    const both = (await client.query(`SELECT current_setting('server_version_num')::int >= 180000 AS is`)).rows[0].is;
    for (const { name: t, has } of (await client.query(COLUMNS(''))).rows) {
      const own = t === 'interactions', now = 'mench.' + id(t), short = '(' + has.join('|') + ')', answers = own && both ? await turned(client, o.pause) : null;      // (a fork is asked by nobody but the server of its own)
      const of = (/** @type {string} */ what) => `SELECT x.name FROM (${what}) x JOIN pg_class c ON c.oid = x.at JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND c.relname = $1 AND x.name ~ $2 ORDER BY 1`;
      const indexes = await q(of('SELECT i.relname AS name, k.indrelid AS at FROM pg_index k JOIN pg_class i ON i.oid = k.indexrelid'), [t, `^interactions_${short}(_|$)`]), rules = await q(of('SELECT conname AS name, conrelid AS at FROM pg_constraint'), [t, `^${t}_${short}_not_null$`]);
      const there = new Set((await client.query(`SELECT p.proname AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench'`)).rows.map((/** @type {any} */ f) => f.name));
      const functions = parts(own ? text : under(text, t.slice('interactions_'.length))).functions.filter(f => !(/^words(_|$)/.test(f.name) && there.has(f.name))).map(f => f.sql);      // (what two indexes are made of is never set again: db/keep.js)
      const says = [...has.map((/** @type {string} */ c) => `ALTER TABLE ${now} RENAME COLUMN ${c} TO entity_${c}`),
        ...indexes.map(i => `ALTER INDEX mench.${id(i.name)} RENAME TO ${id(i.name.replace('interactions_', 'interactions_entity_'))}`), ...rules.map(k => `ALTER TABLE ${now} RENAME CONSTRAINT ${id(k.name)} TO ${id(k.name.replace(t + '_', t + '_entity_'))}`),
        ...(answers ? [`ALTER TABLE ${now} ` + has.map((/** @type {string} */ c) => `ADD COLUMN ${c} bigint GENERATED ALWAYS AS (entity_${c}) VIRTUAL`).join(', '), `COMMENT ON COLUMN ${now}.${has[0]} IS '${new Date(Date.now() + o.day).toISOString()}'`] : []), ...functions, ...(answers || [])];
      await again(() => atOnce(pool, t, o.hold, says), o, n => log('the interactions are being read or written, and four of their columns take their names of today after that (' + n + ')'));
      log(has.map((/** @type {string} */ c) => 'entity_' + c).join(', ') + ' are the names of the columns of ' + t + ' now, with ' + indexes.length + ' indexes and ' + functions.length + ' functions'); done.push(t);
    }
    return done;
  } finally { await client.query('SELECT pg_advisory_unlock(64169)').catch(() => {}); client.release(); }
}
/**
 * @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number, day?: number }} [o] pause: how long everybody passes before it tries again
 * @returns {Promise<{ tables: string[], indexes: number, functions: number, columns: string[] } | null>} what was renamed, or null where there was nothing to rename
 */
async function rename(pool, log = () => {}, { tries = 400, pause = 1000, day = DAY } = {}) {
  const olds = (await pool.query(LIST('r'))).rows.map((/** @type {any} */ r) => String(r.name)), stale = (await pool.query(FUNCTIONS)).rows.some((/** @type {any} */ f) => today(f.sql) !== f.sql), short = (await pool.query(COLUMNS(''))).rows.length > 0;
  if (!olds.length && !stale && !short) return null;
  const done = { tables: /** @type {string[]} */ ([]), indexes: 0, functions: 0, columns: /** @type {string[]} */ ([]) }, hold = await patience(pool);
  for (const t of olds) {                                              // (who writes waits, and writes on after it)
    const n = await again(() => together(pool, async q => { await q(`SET LOCAL lock_timeout = '${hold}ms'`); return table(q, t, Date.now() + day); }), { tries, pause }, n => log('the table ' + t + ' is being read, and takes its name of today after that (' + n + ')'));
    if (n !== null) { done.indexes += n; done.tables.push('active_' + t); }
  }
  if (olds.length || stale) {
    await together(pool, async q => {
      await q('SET LOCAL check_function_bodies = off');                // (each is set again as it was, whatever the order)
      for (const f of await q(FUNCTIONS)) if (today(f.sql) !== f.sql) { await q(today(f.sql)); done.functions++; }
    });
    if (done.tables.length || done.functions) log('the caches have their names of today: ' + (done.tables.length ? done.tables.join(', ') + ', with ' + done.indexes + ' indexes and ' : '') + done.functions + ' functions');
  }
  done.columns = await columns(pool, { tries, pause, day, hold }, log);
  return done;
}
// what the four columns hold: in how many interactions, how many different values, those that name nothing that is or was an entity, and of a site and an app every one there is
const HOLD = `SELECT v.field, sum(v.n) AS n, count(*) AS different, array_agg(v.id || ' in ' || v.n ORDER BY v.n DESC, v.id) FILTER (WHERE u.id IS NULL AND b.id IS NULL) AS none, CASE WHEN v.k IN (1, 4) THEN array_agg(v.id || ' in ' || v.n ORDER BY v.n DESC, v.id) END AS all
  FROM (${[['domain', 1], ['creator', 2], ['type', 3], ['app', 4]].map(([c, k]) => `SELECT ${k} AS k, 'entity_${c}' AS field, entity_${c} AS id, count(*) AS n FROM mench.interactions GROUP BY 3`).join(' UNION ALL ')}) v
  LEFT JOIN mench.active_entities u ON u.id = v.id LEFT JOIN mench.interactions b ON b.id = v.id AND b.entity_type = ${ENTITY} GROUP BY v.k, v.field ORDER BY v.k`;
/** The older names, taken away @param {any} pool @param {(line: string) => void} [log] @param {{ tries?: number, pause?: number }} [o] */
async function older(pool, log = () => {}, { tries = 400, pause = 1000 } = {}) {
  const views = (await pool.query(LIST('v'))).rows, short = (await pool.query(COLUMNS('v'))).rows;
  if (views.length) {
    await together(pool, async q => { await q(`SET LOCAL lock_timeout = '800ms'`); for (const v of views) await q('DROP VIEW IF EXISTS mench.' + id(v.name)); });
    log('the older names of the caches are taken away');
  }
  if (short.length) {                                                 // (each only repeats, as it is read, the column that has the name of today: nothing is lost with it)
    const hold = await patience(pool);
    for (const { name: t, has } of short) await again(() => atOnce(pool, t, hold, [`ALTER TABLE mench.${id(t)} ` + has.map((/** @type {string} */ c) => 'DROP COLUMN IF EXISTS ' + c).join(', '), 'DROP FUNCTION IF EXISTS mench.append_turn']), { tries, pause },
      n => log('the interactions are being read, and the older names of their columns go after that (' + n + ')'));
    log('the older names of the columns of the interactions are taken away');
    pool.query(HOLD).then((/** @type {any} */ r) => r.rows.forEach((/** @type {any} */ x) => log(`${x.field}: ${x.n} interactions, ${x.different} different; no entity: ${(x.none || []).slice(0, 20).join(', ') || 'none'}${x.all ? '; all: ' + x.all.join(', ') : ''}`))).catch((/** @type {any} */ e) => log('the four columns were not counted: ' + e.message));
  }
  return null;
}
module.exports = { rename, older, today };
