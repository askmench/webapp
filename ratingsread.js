// Ratings read for what lies behind them, and what the team can do about it (Shervin, 11 December 2026, 6:09 pm; the
// words and the checking are ratings.js, the ratings themselves portfolio.js).
//
// A run reads every rating of its member that is not read yet, the latest first:
//   a rating with no words   is not sent to an AI. A 10 has nothing to read; one below 10 is mapped to "No reason given"
//                            and gets the one task there is, to ask the guest.
//   a rating with words      is read by an AI app its member connected, on their own key, eight at a time (ai.converse:
//                            their budgets, their guardrails and their rests hold). Mench pays for none of it.
// What a reading comes to, on the ledger:
//   a reason                 a link of the hidden type @RatingReason from the rating's post to a pattern (a user under
//                            @RatingPatterns), written by the member: 1 praised, -1 lacking, and why as a private value.
//                            A rating is read once it has one, so a run that stops goes on from where it was.
//   a suggested task         a post written by the Ratings app that answers the rating (+#), references @RatingTask and
//                            its pattern, names the rating's property, reservation and guest, and is limited to the
//                            rating's connection, as the rating is. It is not a task until a member makes it one: that
//                            adds @todo and gives it to them. One set aside carries a link of the hidden type
//                            @RatingTaskDismissed, voided to bring it back.
//   what it took             a post of the model that read them, private to the member: how many ratings it read and
//                            the tokens and cost, as every AI answer says its own. So a budget counts it.
// Nothing a guest wrote is logged.
'use strict';
const Sx = require('./say');
const RT = require('./ratings');
const born = require('./born');

