// https://mench.com/@5705313 Fork
// A new Mench begins: an empty database is filled from the file of the app Fork, once. What Mench is, in full: https://mench.com/about
//
//   DATABASE_URL=… node tools/begin.js [the address of the file, or where it lies]      https://mench.com/fork.sql, the basic Mench, where none is given; https://mench.com/fork.sql?site=ASite brings a site of that Mench and what is its own
//
// A host runs it before each start of the server (render.yaml). Where the database holds a Mench already nothing is read and nothing is changed, so it costs a moment; where it is empty, the whole file goes in with one transaction, or
// nothing of it does. Nobody is in what it writes: whoever signs up first runs the new Mench, with the code the server says in its log (apps/5705313.first.js).
'use strict';
const { Client, Query } = require('pg');
const BASIC = 'https://mench.com/fork.sql', TRIES = 30, LOCK = 5705313, sleep = ms => new Promise(r => setTimeout(r, ms));

/** The file in its parts: the schema, the COPY that takes the interactions in, these, and what is made of them. Its own BEGIN and COMMIT are left out: all of it is one transaction here @param {string} sql */
function parts(sql) {
  const at = sql.indexOf('\nCOPY mench.interactions ('), rows = at < 0 ? -1 : sql.indexOf('\n', at + 1) + 1, end = rows < 0 ? -1 : sql.indexOf('\n\\.\n', rows - 1);
  if (at < 0 || end < 0) throw new Error('that is not the file of a Mench: ' + JSON.stringify(sql.slice(0, 120)));
  return { schema: sql.slice(0, at).replace(/\nBEGIN;\s*$/, '\n'), copy: sql.slice(at + 1, rows).trim(), rows: sql.slice(rows, end + 1), then: sql.slice(end + 4).replace(/\nCOMMIT;\s*$/, '\n') };
}
/** COPY … FROM stdin, said through the driver: it hands over what is asked for in pieces @param {any} client @param {string} copy @param {string} rows */
const copyIn = (client, copy, rows) => new Promise((done, failed) => {
  const query = new Query(copy), data = Buffer.from(rows), PIECE = 1 << 16;
  query.handleCopyInResponse = on => { for (let i = 0; i < data.length; i += PIECE) on.sendCopyFromChunk(data.subarray(i, i + PIECE)); on.endCopyFrom(); };
  query.on('end', done); query.on('error', failed); client.query(query);
});
/** Fills the database of this client, where it holds no Mench. Says how many interactions went in, 0 where one is there already @param {any} client @param {() => Promise<string>} file */
async function begin(client, file) {
  const there = async () => (await client.query(`SELECT to_regclass('mench.interactions') IS NOT NULL AS there`)).rows[0].there; if (await there()) return 0;
  const p = parts(await file());
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock($1)', [LOCK]); if (await there()) { await client.query('ROLLBACK'); return 0; }      // (two servers that start at the same moment: the second finds it done)
    await client.query(p.schema); await copyIn(client, p.copy, p.rows); await client.query(p.then);
    const [{ n }] = (await client.query('SELECT count(*)::int AS n FROM mench.interactions')).rows; await client.query('COMMIT'); return n;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; }
}
module.exports = { parts, begin };

if (require.main === module) (async () => {
  const url = process.env.DATABASE_URL, at = process.argv[2] || BASIC, say = t => console.log('[begin] ' + t); if (!url) throw new Error('DATABASE_URL is not set');
  const file = async () => { say('the database is empty: it is filled from ' + at); if (!/^https?:/.test(at)) return require('fs').readFileSync(at, 'utf8'); const r = await fetch(at, { signal: AbortSignal.timeout(300000) }); if (!r.ok) throw new Error(at + ' answered ' + r.status); return r.text(); };
  for (let i = 1; ; i++) {
    const client = new Client({ connectionString: url, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false });
    try { await client.connect(); const n = await begin(client, file); say(n ? n + ' interactions are in: a new Mench' : 'the database holds a Mench already'); return await client.end(); } catch (e) {      // (a database that was just made may not answer yet)
      await client.end().catch(() => {}); if (i >= TRIES) throw e; say('not yet: ' + String(e && e.message).replace(/postgres(ql)?:\S+/g, 'the database').slice(0, 200)); await sleep(10000);
    }
  }
})().catch(e => { console.error('[begin] ' + String(e && e.message).replace(/postgres(ql)?:\S+/g, 'the database')); process.exit(1); });
