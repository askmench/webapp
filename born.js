// @ts-check
// https://mench.com/@12274 Entities
// Every handle on Mench can change. So the code never finds an entity by the handle it has today: it finds it by its id, or,
// for an entity the code wrote itself or knows by name, by the handle it was born with, the first line of the interaction that
// created it. That interaction never changes, whatever the entity is called later, so renaming any entity breaks nothing.
//
// An entity merged into another (apps/7688806.js) is that other one from then on. So:
//   - a handle the merged entity was born with leads to the entity it was merged into, followed to the one that is live
//     (idsOf), and the registry, which reads births from the interactions, never writes it again;
//   - the entity it was merged into answers to the birth the code knows it by (BORN), where its own birth is none the code
//     looks for: an app merged into a field is that app to every query that asks which entity is which. `settle` reads the
//     merges once at a start and after each merge, and BORN says it in the SQL with the ids written in, so no query asks
//     the interactions for it row by row.
//
// So does an entity the code calls by another name than it was born with (CALLED, ids.js): it answers to that name, or whoever it was merged into does.
'use strict';

const mench = require('./interactions');
const { ENTITY, INTENT, MENCH, CALLED } = require('./ids');
// The handle an entity was born with, in lower case and without its "@", as SQL: `alias` names a row of mench.active_entities.
const OWN = alias => `lower(substr(split_part((SELECT bc.value FROM mench.interactions bc WHERE bc.id = ${alias}.id), E'\\n', 1), 2))`;
const called = () => /** @type {[number, string][]} */ (Object.entries(CALLED).map(([name, id]) => [id, name.toLowerCase()]));
/** @type {Map<number, string>} a live entity that answers to another birth than its own, and that birth: one the code calls so, or one that took in an entity the code knows */
const heirs = new Map(called());
const BORN = alias => heirs.size ? `(CASE ${alias}.id ${[...heirs].map(([id, b]) => `WHEN ${Number(id)} THEN '${String(b).replace(/[^a-z0-9_]/g, '')}'`).join(' ')} ELSE ${OWN(alias)} END)` : OWN(alias);

// "The entity `alias` was born with this handle", for finding one: the same question as `BORN(alias) = is`, answered from the
// index of the names interactions were written under (interactions_old_name). BORN reads the birth of every entity on Mench to compare
// it: a start asked that some nine hundred times and took two to three minutes with 80,000 entities.
// `is` is SQL for one handle in lower case, or, with `many`, for an array of them.
const LINE = "lower(left(split_part(bc.value, E'\\n', 1), 130))";
// What was ever written with one of these first lines (`lines`, SQL for an array of them), as `c`: line by line, from that index alone. What else has to hold of it is looked at in the few it gives: told all of it
// at once, the database goes through every intent or entity there is instead, which takes seconds
const WRITTEN = lines => `unnest(${lines}::text[]) AS n(line) CROSS JOIN LATERAL (SELECT bc.id, bc.entity_creator, bc.entity_type, bc.entity_in, bc.entity_out, bc.intent_in, bc.intent_out, bc.replaces FROM mench.interactions bc WHERE bc.entity_type IN (${INTENT}, ${ENTITY}) AND ${LINE} = n.line OFFSET 0) c`;
const BEGUN = `c.entity_type = ${ENTITY} AND c.entity_in = c.id AND c.replaces IS NULL`;      // the first that was written of an entity
const IS = (alias, is, many = false) => {
  const own = `${alias}.id = ANY(ARRAY(SELECT c.id FROM ${WRITTEN(many ? `ARRAY(SELECT '@' || bh FROM unnest(${is}::text[]) bh)` : `ARRAY['@' || ${is}]`)} WHERE ${BEGUN}))`;
  if (!heirs.size) return `(${own})`;
  const said = [...heirs].map(([id, b]) => `(${Number(id)}, '${String(b).replace(/[^a-z0-9_]/g, '')}')`).join(', ');
  return `((${own} AND ${alias}.id NOT IN (${[...heirs.keys()].map(Number).join(', ')})) OR ${alias}.id = ANY(ARRAY(SELECT bx.id FROM (VALUES ${said}) bx(id, born) WHERE bx.born = ${many ? `ANY(${is}::text[])` : is})))`;
};

// The ids of the entities born with these handles: { handle (lower case): id }. An entity's birth never changes, so an id once
// found is kept for as long as the server runs, or until a merge (forget); and one Mench holds no entity by is not
// looked for again for five minutes, or until an entity of that name is written (heard). A birth is found by the index of
// names (interactions_old_name, db/schema.sql); one written under another type than an entity's is found by reading them all, once.
// `OWNER`, a sign no handle can be, is asked for the same way: whoever made this Mench, who is whoever wrote the entity of its home site. What the site says
// in its owner's name (`by` in tray.js) is written as them
const OWNER = '*';
const known = new Map(), absent = new Map(), AGAIN = 300000, keep = { lacks: false };      // lacks: the server has absences remembered; a test, whose Mench changes under it, has not
let turn = 0;                                                    // one more with each merge: what was read before it is not kept after it
const BIRTH = `SELECT substr(n.line, 2) AS born, c.id, u.id IS NOT NULL AS live FROM ${WRITTEN('$1')} LEFT JOIN mench.active_entities u ON u.id = c.id WHERE ${BEGUN} ORDER BY c.id`;
/**
 * @param {Mench.Query} q
 * @param {string[]} handles with or without their "@"
 * @returns {Promise<Record<string, number>>} the id of each that Mench holds, by its handle in lower case
 */
