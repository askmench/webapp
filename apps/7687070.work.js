// App 7687070 on mench.com: Payroll (@Payroll). What a payroll pays for work: the tasks that were finished, and the time that was logged. What Mench is, in full: https://mench.com/about
'use strict';
/* Of the days of a payroll, by the clock of its project:

     a task that was finished in them pays its fixed payout (@FixedPayoutCAD, @FixedPayoutUSD), the last one that whoever ran its project wrote: whoever has a task may change its words, and not what it pays;
     a task with no fixed payout pays the time logged on it in them (each stretch that ended in them), at the hourly rate each person has in this payroll.

   What a fixed payout pays for took its time as well, which is told beside it and moves no amount: the time the person logged on it, or else their part of what the task is expected to take
   (@EstimatedMinutes).

   To whom: of the people the task is given to (given.js), whoever checked its steps or logged time on it; where none of them did, the one of them who finished it; where that was somebody else, all of them,
   in equal parts. Being named in it, or being one of its readers, pays nobody.

   How much: #WorkOutWhatWorkPays says it on Mench, a line for a fixed payout (@PayOfATask), one for hours (@PayOfHours) and one for all that somebody is paid (@PayOfAPerson, breakdown in 7687070.sheet.js), as each stood when the payroll closed
   (sums.js).

   By which payroll, where a company has several (one for each country): the one whose project the task is in, or is under. A task of another project of the company (repairs, supplies) is paid by the payroll in the
   currency of its fixed payout, and its hours by the first payroll the person has a rate in. So no work is paid twice. Work in no project of the company is not paid by it. */
const mench = require('../interactions'), spaces = require('../spaces'), given = require('../given'), past = require('./7687070.past'), time = require('./3898243'), { onList, onLists } = require('../listed');
const { LISTED_INTENT: LISTED } = require('../ids'), { addDays } = require('./7687070.skill');
const N = Number, cents = v => Math.round(N(v) * 100) / 100;
const HOW = 'WorkOutWhatWorkPays', pays = require('../skills').reads({ [HOW]: { sums: { PayOfATask: 'PayoutOfATask, PeoplePaidForATask', PayOfHours: 'HoursLogged, PayrollHourlyRate', PayOfAPerson: 'TasksOfAPayroll, HoursOfAPayroll, ExpensesOfAPayroll, BesidesOfAPayroll, TakenOffAPayroll' } } });
/** What one of its lines comes to, in cents @param {string} what @param {Record<string, number>} values @param {number} [at] when the payroll closed */
const payOf = (what, values, at) => cents(pays.sum(HOW, what, values, { at }) ?? 0);
const amountOf = v => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(v || '').replace(/,(?=\d{3}\b)/g, '')); return m ? cents(m[0].replace(',', '.')) : null; };
const addTo = (bag, cur, v) => { if (!cur || !v) return bag; bag[cur] = cents((bag[cur] || 0) + v); return bag; };

/** Which payroll pays a task: `place` the project it is in, `cur` the currency of its fixed payout ('' where it has none), `who` the person. `all`: the payrolls of the company in their order, each { id, code, tree: Set(its project and those under it), rates: Map(person →), people: Set } */
function payer(all, { place, cur, who }) {
  const own = all.find(x => x.tree.has(place)); if (own) return own.id;
  const some = cur ? all.filter(x => x.code === cur && x.people.has(who)) : all.filter(x => x.rates.has(who));
  return (some[0] || all.find(x => x.people.has(who)) || { id: 0 }).id;
}
/** Who is paid for a task: of the people it is given to (`to`), whoever worked on it (`did`), else whoever finished it (`by`), else all of them */
const paidFor = (to, did, by) => { const some = to.filter(x => did.has(x)); return some.length ? some : to.includes(by) ? [by] : to; };