module.exports = ({ pool, q, pub, ai, portfolio, log = () => {}, moved = () => {} }) => {
  const { Say } = pub, N = Number, VOID = 44395, NOTE_EVERY = 20, AT_ONCE = 3;
  const runs = new Map();                                    // member → the run under way, or the last one: kept while the server runs
  const brief = r => r ? { state: r.state, started: r.started, finished: r.finished || null, of: r.of, done: r.done, asked: r.asked, tasks: r.tasks, reasons: r.reasons, left: r.left, why: r.why || undefined, by: r.model || undefined } : null;
  const status = me => brief(runs.get(me.id));

  // body.most: only the latest so many of the ratings not read yet (a first try before the rest)
  async function start(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Say(Sx('SayRatingsAreReadForAMemberSignedInOnTheSiteNot59fi', "Ratings are read for a member signed in on the site, not through a key"));
    const had = runs.get(me.id);
    if (had && had.state === 'running') return brief(had);
    if (!(await ai.mine(me)).length) throw new Say(Sx('SayConnectAnAIAppWithYourOwnKeyFirstItIsWhatRea0ngg', "Connect an AI app with your own key first: it is what reads your ratings"));
    const run = { state: 'running', started: new Date().toISOString(), finished: null, of: 0, done: 0, asked: 0, tasks: 0, reasons: 0, left: 0, why: '', model: '', stop: false };
    runs.set(me.id, run);
    work(site, me, run, Math.min(5000, Math.max(1, Math.floor(N(body.most)) || 5000))).catch(e => { run.state = 'failed'; run.why = e instanceof Say ? e.message : Sx('SayTheReadingStoppedOnAnErrorWhatItWroteStays54cp', "The reading stopped on an error. What it wrote stays"); log('[ratings] the reading for member ' + me.id + ' stopped: ' + String(e && e.message).slice(0, 200)); })
      .finally(() => { run.finished = new Date().toISOString(); if (run.state === 'running') run.state = run.stop ? 'stopped' : 'done'; portfolio.ratingsFresh(me).catch(() => {}); moved();
        log('[ratings] the reading for member ' + me.id + ' ' + run.state + ': ' + run.done + ' of ' + run.of + ' ratings read, ' + run.asked + ' times an AI was asked, ' + run.reasons + ' reasons, ' + run.tasks + ' tasks suggested' + (run.left ? ', ' + run.left + ' left unread' : '') + (run.why ? ' (' + String(run.why).slice(0, 120) + ')' : '')); });
    return brief(run);
  }
  const stop = me => { const r = runs.get(me.id); if (r && r.state === 'running') r.stop = true; return brief(r); };

  async function work(site, me, run, most) {
    const got = await portfolio.ratingsToRead(me, most);
    if (!got) throw new Say(Sx('SayYourListingsAndReservationsAreStillBeingRead3w7r', "Your listings and reservations are still being read. Try again in a minute"));
    const { items, K } = got, writer = N(await born.idOf(q, 'Channels'));
    if (!K.reason || !K.marker || !writer || !K.patterns.length) throw new Say(Sx('SayRatingsCannotBeReadOnThisLedgerYet', "Ratings cannot be read on this ledger yet"));
    run.of = items.length;
    log('[ratings] reading for member ' + me.id + ': ' + items.length + ' of ' + got.total + ' ratings are not read yet, ' + items.filter(RT.needsAI).length + ' of them with words');
    const pats = K.patterns.map(p => ({ key: p.key, name: p.name, about: p.about }));
    // what one rating came to, written: its tasks first, then its reasons, which are what say it is read
    const write = async (x, out) => {
      if (!x.had) for (const t of out.tasks) {
        const p = K.byKey.get(t.pattern), text = RT.taskText({ title: t.title, what: t.what, rating: x.tag, marker: K.marker, pattern: p ? p.id : 0, about: x.about, limit: x.limit });
        if (!pub.isLimited(await pub.parse(q, text))) throw new Error('a suggested task would not have been limited to its readers');      // never written in the open
        await pub.publish(pool, q, { site, me: { id: writer, admin: false }, text, trusted: true });
        run.tasks++;
      }
      for (const z of out.reasons) { const p = K.byKey.get(z.pattern); if (!p) continue;
        await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_num => $6, p_value => $7)`, [site.id, me.id, K.reason, p.id, x.post, z.feel > 0 ? 1 : -1, z.why]); run.reasons++; }
      run.done++;
    };
    for (const x of items.filter(i => !RT.needsAI(i))) { if (run.stop) break; await write(x, RT.silent(x)); }
    moved();
    // the ones with words: asked of the AI app the member's harness leads with, or the first they connected
    const wordy = items.filter(RT.needsAI);
    if (wordy.length && !run.stop) {
      const set = await ai.harnessOf(me).catch(() => ({})), mine = await ai.mine(me), lead = set && set.lead ? mine.find(a => a.id === set.lead) : null, app = (lead || mine[0] || {}).handle || '';
      const rule = RT.rule(pats); let lines = [], read = 0, by = null, misses = 0;
      // what the readings since the last note took, said by the model that read them, in a post private to the member
      const note = async () => {
        if (!by || !lines.length) return;
        const [u] = await q(`SELECT handle, name FROM mench.users WHERE id = $1`, [writer]), [asker] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [me.id]);
        const text = ['Read ' + read + (read === 1 ? ' guest rating' : ' guest ratings') + ' for ' + (u ? u.name || u.handle : 'Ratings'), 'What lies behind each was mapped to a pattern, and what to do about it was suggested as tasks.', '', ...(u ? ['@' + u.handle] : []), ...RT.addLines(lines), ...(asker ? [';@' + asker.handle] : [])].join('\n');
        lines = []; read = 0;
        try { if (pub.isLimited(await pub.parse(q, text))) await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text, trusted: true }); }
        catch (e) { log('[ratings] what a reading for member ' + me.id + ' took was not written: ' + String(e && e.message).slice(0, 160)); }
      };
      // one pass over these ratings, eight to a question and three questions at a time (an answer can take a minute):
      // those the answer said nothing usable of are handed back. What is written is written one batch after another.
      const pass = async list => {
        const missed = [], batches = []; for (let i = 0; i < list.length; i += RT.MOST.batch) batches.push(list.slice(i, i + RT.MOST.batch));
        let next = 0, writing = Promise.resolve();
        const one = async () => {
          while (next < batches.length && !run.stop && !run.why) {
            const batch = batches[next++];
            const said = await ai.converse(site, me, { app, system: rule, text: RT.question(batch) });
            if (said.error) {                                // a budget spent, a rest, a rule of theirs, an app no longer connected: the run ends there, and says why
              if (said.rest || said.gone || said.guard || ++misses >= 3) run.why = run.why || said.error;
              continue;                                      // not asked about: left unread for the next run, never mapped by default
            }
            run.asked++; by = said.by; run.model = said.model || ''; lines.push(said.lines || []);
            const outs = RT.answer(said.text, batch, pats), j = RT.parse(said.text);      // an answer that is no list at all counts against the run; one that leaves ratings out does not
            if (!(j && Array.isArray(j.ratings)) && ++misses >= 3) run.why = run.why || Sx('SayTheAIsAnswersCouldNotBeReadThreeTimesOver8xta', "The AI's answers could not be read three times over");
            writing = writing.then(async () => {
              for (let k = 0; k < batch.length; k++) if (outs[k]) { await write(batch[k], outs[k]); read++; } else missed.push(batch[k]);
              if (run.asked % NOTE_EVERY === 0) await note();
              await portfolio.ratingsFresh(me).catch(() => {}); moved();
            });
            await writing;
          }
        };
        await Promise.all(Array.from({ length: Math.min(AT_ONCE, batches.length) }, one));
        await writing;
        return missed;
      };
      // a rating the answer left out is asked about once more; one still left out is mapped to no particular cause, so no rating is asked about for ever
      const again = await pass(wordy), still = again.length && !run.stop && !run.why ? await pass(again) : [];
      if (!run.stop && !run.why) for (const x of still) await write(x, RT.fallback(x));
      await note();
    }
    run.left = Math.max(0, run.of - run.done);
  }

  // A suggested task is made a task, set aside, or brought back. body: { tag: the suggestion's hashtag, do: 'make' | 'dismiss' | 'restore' }
  async function task(site, me, body) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const got = await portfolio.ratingTask(me, body.tag), what = String(body.do || '');
    if (!got) throw new Say(Sx('SayThatSuggestionWasNotFoundAmongYourRatings', "That suggestion was not found among your ratings"));
    const { task: t, K } = got, isTask = t.state !== 'suggested' && t.state !== 'dismissed';
    const undo = async () => { for (const l of await q(`SELECT id FROM mench.links WHERE type = $1 AND post_out = $2`, [K.dismissed, t.post])) await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]); };
    if (what === 'make') {
      if (!K.todo) throw new Say(Sx('SayTasksAreNotSetUpOnThisLedgerYet', "Tasks are not set up on this ledger yet"));
      if (!isTask) {
        const [p] = await q(`SELECT body FROM mench.posts WHERE id = $1`, [t.post]); if (!p) throw new Say(Sx('SayThatPostNoLongerExists', "That post no longer exists"));
        await undo();
        // it becomes a task as any post does, by referencing @todo, and is given to whoever made it one (_@), theirs to hand on
        await pub.publish(pool, q, { site, me: { id: me.id, admin: false }, text: String(p.body).replace(/\s+$/, '') + '\n@' + K.todo + '\n_@' + me.id, edit: t.post, trusted: true });
        log('[ratings] member ' + me.id + ' made a suggested task a task');
      }
    } else if (what === 'dismiss') {
      if (isTask) throw new Say(Sx('SayItIsATaskNowSetItToCancelledInTasks6ceh', "It is a task now: set it to Cancelled in Tasks"));
      if (t.state !== 'dismissed') await q(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_out => $4)`, [site.id, me.id, K.dismissed, t.post]);
    } else if (what === 'restore') await undo();
    else throw new Say(Sx('SaySayWhatToDoWithItMakeDismissOrRestore6p0o', "Say what to do with it: make, dismiss or restore"));
    await portfolio.ratingsFresh(me); moved();
    return { ok: true, tag: t.tag };
  }
  return { start, stop, status, task };
};
