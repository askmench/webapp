'use strict';
/* The ledger's pulse: how the server, and through it every open page, knows that the ledger has changed.
   What Mench is, in full: https://mench.com/about

   `v` is the id of the newest chain that says more than that something was seen: a view is on the ledger like anything
   else, and no page has to be read again for it. It is asked once a second at the most, whatever the number of readers,
   and only while somebody reads.

   The same question says what the chains written since the last reading are about, where a name or a list may have changed:
   an entity written or renamed, a link between two entities made or taken back. That is told (`changed`) to what the server
   remembers of the ledger's entities (memory.js), which drops what those chains touch and keeps the rest. An intent, a reply, a
   view, and a link that only says something was seen or run (SEEN_ONLY, and what hush() adds) change nothing there.

   And it says whose they are: which of the members the server keeps something for (`watched`: the numbers of their left menu, menucount.js)
   wrote one of the new chains, is named in one, or wrote the intent it is about; and the same of what one takes back. */
const FAR = 20000, MOST = 4000, EVERY = 1000;                // how many new chains are looked at, how many of them are told one by one, and how often the database is asked
const { SEEN_INTENT, SEEN_ENTITY, LISTED_ENTITY, SEEN_APP } = require('./ids');
const SEEN_ONLY = [SEEN_ENTITY, LISTED_ENTITY, SEEN_APP];      // View Entity, an entity listed, View App (the ids social.js writes them with), and View Intent

// the one question: the newest chain, the newest since $1 that is more than a view, what the chains since $1 are about: [an entity, null, "@its handle"], or [an entity, an entity],
// and which of the members $3 they are by or about
const ASK = `SELECT tip.last,
    (SELECT c.id FROM mench.chains c WHERE c.id > $1::bigint AND c.type <> ALL($2::bigint[]) AND c.type <> ${SEEN_INTENT} ORDER BY c.id DESC LIMIT 1) AS moved,
    (SELECT json_agg(json_build_array(n.a, n.b, n.h, n.va, n.vb)) FROM (SELECT c.entity_in AS a, c.entity_out AS b, CASE WHEN c.entity_in IS NOT NULL AND c.entity_out IS NULL THEN lower(left(split_part(c.value, E'\\n', 1), 130)) END AS h, v.entity_in AS va, v.entity_out AS vb
       FROM mench.chains c LEFT JOIN mench.chains v ON v.id = c.voids AND v.intent_in IS NULL AND v.intent_out IS NULL AND v.type <> ALL($2::bigint[])
      WHERE c.id > $1::bigint AND c.intent_in IS NULL AND c.intent_out IS NULL AND c.type <> ALL($2::bigint[]) AND (c.entity_in IS NOT NULL OR v.id IS NOT NULL)
      ORDER BY c.id LIMIT ${MOST + 1}) n) AS about,
    (SELECT json_agg(DISTINCT w.member) FROM mench.chains c LEFT JOIN mench.chains v ON v.id = c.voids CROSS JOIN LATERAL (VALUES (c.creator), (c.entity_in), (c.entity_out), (v.creator), (v.entity_in), (v.entity_out),
        ((SELECT p.creator FROM mench.intents p WHERE p.id = coalesce(c.intent_in, v.intent_in))), ((SELECT p.creator FROM mench.intents p WHERE p.id = coalesce(c.intent_out, v.intent_out)))) w(member)
      WHERE c.id > $1::bigint AND w.member = ANY($3::bigint[]) AND c.type <> ALL($2::bigint[]) AND c.type <> ${SEEN_INTENT}) AS whose
  FROM (SELECT id AS last FROM mench.chains ORDER BY id DESC LIMIT 1) tip`;

/* q        asks the database
   on       is there a database to ask? (before it is connected the pulse stays as it is)
   changed  told what new chains are about: [[entity, null, "@handle"], [entity, entity], ...], or null where that is more than can be told
   watched  the members to look for in them: [id]; whose  told which of those they are by or about: [id], or null where it may be anybody
   now      the clock, in milliseconds
   Answers { beat, pulse, hush }. `beat` is what was read last: setting beat.at to 0 has the next pulse() ask again at once,
   which is what the server does after a write of its own. */
module.exports = ({ q, on = () => true, changed = () => {}, watched = () => [], whose = () => {}, now = () => Date.now(), far = FAR }) => {
  const quiet = [...SEEN_ONLY];
  const beat = { at: 0, v: '0', busy: null, last: null };
  async function pulse() {
    if (!on() || now() - beat.at < EVERY) return beat.v;
    if (!beat.busy) beat.busy = (async () => {
      try {
        const [r] = await q(ASK, [beat.last === null ? '9223372036854775807' : String(beat.last), quiet, watched()]);
        const last = Number(r.last) || 0, about = r.about || [], first = beat.last === null, lost = !first && last < beat.last;
        // a ledger that lost chains, or more new ones than are looked at or told: everything may have changed
        if (!first && (lost || last - beat.last > far || about.length > MOST)) changed(null);
        else if (about.length) changed(about.flatMap(([a, b, h, va, vb]) => [...(a ? [[a, b, h]] : []), ...(va ? [[va, vb, null]] : [])]));
        if (!first && (lost || last - beat.last > far)) whose(null); else if ((r.whose || []).length) whose(r.whose.map(Number));
        beat.last = last; if (first || lost || r.moved) beat.v = String(!first && r.moved || last);
      } catch (e) { /* the database did not answer: keep the last reading */ }
      beat.at = now(); beat.busy = null;
      return beat.v;
    })();
    return beat.busy;
  }
  // a type of link between two entities that changes no name and no list (the turn of a job): it is not told any more
  const hush = id => { const n = Number(id) || 0; if (n > 0 && !quiet.includes(n)) quiet.push(n); return quiet.length; };
  return { beat, pulse, hush };
};
module.exports.SEEN_ONLY = SEEN_ONLY;
module.exports.ASK = ASK;
