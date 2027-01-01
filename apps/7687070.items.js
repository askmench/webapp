// App 7687070 on mench.com: Payroll (@Payroll). What a payroll pays or takes off besides work. What Mench is, in full: https://mench.com/about
'use strict';
/* Each is one intent, kept to who runs its project and to whom it is for, and a task of whoever approves it:

     <what it is for>
     <what it does to a payroll, in words>
     @Reimbursement 24.50           what somebody spent for the project, paid back to them. @PayrollAdjustment 40 is paid as well, and @PayrollAdjustment -40 is taken off
     @CanadianDollars               the currency, the project's
     @<the home> @<the receipt>     where it was for one, and what shows that it was paid
     ;@<whom it is for>             where somebody else wrote it; otherwise it is its writer's
     @EveryPayroll                  on every payroll and not on one: from the one that has the day of @PayrollStart in it to the one that has that of @PayrollEnd, where they are said
     @todo +@<who approves it> @DueDate <the day it would be paid>
     ;@<the project>

   Pending waits for a yes. Working is approved: a payroll has it, and no clock runs. Finished was paid, by the payroll that had it (7687070.sheet.js), which says so in its replies; set by hand before that it is approved too.
   Cancelled is declined, and of one on every payroll, stopped. Whoever runs the project approves. What is their own is approved by whoever runs a project above every one they administer themselves; where there is
   nobody above, it counts at once (spaces.js, heads).

   What counts is what was approved: words its writer changes later count once they are approved again, and what whoever runs the project changes counts at once. One that was logged in the days of a payroll and
   approved before it closed is on that one; approved later, it is on the payroll of the day it was approved (7687070.past.js). Expenses (apps/7703504.js) writes and lists them too. */
const Sx = require('../say');
const mench = require('../interactions'), spaces = require('../spaces'), past = require('./7687070.past');
const { byThen, inside, no } = require('../rights'), APPROVES = 'MayApproveExpenses', MAKES = 'MayRunPayrolls';      // the key actions that let somebody who does not run the project approve what was spent in it, and make its payrolls and mark them as paid
const { INCLUDES_ANY: FOR } = require('../ids'), given = require('../given'), { amountOf } = require('./7687070.work'), { isDay } = require('./7687070.skill');
const N = Number, ms = t => (t instanceof Date ? t.getTime() : Date.parse(t));
const PAYS = require('../numbers')({ most: 'LargestExpense', read: 'ItemsOfAPayrollRead' });
// a member's words in an intent's first line: a sign before a name keeps a zero-width space after it, so no word of theirs becomes a reference
const inert = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​');

