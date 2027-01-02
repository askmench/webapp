'use strict';
/* Mench's pulse: how the server, and through it every open page, knows that Mench has changed.
   What Mench is, in full: https://mench.com/about

   `v` is the id of the newest interaction that says more than that something was seen: a view is on Mench like anything
   else, and no page has to be read again for it. It is asked once a second at the most, whatever the number of readers,
   and only while somebody reads.

   The same question says what the interactions written since the last reading are about, where a name or a list may have changed:
   an entity written or renamed, a link between two entities made or taken back. That is told (`changed`) to what the server
   remembers of Mench's entities (memory.js), which drops what those interactions touch and keeps the rest. An intent, a reply, a
   view, and a link that only says something was seen (SEEN_ONLY) change nothing there. An entity or an intent that goes by another name is told with every entity whose
   description names it (`naming`): what those say changed with it, and no interaction says so (apps/31912.refnames.js).

   And it says what they name (`touched`): the entities and intents each ties, and the same of what it takes the place of; and, by itself, who wrote each and
   who wrote those intents, one that was just taken off Mench too: its first interaction says it. What is made of intents goes by that (memory.js, kept.touched), and so do the numbers of a member's left menu (apps/7950527.js). Who only looked at something is told by itself (`saw`): a list of messages says which its member has seen.

   An import is told by what it names alone (LOT). One member who says hundreds of things of entities between two readings goes through a list: their messages, their tasks and their numbers are not made anew
   each second for it, as they are where they wrote an intent, or a few things by hand. */
const FAR = 20000, MOST = 4000, LOT = 100, EVERY = 1000, SOON = 200;     // how many new interactions are looked at, how many of them are told one by one, more than how many by one member, with no intent in them, are an import, how often the database is asked, and how soon again where this server wrote something
const { SEEN_INTENT, SEEN_ENTITY, LISTED_ENTITY, SEEN_APP, ENTITY, INTENT } = require('../ids');
const SEEN_ONLY = [SEEN_ENTITY, LISTED_ENTITY, SEEN_APP];      // View Entity, an entity listed, View App (the ids apps/3453406.js writes them with), and View Intent

// the one question: the newest interaction, the newest since $1 that is more than a view, what the interactions since $1 are about: [an entity, null, "@its handle"], or [an entity, an entity],
// what goes by another name since then, by that name ('@Projects', '#ShareAProject'), all that they name and all who wrote them, as two lists of numbers, and who only looked at something
const ASK = `SELECT tip.last,
    (SELECT c.id FROM mench.interactions c WHERE c.id > $1::bigint AND c.entity_type <> ALL($2::bigint[]) AND c.entity_type <> ${SEEN_INTENT} ORDER BY c.id DESC LIMIT 1) AS moved,
    (SELECT json_agg(json_build_array(n.a, n.b, n.h, n.va, n.vb)) FROM (SELECT c.entity_in AS a, c.entity_out AS b, CASE WHEN c.entity_in IS NOT NULL AND c.entity_out IS NULL THEN lower(left(split_part(c.value, E'\\n', 1), 130)) END AS h, v.entity_in AS va, v.entity_out AS vb
       FROM mench.interactions c LEFT JOIN mench.interactions v ON v.id = c.replaces AND v.intent_in IS NULL AND v.intent_out IS NULL AND v.entity_type <> ALL($2::bigint[])
      WHERE c.id > $1::bigint AND c.intent_in IS NULL AND c.intent_out IS NULL AND c.entity_type <> ALL($2::bigint[]) AND (c.entity_in IS NOT NULL OR v.id IS NOT NULL)
      ORDER BY c.id LIMIT ${MOST + 1}) n) AS about,
    (SELECT json_agg(DISTINCT split_part(left(c.value, 200), E'\\n', 1)) FROM mench.interactions c JOIN mench.interactions v ON v.id = c.replaces
      WHERE c.id > $1::bigint AND c.entity_type IN (${ENTITY}, ${INTENT}) AND split_part(left(c.value, 200), E'\\n', 1) <> split_part(left(v.value, 200), E'\\n', 1)) AS renamed,
    (SELECT json_agg(DISTINCT w.id) FROM mench.interactions c LEFT JOIN mench.interactions v ON v.id = c.replaces
        CROSS JOIN LATERAL (VALUES (c.entity_in), (c.entity_out), (c.intent_in), (c.intent_out), (v.entity_in), (v.entity_out), (v.intent_in), (v.intent_out)) w(id)
      WHERE c.id > $1::bigint AND w.id IS NOT NULL AND c.entity_type <> ALL($2::bigint[]) AND c.entity_type <> ${SEEN_INTENT}) AS names,
    (SELECT json_agg(DISTINCT w.id) FROM (SELECT n.*, count(*) FILTER (WHERE num_nonnulls(n.intent_in, n.intent_out) = 0) OVER (PARTITION BY n.entity_creator) AS lot FROM mench.interactions n
          WHERE n.id > $1::bigint AND n.entity_type <> ALL($2::bigint[]) AND n.entity_type <> ${SEEN_INTENT}) c LEFT JOIN mench.interactions v ON v.id = c.replaces CROSS JOIN LATERAL (VALUES (c.entity_creator), (v.entity_creator),
        ((SELECT p.entity_creator FROM mench.interactions p WHERE p.id = coalesce(c.intent_in, v.intent_in))), ((SELECT p.entity_creator FROM mench.interactions p WHERE p.id = coalesce(c.intent_out, v.intent_out)))) w(id)
      WHERE w.id IS NOT NULL AND (c.lot <= ${LOT} OR num_nonnulls(c.intent_in, c.intent_out, v.intent_in, v.intent_out) > 0)) AS wrote,
    (SELECT json_agg(DISTINCT c.entity_creator) FROM mench.interactions c WHERE c.id > $1::bigint AND (c.entity_type = ANY($2::bigint[]) OR c.entity_type = ${SEEN_INTENT})) AS saw
  FROM (SELECT id AS last FROM mench.interactions ORDER BY id DESC LIMIT 1) tip`;

