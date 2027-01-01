// @ts-check
// App 3897375 on mench.com: Tasks (@tasks). What a task goes by, as rules on Mench say it. What Mench is, in full: https://mench.com/about
'use strict';
/* When a task can be finished, when its clock starts and stops, who reads a new one, and when the people of a space are told that nobody took one: each is said by rules, intents that reference @TaskRules
   (apps/7949897.rules.js), with a line for each of these:

     @StepsStillOpen >= 1     when it holds: the measures are the entities of @TaskMeasures. A rule with no such line holds always
     @CannotBeFinished        what it says then: an entity of @TaskRulesSay. With a 0 behind it, that this is not so

   A rule that names no space holds for every task. One that names a space is that space's own: it holds for the tasks there and in every space under it, where whoever runs the space wrote it. Of the rules that say the same
   thing those of the nearest space count, and no other. So a space changes one for itself by saying it again, with another number or with a 0, and goes by what holds for everybody again once it takes that back.

     await goes.look()                     reads them, where one was written since
     goes.at(space).says('sealed', { open: 2, done: 1 })     what was read last: whether a rule says so there, where these are the measures. space: its number, 0 for a task in none
     goes.at(space).when('sealed')         the same for a page to go by itself: of each rule that says it what it asks, [[measure, '>=', 1], …]
     goes.at(space).of('sealed')           those rules, as apps/7949897.rules.js gives them, each with the space it is of (from, 0 where it holds for everybody) and whether it says so or that it is not so (on)
     goes.page(me, space)                  GET /api/tasks?rules=: what stands in the window of a space's own rules, for whoever runs it (3897375.page.rules.js)
     goes.say(site, me, body)              POST /api/tasks/rules { space, key, i, on, numbers }: one of them said for that space from now on, or { space, key, own: false }: what holds above it again

   The code measures, and holds no rule. */
const rules = require('./7949897.rules'), born = require('../born'), spaces = require('../spaces'), { made } = require('../memory'), MENUS = require('./7748583').MENUS;
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const N = Number, KIND = 'TaskRules', listed = (/** @type {string} */ m) => Object.entries(MENUS[m]).filter(([k]) => k !== '_');
/** @typedef {{ id: number, h: string, title: string, about: string, when: { key: string, op: string, n: number }[], does: { key: string, to?: number }[], odd: any[], spaces: number[] }} Rule */