async function idsOf(q, handles) {
  const want = [...new Set(handles.map(h => String(h).replace(/^@/, '').toLowerCase()))], out = {}, now = Date.now();
  // what this question holds is its own: a merge meanwhile forgets all that was known, and whoever is still being answered is answered whole
  const at = turn, got = new Map(want.filter(h => known.has(h)).map(h => [h, Number(known.get(h))])), learn = (/** @type {string} */ h, /** @type {any} */ id) => { if (at === turn) known.set(h, Number(id)); got.set(h, Number(id)); };
  let missing = want.filter(h => !got.has(h) && !(keep.lacks && now - (absent.get(h) || 0) < AGAIN));
  const theirs = [...heirs].filter(([, b]) => missing.includes(b)).map(([id]) => id); if (theirs.length) for (const u of await mench.entities(q, { id: theirs }, 'id')) learn(String(heirs.get(Number(u.id))), u.id);
  if (missing.includes(OWNER)) for (const u of await mench.entities(q, { id: MENCH }, 'entity_creator AS creator')) learn(OWNER, u.creator);
  if ((missing = missing.filter(h => h !== OWNER && !got.has(h))).length) {
    const gone = new Map();
    for (const r of await q(BIRTH, [missing.map(h => '@' + h)])) { if (r.live && !got.has(r.born)) learn(r.born, r.id); else if (!r.live && !gone.has(r.born)) gone.set(r.born, Number(r.id)); }
    for (const [h, id] of gone) if (!got.has(h)) { const live = await heirOf(q, id); if (live) learn(h, live); }      // one born so that is no entity now: merged into another, which it leads to
    if ((missing = missing.filter(h => !got.has(h))).length) for (const r of await mench.entities(q, { if: `${BORN('u')} = ANY(:missing)`, by: '2', given: { missing } }, `min(u.id) AS id, ${BORN('u')} AS born`)) learn(r.born, r.id);
  }
  for (const h of want) if (got.has(h)) { out[h] = got.get(h); absent.delete(h); } else if (!absent.has(h) || missing.includes(h)) absent.set(h, now);
  return out;
}
/** @type {WeakMap<Mench.Query, Map<string, number>>} the intents found so, for each way of asking: what is asked within a write is not known outside it */
const firsts = new WeakMap();
/**
 * The intents ever written under these hashtags, from the same index of names: whatever each is called today, and whether or
 * not it still stands. What the site writes once asks this, so that it is never written a second time. The first intent of a hashtag
 * stays the first, so one that was found is not looked for again; one that was not may be written any moment, and is.
 * @param {Mench.Query} q
 * @param {string[]} tags with or without their "#"
 * @returns {Promise<Map<string, number>>} the id of the first intent of each, by the hashtag in lower case
 */
