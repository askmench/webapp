// App 6172865 on mench.com: Background View (@BackgroundView). Background jobs: "Enable logs for background jobs and perhaps
// create another app called Background View that allows visibility into background jobs for centralized monitoring and
// management."
//
// What the server does by itself, with no page behind it, was a handful of timers set where each was first needed: loops
// looked at every twenty seconds, AI batches and agents' tasks every minute, Genie's invoices every hour. Each said
// something in the log or nothing, and nothing said whether one had stopped. They are kept here now, in one place:
//
//   a job        one thing the server does again and again. It is an entity on the ledger, placed under @BackgroundJobs in
//                the order they are shown: its name, picture and description are read from there, so each can be renamed
//                or reworded on the ledger. What it does is a function of the server's
//   its pace     how often it has its turn: the seconds that stand on the link which places it there. Change the number and every server
//                follows within a minute. A job with no number waits
//   a turn       each time a job's time comes. It did something (and says what), had nothing to do, failed (and says
//                why), was passed over because its last turn was still going, was paused, or was another server's:
//                a job that must be one server's at a time claims its turn first (claims.js)
//   the log      every turn that did something or failed is a line of the server's log, with how long it took; a turn that
//                had nothing to do is counted and not said, and once in ten minutes one line says how every job stands.
//                The last turns of each job since this server started are kept in memory for Background View
//   on the ledger  a turn worth going back to (a failure, the first turn that works again, one run by hand, and what a job
//                asks to be kept) is written as a view of the job: a link of the hidden type @JobRun, written by who
//                started it (Background View when its time came, the member who ran it by hand), its value what the turn
//                came to, read as a loop's view is (apps/3904406.js). So what went wrong last night is there after ten restarts
//   paused       a link of the hidden type @JobPaused at the job, written by the administrator who paused it and voided
//                to set it going again. Every server reads it, so a job is paused everywhere at once
//
// This file is the keeping of them, with nothing of the server in it: server.js says what each job does.
'use strict';
const Sx = require('../say');                                  // what a turn that is kept says: Background View shows it

// What Background View reads of the ledger, by the handles they were born with: the app and the list of its jobs, the two
// hidden types of link it writes, and its three buttons. A job is found by the key it was added with (server.js)
const APP = 'BackgroundView', NAMES = [APP, 'BackgroundJobs', 'JobRun', 'JobPaused', 'RunJobNow', 'PauseJob', 'ResumeJob'];
const CLAIM = 'mench-job-';
const PACES = require('../numbers')({ long: ['MinutesBeforeAJobIsStuck', 60000] });
// the shortest and the longest a job waits for its turn, whatever the ledger says; from when on it has its turn seldom; how soon its first comes then; how long a turn is before it is called stuck
const LEAST = 2000, LONGEST = 30 * 86400000, SELDOM = 600000, SOON = 240000;

const quiet = e => ((e && e.name && e.name !== 'Error' ? e.name + ': ' : '') + String((e && e.message) || e)).replace(/\S+@\S+/g, '[address]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]').slice(0, 240);
const span = ms => ms < 1000 ? ms + ' ms' : ms < 60000 ? (ms / 1000).toFixed(1) + ' s' : Math.round(ms / 60000) + ' min';
const every = ms => ms < 60000 ? Math.round(ms / 1000) + ' s' : ms < 3600000 ? Math.round(ms / 60000) + ' min' : Math.round(ms / 360000) / 10 + ' h';

