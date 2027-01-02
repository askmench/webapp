// @ts-check
// App 3904406 on mench.com: Loops (@Loops). A loop that starts because something happened, and asks the AI models it names about that one thing.
// What Mench is, in full: https://mench.com/about
//
//   which     What can happen is Mench's list, @WhatAChangeSetsOff (apps/7931624.js), and a loop starts when one of them happens that it references by itself: "@WhenAGuestWrites". It needs no times beside it.
//   whose     What is kept to some starts a loop only where everybody who reads that loop may read it, since what is answered repeats what was told (readers.js, tells). What everybody may read starts it where it
//             concerns whoever wrote the loop: they did it, it names them or a project of theirs, or it answers something of theirs. A project, a person or a listing the loop names keeps it to what is of those. What
//             is no intent (a budget that is nearly spent) is told to a loop that nobody but those it is for can read. What an app brought in or changed (3904406.news.js) is kept, too, to the kinds of thing and the connections the loop names.
//   as whom   As every run: its writer, as they stand at that moment, on their own keys and within their own budgets.
//   once      One run for one thing. It asks the AI models the loop names, tells them exactly what happened (#SayWhatHappenedToALoop), and emails its writer alone what they answered, where the loop asks for that.
//             The connections it names and its other works wait for its times.
//   no other  What a loop's run writes sets nothing off (apps/7931624.test.js), so no loop starts another.
//   too many  More than so many in an hour, and the loop is paused and its writer told: resuming it is their yes.
//   a view    Written as the run begins, by what happened, with the intent it happened to (its intent_in). So what a server that stopped had begun is on Mench, and the next one takes it up (resume).
//
// This file is the deciding. 3904406.run.js says how Mench is read and how a run is made.
'use strict';
const STARTS = require('../numbers')({ hour: 'TimesALoopIsStartedInAnHour' });
const N = Number, low = (/** @type {any} */ v) => String(v ?? '').toLowerCase();

/** One thing that happened, as whoever says it hands it over (apps/7931624.js, after).
 *  intent, tag: the intent it happened to, by its number or by its hashtag; by: who did it; for: the members it is for, where it is theirs alone; stands: how it stands now, an entity by its number or the handle it was born with; says: its words, where no intent holds them
 *  from, kind: the connection it came through, and as which kind of thing; needs: what a loop has to name to be started by it, its 'kind' or 'some' of what it may be of; rows: the words of each of several things, with the entities it is about
 *  @typedef {{ intent?: number, tag?: string, by?: number, for?: number[], stands?: number | string, who?: number, says?: string, from?: number, kind?: number, needs?: string, rows?: { names: number[], says: string }[] }} Thing */
/** What happened, out of what was handed over; null where that says nothing a loop could be told
 *  @param {string} what @param {any} x @param {{ mayDo?: (act: string) => Promise<number[]>, runs?: (site: number) => number[], spent?: (row: any) => string, news?: (x: any) => Promise<Thing | null>, kindOf?: (born: string) => Promise<number> }} [more] @returns {Promise<Thing | null>} */
async function thingOf(what, x, { mayDo = async () => [], runs = () => [], spent = () => '', news = async () => null, kindOf = async () => 0 } = {}) {
  const me = N(x.me && x.me.id) || 0, d = x.done, is = low(what);
  if (d && N(d.id)) return { intent: N(d.id), by: me, stands: x.state || undefined };
  if (N(x.task)) return { intent: N(x.task), by: me };
  if (x.news) return news(x.news);
  if (x.heard) return N(x.heard.intent) ? { intent: N(x.heard.intent), ...(N(x.heard.conn) ? { from: N(x.heard.conn), kind: await kindOf(x.heard.born) } : {}) } : null;
  if (x.answer) return x.answer.answer ? { tag: String(x.answer.answer), for: [me] } : null;
  if (x.lead) return x.lead.intent ? { tag: String(x.lead.intent), for: [me] } : null;
  if (x.rows) return { for: [me], says: x.rows.map(spent).filter(Boolean).join('\n') };
  if (x.erasing || x.waits) { const e = x.erasing || x.waits, who = N(e.u ? e.u.id : e.id); return who ? { who, for: await mayDo('MayEraseEntities') } : null; }
  if (x.request) return { who: N(x.request.by && x.request.by.id), says: String((x.request.app || {}).name || ''), for: await mayDo('MayApproveConnectors') };
  if (x.built) return { says: String((x.built.app || {}).name || ''), for: (x.built.conns || []).map((/** @type {any} */ c) => N(c.creator || c.id)).filter(Boolean) };
  if (is === 'whensomebodycomesin') return me ? { who: me, for: runs(N(x.site && x.site.id)) } : null;
  return me && !x.what ? { for: [me] } : null;               // (a phone that is told says the same as the email beside it, which says what it is about)
}

