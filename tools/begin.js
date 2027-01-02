// https://mench.com/@5705313 Fork
// A new Mench begins, and keeps up with the one it began from: before each start of its server. What Mench is, in full: https://mench.com/about
//
//   DATABASE_URL=… node tools/begin.js [the address of the file, or where it lies]      https://mench.com/fork.sql, the basic Mench, where none is given; https://mench.com/fork.sql?site=ASite brings a site of that Mench and what is its own
//
// A host runs it before each start of the server (render.yaml). An empty database is filled from the file of the app Fork: all of it with one transaction, or nothing. Nobody is in what it writes: whoever signs up first runs the new Mench,
// with the code the server says in its log (apps/5705313.first.js).
// Where the database holds a Mench already, it takes over what is new in that file since, and leaves alone what somebody there changed (apps/5705313.follow.js): a newer version of the code finds on Mench what it needs. So it is asked for once
// with each version of the code, and never again with the same one. Up to which version a Mench has come stands on it, under @KeepsUpWith. Where the file cannot be had the server starts all the same, and the next start asks again.
'use strict';
const { Client, Query } = require('pg'), { execFileSync } = require('child_process');
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { MENCH: HOME, INCLUDE, ACTIVE } = require('../ids');
const BASIC = 'https://mench.com/fork.sql', TRIES = 30, LOCK = 5705313, sleep = ms => new Promise(r => setTimeout(r, ms));

/** The file in its parts: the schema, the COPY that takes the interactions in, these, and what is made of them. Its own BEGIN and COMMIT are left out: all of it is one transaction here @param {string} sql */
function parts(sql) {
  const at = sql.indexOf('\nCOPY mench.interactions ('), rows = at < 0 ? -1 : sql.indexOf('\n', at + 1) + 1, end = rows < 0 ? -1 : sql.indexOf('\n\\.\n', rows - 1);
  if (at < 0 || end < 0 || !/\nCOMMIT;\s*$/.test(sql)) throw new Error('that is not the whole file of a Mench: ' + JSON.stringify(sql.slice(0, 120)));
  return { schema: sql.slice(0, at).replace(/\nBEGIN;\s*$/, '\n'), copy: sql.slice(at + 1, rows).trim(), rows: sql.slice(rows, end + 1), then: sql.slice(end + 4).replace(/\nCOMMIT;\s*$/, '\n') };
}
/** COPY … FROM stdin, said through the driver: it hands over what is asked for in pieces @param {any} client @param {string} copy @param {string} rows */
const copyIn = (client, copy, rows) => new Promise((done, failed) => {
  const query = new Query(copy), data = Buffer.from(rows), PIECE = 1 << 16;
  query.handleCopyInResponse = on => { for (let i = 0; i < data.length; i += PIECE) on.sendCopyFromChunk(data.subarray(i, i + PIECE)); on.endCopyFrom(); };
  query.on('end', done); query.on('error', failed); client.query(query);
});
/** Fills the database of this client, where it holds no Mench. Says how many interactions went in, 0 where one is there already @param {any} client @param {() => Promise<string>} file @param {string} [code] the version of the code it is filled for */
async function begin(client, file, code = '') {
  const there = async () => (await client.query(`SELECT to_regclass('mench.interactions') IS NOT NULL AS there`)).rows[0].there; if (await there()) return 0;
  const p = parts(await file());
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock($1)', [LOCK]); if (await there()) { await client.query('ROLLBACK'); return 0; }      // (two servers that start at the same moment: the second finds it done)
    await client.query(p.schema); await copyIn(client, p.copy, p.rows); await client.query(p.then);
    const [{ n }] = (await client.query('SELECT count(*)::int AS n FROM mench.interactions')).rows; await upTo((sql, args) => client.query(sql, args).then(r => r.rows), code); await client.query('COMMIT'); return n;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; }
}

/* Up to where a Mench has come: a link from @KeepsUpWith to its home site, whose value is the version of the code it took over for last what was new. When that was, the interaction itself says. It is the server's word, so it is written in
   the name of the site */
