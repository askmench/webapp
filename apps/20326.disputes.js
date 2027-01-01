// App 20326 on mench.com: Stripe. A task of each payment that somebody disputes at their bank. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever paid by card can ask their bank for the money back. The bank then asks for the other side of it through Stripe, by a day, and goes by what it is sent: without an answer the money goes back. A loop that
   references @DisputeTasks keeps one task for each of these, of the Stripe accounts of the space it is kept to, or else of those its writer connected:

     Answer the dispute of CAD 1,240.00 by Jan 11, 2027

     Somebody who paid by card does not agree with the payment, and their bank asks for your side of it. …
     - Why, as their bank says it: Product not received
     - The payment, of Dec 3, 2026: LOFT-5, two guests
     - For HMXYZ, LOFT-5, Dec 10, 2026 to Dec 14, 2026 @S00000000000040         where Payout Monitor knows which stay was paid with it (paidFor, apps/7930782.js)
     Answer it at Stripe: https://dashboard.stripe.com/disputes/du_…

     @DisputeTasks du_…                                                          the dispute, by what Stripe calls it: how its task is found again
     @todo
     +@Shervin                                                                   whom the loop gives them to with a line of its own, or else whoever answers for the space, or its writer
     @DueDate 2027-01-11 16:59                                                   the moment Stripe has to have the answer by, by the clock of the space
     +#<the loop>
     ;@<the space the loop is kept to, or its writer>

   Its words follow the dispute: once it is answered the task is finished, and once the bank decided it says which way. It is opened again where the bank asks once more. What stands under its words stays as anybody
   changed it, and one that somebody cancelled is left alone. One that was over before anybody was asked gets no task. Like what asks for overdue payouts it is read by whoever runs the space and whoever has it
   (@OnlyWhoRunsTheSpace), and it says nothing of who paid. Nothing is answered at Stripe from here. */
const mench = require('../interactions'), given = require('../given'), spaces = require('../spaces'), zones = require('../zones');
const Sx = require('../say');
const { means } = require('../theirwords'), { centsOf } = require('./20326'), { rewritten, inert, money, said } = require('./7930782.tasks');
const N = Number, YEAR = 366 * 86400, CLOSED = ['Finished', 'Cancelled'], text = (v, most = 300) => inert(typeof v === 'string' ? v : '').slice(0, most);
const AT = [['asks', 'contested'], ['looks', 'weighed'], ['won', 'upheld'], ['lost', 'reversed']];      // how a dispute stands, and the line of #KnowWhatOtherServicesMean with Stripe's words for it

/** What Stripe says of one dispute, with the payment it is of in it @param {any} d @returns {{ id: string, cents: number, cur: string, state: string, by: number, why: string, of: string, what: string, paid: number, url: string }} */
function read(d) {
  const c = d.charge && typeof d.charge === 'object' ? d.charge : { id: d.charge }, cur = text(d.currency).toUpperCase(), why = text(d.reason).replace(/_/g, ' '), id = text(d.id, 80);
  return { id, cur, cents: centsOf(N(d.amount) || 0, cur), state: (AT.find(([, line]) => means(/** @type {any} */ (line), String(d.status || ''), true)) || [''])[0], by: (N((d.evidence_details || {}).due_by) || 0) * 1000, why: why && why[0].toUpperCase() + why.slice(1),
    of: text(c.id, 80), what: text(c.description) || text(c.calculated_statement_descriptor), paid: (N(c.created) || 0) * 1000, url: 'https://dashboard.stripe.com' + (d.livemode === false ? '/test' : '') + '/disputes/' + encodeURIComponent(id) };
}
/** The words of its task, as the dispute stands: its title, what there is to do or what came of it, and what is known of the payment @param {ReturnType<typeof read>} d @param {any[]} stays what it was paid for: [{ h, code, t, a, z }] @param {string} zone */
function wordsOf(d, stays, zone) {
  const sum = money(d.cents, d.cur), day = ms => said(zones.dayIn(zone, ms)), by = d.by ? day(d.by) : '';
  const head = d.state === 'asks' ? [by ? Sx('SayAnswerTheDisputeOfBy8082', "Answer the dispute of {} by {}", sum, by) : Sx('SayAnswerTheDisputeOf9re9', "Answer the dispute of {}", sum), Sx('SaySomebodyWhoPaidByCardDoesNotAgreeWithThePaym3mva', "Somebody who paid by card does not agree with the payment, and their bank asks for your side of it. What you send before that day is all the bank goes by. Without an answer the money goes back to them.")]
    : d.state === 'looks' ? [Sx('SayAnsweredTheDisputeOf2zl3', "Answered: the dispute of {}", sum), Sx('SayTheirBankHasYourAnswerAndDecidesThatCanTakeT2285', "Their bank has your answer and decides. That can take two to three months.")]
      : d.state === 'won' ? [Sx('SayWonTheDisputeOf5oc3', "Won: the dispute of {}", sum), Sx('SayTheirBankClosedItAndTheMoneyStaysYours8svu', "Their bank closed it, and the money stays yours.")] : [Sx('SayLostTheDisputeOf7684', "Lost: the dispute of {}", sum), Sx('SayTheirBankFoundForWhoeverPaidAndTheMoneyWentB6r0w', "Their bank found for whoever paid, and the money went back to them.")];
  return [head[0], '', head[1], '', ...(d.why ? ['- ' + Sx('SayWhyAsTheirBankSaysIt2src', "Why, as their bank says it: {}", d.why)] : []), ...(d.paid ? ['- ' + (d.what ? Sx('SayThePaymentOf94wd', "The payment, of {}: {}", day(d.paid), d.what) : Sx('SayThePaymentWasOf2iip', "The payment was of {}", day(d.paid)))] : []),
    ...stays.map(s => '- ' + Sx('SayItWasForTo7xsd', "It was for {}, {} to {}", [s.code, s.t].map(inert).filter(Boolean).join(', '), said(s.a), said(s.z)) + ' @' + s.h),
    ...(stays.length && d.state === 'asks' ? ['', Sx('SayWhatHelpsThatTheReservationWasConfirmedWhatY8nw8', "What helps: that the {reservation} was confirmed, what you and the {guest} wrote to each other, what they agreed to when they booked, and that they stayed.")] : []), '', Sx('SayLookAtItAndAnswerItAtStripe0b4b', "Look at it, and answer it, at {Stripe}: {}", d.url)];
}