/* q        asks the database
   on       is there a database to ask? (before it is connected the pulse stays as it is)
   changed  told what new interactions are about: [[entity, null, "@handle"], [entity, entity], ...], or null where that is more than can be told
   naming   the entities whose description names one of these: (['@Projects'], q) → [id]. It asks with the `q` it is given, the database itself: what the server remembers waits for the pulse, so a pulse
            that asked there would wait for itself, and every page with it, for good
   touched  told what they name and who wrote them: ([id], [id]), or null where it may be anybody and anything
   saw      told who only looked at something: [id], or null where it may be anybody
   now      the clock, in milliseconds
   Answers { beat, pulse, told }. `beat` is what was read last: setting beat.at to 0 has the next pulse() ask again, which is what every write of this
   server does once it stands (apps/6287.layer.js, stood). Whoever comes while it is being asked waits for that answer, or, where something was
   written since it was begun to be asked, for the next one.
   told(mine)  what a copy asks before it is handed out (memory.js): that all which is written has been told. At once where the piece of work that asks wrote something itself
               (`mine`), and no more than five times a second for what others write: an import must not have the database asked before every name */
module.exports = ({ q, on = () => true, changed = () => {}, naming = async () => [], touched = () => {}, saw = () => {}, now = () => Date.now(), far = FAR }) => {
  const beat = { at: 0, v: '0', busy: null, last: null, asked: 0 };
  function ask() {
    beat.at = beat.asked = now();
    beat.busy = (async () => {
      try {
        const [r] = await q(ASK, [beat.last === null ? '9223372036854775807' : String(beat.last), SEEN_ONLY]);
        const read = (r.renamed || []).length ? await naming(r.renamed, q).catch(() => []) : [], last = Number(r.last) || 0, about = [...(r.about || []), ...read.map(id => [id, null, null, null, null])], first = beat.last === null, lost = !first && last < beat.last;
        // a Mench that lost interactions, or more new ones than are looked at or told: everything may have changed
        if (!first && (lost || last - beat.last > far || about.length > MOST)) changed(null);
        else if (about.length) changed(about.flatMap(([a, b, h, va, vb]) => [...(a ? [[a, b, h]] : []), ...(va ? [[va, vb, null]] : [])]));
        if (!first && (lost || last - beat.last > far)) { touched(null); saw(null); } else if (!first) { if ((r.names || []).length || (r.wrote || []).length) touched([...(r.names || []).map(Number), ...read], (r.wrote || []).map(Number)); if ((r.saw || []).length) saw(r.saw.map(Number)); }
        if (about.length || r.moved) console.log('[probe] ' + Date.now() + ' pulse from=' + beat.last + ' last=' + last + ' moved=' + r.moved + ' took=' + (now() - beat.asked) + ' about=' + JSON.stringify(about).slice(0, 260));
        beat.last = last; if (first || lost || r.moved) beat.v = String(!first && r.moved || last);
      } catch (e) { console.log('[probe] ' + Date.now() + ' pulse FAILED: ' + (e && /** @type {any} */ (e).message)); /* the database did not answer: keep the last reading */ }
      beat.busy = null; return beat.v;
    })();
    return beat.busy;
  }
  async function pulse() {
    if (!on()) return beat.v;
    if (beat.busy) { if (beat.at) return beat.busy; await beat.busy; return beat.busy || (beat.at ? beat.v : ask()); }
    return now() - beat.at < EVERY ? beat.v : ask();
  }
  const told = (mine = false) => (!on() ? beat.v : mine ? pulse() : beat.busy || (now() - beat.asked < (beat.at ? EVERY : SOON) ? beat.v : ask()));
  return { beat, pulse, told };
};
module.exports.SEEN_ONLY = SEEN_ONLY;
module.exports.ASK = ASK;
