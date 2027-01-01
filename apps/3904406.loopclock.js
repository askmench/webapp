// App 3904406 on mench.com: Loops (@Loops). The clock of loops: which loops are owed a run this minute, and the making of
// each run once.
//
// "making sure a loop runs only once even if the service ever runs on more than one server", "running loops missed during
// a restart once the server is back", and "A loop cut off by a deployment isn't rerun. Fix that issue so that, when that
// happens, the loop can be rerun and detect that it's been cut off".
//
//   once      A run is claimed first (apps/6172865.claims.js): a lock in the database, on the one connection its server keeps for its
//             claims, held until the run has said how it ended. Another server that reaches for the same loop meanwhile
//             (the old and the new side by side at every deploy, or several if the service is scaled out) passes it over.
//   owed      Whether a loop is owed a run is read from Mench, not from what a server remembers: it is owed the
//             latest minute its schedule names since its last view, within the last day. So a run no server made (none
//             was running, or the one that began it stopped before it left a view) is made by the first server that
//             looks, once. Never a minute from before its intent was last written or before it was last set going again:
//             a schedule changed at three does not fire for nine that morning, and a loop that is resumed does not run
//             for what it skipped.
//   cut off   A run that begins when its time came leaves a view at once, under way, which its end replaces. A
//             loop whose newest view is still under way while nobody holds its claim was cut off: the server running it
//             stopped, as every deploy stops one. That is written in place of the unfinished view, and the run is made
//             again, at most CLOCK.again times for one minute: a run that stops its server every time is left for its next
//             time, and says so.
//   cut off late  A run past its first view had done what it asks: "asked @Claude; updating @GuestyCanada"
//             (only its connections were still being updated) or "asked @Claude; emailed 7 members: …" (its
//             email had gone out). It is not made again: the AI apps would answer twice and the email would go out
//             twice. Its view is closed with what it had done and what was not seen, and an update is taken up again
//             by Connectors itself (pms.resume).
//   not held  The runs a look finds are begun and not waited for: the next look comes twenty seconds later whatever a
//             run takes. The loops of one look run one after the other, as they always did; a loop that is in a round
//             is not looked at again until its run has ended.
//
// This file is the deciding, with nothing of the server in it: server.js says how Mench is read and written and how
// a run is made (loopRun), so the deciding can be tried without a server (apps/3904406.loopclock.test.js).
'use strict';
const Sx = require('../say');                                  // what a turn says it did: Background View shows it