/* `pms`: the connections of Stripe and a way to ask each (apps/3900164.js); `paidFor(me, payments)`: which stays these were for (apps/7930782.js); `tasks` the app Tasks, `read` the words of an intent as whoever may read it would write them,
   `accounts` which of some entities are members (server.js) */
const make = ({ q, pool, pub, pms, tasks, born, read: source, accounts, paidFor = async () => new Map(), OPEN, LIMITS, GRANTED, now = Date.now, log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, ['DisputeTasks', 'todo', 'DueDate']); return { kind: N(at.disputetasks) || 0, todo: N(at.todo) || 0, due: N(at.duedate) || 0 }; }
  // the task of each of these disputes that one of `by` wrote: Map(what Stripe calls it → { id, hashtag }), the newest
  const kept = async (k, by, list) => new Map((!list.length ? [] : await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.kind, entity_out: mench.NONE, intent_out: mench.NONE, value: list, 'p.entity_creator': by, 'p.body': mench.SOME }, 'p.id, p.hashtag, l.value', 'p.id')).map(r => [String(r.value), { id: N(r.id), hashtag: r.hashtag }]));
  // its words anew, where they say something else @returns {Promise<boolean>}
  async function rewrite(site, me, t, words, each) {
    const src = await source(site, t.hashtag, me); if (!src || src.text === undefined) return false; const text$ = rewritten(src.text, words, each); if (text$ === String(src.text).replace(/\r/g, '').trimEnd()) return false;
    await pub.publish(pool, q, { site, me: { id: me.id, handle: me.handle }, text: text$, edit: t.id, trusted: true, language: 'en' }); return true;
  }

  /** The tasks made to say what Stripe says now: { made, changed, opened, closed: [[hashtag, its title]], trouble }. `to`: whom they are given to @param {any} site @param {any} me */
  async function ask(site, me, { space = 0, to = [], loop = '' } = {}) {
    const k = await ids(), out = { made: [], changed: [], opened: [], closed: [], trouble: [] }; if (!k.kind || !k.todo || !k.due) return { ...out, trouble: [Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet")] };
    const p = await spaces.now(), home = p.byId.get(space), conns = (await pms.ofApp('Stripe')).filter(c => (space ? [c.company, ...(c.spaces || [])].map(N).includes(space) : N(c.creator) === me.id)), all = new Map();
    for (const c of conns) try { for (const d of await (await pms.clientFor(c.id)).disputes(Math.floor(now() / 1000) - YEAR)) { const x = read(d); if (x.id && x.state) all.set(x.id, x); } } catch (e) { out.trouble.push(c.name + ': ' + String((e && e.message) || e).slice(0, 200)); }
    const had = await kept(k, space ? [...new Set([...spaces.runners(p, space), me.id])] : [me.id], [...all.keys()]), its = [...all.values()].filter(d => d.state === 'asks' || had.has(d.id)).sort((a, b) => a.by - b.by); if (!its.length) return out;
    const stood = await tasks.states([...had.values()].map(t => t.id)), stays = await paidFor(me, its.map(d => d.of)).catch(() => new Map()), z = await zones.now(q), zone = space ? z.of(space) : z.site;
    const heads = to.length ? to : space ? spaces.heads(p, space) : [], who = heads.length ? heads : [me.id], u = new Map((await mench.entities(q, { id: [...new Set([k.kind, k.todo, k.due, ...who])] }, 'id, handle')).map(r => [N(r.id), '@' + r.handle])), as = { ...me, site: site.id };
    for (const d of its) try {
      const t = had.get(d.id), words = wordsOf(d, stays.get(d.of) || [], zone), w = d.by ? zones.wall(zone, d.by) : null, due = w ? u.get(k.due) + ' ' + w.day + ' ' + w.time : '';
      if (!t) { const made = await tasks.create(site, me, { importing: true, text: [...words, '', u.get(k.kind) + ' ' + d.id, u.get(k.todo), ...who.map(id => given.now.mark + u.get(id).slice(1)), ...(due ? [due] : []), ...(loop ? ['+#' + loop] : []), ';@' + (home || me).handle].join('\n') }); out.made.push([made.hashtag, words[0]]); continue; }
      const state = (stood.get(t.id) || { state: 'Cancelled' }).state; if (state === 'Cancelled') continue; const asks = d.state === 'asks', again = asks && CLOSED.includes(state), day = l => (again && due && l.trim().toLowerCase().split(/\s/)[0] === u.get(k.due).toLowerCase() ? due : l);
      if (!(await rewrite(site, me, t, words, day))) continue;      // (finished by somebody while the bank still waits, and nothing is new: theirs to say)
      if (asks && !again) { out.changed.push([t.hashtag, words[0]]); continue; }
      await tasks.settle(as, { task: t.hashtag, state: again ? 'Pending' : CLOSED.includes(state) ? '' : 'Finished', text: again ? Sx('SayTheBankAsksOnceMore6st1', "The bank asks once more.") : words[2] }); out[again ? 'opened' : 'closed'].push([t.hashtag, words[0]]);
    } catch (e) { out.trouble.push(Sx('SayTheDisputeOfHasNoTaskYet1e8z', "the dispute of {} has no {task} yet: {}", money(d.cents, d.cur), String((e && e.message) || e).slice(0, 160))); }
    log('[disputes] member ' + me.id + (space ? ', in space ' + space : '') + ': ' + its.length + ' disputes of ' + conns.length + ' accounts, ' + out.made.length + ' tasks made, ' + out.changed.length + ' written anew, ' + out.opened.length + ' opened again, ' + out.closed.length + ' told how it went'); return out;
  }
  /** What a loop that references @DisputeTasks does (apps/3904406.run.js): for the space it is kept to, or else for what its writer connected. Whom it gives the work to has the tasks */
  async function loopRun(site, me, loop, refs = []) {
    const p = await spaces.now(), named = refs.map(N).filter(id => p.byId.has(id)), runs = spaces.stand(p, N(me.id)).runs, space = named.find(id => runs.has(id)) || 0; if (named.length && !space) return { found: [], trouble: [Sx('SayIsNotASpaceYouRun5gkf', "@{} is not {a space} you run", p.byId.get(named[0]).handle)] };
    const to = (await mench.links(q, { intent_in: loop.intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: given.WORKS('l') }, 'DISTINCT l.entity_in')).map(l => N(l.entity_in)), some = await accounts(to), r = await ask(site, me, { space, to: to.filter(id => some.has(id)), loop: loop.hashtag }), tell = (list, f) => list.map(([tag, says]) => f(tag, says));
    return { trouble: r.trouble, found: [...tell(r.made, (tag, says) => Sx('SayMade9c1f', "made #{}: {}", tag, says)), ...tell(r.opened, (tag, says) => Sx('SayOpenedAgain9f3f', "opened #{} again: {}", tag, says)), ...tell(r.changed, (tag, says) => Sx('SayBroughtUpToDate563w', "brought #{} up to date: {}", tag, says)), ...tell(r.closed, (tag, says) => Sx('SayBroughtUpToDate563w', "brought #{} up to date: {}", tag, says))] };
  }
  /** For the page that lists a Stripe account (apps/7930782.js): { loop: the loop that keeps these tasks, of those this member reads, '' where none does, space: the one of theirs such a loop would be kept to } @param {any} me */
  async function kept$(me) {
    const at = await born.idsOf(q, ['DisputeTasks', 'Loops', 'todo']), p = await spaces.now(), { runs } = spaces.stand(p, N(me.id)), refs = id => `EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in = ${N(id) || 0} AND x.entity_out IS NULL AND x.intent_out IS NULL)`; if (!at.disputetasks || !at.loops) return undefined;
    const [loop] = await mench.intents(q, { body: mench.SOME, if: `${refs(at.disputetasks)} AND ${refs(at.loops)} AND NOT ${refs(at.todo)} AND (p.entity_creator = :me OR (${OPEN.replace('$L', ':limits')}) OR ${GRANTED('p', ':me', me.id)})`, given: { me: me.id, limits: LIMITS } }, 'p.hashtag', 'p.id', 1);
    const space = (await pms.ofApp('Stripe')).flatMap(c => [c.company, ...(c.spaces || [])].map(N)).find(id => runs.has(id)); return { loop: loop ? loop.hashtag : '', space: space ? p.byId.get(space).handle : '' };
  }
  return { ask, loopRun, kept: kept$ };
};
module.exports = Object.assign(make, { read, wordsOf });
