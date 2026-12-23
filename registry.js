// @ts-check
// Writing on the ledger what the code needs and the ledger does not hold yet (tray.js): sources, and where they stand. And
// taking off it the texts the site says no more (words.js).
// What Mench is, in full: https://mench.com/about
'use strict';
const { idsOf, heard } = require('./born');
const N = Number, USER = 12274, INCLUDE = 4230, VOID = 44395, low = h => String(h).toLowerCase();
const line = text => String(text || '').replace(/\s*\n\s*/g, ' ').trim();        // a source is read line by line, so no part of it may hold a line break
// The handles of these that were ever written on the ledger, whatever became of who held them: none is written again. With
// `again`, one whose source has left the ledger is: a text of the site that is said again
const HELD = again => `SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS handle FROM mench.chains c${again ? ' JOIN mench.users u ON u.id = c.user_in' : ''} WHERE c.type IN (12273, 12274) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1) AND c.type = ${USER} AND c.user_in IS NOT NULL`;
const EVER = `SELECT DISTINCT user_in || ':' || user_out AS k FROM mench.chains WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`;

/* sources   [{ handle, name, cover, bio, under: [[parent, place, value]], by }]: each written once, as `by` (its own, else that of them all; the site itself where it names nobody), under those
   links     [[parent, child, place, value, instead]]: each placed once. `instead`, a source that stands under that parent now:
             the link takes the place of its link, in one chain, and where it no longer stands there nothing is written
   changes   [{ handle, was, now }]: words of a name or a description that a change of the code makes untrue, said anew. Only where the source
             still says them: what somebody changed on the ledger since stands, and once it says the new ones there is nothing to do
   A parent or a child is the handle a source was born with, or an id (one this ledger does not hold is passed over, and said). A handle the ledger ever held is not written again, and
   a placement it ever held, even one taken back since, is not made again, so what is changed on the ledger stands. Everything
   is looked up before the ledger's one writer is locked, and nothing is locked where nothing is missing. */
/** @typedef {{ domain: number, creator?: number, by?: string, sources?: any[], links?: any[], changes?: { handle: string, was: string, now: string }[], again?: boolean, log?: (line: string) => void }} Wanted */
/** @param {any} pool @param {Wanted} wanted */
async function put(pool, { domain, creator, by = 'Shervin', sources = [], links = [], changes = [], again = false, log = () => {} }) {
  if (!sources.length && !links.length && !changes.length) return { users: 0, links: 0, changes: 0 };
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const heldNow = async run => new Set(sources.length ? (await run(HELD(again), [[...new Set(sources.map(u => '@' + low(u.handle)))]])).map(r => r.handle) : []);
  const known = await idsOf(q, [...new Set([by, ...sources.flatMap(u => [u.by, u.handle, ...(u.under || []).map(x => x[0])]), ...links.flatMap(x => [x[0], x[1], x[4]]), ...changes.map(c => c.handle)].filter(h => h && typeof h === 'string'))]), ids = new Set((links.length || sources.length ? await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[])`, [[...sources.flatMap(u => (u.under || []).map(x => x[0])), ...links.flatMap(x => [x[0], x[1], x[4]])].filter(x => typeof x === 'number')]) : []).map(r => N(r.id))), idOf = r => typeof r === 'number' ? (ids.has(r) ? r : 0) : known[low(r)] || 0;
  const everOf = async (run, pairs) => pairs.length ? new Set((await run(EVER, [INCLUDE, [...new Set(pairs.map(x => x[0]))], [...new Set(pairs.map(x => x[1]))]])).map(r => r.k)) : new Set();
  const placed = links.map(([p, c, num, value, instead]) => ({ p, c, num, value, instead })), pairs = () => placed.map(x => [idOf(x.p), idOf(x.c)]).filter(x => x[0] && x[1]);
  // the sources whose description still says what is no longer so, each with what it is to say
  const untrue = async run => (changes.length ? await run(`SELECT id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio FROM mench.users WHERE id = ANY($1::bigint[])`, [changes.map(c => idOf(c.handle)).filter(Boolean)]) : [])
    .map(u => ({ ...u, says: changes.reduce((t, c) => idOf(c.handle) === N(u.id) ? t.split(c.was).join(c.now) : t, u.name + '\n' + u.bio) })).filter(u => u.says !== u.name + '\n' + u.bio);      // its name and its description, read as one text
  const fresh = await heldNow(q), there = await everOf(q, pairs());
  if (!sources.some(u => !fresh.has(low(u.handle))) && !placed.some(x => idOf(x.p) && idOf(x.c) && !there.has(idOf(x.p) + ':' + idOf(x.c))) && !(await untrue(q)).length) return { users: 0, links: 0, changes: 0 };      // the usual start
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows, made = { users: 0, links: 0, changes: 0 };
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    const have = await heldNow(run), author = idOf(by) || creator;
    const place = async (parent, child, num, value, as = author) => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [domain, as, INCLUDE, parent, child, num ?? null, value ?? null]); made.links++; };
    const moved = async (parent, was, child, num, value) => {      // written over the link that is there, whose place it keeps where none is given
      const [l] = await run(`SELECT l.id, l.num FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [parent, was, INCLUDE]);
      if (!l) return;
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [domain, author, INCLUDE, parent, child, num ?? l.num ?? null, value ?? null, l.id]); made.links++; };
    const later = [];                                        // a parent that is itself written further down the list
    for (const u of sources) {
      if (have.has(low(u.handle))) continue;
      const as = (u.by && idOf(u.by)) || author, [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [domain, as, USER, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
      known[low(u.handle)] = N(id); have.add(low(u.handle)); made.users++;
      for (const [p, num, value] of u.under || []) if (idOf(p)) await place(idOf(p), N(id), num, value, as); else later.push({ p, c: N(id), num, value, says: u.handle, as });
    }
    const ever = await everOf(run, pairs());
    for (const x of [...later, ...placed]) {
      const p = idOf(x.p), c = idOf(x.c);
      if (!p || !c) log('@' + (x.says || x.c) + ' was not placed under @' + x.p + ': the ledger holds no such source');
      else if (!ever.has(p + ':' + c)) { if (x.instead) await moved(p, idOf(x.instead), c, x.num, x.value); else await place(p, c, x.num, x.value, x.as); ever.add(p + ':' + c); }
    }
    for (const u of await untrue(run)) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, author, USER, u.id, u.version, '@' + u.handle + '\n' + u.cover + '\n' + u.says.trim()]); made.changes++; }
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

