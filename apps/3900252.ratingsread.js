// App 3900252 on mench.com: Reviews (@Reviews, born @Channels). Ratings read for what lies behind them, and what the team can do
// about it (the words and the checking are apps/3900252.ratings.js, the ratings themselves apps/3900176.js).
//
// A run reads every rating of its member that is not read yet, the latest first:
//   a rating with no words   is not sent to an AI. A 10 has nothing to read; one below 10 is mapped to "No reason given"
//                            and gets the one task there is, to ask the guest.
//   a rating with words      is read by an AI app its member connected, on their own key, eight at a time (ai.converse:
//                            their budgets, their guardrails and their rests hold). Mench pays for none of it.
// What a reading comes to, on Mench:
//   a reason                 the rating stands on the list @RatingReason (listed.js), put there for a pattern (an entity under
//                            @RatingPatterns) and written by the member: 1 praised, -1 lacking, and why as a private value.
//                            A rating is read once it has one, so a run that stops goes on from where it was.
//   a suggested task         an intent written by the Ratings app that answers the rating (+#), references @SuggestedTask and
//                            its pattern, names the rating's property, reservation and guest, and is limited to the
//                            rating's connection, as the rating is. It is not a task until a member makes it one: that
//                            adds @todo and gives it to them. One set aside stands on the list @SuggestionDismissed,
//                            taken off it to bring it back.
//   what it took             an intent of the model that read them, private to the member: how many ratings it read and
//                            the tokens and cost, as every AI answer says its own. So a budget counts it.
// Nothing a guest wrote is logged.
'use strict';
const mench = require('../interactions');
const { onList, wasPut } = require('../listed');
const Sx = require('../say');
const { REMOVAL, MENTION, REPLY, LISTED_INTENT: LISTED } = require('../ids');
const RT = require('./3900252.ratings');
const born = require('../born'), given = require('../given');

