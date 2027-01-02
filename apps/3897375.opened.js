// App 3897375 on mench.com: Tasks (@tasks). Who opened a task, and when they last did. What Mench is, in full: https://mench.com/about
'use strict';
/* To open a task is to view it, as with any intent (View Intent): its window says so each time it opens (taskOpen, 3897375.page.task.js). Only a view that was written in one of the apps under @WhereATaskIsOpened is one
   (Tasks, the page of an intent, and the API, through which a phone writes): a task that somebody passed on a page that lists it, such as that of a home, was not opened. Whoever runs the project of a task reads who opened it and when they last
   did: in its window of everybody, and in the list of whom it is given to, as an eye on their faces. It is said to nobody else here: the privacy policy says it of whoever runs the project of a task (#PrivacyWhatWeKeep).

   That somebody has not opened it yet is said only where they did not see it in any way, and of whoever was given it since Mench is told of every opening, which is as long as there is @OpenedBy: a task could be opened before that with no view of it written. */
const mench = require('../interactions'), entities = require('../entities'), { made } = require('../memory'), { SEEN_INTENT } = require('../ids'), { WORK } = require('../given'), { UNMARKED } = require('./3541686.marks');
const N = Number;

/** Whether a task, as its reader is told it, says to them who opened it. Pure @param {any} t */
const reads = t => !!t.leads;
/** Whom a task is given to, by handle, and who has not opened it: of those given it since `from` (the number of an interaction), whoever is not among `seen`. Pure
    @param {{ handle: string, link: number }[]} given each with the link that gives it to them @param {{ handle: string }[]} seen @param {number} from @returns {string[]} */
function waits(given, seen, from) {
  const did = new Set(seen.map(x => x.handle)); return !from ? [] : [...new Set(given.filter(x => x.link > from && !did.has(x.handle)).map(x => x.handle))];
}

/* idsOf(run, handles)  the numbers of some entities by the handles they were born with */
module.exports = (/** @type {{ q: any, idsOf: (run: any, handles: string[]) => Promise<any> }} */ { q, idsOf }) => {
  // the apps in which a task is opened: what stands under @WhereATaskIsOpened, by their numbers. Where Mench holds none, nothing counts as opened
  // (one that holds none yet is asked again a minute later: the list may be laid after the first who asks)
  const where = () => made('where a task is opened', async () => (((await entities.tree(q, 'WhereATaskIsOpened', 1)) || {}).kids || []).map((/** @type {any} */ k) => N(k.id)).filter(Boolean), { lasts: (/** @type {number[]} */ v) => (v.length ? null : 60000) });
  /** Who viewed these tasks, and when they last opened them (`at`: null where they never did): { task → [{ handle, name, cover, at }] }, the last of them first. Without the reader @param {any} me @param {number[]} tasks @returns {Promise<Map<number, any[]>>} */
  async function of(me, tasks) {
    const out = new Map(); if (!tasks.length) return out; const apps = await where();
    for (const r of await mench.links(q, { with: { u: 'entity_in', c: 'id' }, intent_in: tasks, entity_type: SEEN_INTENT, entity_in: { not: me.id }, entity_out: mench.NONE, intent_out: mench.NONE, if: UNMARKED('l.value'), by: 'l.intent_in, u.handle, u.name, u.cover', given: { apps: apps.length ? apps : [0] } },
      `l.intent_in AS task, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, max(c.time) FILTER (WHERE c.entity_app = ANY(:apps::bigint[])) AS at`, 'at DESC NULLS LAST')) { const t = N(r.task); out.set(t, [...(out.get(t) || []), { handle: r.handle, name: r.name, cover: r.cover, at: r.at }]); }
    return out;
  }
  /** One task, for its window: { seen: who opened it, unseen: the handles of those it is given to who have not yet } @param {any} me @param {number} task @param {string[]} people whom it is given to, by handle */
  async function one(me, task, people) {
    const [all, at, links] = await Promise.all([of(me, [task]), idsOf(q, ['OpenedBy']), people.length ? mench.links(q, { with: { u: 'entity_in' }, intent_in: task, entity_type: WORK, entity_out: mench.NONE, intent_out: mench.NONE, 'u.handle': people, entity_in: { not: me.id } }, 'u.handle, l.id AS link') : []]);
    const saw = all.get(N(task)) || [], seen = saw.filter(x => x.at), unseen = waits(links.map((/** @type {any} */ r) => ({ handle: r.handle, link: N(r.link) })), saw, N(at.openedby) || 0);
    return { seen: seen.length ? seen : undefined, unseen: unseen.length ? unseen : undefined };
  }
  /** Of several tasks, who of those each is given to has not opened it yet, by what the window of a task goes by: { task → [handles] }, and nothing of a task where nobody waits @param {any} me @param {number[]} tasks @returns {Promise<Map<number, string[]>>} */
  async function unseen(me, tasks) {
    const out = new Map(); if (!tasks.length) return out;
    const [all, at, links] = await Promise.all([of(me, tasks), idsOf(q, ['OpenedBy']), mench.links(q, { with: { u: 'entity_in' }, intent_in: tasks, entity_type: WORK, entity_out: mench.NONE, intent_out: mench.NONE, entity_in: { not: me.id } }, 'l.intent_in AS task, u.handle, l.id AS link')]);
    for (const t of tasks.map(N)) { const its = waits(links.filter((/** @type {any} */ r) => N(r.task) === t).map((/** @type {any} */ r) => ({ handle: r.handle, link: N(r.link) })), all.get(t) || [], N(at.openedby) || 0); if (its.length) out.set(t, its); }
    return out;
  }
  /** The tasks of a list, each with whom of those it is given to has opened it (`seen`: [{ handle, at }]), where its reader may know and it is still to be done @template T @param {any} me @param {T[]} tasks @returns {Promise<T[]>} */
  async function told(me, tasks) {
    const open = /** @type {any[]} */ (tasks).filter(t => reads(t) && !t.done && !t.archived && t.people.length), all = await of(me, open.map(t => N(t.id)));
    for (const t of open) { const its = (all.get(N(t.id)) || []).filter(x => x.at && t.people.some((/** @type {any} */ u) => u.handle === x.handle)).map(({ handle, at }) => ({ handle, at })); if (its.length) t.seen = its; }
    return tasks;
  }
  return { of, one, told, unseen };
};
Object.assign(module.exports, { waits, reads });