const FIRSTS = `SELECT n.line, min(c.intent_in) AS id FROM ${WRITTEN('$1')} WHERE c.entity_type = ${INTENT} AND c.intent_in IS NOT NULL AND c.entity_in IS NULL AND c.entity_out IS NULL AND c.intent_out IS NULL GROUP BY 1`;
async function intentsOf(q, tags) {
  const want = [...new Set(tags.map(t => '#' + String(t).replace(/^#/, '').toLowerCase()))], had = firsts.get(q) || new Map(), missing = want.filter(t => !had.has(t)); firsts.set(q, had);
  if (missing.length) for (const r of await q(FIRSTS, [missing])) had.set(String(r.line), Number(r.id));
  return new Map(want.filter(t => had.has(t)).map(t => [t.slice(1), Number(had.get(t))]));
}
/** what an intent born with this hashtag goes by today, '' where there is none @param {Mench.Query} q @param {string} tag @returns {Promise<string>} */
const tagOf = async (q, tag) => { const id = (await intentsOf(q, [tag])).get(String(tag).toLowerCase()), [p] = id ? await mench.intents(q, { id }, 'hashtag') : []; return p ? p.hashtag : ''; };
/** an entity was written or renamed under this handle, or under any: it may be the one that was looked for @param {string} [handle] */
const heard = handle => { if (handle) absent.delete(String(handle).replace(/^@/, '').toLowerCase()); else absent.clear(); };
/** what new interactions are about, as apps/4341.pulse.js tells it: [an entity, null, the handle it now has], or [an entity, an entity]. null: it may be any @param {[number, number | null, (string | null)?][] | null} about */
const told = about => { if (!about) heard(); else for (const [, , handle] of about) if (handle) heard(handle); };
/** the handles this server looked for since it started and Mench holds no entity by (Mench Tests says them) */
const lacking = () => [...absent.keys()];
/** a handle only an administrator gives an entity: every @SuperpowerOf…, since the code reads what stands under one as a
 *  permission, and any the code looks for and Mench does not hold yet: whoever was born with it first would be it */
const kept = handle => { const h = String(handle).replace(/^@/, '').toLowerCase(); return h.startsWith('superpowerof') || absent.has(h); };
/** @type {(q: Mench.Query, handle: string) => Promise<number | null>} */
const idOf = async (q, handle) => (await idsOf(q, [handle]))[String(handle).replace(/^@/, '').toLowerCase()] || null;
/**
 * The entity born with a handle somebody typed. Asked of the index alone, so a handle nobody was born with costs nothing, and it is not
 * remembered as one the code looks for: it stays free for whoever wants it, and Mench Tests does not miss it.
 * @type {(q: Mench.Query, handle: string) => Promise<number | null>}
 */
async function typedOf(q, handle) {
  const h = String(handle).replace(/^@/, '').toLowerCase(); if (known.has(h)) return known.get(h) || null;
  const rows = await q(BIRTH, [['@' + h]]), live = rows.find(r => r.live);
  return live ? Number(live.id) : rows.length ? heirOf(q, Number(rows[0].id)) : null;
}

// "An interaction that merged one entity into another" (apps/7688806.js, mench.project): a link from the entity to another entity and nothing
// else, replacing the entity's own version. `m` the merging interaction, `v` the version it replaces.
const MERGE = (m, v) => `${m}.replaces IS NOT NULL AND ${m}.entity_out IS NOT NULL AND ${m}.intent_in IS NULL AND ${m}.intent_out IS NULL AND ${m}.entity_out <> ${m}.entity_in
  AND ${v}.id = ${m}.replaces AND ${v}.entity_in = ${m}.entity_in AND ${v}.entity_out IS NULL AND ${v}.intent_in IS NULL AND ${v}.intent_out IS NULL`;
// The live entity an id is, followed through merges (five at the most): the id itself while it is live, or null
async function heirOf(q, id) {
  let at = Number(id);
  for (let step = 0; step < 6 && at; step++) {
    if ((await mench.entities(q, { id: at }, '1')).length) return at;
    const [m] = await mench.interactions(q, { with: { c2: 'replaces' }, entity_in: at, if: MERGE('c', 'c2') }, 'c.entity_out AS into', 'c.id DESC', 1);
    at = m ? Number(m.into) : 0;
  }
  return null;
}
/**
 * Read the merges again: which live entity answers to a birth the code knows. An entity merged away whose birth is one of
 * `keys` (the handles the code looks for: its apps and its words) makes the entity it was merged into answer to that birth,
 * unless that entity's own birth is one of `apps` (an app merged into another app stays the one it was merged into).
 * @param {Mench.Query} q
 * @param {{ keys: string[], apps?: string[] }} o
 * @returns {Promise<Map<number, string>>}
 */
async function settle(q, { keys, apps = [] }) {
  const want = new Set(keys.map(k => String(k).toLowerCase())), isApp = new Set(apps.map(k => String(k).toLowerCase()));
  const next = new Map();
  // whoever was born with one of those handles and is no entity now (by the index of names, never by going through the merges),
  // and the merge that ended them
  const rows = want.size ? await q(`WITH b AS MATERIALIZED (SELECT c.id, substr(n.line, 2) AS born FROM ${WRITTEN('$1')} WHERE c.entity_type = ${ENTITY} AND c.entity_in = c.id AND NOT EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.id = c.id))
    SELECT m.entity_in AS gone, b.born FROM b JOIN mench.interactions m ON m.entity_in = b.id JOIN mench.interactions v ON v.id = m.replaces WHERE ${MERGE('m', 'v')} ORDER BY m.id`, [[...want].map(h => '@' + h)]) : [];
  for (const r of rows) {
    if (!want.has(r.born)) continue;
    const heir = await heirOf(q, Number(r.gone)); if (!heir) continue;
    const [own] = await mench.entities(q, { id: heir }, `${OWN('u')} AS born`);
    if (own && isApp.has(own.born)) continue;                  // an app stays the app it is
    if (!next.has(heir) || (isApp.has(r.born) && !isApp.has(String(next.get(heir))))) next.set(heir, r.born);
  }
  // and those the code calls by another name, where this Mench has them: each, or whoever it was merged into
  for (const r of await mench.interactions(q, { id: called().map(([id]) => id), entity_type: ENTITY }, 'c.id, EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.id = c.id) AS live')) { const id = r.live ? Number(r.id) : await heirOf(q, Number(r.id)); if (id) next.set(id, String(called().find(([x]) => x === Number(r.id))?.[1])); }
  heirs.clear(); for (const [id, b] of next) heirs.set(id, b);
  forget();
  return new Map(heirs);
}
// What was found is found again: after a merge, an entity born with a handle may be another one now
function forget() { turn++; known.clear(); absent.clear(); }

module.exports = { OWNER, BORN, IS, OWN, WRITTEN, BIRTH, idsOf, idOf, typedOf, intentsOf, tagOf, settle, forget, heard, told, lacking, kept, keep, heirOf, heirs };