// now(): the time. log(line). claims: claims.js, for the jobs that are one server's at a time. as(app, work): runs work as
// the doing of an app (applayer). paused(): the jobs paused on the ledger, as a Map or a Set of their keys. record(job,
// entry): keeps a turn on the ledger. pace(): how often each job has its turn, as the ledger has it, a Map of key → milliseconds.
// keep: how many turns of each job are kept in memory.
module.exports = ({ now = Date.now, log = () => {}, claims = null, as = (app, work) => work(), paused = async () => new Set(), record = async () => {}, pace = null, keep = 40, beat = 600000 } = {}) => {
  const jobs = new Map();
  let begun = 0, heart = null, clock = null;                 // when the timers were started
  // key: the handle its entity was born with. every: milliseconds between turns, where the ledger is not asked (a test). app: the
  // app its work is the doing of. single: one server at a time. fixed: it is not paused from here. once: it has no turns of its own.
  // run({ by }): its work → what it did, as words ('' or nothing: it had nothing to do), or { said, keep: true } to have the turn
  // kept on the ledger. reads(): for a job another module keeps → { every, turned, busy, said, trouble }, and paced(ms), told its pace.
  function add(spec) {
    if (!spec || !spec.key || jobs.has(spec.key)) throw new Error('a job needs a key of its own');
    const j = { ...spec, wanted: false, log: [], turns: 0, did: 0, none: 0, failed: 0, row: 0, passed: 0, elsewhere: 0, busy: false, since: 0, turned: 0, last: null, lastDid: null, lastFail: null, timer: null, lull: { turns: 0, did: 0, failed: 0 } };
    jobs.set(j.key, j); return j;
  }
  // a turn as it is kept: turns that had nothing to do (or were paused), one after the other, are one line with their number
  function note(j, e) {
    const top = j.log[0];
    if ((e.state === 'none' || e.state === 'paused') && top && top.state === e.state && !e.by && !top.by) { top.n = (top.n || 1) + 1; top.at = e.at; top.ms = Math.max(top.ms, e.ms); }
    else { j.log.unshift(e); if (j.log.length > keep) j.log.length = keep; }
    j.last = e;
    return e;
  }
  // One turn of a job. by: the member who runs it by hand ({ id, handle }), or nothing when its time came.
  async function turn(j, by) {
    const t = now();
    j.turned = t;
    if (j.busy) { j.passed++; return { state: 'busy', at: t, ms: 0, said: '' }; }      // its last turn is still going: this one is passed over
    j.busy = true; j.since = t;
    let claimed = false;
    try {
      if (!by && !j.fixed) { const p = await paused().catch(() => null); if (p && p.has(j.key)) return note(j, { at: t, ms: 0, state: 'paused', said: '' }); }
      if (j.single && claims) {
        claimed = await claims.take(CLAIM + j.key);
        if (!claimed) { j.elsewhere++; j.elsewhereAt = t; return { state: 'elsewhere', at: t, ms: 0, said: '' }; }      // another server is at it now
      }
      j.turns++; j.lull.turns++;
      let e;
      try {
        const r = await as(j.app, () => j.run({ by: by || null }));
        const said = typeof r === 'string' ? r : r && typeof r.said === 'string' ? r.said : '';
        e = { at: t, ms: now() - t, state: said ? 'did' : 'none', said: said.slice(0, 600), by: by ? by.handle : null, keep: !!(r && r.keep) };
      } catch (err) { e = { at: t, ms: now() - t, state: 'failed', said: quiet(err), by: by ? by.handle : null }; }
      const mended = e.state !== 'failed' && j.row > 0 ? j.row : 0;      // the first turn that works after some that failed
      if (e.state === 'failed') { j.failed++; j.row++; j.lull.failed++; j.lastFail = e;
        if (j.row === 1 || j.row % 10 === 0) log('[jobs] ' + j.key + ' failed' + (j.row > 1 ? ' ' + j.row + ' times in a row' : '') + ' after ' + span(e.ms) + ': ' + e.said); }
      else { j.row = 0;
        if (e.state === 'did') { j.did++; j.lull.did++; j.lastDid = e; log('[jobs] ' + j.key + (by ? ', run by hand by @' + by.handle : '') + ': ' + e.said + ' (' + span(e.ms) + ')'); }
        else { j.none++; if (by || e.ms > 10000) log('[jobs] ' + j.key + (by ? ', run by hand by @' + by.handle + ',' : '') + ' had nothing to do' + (e.ms > 10000 ? ', and took ' + span(e.ms) + ' to find out' : '')); }
        if (mended) log('[jobs] ' + j.key + ' works again, after ' + mended + (mended === 1 ? ' turn' : ' turns') + ' that failed'); }
      note(j, e);
      // kept on the ledger: a failure (the first of a row), the turn that works again, one run by hand, and what the job asks to be kept
      if ((e.state === 'failed' && j.row === 1) || mended || by || e.keep) {
        const kept = mended && e.state === 'none' ? { ...e, said: mended === 1 ? Sx('SayWorksAgainAfter1TurnThatFailed1vmr', "works again, after 1 turn that failed") : Sx('SayWorksAgainAfterTurnsThatFailed33xt', "works again, after {} turns that failed", mended) } : e;
        await Promise.resolve(record(j, kept, by || null)).catch(err => log('[jobs] a turn of ' + j.key + ' was not kept on the ledger: ' + quiet(err)));
      }
      return e;
    } catch (err) {                                           // the claim could not be asked for, or the ledger could not be read: nothing was begun
      log('[jobs] ' + j.key + ' was not begun: ' + quiet(err));
      return { state: 'unbegun', at: t, ms: 0, said: quiet(err) };
    } finally {
      j.busy = false;
      if (claimed) await claims.free(CLAIM + j.key).catch(() => {});
    }
  }
  // how every job stands, said once in ten minutes: the log's steady word that they are alive
  function pulse() {
    const said = [], late = [];
    for (const j of jobs.values()) {
      if (j.reads) continue;
      const l = j.lull; if (l.turns) said.push(j.key + ' ' + l.turns + (l.did ? ' (' + l.did + ' did something)' : '') + (l.failed ? ' (' + l.failed + ' failed)' : ''));
      j.lull = { turns: 0, did: 0, failed: 0 };
      const s = stand(j); if (s === 'late' || s === 'stuck' || s === 'failing') late.push(j.key + ' is ' + s);
    }
    log('[jobs] turns in the last ' + every(beat) + ': ' + (said.join(', ') || 'none') + (late.length ? '. ' + late.join(', ') : ''));
  }
  // Every job with a time of its own is set going, once. only: the keys of the jobs to set going now (the ones a server
  // needs before the rest of its start is done); without it, every job that is not going yet. Its first turn comes after one
  // interval; a job that has its turn seldom has the first within minutes of the start.
  function going(j) {
    if (j.timer) clearInterval(j.timer); if (j.soon) clearTimeout(j.soon); j.timer = j.soon = null; if (!(j.every > 0) || !j.run) return;
    const go = () => { turn(j, null).catch(e => log('[jobs] ' + j.key + ': ' + quiet(e))); }, first = j.every >= SELDOM ? Math.min(j.every / 5, SOON) : j.every;
    j.begun = now(); j.timer = setInterval(go, j.every); if (j.timer.unref) j.timer.unref();
    if (first < j.every && !j.turned) { j.soon = setTimeout(go, first); if (j.soon.unref) j.soon.unref(); j.firstAt = j.begun + first; }
  }
  function start(only) {
    if (!begun) begun = now();
    for (const j of jobs.values()) if (j.run && !j.once && !j.wanted && (!only || only.includes(j.key))) { j.wanted = true; going(j); }
    if (!only && beat > 0 && !heart) { heart = setInterval(() => { try { pulse(); } catch (e) { log('[jobs] ' + quiet(e)); } }, beat); if (heart.unref) heart.unref(); }
    if (pace && !clock) { clock = setInterval(() => { paced().catch(() => {}); }, 60000); if (clock.unref) clock.unref(); }
  }
  // How often each has its turn, asked of the ledger: at the start, and once a minute. A job whose number changed has its timer set again.
  async function paced() {
    const p = pace && await pace().catch(() => null); if (!p) return;
    for (const j of jobs.values()) {
      const ms = p.get(j.key) || 0, every$ = ms > 0 ? Math.min(Math.max(ms, LEAST), LONGEST) : 0;
      if (j.reads) { if (j.paced && every$) j.paced(every$); continue; }
      if (!j.run || j.once || every$ === (j.every || 0)) continue;
      const had = j.every; j.every = every$; if (j.wanted) going(j);
      if (had) log('[jobs] ' + j.key + (every$ ? ' has its turn every ' + every(every$) + ' from now on, in place of every ' + every(had) : ' has no pace on the ledger, and waits'));
    }
  }
  function stop() { for (const j of jobs.values()) { if (j.timer) clearInterval(j.timer); if (j.soon) clearTimeout(j.soon); j.timer = j.soon = null; j.wanted = false; j.begun = 0; } if (heart) clearInterval(heart); if (clock) clearInterval(clock); heart = clock = null; begun = 0; }
  // 'paused' is said by the caller, who reads the ledger. Otherwise: stuck (a turn has gone on far too long), failing (its
  // last three turns failed), waiting (it has not been set going yet: the server is still starting), late (its time came
  // and it was not looked at), running, or ok.
  function stand(j) {
    const t = now();
    if (j.busy && t - j.since > Math.max(PACES.long, (j.every || 0) * 2)) return 'stuck';
    if (j.row >= 3) return 'failing';
    if (j.run && !j.once && !j.timer) return 'waiting';
    if (j.every > 0 && j.run && t - (j.turned || j.firstAt || j.begun) > j.every * 2 + 60000) return 'late';
    return j.busy ? 'running' : 'ok';
  }
  const view = e => e ? { at: new Date(e.at).toISOString(), ms: e.ms, state: e.state, said: e.said || '', by: e.by || undefined, n: e.n || undefined } : null;
  // Every job as it stands now. A job another module keeps is asked how it stands.
  async function list() {
    const t = now(), out = [];
    for (const j of jobs.values()) {
      if (j.reads) {
        const r = await Promise.resolve().then(() => j.reads()).catch(e => ({ trouble: quiet(e) }));
        const due = r.every > 0 && r.turned > 0 && t - r.turned > r.every * 2 + 60000;
        out.push({ key: j.key, kept: j.kept || '', every: r.every || 0, state: r.trouble ? 'failing' : due ? 'late' : r.busy ? 'running' : 'ok', busy: !!r.busy, can: { run: false, pause: false },
          last: r.turned ? { at: new Date(r.turned).toISOString(), ms: 0, state: r.trouble ? 'failed' : r.said ? 'did' : 'none', said: r.trouble || r.said || '' } : null,
          next: r.every > 0 && r.turned ? new Date(r.turned + r.every).toISOString() : null, counts: null, log: [] });
        continue;
      }
      const timed = !!j.run && !j.once;
      out.push({ key: j.key, every: j.every || 0, single: !!j.single, state: stand(j), busy: j.busy, since: j.busy ? new Date(j.since).toISOString() : undefined,
        can: { run: !!j.run && !j.once, pause: timed && !j.fixed }, last: view(j.last), lastDid: view(j.lastDid), lastFail: view(j.lastFail),
        next: timed && j.timer ? new Date((j.turned || j.firstAt || j.begun) + (j.turned ? j.every : j.firstAt ? 0 : j.every)).toISOString() : null,
        counts: { turns: j.turns, did: j.did, none: j.none, failed: j.failed, row: j.row, passed: j.passed, elsewhere: j.elsewhere }, log: j.log.map(view) });
    }
    return out;
  }
  // A job run once now by a member. It goes whatever its times say, and though it is paused.
  async function run(key, by) {
    const j = jobs.get(key);
    if (!j || !j.run || j.once) return null;
    return view(await turn(j, by || { id: 0, handle: '' })) || null;
  }
  // a turn that is not a timer's: something that happens once (a server's start) is said and kept as a turn of its job
  async function said(key, words, { failed = false, ms = 0, keep: hold = true } = {}) {
    const j = jobs.get(key); if (!j) return null;
    const e = { at: now(), ms, state: failed ? 'failed' : 'did', said: String(words || '').slice(0, 600), by: null };
    j.turns++; if (failed) { j.failed++; j.lastFail = e; } else { j.did++; j.lastDid = e; }
    note(j, e); log('[jobs] ' + j.key + ': ' + e.said + (ms ? ' (' + span(ms) + ')' : ''));
    if (hold) await Promise.resolve(record(j, e, null)).catch(err => log('[jobs] a turn of ' + j.key + ' was not kept on the ledger: ' + quiet(err)));
    return e;
  }
  return { add, start, stop, paced, run, said, list, turn: (key, by) => turn(jobs.get(key), by || null), keys: () => [...jobs.keys()], begun: () => begun };
};
Object.assign(module.exports, { APP, NAMES, CLAIM, quiet, span, every });
