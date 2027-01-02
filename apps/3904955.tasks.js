// @ts-check
// App 3904955 on mench.com: Mench Tests (@TestCases). What fails is a task. What Mench is, in full: https://mench.com/about
'use strict';
/* A case that fails for sure (3904955.watch.js) becomes a task: written by the site itself, for whoever may run the tests and for them alone, with what the case found.
   Each case has one task, however often it fails: a line of it references @TestCases, and says which case by the handle it goes by. The task is finished by itself once
   the case has passed for as long as all has to be well (@MinutesBeforeAllIsWell), and set to Pending again when the case fails anew. One that somebody cancelled is left
   as it is. When more fail at once than are told one by one (@FailuresThatAreToldAgain) that is one trouble, and one task. Where a loop repairs what goes wrong, it takes
   up a case before it becomes a task: only one that fails still is given to somebody (apps/3904406.repair.js, gaveUp). */
const mench = require('../interactions'), { MENTION } = require('../ids'), given = require('../given'), N = Number;
const Sx = require('../say');
const TELLS = require('../numbers')({ well: ['MinutesBeforeAllIsWell', 60000], many: 'FailuresThatAreToldAgain' });
const inert = (/** @type {any} */ v) => String(v || '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');      // what a case found is words: nothing in it is a reference

/** app(): @TestCases as Mench has it, { id, handle }. who(): the handles of whoever may run them. tasks: the app Tasks (3897375.js)
    gaveUp(handle): whether a case may become a task by now
    @param {{ q: Mench.Query, app: () => Promise<any>, who: () => Promise<string[]>, tasks: any, gaveUp?: (handle: string) => Promise<boolean>, log?: (line: string) => void, now?: () => number }} x */
module.exports = ({ q, app, who, tasks, gaveUp = async () => true, log = () => {}, now = Date.now }) => {
  const well = /** @type {Map<string, number>} */ (new Map());      // a case that has a task open → since when it has not failed
  /** After a look at them all, as `me`, the site itself. failing: every case that failed. sure: those that failed for sure, each with `since`, when it was first found failing
      @param {any} site @param {any} me @param {{ handle: string }[]} failing @param {{ handle: string, name: string, says: string, since: number, title?: string }[]} sure */
  async function after(site, me, failing, sure) {
    const at = await app(); if (!at) return;
    const had = new Map(), bad = new Set(failing.map(c => c.handle));
    for (const r of await mench.links(q, { with: { p: 'intent_in' }, entity_in: at.id, entity_type: MENTION, value: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': me.id }, 'l.value, p.id, p.hashtag', 'l.id')) had.set(r.value, { id: N(r.id), tag: r.hashtag });
    const states = had.size ? await tasks.states([...had.values()].map(t => t.id)) : new Map(), stand = (/** @type {any} */ t) => states.get(t.id) || { state: 'Cancelled', at: 0 };      // (one that is no task any more is left alone)
    if (sure.length > TELLS.many) { bad.add(at.handle); sure = [{ handle: at.handle, name: '', title: Sx('SayTestsFailAtOnce2336', "{} tests fail at once", sure.length), says: sure.map(c => c.name).join('; '), since: Math.min(...sure.map(c => c.since)) }]; }
    for (const c of sure) {
      const t = had.get(c.handle), s = t && stand(t);
      if (c.handle !== at.handle && !(await gaveUp(c.handle))) continue;
      if (!t) {
        const made = await tasks.create(site, me, { private: true, text: [c.title || Sx('SayGetThisTestToPassAgain3y7s', "Get this test to pass again: {}", inert(c.name)), '', inert(c.says), '', Sx('SayThisTaskIsFinishedByItselfOnceTheTestPassesA3hqb', "This {task} is finished by itself once the test passes again and has not failed for a while."), '', '@' + at.handle + ' ' + c.handle, ...(await who()).flatMap(h => [given.now.mark + h, ';@' + h])].join('\n') });      // (given to each of them, and kept to them)
        log('[testcases] @' + c.handle + ' fails: #' + made.hashtag + ' was written');
      } else if (s.state === 'Finished' && c.since > new Date(s.at).getTime()) await say(site, me, t, 'Pending', Sx('SayItFailsAgain5dg3', "It fails again: {}", inert(c.says)));
    }
    for (const [handle, t] of had) {
      if (bad.has(handle) || ['Finished', 'Cancelled'].includes(stand(t).state)) { well.delete(handle); continue; }
      if (!well.has(handle)) well.set(handle, now());
      else if (now() - N(well.get(handle)) >= TELLS.well) { well.delete(handle); await say(site, me, t, 'Finished', Sx('SayItPassesAgain56zm', "It passes again.")); }
    }
  }
  /** @param {any} site @param {any} me @param {any} t @param {string} state @param {string} text */
  async function say(site, me, t, state, text) { await tasks.settle({ ...me, site: site.id }, { task: t.tag, state, text }); log('[testcases] #' + t.tag + ' was set to ' + state); }
  return { after };
};
