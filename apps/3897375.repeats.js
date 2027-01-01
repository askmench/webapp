// App 3897375 on mench.com: Tasks (@tasks). A task that repeats: on days of the week, on days of the month, or so many days after it was done.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line of the task says when it comes again, as a line says when it is due. It names one of the three ways that stand under @TaskRepeats on Mench, and a number:

     @RepeatsOnDaysOfTheWeek 1          every Monday (0 is Sunday, as in the times of a loop); "1 4": every Monday and Thursday
     @RepeatsOnDaysOfTheMonth 1         the 1st of every month; one a month does not have is its last day
     @RepeatsDaysAfterItIsDone 30       thirty days after the day it was done

   Nothing runs by the clock. As such a task is set to a status that is done (Finished, or Cancelled for this once), the next one is written (@MakeTheNextTask, under @WhenTheStatusOfATaskChanges): the same words, people, project
   and steps, on its next day, with the hours it had. So there is always one of it to do, and one that was forgotten does not pile up. It answers the one before it (+#), which is how a task knows that its next one is there: it is written
   once, whatever happens to the first after. Take the line out, and no more come.

     the day     the first that fits after the day it was due and after today, whichever is later, by the clock of its project (zones.js). A day it may be started after moves along with the day it is due
     its steps   a step that is an intent like any other starts anew by itself, since its status is of the task it is in. One that is a task of its own has one status wherever it is, so the next task has a new one of it, and of the
                 ones under it. One that is done again from every start (@ViewPerStart) is the same
     by whom     whoever wrote the task, since it is theirs that comes again, and not whoever finished it. No AI model it names is asked: nobody pressed anything for that */
const mench = require('../interactions'), { REPLY, MENTION } = require('../ids');
const N = Number, WAYS = { week: 'RepeatsOnDaysOfTheWeek', month: 'RepeatsOnDaysOfTheMonth', after: 'RepeatsDaysAfterItIsDone' }, LIMITS = { week: [0, 6], month: [1, 31], after: [1, 3650] }, MOST = require('../numbers')({ steps: 'StepsReadOfATask' });

/* ---------- pure ---------- */
/** @typedef {{ way: 'week' | 'month' | 'after', of: number[] }} Rule */
/** What a line says: a way, and its numbers in their order; null where it says none @param {string} way @param {any} value @returns {Rule | null} */
function rule(way, value) {
  const [least, most] = LIMITS[/** @type {keyof typeof LIMITS} */ (way)] || [], of = [...new Set((String(value ?? '').match(/\d+/g) || []).map(N))].filter(n => n >= least && n <= most).sort((a, b) => a - b);
  return !of.length ? null : /** @type {Rule} */ ({ way, of: way === 'after' ? of.slice(0, 1) : of });
}
const plus = (/** @type {string} */ d, /** @type {number} */ n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), apart = (/** @type {string} */ a, /** @type {string} */ b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
/** The next day of a task @param {Rule} r @param {string} was the day it was due, '' where it had none @param {string} today */
function nextDay(r, was, today) {
  if (r.way === 'after') return plus(today, r.of[0]); const from = was > today ? was : today;
  for (let i = 1; i < 63; i++) { const d = plus(from, i), n = N(d.slice(8)), last = plus(d, 1).slice(8) === '01'; if (r.way === 'week' ? r.of.includes(new Date(d + 'T12:00:00Z').getUTCDay()) : r.of.some(x => x === n || (last && x > n))) return d; }
  return plus(from, 7);
}
/** Its two dates the next time, each a day with the hour it had @param {Rule} r @param {{ due?: string, start?: string }} had @param {string} today @returns {{ due: string, start: string }} */
function dates(r, { due = '', start = '' }, today) {
  const at = (due || start).slice(0, 10), next = nextDay(r, at, today), by = at ? apart(at, next) : 0, moved = (/** @type {string} */ v) => (v ? plus(v.slice(0, 10), by) + v.slice(10) : '');
  return { due: due ? moved(due) : start ? '' : next, start: moved(start) };
}

/* ids()  the entities Tasks reads (3897375.js)   idsOf, pub   as everywhere   read(site, tag, me)  the words of an intent, every name in them   steps(run, id, me)  its steps: { list, tasks, kids }   today(space)  the day it is there
   as(id, site, work)  the work done as a member, by the server itself */
module.exports = ({ q, pool, idsOf, pub, made, ids, read, steps, today, as }) => {
  /** The three ways, as Mench has them: { way: { id, handle, name } }, {} on a Mench that does not have them yet */
  const found = async () => {
    const got = await idsOf(q, Object.values(WAYS)), at = Object.entries(WAYS).map(([w, h]) => [w, N(got[h.toLowerCase()]) || 0]).filter(([, id]) => id), rows = new Map(at.length ? (await mench.entities(q, { id: at.map(([, id]) => id) }, 'id, handle, name')).map(u => [N(u.id), u]) : []);
    return Object.fromEntries(at.filter(([, id]) => rows.has(id)).map(([w, id]) => [w, { id, handle: rows.get(id).handle, name: rows.get(id).name }]));
  }, ways = async () => { const W = await made('the ways a task repeats', found); return Object.keys(W).length ? W : found(); };      // (a server that has just laid them has none in its memory yet)
  /** How often a task comes again, from its links that hold a value @param {{ entity_in: any, value: any }[]} refs @param {Record<string, any>} W */
  const told = (refs, W) => { for (const [way, u] of Object.entries(W)) { const l = refs.find(x => N(x.entity_in) === u.id && x.value), r = l && rule(way, l.value); if (r) return r; } return undefined; };
  /** Its line, written anew: none where nothing is asked @param {string[]} lines @param {any} asked { way, of }, or '' @param {string} after the handle of the line it stands under @param {(l: string) => any} refOf */
  async function put(lines, asked, after, refOf) {
    const W = await ways(), all = new Set(Object.values(W).map(u => u.handle.toLowerCase())), rest = lines.filter(l => { const r = refOf(l); return !(r && all.has(r.handle)); }); if (!asked) return rest;
    const r = rule(String(asked.way || ''), [].concat(asked.of ?? []).join(' ')), u = r && W[r.way]; if (!u) return null;
    const i = rest.findIndex(l => { const x = refOf(l); return !!x && x.handle === after.toLowerCase(); }); rest.splice(i < 0 ? rest.length : i + 1, 0, '@' + u.handle + ' ' + r.of.join(' ')); return rest;
  }
  /** After a task was done: the next one, where it repeats. { hashtag, due, start }, or undefined @param {{ site: any, done: { id: number, hashtag: string } }} x */
  async function next({ site, done }) {
    const k = await ids(), W = await ways(), at = Object.values(W).map(u => u.id); if (!k || !at.length) return undefined;
    const [p] = await mench.intents(q, { id: done.id }, 'id, hashtag, entity_creator AS creator'), refs = p ? await mench.links(q, { intent_in: p.id, entity_type: MENTION, entity_in: [...at, k.due, k.start].filter(Boolean), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'entity_in, value') : [], r = told(refs, W); if (!r) return undefined;
    // one that is there already: a task of whoever wrote this one that answers it and comes again as it does
    if ((await mench.links(q, { intent_out: p.id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = l.intent_in AND t.entity_in = ANY(:at::bigint[]) AND t.entity_type = ${MENTION}) AND l.entity_creator = :by`, given: { at, by: p.creator } }, '1', '', 1)).length) return undefined;
    return as(N(p.creator), site.id, async (/** @type {any} */ site, /** @type {any} */ me) => {
      const src = await read(site, p.hashtag, me); if (!src) return undefined;
      const value = (/** @type {any} */ id) => { const l = id && refs.find(x => N(x.entity_in) === N(id)); return l ? String(l.value).trim().replace('T', ' ') : ''; }, to = dates(r, { due: value(k.due), start: value(k.start) }, await today(p.id));
      const names = new Map((await mench.entities(q, { id: [k.due, k.start].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), over = await before(p.id, k), fresh = await renew(site, me, p.id);
      const dated = [[names.get(N(k.due)), to.due], [names.get(N(k.start)), to.start]].filter(([h, d]) => h && d), of = (/** @type {string} */ l) => (/^\s*([+]#|@)([A-Za-z0-9]+)(?![A-Za-z0-9_])/.exec(l) || []).slice(1).join('').toLowerCase();
      const lines = String(src.text).split('\n').filter(l => !over.some(t => of(l) === '+#' + t.toLowerCase())).map(l => { const d = dated.find(([h]) => of(l) === '@' + String(h).toLowerCase()); return d ? '@' + d[0] + ' ' + d[1] : l; });
      for (const [h, d] of dated) if (!lines.some(l => of(l) === '@' + String(h).toLowerCase())) lines.push('@' + h + ' ' + d);
      const got = await pub.publish(pool, q, { site, me, text: anew([...lines, '+#' + p.hashtag].join('\n'), fresh) }); return { hashtag: got.hashtag, due: to.due || undefined, start: to.start || undefined };
    });
  }
  /** a text that names the new one of each step that is a task of its own, in the place of the one that was done @param {string} text @param {Map<string, string>} fresh */
  const anew = (text, fresh) => text.replace(/(^|[^A-Za-z0-9_#])#([A-Za-z0-9]+)/g, (all, lead, tag) => (fresh.has(tag.toLowerCase()) ? lead + '#' + fresh.get(tag.toLowerCase()) : all));
  /** The steps of a task that are tasks of their own, each written anew, the last level first, so that each leads to the new ones under it: { what it was called, small → what the new one is } @param {any} site @param {any} me @param {any} id
      @param {Map<string, string>} [fresh] @param {Set<string>} [seen] */
  async function renew(site, me, id, fresh = new Map(), seen = new Set([String(id)])) {
    const at = [...(await steps(q, id, me)).tasks].filter(x => !seen.has(String(x))); at.forEach(x => seen.add(String(x))); if (!at.length || seen.size > MOST.steps) return fresh;
    for (const s of await mench.intents(q, { id: at }, 'id, hashtag', 'id')) {
      await renew(site, me, s.id, fresh, seen); const src = await read(site, s.hashtag, me); if (!src) continue;      // (one its writer may not open stays the one it was)
      fresh.set(s.hashtag.toLowerCase(), (await pub.publish(pool, q, { site, me, text: anew(String(src.text), fresh) })).hashtag);
    }
    return fresh;
  }
  // of two tasks of which one answers the other, the first repeats: a claim answers the report it is about, and is no next one of it (3897375.said.js, kin)
  const COMES = `EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = l.intent_out AND w.entity_in = ANY(:ways::bigint[]) AND w.entity_type = ${MENTION})`, all = async () => Object.values(await ways()).map(u => u.id);
  /** the tasks this one was the next of: its line that answers one of them is not carried on @param {any} id @param {any} k */
  const before = async (id, k) => (await mench.links(q, { with: { p: 'intent_out' }, intent_in: id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_type = ${MENTION}) AND ${COMES}`, given: { todo: k.todo, ways: await all() } }, 'p.hashtag')).map(r => String(r.hashtag));
  /** The task before this one and the one after it, of one that repeats, as far as the reader may open them: { before, next }, each a hashtag @param {any} id @param {any} k @param {string} opens in SQL, of `p` @param {any} given what that is asked with */
  async function around(id, k, opens, given) {
    const task = `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_type = ${MENTION}) AND ${COMES} AND ${opens}`, by = await all(), of = async (/** @type {any} */ at, /** @type {string} */ to) => (await mench.links(q, { with: { p: to }, ...at, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, if: task, given: { todo: k.todo, ways: by, ...given } }, 'p.hashtag', 'p.id', 1)).map(r => String(r.hashtag))[0];
    return { before: await of({ intent_in: id }, 'intent_out'), next: await of({ intent_out: id }, 'intent_in') };
  }
  return { ways, told, put, next, around };
};
Object.assign(module.exports, { rule, nextDay, dates, WAYS });
