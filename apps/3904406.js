// @ts-check
// App 3904406 on mench.com: Loops (@Loops).
// Loop views: "Every time a loop runs, a view needs to be generated, with the creator of that view being whoever initiated
// the loop. It could be an app, an entity, or a human, but the point is: for every unique run of the loop, a view is generated.
// That view might have some metadata, or it might be just blank, meaning that the loop was just checked but nothing was
// added. If the view is not blank, it has a value, meaning that something was added. The value would hold the summary of what
// happened, so that we can go back in all the views and exactly see the views that found something or changed something
// within that loop."
//
// A view is the loop's intent on the list @LoopRun (listed.js: a List Intent, one of the @Views). Who wrote it is who started that run:
// the Loops app when its time came, the member who ran it by hand. Its number is the minute it ran in, its value what the run
// came to in words, and how it stands is the list itself, where it is one of those under @LoopViewKinds:
//
//   @LoopViewsFound     it added or changed what the words say
//   @LoopViewsPart      it did that, and could not do a part of its work, which the words say too: it asks for a look as one that was not done does
//   @LoopViewsTrouble   it could not do its work, and the words say why: a run that failed is never read as "nothing new"
//   @LoopViewsError     no run: something went wrong on the site, and stands with the loop that repairs it (apps/3904406.repair.js)
//   @LoopViewsUnderWay  a run while it goes: no words from the moment it begins, then what it has done so far while a
//                       connection is being updated. When it ends, the view is replaced by one of the others (a new link
//                       that replaces this one), so a run is one view
//   @LoopViewsCutOff    a run whose server stopped while it ran: written in place of its unfinished view, and the run
//                       is made again (so that minute has this view and the view of the run that was made again)
//   @LoopViewsWaits     a run of a loop that asks first (3904406.lines.js): the words say what it would do. Its writer's yes is a run
//                       by hand, whose view takes the place of this one
//   @LoopRun, no words  the run looked and found nothing to add or change
//
// On the oldest runs the first words of a view say how the run stood ("Not done: …", "Under way: …"): they name no state, and are
// read by those words still.
//
// This file is the words and the states, with nothing of the server in it: server.js runs the loops.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const W = require('./3904406.tiewords');

// how a run stands, each by the handle its entity was born with; and, for a Mench that does not hold one of them, for the turns of a job and for older runs, the words that said so
const { found, part, trouble, error, waits, open, cut } = require('./3904406.menus').LoopViewKinds, STATES = { found, part, trouble, error, waits, open, cut };
const NOT_DONE = 'Not done: ', UNDER_WAY = 'Under way: ', BY_HAND = 'run by hand: ', CUT = NOT_DONE + 'cut off';
// when a loop runs is five cron fields (3904406.cron.js); of one that Mench keeps for itself it is a number, how many seconds lie between two of its runs (6172865.kept.js)
const SECONDS = /^\d{1,7}$/;
const asWords = (state, value) => { const v = String(value == null ? '' : value); return state === 'trouble' ? NOT_DONE + v : state === 'open' ? UNDER_WAY + (v || 'started') : state === 'cut' ? CUT + ': ' + v : v || null; };
// A run that begins when its time came says so at once (a loop cut off by a deploy is known and run again): its view is
// under way, with no words, until its end replaces it. One that never ends, with nobody running it, was cut off. What is
// written in its place says a run was cut off and is made again, not how a run ended, so the minute is still owed its
// run. After being cut off too often the minute is left, said otherwise.
// Only a run still at its first view is made again: see cutLate for one that was cut off later.
const STARTED = { state: 'open', value: null };
const cutOff = () => ({ state: 'cut', value: Sx('SayTheServerStoppedWhileItWasRunningADeployOrAR8b2e', "the server stopped while it was running (a deploy or a restart). It is run again") });
const leftCut = n => ({ state: 'trouble', value: Sx('SayLeftAfterBeingCutOffTimesTheServerStoppedEac1xqr', "left after being cut off {} times: the server stopped each time it ran. It runs again at its next time", n) });
const isCut = v => read(v.value, v.state).cut === true;
const isStarted = v => { const r = read(v.value, v.state); return r.state === 'open' && (!r.said || r.said === 'started'); };      // still at its first view: nothing it does was seen to be done
const N = v => Number(v) || 0, at$ = hs => hs.map(h => '@' + h).join(' ');
const askedSaid = hs => Sx('SayAsked1kxs', "asked {}", at$(hs)), updating = who => Sx('SayUpdating7w2b', "updating {}", who);
// what a view says while its run goes on: what was done, and the connections still being updated
const underWay = (did, names = []) => [...did, ...(names.length ? [updating(at$(names))] : [])].join('; ');

