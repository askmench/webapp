// @ts-check
// What is done to the database once, at a start of the server, and never again. What Mench is, in full: https://mench.com/about
//
// Each of these finds by itself whether it is still to be done, so a start that is cut short leaves the rest to the next. This file, its test and
// its line in server.js are taken out once mench.com has had them all.
//
//   rest     the emails and texts the platform before this one sent leave the caches (mench.rests, db/schema.sql). Their chains stay as they are
//   second   the tables of a second ledger that was made inside this database and that nothing reads, with their sequence and their functions
//   copies   what stands twice among those emails and texts, the same in every column but its number, is taken out of the chains: the first of each
//            stays, with its number. Nothing else takes a chain out, and this only where a locked copy of the whole ledger holds them (copies.js)
'use strict';
const together = require('../together');
const N = Number, POSTFIX = '_mh', UNTOUCHED = '2026-12-15';      // the second ledger, and the day from which on nothing was written on it

/** What rests leaves the caches, and what is counted of it with it. → how many links @param {any} pool */
const rest = pool => together(pool, async run => {
  await run('SET LOCAL statement_timeout = 120000');
  const [{ n }] = await run('WITH gone AS (DELETE FROM mench.links WHERE mench.rests(type) RETURNING 1) SELECT count(*) AS n FROM gone'); if (!N(n)) return 0;
  for (const table of ['entities', 'intents']) await run(`UPDATE mench.${table} SET stats = (SELECT coalesce(jsonb_object_agg(k, v), '{}') FROM jsonb_each(stats) AS s(k, v) WHERE NOT mench.rests(k::bigint))
    WHERE EXISTS (SELECT 1 FROM jsonb_object_keys(stats) AS k WHERE mench.rests(k::bigint))`);
  return N(n);
});

/** The second ledger goes, where nothing was written on it since it was made. → what went, or why it stays @param {any} pool */
async function second(pool) {
  const q = async (/** @type {string} */ sql, /** @type {any[]} */ args = []) => (await pool.query(sql, args)).rows;
  const things = await q(`SELECT c.relname AS name, c.relkind AS kind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'mench' AND right(c.relname, ${POSTFIX.length}) = $1 AND c.relkind IN ('r', 'v', 'S') ORDER BY c.relkind DESC, 1`, [POSTFIX]);
  if (!things.some(t => t.name === 'chains' + POSTFIX)) return null;
  const [{ n, last }] = await q(`SELECT count(*) AS n, max(time) AS last FROM mench.chains${POSTFIX}`); if (last && new Date(last) >= new Date(UNTOUCHED)) return { stays: 'something was written on it on ' + new Date(last).toISOString().slice(0, 10) };
  return together(pool, async run => {
    const kind = (/** @type {string} */ k) => things.filter(t => t.kind === k).map(t => 'mench.' + t.name);
    for (const v of kind('v')) await run('DROP VIEW IF EXISTS ' + v + ' CASCADE'); if (kind('r').length) await run('DROP TABLE ' + kind('r').join(', ') + ' CASCADE'); for (const s of kind('S')) await run('DROP SEQUENCE IF EXISTS ' + s + ' CASCADE');
    const functions = await run(`SELECT p.oid::regprocedure::text AS f FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND right(p.proname, ${POSTFIX.length}) = $1`, [POSTFIX]);
    for (const { f } of functions) await run('DROP FUNCTION IF EXISTS ' + f + ' CASCADE'); return { chains: N(n), tables: kind('r').length, functions: functions.length };
  });
}

/** Each of the resting links that says word for word what an earlier one says goes, up to `held`, the last chain a locked copy holds. One that something voids, or that voids, is left.
    → { gone, of }: how many went, and of how many @param {any} pool @param {number} held */
const copies = (pool, held) => together(pool, async run => {
  await run('SET LOCAL statement_timeout = 120000');
  const rows = await run(`SELECT id, first FROM (SELECT c.id, first_value(c.id) OVER w AS first, row_number() OVER w AS n FROM mench.chains c WHERE mench.rests(c.type) AND c.id <= $1 AND c.voids IS NULL AND NOT EXISTS (SELECT 1 FROM mench.chains v WHERE v.voids = c.id)
    WINDOW w AS (PARTITION BY c.time, c.domain, c.creator, c.type, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num, c.value, c.app ORDER BY c.id)) x WHERE n > 1`, [held]);
  if (!rows.length) return { gone: 0, of: 0 }; const [{ n: before }] = await run('SELECT count(*) AS n FROM mench.chains');
  await run('ALTER TABLE mench.chains DISABLE TRIGGER chains_guard'); await run('DELETE FROM mench.chains WHERE id = ANY($1::bigint[])', [rows.map((/** @type {any} */ r) => r.id)]); await run('ALTER TABLE mench.chains ENABLE TRIGGER chains_guard');
  const [{ n: after }] = await run('SELECT count(*) AS n FROM mench.chains'); if (N(before) - N(after) !== rows.length) throw new Error('another number of chains went than was found, so none does');
  return { gone: rows.length, of: new Set(rows.map((/** @type {any} */ r) => N(r.first))).size };
});

/** All of them, in order. last: the last chain a locked copy of the ledger holds (0: there is none yet) @param {any} pool @param {{ last: () => Promise<number>, log?: (line: string) => void }} given */
async function once(pool, { last, log = () => {} }) {
  const out = { rest: await rest(pool), second: /** @type {any} */ (await second(pool)), copies: { gone: 0, of: 0 } };
  if (out.rest) log(out.rest + ' emails and texts of the platform before this one are in no cache any more: their chains stay');
  if (out.second) log(out.second.stays ? 'the second ledger stays: ' + out.second.stays : 'the second ledger of this database is gone: ' + out.second.tables + ' tables with ' + out.second.chains + ' chains, and ' + out.second.functions + ' functions');
  const held = await last(); if (held) out.copies = await copies(pool, held);
  if (out.copies.gone) log(out.copies.gone + ' copies of ' + out.copies.of + ' of those emails and texts are gone from the chains: the first of each stays, and the locked copy of the last night holds them all');
  return out;
}
module.exports = Object.assign(once, { rest, second, copies });
