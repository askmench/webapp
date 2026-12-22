// @ts-check
// Writing on the ledger what the code needs and the ledger does not hold yet (tray.js): sources, and where they stand.
// What Mench is, in full: https://mench.com/about
'use strict';
const { idsOf, heard } = require('./born');
const N = Number, USER = 12274, INCLUDE = 4230, low = h => String(h).toLowerCase();
const line = text => String(text || '').replace(/\s*\n\s*/g, ' ').trim();        // a source is read line by line, so no part of it may hold a line break
// The handles of these that were ever written on the ledger, whatever became of who held them: none is written again
const HELD = `SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS handle FROM mench.chains c WHERE c.type IN (12273, 12274) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1) AND c.type = ${USER} AND c.user_in IS NOT NULL`;
const EVER = `SELECT DISTINCT user_in || ':' || user_out AS k FROM mench.chains WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`;

/* sources   [{ handle, name, cover, bio, under: [[parent, place, value]] }]: each written once, as `by` (the site itself where it names nobody), under those
   links     [[parent, child, place, value]]: each placed once
   A parent or a child is the handle a source was born with, or an id. A handle the ledger ever held is not written again, and
   a placement it ever held, even one taken back since, is not made again, so what is changed on the ledger stands. Everything
   is looked up before the ledger's one writer is locked, and nothing is locked where nothing is missing. */
/** @typedef {{ domain: number, creator?: number, by?: string, sources?: any[], links?: any[], log?: (line: string) => void }} Wanted */
/** @param {any} pool @param {Wanted} wanted */
async function put(pool, { domain, creator, by = 'Shervin', sources = [], links = [], log = () => {} }) {
  if (!sources.length && !links.length) return { users: 0, links: 0 };
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const heldNow = async run => new Set(sources.length ? (await run(HELD, [[...new Set(sources.map(u => '@' + low(u.handle)))]])).map(r => r.handle) : []);
  const known = await idsOf(q, [...new Set([by, ...sources.flatMap(u => [u.handle, ...(u.under || []).map(x => x[0])]), ...links.flatMap(x => [x[0], x[1]])].filter(h => h && typeof h === 'string'))]), idOf = r => typeof r === 'number' ? r : known[low(r)] || 0;
  const everOf = async (run, pairs) => pairs.length ? new Set((await run(EVER, [INCLUDE, [...new Set(pairs.map(x => x[0]))], [...new Set(pairs.map(x => x[1]))]])).map(r => r.k)) : new Set();
  const placed = links.map(([p, c, num, value]) => ({ p, c, num, value })), pairs = () => placed.map(x => [idOf(x.p), idOf(x.c)]).filter(x => x[0] && x[1]);
  const fresh = await heldNow(q), there = await everOf(q, pairs());
  if (!sources.some(u => !fresh.has(low(u.handle))) && !placed.some(x => idOf(x.p) && idOf(x.c) && !there.has(idOf(x.p) + ':' + idOf(x.c)))) return { users: 0, links: 0 };      // the usual start
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows, made = { users: 0, links: 0 };
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    const have = await heldNow(run), author = idOf(by) || creator;
    const place = async (parent, child, num, value) => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [domain, author, INCLUDE, parent, child, num ?? null, value ?? null]); made.links++; };
    const later = [];                                        // a parent that is itself written further down the list
    for (const u of sources) {
      if (have.has(low(u.handle))) continue;
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [domain, author, USER, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
      known[low(u.handle)] = N(id); have.add(low(u.handle)); made.users++;
      for (const [p, num, value] of u.under || []) if (idOf(p)) await place(idOf(p), N(id), num, value); else later.push({ p, c: N(id), num, value, says: u.handle });
    }
    const ever = await everOf(run, pairs());
    for (const x of [...later, ...placed]) {
      const p = idOf(x.p), c = idOf(x.c);
      if (!p || !c) log('@' + (x.says || x.c) + ' was not placed under @' + x.p + ': the ledger holds no such source');
      else if (!ever.has(p + ':' + c)) { await place(p, c, x.num, x.value); ever.add(p + ':' + c); }
    }
    await client.query('COMMIT'); for (const u of sources) heard(u.handle);      // looked for and not there a moment ago: it is now
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return made;
}

// A write of the start that meets a database that is away (restarting, being moved to another plan) waits for it and is tried
// again, instead of being left unwritten until the next deploy. It writes only what the ledger lacks, so nothing is written twice
const AWAY = ['57P01', '57P02', '57P03', '08000', '08001', '08003', '08006', 'ECONNREFUSED', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT'];
const away = e => !!e && (AWAY.includes(e.code) || /shutting down|starting up|in recovery mode|terminating connection|Connection terminated|connection timeout|ECONNREFUSED|ECONNRESET/i.test(String(e.message || '')));
/** @param {any} pool @param {Wanted} opts */
async function write(pool, opts) {
  for (let n = 1; ; n++) {
    try { return await put(pool, opts); }
    catch (e) { if (!away(e) || n >= 40) throw e; if (n === 1 && opts.log) opts.log('the database is away, so this waits for it and is tried again'); await new Promise(r => setTimeout(r, N(process.env.REGISTRY_WAIT_MS) || 15000)); }
  }
}
module.exports = { write, away };