/** `by`: whose rules hold for everybody. Where nobody says (a test), the first ones there were are gone by; `remove`: takes an intent of theirs away (apps/31912.js) @param {{ q: Mench.Query, pool?: any, pub?: any, by?: (() => Promise<number[]>) | null, remove?: (site: any, me: any, rule: Rule) => Promise<any> }} x */
module.exports = ({ q, pool, pub, by = null, remove = async () => {} }) => {
  /** @type {Rule[]} */ let all = by ? [] : require('./3897375.rules.test.json');
  async function look() {
    if (by) all = /** @type {any} */ (await made('what tasks go by', async () => {
      const at = await born.idsOf(q, [KIND, ...listed('TaskMeasures').map(x => x[1]), ...listed('TaskRulesSay').map(x => x[1])]), of = (/** @type {string} */ h) => N(at[h.toLowerCase()]) || 0, map = (/** @type {string} */ m) => new Map(listed(m).map(([k, h]) => /** @type {[number, string]} */ ([of(h), k])).filter(x => x[0]));
      return rules.read(q, { of: of(KIND), when: map('TaskMeasures'), does: map('TaskRulesSay'), by: await by(), spaces });
    }, { of: [] })).filter((/** @type {Rule} */ r) => !r.odd.length);      // (one with a line that means nothing here holds nowhere: what it would have replaced goes on)
    return all;
  }
  /** @param {any} space */
  function at(space) {
    const own = N(space) && all.some(r => r.spaces.length) ? [N(space), ...spaces.above(spaces.held(), N(space))] : [], groups = [...own.map(id => ({ from: id, its: all.filter(r => r.spaces.includes(id)) })), { from: 0, its: all.filter(r => !r.spaces.length) }];
    const of = (/** @type {string} */ what) => { for (const { from, its } of groups) { const some = its.filter(r => r.does.some(d => d.key === what)); if (some.length) return some.map(r => ({ ...r, from, on: /** @type {any} */ (r.does.find(d => d.key === what)).to !== 0 })); } return []; };
    return { of, says: (/** @type {string} */ what, /** @type {Record<string, number>} */ is = {}) => of(what).some(r => r.on && !!rules.holds(r, is, { every: true })), when: (/** @type {string} */ what) => of(what).filter(r => r.on).map(r => r.when.map(c => [c.key, c.op, c.n])) };
  }
  // the space somebody says the rules of, which they run
  async function ran(/** @type {any} */ me, /** @type {any} */ handle) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); await look();
    const p = await spaces.now(), t = spaces.find(p, String(handle || '').replace(/^@/, '')); if (!t || !spaces.stand(p, me.id).runs.has(t.id)) throw new pub.Refuse(Sx('SayOnlyWhoeverRunsASpaceSaysWhatItsTasksGoBy', "Only whoever runs {a space} says what its {tasks} go by"));
    return { p, t, up: at(spaces.above(p, t.id)[0] || 0) };
  }
  // the entities a rule is written with, by the handle each was born with
  async function wired() {
    const all = [KIND, 'tasks', ...[...listed('TaskMeasures'), ...listed('TaskRulesSay')].map(x => x[1])], at = await born.idsOf(q, all), by = new Map((await mench.entities(q, { id: Object.values(at).map(N) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u]));
    return (/** @type {string} */ h) => by.get(N(at[h.toLowerCase()])) || { handle: h, name: h };
  }
  /** @param {any} me @param {string} handle */
  async function page(me, handle) {
    const { p, t } = await ran(me, handle), is = await wired(), here = at(t.id);
    return { ok: true, space: { handle: t.handle, name: t.name }, rules: listed('TaskRulesSay').map(([key]) => ({ key, its: here.of(key) })).filter(x => x.its.length).map(({ key, its: [first, ...more] }) => ({ key, own: first.from === t.id || undefined, of: first.from && first.from !== t.id ? p.byId.get(first.from).name : undefined,
      its: [first, ...more].map(r => ({ tag: r.h, title: r.title, about: r.about, on: r.on, when: r.when.map(c => ({ name: is(MENUS.TaskMeasures[c.key]).name, op: c.op, n: c.n })) })) })) };
  }
  /** A rule said for one space is the one that held there, in its own words, with what was changed of it, so whoever reads it finds all of it there. Of the rules that say the same thing those of the nearest space alone count, so
      the others that say it are said with it @param {any} site @param {any} me @param {any} body */
  async function say(site, me, body) {
    const { t, up } = await ran(me, body.space), key = String(body.key || ''), own = at(t.id).of(key).filter(r => r.from === t.id), was = own.length ? own : up.of(key), i = N(body.i) || 0, is = await wired();
    if (body.own === false) { for (const r of own) await remove(site, me, r); await look(); return page(me, t.handle); }
    if (!was[i]) throw new pub.Say(Sx('SayThatRuleIsNotThereAnyMore', "That rule is not there any more")); const n = (/** @type {any} */ v, /** @type {number} */ old) => (/^\d{1,4}([.]\d)?$/.test(String(v ?? '')) ? N(v) : old);
    const text = (/** @type {Rule & { on: boolean }} */ r, /** @type {number} */ j) => { const on = j === i ? body.on !== false : r.on, said = (up.of(key)[j] || r).about;
      return [r.title, on ? Sx('SayIn045q', "In {}.", t.name) : Sx('SayNotIn9hy1', "Not in {}.", t.name), ...(said ? [said] : []), '', ...r.when.map((c, k) => '@' + is(MENUS.TaskMeasures[c.key]).handle + ' ' + c.op + ' ' + n(j === i && (body.numbers || [])[k], c.n)), '@' + is(MENUS.TaskRulesSay[key]).handle + (on ? '' : ' 0'), '@' + is(KIND).handle, '@' + is('tasks').handle, ';@' + t.handle].join('\n'); };
    await pub.publishTogether(pool, async (/** @type {any} */ write) => { for (const [j, r] of was.entries()) if (!own.length || j === i) await write({ site, me: { id: me.id }, text: text(r, j), closed: true, ...(own.length ? { edit: String(r.id) } : {}) }); });
    return page(me, t.handle);
  }
  return { look, at, page, say };
};
