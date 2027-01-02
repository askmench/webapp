// @ts-check
// App 7938657 on mench.com: App Page (@AppPage): the work a report of a home is made from. What Mench is, in full: https://mench.com/about
'use strict';
/* What is reported of a home is often reported at work there: by the buttons of its cleaning, or by a link in that cleaning's instructions, which names the stay. Nothing of that is kept beside Mench. The report
   says it itself, in two lines:

     +#TheCleaning      it answers that task (Reply). So the cleaning shows what was reported, ordered and spent from it, and a repair what it cost (kin, apps/3897375.said.js)
     @TheReservation    the stay the task is of (Mentions)

     task(me, tag)      the task a member sends something from: one they may open. { id, tag, about: the entities it names, stay: the handle of the stay among them, '' where it names none }
     cleaning(stay)     the work that follows this stay: of the tasks that name it and say when they start, the cleaning of its checkout before whatever else follows it, the newest first, none that was cancelled. { id, tag }
     doers(task)        whom a task is given to, by their handles: who did the cleaning a review is about
     urgent(since)      what was reported since then and cannot wait: the reports (@FixRequest) whose answer references @ReportsThatCannotWait, as "Today" does. [{ tag, title, names: the handles it names, time }], the oldest first

   Which task is a cleaning is said by what it references, never by its words: @todo, a day it starts, and none of the kinds under @WorkThatFollowsAStay (apps/7691979.follows.js). */
const mench = require('../interactions'), gives = require('../given'), kindsOf = /** @type {(q: any) => Promise<any[]>} */ (/** @type {any} */ (require('./7691979.checkout')).kindsOf);
const { MENTION, INCLUDE, NEXT, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, low = (/** @type {any} */ v) => String(v || '').replace(/^[@#]/, '').toLowerCase(), BORN = ['todo', 'StartAfter', 'Reservations', 'Cancelled', 'FixRequest', 'ReportsThatCannotWait'], SHOWS = require('../numbers')({ rows: 'LinesOfAnAppShown' });      // (rows: how many of them one look reads, as many as a page of an app lists)

/** `born.idsOf(q, handles)`: entities by the handle each was born with. `opens(me)`: in SQL, whether the member may open the intent `p`
    @param {{ q: Mench.Query, born: any, opens: (me: any) => string }} x */
module.exports = ({ q, born, opens }) => {
  const at = async () => { const k = await born.idsOf(q, BORN); return Object.fromEntries(BORN.map(h => [h.toLowerCase(), N(k[h.toLowerCase()]) || 0])); };
  const names = (/** @type {number} */ id) => mench.links(q, { intent_in: id, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in', 'id');
  /** the stay among some entities, by its handle: the one that is placed under what every booking stands under @param {number[]} ids @param {number} list */
  async function stayIn(ids, list) {
    const [l] = list && ids.length ? await mench.links(q, { entity_in: list, entity_out: ids, entity_type: INCLUDE, alone: true }, 'entity_out AS id', 'id', 1) : [], [u] = l ? await mench.entities(q, { id: N(l.id) }, 'handle') : [];
    return u ? u.handle : '';
  }
  /** @param {any} me @param {any} tag @returns {Promise<{ id: number, tag: string, about: number[], stay: string } | null>} */
  async function task(me, tag) {
    const t = await at(), name = low(tag); if (!me || !t.todo || !/^[a-z0-9_]{1,80}$/.test(name)) return null;
    const [p] = await mench.intents(q, { named: name, body: mench.SOME, if: opens(me) }, 'p.id, p.hashtag'), about = p ? (await names(N(p.id))).map(l => N(l.entity_in)) : []; if (!p || !about.includes(t.todo)) return null;
    return { id: N(p.id), tag: p.hashtag, about, stay: await stayIn(about, t.reservations) };
  }
  /** @param {number} stay @returns {Promise<{ id: number, tag: string } | null>} */
  async function cleaning(stay) {
    const t = await at(), kinds = (await kindsOf(q)).map(x => N(x.id)).filter(Boolean); if (!N(stay) || !t.todo || !t.startafter) return null;
    const has = (/** @type {string} */ ids) => `EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = p.id AND h.entity_in = ANY(${ids}::bigint[]) AND h.entity_type = ${MENTION} AND h.entity_out IS NULL AND h.intent_out IS NULL)`;
    const [p] = await q(`SELECT p.id, p.hashtag FROM mench.active_links w JOIN mench.active_intents p ON p.id = w.intent_in AND p.body IS NOT NULL
      WHERE w.entity_in = $1 AND w.entity_type = ${MENTION} AND w.entity_out IS NULL AND w.intent_out IS NULL AND ${has('$2')} AND ${has('$3')}
        AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_type = ${LISTED} AND s.intent_in = p.id AND s.intent_out = p.id AND s.entity_out = $5)
      ORDER BY ${has('$4')}, p.id DESC LIMIT 1`, [N(stay), [t.todo], [t.startafter], kinds, t.cancelled]);
    return p ? { id: N(p.id), tag: p.hashtag } : null;
  }
  /** @param {number} id @returns {Promise<string[]>} */
  async function doers(id) {
    const to = (await mench.links(q, { intent_in: N(id), entity_type: gives.TYPES(), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'id, entity_in, entity_type AS type', 'id')).filter(gives.works).map(l => N(l.entity_in));
    return to.length ? (await mench.entities(q, { id: [...new Set(to)] }, 'handle', 'id')).map(u => u.handle) : [];
  }
  /** @param {number} since a time, in milliseconds @returns {Promise<{ tag: string, title: string, names: string[], time: string }[]>} */
  async function urgent(since) {
    const t = await at(); if (!t.fixrequest || !t.reportsthatcannotwait) return [];
    const names = (/** @type {string} */ a) => `${a}.entity_type = ${MENTION} AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`;
    return (await q(`SELECT p.hashtag AS tag, split_part(p.body, E'\\n', 1) AS title, c.time, ARRAY(SELECT u.handle FROM mench.active_links h JOIN mench.active_entities u ON u.id = h.entity_in WHERE h.intent_in = p.id AND ${names('h')}) AS names
      FROM mench.active_links w JOIN mench.active_intents p ON p.id = w.intent_in AND p.body IS NOT NULL JOIN mench.interactions c ON c.id = p.id
      WHERE w.entity_in = $1 AND ${names('w')} AND c.time > $3
        AND EXISTS (SELECT 1 FROM mench.active_links n JOIN mench.active_links m ON m.intent_in = n.intent_out AND m.entity_in = $2 AND ${names('m')} WHERE n.intent_in = p.id AND n.entity_type = ${NEXT} AND n.intent_out <> p.id)
      ORDER BY p.id LIMIT ${N(SHOWS.rows) || 1}`, [t.fixrequest, t.reportsthatcannotwait, new Date(N(since) || 0)])).map(r => ({ tag: r.tag, title: r.title || '', names: r.names || [], time: new Date(r.time).toISOString() }));
  }
  return { task, cleaning, doers, urgent };
};
