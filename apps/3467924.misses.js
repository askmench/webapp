// @ts-check
// Which AI models have stopped answering a member: the last two answers asked of one did not come, and nothing has come of it since. It is read from
// Mench as it stands, and nothing is written to say so: each answer that did not come is a link (@FailedAnswer), each that came is an intent its
// model wrote, and what puts a stop right is there too (a new key, a trial that was answered). Who asks:
//   the member     is told once, by the miss that made it two (Messages), and beside the connection until its key answers again, with whichever model: then the connection works (over; apps/3900164.aimodels.js, state).
//                  One miss alone is said there too, as long as it is the last thing that came of the key (lately)
//   a loop         leaves it out, asks another in its place where its writer lets one answer for another, and tries it again once a day (apps/3467924.js, wakeApps)
//   Auto, and what stands in for another   choose among the others while there are any (apps/3467924.js, candidates)
// What to do about each kind of trouble is the description of its entity under @AIAnswerTroubles.
'use strict';
const { live } = require('../numbers'), MISS = require('../numbers')({ row: 'MissedAnswersInARow', again: ['HoursBeforeALoopAsksAgain', 3600000], days: 'DaysMissedAnswersCount' });      // so many in a row, how long a loop leaves it alone, how far back is looked
const OF_KEY = new Set(['credit', 'key']);                 // what is wrong with the key is wrong for every model it answers with
const TROUBLES = new Set([...OF_KEY, 'busy', 'gone', 'empty', 'batch', 'error']);      // what is no trouble of its own: a limit or rule of the member's, a restart
const short = m => String(m || '').replace(/\s+/g, '');      // a model as a miss names it

/* What stopped (pure). rows: { id, app, model, why, at }, what did not come, and the trials ('trial') that did. came: { app, model, id }, the newest answer of each model.
   keys: Map(app → the interaction its key was written by).
   → [{ app, model ('' for every model of it), why, times, first (the miss that made it so), last, at (when it last failed) }], one for an app or for a model */
function stopped(rows, came = [], keys = new Map()) {
  const out = [], bad = rows.filter(r => TROUBLES.has(r.why)).sort((a, b) => b.id - a.id), good = [...came, ...rows.filter(r => r.why === 'trial')].map(r => ({ ...r, model: short(r.model) }));
  const fine = (app, model) => Math.max(keys.get(app) || 0, 0, ...good.filter(g => g.app === app && (!model || g.model === model)).map(g => g.id));
  const add = (app, model, all) => { const from = fine(app, model), run = all.filter(r => r.id > from); if (run.length < MISS.row) return;
    out.push({ app, model, why: run[0].why, times: run.length, first: run[run.length - MISS.row].id, last: run[0].id, at: new Date(run[0].at).getTime() }); };
  for (const app of new Set(bad.map(r => r.app))) {
    const here = bad.filter(r => r.app === app);
    add(app, '', here.filter(r => OF_KEY.has(r.why)));
    if (!out.some(x => x.app === app)) for (const model of new Set(here.map(r => short(r.model)))) if (model) add(app, model, here.filter(r => short(r.model) === model));
  }
  return out;
}
/* How the last answer of each app went, where it did not come: its newest trouble, unless a trial was answered or its key is a newer one since → Map(app → { why, at }).
   (Whether an answer has come since is for whoever asks to see, by its time) */
function lately(rows, keys = new Map()) {
  /** @type {Map<any, any>} */ const out = new Map();
  for (const r of rows.filter(r => r.why === 'trial' || TROUBLES.has(r.why)).sort((a, b) => b.id - a.id)) if (!out.has(r.app)) out.set(r.app, r.why === 'trial' || r.id < (keys.get(r.app) || 0) ? null : { why: r.why, at: new Date(r.at).getTime() });
  return new Map([...out].filter(([, x]) => x));
}
// from which interaction on an answer would show that none of them has stopped: the smallest of the misses that made two in a row. 0 where there are no two of anything
const since = rows => { const by = new Map(); for (const r of rows) if (TROUBLES.has(r.why)) for (const k of [r.app + ':' + short(r.model), ...(OF_KEY.has(r.why) ? [String(r.app)] : [])]) by.set(k, [...(by.get(k) || []), r.id]);
  const seconds = [...by.values()].filter(ids => ids.length >= MISS.row).map(ids => ids.sort((a, b) => b - a)[MISS.row - 1]); return seconds.length ? Math.min(...seconds) : 0; };
// the one of them that holds for this model of this app
const among = (list, app, model) => (list || []).find(x => x.app === Number(app) && (!x.model || x.model === short(model))) || null;
// whether its key has answered since, with whichever model. used: when it last did
const over = (x, used) => !!x && !!used && new Date(used).getTime() > x.at;
// whether a loop asks it all the same: a day has passed since it last failed
const dueAgain = (x, now = Date.now()) => !x || now - x.at >= MISS.again;

module.exports = live({ stopped, lately, since, among, over, dueAgain }, { get DAYS() { return MISS.days; }, get AGAIN() { return MISS.again; } });
