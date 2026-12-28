// @ts-check
// What is done to the database once, at a start of the server, and never again. What Mench is, in full: https://mench.com/about
//
// Each of these finds by itself whether it is still to be done, so a start that is cut short leaves the rest to the next. This file, its test and
// its line in server.js are taken out once mench.com has had them all.
//
//   keys     what connections hold of their services, and lies on the ledger as it reads, is locked where it stands (sitekey.js), in older chains too: the value alone changes,
//            in the chain and in its link, and the server opens each as it always read it
//   twice    what stands twice on the ledger, the same in every column but its number: counted for the log, by type, and left as it is
'use strict';
const together = require('../together');
const N = Number;

/** → how many were locked @param {any} pool @param {{ bare: (run: any) => Promise<{ id: any, whose: any, value: string }[]>, shut: (whose: any, text: string) => Promise<string> }} given */
const keys = (pool, { bare, shut }) => together(pool, async run => {
  const rows = await bare(run); if (!rows.length) return 0;
  const locked = []; for (const r of rows) locked.push(await shut(r.whose, r.value));
  const said = [rows.map(r => N(r.id)), locked], WHERE = 'SET value = s.value FROM unnest($1::bigint[], $2::text[]) AS s(id, value) WHERE s.id = ';
  await run('ALTER TABLE mench.chains DISABLE TRIGGER chains_guard'); await run('UPDATE mench.chains c ' + WHERE + 'c.id', said); await run('ALTER TABLE mench.chains ENABLE TRIGGER chains_guard');
  await run('UPDATE mench.links l ' + WHERE + 'l.id', said); return rows.length;
});

/** → [{ type, n }] @param {any} pool */
const twice = async pool => (await pool.query(`SELECT type, sum(n - 1)::int AS n FROM (SELECT c.type, count(*) AS n FROM mench.chains c WHERE c.time IN (SELECT time FROM mench.chains GROUP BY time HAVING count(*) > 1)
  GROUP BY c.time, c.domain, c.creator, c.type, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num, c.value, c.voids, c.app HAVING count(*) > 1) x GROUP BY type ORDER BY 2 DESC LIMIT 12`)).rows;

/** @param {any} pool @param {{ bare: any, shut: any, log?: (line: string) => void }} given */
async function once(pool, { bare, shut, log = () => {} }) {
  const out = { keys: await keys(pool, { bare, shut }), twice: /** @type {any[]} */ (await twice(pool)) };
  if (out.keys) log(out.keys + ' keys, passwords and tokens of connections are locked where they stood');
  if (out.twice.length) log('standing twice, word for word, and left: ' + out.twice.map(r => r.n + ' of type ' + r.type).join(', '));
  return out;
}
module.exports = Object.assign(once, { keys, twice });