const make = ({ q, pool, pub, tasks, present, currencies, log = () => {}, now = Date.now }) => {
  const Say = pub.Say;
  /** Whose word counts in a project, and who approves what is somebody's: { ran(who, interaction): they ran it, yes(…, spent): or, of what somebody spent, were given the key action to approve it by then (rights.js), paid(…): or the one to run its payroll, alone(who): nobody stands above them there,
      counts(who, interaction, whose, spent) } */
  async function hands(pid) {
    const p = await spaces.now(), ran = await spaces.ran(pid), [approved, made] = await Promise.all([byThen(APPROVES, pid), byThen(MAKES, pid)]), alone = who => !spaces.heads(p, pid, who).length, yes = (who, at, spent = false) => ran(who, at) || (spent && approved(who, at));
    return { ran, yes, paid: (who, at) => ran(who, at) || made(who, at), alone, counts: (by, interaction, whose, spent = false) => yes(by, interaction, spent) && (by !== whose || alone(by)) };
  }
  /** The items of a project as Mench holds them, the newest first. `of`: those a member wrote or that are for them, and no others; `one`: the one of this hashtag */
  async function read(k, pid, { of = 0, one = '' } = {}) {
    const kinds = [k.PayrollExpense, k.PayrollAdjustment].filter(Boolean); if (!kinds.length) return [];
    const rows = await mench.intents(q, { with: { c: 'id' }, body: mench.SOME, ...(one ? { named: one } : {}), if: `p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = :pid AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)
      AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = ANY(:kinds::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL)${of ? ` AND (p.entity_creator = :of OR EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :of AND l.entity_type = ${FOR} AND l.entity_out IS NULL AND l.intent_out IS NULL))` : ''}`,
      given: { pid: N(pid), kinds, of } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, c.time', 'p.id DESC', PAYS.read), ids = rows.map(r => N(r.id));
    const [said, stood, held] = await Promise.all([past.says(q, ids), past.spells(q, ids, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean)), spaces.now()]);
    return rows.map(r => { const id = N(r.id), by = N(r.creator), refs = said.get(id), whom = refs.find(c => c.type === FOR && !held.byId.has(c.u) && !(c.gone && c.gone.at <= c.at)); return { id, hashtag: r.hashtag, by, who: whom ? whom.u : by, time: ms(r.time), row: { id: r.id, hashtag: r.hashtag, body: r.body, creator: r.creator }, refs, spells: stood.get(id) }; });
  }
  // is it what somebody spent, and was it never anything else that is paid or taken off?
  const spent = (x, k) => !x.refs.some(c => c.u === k.PayrollAdjustment);
  // The spells in which it stood approved, by whoever may: Working from the yes on, and Finished from the day it was paid, by whoever marked the payroll as paid, on which their own may stand too
  const yeses = (x, k, h) => past.joined(x.spells, [k.Working, k.Finished], s => h.counts(s.by, s.id, x.who, spent(x, k)), s => h.paid(s.by, s.id));
  /** What one of them said at a moment (`at`; left out: now): { amount, cur (the entity of its currency), every, first, last, state: 'approved' | 'waiting' | 'declined' | 'stopped', since, by }, or null where it says no amount
      @param {any} x @param {Record<string, number>} k @param {any} h whose word counts (hands) */
  function said(x, k, h, at = Infinity) {
    const counts = s => h.counts(s.by, s.id, x.who, spent(x, k)), all = yeses(x, k, h), last = past.standing(x.spells, at), yes = past.standing(all, at), no = !yes && last && last.state === k.Cancelled && h.yes(last.by, last.id, spent(x, k)) ? last : null;
    const refs = yes ? past.stood(x.refs, { at, before: yes.id, hand: (by, interaction) => counts({ by, id: interaction }) }) : past.stood(x.refs, { at }), of = u => refs.filter(c => c.u === u).pop(), paid = of(k.PayrollExpense), other = of(k.PayrollAdjustment);
    const v = paid ? amountOf(paid.v) : other ? amountOf(other.v) : null, day = u => { const c = of(u), d = c ? c.v.slice(0, 10) : ''; return isDay(d) ? d : ''; }, every = !!k.EveryPayroll && !!of(k.EveryPayroll); if (v === null || !v) return null;
    return { amount: paid ? Math.abs(v) : v, back: !!paid, refs: refs.map(c => c.u), every, first: every ? day(k.PayrollStart) : '', last: every ? day(k.PayrollEnd) : '', state: yes ? 'approved' : no ? (every && all.length ? 'stopped' : 'declined') : 'waiting', since: (yes || no || { from: x.time }).from, by: (yes || no || { by: 0 }).by };
  }
  /** What a project's items put on its payrolls. `book`: its days (7687070.js: of, shut, dayOf); `asked`: the first days of the periods asked for. [{ item, period, ...what it said when that one closed }]
      @param {any[]} list @param {Record<string, number>} k @param {any} h @param {any} book @param {any[]} periods */
  function lines(list, k, h, book, periods) {
    const out = [], asked = new Map(periods.map(p => [p.start, p]));
    for (const x of list) {
      const any = said(x, k, h); if (!any && !x.spells.length) continue;
      const every = !!k.EveryPayroll && x.refs.some(c => c.u === k.EveryPayroll);
      if (!every) { const p = asked.get((on(x, k, h, book) || {}).start), s = p && said(x, k, h, book.shut(p)); if (s) out.push({ item: x, period: p, ...s }); continue; }
      for (const p of periods) { const s = said(x, k, h, book.shut(p)); if (s && s.every && s.state === 'approved' && (s.first || book.dayOf(x.time)) <= p.end && (!s.last || s.last >= p.start)) out.push({ item: x, period: p, ...s }); }
    }
    return out;
  }
  /** Which payroll one that counts once is on: { period }, or null while it is on none */
  const on = (x, k, h, book) => { const w = past.where(yeses(x, k, h), { of: book.of, shut: book.shut, since: x.time }); return w && w.period; };

  /** One is written, as `me`: { project: { id, handle, name, currency }, who: { id, handle, name }, amount (below 0 it is taken off), back: it is money they spent, words, says (what it does to a payroll, under its title), about (a home's name), refs: [handles], answers: the hashtag of the task it was spent for, every, first, last, due }.
      What needs nobody else's yes is approved as it is written: { hashtag, waits: whether it waits for somebody, for: [who approves] } */
  async function add(site, me, k, x) {
    const p = await spaces.now(), h = await hands(x.project.id), own = x.who.id === me.id, runs = spaces.runners(p, x.project.id).has(me.id), sure = runs && (!own || h.alone(me.id)), heads = sure ? [me.id] : spaces.heads(p, x.project.id, x.who.id).filter(id => id !== x.who.id);
    const amount = Math.round(N(x.amount) * 100) / 100; if (!amount || Math.abs(amount) > PAYS.most) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
    const names = new Map((await mench.entities(q, { id: [k.PayrollExpense, k.PayrollAdjustment, k.EveryPayroll, k.PayrollStart, k.PayrollEnd, k.todo, k.DueDate, x.project.currency.id, ...heads].filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u])), tag = id => '@' + names.get(N(id)).handle, kind = x.back ? k.PayrollExpense : k.PayrollAdjustment;
    const whom = [own ? '' : x.who.name, x.about].filter(Boolean).join(', '), words = inert(x.words).slice(0, 160), title = whom ? (x.back ? Sx('SayExpenseFor0mi7', "{Expense} for {}: {}", inert(whom), words) : Sx('SayAdjustmentFor7enf', "{Adjustment} for {}: {}", inert(whom), words)) : (x.back ? Sx('SayExpense9d3a', "{Expense}: {}", words) : Sx('SayAdjustment0xrc', "{Adjustment}: {}", words));
    const text = [title, '', ...(x.says ? [x.says, ''] : []), tag(kind) + ' ' + (x.back ? Math.abs(amount) : amount).toFixed(2), tag(x.project.currency.id), ...(x.refs || []).map(r => '@' + r), ...(x.answers ? ['+#' + x.answers] : []), ...(x.every ? [tag(k.EveryPayroll), ...(x.first ? [tag(k.PayrollStart) + ' ' + x.first] : []), ...(x.last ? [tag(k.PayrollEnd) + ' ' + x.last] : [])] : []),
      ...(own ? [] : [';@' + x.who.handle]), tag(k.todo), ...heads.map(id => given.now.mark + tag(id).slice(1)), ...(x.due ? [tag(k.DueDate) + ' ' + x.due] : []), ';@' + x.project.handle].join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, handle: me.handle }, text, language: 'en' });
    if (sure) await tasks.settle({ id: me.id, handle: me.handle, site: site.id }, { task: done.hashtag, state: 'Working' });
    log('[payroll] member ' + me.id + ' logged ' + (x.back ? 'an expense' : 'an adjustment') + (x.every ? ' of every payroll' : '') + ' for project ' + x.project.id + ': #' + done.hashtag + (sure ? '' : ', for ' + heads.length + ' to approve'));
    return { ok: true, hashtag: done.hashtag, waits: !sure, for: heads.filter(id => id !== me.id).map(id => names.get(id).name) };
  }
  /** One is approved, declined or stopped, by whoever may: `to` is 'approve', 'decline' or 'stop'. `says`: what stands in its replies then, given the item */
  async function decide(site, me, k, pid, { item, to }, says = async () => '') {
    const [x] = await read(k, pid, { one: String(item || '').replace(/^#/, '') }), h = await hands(pid), state = { approve: 'Working', decline: 'Cancelled', stop: 'Cancelled' }[to]; if (!x || !state) throw new Say(Sx('SayThatIsNoLongerThere', "That is no longer there"));
    const p = await spaces.now(), how = spaces.stand(p, me.id); if (!how.runs.has(N(pid)) && !(inside(me, APPROVES, how, pid) && spent(x, k))) throw new pub.Refuse(no(p.byId.get(N(pid)).name));      // (who was given what was spent decides nothing else that is paid)
    if (x.who === me.id && !h.alone(me.id)) throw new pub.Refuse(Sx('SayWhatIsYourOwnIsApprovedByWhoeverRunsASpaceAb4vq3', "What is your own is approved by whoever runs {a space} above yours"));
    const by = { id: me.id, handle: me.handle, site: site.id }; if (!(await tasks.settle(by, { task: x.hashtag, state }))) throw new Say(Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    const text = await says(x); if (text) await tasks.settle(by, { task: x.hashtag, text });
    log('[payroll] member ' + me.id + ' said ' + to + ' to #' + x.hashtag); return { ok: true, hashtag: x.hashtag };
  }
  /** Those, as they are shown: titles as they read, and names: Map(item id → { title }) */
  const titles = async list => new Map((list.length ? await present(list.map(x => x.row)) : []).map(c => [N(c.id), c.title || '#' + c.hashtag]));
  return { hands, read, spent, said, lines, on, add, decide, titles, codes: async () => new Map((await currencies()).map(c => [N(c.id), c.code])) };
};
module.exports = Object.assign(make, { inert });