const READS = require('../numbers')({ once: 'QuestionsAboutReviewsAtOnce' });
module.exports = ({ pool, q, pub, ai, portfolio, log = () => {}, moved = () => {}, goesTo = async () => null }) => {
  const { Say } = pub, N = Number, NOTE_EVERY = 6;
  const runs = new Map();                                    // member → the run under way, or the last one: kept while the server runs
  const brief = r => r ? { state: r.state, started: r.started, finished: r.finished || null, of: r.of, done: r.done, asked: r.asked, tasks: r.tasks, reasons: r.reasons, left: r.left, why: r.why || undefined, by: r.model || undefined } : null;
  const status = me => brief(runs.get(me.id));

  // body.most: only the latest so many of the ratings not read yet (a first try before the rest)
  async function start(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Say(Sx('SayRatingsAreReadForAMemberSignedInOnTheSiteNot59fi', "{Ratings} are read for {a member} signed in on the {site}, not through a key"));
    const had = runs.get(me.id);
    if (had && had.state === 'running') return brief(had);
    if (!(await ai.mine(me)).length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsWhatR01fj', "Connect {an AI model} with your own key first: it is what reads your {ratings}"));
    const run = { state: 'running', started: new Date().toISOString(), finished: null, of: 0, done: 0, asked: 0, tasks: 0, reasons: 0, left: 0, why: '', model: '', stop: false };
    runs.set(me.id, run);
    work(site, me, run, Math.min(5000, Math.max(1, Math.floor(N(body.most)) || 5000))).catch(e => { run.state = 'failed'; run.why = e instanceof Say ? e.message : Sx('SayTheReadingStoppedOnAnErrorWhatItWroteStays54cp', "The reading stopped on an error. What it wrote stays"); log('[ratings] the reading for member ' + me.id + ' stopped: ' + String(e && e.message).slice(0, 200)); })
      .finally(() => { run.finished = new Date().toISOString(); if (run.state === 'running') run.state = run.stop ? 'stopped' : 'done'; moved();
        log('[ratings] the reading for member ' + me.id + ' ' + run.state + ': ' + run.done + ' of ' + run.of + ' ratings read, ' + run.asked + ' times an AI was asked, ' + run.reasons + ' reasons, ' + run.tasks + ' tasks suggested' + (run.left ? ', ' + run.left + ' left unread' : '') + (run.why ? ' (' + String(run.why).slice(0, 120) + ')' : '')); });
    return brief(run);
  }
  const stop = me => { const r = runs.get(me.id); if (r && r.state === 'running') r.stop = true; return brief(r); };

  async function work(site, me, run, most) {
    const got = await portfolio.ratingsToRead(me, most);
    if (!got) throw new Say(Sx('SayYourListingsAndReservationsAreStillBeingRead3w7r', "Your {listings} and {reservations} are still being read. Try again in a minute"));
    const { items, K } = got, writer = N(await born.idOf(q, 'Channels'));
    if (!K.reason || !K.marker || !writer || !K.patterns.length) throw new Say(Sx('SayRatingsCannotBeReadOnThisMenchYet17ti', "{Ratings} cannot be read on this {Mench} yet"));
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
        await mench.write(q, site.id, me.id, LISTED, { entity_in: p.id, entity_out: K.reason, intent_in: x.intent, num: z.feel > 0 ? 1 : -1, value: z.why }); run.reasons++; }
      run.done++;
    };
    for (const x of items.filter(i => !RT.needsAI(i))) { if (run.stop) break; await write(x, RT.silent(x)); }
    moved();
    // the ones with words: asked of the AI app the member's harness leads with, or the first they connected
    const wordy = items.filter(RT.needsAI);
    if (wordy.length && !run.stop) {
      const set = await ai.harnessOf(me).catch(() => ({})), mine = await ai.mine(me), lead = set && set.lead ? mine.find(a => a.id === set.lead) : null, app = (lead || mine[0] || {}).handle || '';
      let lines = [], read = 0, by = null, misses = 0;
      // what the readings since the last note took, said by the model that read them, in an intent private to the member
      const note = async () => {
        if (!by || !lines.length) return;
        const [u] = await mench.entities(q, { id: writer }, 'handle, name'), [asker] = await mench.entities(q, { id: me.id }, 'handle');
        const text = [(of => read === 1 ? Sx('SayRead1RatingOfAGuestFor6d7r', "Read 1 {rating} of {a guest} for {}", of) : Sx('SayReadRatingsOfGuestsFor698t', "Read {} {ratings} of {guests} for {}", read, of))(u ? u.name || u.handle : Sx('SayReviews', "{Reviews}")), Sx('SayWhatLiesBehindEachWasMappedToAPatternAndWhat2dxv', "What lies behind each was mapped to a pattern, and what to do about it was suggested as {tasks}."), '', ...(u ? ['@' + u.handle] : []), ...RT.addLines(lines), ...(asker ? [';@' + asker.handle] : [])].join('\n');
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
            const said = await ai.converse(site, me, { app, ...RT.askFor(pats, batch) });
            if (said.error) {                                // a budget spent, a rest, a rule of theirs, an app no longer connected: the run ends there, and says why
              if (said.rest || said.gone || said.guard || ++misses >= 3) run.why = run.why || said.error;
              continue;                                      // not asked about: left unread for the next run, never mapped by default
            }
            run.asked++; by = said.by; run.model = said.model || ''; lines.push(said.lines || []);
            const outs = RT.answer(said.text, batch, pats), j = RT.parse(said.text);      // an answer that is no list at all counts against the run; one that leaves ratings out does not
            if (!(j && Array.isArray(j.ratings)) && ++misses >= 3) run.why = run.why || Sx('SayTheAIModelsAnswersCouldNotBeReadThreeTimesOv9x9j', "The {AI model}'s answers could not be read three times over");
            writing = writing.then(async () => {
              for (let k = 0; k < batch.length; k++) if (outs[k]) { await write(batch[k], outs[k]); read++; } else missed.push(batch[k]);
              if (run.asked % NOTE_EVERY === 0) await note();
              await moved();
            });
            await writing;
          }
        };
        await Promise.all(Array.from({ length: Math.min(READS.once, batches.length) }, one));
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
    if (!got) throw new Say(Sx('SayThatSuggestionWasNotFoundAmongYourRatings', "That suggestion was not found among your {ratings}"));
    const { task: t, K } = got, isTask = t.state !== 'suggested' && t.state !== 'dismissed';
    const undo = async () => { for (const l of await mench.links(q, { entity_type: LISTED, entity_out: K.dismissed, intent_out: t.intent }, 'l.id')) await mench.takeBack(q, site.id, me.id, l.id); };
    if (what === 'make') {
      if (!K.todo) throw new Say(Sx('SayTasksAreNotSetUpOnThisMenchYet1xbe', "{Tasks} are not set up on this {Mench} yet"));
      if (!isTask) {
        const [p] = await mench.intents(q, { id: t.intent }, 'body'); if (!p) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
        await undo();
        // it becomes a task as any intent does, by referencing @todo, and is given to whoever made it one (+@), theirs to hand on. Where a space they are in, or one above it, said where such tasks go, it is open to that space too (goesTo: apps/3897375.makers.js)
        const to = await goesTo(me).catch(() => null);
        await pub.publish(pool, q, { site, me: { id: me.id, admin: false }, text: String(p.body).replace(/\s+$/, '') + '\n@' + K.todo + '\n' + given.now.mark + me.id + (to ? '\n;@' + to.id : ''), edit: t.intent, trusted: true });
        log('[ratings] member ' + me.id + ' made a suggested task a task');
      }
    } else if (what === 'dismiss') {
      if (isTask) throw new Say(Sx('SayItIsATaskNowSetItToCancelledInTasks6ceh', "It is {a task} now: set it to {Cancelled} in {Tasks}"));
      if (t.state !== 'dismissed') await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: K.dismissed, intent_out: t.intent });
    } else if (what === 'restore') await undo();
    else throw new Say(Sx('SaySayWhatToDoWithItMakeDismissOrRestore6p0o', "Say what to do with it: make, dismiss or restore"));
    moved();
    return { ok: true, tag: t.tag };
  }
  // Carried over. When Guest Reviews was first given to read, the import wrote every review that was still one intent as a thread,
  // and took the old intent back with every link to it (apps/3900164.pmsimport.js, thread): the reasons a reading had mapped it to,
  // and the replies of the tasks suggested from it. Nothing of it was lost from the interaction, but nothing pointed at the reviews any
  // more. For each review written anew, found by the fingerprint of its record (the same on the old intent and the new one), the
  // reasons are written again on the new intent, by whoever wrote them, with their pattern, feeling and why; and each suggested
  // task that answered the old intent is edited to answer the new one, as making it a task edits it.
  // A review that has reasons already is left as it is, so this runs at every start and does nothing once it has run.
  async function carry({ kind, reason, marker }) {
    const out = { reviews: 0, reasons: 0, tasks: 0, failed: 0 };
    if (!kind || !reason) return out;
    // the review intents taken back, by the fingerprint they carried, and the live one that carries it now
    const pairs = await q(`SELECT DISTINCT ON (o.intent_in) o.intent_in AS old, n.intent_in AS new
      FROM mench.interactions o JOIN mench.active_links n ON n.entity_in = o.entity_in AND n.entity_type = o.entity_type AND n.value = o.value AND n.intent_in IS NOT NULL AND n.entity_out IS NULL AND n.intent_out IS NULL
      JOIN mench.active_intents np ON np.id = n.intent_in AND np.body IS NOT NULL
      WHERE o.entity_in = $1 AND o.entity_type = $2 AND o.intent_in IS NOT NULL AND o.entity_out IS NULL AND o.intent_out IS NULL AND o.value IS NOT NULL AND o.intent_in <> n.intent_in
        AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = o.id)
        AND NOT EXISTS (SELECT 1 FROM mench.active_intents op WHERE op.id = o.intent_in AND op.body IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = n.intent_in AND ${onList('r', '$3')})
      ORDER BY o.intent_in, n.id DESC`, [kind, MENTION, reason]);
    if (!pairs.length) return out;
    const to = new Map(pairs.map(x => [N(x.old), N(x.new)])), olds = [...to.keys()];
    // the reasons written on the old intents and taken back with them
    const reasons = await mench.interactions(q, { intent_in: olds, entity_in: mench.SOME, intent_out: mench.NONE, if: wasPut('c', ':list::bigint[]') + ' AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = c.id) AND EXISTS (SELECT 1 FROM mench.interactions v WHERE v.entity_type = :removal AND v.replaces = c.id)', given: { list: [reason], removal: REMOVAL } }, 'c.id, c.entity_domain AS domain, c.entity_creator AS creator, c.entity_in, c.intent_in, c.num, c.value', 'c.id');
    // the suggested tasks that answered them: still there, and answering nothing live
    const tasks = marker ? await q(`SELECT DISTINCT ON (c.intent_in) c.intent_in AS task, c.intent_out AS old, c.entity_domain AS domain, p.entity_creator AS creator, p.body FROM mench.interactions c JOIN mench.active_intents p ON p.id = c.intent_in AND p.body IS NOT NULL
      WHERE c.entity_type = $1 AND c.intent_out = ANY($2::bigint[]) AND c.intent_in IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = c.id)
        AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = c.intent_in AND m.entity_in = $3 AND m.entity_out IS NULL AND m.intent_out IS NULL)
        AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = c.intent_in AND a.entity_type = $1 AND a.intent_out IS NOT NULL)
      ORDER BY c.intent_in, c.id DESC`, [REPLY, olds, marker]) : [];
    const done = new Set();
    for (const r of reasons) {
      const intent = to.get(N(r.intent_in)); if (!intent) continue;
      try { await mench.write(q, N(r.domain), N(r.creator), LISTED, { entity_in: N(r.entity_in), entity_out: reason, intent_in: intent, num: r.num === null ? null : N(r.num), value: r.value }); out.reasons++; done.add(intent); }
      catch (e) { out.failed++; }
    }
    for (const t of tasks) {
      const intent = to.get(N(t.old)); if (!intent) continue;
      const text = String(t.body).replace(new RegExp('(^|\\s)\\+#' + N(t.old) + '(?![0-9])', 'g'), '$1+#' + intent);
      if (text === String(t.body)) { out.failed++; continue; }
      try { await pub.publish(pool, q, { site: { id: N(t.domain) }, me: { id: N(t.creator), admin: false }, text: text.replace(/\s+$/, ''), edit: N(t.task), trusted: true }); out.tasks++; done.add(intent); }
      catch (e) { out.failed++; if (out.failed < 4) log('[ratings] a suggested task was not carried over: ' + e.message); }
    }
    out.reviews = done.size;
    if (out.reasons || out.tasks || out.failed) log('[ratings] carried over to the reviews written anew on 12 December: ' + out.reviews + ' reviews, ' + out.reasons + ' reasons, ' + out.tasks + ' suggested tasks' + (out.failed ? ', ' + out.failed + ' not carried' : ''));
    return out;
  }
  return { start, stop, status, task, carry };
};
