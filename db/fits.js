// @ts-check
// https://mench.com/@4341 Interactions
// The links that joined what the kind of their type does not (mench.joins, db/schema.sql), said as they are said today, once. What Mench is, in full: https://mench.com/about
//
// Each is written again by whoever wrote it, on its site, through its app and at its own time, in the place of the older one; what it said before stays on Mench. Where it is said already as it is
// said today, or names what has left Mench since, the older one is only taken back. It is one piece of work: all of them, or none. A Mench that has none of these is asked once and left alone.
'use strict';
const together = require('../together'), { PIN, PIN_ENTITY, CHOOSE, INCLUDE, MENTION, FOLLOW, BLOCK, LISTED_INTENT: LISTED, REMOVAL } = require('../ids');
/** @typedef {{ type: number, entity_in: number | null, entity_out: number | null, intent_in: number | null, intent_out: number | null }} Ends */

/** How a link that does not fit is said today, or null where nothing here says it @param {Ends & { creator: number }} l @param {(id: number | null) => boolean} [entity] whether this number is an entity's @returns {Ends | null} */
function today({ creator, type, entity_in, entity_out, intent_in, intent_out }, entity = () => false) {
  const ends = { entity_in, entity_out, intent_in, intent_out }, place = intent_in || intent_out;
  if (type === PIN && entity_in && entity_out && !intent_in && !intent_out) return { type: PIN_ENTITY, ...ends };                      // an entity pinned to a menu
  if (type === CHOOSE && !entity_in && !entity_out && intent_in && intent_out) return { type, ...ends, entity_in: creator };          // what somebody chose, who it was unsaid
  if (type === INCLUDE && entity_in && !entity_out && !(intent_in && intent_out)) return entity(place) ? { type, entity_in, entity_out: place, intent_in: null, intent_out: null }      // an entity that was written down as an intent
    : { type: LISTED, ...ends, entity_in: null, entity_out: entity_in };                                                               // what an entity says of an intent
  if ((type === FOLLOW || type === BLOCK) && entity_in && !entity_out && !intent_in && intent_out) return { type: LISTED, ...ends, entity_out: type };      // who follows an intent, and what a menu leaves out: each stands on that list for the intent
  if (type === MENTION && entity_in && !entity_out && intent_in && intent_out) return { type, ...ends, intent_out: null };            // an entity an intent names, with an intent beside it
  return null;
}
/** @param {any} pool @param {(line: string) => void} [log] @returns {Promise<number>} how many were said anew or taken back */
async function mend(pool, log = () => {}) {
  const N = (/** @type {any} */ v) => (v === null ? null : Number(v)), had = `num_nonnulls(l.entity_in, l.entity_out)`, at = `num_nonnulls(l.intent_in, l.intent_out)`;
  const ODD = `SELECT l.id FROM mench.active_links l WHERE (l.entity_type IN (${PIN}, ${INCLUDE}, ${CHOOSE}, ${MENTION}, ${FOLLOW}, ${BLOCK})) AND ((l.entity_type = ${PIN} AND ${at} = 0) OR (l.entity_type IN (${INCLUDE}, ${FOLLOW}, ${BLOCK}) AND ${at} > 0) OR (l.entity_type = ${CHOOSE} AND ${had} = 0) OR (l.entity_type = ${MENTION} AND ${had} + ${at} > 2))`;
  if (!(await pool.query(ODD + ' LIMIT 1')).rows.length) return 0;
  return together(pool, async (/** @type {(sql: string, args?: any[]) => Promise<any[]>} */ run) => {
    const links = (await run(`SELECT l.id, l.entity_type AS type, l.entity_creator AS creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value, c.entity_domain AS site, c.entity_app AS app, c.time::text AS time
      FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.id IN (${ODD}) ORDER BY l.id`)).map(l => /** @type {any} */ (Object.fromEntries(Object.entries(l).map(([k, v]) => [k, k === 'value' || k === 'time' ? v : N(v)]))));
    const some = async (/** @type {string} */ table) => new Set((await run(`SELECT id FROM mench.${table} WHERE id = ANY($1::bigint[])`, [[...new Set(links.flatMap(l => [l.creator, l.entity_in, l.entity_out, l.intent_in, l.intent_out]).filter(Boolean))]])).map(r => Number(r.id)));
    const entities = await some('active_entities'), intents = await some('active_intents'), here = (/** @type {Ends} */ t) => [t.entity_in, t.entity_out].every(id => !id || entities.has(id)) && [t.intent_in, t.intent_out].every(id => !id || intents.has(id));
    let anew = 0, gone = 0, left = 0;
    for (const l of links) { const t = today(l, id => !!id && entities.has(id) && !intents.has(id)); if (!t) { left++; continue; }
      const there = !here(t) ? [l] : await run(`SELECT id FROM mench.active_links WHERE entity_type = $1 AND entity_creator = $2 AND (entity_in, entity_out, intent_in, intent_out) IS NOT DISTINCT FROM ($3::bigint, $4::bigint, $5::bigint, $6::bigint) AND num IS NOT DISTINCT FROM $7::bigint AND value IS NOT DISTINCT FROM $8::text
        AND ${t.entity_in ? 'entity_in = $3::bigint' : 'intent_out = $6::bigint'} LIMIT 1`, [t.type, l.creator, t.entity_in, t.entity_out, t.intent_in, t.intent_out, l.num, l.value]);
      const say = there.length ? { type: REMOVAL, entity_in: null, entity_out: null, intent_in: null, intent_out: null } : t, one = there.length ? { num: null, value: null, time: null } : l;
      await run(`SELECT mench.append_via($1, $2, $3, $4, $5, $6, $7, $8, p_num => $9, p_value => $10, p_replaces => $11, p_time => $12)`, [l.app, l.site, l.creator, say.type, say.entity_in, say.entity_out, say.intent_in, say.intent_out, one.num, one.value, l.id, one.time]);
      if (there.length) gone++; else anew++;
    }
    log(anew + ' links that joined what their kind does not are said as they are today' + (gone ? ', and ' + gone + ' that said what stands already, or named what does not, are taken back' : '') + (left ? '; ' + left + ' more wait for somebody to say how' : ''));
    return anew + gone;
  });
}
module.exports = { mend, today };