const make = ({ q, LIMITS, OPEN, GRANTED, present, accounts }) => {
  const WHAT = me => `p.id, p.hashtag, p.body, p.entity_creator AS creator, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', ':me', me.id)} AS granted`;      // (asked each time: whom a project opens to follows its shape, which moves)
  const payouts = k => new Map([[k.FixedPayoutCAD, 'CAD'], [k.FixedPayoutUSD, 'USD']].filter(([id]) => id));
  // the projects of the company a payroll belongs to: those under the one at its top
  const companyOf = (p, id) => { const top = [N(id), ...spaces.above(p, id)].pop(); return new Set([top, ...spaces.under(p, top, true)]); };
  const NAMED = '(SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = ANY(:places::bigint[]) AND s.entity_out IS NULL AND s.intent_out IS NULL)', IS = 'EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_out IS NULL AND t.intent_out IS NULL)';

  /** The lines of some payrolls that follow one another. `me` who asks: the work of others is counted whether they may read it or not, and a task they may not open is told without its words. `id` which payroll, `all` those of the
      company, `book` its days (7687070.js), `periods` the newest first, `who`: what it pays this person, and nobody else.
      { lines: [{ who, period: its first day, task: its number, hashtag, title, place, cur, amount, hours, rate, custom, split, at }], unsure: [the tasks whose payout nobody who runs the project wrote] } */
  async function of(me, k, { id, all, book, periods, who = 0 }) {
    const none = { lines: [], unsure: [] }; if (!periods.length || !k.todo || !k.Finished) return none;
    const mine = all.find(x => x.id === id), p = await spaces.now(), company = companyOf(p, id), from = book.begins(periods[periods.length - 1].start), until = book.begins(addDays(periods[0].end, 1)), asked = new Map(periods.map(x => [x.start, x]));
    const limits = { limits: LIMITS, me: me.id }, places = [...company], WHOSE = who ? ` AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = :who AND ${given.WORKS('w')} AND w.entity_out IS NULL AND w.intent_out IS NULL)` : '';
    // every task of the company that somebody finished in these days, whatever became of it since; and the time that was logged in them
    const ended = await mench.intents(q, { body: mench.SOME, if: `p.id IN (SELECT c.intent_in FROM mench.interactions c WHERE c.entity_type = ${LISTED} AND c.entity_out = :finished AND c.intent_in = c.intent_out AND c.time >= :from AND c.time < :until) AND EXISTS ${NAMED} AND ${IS}${WHOSE}`,
      given: { ...limits, places, todo: k.todo, finished: k.Finished, from: new Date(from), until: new Date(until), who: N(who) } }, WHAT(me), 'p.id', 5000);
    const logged = !k.TimeTracked ? [] : (await mench.links(q, { with: { p: 'intent_in' }, entity_type: LISTED, entity_out: k.TimeTracked, entity_in: who ? N(who) : mench.SOME, intent_out: mench.NONE, 'p.body': mench.SOME, if: `EXISTS ${NAMED} AND ${time.ENDED('l')} >= :from AND ${time.ENDED('l')} < :until`,
      given: { places, from: new Date(from).toISOString(), until: new Date(until).toISOString() } }, 'l.intent_in AS task, l.entity_in AS by, l.value', 'l.id', 5000))
      .map(r => { const s = time.said(r.value); return { task: N(r.task), by: N(r.by), at: Date.parse(s.end), h: time.seconds(s) / 3600 }; }).filter(r => r.h > 0 && r.h <= 24);
    const had = new Set(ended.map(r => N(r.id))), more = [...new Set(logged.map(s => s.task))].filter(x => !had.has(x)), rows = [...ended, ...(more.length ? await mench.intents(q, { id: more, body: mench.SOME, given: limits }, WHAT(me)) : [])], tasks = rows.map(r => N(r.id)); if (!tasks.length) return none;
    // of each: when it was finished, what it says of its payout, the project it is in (the first it names), who has it, and who worked on it
    const money = payouts(k), [stood, says] = await Promise.all([past.spells(q, tasks, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean)), past.says(q, tasks, [...money.keys(), k.EstimatedMinutes].filter(Boolean))]), place = new Map(), to = new Map(), did = new Map(), put = (map, key, v) => { const l = map.get(key) || map.set(key, []).get(key); if (!l.includes(v)) l.push(v); };
    for (const l of await mench.links(q, { intent_in: tasks, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: '(l.entity_in = ANY(:places::bigint[]) OR ' + given.WORKS('l') + ')', given: { places } }, 'l.id, l.intent_in, l.entity_type AS type, l.entity_in', 'l.id')) {
      const t = N(l.intent_in), u = N(l.entity_in); if (company.has(u)) { if (!place.has(t)) place.set(t, u); } else if (given.works(l)) put(to, t, u); }
    const people = await accounts([...new Set([...to.values()].flat())]);      // (a task may be given to an AI model as well, which is paid elsewhere)
    for (const l of await mench.links(q, { entity_type: LISTED, entity_out: k.Finished, intent_out: tasks, if: 'l.intent_in <> l.intent_out' }, 'l.intent_out AS task, l.entity_creator AS by')) put(did, N(l.task), N(l.by));
    for (const s of logged) put(did, s.task, s.by);
    const ran = new Map(), wrote = async x => ran.get(x) || ran.set(x, await spaces.ran(x)).get(x), rates = await past.setFor(q, k.PayrollHourlyRate, id, [...new Set([...mine.people, ...logged.map(s => s.by)])]), sets = await spaces.ran(id);
    const rateOf = (x, period) => { const r = past.stood(rates.get(x) || [], { at: book.shut(period), hand: sets }).pop(); return r ? amountOf(r.v) : null; };
    const seen = rows.filter(r => r.open || r.granted || N(r.creator) === me.id), titles = new Map((seen.length ? await present(seen) : []).map(c => [N(c.id), c.title || '#' + c.hashtag])), tag = new Map(rows.map(r => [N(r.id), r.hashtag])), lines = [], unsure = [];
    const about = t => { const s = p.byId.get(place.get(t)); return { hashtag: titles.has(t) ? tag.get(t) : '', title: titles.get(t) || '', place: s ? { handle: s.handle, name: s.name } : null }; };
    for (const t of tasks) {
      const at = place.get(t), whose = (to.get(t) || []).filter(x => people.has(x)), hand = await wrote(at), done = past.where(stood.get(t), { of: book.of, shut: book.shut, counts: s => s.state === k.Finished }), period = done && asked.get(done.period.start);
      const list = says.get(t).filter(c => money.has(c.u)), payAt = when => { const c = past.stood(list, { at: when, hand }).pop(); return c ? { cur: money.get(c.u), amount: amountOf(c.v) } : list.some(x => !x.gone) ? { unsure: true, cur: money.get(list[list.length - 1].u), amount: amountOf(list[list.length - 1].v) } : null; };
      const spent = (x, when, of) => { const c = past.stood(says.get(t).filter(y => y.u === k.EstimatedMinutes), { at: when }).pop(); return logged.filter(s => s.task === t && s.by === x).reduce((sum, s) => sum + s.h, 0) || (c && amountOf(c.v) || 0) / 60 / of; };
      if (period) { const pay = payAt(book.shut(period)), payees = paidFor(whose, new Set(did.get(t) || []), done.spell.by);
        if (pay && pay.amount) { const theirs = payees.filter(x => payer(all, { place: at, cur: pay.cur, who: x }) === id);
          if (pay.unsure) { if (theirs.length) unsure.push({ ...about(t), cur: pay.cur, amount: pay.amount, who: theirs }); }
          else for (const x of theirs) if (!who || x === N(who)) lines.push({ who: x, period: period.start, task: t, ...about(t), cur: pay.cur, amount: payOf('PayOfATask', { PayoutOfATask: pay.amount, PeoplePaidForATask: payees.length }, book.shut(period)), split: payees.length, hours: cents(spent(x, book.shut(period), payees.length)) || undefined, at: done.spell.from }); } }
      // the hours of a task that pays no fixed amount, each person's own, by the period each stretch ended in
      const sums = new Map(); for (const s of logged) if (s.task === t) { const on = asked.get(book.of(s.at).start), key = on && on.start + ':' + s.by; if (key) sums.set(key, { on, by: s.by, h: ((sums.get(key) || {}).h || 0) + s.h, at: s.at }); }
      for (const { on, by, h, at: last } of sums.values()) { const pay = payAt(book.shut(on)); if ((pay && pay.amount) || payer(all, { place: at, cur: '', who: by }) !== id) continue; const rate = rateOf(by, on);
        lines.push({ who: by, period: on.start, task: t, ...about(t), custom: true, hours: cents(h), rate, cur: rate === null ? '' : mine.code, amount: rate === null || !mine.code ? null : payOf('PayOfHours', { HoursLogged: h, PayrollHourlyRate: rate }, book.shut(on)), split: 1, at: last }); }
    }
    return { lines: lines.sort((a, b) => a.at - b.at), unsure };
  }
  /** The tasks of a payroll that pay something, are due in its days and are not finished, for whoever runs it: nothing is paid for them until they are */
  async function left(me, k, { id, all, period }) {
    const mine = all.find(x => x.id === id), money = payouts(k), closed = [k.Finished, k.Cancelled].filter(Boolean); if (!k.DueDate || !money.size) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.DueDate, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME, if: `left(l.value, 10) >= :start AND left(l.value, 10) <= :end AND l.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' AND EXISTS ${NAMED} AND ${IS}
        AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ANY(:money::bigint[]) AND m.entity_out IS NULL AND m.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND ${onList('a', ':archive')})
        AND coalesce((SELECT x.entity_out FROM mench.active_links x WHERE x.intent_in = p.id AND x.intent_out = p.id AND ${onLists('x', ':states::bigint[]')} ORDER BY x.id DESC LIMIT 1), 0) <> ALL(:closed::bigint[])`,
      given: { limits: LIMITS, me: me.id, start: period.start, end: period.end, places: [...mine.tree], todo: k.todo, money: [...money.keys()], archive: k.ArchivedTasks || 0, states: [k.Pending, k.Working, ...closed].filter(Boolean), closed } }, `${WHAT(me)}, l.value AS due`, 'l.value, p.id', 500), tasks = rows.map(r => N(r.id)); if (!tasks.length) return [];
    const pays = new Map(), to = new Map(); for (const l of await mench.links(q, { intent_in: tasks, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: '(l.entity_in = ANY(:money::bigint[]) OR ' + given.WORKS('l') + ')', given: { money: [...money.keys()] } }, 'l.intent_in, l.entity_type AS type, l.entity_in, l.value', 'l.id')) {
      const t = N(l.intent_in), u = N(l.entity_in); if (money.has(u)) pays.set(t, { cur: money.get(u), amount: amountOf(l.value) }); else to.set(t, [...new Set([...(to.get(t) || []), u])]); }
    const seen = rows.filter(r => r.open || r.granted || N(r.creator) === me.id), titles = new Map((seen.length ? await present(seen) : []).map(c => [N(c.id), c.title || ''])), people = await accounts([...new Set([...to.values()].flat())]);
    return seen.map(r => ({ hashtag: r.hashtag, title: titles.get(N(r.id)) || '#' + r.hashtag, due: r.due, who: (to.get(N(r.id)) || []).filter(x => people.has(x)), ...pays.get(N(r.id)) }));
  }
  return { of, left };
};
module.exports = Object.assign(make, { payer, paidFor, amountOf, addTo, cents, payOf });
