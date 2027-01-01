// @ts-check
// App 3904406 on mench.com: Loops (@Loops). What starts a loop besides its times: something that happened.
// What Mench is, in full: https://mench.com/about
//
//   which     What can happen is an entity under @Loops, such as @WhenAReservationChanges, and under it stand the works that are done when it does
//             (@CheckoutCleaningSync). A loop that references one of those works does it then too, for what changed alone. A work moved from
//             under it on Mench is done at the loop's times and no more: no word decides, and no loop is written again.
//   what      What happened is read from Mench, whoever wrote it: a call from a PMS, a look at it, an import, a member. It is every thing of that
//             kind that an interaction written since the last look touched. What came since the look before this one waits for the next, so that a
//             booking its PMS tells of in several calls is taken whole.
//   from      A server that starts looks from the loop's newest view on, so that what changed while no server ran is taken up.
//   whole     What is not about one thing of its own, as the days off of somebody are about every cleaning of theirs (@WhenDaysOffChange), has these works done for all there is (`whole`).
//   free      The work alone is done. The AI models of a loop are asked about it only where the loop references what happened itself (@WhenAReservationChanges, 3904406.happens.js); its connections wait for its
//             times. And its times stay the net under it: what is missed here is found then.
//   once      As every run: under the loop's own claim (apps/6172865.claims.js). Where it is running at that moment, what changed is looked at again after.
//   a view    is left where something was done or could not be, written by what happened, and none where nothing had to be.
//
// This file is the deciding, with nothing of the server in it, as 3904406.loopclock.js is: 3904406.run.js says how Mench is read and how a work is done.
'use strict';
const Sx = require('../say');
const { keyOf } = /** @type {any} */ (require('./3904406.loopclock'));
const STARTS = require('../numbers')({ most: 'ChangesALoopFollowsOneByOne' });                                            // more things than this at once, as an import brings: the works are done whole, as at the loop's times

/** eventsOf(): what can happen, each { id, born, whole, works: [{ id, born }] }. tip(): the newest interaction. changed(event, from, to): the things of its kind touched after one interaction and up to
    another. loopsOf(), refsOf(intent), pausedOf(intents): the loops, what each references, which are paused. sinceOf(loop): the interaction a server that starts looks from.
    run(loop, event, works, ids): does them for these things, or for all (null) → what it came to, or nothing; it throws { again: true } where what it needs is still being read
    @param {any} x */
module.exports = ({ log = () => {}, error = null, quiet = e => String((e && e.message) || e).slice(0, 240), claims, ready = () => true, stopping = () => false, eventsOf, tip, changed, loopsOf, refsOf, pausedOf = async () => new Map(), sinceOf, run }) => {
  const trouble = error || log, state = { tip: 0, from: 0, did: [], runs: 0 };
  /** @type {Map<number, number>} */ const waits = new Map();      // a loop that could not be looked at → from where it still has to be
  /** @type {Promise<any> | null} */ let going = null;
  const said = () => state.did.splice(0).join('; ');
  async function round(to) {
    const events = await eventsOf(), from = state.from, first = !from; state.from = to;
    if (!events.length || (from === to && !waits.size)) return;
    const seen = new Map(), what = async (e, since) => { const k = e.id + ' ' + since; if (!seen.has(k)) seen.set(k, since < to ? await changed(e, since, to) : []); return seen.get(k); };
    if (!first && !waits.size) { let any = false; for (const e of events) if ((await what(e, from)).length) any = true; if (!any) return; }      // as it is nearly always: one question, and no loop is looked for
    const loops = await loopsOf(), paused = await pausedOf(loops.map(l => l.intent)), here = new Set(loops.map(l => l.intent));
    for (const id of [...waits.keys()]) if (!here.has(id)) waits.delete(id);
    for (const loop of loops) {
      const since = waits.get(loop.intent) || (first ? await sinceOf(loop) : from); waits.delete(loop.intent);
      if (paused.has(loop.intent) || stopping()) continue;
      const refs = await refsOf(loop.intent);
      for (const e of events) {
        const works = e.works.filter(w => refs.includes(w.id)), named = refs.includes(Number(e.id)), ids = works.length || named ? await what(e, since) : []; if (!ids.length) continue;      // named: it asks its AI models about it (3904406.happens.js)
        const key = keyOf(loop.intent); if (!(await claims.take(key))) { waits.set(loop.intent, since); continue; }
        try { const did = await run(loop, e, works, e.whole || ids.length > STARTS.most ? null : ids, named); if (did) { state.runs++; state.did.push(Sx('SayRanForChanged43kv', "ran #{} for {} changed: {}", loop.hashtag, ids.length, did)); } }
        catch (x) { if (x && x.again) waits.set(loop.intent, since); else trouble('[loops] #' + loop.hashtag + ' was not run for what changed: ' + quiet(x)); }
        finally { await claims.free(key).catch(() => {}); }
      }
    }
  }
  /** One look, every time the loops are looked at: begun and not waited for → what the last one came to, in words */
  async function look() {
    if (!ready() || stopping() || going) return said();
    const to = state.tip; state.tip = await tip(); if (!to) return said();
    const before = state.from;
    going = round(to).catch(e => { state.from = before; trouble('[loops] what happened was not looked at: ' + quiet(e)); }).finally(() => { going = null; });
    return said();
  }
  return { look, busy: () => !!going, idle: () => going || Promise.resolve(), counts: () => ({ started: state.runs }) };
};
require('../numbers').live(module.exports, { get MOST() { return STARTS.most; } });
