// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). The tasks that ask for what is overdue. What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue, of the reservations its writer looks after:

     Collect 12 overdue payouts of Airbnb reservations: CAD 14,220.50

     This money should have arrived by now. …
     - HMXYZ, LOFT-5: CAD 1,240.00, due by Dec 17, 2026 @S00000000000040   the longest overdue first, so many of them (@PayoutsNamedInATask)
     And 2 more.
     All of them, with what to do about each: https://…

     @PayoutTasks @Airbnb @todo                                            (a line each)
     +@Shervin                                                             whom the loop gives them to with a line of its own, or else whoever answers for the project, or its writer
     @DueDate 2026-12-31                                                   the day it was asked for
     +#<the loop>
     ;@<the project the loop is kept to, or its writer>

   A channel has one such task, however often its payouts are late, as a test case has (apps/3904955.tasks.js). Its words are what is overdue today, and are written anew where that is something else (rewrite); the lines under
   them, of its people, its day and its project, stay as anybody changed them. It is finished once nothing of its channel is overdue any more, with a reply that says so. One that somebody finished is opened again when
   a payout became overdue since, and one that somebody cancelled is left alone. It says what a host is paid, so it is read by whoever runs the project and whoever has it, and by nobody else (@OnlyWhoRunsTheSpace). */
