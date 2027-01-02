// @ts-check
// App 3541686 on mench.com: Messages (@Messages). A task made of what a guest wrote, once it is done. What Mench is, in full: https://mench.com/about
'use strict';
/* A guest writes that the heating is off, whoever reads it makes a task of the message in one press (apps/3897375.said.js), and somebody repairs it. The guest hears of that from nobody. So once the task is finished the
   conversation asks for whoever answers there (@ActionGuestTaskDone, one of @ActionsThatCount): it is pending again until somebody wrote in it since, or said that it is done.

     which task    one that answers (+#) a message of the conversation, that stands on the list @Finished, and that whoever reads the conversation may open. One that was called off asks for nothing
     since when    since Mench has that action: what was finished before it asks for nobody
     for how long  as long as a message of the guest would wait there, by the rules of @AttentionRules: nobody is to write of a repair months after the stay. And a review asks for nothing, since whoever wrote it has left

   Nothing is written for it: what a task answers and when it was finished say all of it. That the conversation is done is said of it as ever, and a mark beside that says up to when it was dealt with (3541686.marks.js). */
const mench = require('../interactions'), pub = require('../publish'), listOrder = require('../listorder'), { onList } = require('../listed');
const { REPLY } = require('../ids');
const N = Number, DAY = 86400, MAY = require('../numbers')({ far: 'DaysLookedBackForATaskOfAGuest' }), BORN = { action: 'ActionGuestTaskDone', list: 'Finished' };      // MAY.far: as many days as are looked back where no rule says how long a guest's message waits

/** @typedef {{ id: number, no: number, at: number }} Done a task, the number of the link that says it is finished, and when that was said, in seconds */
/** Which of these still ask: none that was finished before somebody wrote in the conversation or said that it is done, both in seconds. Pure @param {Done[]} tasks @param {number} wrote @param {number} over @returns {Done[]} */
const asks = (tasks, wrote, over) => tasks.filter(t => t.at > over && t.at >= wrote);
/** Those that were finished while an answer still helped: no more days after the last thing that was written in the conversation than these. Pure @param {Done[]} tasks @param {number} last @param {number} days @returns {Done[]} */
const near = (tasks, last, days) => tasks.filter(t => t.at - last < days * DAY);

/* idsOf(q, handles)   the entities born with these handles (born.js)        reads(me)   SQL: whether that member may read the intent p */
module.exports = (/** @type {{ q: Mench.Query, idsOf: any, reads: (me: any) => string, now?: () => number }} */ { q, idsOf, reads, now = () => Date.now() }) => {
  /** @type {{ id: number, at: number } | null} when Mench began to have the action: that never changes */ let begun = null;
  /** The tasks of these last days that answer a message of a conversation and are finished: Map(its first intent → them, the one that was finished first at the front) @param {any} me @param {number} days @returns {Promise<Map<number, Done[]>>} */
  async function of(me, days) {
    const at = await idsOf(q, Object.values(BORN)), action = N(at[BORN.action.toLowerCase()]) || 0, list = N(at[BORN.list.toLowerCase()]) || 0, out = new Map(); if (!action || !list) return out;
    if (!begun || begun.id !== action) { const [r] = await mench.interactions(q, { id: action }, 'floor(extract(epoch FROM c.time))::bigint AS at'); begun = { id: action, at: N(r && r.at) || 0 }; }
    const since = Math.max(begun.at, Math.floor(now() / 1000) - Math.min(days, MAY.far) * DAY);
    // (of the links only those of these days are looked at: the first interaction of them says from which number on they stand. One that says anew what was said before them has the time of that)
    for (const r of await q(`SELECT DISTINCT coalesce(h.intent_out, a.intent_out) AS of, p.id, l.id AS no, floor(extract(epoch FROM c.time))::bigint AS at FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id JOIN mench.active_intents p ON p.id = l.intent_in
        JOIN mench.active_links a ON a.intent_in = p.id AND a.entity_type = ${REPLY} AND a.entity_in IS NULL AND a.entity_out IS NULL
        LEFT JOIN mench.active_links h ON h.intent_in = a.intent_out AND h.entity_type = ${REPLY} AND ${listOrder.WHEN('h')} AND h.entity_in IS NULL AND h.entity_out IS NULL
      WHERE ${onList('l', '$1')} AND l.intent_out = l.intent_in AND l.id > $3 AND l.id >= (SELECT i.id FROM mench.interactions i WHERE i.time >= to_timestamp($2) ORDER BY i.time, i.id LIMIT 1) AND ${reads(me)} ORDER BY l.id`, [list, since, action])) {
      if (N(r.at) >= since) (out.get(N(r.of)) || out.set(N(r.of), []).get(N(r.of))).push({ id: N(r.id), no: N(r.no), at: N(r.at) }); }
    return out;
  }
  /** The same as they are told: Map(the task → { intent: { hashtag, title }, by: who finished it, { handle, name } }) @param {Done[]} tasks @returns {Promise<Map<number, any>>} */
  async function told(tasks) {
    if (!tasks.length) return new Map();
    const rows = await pub.titled(q, await mench.intents(q, { id: tasks.map(t => t.id) }, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title`)), who = await mench.links(q, { with: { u: 'entity_creator' }, id: tasks.map(t => t.no) }, `l.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`);
    const by = new Map(who.map((/** @type {any} */ u) => [N(u.id), { handle: u.handle, name: u.name }])), at = new Map(rows.map((/** @type {any} */ p) => [N(p.id), { hashtag: p.hashtag, title: p.title || '' }]));
    return new Map(tasks.filter(t => at.has(t.id)).map(t => [t.id, { intent: at.get(t.id), by: by.get(t.no) }]));
  }
  return { of, told };
};
Object.assign(module.exports, { asks, near, far: () => MAY.far });