/* What the site says no more leaves the ledger: each source whose handle is like `named`, that stands under `root` or under a list `root` holds,
   and is none of `keep`: the texts first, then each list they leave empty. One that anything else is linked to stays; who looked at it (`views`,
   kinds of link) does not count. A hundred at a time, so that nobody waits long for the ledger's one writer. Gives how many left. */
/** @param {any} pool @param {{ domain: number, creator: number, named: string, root: number, keep: number[], views?: number[] }} which */
async function leave(pool, { domain, creator, named, root, keep, views = [] }) {
  const ITS = 'l.user_in = u.id OR l.user_out = u.id', PLACED = `l.user_out = u.id AND l.type = ${INCLUDE} AND l.user_in IN (SELECT id FROM lists)`;
  const FIND = `WITH lists AS (SELECT $1::bigint AS id UNION SELECT user_out FROM mench.links WHERE user_in = $1 AND type = ${INCLUDE} AND user_out IS NOT NULL)
    SELECT u.version, ARRAY(SELECT l.id FROM mench.links l WHERE ${ITS} ORDER BY l.id) AS links FROM mench.users u WHERE u.handle ~ $4 AND NOT (u.id = ANY($2::bigint[]))
      AND EXISTS (SELECT 1 FROM mench.links l WHERE ${PLACED}) AND NOT EXISTS (SELECT 1 FROM mench.links l WHERE (${ITS}) AND NOT (${PLACED}) AND NOT (l.type = ANY($3::bigint[]))) ORDER BY u.id LIMIT 100`;
  for (let left = 0; ;) {
    if (!(await pool.query(FIND, [root, keep, views, named])).rows.length) return left;
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const found = (await client.query(FIND, [root, keep, views, named])).rows;
      await client.query(`SELECT count(mench.append($1, $2, ${VOID}, p_voids => x.id)) FROM (SELECT id FROM unnest($3::bigint[]) WITH ORDINALITY t(id, n) ORDER BY n) x`, [domain, creator, found.flatMap(u => [...u.links, u.version])]);
      await client.query('COMMIT'); left += found.length;
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
}
module.exports = { write, away, leave };
