// Claims (Shervin, 12 December 2026): "a loop runs only once even if the service ever runs on more than one server", and
// "a loop cut off by a deployment ... can be rerun and detect that it's been cut off".
//
// What one server is doing that no other may do meanwhile (a loop being run, a background job that is one server's at a
// time) is claimed with an advisory lock in the database. Every claim of a server is held on ONE connection of its own,
// opened for that alone and kept for as long as the server lives, so:
//
//   - while the work goes on, every other server that reaches for it is told it is taken, and passes it over;
//   - the pages keep their connections: a run that lasts three hours holds no connection of theirs;
//   - when the server stops, however it stops, its connection ends and every claim it held is free at once. Work that was
//     begun and never said how it ended, with nobody holding its claim, was cut off: that is how it is known.
//
// A server asks the database only for what it does not hold itself: the database would give the same connection the same
// lock twice, so what this server holds is kept here too.
//
// open(): a connected database client of this server's own (an 'error' and an 'end' it emits are listened for here).
'use strict';

const KEY = `hashtextextended($1, 0)`;                       // a name as the number the database locks by

module.exports = ({ open, log = () => {} } = {}) => {
  const held = new Set();                                    // the names this server holds, or is asking for
  let client = null, opening = null;
  const lost = c => why => { if (client !== c) return; client = null;
    log('the connection that holds this server\'s claims ended' + (why && why.message ? ' (' + String(why.message).slice(0, 120) + ')' : '') + ': ' + (held.size === 1 ? '1 claim was held, and is' : held.size + ' claims were held, and are') + ' open to another server until the work here ends'); };
  async function conn() {
    if (client) return client;
    if (!opening) opening = (async () => { const c = await open(); const gone = lost(c); c.on('error', gone); c.on('end', gone); client = c; return c; })().finally(() => { opening = null; });
    return opening;
  }
  // One question at a time on that connection, each sent when the one before it has been answered. Two jobs whose time
  // comes in the same moment both reach for a claim; a connection takes one question at a time (seen on the live service,
  // 12 December: the database's client said that sending a second meanwhile will stop working).
  let tail = Promise.resolve();
  const inTurn = work => { const next = tail.then(work, work); tail = next.catch(() => {}); return next; };
  // true: this server has it from now until it frees it. false: it is taken, by this server or by another.
  // Throws when the database cannot be asked: the work is then left for the next time, never done unclaimed.
  async function take(name) {
    name = String(name);
    if (held.has(name)) return false;
    held.add(name);                                          // at once: two askers in this server cannot both go to the database
    try {
      const r = await inTurn(async () => (await conn()).query(`SELECT pg_try_advisory_lock(${KEY}) AS got`, [name]));
      if (r.rows[0] && r.rows[0].got) return true;
    } catch (e) { held.delete(name); throw e; }
    held.delete(name); return false;
  }
  // The work is over. Freeing what is not held does nothing.
  async function free(name) {
    name = String(name);
    if (!held.delete(name)) return false;
    try { await inTurn(async () => { if (client) await client.query(`SELECT pg_advisory_unlock(${KEY})`, [name]); }); } catch (e) { /* the claim goes with the connection */ }
    return true;
  }
  const has = name => held.has(String(name));
  const mine = () => [...held];
  const close = async () => { const c = client; client = null; held.clear(); if (c) await c.end().catch(() => {}); };
  return { take, free, has, mine, close };
};

// Which of these names anyone holds, on any server: read from the database's own list of locks, taking nothing.
// q(sql, args) → rows. → Set of the names that are held.
module.exports.taken = async (q, names) => {
  const all = [...new Set((names || []).map(String))]; if (!all.length) return new Set();
  const rows = await q(`SELECT n.name FROM unnest($1::text[]) AS n(name) WHERE EXISTS (SELECT 1 FROM pg_locks l
    WHERE l.locktype = 'advisory' AND l.granted AND l.objsubid = 1 AND l.database = (SELECT oid FROM pg_database WHERE datname = current_database())
      AND l.classid::bigint = ((hashtextextended(n.name, 0) >> 32) & 4294967295) AND l.objid::bigint = (hashtextextended(n.name, 0) & 4294967295))`, [all]);
  return new Set(rows.map(r => r.name));
};