// What one run came to. run: { asked: [handles of the AI apps that were asked],
//   synced: [{ handle, started, said, sent, told: { state, made, changed, intents, interactions, failed, bad: [kinds], error }, lost }],
//   scouted: { found: [words], trouble: [words] }, why: what kept the whole run from happening, stopped: a rule of its writer's kept it from every AI }
// → { value: null or the words, state: 'none' | 'found' | 'part' | 'trouble' | 'open', found: [...], trouble: [...] }
function outcome(run) {
  const asked = run.asked || [], synced = run.synced || [], scouted = run.scouted || null, found = [], trouble = [], open = [];
  if (asked.length) found.push(askedSaid(asked));
  if (run.why) trouble.push(String(run.why));
  for (const h of asked.held || []) if (h.stopped) trouble.push('@' + h.handle + ' ' + h.why);      // a model that has stopped answering is left out (apps/3467924.js, wakeApps)
  for (const s of synced) {
    const sent = !N(s.sent) ? '' : N(s.sent) === 1 ? Sx('Say1ChangeSent4qmb', "1 change sent") : Sx('SayChangesSent4j5h', "{} changes sent", N(s.sent));
    if (!s.started) { if (sent) found.push('@' + s.handle + ': ' + sent); trouble.push(s.said || Sx('SayWasNotUpdated2q04', "{} was not updated", '@' + s.handle)); continue; }
    if (!s.told) {
      if (sent) found.push('@' + s.handle + ': ' + sent);
      if (s.lost) trouble.push(Sx('SayDidNotSayHowItsUpdateEnded3uak', "{} did not say how its update ended", '@' + s.handle)); else open.push(s.handle);
      continue;
    }
    const t = s.told, bad = (t.bad || []).slice(0, 6);
    // what it wrote: records that are new or changed, messages brought in, changes sent out. What the entity no longer lists ("gone") is
    // counted on every run and written by none, so it is no change; interactions written with none of these counted are said as interactions
    const bits = [N(t.made) ? Sx('SayNew704c', "{} new", N(t.made)) : '', N(t.changed) ? Sx('SayChanged1gge', "{} changed", N(t.changed)) : '', !N(t.intents) ? '' : N(t.intents) === 1 ? Sx('Say1Message5257', "1 {message}") : Sx('SayMessages9zej', "{} {messages}", N(t.intents)), sent].filter(Boolean);
    if (!bits.length && N(t.interactions)) bits.push(N(t.interactions) === 1 ? Sx('Say1InteractionWritten5ptb', "1 {interaction} written") : Sx('SayInteractionsWritten9m1y', "{} {interactions} written", N(t.interactions)));
    if (bits.length) found.push('@' + s.handle + ': ' + bits.join(', '));
    if (t.state === 'done' && !N(t.failed) && !bad.length) continue;
    const who = '@' + s.handle, more = (N(t.failed) ? Sx('SayNotWritten9msp', ", {} not written", N(t.failed)) : '') + (bad.length ? Sx('SayNotFinished00if', ", not finished: {}", bad.join(', ')) : '') + (t.error ? ' (' + String(t.error).slice(0, 160) + ')' : '');
    trouble.push(t.state === 'done' ? Sx('SayWasUpdatedInPart9263', "{} was updated in part{}", who, more) : t.state === 'stopped' ? Sx('SayWasStopped7ap9', "{} was stopped{}", who, more) : Sx('SayFailed6vle', "{} failed{}", who, more));
  }
  if (scouted) { found.push(...(scouted.found || [])); trouble.push(...(scouted.trouble || [])); }
  for (const m of run.more || []) { found.push(...(m.found || [])); trouble.push(...(m.trouble || [])); }      // what a run did beyond its answers and connections (live ratings: server.js liveRatingsRun)
  // what the run itself sent or changed beyond its answers (an email to the intent's audience), and what it could not: each is said, so a view that did something is told from one that did nothing
  found.push(...(run.did || [])); trouble.push(...(run.undone || []));
  if (!asked.length && !synced.length && !scouted && !(run.more || []).length && !run.why && !(run.did || []).length && !(asked.held || []).some(h => h.stopped)) trouble.push(run.stopped ? Sx('SayNobodyWasAskedOneOfItsWritersOwnRulesKeepsTh4kuh', "nobody was asked: one of its writer's own rules keeps this {intent} from every {AI model}")
    : (asked.held || []).some(h => h.why) ? Sx('SayNobodyWasAsked5dro', "nobody was asked: {}", asked.held.find(h => h.why).why)      // (what it is that keeps the one it names from it, where that is known)
    : Sx('SayNobodyWasAskedNoAIModelThisIntentReferencesI9apf', "nobody was asked: no {AI model} this {intent} references is connected with its writer's key, and it names no {connection} of its writer"));
  const cut = s => s.length > 1500 ? s.slice(0, 1499) + '…' : s;
  if (open.length) return { state: 'open', found, trouble, value: cut(underWay(found, open)) };
  if (!found.length && !trouble.length) return { state: 'none', found, trouble, value: null };
  if (!found.length) return { state: 'trouble', found, trouble, value: cut(trouble.join('; ')) };
  return { state: trouble.length ? 'part' : 'found', found, trouble, value: cut(trouble.length ? Sx('SayNotDone0hfn', "{}. Not done: {}", found.join('; '), trouble.join('; ')) : found.join('; ')) };
}