/** events(): what can happen, Map(its birth → { id, handle, name }). naming(event): the loops that reference it by itself, those that are paused left out. readersOf(loop): who reads it, { open } or { who }. tells(them, intent): may all
    of them read it? about(intent): { open, by, names: [entities it names, or that what it answers names], answers: [who wrote what it answers] }. theirs(member): the projects they are in. narrows(loop): what it names that keeps it to some,
    { of: the projects, people and listings, kinds: the kinds of thing an app brings in, conns: the connections }. intentOf(tag). started(loop): how often it was started in the last hour. run(loop, event, thing, again), stop(loop, event, times): a run, and a loop that is paused. shut(loop, event): it was not run, since everybody reads the loop and not everybody may read that. begun(): what a server that stopped had begun
    @param {any} x */
module.exports = ({ error = () => {}, quiet = (/** @type {any} */ e) => String((e && e.message) || e).slice(0, 240), events, naming, readersOf, tells, about, theirs, narrows, intentOf, started, run, stop, shut = async () => {}, begun = async () => [], more = {} }) => {
  let busy = 0, runs = 0; /** @type {Map<number, Promise<any>>} */ const turns = new Map();
  const kept = (/** @type {number[]} */ list, /** @type {(number | undefined)[]} */ has) => !list.length || list.some(id => has.includes(id));
  // may this loop be started by it? Gives the thing as this loop is told it
  async function fits(loop, thing) {
    if (thing.for && !thing.for.includes(loop.creator)) return false;
    const its = thing.from ? await narrows(loop) : null, rows = its && thing.rows ? thing.rows.filter((/** @type {any} */ r) => kept(its.of, r.names)) : thing.rows; if (rows && !rows.length) return false;
    if (its && !(kept(its.conns, [thing.from]) && kept(its.kinds, [thing.kind]) && (!thing.needs || its.kinds.length || (thing.needs === 'some' && (its.conns.length || its.of.length))))) return false;
    const them = await readersOf(loop); if (!thing.intent) return !them.open && them.who.every((/** @type {number} */ w) => (thing.for || []).includes(w)) ? (rows ? { ...thing, says: rows.map((/** @type {any} */ r) => r.says).join('\n') } : thing) : them.open ? 'shut' : false;
    if (!(await tells(them, thing.intent))) return them.open && await tells({ who: [loop.creator] }, thing.intent) ? 'shut' : false;
    const is = await about(thing.intent), only = (its || await narrows(loop)).of; if (only.length && !only.some((/** @type {number} */ id) => is.names.includes(id) || is.by === id)) return false;
    if (!is.open || thing.for || only.length || [thing.by, is.by].includes(loop.creator) || is.answers.includes(loop.creator) || is.names.includes(loop.creator)) return thing;
    const own = await theirs(loop.creator); return is.names.some((/** @type {number} */ id) => own.has(id)) ? thing : false;
  }
  // one run after another for one loop, so that how many there were in an hour is known
  const inTurn = (loop, work) => { const p = (turns.get(loop.intent) || Promise.resolve()).then(work).catch(e => error('[loops] #' + loop.hashtag + ' was not run for what happened: ' + quiet(e))); turns.set(loop.intent, p); p.finally(() => { if (turns.get(loop.intent) === p) turns.delete(loop.intent); }); return p; };
  /** This loop is started by it, where it may be: true once it was run @param {any} loop @param {{ id: number, handle: string, name: string }} event @param {Thing & { says?: any }} thing */
  async function begin(loop, event, thing) {
    const may = await fits(loop, thing); if (!may) return false;
    await inTurn(loop, async () => { if (may === 'shut') return shut(loop, event); const times = await started(loop); if (times >= STARTS.hour) return stop(loop, event, times); runs++; await run(loop, event, may); }); return may !== 'shut';
  }
  /** Something happened: the loops it starts are run, and nobody waits for them @param {string} what @param {any} x */
  async function happened(what, x) {
    if (x && x.me && x.me.viaLoop) return 0;                    // no loop sets off another
    busy++;
    try {
      const event = (await events()).get(low(what)); if (!event) return 0;
      const loops = await naming(event); if (!loops.length) return 0;      // (as it is nearly always: one question)
      const thing = await thingOf(what, x, more); if (!thing) return 0; if (thing.tag) thing.intent = await intentOf(thing.tag); if (thing.tag && !thing.intent) return 0;
      let n = 0; for (const loop of loops) if (await begin(loop, event, thing)) n++; return n;
    } catch (e) { error('[loops] what @' + what + ' starts was not looked at: ' + quiet(e)); return 0; }
    finally { busy--; }
  }
  /** What a server before this one had begun and not ended is run once more: { loop, event, thing, view } of each */
  async function resume() { const list = await begun(); for (const b of list) await inTurn(b.loop, () => run(b.loop, b.event, b.thing, b.view)); return list.length; }
  return { happened, begin, resume, busy: () => busy > 0 || turns.size > 0, counts: () => ({ happened: runs }) };
};
Object.assign(module.exports, { thingOf });
