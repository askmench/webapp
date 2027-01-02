// App 7687070 on mench.com: Payroll (@Payroll). What Mench is, in full: https://mench.com/about
/* The payrolls of a company, made by its skills from what its people did.

     whose           a project has a payroll while it stands under @PayrollProjects, from the day that link says on. It pays the work and the people of that project and of every project under it. A company
                     may have several, one for each country it works in, each in the currency of its project
     when            the skill that holds for the project says how often and by which day (7687070.skill.js): what was done from the 1st to the 15th is paid by the 22nd, and from the 16th to the last
                     day by the 7th of the next month. Its payrolls follow from that by themselves, by the clock of the project (zones.js)
     what it pays    the tasks that were finished, at their fixed payout, and the time that was logged, at each person's rate (7687070.work.js); and what somebody logged and whoever runs the project approved:
                     expenses, and what is paid or taken off besides, once or every time (7687070.items.js)
     what stands     nothing of a payroll is kept apart: it is worked out each time it is opened, from what stood when it closed (7687070.past.js)

   Who sees what: whoever runs the project sees its payroll from its first day, as it grows, and so does whoever is in it and was given the key action @MayRunPayrolls (rights.js): they make a payroll and mark it as paid, and change nothing
   of what somebody is paid. Whoever was given @MayApproveExpenses says yes or no to what people logged as spent there, and sees no payroll. Everyone else sees what it pays them once its last day is over: on the 16th that of the 1st to the 15th.

   On Mench, each written by whoever runs the project, and read only where it was (spaces.js, ran: what an administrator wrote stands after they have left):
     a rate          the person under @PayrollHourlyRate, the project as the number of that link and the amount as its value
     a payroll       an intent that references @Payroll and the project, with @PayrollStart, @PayrollEnd and @PayrollPaidOn and their days: a task of whoever runs the project, due on the day it is paid by.
                     Finished, it was paid. It says what it comes to and what each person is paid (7687070.sheet.js), and so only whoever runs the project reads it. A loop that references @PayrollNextPeriod writes
                     it as soon as its last day is over; whoever runs the project can have it sooner. What is approved or changed after that is written into it until it is paid, and then all it paid back is finished

   The staff of a project, whom its connections brought in and who have no account, is Spaces' to show (spaceView, staffIn): nobody without an account is paid here. */
'use strict';
const Sx = require('../say');
const mench = require('../interactions'), together = require('../together'), spaces = require('../spaces'), zones = require('../zones'), { saysOf } = require('../listed');
const { inside, within, byThen, no } = require('../rights'), MAKES = 'MayRunPayrolls', APPROVES = 'MayApproveExpenses';
const { INCLUDE, MENTION } = require('../ids'), days = require('./7687070.skill'), past = require('./7687070.past'), jobs = require('./7687070.work'), things = require('./7687070.items'), papers = require('./7687070.sheet');
const { FREQS, periodOf, nextOf, beforeOf, allOf, payDaysOf, isDay, addDays, parts } = days, { amountOf, addTo } = jobs, { breakdown, totalOf } = papers;
const N = Number, PAGES = require('../numbers')({ periods: 'PayPeriodsOnAPage', person: 'PayrollsShownOfAPerson' }), TYPED = require('../numbers')({ most: 'LargestAmountTyped' });
const NAMES = ['Payroll', 'PayrollProjects', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment', 'EveryPayroll', 'PayrollHourlyRate', 'ProjectTeamUser', 'PayrollNextPeriod',
  'FixedPayoutCAD', 'FixedPayoutUSD', 'EstimatedMinutes', ...papers.SUMS, 'todo', 'Finished', 'Pending', 'Working', 'Cancelled', 'ArchivedTasks', 'StartAfter', 'DueDate', 'Skill', 'TimeTracked', ...FREQS.map(f => f[1])];
