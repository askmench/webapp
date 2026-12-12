// Loop views (Shervin, 11 December 2026, 5:00 pm): "Every time a loop runs, a view needs to be generated, with the creator
// of that view being whoever initiated the loop. It could be an app, a user, or a human, but the point is: for every
// unique run of the loop, a view is generated. That view might have some metadata, or it might be just blank, meaning
// that the loop was just checked but nothing was added. If the view is not blank, it has a value, meaning that something
// was added. The value would hold the summary of what happened, so that we can go back in all the views and exactly see
// the views that found something or changed something within that loop."
//
// A view is a link of the type @LoopRun, one of the @Views, at the loop's post. Who wrote it is who started that run:
// the Loops app when its time came, the member who ran it by hand. Its number is the minute it ran in. Its value:
//
//   nothing           the run looked and found nothing to add or change
//   words             what it added or changed
//   "Not done: …"     the run could not do its work, and why: a run that failed is never read as "nothing new"
//   "Under way: …"    a run that takes time (a connection being updated), while it goes. When it ends, the view is
//                     replaced by one of the three above (a new link that voids this one), so a run is one view
//
// This file is the words and the reading of them, with nothing of the server in it: server.js runs the loops.
'use strict';

const NOT_DONE = 'Not done: ', UNDER_WAY = 'Under way: ', BY_HAND = 'run by hand: ';
const N = v => Number(v) || 0, many = (n, one, more) => n + ' ' + (n === 1 ? one : more);

// What one run came to. run: { asked: [handles of the AI apps that were asked],
//   synced: [{ handle, started, said, sent, told: { state, made, changed, posts, chains, failed, bad: [kinds], error }, lost }],
//   scouted: { found: [words], trouble: [words] }, why: what kept the whole run from happening, stopped: a rule of its writer's kept it from every AI }
// → { value: null or the words, state: 'none' | 'found' | 'trouble' | 'open', found: [...], trouble: [...] }
function outcome(run) {
  const asked = run.asked || [], synced = run.synced || [], scouted = run.scouted || null, found = [], trouble = [], open = [];
  if (asked.length) found.push('asked ' + asked.map(h => '@' + h).join(' '));
  if (run.why) trouble.push(String(run.why));
  for (const s of synced) {
    const sent = N(s.sent) ? many(N(s.sent), 'change', 'changes') + ' sent' : '';
    if (!s.started) { if (sent) found.push('@' + s.handle + ': ' + sent); trouble.push(s.said || '@' + s.handle + ' was not updated'); continue; }
    if (!s.told) {
      if (sent) found.push('@' + s.handle + ': ' + sent);
      if (s.lost) trouble.push('@' + s.handle + ' did not say how its update ended'); else open.push('@' + s.handle);
      continue;
    }
    const t = s.told, bad = (t.bad || []).slice(0, 6);
    // what it wrote: records that are new or changed, messages brought in, changes sent out. What the source no longer lists ("gone") is
    // counted on every run and written by none, so it is no change; chains written with none of these counted are said as chains
    const bits = [N(t.made) ? N(t.made) + ' new' : '', N(t.changed) ? N(t.changed) + ' changed' : '', N(t.posts) ? many(N(t.posts), 'message', 'messages') : '', sent].filter(Boolean);
    if (!bits.length && N(t.chains)) bits.push(many(N(t.chains), 'chain', 'chains') + ' written');
    if (bits.length) found.push('@' + s.handle + ': ' + bits.join(', '));
    if (t.state !== 'done' || N(t.failed) || bad.length) trouble.push('@' + s.handle + ' ' + (t.state === 'done' ? 'was updated in part' : t.state === 'stopped' ? 'was stopped' : 'failed')
      + (N(t.failed) ? ', ' + N(t.failed) + ' not written' : '') + (bad.length ? ', not finished: ' + bad.join(', ') : '') + (t.error ? ' (' + String(t.error).slice(0, 160) + ')' : ''));
  }
  if (scouted) { found.push(...(scouted.found || [])); trouble.push(...(scouted.trouble || [])); }
  // what the run itself sent or changed beyond its answers (an email to the post's audience), and what it could not: each is said, so a view that did something is told from one that did nothing
  found.push(...(run.did || [])); trouble.push(...(run.undone || []));
  if (!asked.length && !synced.length && !scouted && !run.why && !(run.did || []).length) trouble.push(run.stopped ? 'nobody was asked: one of its writer\'s own rules keeps this post from every AI'
    : 'nobody was asked: no AI app this post references is connected with its writer\'s key, and it names no connection of its writer');
  const cut = s => s.length > 1500 ? s.slice(0, 1499) + '…' : s;
  if (open.length) return { state: 'open', found, trouble, value: cut(UNDER_WAY + [...found, 'updating ' + open.join(' ')].join('; ')) };
  if (!found.length && !trouble.length) return { state: 'none', found, trouble, value: null };
  if (!found.length) return { state: 'trouble', found, trouble, value: cut(NOT_DONE + trouble.join('; ')) };
  return { state: 'found', found, trouble, value: cut(found.join('; ') + (trouble.length ? '. ' + NOT_DONE + trouble.join('; ') : '')) };
}

// A view as it is read back: what it says and which of the four it is. Runs written before 11 December said everything
// in words, whatever came of it ("no new model at …", "@X updated: 0 new, 0 changed, …"); they are read by those words.
function read(value) {
  const all = String(value == null ? '' : value).trim(), hand = all.startsWith(BY_HAND), said = hand ? all.slice(BY_HAND.length).trim() : all;
  const as = (state, more) => ({ state, said, hand, ...more });
  if (!said) return as('none');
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

// How many of a loop's views found or changed something, and how many could not do their work, among the values of its
// views that say anything (a blank view is counted by the database)
function tally(values) {
  const out = { found: 0, trouble: 0, open: 0, none: 0 };
  for (const v of values) out[read(v).state]++;
  return out;
}

module.exports = { NOT_DONE, UNDER_WAY, BY_HAND, outcome, read, tally };