async function last(q) { const field = await born.idOf(q, 'KeepsUpWith'), [l] = field ? await mench.links(q, { entity_in: field, entity_out: HOME, entity_type: INCLUDE, alone: true }, 'id, value', 'id DESC', 1) : []; return { field, id: l && Number(l.id), code: l && l.value }; }
async function upTo(run, code) { const l = await last(run); if (l.field) await mench.write(run, HOME, HOME, INCLUDE, { entity_in: l.field, entity_out: HOME, ...(code ? { value: code } : {}), ...(l.id ? { replaces: l.id } : {}) }); }

/** Takes over what is new since, where that was not done yet for this version of the code. Says what came, or nothing where this version was here before @param {any} client @param {() => Promise<string>} file @param {string} [code] */
async function keepUp(client, file, code = '') {
  const q = async (sql, args) => (await client.query(sql, args)).rows, tx = fn => together(/** @type {any} */ ({ connect: async () => ({ query: (sql, args) => client.query(sql, args), release() {} }) }), fn);      // (with the one connection there is)
  await q('SELECT pg_advisory_lock($1)', [LOCK]);      // (and so is a second server that starts at the same moment: what the first did it finds done)
  try {
    if (code && (await last(q)).code === code) return null;
    const p = parts(await file()), first = require('../apps/5705313.first')({ q, home: HOME, active: 0, admins: async () => [] });
    // (what everybody may do counts where somebody who runs this Mench gave it. Whoever joined it first did so for all of it, and does for what is new)
    const gives = async (run, ids) => { const [l] = await mench.links(run, { entity_in: await born.idOf(run, 'SuperpowerOfIdeation'), entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_in = ${ACTIVE} AND m.entity_out = l.entity_out AND m.entity_type = ${INCLUDE})` }, 'l.entity_out', 'l.id', 1); if (l) await first.gives(run, Number(l.entity_out), ids); };
    const came = await require('../apps/5705313.follow')({ q, tx, home: HOME, rows: p.rows, gives }); born.forget(); await tx(run => upTo(run, code)); return came;
  } finally { await q('SELECT pg_advisory_unlock($1)', [LOCK]).catch(() => {}); }
}
module.exports = { parts, begin, keepUp };

if (require.main === module) (async () => {
  const url = process.env.DATABASE_URL, at = process.argv[2] || BASIC, say = t => console.log('[begin] ' + t), plain = e => String(e && e.message).replace(/postgres(ql)?:\S+/g, 'the database').slice(0, 300); if (!url) throw new Error('DATABASE_URL is not set');
  const git = () => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } }, code = String(process.env.RENDER_GIT_COMMIT || git()).trim().slice(0, 7);
  const file = async () => { if (!/^https?:/.test(at)) return require('fs').readFileSync(at, 'utf8'); const r = await fetch(at, { signal: AbortSignal.timeout(300000) }); if (!r.ok) throw new Error(at + ' answered ' + r.status); return r.text(); };
  for (let i = 1; ; i++) {
    const client = new Client({ connectionString: url, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false }); let holds = false;
    try {
      await client.connect(); const n = await begin(client, () => { say('the database is empty: it is filled from ' + at); return file(); }, code); if (n) { say(n + ' interactions are in: a new Mench'); return await client.end(); } holds = true;
      const t = Date.now(), c = await keepUp(client, () => { say('the database holds a Mench. What is new since is read from ' + at); return file(); }, code);
      if (!c) say('the database holds a Mench, which took over for this version of the code what was new'); else say(c.entities + ' entities, ' + c.intents + ' intents and ' + c.links + ' links are new here, ' + c.changed + ' say something else and ' + c.gone + ' are gone. ' + c.left + ' stay as somebody here left them (' + ((Date.now() - t) / 1000).toFixed(1) + ' s)');
      if (c && c.too) console.error('[begin] ' + c.too + ' links would be gone as well, far more than a day takes away. None was: see whether that file is right'); if (c && c.refused.length) console.error('[begin] ' + c.refused.length + ' were refused. The first: ' + c.refused[0]);
      return await client.end();
    } catch (e) {      // (a database that was just made may not answer yet. One that holds a Mench is no reason to wait: its server starts)
      await client.end().catch(() => {}); if (holds && i >= 3) return console.error('[begin] what is new could not be taken over, and the next start asks again: ' + plain(e)); if (i >= TRIES) throw e; say('not yet: ' + plain(e)); await sleep(10000);
    }
  }
})().catch(e => { console.error('[begin] ' + String(e && e.message).replace(/postgres(ql)?:\S+/g, 'the database')); process.exit(1); });
