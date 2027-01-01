// App 7687070 on mench.com: Payroll (@Payroll). A payroll as the intent it is: what it says, and what follows once it was paid. What Mench is, in full: https://mench.com/about
'use strict';
/* Every payroll is one intent, a task of whoever runs its project, pending until it is marked as paid:

     Payroll: Superhost USA, Dec 16 to Dec 31, 2026

     @PayrollSumPayout USD 1,234.50                       what it pays everybody together
     @PayrollSumHours 31.5                                how long they worked for it
     @PayrollSumExpenses USD 45.00                        what it pays back
     @Sara USD 620.00: 8 tasks, 20 h, expenses USD 45.00  a line for each it pays

     @PayrollStart 2026-12-16                             its days, and the one it is paid by
     @PayrollEnd 2026-12-31
     @PayrollPaidOn 2027-01-07
     @Payroll
     @todo +@<who runs the project> @DueDate 2027-01-07   (a line each)
     +#<the loop that made it>
     ;@<the project>

   The sums and the line of each person are written by this app, and written anew while the payroll is open, whenever they say something else (write). What anybody else writes in it stays, but for a line that opens with
   the name of a member. No expense is named in it: an intent that a task leads to is a step of it, and a task is not finished before its steps, while these are finished by it. It says what everybody is paid, so it is read by whoever runs the project and by nobody else (spaces.js, @OnlyWhoRunsTheSpace); each of the others sees their own in the app.

   Once it is paid, everything it paid back or took off once is finished, and a reply on each says on which day, how much, and with which payroll. Marked as not paid after all, they wait for it again, and a reply says
   so (settled). */
