'use strict';
/* The ledger's two pulses: how the server, and through it every open page, knows that the ledger has changed.

   Nothing the site shows is written into the code or kept for long: every answer is read from the database when it is
   asked for. The few things the server holds in memory are dropped when a pulse moves, and read again.

   The first pulse, `v`, is the id of the newest chain, then the number of rows ever written to the mench tables as
   PostgreSQL counts them. A chain appended through mench.append() moves the first as soon as it is committed. A change
   made straight in a cache table, or a rebuild, moves the second within a few seconds (PostgreSQL publishes those counts
   in batches). It is read once a second at the most, whatever the number of readers.

   The second pulse, `names` (Shervin, 21 December 2026, 11:06 am: "We're not making database calls for loading menu items
   because ... those should all be on cache and just updated once in a while"). Most of what moves the first pulse changes
   nothing a menu, a label or a list is made of: a post, a reply, a view, a task, the turn of a job. What something on
   screen is called, the icon it wears and where it stands among others can only change with a chain of a user (a new
   version of one), a link between two users (one placed under another, taken out, given another number), or a chain that
   takes one of those back. `names` moves when such a chain was written since the reading before, and stays as it is
   otherwise. What the server remembers of the ledger's names and lists (the legend in server.js: every word, menu and
   list a page draws, sent inside the page itself) is read again when `names` moves, and not when a post does.

     - the new chains are looked at in the one question the first pulse already asks, and only those written since the
       reading before it (twenty thousand ids back at the most: past that, it counts as moved)
     - a link that only says something was seen or run (View User, a user listed, View App, the turn of a job) moves it
       not: SEEN_ONLY, and what hush() adds
     - what is changed without a chain (a cache table written straight, a rebuild) cannot be seen this way, so while the
       first pulse moves, `names` moves at least once in five minutes: nothing is kept for longer than that

   Only a reading made of users and of the links between two users may be kept by `names`. One that reads a post, a link
   with a post in it, or a count of them is kept by `v`.

   What Mench is, in full: https://mench.com/about */
const NAMES_FAR = 20000, NAMES_CEILING = 300000, EVERY = 1000;
const SEEN_ONLY = [44176, 3459270, 14067];                   // View User, a user listed, View App: the ids social.js writes them with

// the one question: the newest chain, the rows written, and the newest chain since $1 that a name or a list can change with
// ($1 stands by itself in it: a database that sees the id knows how few chains come after it. Inside a greatest() it could
// not tell, took them for a third of the ledger, and read all of it once a second to find what those chains take back)
const ASK = `SELECT tip.last,
    (SELECT coalesce(sum(pg_stat_get_tuples_inserted(c.oid) + pg_stat_get_tuples_updated(c.oid) + pg_stat_get_tuples_deleted(c.oid)), 0)
       FROM pg_class c WHERE c.relnamespace = 'mench'::regnamespace AND c.relkind = 'r') AS writes,
    (SELECT max(c.id) FROM mench.chains c LEFT JOIN mench.chains v ON v.id = c.voids
      WHERE c.id > $1::bigint AND c.id > tip.last - $3::bigint AND c.post_in IS NULL AND c.post_out IS NULL AND c.type <> ALL($2::bigint[])
        AND (c.voids IS NULL OR c.user_in IS NOT NULL OR c.user_out IS NOT NULL
          OR (v.id IS NOT NULL AND v.post_in IS NULL AND v.post_out IS NULL AND v.type <> ALL($2::bigint[])))) AS names
  FROM (SELECT (SELECT id FROM mench.chains ORDER BY id DESC LIMIT 1) AS last) tip`;

/* q        asks the database
   on       is there a database to ask? (before it is connected the pulse stays as it is)
   now      the clock, in milliseconds
   far      how many ids back the new chains are looked at
   ceiling  how long `names` may stay while the first pulse moves, in milliseconds
   Answers { beat, pulse, names, hush }. `beat` is what was read last: setting beat.at to 0 has the next pulse() ask
   again at once, which is what the server does after a write of its own. */
module.exports = ({ q, on = () => true, now = () => Date.now(), far = NAMES_FAR, ceiling = NAMES_CEILING }) => {
  const quiet = [...SEEN_ONLY];
  const beat = { at: 0, v: '0', seen: '', busy: null, last: null, names: '0', turns: 0, namesAt: 0 };
  async function pulse() {
    if (!on() || now() - beat.at < EVERY) return beat.v;
    if (!beat.busy) beat.busy = (async () => {
      try {
        const [r] = await q(ASK, [beat.last === null ? '9223372036854775807' : String(beat.last), quiet, far]);
        const last = Number(r.last) || 0, v = String(r.last || 0) + '.' + String(r.writes || 0);
        // names moves on: the first reading; a ledger that lost chains; more new chains than were looked at; a chain of a
        // user or between two users; or the first pulse moving once the ceiling has passed
        if (beat.last === null || last < beat.last || last - beat.last > far || (r.names !== null && r.names !== undefined) || (v !== beat.v && now() - beat.namesAt > ceiling)) {
          beat.names = String(r.names || last) + '/' + (++beat.turns); beat.namesAt = now(); }
        beat.last = last; beat.v = v;
      } catch (e) { /* the database did not answer: keep the last reading */ }
      beat.at = now(); beat.busy = null;
      return beat.v;
    })();
    return beat.busy;
  }
  // the second pulse, read with the first
  async function names() { await pulse(); return beat.names; }
  // a type of link between two users that changes no name and no list (the turn of a job): it moves `names` no more
  const hush = id => { const n = Number(id) || 0; if (n > 0 && !quiet.includes(n)) quiet.push(n); return quiet.length; };
  return { beat, pulse, names, hush };
};
module.exports.SEEN_ONLY = SEEN_ONLY;
module.exports.ASK = ASK;