// A view as it is read back: what it says and which of these it is, by the state it names (`state`: one of STATES, or '').
// One that names none is an older run, or a job's turn: it is read by its words. The oldest said everything in words, whatever came of it ("no new model at …", "@X updated: 0 new, 0 changed, …").
function read(value, state = '') {
  const all = String(value == null ? '' : value).trim(), hand = all.startsWith(BY_HAND), said = hand ? all.slice(BY_HAND.length).trim() : all;
  const as = (state, more) => ({ state, said, hand, ...more });
  if (state) return as(state === 'cut' ? 'trouble' : state, state === 'cut' ? { cut: true } : {});
  if (!said) return as('none');
  if (said.startsWith(CUT)) return as('trouble', { said: said.slice(NOT_DONE.length), cut: true });
  if (said.startsWith(NOT_DONE)) return as('trouble', { said: said.slice(NOT_DONE.length) });
  if (said.startsWith(UNDER_WAY)) return as('open', { said: said.slice(UNDER_WAY.length) });
  if (/^nobody was asked/.test(said) || /^new models were not looked for/.test(said)) return as('trouble');
  if (/^@\S+ was not updated: /.test(said)) return as('trouble', { old: true });                     // a connection that could not be started, with whatever else that run began
  if (/^(updating @\S+(; )?)+$/.test(said)) return as('none', { old: true });                      // the start of an update, whose end was a line of its own
  const m = /^@\S+ (updated|stopped|failed): (\d+) new, (\d+) changed(?:, (\d+) gone)?/.exec(said);
  if (m) return as(m[1] !== 'done' && m[1] !== 'updated' ? 'trouble' : N(m[2]) + N(m[3]) + N(m[4]) ? 'found' : 'none', { old: true });
  if (/^no new model/.test(said)) return as(/taken off its list|index: [1-9]\d* facts written/.test(said) ? 'found' : 'none', { old: true });
  return as('found');
}

// What a view says was not done: all of it where nothing was done, else what stands after what was. And the same words as they are compared: what differs from one run to the next is mostly a number
const notDone = v => { if (v.state !== 'part') return v.state === 'trouble' ? v.said : ''; const m = Sx('SayNotDone0hfn', "{}. Not done: {}", '\u0001', '\u0002'), mid = m.slice(m.indexOf('\u0001') + 1, m.indexOf('\u0002')), at = v.said.indexOf(mid); return at < 0 ? v.said : v.said.slice(at + mid.length); };
const alike = said => W.asked(said);
// How long a loop has not done the same part of its work, run after run, of its views, the newest first: { n: how many runs, since: the time of the first, why }, or null where its newest run did all of it
function undone(views) {
  const all = views.filter(v => v.state !== 'open' && !v.cut && !v.itself), why = all.length ? notDone(all[0]) : ''; if (!alike(why)) return null;
  const end = all.findIndex(v => alike(notDone(v)) !== alike(why)), n = end < 0 ? all.length : end; return { n, since: new Date(all[n - 1].at).getTime(), why };
}