// Who of a space's staff is in it by hand and not by what their connection says: a link of @ProjectTeamUser says that somebody is in it, or was taken out of it
const HAND = require('../named')({ in: 'TeamRolesMember', out: 'ActionTakenOut' });
const low = h => String(h || '').replace(/^[@#]/, '').trim().toLowerCase();

module.exports = ({ q, pool, pub, spacesApp, portfolio, idsOf, OPEN, LIMITS, GRANTED, present, tasks = {}, accounts = async list => new Set(list), read = async () => null, log = () => {}, now = Date.now }) => {      // (read: the words of an intent, as whoever may read it would write them)
  const Say = pub.Say, Refuse = pub.Refuse || Say;
  const ids = async () => { const got = await idsOf(q, NAMES); return Object.fromEntries(NAMES.map(n => [n, N(got[n.toLowerCase()]) || 0])); }, ready = k => !!(k.Payroll && k.PayrollProjects && k.PayrollStart && k.PayrollEnd && k.PayrollPayDate && k.todo);
  const skill = days({ q, ids, pub }), work = jobs({ q, LIMITS, OPEN, GRANTED, present, accounts }), items = things({ q, pool, pub, tasks, present, currencies: () => spacesApp.currencies(), log, now }), sheets = papers({ q, pool, pub, tasks, read, accounts, log });
  const notReady = () => new Say(Sx('SayPayrollIsBeingPreparedTryAgainInAMinute5aza', "{Payroll} is being prepared. Try again in a minute"));

  /* ---------- the payrolls ---------- */
  // The projects with a payroll, each with the first day of its first one
  const started = async k => { const out = new Map(); for (const l of k.PayrollProjects ? await mench.links(q, { entity_in: k.PayrollProjects, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.id, l.entity_out, l.value, l.entity_creator AS creator', 'l.id') : []) if (isDay(l.value)) out.set(N(l.entity_out), l.value); return out; };
  /** The payrolls of a company: those of every project under the one at its top, in the order of its projects, each { id, handle, name, cover, first, currency, code, tree: Set(its projects), people: Set(who is placed in them), rates: Map(person → an hour) }.
      A project under one with a payroll that has a payroll of its own is no part of the other */
  async function company(k, pid) {
    const p = await spaces.now(), held = await started(k); if (!p.byId.has(N(pid))) return []; const top = [N(pid), ...spaces.above(p, pid)].pop(), all = [top, ...spaces.under(p, top, true)], line = all.filter(id => held.has(id)); if (!line.length) return [];
    const of = id => [id, ...spaces.above(p, id)].find(x => held.has(x)) || 0, money = await spacesApp.money(line), rates = new Map(line.map(id => [id, new Map()]));
    for (const l of k.PayrollHourlyRate ? await mench.links(q, { entity_type: INCLUDE, entity_in: k.PayrollHourlyRate, entity_out: mench.SOME, alone: true, num: line }, 'l.num, l.entity_out, l.value', 'l.id') : []) { const v = amountOf(l.value); if (v !== null) rates.get(N(l.num)).set(N(l.entity_out), v); }
    return line.map(id => { const t = p.byId.get(id), tree = new Set(all.filter(x => of(x) === id)), cur = money.get(id) || null;
      return { id, handle: t.handle, name: t.name, cover: t.cover, first: held.get(id), currency: cur, code: cur ? cur.code : '', tree, people: new Set([...tree].flatMap(x => [...p.byId.get(x).people.keys()])), rates: rates.get(id) }; });
  }
  // The intents that stand for payrolls of a project, each by its days: Map(first day + last day → { id, hashtag, by: who wrote it, paid: when it was marked as paid, 0, off: it was cancelled }), by who ran it then or could make them, or changed since by who did
  async function marked(k, pid) {
    const ran = await spaces.ran(pid), made = await byThen(MAKES, pid), by = (who, at) => ran(who, at) || made(who, at), rows = await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: `p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = :payroll AND a.intent_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links b WHERE b.intent_in = p.id AND b.entity_in = :pid AND b.entity_out IS NULL AND b.intent_out IS NULL)
      AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = :start AND s.entity_out IS NULL AND s.intent_out IS NULL)`, given: { payroll: k.Payroll, pid: N(pid), start: k.PayrollStart } }, 'p.id, p.version, p.entity_creator AS creator, c.entity_creator AS hand, p.hashtag', 'p.id', 1000), list = rows.map(r => N(r.id)), out = new Map(); if (!list.length) return out;
    const day = new Map(); for (const l of await mench.links(q, { intent_in: list, entity_in: [k.PayrollStart, k.PayrollEnd], entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value', 'l.id')) day.set(N(l.intent_in) + ':' + N(l.entity_in), String(l.value || '').trim().slice(0, 10));
    const stood = await past.spells(q, list, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean));
    for (const r of rows) { const id = N(r.id), start = day.get(id + ':' + k.PayrollStart), end = day.get(id + ':' + k.PayrollEnd); if (!isDay(start) || !isDay(end) || !(by(r.creator, r.version) || by(r.hand, r.version)) || out.has(start + end)) continue;
      const s = past.standing(stood.get(id), now(), x => x.state === k.Finished && by(x.by, x.id)), last = past.standing(stood.get(id), now()); out.set(start + end, { id, hashtag: r.hashtag, by: N(r.creator), paid: s ? s.from : 0, off: !s && !!last && last.state === k.Cancelled }); }
    return out;
  }
  /** The days of a project's payrolls: { set: what its skill says, zone, first, today, dayOf(moment), of(moment): the period it falls in, on(day), shut(period): when it closes, begins(day): its first moment, all(from, to): every period between, the newest first }.
      A period: { start, end, pay: the day it is paid by, id, hashtag: its intent, by: who wrote it, paid: when it was marked as paid, off: whether it was cancelled, shuts: when it closes } */
  async function bookOf(k, x) {
    const [set, z, marks] = await Promise.all([skill.of(x.id), zones.now(q), marked(k, x.id)]), zone = z.of(x.id), dayOf = at => zones.dayIn(zone, at), mark = p => { const m = marks.get(p.start + p.end), is = m ? { ...p, id: m.id, hashtag: m.hashtag, by: m.by, paid: m.paid || undefined, off: m.off || undefined } : p; return { ...is, shuts: past.closes(is, zone) }; }, on = day => mark(periodOf(set, day));
    return { set, zone, first: x.first, today: dayOf(now()), dayOf, on, of: at => on(dayOf(at)), shut: p => past.closes(p, zone), begins: day => zones.startOf(day, zone), all: (from, to) => allOf(set, from, to).map(mark) };
  }
  // What these payrolls of one project hold: Map(first day → Map(person → { tasks, items })), with what stands beside them. `who`: for one person alone
  async function compute(me, k, co, x, book, periods, who = 0) {
    const [w, list, h] = await Promise.all([work.of(me, k, { id: x.id, all: co, book, periods, who }), items.read(k, x.id, { of: who }), items.hands(x.id)]), theirs = who ? list.filter(i => i.who === who) : list, on = items.lines(theirs, k, h, book, periods), titles = await items.titles(on.map(l => l.item)), codes = await items.codes(), sheets = new Map(periods.map(p => [p.start, new Map()]));
    const row = (start, id) => { const s = sheets.get(start); return s.get(id) || s.set(id, { tasks: [], items: [] }).get(id); };
    for (const l of w.lines) { const { who: id, period, task, ...t } = l; row(period, id).tasks.push(t); }
    for (const l of on) row(l.period.start, l.item.who).items.push(itemOf(l.item, l, titles, codes, x.code));
    return { sheets, unsure: w.unsure, list, h, titles, codes };
  }
  // an item as a page shows it
  const itemOf = (i, s, titles, codes, code) => ({ hashtag: i.hashtag, title: titles.get(i.id) || '#' + i.hashtag, amount: s.amount, cur: s.refs.map(u => codes.get(u)).filter(Boolean).pop() || code, back: s.back || undefined, every: s.every || undefined, first: s.first || undefined, last: s.last || undefined, at: i.time, state: s.state });
  const facesOf = async list => new Map((list.length ? await mench.entities(q, { id: [...new Set(list.map(N))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));

  /* ---------- whose they are ---------- */
  /** The payrolls a member sees something of: the ones they run, the ones they were given to make or to approve expenses for, the ones that pay them, and the ones they logged something for: [{ …, runs, makes, approves, paid }], in the order of their projects */
  async function theirs(me, k) {
    const held = await started(k), p = await spaces.now(), how = await spaces.of(me), out = [], seen = new Set(), kinds = [k.PayrollExpense, k.PayrollAdjustment].filter(Boolean);
    const logged = new Set((held.size && kinds.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: [...held.keys()], entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': me.id, 'p.body': mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links e WHERE e.intent_in = p.id AND e.entity_in = ANY(:kinds::bigint[]) AND e.entity_out IS NULL AND e.intent_out IS NULL)', given: { kinds } }, 'DISTINCT l.entity_in AS id') : []).map(r => N(r.id)));
    for (const pid of held.keys()) { if (seen.has(pid) || !p.byId.has(pid)) continue; const co = await company(k, pid);
      for (const x of co) { seen.add(x.id); const opens = how.opens.has(x.id), runs = opens && how.runs.has(x.id), makes = within(me, MAKES, { id: x.id, runs, opens }), approves = within(me, APPROVES, { id: x.id, runs, opens }), paid = x.people.has(me.id) || logged.has(x.id); if (makes || approves || paid) out.push({ ...x, runs, makes, approves, paid, co }); } }
    return out;
  }
  // may they say yes or no to this item, which stands as `s` says?
  const approvable = (me, k, x, h, i, s) => ((x.runs || (x.approves && items.spent(i, k))) && s.state === 'waiting' && (i.who !== me.id || h.alone(me.id))) || undefined;
  // The one that is asked for among those, else the first
  const pickOf = (all, want) => all.find(x => low(x.handle) === low(want)) || all[0] || null, shown = ({ handle, name, cover, makes, runs, code }) => ({ handle, name, cover, runs: makes, sets: runs || undefined, code });      // (sets: what somebody is paid there is theirs to say)
  // the projects a member runs that have no payroll yet, and could: whose currency is set
  async function without(me, k) { const held = await started(k), mine = (await spacesApp.brief(me)).filter(t => t.runs && !t.archived && !held.has(t.id)), money = await spacesApp.money(mine.map(t => t.id)); return mine.map(t => ({ handle: t.handle, name: t.name, code: (money.get(t.id) || {}).code || '' })); }
  const setOf = async (me, b) => { const s = b.set.skill; return { freq: b.set.freq, pay: b.set.pay, anchor: b.set.anchor || undefined, skill: !s ? undefined : (await spaces.of(me)).opens.has(s.at) ? { hashtag: s.hashtag, title: s.title } : {} }; };      // (a skill of a project they do not open is only said to be there)
  const spanOf = ({ start, end, pay, hashtag, paid, off }) => ({ start, end, pay, hashtag, paid: paid || undefined, off: off || undefined });

  /** GET /api/payroll?space=&start=: a project's payroll, for whoever runs it: what one period pays each person, what waits for approval, what is on every payroll, and what was not finished */
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(); if (!ready(k)) return { ok: true, preparing: true };
    const all = (await theirs(me, k)).filter(x => x.makes), x = pickOf(all, query.space); if (!x) return { ok: true, none: true, others: await without(me, k) };
    const b = await bookOf(k, x), want = isDay(query.start) && query.start >= b.on(b.first).start && query.start <= b.today ? query.start : b.today, period = b.on(want), current = period.start <= b.today && b.today <= period.end;
    const c = await compute(me, k, x.co, x, b, [period]), sheet = c.sheets.get(period.start), live = c.list.map(i => [i, items.said(i, k, c.h)]).filter(([, s]) => s), waits = live.filter(([, s]) => s.state === 'waiting'), every = live.filter(([, s]) => s.every && s.state === 'approved' && !(s.last && s.last < b.today));
    const titles = await items.titles([...waits, ...every].map(([i]) => i)), left = await work.left(me, k, { id: x.id, all: x.co, period }), before = beforeOf(b.set, period), after = nextOf(b.set, period);
    const people = [...new Set([...x.people, ...sheet.keys(), ...waits.map(([i]) => i.who), ...every.map(([i]) => i.who)])], faces = await facesOf([...people, ...left.flatMap(t => t.who), ...c.unsure.flatMap(t => t.who)]), h = id => (faces.get(id) || {}).handle, name = id => (faces.get(id) || {}).name || '', totals = {};
    const rows = [...sheet].map(([id, s]) => ({ handle: h(id), ...s, breakdown: breakdown(s, period.shuts) })).filter(r => r.handle); for (const r of rows) for (const [cur, v] of Object.entries(r.breakdown.net)) addTo(totals, cur, v);
    const said = ([i, s]) => ({ ...itemOf(i, s, titles, c.codes, x.code), who: h(i.who), by: i.by !== i.who ? name(i.by) : undefined, can: approvable(me, k, x, c.h, i, s) });
    return { ok: true, spaces: all.map(shown), space: shown(x), currency: x.currency && { handle: x.currency.handle, name: x.currency.name, code: x.code }, set: await setOf(me, b), today: b.today, first: b.on(b.first).start, period: { ...spanOf(period), current, shut: b.shut(period) <= now(), before: before.end >= b.first ? before.start : '', after: after.start <= b.today ? after.start : '' },
      people: people.map(id => faces.get(id) && { ...faces.get(id), in: x.people.has(id) || undefined, rate: x.rates.has(id) ? x.rates.get(id) : null }).filter(Boolean).sort((a, z) => a.name.localeCompare(z.name)), sheet: rows, totals, waiting: waits.map(said), every: every.map(said),
      left: left.map(t => ({ ...t, who: t.who.map(name).filter(Boolean) })), unsure: c.unsure.map(t => ({ ...t, who: t.who.map(name).filter(Boolean) })), others: await without(me, k) };
  }

  /* Of the payrolls of a project: settled is one that was paid, or that is not to be paid; pending one whose days are over; and the days that are running now have theirs once they are over */
  const settled = p => !!(p.paid || p.off), pending = (p, b) => !settled(p) && p.end < b.today;
  /** GET /api/payroll?view=all: the payrolls of every project this member runs, the newest first, each with how it stands, how many it pays (`people`) of how many there are (`team`), and what it comes to: those that are pending, and what the days that are running now come to so far (`running`); ?done=1: those that
      are settled, ?page= so many of each project further back. `spaces`: each of those projects, with the days that have no payroll yet, and the day the running ones are over */
  async function overview(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(); if (!ready(k)) return { ok: true, preparing: true };
    const all = await theirs(me, k), mine = all.filter(x => x.makes), at = Math.max(0, Math.floor(N(query.page) || 0)), out = { rows: [], spaces: [], pending: 0, settled: 0, page: at, pages: 1 }; if (!mine.length) return { ok: true, none: true, others: await without(me, k) };
    for (const x of mine) {
      const b = await bookOf(k, x), days$ = b.all(b.first, b.today), some = days$.filter(p => settled(p) === !!query.done), list = some.slice(at * PAGES.periods, (at + 1) * PAGES.periods), c = list.length ? await compute(me, k, x.co, x, b, list) : { sheets: new Map(), list: [] }, waits = c.list.map(i => [i, items.said(i, k, c.h)]).filter(([, y]) => y && !y.every && y.state === 'waiting').map(([i]) => b.of(i.time).start);
      out.pending += days$.filter(p => pending(p, b)).length; out.settled += days$.filter(settled).length; out.pages = Math.max(out.pages, Math.ceil(some.length / PAGES.periods));
      for (const p of list) out.rows.push({ space: shown(x), code: x.code, ...spanOf(p), running: p.end >= b.today || undefined, waits: waits.filter(d => d === p.start).length || undefined, team: new Set([...x.people, ...c.sheets.get(p.start).keys()]).size, ...totalOf([...c.sheets.get(p.start).values()].map(s => breakdown(s, p.shuts))) });
      out.spaces.push({ ...shown(x), next: addDays(b.on(b.today).end, 1), none: days$.filter(p => !p.hashtag && !settled(p)).map(({ start, end }) => ({ start, end, running: end >= b.today || undefined })) }); }
    return { ok: true, ...out, rows: out.rows.sort((a, z) => z.start.localeCompare(a.start)), others: await without(me, k) };
  }

  /** For Cash Flow (apps/12779729.js): the payrolls this member makes that are still to be paid, up to one day, the soonest first: [{ space, start, end, pay, h: its intent, net: what it comes to in each currency, guess: its days are not over, so it is told from the last ones }]. What one whose days are
      not over comes to is what the last `of` payrolls of that project came to on average, those that came to nothing left out, or what the one of these days comes to already where that is more @param {any} me @param {string} to @param {number} of */
  async function ahead(me, to, of) {
    const k = await ids(), out = []; if (!me || me.viaKey || !ready(k)) return out;
    for (const x of (await theirs(me, k)).filter(y => y.makes)) {
      const b = await bookOf(k, x), held = b.all(b.first, b.today), over = held.filter(p => p.end < b.today && !p.off), last = over.slice(0, of), open = held.filter(p => !settled(p)), its = held.filter(p => last.includes(p) || open.includes(p)), c = its.length ? await compute(me, k, x.co, x, b, its) : { sheets: new Map() };      // (the newest first, as the work is read)
      const net = p => totalOf([...(c.sheets.get(p.start) || new Map()).values()].map(s => breakdown(s, p.shuts))).net, some = last.map(net).filter(v => Object.values(v).some(x => x > 0)), usual = {}; for (const v of some) for (const [cur, x] of Object.entries(v)) addTo(usual, cur, x / some.length);
      for (const p of open) if (p.end >= b.today) for (const [cur, x] of Object.entries(net(p))) usual[cur] = Math.max(usual[cur] || 0, x);
      const told = p => ({ space: shown(x), start: p.start, end: p.end, pay: p.pay, h: p.hashtag, guess: p.end >= b.today || undefined, net: p.end < b.today ? net(p) : usual });
      for (const p of open) out.push(told(p)); for (let p = nextOf(b.set, b.on(b.today)); p.pay <= to; p = nextOf(b.set, p)) out.push(told(p));
    }
    return out.filter(p => p.pay <= to && Object.values(p.net).some(v => v > 0)).sort((a, z) => a.pay.localeCompare(z.pay));
  }

  /** For Monthly Report (apps/7966592.js): what the payrolls this member makes pay for homes: of every task they pay for, and every expense that was approved, the entities it references ({ refs, day, cur, v, spent: it is an expense, starts: it says when it begins, as every cleaning of a stay does }), finished or
      logged in these days. Of those payrolls alone that had begun by the first of them; null where there is none @param {any} me @param {string} from @param {string} until */
  async function forHomes(me, from, until) {
    const k = await ids(), out = []; if (!me || me.viaKey || !ready(k)) return null; let some = false;
    for (const x of (await theirs(me, k)).filter(y => y.makes && y.first <= from)) {
      const b = await bookOf(k, x), to = until < b.today ? until : b.today; if (to < from) continue; some = true;
      const [w, h, list, codes] = await Promise.all([work.of(me, k, { id: x.id, all: x.co, book: b, periods: b.all(from, to) }), items.hands(x.id), items.read(k, x.id), items.codes()]);
      for (const l of w.lines) if (l.amount) out.push({ task: l.task, day: b.dayOf(l.at), cur: l.cur, v: l.amount });
      for (const i of list) { const s = items.said(i, k, h); if (s && s.back && !s.every && s.state === 'approved') out.push({ refs: s.refs, day: b.dayOf(i.time), cur: s.refs.map(u => codes.get(u)).filter(Boolean).pop() || x.code, v: s.amount, spent: true }); }
    }
    const tasks = [...new Set(out.map(l => l.task).filter(Boolean))], of = new Map(tasks.map(t => [t, []])); if (!some) return null;
    for (const l of tasks.length ? await mench.links(q, { entity_type: MENTION, intent_in: tasks, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id') : []) of.get(N(l.intent_in)).push(N(l.entity_in));
    return out.map(({ task, ...l }) => (task ? { ...l, refs: of.get(task), starts: of.get(task).includes(k.StartAfter) || undefined } : l)).filter(l => l.day >= from && l.day <= until);      // (the days of a payroll may begin before them)
  }

  /** GET /api/payroll?view=mine&space=&page=: what the payrolls of a project pay the member, the newest first, each once its last day is over (whoever runs the project sees the one that is growing too): those that are pending; ?done=1: those that were paid */
  async function history(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(); if (!ready(k)) return { ok: true, preparing: true };
    const all = await theirs(me, k), own = all.filter(x => x.paid), mine = own.length ? own : all.filter(x => x.makes), x = pickOf(mine, query.space); if (!x) return { ok: true, none: true };
    const b = await bookOf(k, x), days$ = b.all(b.first, b.today).filter(p => x.makes || p.end < b.today), c = days$.length ? await compute(me, k, x.co, x, b, days$, me.id) : { sheets: new Map() }, of = p => (c.sheets.get(p.start) || new Map()).get(me.id), some = days$.filter(of), list = some.filter(p => settled(p) === !!query.done), next = b.on(b.today);
    const pages = Math.max(1, Math.ceil(list.length / PAGES.periods)), at = Math.min(Math.max(0, Math.floor(N(query.page) || 0)), pages - 1), part = list.slice(at * PAGES.periods, (at + 1) * PAGES.periods);
    return { ok: true, spaces: mine.map(shown), space: shown(x), person: x.paid, currency: x.currency && { handle: x.currency.handle, name: x.currency.name, code: x.code }, set: await setOf(me, b), today: b.today, rate: x.rates.has(me.id) ? x.rates.get(me.id) : null, pending: some.filter(p => pending(p, b)).length, settled: some.filter(settled).length,
      history: part.map(p => { const s = of(p); return { ...spanOf(p), hashtag: x.makes ? p.hashtag : undefined, current: p.end >= b.today, shut: b.shut(p) <= now(), ...s, breakdown: breakdown(s, p.shuts) }; }), page: at, pages, total: list.length, next: x.makes ? undefined : { start: next.start, end: next.end, seen: addDays(next.end, 1) } };
  }

  /** GET /api/payroll?view=person&person=: what the payrolls this member runs pay one person, for the window of that person in People: { pays: [{ space, rate, due: what their pending ones come to, history: their latest ones, each as in `history`, `more`: whether there are others }] }.
      `none`: this member runs no payroll that pays them */
  async function ofPerson(me, query = {}) {
    if (!me || me.viaKey) return { signin: true };
    const k = await ids(), [u] = ready(k) && low(query.person) ? await mench.entities(q, { named: low(query.person) }, 'id') : [], pays = []; if (!u) return { ok: true, none: true };
    for (const x of (await theirs(me, k)).filter(y => y.makes)) {
      const who = N(u.id), b = await bookOf(k, x), days$ = b.all(b.first, b.today).slice(0, PAGES.periods), sheets = days$.length ? (await compute(me, k, x.co, x, b, days$, who)).sheets : new Map(), due = {};
      const list = days$.filter(p => (sheets.get(p.start) || new Map()).has(who)).map(p => { const s = sheets.get(p.start).get(who); return { ...spanOf(p), current: p.end >= b.today, ...s, breakdown: breakdown(s, p.shuts) }; }); if (!list.length && !x.people.has(who)) continue;
      for (const p of list) if (!settled(p) && !p.current) for (const [cur, v] of Object.entries(p.breakdown.net)) addTo(due, cur, v);
      pays.push({ space: shown(x), rate: x.rates.has(who) ? x.rates.get(who) : null, due, history: list.filter((p, i) => i < PAGES.person || (!settled(p) && !p.current)), more: list.length > PAGES.person || undefined });
    }
    return pays.length ? { ok: true, pays } : { ok: true, none: true };
  }

  /* ---------- what Expenses asks (apps/7703504.js) ---------- */
  /** Which payroll pays what somebody spent for a home: of the company of the projects its connection is shared with (`at`), one in its currency (`cur`), theirs before another; in no such currency, any */
  async function forHome(me, k, { at, cur }) {
    const all = []; for (const pid of at) for (const x of await company(k, pid)) if (x.code && !all.some(y => y.id === x.id)) all.push(x);
    const some = all.filter(x => x.code === cur), list = some.length ? some : all; return list.find(x => x.people.has(me.id)) || list[0] || null;
  }
  // which of what was logged for a payroll this member sees: everybody's where they run or make it, what anybody spent where they approve that, and their own
  const sees = (me, k, x, i) => x.makes || i.who === me.id || i.by === me.id || (x.approves && items.spent(i, k)), whose = (me, x) => ({ of: x.makes || x.approves ? 0 : me.id });
  /** What was logged for a payroll, as far as this member sees it, the newest first, each with how it stands, who may approve it, and the payroll it is on */
  async function logged(me, k, x) {
    const b = await bookOf(k, x), p$ = await spaces.now(), list = await items.read(k, x.id, whose(me, x)), h = await items.hands(x.id), heads = new Map([...new Set(list.map(i => i.who))].map(who => [who, spaces.heads(p$, x.id, who)])), codes = await items.codes(), titles = await items.titles(list), faces = await facesOf([...list.flatMap(i => [i.who, i.by]), ...[...heads.values()].flat()]);
    return list.map(i => { const s = items.said(i, k, h); if (!s || !sees(me, k, x, i)) return null; const p = s.every ? null : items.on(i, k, h, b), was = p ? items.said(i, k, h, b.shut(p)) || s : s;
      return { ...itemOf(i, { ...was, state: s.state }, titles, codes, x.code), refs: s.refs, who: i.who === me.id ? null : faces.get(i.who) || null, by: i.by === i.who ? null : faces.get(i.by) || null, with: heads.get(i.who).filter(id => id !== i.who).map(id => faces.get(id)).filter(Boolean), on: p ? { ...spanOf(p), hashtag: undefined, shut: b.shut(p) <= now() } : null, can: approvable(me, k, x, h, i, s) }; }).filter(Boolean);
  }

  /** How many of what was logged for a payroll, as far as this member sees it, still wait: for a yes, or for the payroll that has them to be paid */
  async function waiting(me, k, x) {
    const [b, h, list] = await Promise.all([bookOf(k, x), items.hands(x.id), items.read(k, x.id, whose(me, x))]);
    return list.filter(i => { const s = items.said(i, k, h), p = s && !s.every && s.state === 'approved' ? items.on(i, k, h, b) : null; return !!s && !s.every && sees(me, k, x, i) && (s.state === 'waiting' || (s.state === 'approved' && !(p && p.paid))); }).length;
  }

  /* ---------- what is changed ---------- */
  /** POST /api/payroll, by whoever runs the project (`decide` of what was spent by whoever was given that as well, `make` and `paid` by whoever was given those):
        start   { space }                                       a payroll for it, from the period that is running
        end     { space, confirmed }                            no payroll any more
        skill   { space, freq, pay: '22, 7', anchor }           how often and by when, where no skill says it yet
        rate    { space, person, rate }                         an hourly rate ('' takes it away)
        item    { space, person, off, amount, note, every, first, last }     paid to somebody, or taken off. A form says `way` (paid, off) and `often` (once, every), the entries of its menus
        decide  { space, item, to: approve | decline | stop }
        make    { space, start }                                the payroll of some days now, without waiting for the loop that makes it
        paid    { space, start, on }                            a payroll was paid, or was not
        staff   { space, person, on, confirmed }                somebody a connection brought in, added to the staff of a space or taken out (Spaces) */
  async function act(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const k = await ids(), what = String(body.do || ''); if (!ready(k)) throw notReady();
    const p = await spaces.now(), t = spaces.find(p, body.space), how = await spaces.of(me), lent = { decide: APPROVES, make: MAKES, paid: MAKES }[what];
    if (!t || !(how.runs.has(t.id) || (lent && inside(me, lent, how, t.id)))) throw new Refuse(!t || !how.opens.has(t.id) ? Sx('SayOnlyWhoeverRunsThisSpaceAndMembersWhoWereGiv0kmd', "Only whoever runs this {space}, and {members} who were given it, see its {payroll}") : lent ? no(t.name) : Sx('SayOnlyWhoeverRunsTheSpaceDoesThis', "Only whoever runs the {space} does this"));
    // what a field says of a person for this project
    const removeAll = async (run, field, who) => { for (const l of await run(`SELECT l.id FROM mench.active_links l WHERE ${saysOf('l', '$1')} AND l.entity_out = $2 AND l.num = $3 ORDER BY l.id`, [field, who, t.id])) await mench.takeBack(run, site.id, me.id, N(l.id)); };
    const link = async (run, field, value, who) => mench.write(run, site.id, me.id, INCLUDE, { entity_in: field, entity_out: who, num: t.id, value });
    const person = async () => { const h = low(body.person), [u] = h ? await mench.entities(q, { named: h }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []; if (!u) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}")); return { id: N(u.id), handle: u.handle, name: u.name }; };
    if (what === 'staff') return staffAct(site, me, k, t, await person(), body, removeAll, link);
    const co = await company(k, t.id), x = co.find(y => y.id === t.id) || null;
    if (what === 'start') {
      if (x) return { ok: true, already: true };
      const money = (await spacesApp.money([t.id])).get(t.id); if (!money || !money.code) throw new Say(Sx('SayChooseTheCurrencyOfThisSpaceInSpacesFirst9hsd', "Choose the currency of this {space} in {Spaces} first"));
      const first = periodOf(await skill.of(t.id), zones.dayIn((await zones.now(q)).of(t.id), now())).start;
      await together(pool, run => mench.write(run, site.id, me.id, INCLUDE, { entity_in: k.PayrollProjects, entity_out: t.id, value: first }));
      log('[payroll] member ' + me.id + ' started the payroll of project ' + t.id + ' from ' + first); return { ok: true, first };
    }
    if (!x) throw new Say(Sx('SayThisSpaceHasNoPayrollYet', "This {space} has no {payroll} yet"));
    if (what === 'end') {
      if (body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      await together(pool, async run => { for (const l of await mench.links(run, { entity_in: k.PayrollProjects, entity_out: t.id, entity_type: INCLUDE, alone: true }, 'id', 'id')) await mench.takeBack(run, site.id, me.id, N(l.id)); });
      log('[payroll] member ' + me.id + ' ended the payroll of project ' + t.id); return { ok: true };
    }
    if (what === 'rate') {
      const u = await person(), s = String(body.rate ?? '').trim(), v = s ? amountOf(s) : null; if (s && (v === null || v < 0 || v > TYPED.most)) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25"));
      if (!(await accounts([u.id])).has(u.id)) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}"));
      await together(pool, async run => { await removeAll(run, k.PayrollHourlyRate, u.id); if (v !== null) await link(run, k.PayrollHourlyRate, String(v), u.id); });
      soon(site, me, k, x, co); return { ok: true };
    }
    const b = await bookOf(k, x);
    if (what === 'skill') {
      if (b.set.skill) throw new Say(Sx('SayASkillSaysItAlreadyChangeItThere1d68', "{A skill} says it already: change it there"));
      const f = FREQS.find(y => y[0] === body.freq); if (!f) throw new Say(Sx('SayChooseHowOftenThePayrollIsMade', "Choose how often the {payroll} is made"));
      return { ok: true, hashtag: await writeSkill(site, me, k, x, f, payDaysOf(f[0], body.pay), isDay(body.anchor) ? body.anchor : '') };
    }
    if (what === 'item') {
      const u = await person(), v = amountOf(body.amount), first = isDay(body.first) ? body.first : '', last = isDay(body.last) ? body.last : '', note = String(body.note || '').trim(); if (v === null || v <= 0) throw new Say(Sx('SayAnAmountIsANumberAbove0SuchAs24503dib', "An amount is a number above 0, such as 24.50"));
      if (!note) throw new Say(Sx('SaySayWhatItIsFor', "Say what it is for")); if (!(await accounts([u.id])).has(u.id)) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}")); if (!x.currency) throw new Say(Sx('SayChooseTheCurrencyOfThisSpaceInSpacesFirst9hsd', "Choose the currency of this {space} in {Spaces} first"));
      if (first && last && last < first) throw new Say(Sx('SayItsLastDayIsBeforeItsFirst', "Its last day is before its first"));
      const done = await items.add(site, me, k, { project: x, who: u, amount: body.off === true || body.way === 'off' ? -v : v, words: note, every: body.every === true || body.often === 'every', first, last }); if (!done.waits) soon(site, me, k, x, co); return done;
    }
    if (what === 'decide') {      // (what was approved says which payroll it is on, read as it stands then)
      const done = await items.decide(site, me, k, x.id, body, async i => { if (body.to !== 'approve') return ''; const h = await items.hands(x.id), [now$] = await items.read(k, x.id, { one: i.hashtag }), s = now$ && items.said(now$, k, h), on = s && !s.every && items.on(now$, k, h, b); return on ? sheets.approved(x, on, s.amount < 0) : ''; });
      soon(site, me, k, x, co); return done;
    }
    if (what === 'make' || what === 'paid') {
      const period = b.on(isDay(body.start) ? body.start : b.today); if (period.start < b.on(b.first).start || period.start > b.today) throw new Say(Sx('SayChooseADayOfThePeriod', "Choose a day of the period"));
      const { hashtag } = await inLine(x.id, async () => sheets.write(site, me, k, x, period, (await compute(me, k, co, x, b, [period])).sheets.get(period.start))); if (what === 'make') return { ok: true, hashtag, already: !!period.hashtag };
      const r = await tasks.setState(site, me, { task: hashtag, state: body.on === false ? 'Pending' : 'Finished' }, true); if (!r || !r.ok) throw new Say((r && r.error) || Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));      // (what it paid is finished by what follows: follows)
      log('[payroll] member ' + me.id + ' marked the payroll of project ' + x.id + ' from ' + period.start + ' as ' + (body.on === false ? 'not paid' : 'paid')); return { ok: true, hashtag };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }
  const handlesOf = async list => { const all = new Map((await mench.entities(q, { id: list.filter(Boolean) }, 'id, handle')).map(u => [N(u.id), '@' + u.handle])); return id => all.get(N(id)); };
  /* ---------- the intents of the payrolls ---------- */
  // What is written of one project's payrolls is written one after the other, so that the last says what stands
  const line = new Map(), inLine = (pid, run) => { const p = (line.get(pid) || Promise.resolve()).catch(() => {}).then(run); line.set(pid, p); return p; };
  /** The payrolls of a project that are still open say what they come to now: { made, changed, … } of each. `loop`: the loop that makes those of the days that are over, where there is none yet */
  const refresh = (site, me, k, x, co, loop = '') => inLine(x.id, async () => {
    const b = await bookOf(k, x), list = b.all(b.first, b.today).slice(0, PAGES.periods).filter(p => !p.paid && !p.off && (p.hashtag ? !loop || p.end < b.today : loop && p.end < b.today)), out = []; if (!list.length) return out;
    const { sheets: each } = await compute(me, k, co, x, b, list); for (const p of list.reverse()) out.push({ period: p, ...await sheets.write(site, me, k, x, p, each.get(p.start), loop) }); return out;
  });
  const soon = (site, me, k, x, co) => { refresh(site, me, k, x, co).catch(e => log('[payroll] the payrolls of project ' + x.id + ' were not written anew: ' + String((e && e.message) || e).slice(0, 200))); };      // (never waited for)
  /** What follows when somebody changes how a task stands (apps/7931624.js). A payroll that was marked as paid finishes what it paid, and one that was not paid after all opens it again; an expense that was approved or declined is in
      the payrolls that are open, or is not */
  async function follows(site, me, id) {
    const k = await ids(); if (!ready(k)) return; const refs = (await mench.links(q, { intent_in: id, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in, l.value', 'l.id')).map(l => ({ u: N(l.entity_in), v: String(l.value || '').trim().slice(0, 10) })), of = u => refs.find(r => u && r.u === u);
    const one = of(k.Payroll) && of(k.PayrollStart), held = one || of(k.PayrollExpense) || of(k.PayrollAdjustment) ? await started(k) : new Map(), at = refs.find(r => held.has(r.u)); if (!at) return;
    const co = await company(k, at.u), x = co.find(y => y.id === at.u); if (!x) return; if (!one) return soon(site, me, k, x, co);
    return inLine(x.id, async () => { const b = await bookOf(k, x), period = b.on(one.v); if (period.id !== N(id)) return; const c = await compute(me, k, co, x, b, [period]); await sheets.write(site, me, k, x, period, c.sheets.get(period.start)); return sheets.settled(site, me, k, x, b, period, { list: c.list, h: c.h, items }); });
  }
  // The skill a payroll is made by, in words for whoever reads it, and in references for this app
  async function writeSkill(site, me, k, x, [freq, born], pay, anchor) {
    const at = await handlesOf([k.Skill, k.Payroll, k[born], k.PayrollPayDays, k.PayrollStartsOn]), says = freq === 'semimonthly' ? [Sx('SayWorkDoneFromThe1stToThe15thOfAMonthIsPaidByD88kx', "Work done from the 1st to the 15th of a month is paid by day {} of the same month.", pay[0]), Sx('SayWorkDoneFromThe16thToTheLastDayOfAMonthIsPai020p', "Work done from the 16th to the last day of a month is paid by day {} of the next month.", pay[1])]
      : freq === 'monthly' ? [Sx('SayWorkDoneInAMonthIsPaidByDayOfTheNextMonth2ad2', "Work done in a month is paid by day {} of the next month.", pay[0])] : [freq === 'weekly' ? Sx('SayWorkDoneInAWeekIsPaidWithinDaysAfterItsLastO214d', "Work done in a week is paid within {} days after its last one.", pay[0]) : Sx('SayWorkDoneInTwoWeeksIsPaidWithinDaysAfterTheir6vmg', "Work done in two weeks is paid within {} days after their last one.", pay[0])];
    const text = [Sx('SayHowThePeopleOfArePaid4ft7', "How the people of {} are paid", x.name), '', ...says, '', at(k.Skill), at(k.Payroll), at(k[born]), at(k.PayrollPayDays) + ' ' + pay.join(', '), anchor && (freq === 'weekly' || freq === 'biweekly') ? at(k.PayrollStartsOn) + ' ' + anchor : '', ';@' + x.handle].filter((l, i, a) => l || (i && a[i - 1])).join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, handle: me.handle }, text, language: 'en' }); log('[payroll] member ' + me.id + ' wrote the skill of the payroll of project ' + x.id + ': #' + done.hashtag); return done.hashtag;
  }
  // A loop that references @PayrollNextPeriod: for each payroll its writer runs (those of the projects its intent names, or every one), the intent of the days that are over, once; one that is still open is written anew
  async function loopRun(site, me, loop, refs = []) {
    const k = await ids(); if (!ready(k)) return { found: [], trouble: [Sx('SayPayrollIsNotReadyOnThisMenchYet2hqm', "{payroll} is not ready on this {Mench} yet")] };
    const mine = (await theirs(me, k)).filter(x => x.runs), some = mine.filter(x => refs.map(N).includes(x.id)), found = [], trouble = [];
    for (const x of some.length ? some : mine) try {
      for (const r of await refresh(site, me, k, x, x.co, loop.hashtag)) if (r.made || r.changed) {
        const says = [r.people === 1 ? Sx('Say1Person17jk', "1 person") : Sx('SayPeople4zq0', "{} people", r.people), Sx('SayH37at', "{} h", r.hours), Sx('SayExpenses62qh', "{expenses} {}", papers.sums(r.expenses, x.code)), Sx('SayTotal104h', "total {}", papers.sums(r.net, x.code))].join(', '), to = [x.handle, sheets.spanOf(r.period), r.hashtag, says];
        found.push(r.made ? Sx('SayMadeThePayrollOfForAs3d3k', "made the {payroll} of @{} for {} as #{}: {}", ...to) : Sx('SayBroughtThePayrollOfForUpToDate5fmz', "brought the {payroll} of @{} for {} up to date, #{}: {}", ...to)); }
    } catch (e) { trouble.push(Sx('SayThePayrollOfWasNotMade3nhf', "the {payroll} of @{} was not made: {}", x.handle, String((e && e.message) || e).slice(0, 160))); }
    return { found, trouble };
  }

  /* ---------- the staff of a space, for Spaces (apps/5734145.js) ---------- */
  // What was said by hand of who is on the staff of these spaces: Map(space + ':' + who → 'in' | 'out')
  async function byHand(k, list) { const out = new Map(); if (k.ProjectTeamUser && list.length) for (const r of await mench.links(q, { entity_type: INCLUDE, entity_in: k.ProjectTeamUser, entity_out: mench.SOME, alone: true, num: list }, 'l.num AS space, l.entity_out, l.value', 'l.id')) out.set(N(r.space) + ':' + N(r.entity_out), HAND.of(r.value)); return out; }
  const onStaff = (t, pid, hand) => { const mark = hand.get(pid + ':' + t.id) || ''; return !!t.genie && (mark === 'in' || (t.spaces.includes(pid) && mark !== 'out')); };
  async function staffAct(site, me, k, t, u, body, removeAll, link) {
    const x = ((await portfolio.teamUsers(me, 30000)) || []).find(y => y.id === u.id), on = body.on === true || body.on === 'true'; if (!x) throw new Say(Sx('SayThatIsNotAStaffMemberYourConnectionsBroughtI4132', "That is not a staff {member} your {connections} brought in"));
    if (on && !x.genie) throw new Say(Sx('SayTurnGenieOnForThemInPeopleFirst0sb9', "Turn {Genie} on for them in {People} first")); if (!on && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
    await together(pool, async run => { await removeAll(run, k.ProjectTeamUser, u.id); if (on !== x.spaces.includes(t.id)) await link(run, k.ProjectTeamUser, on ? HAND.in : HAND.out, u.id); });
    log('[payroll] member ' + me.id + (on ? ' added team entity ' : ' took team entity ') + u.id + (on ? ' to' : ' out of') + ' space ' + t.id); return { ok: true };
  }
  // A space as its line in Spaces opens: the space itself (apps/5734145.js, one), its staff and why each is in it, and the staff Genie is on for that it could take
  async function spaceView(me, handle) {
    const k = await ids(), p = await spacesApp.one(me, handle), pid = p.space.id, staff = await portfolio.teamUsers(me).catch(() => null), hand = await byHand(k, [pid]), there = (staff || []).filter(t => onStaff(t, pid, hand)), conns = new Set(p.connections.map(c => c.handle));
    return { ...p, reading: staff === null, staff: there.map(t => ({ id: t.id, handle: t.handle, name: t.name, job: t.job, via: t.via, how: hand.get(pid + ':' + t.id) === 'in' && !t.spaces.includes(pid) ? 'added' : 'connection' })), others: (staff || []).filter(t => t.genie && !there.includes(t)).map(t => ({ handle: t.handle, name: t.name, job: t.job, via: t.via })),
      off: (staff || []).filter(t => !t.genie && t.via.some(h => conns.has(h))).length, near: p.runs ? await portfolio.zonesNear(me).catch(() => []) : [] };      // (near: the time zones the member's homes stand in, offered first)
  }
  // The staff of each of these spaces, for the list of Spaces: Map(space → [their ids]). Null while they are still being read from the connections
  async function staffIn(me, pids) { const list = pids.map(N); if (!list.length) return new Map(); const staff = await portfolio.teamUsers(me, 1500).catch(() => null); if (!staff) return null; const hand = await byHand(await ids(), list); return new Map(list.map(pid => [pid, staff.filter(t => onStaff(t, pid, hand)).map(t => t.id)])); }
  // Which of these spaces are paid by a payroll, their own or that of one above them: whoever is taken out of one may no longer be paid (apps/5734145.js says so first)
  const paying = async list => { const k = await ids(), held = await started(k), p = await spaces.now(); return new Set(list.map(N).filter(id => [id, ...spaces.above(p, id)].some(x => held.has(x)))); };
  /** The number beside Payroll: the payrolls whose days are over and that are still to be paid. Of the projects whose payrolls a member makes, all of them; for anybody else, those that pay them something, as their intents say */
  async function open(me) {
    const k = me ? await ids() : null; if (!k || !ready(k)) return null; let n = 0; const theirs$ = [];
    for (const x of await theirs(me, k)) { const b = await bookOf(k, x), left = b.all(b.first, b.today).filter(p => pending(p, b)); if (x.makes) n += left.length; else theirs$.push(...left.map(p => p.id).filter(Boolean)); }
    return n + (theirs$.length ? (await mench.links(q, { intent_in: theirs$, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in')).length : 0);
  }
  const quiet = () => Promise.all([...line.values()].map(p => p.catch(() => {})));      // (for a test: all of it is written)

  return { page, history, overview, ahead, ofPerson, act, follows, loopRun, spaceView, staffIn, paying, open, quiet, soon, ids, ready, theirs, company, bookOf, forHome, forHomes, logged, waiting, items, Say };
};
require('../numbers').live(module.exports, { periodOf, nextOf, beforeOf, payDaysOf, amountOf, FREQS, breakdown, get PER_PAGE() { return PAGES.periods; } });