const Sx = require('../say');
const mench = require('../interactions'), spaces = require('../spaces'), past = require('./7687070.past'), given = require('../given'), { REPLY } = require('../ids'), { parts } = require('./7687070.skill'), { cents, addTo, payOf } = require('./7687070.work');
const N = Number, low = h => String(h || '').replace(/^[@#]/, '').trim().toLowerCase(), SUMS = ['PayrollSumPayout', 'PayrollSumHours', 'PayrollSumExpenses'];

/** What a payroll pays one person, in parts, each in the currencies it is in: the hours that are paid by the hour, the tasks with a fixed payout, what they are paid back, what they are paid besides, what is taken off, and what
    it comes to. `worked`: every hour, those behind a fixed payout too @param {{ tasks: any[], items: any[] }} s @param {number} [at] when the payroll closed */
function breakdown(s, at = 0) {
  const out = { worked: 0, hours: 0, unpriced: 0, hourly: {}, fixed: { count: 0, paid: {} }, back: { count: 0, paid: {} }, added: { count: 0, paid: {} }, off: { count: 0, paid: {} }, net: {} };
  for (const t of s.tasks) {
    out.worked = cents(out.worked + (t.hours || 0));
    if (!t.custom) { out.fixed.count++; addTo(out.fixed.paid, t.cur, t.amount); continue; }
    out.hours = cents(out.hours + t.hours); if (t.amount === null) out.unpriced = cents(out.unpriced + t.hours); else addTo(out.hourly, t.cur, t.amount);
  }
  for (const x of s.items) { const on = x.amount < 0 ? out.off : x.back ? out.back : out.added; on.count++; addTo(on.paid, x.cur, x.amount); }
  for (const c of new Set([out.fixed.paid, out.hourly, out.back.paid, out.added.paid, out.off.paid].flatMap(Object.keys))) out.net[c] = payOf('PayOfAPerson', { TasksOfAPayroll: out.fixed.paid[c] || 0, HoursOfAPayroll: out.hourly[c] || 0, ExpensesOfAPayroll: out.back.paid[c] || 0, BesidesOfAPayroll: out.added.paid[c] || 0, TakenOffAPayroll: -(out.off.paid[c] || 0) }, at);
  return out;
}
/** What a payroll comes to, of everybody it pays: { people, hours, expenses, net } @param {any[]} each their breakdowns */
function totalOf(each) {
  const out = { people: each.length, hours: 0, expenses: {}, net: {} };
  for (const b of each) { out.hours = cents(out.hours + b.worked); for (const [c, v] of Object.entries(b.back.paid)) addTo(out.expenses, c, v); for (const [c, v] of Object.entries(b.net)) addTo(out.net, c, v); }
  return out;
}
// sums of money in one line, and a day, as an intent says them
const sums = (bag, code) => Object.entries(bag).filter(([, v]) => v).map(([c, v]) => c + ' ' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).join(', ') || (code ? code + ' 0.00' : '');
const dayOf = (d, how) => { const [y, m, dd] = parts(d); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', { ...how, timeZone: 'UTC' }); }, short = d => dayOf(d, { month: 'short', day: 'numeric' }), long = d => dayOf(d, { month: 'long', day: 'numeric', year: 'numeric' });
/** What one person is paid, and what for: "USD 620.00: 8 tasks, 20 h, expenses USD 45.00" @param {any} b @param {string} code */
function saysOf(b, code) {
  const what = [!b.fixed.count ? '' : b.fixed.count === 1 ? Sx('Say1Task5avy', "1 {task}") : Sx('SayTasks3pk6', "{} {tasks}", b.fixed.count), b.worked ? Sx('SayH37at', "{} h", b.worked) : '', b.unpriced ? Sx('SayHWithNoRate0lh2', "{} h with no rate", b.unpriced) : '',
    b.back.count ? Sx('SayExpenses62qh', "{expenses} {}", sums(b.back.paid)) : '', b.added.count ? Sx('SayPaidBesides0lim', "paid besides {}", sums(b.added.paid)) : '', b.off.count ? Sx('SayTakenOff7ssa', "taken off {}", sums(b.off.paid)) : ''].filter(Boolean);
  return sums(b.net, code) + (what.length ? ': ' + what.join(', ') : '');
}
/** An intent's words with the lines of this app written anew, under its title @param {string} text @param {string[]} lines @param {(line: string) => boolean} ours which of its lines are this app's @param {string} [loop] the loop it answers now */
function woven(text, lines, ours, loop = '') {
  const [title, ...all] = String(text).replace(/\r/g, '').split('\n'); let rest = all.filter(l => !ours(l));
  if (loop && !rest.some(l => low(l.trim().replace(/^\+/, '')) === low(loop))) { rest = rest.filter(l => !/^\+#/.test(l.trim())); const at = rest.findIndex(l => /^;@/.test(l.trim())); rest.splice(at < 0 ? rest.length : at, 0, '+#' + loop); }
  return [title, '', ...lines, '', ...rest].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

/* `accounts`: which of some entities are members; `read`: the words of an intent as whoever may read it would write them (server.js) */
const make = ({ q, pool, pub, tasks, read, accounts, log = () => {} }) => {
  const handles = async list => { const all = new Map((await mench.entities(q, { id: [...new Set(list.map(N).filter(Boolean))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u])); return { at: id => (all.has(N(id)) ? '@' + all.get(N(id)).handle : ''), name: id => (all.get(N(id)) || {}).name || '' }; };
  const spanOf = p => Sx('SayTo8r1h', "{} to {}, {}", short(p.start), short(p.end), parts(p.end)[0]);

  /** A payroll's intent says what it comes to: written where there is none yet, and written anew where it says something else. `sheet`: Map(person → { tasks, items }); `loop`: the loop that makes it
      { hashtag, made, changed } */
  async function write(site, me, k, x, period, sheet, loop = '') {
    const each = [...sheet].map(([id, s]) => ({ id, b: breakdown(s, period.shuts) })), heads = spaces.heads(await spaces.now(), x.id), who = heads.length ? heads : [me.id], u = await handles([...SUMS.map(h => k[h]), k.Payroll, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate, k.todo, k.DueDate, ...who, ...each.map(e => e.id)]);
    const all = totalOf(each.map(e => e.b)), said = [sums(all.net, x.code), String(all.hours), sums(all.expenses, x.code)];
    const lines = [...SUMS.map((h, i) => (k[h] ? u.at(k[h]) + ' ' + said[i] : '')), ...each.filter(e => u.at(e.id)).sort((a, b) => u.name(a.id).localeCompare(u.name(b.id))).map(e => u.at(e.id) + ' ' + saysOf(e.b, x.code))].filter(Boolean), by = { id: me.id, handle: me.handle };
    if (!period.hashtag) {
      const text = [Sx('SayPayrollTo9ko1', "{Payroll}: {}, {} to {}, {}", x.name, short(period.start), short(period.end), parts(period.end)[0]), '', ...lines, '', u.at(k.PayrollStart) + ' ' + period.start, u.at(k.PayrollEnd) + ' ' + period.end, u.at(k.PayrollPayDate) + ' ' + period.pay, u.at(k.Payroll), u.at(k.todo), ...who.map(id => given.now.mark + u.at(id).slice(1)), u.at(k.DueDate) + ' ' + period.pay, ...(loop ? ['+#' + loop] : []), ';@' + x.handle].join('\n');
      const done = await pub.publish(pool, q, { site, me: by, text, language: 'en' }); log('[payroll] member ' + me.id + ' made the payroll of project ' + x.id + ' for ' + period.start + ' to ' + period.end + ' as #' + done.hashtag + (loop ? ', for the loop #' + loop : '')); return { hashtag: done.hashtag, made: true, ...all };
    }
    const src = await read(site, period.hashtag, me) || (period.by ? await read(site, period.hashtag, { id: period.by }) : null); if (!src) return { hashtag: period.hashtag, ...all };      // (whoever approves what was spent changes what it comes to, and need not be one who reads it)
    const first = l => low((/^@(\S+)/.exec(l.trim()) || [])[1]), its = [k.Payroll, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate, k.todo, k.DueDate], opens = [...new Set(String(src.text).split('\n').slice(1).map(first).filter(Boolean))], named = (opens.length ? await mench.entities(q, { named: opens }, 'id, handle') : []).filter(r => !its.includes(N(r.id)));
    const members = await accounts(named.map(r => N(r.id))), ours = new Set([...named.filter(r => members.has(N(r.id))).map(r => low(r.handle)), ...SUMS.map(h => low(u.at(k[h])))].filter(Boolean));
    const text = woven(src.text, lines, l => ours.has(first(l)), loop); if (text === String(src.text).trimEnd()) return { hashtag: period.hashtag, ...all };
    await pub.publish(pool, q, { site, me: by, text, edit: period.id, trusted: true, language: 'en' }); return { hashtag: period.hashtag, changed: true, ...all };
  }

  /** What a payroll paid once, now that it is paid: finished, with a reply that says so. And where it is not paid after all, the same back. `list`: every item of its project, `h` whose word counts, `items` 7687070.items.js; how many changed */
  async function settled(site, me, k, x, b, period, { list, h, items }) {
    const by = { id: me.id, handle: me.handle, site: site.id }, told = new Set((list.length && period.id ? await mench.links(q, { with: { p: 'intent_in' }, entity_type: REPLY, intent_out: list.map(i => i.id), 'p.body': mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.intent_out = :payroll)', given: { payroll: period.id } }, 'DISTINCT l.intent_out') : []).map(l => N(l.intent_out))); let count = 0;
    const codes = await items.codes(), sum = s => sums({ [s.refs.map(e => codes.get(e)).filter(Boolean).pop() || x.code]: Math.abs(s.amount) }), leads = '\n\n#' + period.hashtag;
    for (const i of list) {
      const on = items.on(i, k, h, b), is = past.standing(i.spells, Infinity), finished = !!is && is.state === k.Finished; if (!on || on.start !== period.start) continue;
      const s = items.said(i, k, h, b.shut(period)); if (!s || s.every || s.state !== 'approved') continue;
      if (period.paid) { if (finished && told.has(i.id)) continue; const day = long(b.dayOf(period.paid));
        await tasks.settle(by, { task: i.hashtag, state: finished ? '' : 'Finished', text: (s.amount < 0 ? Sx('SayTakenOffOnWithThePayrollOf9pvq', "Taken off on {}, with the {payroll} of {}, {}: {}.", day, x.name, spanOf(period), sum(s)) : Sx('SayPaidOnWithThePayrollOf5a2x', "Paid on {}, with the {payroll} of {}, {}: {}.", day, x.name, spanOf(period), sum(s))) + leads }); }
      else { if (!finished || !told.has(i.id)) continue; await tasks.settle(by, { task: i.hashtag, state: 'Working', text: Sx('SayThePayrollOfWasNotPaidAfterAllThisWaitsForIt5x2v', "The {payroll} of {}, {}, was not paid after all. This waits for it again.", x.name, spanOf(period)) + leads }); }
      count++;
    }
    if (count) log('[payroll] member ' + me.id + (period.paid ? ' finished ' : ' opened again ') + count + ' of what #' + period.hashtag + ' paid'); return count;
  }
  /** What stands in the replies of something that was approved: with which payroll it is paid, and by when @param {any} x @param {any} period */
  const approved = (x, period, off) => off ? Sx('SayApprovedItIsTakenOffThePayrollOfPaidBy9o0s', "Approved. It is taken off the {payroll} of {}, {}, paid by {}.", x.name, spanOf(period), long(period.pay)) : Sx('SayApprovedItIsOnThePayrollOfPaidBy8job', "Approved. It is on the {payroll} of {}, {}, paid by {}.", x.name, spanOf(period), long(period.pay));
  return { write, settled, approved, spanOf };
};
module.exports = Object.assign(make, { SUMS, breakdown, totalOf, sums, saysOf, woven });