// How the runs of several loops went, counted: rows of { intent, value, state, n: how many say just that }. One that was cut off and made again counts by the run that was made again → Map(intent → { runs, did, part, not, none })
const COUNTS = { found: 'did', part: 'part', trouble: 'not', none: 'none' };
function counted(intents, rows) {
  const out = new Map(intents.map(i => [Number(i), { runs: 0, did: 0, part: 0, not: 0, none: 0 }]));
  for (const r of rows) { const v = read(r.value, r.state), k = v.cut ? '' : COUNTS[v.state], t = out.get(Number(r.intent)); if (k && t) { t.runs += Number(r.n); t[k] += Number(r.n); } }
  return out;
}

// A run cut off after its first view. It had said what it had done so far: "asked @Claude; updating @GuestyCanada"
// (its connections were still being updated when the server stopped), or "asked @Claude; emailed 7 members: …"
// (the email had gone out and the run had not ended). It is not made again: the AI apps would answer twice and the email
// would go out twice. Its connections alone are updated once more (restOf), so that the run says how that ended, whatever restarts.
/** What is left of an unfinished view: what the run had done, and the connections it was still updating; null where it was updating none @returns {{ did: string, names: string[] } | null} */
function restOf(v) {
  // (the connections still being updated are the last thing an unfinished view names: "…; updating @A @B", see outcome)
  const parts = read(v.value, v.state).said.split('; '), tail = parts[parts.length - 1] || '', names = (/(@\S+(?: @\S+)*)$/.exec(tail) || [])[1] || '';
  return names && [updating(names), 'updating ' + names].includes(tail) ? { did: parts.slice(0, -1).join('; ').trim(), names: names.split(' ').map(h => h.slice(1)) } : null;
}
// what stands in place of the unfinished view while its connections are updated once more; and the first view of that
const cutOn = rest => ({ state: 'cut', value: Sx('SayTheServerStoppedDuringTheUpdateOfADeployOrAR3d9p', "the server stopped during the update of {} (a deploy or a restart). That update is begun again", at$(rest.names)) });
const goesOn = rest => ({ state: 'open', value: underWay(rest.did ? [rest.did] : [], rest.names) });
// What is written in its place where it does not go on: what the run had done, and what was not seen or not done.
function cutLate(v) {
  const rest = restOf(v), did = rest ? rest.did : read(v.value, v.state).said.trim();
  const lost = !rest ? Sx('SayTheServerStoppedBeforeThisRunHadEndedADeploy48hs', "the server stopped before this run had ended (a deploy or a restart). What it had done is not done a second time")
    : Sx('SayTheUpdateOfDidNotComeToItsEndTheServerStoppe3c5k', "the update of {} did not come to its end: the server stopped each time. The next run updates it again", at$(rest.names));
  const out = did ? Sx('SayNotDone0hfn', "{}. Not done: {}", did, lost) : lost;
  return { state: did ? 'part' : 'trouble', value: out.length > 1500 ? out.slice(0, 1499) + '…' : out };
}
// what a run that goes on says it has done so far: its view until its end replaces it (see cutLate)
const soFar = run => ({ state: 'open', value: underWay([...((run.asked || []).length ? [askedSaid(run.asked)] : []), ...(run.did || [])]) });

// Which references make a loop a loop of an app. The app's own entity does, and so does an entity that does the app's work
// inside a loop. @PaceReading reads the market for Pace Report, and @NewModels fills All Models. The loop that imports new models is not made to
// reference All Models itself, because in an intent that reference has a meaning of its own: it asks every model version.
// The server had added it for this bar, and 42 versions were answering every run on their member's keys. Handles are the
// ones the entities were born with.
const WORKS_FOR = { allmodels: ['NewModels'], pacereport: ['PaceReading'] };
/** @type {(app: string) => string[]} */
const about = app => [String(app), ...(WORKS_FOR[String(app).toLowerCase()] || [])];
/** the same the other way: the apps whose work these entities do, by the handles all of them were born with @type {(births: string[]) => string[]} */
const worksFor = births => { const of = new Set(births.map(b => b.toLowerCase())); return Object.keys(WORKS_FOR).filter(app => WORKS_FOR[app].some(b => of.has(b.toLowerCase()))); };

module.exports = { STATES, SECONDS, CUT, STARTED, asWords, cutOff, leftCut, cutLate, restOf, cutOn, goesOn, soFar, isCut, isStarted, outcome, read, counted, notDone, alike, undone, about, worksFor };