const mench = require('../interactions'), given = require('../given');
const Sx = require('../say');
const TELLS = require('../numbers')({ most: 'PayoutsNamedInATask' });
const N = Number, low = s => String(s ?? '').toLowerCase().replace(/^[@#]/, ''), line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), CLOSED = ['Finished', 'Cancelled'];
const inert = v => line(v).replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');      // what a PMS calls a listing is words: nothing in it is a reference
const money = (cents, cur) => (cur ? cur + ' ' : '') + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), said = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const sums = list => { const by = new Map(); for (const x of list) by.set(x.cur, (by.get(x.cur) || 0) + x.cents); return [...by].sort((a, b) => b[1] - a[1]).map(([cur, cents]) => money(cents, cur)).join(', '); };

/** The words of the task of one channel: its title, what it asks for, and a line for each payout, the longest overdue first @param {string} name of the channel @param {any[]} list its payouts that are overdue @param {string} all where every one of them stands */
function wordsOf(name, list, all) {
  const what = inert(name), more = list.length - TELLS.most;
  return [list.length === 1 ? Sx('SayCollect1OverduePayoutOfReservations06ae', "Collect 1 overdue payout of {} {reservations}: {}", what, sums(list)) : Sx('SayCollectOverduePayoutsOfReservations4vi8', "Collect {} overdue payouts of {} {reservations}: {}", list.length, what, sums(list)), '',
    Sx('SayThisMoneyShouldHaveArrivedByNowALineGoesAsSo5rvk', "This money should have arrived by now. A line goes as soon as its payout is there, or was settled in {Payout Monitor}, and with the last of them this {task} is finished by itself. These words are written anew as that changes, so say what you found out in a comment."), '',
    ...list.slice(0, TELLS.most).map(x => '- ' + [x.code, x.t].map(inert).filter(Boolean).join(', ') + ': ' + Sx('SayDueBy8nkd', "{}, due by {}", money(x.cents, x.cur), said(x.by)) + ' @' + x.h), ...(more > 0 ? ['', Sx('SayAndMore32k4', "And {} more.", more)] : []), '',
    Sx('SayAllOfThemWithWhatToDoAboutEach3i5r', "All of them, with what to do about each: {}", all)];
}
/** The text of a task with these words in place of its own: what stands under them, from the first line that is a reference on, stays @param {string} text @param {string[]} words @param {(line: string) => string} [each] what becomes of a line that stays */
function rewritten(text, words, each = l => l) {
  const lines = String(text).replace(/\r/g, '').trimEnd().split('\n'), at = lines.findIndex((l, i) => i > 0 && /^\S?[@#][A-Za-z0-9_]/.test(l.trim()));
  return [...words, '', ...(at < 0 ? [] : lines.slice(at).map(each))].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

/* `lates(me, wait)`: every payout that is overdue (apps/7930782.js): { today, channels: every channel's entity, each: [{ h, code, t, ch: its channel, cents, cur, by: the day it was due by, since: the moment it became overdue, spaces: those its listing is of }] },
   null while they are still being read. `all(site, channel)`: the address that lists them. `tasks` is the app Tasks, `read` the words of an intent as whoever may read it would write them (server.js), `accounts` which of some entities are members */
const make = ({ q, pool, pub, tasks, born, spaces, lates, read, accounts, all, OPEN, LIMITS, GRANTED, log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, ['PayoutTasks', 'todo', 'DueDate', 'Loops']); return { kind: N(at.payouttasks) || 0, todo: N(at.todo) || 0, due: N(at.duedate) || 0, loops: N(at.loops) || 0 }; }
  // what each of these intents references, by itself: Map(intent → Set of entities)
  async function names(list) { const out = new Map(list.map(id => [N(id), new Set()])); for (const l of list.length ? await mench.links(q, { intent_in: list, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in') : []) out.get(N(l.intent_in)).add(N(l.entity_in)); return out; }
  // The task of each channel, kept to a space, or, where there is none (0), to whoever keeps it alone: Map(channel → { id, hashtag }), the newest. Only what `by` wrote is one
  async function kept(k, { space, by, channels }) {
    const p = await spaces.now(), rows = by.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.kind, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': by, 'p.body': mench.SOME }, 'DISTINCT p.id, p.hashtag', 'p.id') : [], has = await names(rows.map(r => N(r.id))), out = new Map();
    for (const r of rows) { const its = has.get(N(r.id)), homes = [...its].filter(id => p.byId.has(id)), ch = [...its].find(id => channels.has(id)); if (ch && its.has(k.todo) && (space ? homes.includes(space) : !homes.length)) out.set(ch, { id: N(r.id), hashtag: r.hashtag }); }
    return out;
  }
  // its words anew, where they say something else @returns {Promise<boolean>}
  async function rewrite(site, me, t, words, each) {
    const src = await read(site, t.hashtag, me); if (!src || src.text === undefined) return false; const text = rewritten(src.text, words, each); if (text === String(src.text).replace(/\r/g, '').trimEnd()) return false;
    await pub.publish(pool, q, { site, me: { id: me.id, handle: me.handle }, text, edit: t.id, trusted: true, language: 'en' }); return true;
  }

  /** What is overdue asked for, as `me`, for the reservations `me` looks after: those of one space alone (`space`), and by the tasks that are kept to it. `to`: whom they are given to
      { made, changed, opened, closed: [[hashtag, what it says]], trouble } */
  async function ask(site, me, { space = 0, to = [], loop = '' } = {}) {
    const k = await ids(), out = { made: [], changed: [], opened: [], closed: [], trouble: [] }, no = what => ({ ...out, trouble: [what] }); if (!k.kind || !k.todo || !k.due) return no(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const seen = await lates(me, 90000); if (!seen) return no(Sx('SayTheReservationsWereStillBeingReadTheNextRunL49z2', "the {reservations} were still being read: the next run looks again"));
    const p = await spaces.now(), home = p.byId.get(space), by = new Map(); for (const x of seen.each) if (x.ch && (!space || x.spaces.includes(space))) by.set(x.ch, [...(by.get(x.ch) || []), x]);
    const had = await kept(k, { space, by: space ? [...new Set([...spaces.runners(p, space), me.id])] : [me.id], channels: new Set(seen.channels) }), stood = await tasks.states([...had.values()].map(t => t.id)); if (!by.size && !had.size) return out;
    const heads = to.length ? to : space ? spaces.heads(p, space) : [], who = heads.length ? heads : [me.id], u = new Map((await mench.entities(q, { id: [...new Set([k.kind, k.todo, k.due, ...who, ...by.keys(), ...had.keys()])] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(r => [N(r.id), r])), at = id => '@' + (u.get(id) || {}).handle, called = ch => inert((u.get(ch) || {}).name);
    const as = { ...me, site: site.id }, due = at(k.due) + ' ' + seen.today;
    for (const [ch, list] of [...by].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])) try {
      const t = had.get(ch), s = t && (stood.get(t.id) || { state: 'Cancelled' }), words = wordsOf(called(ch), list, await all(site, ch));
      if (!t) { const made = await tasks.create(site, me, { importing: true, text: [...words, '', at(k.kind), at(ch), at(k.todo), ...who.map(id => given.now.mark + at(id).slice(1)), due, ...(loop ? ['+#' + loop] : []), ';@' + (home || me).handle].join('\n') }); out.made.push([made.hashtag, words[0]]); continue; }
      const again = s.state === 'Finished', fresh = again ? list.filter(x => x.since > new Date(s.at).getTime()) : []; if (s.state === 'Cancelled' || (again && !fresh.length)) continue;
      const changed = await rewrite(site, me, t, words, again ? l => (low(l.trim().split(/\s/)[0]) === low(at(k.due)) ? due : l) : undefined); if (!again) { if (changed) out.changed.push([t.hashtag, words[0]]); continue; }
      await tasks.settle(as, { task: t.hashtag, state: 'Pending', text: fresh.length === 1 ? Sx('Say1MorePayoutBecameOverdueSince8p05', "1 more payout became overdue since: {}.", sums(fresh)) : Sx('SayMorePayoutsBecameOverdueSince0pcr', "{} more payouts became overdue since: {}.", fresh.length, sums(fresh)) }); out.opened.push([t.hashtag, words[0]]);
    } catch (e) { out.trouble.push(Sx('SayWhatIsOverdueOfWasNotAskedFor513p', "what is overdue of {} was not asked for: {}", called(ch), String((e && e.message) || e).slice(0, 160))); }
    for (const [ch, t] of had) if (!by.has(ch) && !CLOSED.includes((stood.get(t.id) || { state: 'Cancelled' }).state)) { await tasks.settle(as, { task: t.hashtag, state: 'Finished', text: Sx('SayNothingOfIsOverdueAnyMore0uce', "Nothing of {} is overdue any more.", called(ch)) }); out.closed.push([t.hashtag, called(ch)]); }
    log('[payouts] member ' + me.id + (space ? ', in space ' + space : '') + ': ' + by.size + ' channels with something overdue, ' + out.made.length + ' tasks made, ' + out.changed.length + ' written anew, ' + out.opened.length + ' opened again, ' + out.closed.length + ' finished'); return out;
  }
  /** What a loop that references @PayoutTasks does (apps/3904406.run.js): for the space it is kept to, whose tasks they then are, or else for all its writer looks after. Whom it gives the work to has them */
  async function loopRun(site, me, loop, refs = []) {
    const p = await spaces.now(), named = refs.map(N).filter(id => p.byId.has(id)), runs = spaces.stand(p, N(me.id)).runs, space = named.find(id => runs.has(id)) || 0; if (named.length && !space) return { found: [], trouble: [Sx('SayIsNotASpaceYouRun5gkf', "@{} is not {a space} you run", p.byId.get(named[0]).handle)] };
    const to = (await mench.links(q, { intent_in: loop.intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'DISTINCT l.entity_in')).map(l => N(l.entity_in)), some = await accounts(to), r = await ask(site, me, { space, to: to.filter(id => some.has(id)), loop: loop.hashtag }), tell = (list, f) => list.map(([tag, says]) => f(tag, says));
    return { trouble: r.trouble, found: [...tell(r.made, (tag, says) => Sx('SayMade9c1f', "made #{}: {}", tag, says)), ...tell(r.opened, (tag, says) => Sx('SayOpenedAgain9f3f', "opened #{} again: {}", tag, says)), ...tell(r.changed, (tag, says) => Sx('SayBroughtUpToDate563w', "brought #{} up to date: {}", tag, says)), ...tell(r.closed, (tag, name) => Sx('SayFinishedNothingOfIsOverdueAnyMore9rpy', "finished #{}: nothing of {} is overdue any more", tag, name))] };
  }
  /** What asks for it now, for the page: { tasks: the ones that are open, each { h, name: its channel }, loop: the one that keeps them, '' where none does }, of what this member reads. `channels`: Map(channel's entity → its name) */
  async function open(me, channels) {
    const k = await ids(); if (!k.kind) return undefined; const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.kind, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME, if: `(p.entity_creator = :me OR (${OPEN.replace('$L', ':limits')}) OR ${GRANTED('p', ':me', me.id)})`, given: { me: me.id, limits: LIMITS } }, 'DISTINCT p.id, p.hashtag', 'p.id');
    const has = await names(rows.map(r => N(r.id))), is = (r, id) => has.get(N(r.id)).has(id), asks = rows.filter(r => is(r, k.todo)), stood = await tasks.states(asks.map(r => N(r.id))), of = r => [...has.get(N(r.id))].find(id => channels.has(id));
    return { tasks: asks.filter(r => of(r) && !CLOSED.includes((stood.get(N(r.id)) || { state: 'Cancelled' }).state)).map(r => ({ h: r.hashtag, name: channels.get(of(r)) })), loop: (rows.find(r => is(r, k.loops) && !is(r, k.todo)) || {}).hashtag || '' };
  }
  return { ask, loopRun, open };
};
module.exports = Object.assign(make, { wordsOf, rewritten, inert, money, said });