const CLOCK = require('../numbers')({ catchup: ['HoursAMissedRunIsMadeUp', 60], again: 'TimesARunIsTakenUpAgain' });
const keyOf = intent => 'mench-loop-' + intent;                   // the name of a loop's claim
const at = minute => new Date(minute * 60000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const took = ms => (ms < 1000 ? Sx('SayMs502x', "{} ms", Math.max(0, Math.round(ms))) : ms < 90000 ? Sx('SayS4n1c', "{} s", (ms / 1000).toFixed(1)) : Sx('SayMin1ukc', "{} min", Math.round(ms / 60000)));      // how long a run took, said shortly

// now(): the time. log(line), error(line). claims: apps/6172865.claims.js. cron: apps/3904406.cron.js. loops: apps/3904406.js (how a view reads).
// open: for how many minutes a view that says "under way" may stand before it is a leftover. ready(): has the server
// started. stopping(): was it asked to stop. And how Mench is read and written:
//   loopsOf()            → [{ intent, hashtag, spec, creator, version }]: every loop with a schedule that reads
//   lastOf(intents)        → Map intent → { id, num, value, state }: its newest view that says how a run stands or ended
//   pausedOf(intents)      → Map or Set of the intents that are paused
//   floorOf(loop)        → the minute up to which the loop is owed nothing
//   cutsOf(loop, num)    → how many times the run of that minute was already found cut off
//   writeCut(loop, view, { state, value })  writes what became of an unfinished view, in its place
//   run(loop, minute, { done, rest })  makes the run, or what is left of one that was cut off (rest, as loops.restOf says it) → null (not made: another server had), or { open } (open: it goes on after
//                        this returns, and calls done() when it ends)
module.exports = ({ now = Date.now, log = () => {}, error = null, quiet = e => String((e && e.message) || e).slice(0, 240), claims, cron, loops, open: OPEN = 190,
  ready = () => true, stopping = () => false, loopsOf, lastOf, pausedOf = async () => new Map(), floorOf = async () => 0, cutsOf, writeCut, run }) => {
  const trouble = error || log;                               // a line of the log for what went wrong: read by whoever keeps the server, never shown on a page
  const runs = new Map();                                    // intent → { hashtag, found, began }: found owed by this server, and not ended. began: 0 while it waits its turn
  const state = { minute: 0, looked: 0, cut: 0, madeUp: 0, did: [] }, going = new Set();
  const said = () => state.did.splice(0).join('; ');
  // Every loop as this minute finds it → what the runs that ended since the last look came to, in words ('' when none did)
  async function due() {
    if (!ready()) return '';
    state.looked = now();                                    // said by Mench Tests: a loop runs when its minute comes, so this has to keep being asked
    const minute = Math.floor(now() / 60000);
    if (stopping() || minute === state.minute) return said();
    state.minute = minute;
    const all = (await loopsOf()).filter(l => l.spec), intents = all.map(l => l.intent);
    const [last, paused] = await Promise.all([lastOf(intents), Promise.resolve().then(() => pausedOf(intents)).catch(() => new Map())]);
    const list = [];
    for (const loop of all) {
      if (paused.has(loop.intent) || runs.has(loop.intent)) continue;
      const v = last.get(loop.intent), open = !!v && loops.read(v.value, v.state).state === 'open' && minute - v.num <= (typeof OPEN === 'function' ? OPEN() : OPEN);      // (an unfinished view older than a run can last is a leftover: its minute is long past)
      let owed = 0;
      try {
        if (!open) {
          owed = cron.last(loop.spec, minute, Math.max(minute - CLOCK.catchup, v ? v.num + 1 : 0));
          if (owed && owed < minute) { const floor = await floorOf(loop); if (owed <= floor) owed = cron.last(loop.spec, minute, floor + 1); }
          if (!owed) continue;
        }
      } catch (e) { trouble('[loops] #' + loop.hashtag + ': ' + quiet(e)); continue; }
      runs.set(loop.intent, { hashtag: loop.hashtag, found: now(), began: 0 });
      list.push({ loop, v, open, owed });
    }
    if (list.length) { const p = round(list, minute).catch(e => trouble('[loops] ' + quiet(e))).finally(() => going.delete(p)); going.add(p); }
    return said();
  }
  // The loops one look found owed a run, or under way with nobody at them: each in turn
  async function round(list, minute) {
    for (const { loop, v, open, owed: found } of list) {
      try {
        if (stopping()) continue;                            // the server was asked to stop: nothing is begun now, and the next server finds it owed
        const key = keyOf(loop.intent);
        if (!(await claims.take(key))) continue;             // it is being run now, here or on another server
        let keep = false, owed = found, again = 0, rest = null;
        try {
          const mine = runs.get(loop.intent); if (mine) mine.began = now();
          if (open) {
            // under way, and nobody has it. Looked at once more now that it is ours: its server may just have ended it
            const fresh = (await lastOf([loop.intent])).get(loop.intent);
            if (!fresh || fresh.id !== v.id) continue;
            // Past its first view: what the loop asks was asked (its connections were being updated when the server stopped, or its email had gone out). Asking again would have every AI answer twice and the
            // email go out twice, so that is not done again. What it was still updating is, and the run says how that ended: updating twice does no harm.
            rest = loops.isStarted(v) ? null : loops.restOf(v);
            const cut = Number(await cutsOf(loop, v.num)) || 0, left = cut >= CLOCK.again;
            if (!loops.isStarted(v) && (!rest || left)) {
              await writeCut(loop, v, loops.cutLate(v));
              state.cut++; state.did.push(Sx('SayClosedCutOffAfterItHadDoneItsPart0lcv', "closed #{}, cut off after it had done its part", loop.hashtag));
              log('[loops] #' + loop.hashtag + ': its run of ' + at(v.num) + ' was cut off after its first part was done, the server running it stopped: not run again (what it asks was asked)');
              continue;
            }
            // what became of the unfinished view is written in its place, as the view of a run whose time came is
            await writeCut(loop, v, left ? loops.leftCut(cut + 1) : rest ? loops.cutOn(rest) : loops.cutOff());
            state.cut++;
            log('[loops] #' + loop.hashtag + ': its run of ' + at(v.num) + ' was cut off, the server running it stopped' + (left ? ' (' + (cut + 1) + ' times for that minute): left until its next time' : rest ? ': what it was updating is updated again' : ': run again now'));
            if (left) { state.did.push(Sx('SayLeftAfterItWasCutOffTimes8kwp', "left #{} after it was cut off {} times", loop.hashtag, cut + 1)); continue; }
            owed = v.num; again = cut + 1;
          }
          const began = now(), r = await run(loop, owed, { done: () => { claims.free(key).catch(() => {}); }, rest });
          keep = !!(r && r.open);                              // it goes on (a connection being updated): the claim is its own to free when it ends
          if (!r) continue;
          // what the turn of @JobLoops that comes after says: which loop, and how long its run took (the turn itself only reports it)
          const long = took(now() - began), on = keep ? Sx('SayAndItGoesOn2web', ", and it goes on") : '';
          if (again) state.did.push(Sx('SayRanAgainAfterItWasCutOffIn9wt5', "ran #{} again after it was cut off in {}{}", loop.hashtag, long, on));
          else if (owed < minute) { state.did.push(Sx('SayMadeUpForIn8f0e', "made up #{} for {} in {}{}", loop.hashtag, at(owed), long, on)); state.madeUp++; log('[loops] #' + loop.hashtag + ' was owed its run of ' + at(owed) + ', which no server had made: made up now'); }
          else state.did.push(Sx('SayRanIn6uam', "ran #{} in {}{}", loop.hashtag, long, on));
        } finally { if (!keep) await claims.free(key).catch(() => {}); }
      } catch (e) { trouble('[loops] #' + loop.hashtag + ': ' + quiet(e)); }
      finally { runs.delete(loop.intent); }
    }
    if (state.did.length > 200) state.did.splice(0, state.did.length - 200);
  }
  return { due, looked: () => state.looked, counts: () => ({ cut: state.cut, madeUp: state.madeUp }),
    // the runs this server is making now, and the ones it found and has not begun: [{ intent, hashtag, found, began }]
    runs: () => [...runs.entries()].map(([intent, r]) => ({ intent: Number(intent), ...r })),
    idle: () => Promise.all([...going]) };                   // settles when every round begun so far has ended (a test waits for it)
};
require('../numbers').live(module.exports, { get CATCHUP() { return CLOCK.catchup; }, get AGAIN() { return CLOCK.again; }, keyOf, at });
