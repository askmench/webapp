// App 7687070 on mench.com: Payroll (@Payroll).
/* Payroll. A space's payroll, period by period, from what its people did:

   "the manager gets to set the frequency of payroll, which is every 2 weeks, twice a month, or once a month. Even once a
   week is an option. Based on that payroll frequency, all the tasks would translate into payroll ... We pay out our
   payroll for all the work done from the 1st to the 15th ... on the 22nd. All the work done from the 16th to the end of the
   month, we pay out on the 7th of the following month ... The Canadian project would have their payroll, and the US
   project would have their payroll. Each project member's tasks would be aggregated and populated."

   Who is paid: a space's people. Its members (the Mench members placed in it, who run it or not), and its staff: the
   team entities its connections brought in that Genie is on for, by default those of the connections shared with the
   space, and any added or taken out by hand (@SpaceMember says it of them, for that space: `in` or `out`). A team entity goes with their connection: shared with another space, they are on its staff too.

   What a period pays each of them, in the currencies it is in:
     a task finished in the period (the day it was last set to Finished, by the space's own clock: zones.js) that names them: its fixed
       payout (@FixedPayoutCAD or @FixedPayoutUSD), shared equally among the space's people it names;
     a task with no fixed payout ("custom"): the time logged on it in the period (each stretch that ended in it), at the
       person's hourly rate in the space's currency, shared the same way (or, naming none of them, paid to who logged it);
     a reimbursement or an adjustment written for them in this payroll (a reply to the period's intent that references
       @Reimbursement or @PayrollAdjustment with its amount, and them);
     a reimbursement they added themselves in the period (Expenses, apps/7703504.js: an intent of theirs that
       references the space and @Reimbursement with its amount);
     less their rent, every payroll, where one is set for them (@PayrollRent).

   On the ledger, all of it written by whoever runs the space, and read only where it was (spaces.js, ran: what an administrator
   wrote stands after they have left; what they write after leaving is no part of it):
     the frequency          the space stands under one of the choices of @PayrollFrequency: @PayrollWeekly, @PayrollBiweekly,
                            @PayrollSemimonthly or @PayrollMonthly
     the pay days           the space stands under @PayrollPayDays, the value of that link "22,7" (twice a month: the
                            day the first half is paid, then the day of the next month the second half is), "7" once a month
                            (the day of the next month), or the days after a period ends (weekly, every two weeks)
     where weeks start      under @PayrollStartsOn, the value a day (YYYY-MM-DD) a period starts on (weekly, every two weeks)
     notes                  under @PayrollNotes, the value the words
     a person's rate, rent  the person under @PayrollHourlyRate and @PayrollRent, the space as the number and the amount as the value
     a period               an intent, limited to the space, that references @Payroll and the space, with @PayrollStart,
                            @PayrollEnd and @PayrollPaidOn and their days: added by hand, or by a loop that references
                            @PayrollNextPeriod (it then answers the loop in a public reply, as everything a loop writes does)

   What each member sees: `history`, every space they are one of the people of whose payroll is set, its payrolls (the periods
   added) newest first, five a page, each with what it pays them and every line of it. What they paid for a home themselves they say in Expenses, which asks here in which
   payroll it is paid back (paidIn). Whoever runs the space has its own payroll, its members and its tasks beside that. */
const mench = require('../ledger');
const together = require('../together');
const { made } = require('../memory');
const { onList, onLists, saysOf, saysAnyOf } = require('../listed');      // what is said of a space, a person and a task, by the entities that say it
const Sx = require('../say');
const spaces = require('../spaces');                    // who is in a space, who runs it, and who ran it when something was written
const zones = require('../zones');                      // where the days of a space begin and end

const N = Number;
const { INCLUDE, VOID, REPLY } = require('../ids');
const FREQS = [['weekly', 'PayrollWeekly'], ['biweekly', 'PayrollBiweekly'], ['semimonthly', 'PayrollSemimonthly'], ['monthly', 'PayrollMonthly']], DAYS = require('../numbers').choices('PayrollFrequency');      // DAYS: how many days a period has, the number of its link; one with none goes by the calendar
const NAMES = ['Payroll', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollNotes', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment',
  'PayrollHourlyRate', 'PayrollRent', 'ProjectTeamUser', 'PayrollNextPeriod', 'FixedPayoutCAD', 'FixedPayoutUSD', 'todo', 'Finished', 'Pending', 'Working', 'Cancelled',
  'TimeTracked', 'TimeStarted', 'TimeEnded', ...FREQS.map(f => f[1])];

// Who of a space's staff is paid by hand and not by what their connection says: a link of @ProjectTeamUser says that somebody is in it, or was taken out of it
const HAND = require('../named')({ in: 'TeamRolesMember', out: 'ActionTakenOut' });

/* ---------- days ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
const parts = s => String(s).split('-').map(N);
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const addDays = (s, k) => { const [y, m, d] = parts(s); return ymd(y, m, d + k); };
const lastOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dayNum = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);

/* ---------- periods ---------- */
// What a space's payroll settings say, read back: { freq, pay: [days], anchor, notes }
const PAYDAYS = require('../numbers')({ weekly: 'DaysToAWeeklyPayday', biweekly: 'DaysToABiweeklyPayday', semimonthly: 'PaydaysTwiceAMonth', monthly: 'PaydayOnceAMonth' });
// when a period is paid where a space does not say: how many days after it, or which days of the month
const usual = freq => [].concat(freq in PAYDAYS ? PAYDAYS[freq] : PAYDAYS.weekly);
function payDaysOf(freq, value) {
  const got = String(value || '').split(/[^0-9]+/).filter(Boolean).map(N).filter(n => n >= 0 && n <= 60);
  return usual(freq).map((d, i) => got[i] !== undefined ? got[i] : d);
}
// The period a day falls in, with the day it is paid: { start, end, pay }
function periodOf(set, day) {
  const [y, m, d] = parts(day), pay = set.pay || usual(set.freq);
  if (set.freq === 'semimonthly') {
    if (d <= 15) return { start: ymd(y, m, 1), end: ymd(y, m, 15), pay: ymd(y, m, Math.min(pay[0], lastOf(y, m))) };
    return { start: ymd(y, m, 16), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[1], lastOf(y, m + 1))) };
  }
  if (set.freq === 'monthly') return { start: ymd(y, m, 1), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[0], lastOf(y, m + 1))) };
  const len = DAYS.of((FREQS.find(f => f[0] === set.freq) || FREQS[1])[1]) || 14, anchor = isDay(set.anchor) ? set.anchor : '2026-01-05';      // a Monday, unless the space says
  const k = Math.floor((dayNum(day) - dayNum(anchor)) / len), start = addDays(anchor, k * len), end = addDays(start, len - 1);
  return { start, end, pay: addDays(end, pay[0]) };
}
const nextOf = (set, p) => periodOf(set, addDays(p.end, 1));
const beforeOf = (set, p) => periodOf(set, addDays(p.start, -1));

const money = v => Math.round(N(v) * 100) / 100;
const amountOf = v => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(v || '').replace(/,(?=\d{3}\b)/g, '')); return m ? money(m[0].replace(',', '.')) : null; };
const addTo = (bag, cur, v) => { if (!cur || !v) return; bag[cur] = money((bag[cur] || 0) + v); };

// What one payroll pays one person, in parts: the hours of tasks with no fixed payout and what they paid, the tasks with a fixed
// payout, the reimbursements, the adjustments and the rent, each in the currencies it is in; and what it comes to
const PAGES = require('../numbers')({ periods: 'PayPeriodsOnAPage' });
function breakdown(s) {
  const add = (bag, c, v) => { if (!c || !v) return; bag[c] = Math.round(((bag[c] || 0) + v) * 100) / 100; };
  const out = { hours: s.hours || 0, unpriced: s.unpriced || 0, hourly: {}, fixed: { count: 0, paid: {} }, reimbursed: { count: 0, paid: {} }, adjusted: { count: 0, paid: {} }, rent: s.rent || 0, net: s.net || {} };
  for (const t of s.tasks || []) { if (t.custom) add(out.hourly, t.cur, t.amount); else { out.fixed.count++; add(out.fixed.paid, t.cur, t.amount); } }
  for (const x of s.expenses || []) { out.reimbursed.count++; add(out.reimbursed.paid, x.cur, x.amount); }
  for (const x of s.adjustments || []) { out.adjusted.count++; add(out.adjusted.paid, x.cur, x.amount); }
  return out;
}

module.exports = ({ q, pool, pub, spacesApp, portfolio, idsOf, OPEN, LIMITS, GRANTED, present, log = () => {}, now = Date.now }) => {
  const Say = pub.Say, isOpen = at => OPEN.replace('$L', at);
  const zoneOf = async p => (await zones.now(q)).of(p.space.id);      // the clock a space's payroll goes by
  const ids = () => made('the entities of Payroll', async () => {
    const got = await idsOf(q, NAMES), k = {};
    for (const n of NAMES) k[n] = N(got[n.toLowerCase()]) || 0;
    const missing = ['todo'].filter(n => !k[n]);
    if (missing.length) for (const r of await mench.entities(q, { named: missing.map(x => x.toLowerCase()), by: '1' }, 'lower(handle) AS h, min(id) AS id')) k[missing.find(x => x.toLowerCase() === r.h)] = N(r.id);
    return k;
  });
  const ready = k => !!(k.Payroll && k.PayrollFrequency && k.PayrollStart && k.PayrollEnd && k.PayrollPayDate);

  // The space as whoever asks sees it (apps/5734145.js), and whether they run it: only they read and write its payroll
  async function spaceFor(me, handle) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const p = await spacesApp.one(me, handle);
    if (!p.runs) throw new Say(Sx('SayOnlyWhoRunsThisSpaceSeesItsPayroll', "Only who runs this {space} sees its {payroll}"));
    return p;
  }
  // every space a member runs, read together, each as `one` gives it
  const runsAll = async me => (await spacesApp.mine(me)).filter(t => t.runs).map(t => ({ ...t, space: t }));
  // What a field says of each person for the space, the newest: Map person → { value, id }. It is written here, by who runs the
  // space, or by a site administrator, and by nobody else
  async function setFor(field, pid) {
    const out = new Map();
    if (field) for (const r of await mench.links(q, { type: INCLUDE, entity_in: field, entity_out: mench.SOME, alone: true, num: pid }, 'l.id, l.entity_out, l.value', 'l.id')) out.set(N(r.entity_out), { value: r.value, id: N(r.id) });
    return out;
  }
  const choices = k => FREQS.map(f => k[f[1]]).filter(Boolean);      // the four a space stands under one of, once its payroll is set
  // the spaces whose payroll is set: all of them, or those among these
  const withPayroll = async (k, among = null) => new Set((await q(`SELECT DISTINCT l.entity_out FROM mench.links l WHERE ${saysAnyOf('l', '$1::bigint[]')}${among ? ' AND l.entity_out = ANY($2::bigint[])' : ''}`, among ? [choices(k), among] : [choices(k)])).map(r => N(r.entity_out)));
  async function settingsOf(k, p) {
    const pid = p.space.id, says = new Map();
    for (const r of await mench.links(q, { type: INCLUDE, entity_in: [...choices(k), k.PayrollPayDays, k.PayrollStartsOn, k.PayrollNotes].filter(Boolean), alone: true, entity_out: pid }, 'l.entity_in, l.value', 'l.id')) { says.delete(N(r.entity_in)); says.set(N(r.entity_in), r.value || ''); }      // (the newest last)
    const chosen = [...says.keys()].filter(id => choices(k).includes(id)).pop(), freq = chosen ? FREQS.find(x => k[x[1]] === chosen)[0] : '', one = field => says.get(field) || '';
    const payV = one(k.PayrollPayDays), anchor = one(k.PayrollStartsOn), notes = one(k.PayrollNotes);
    return { freq: freq || '', pay: freq ? payDaysOf(freq, payV) : [], anchor: isDay(anchor) ? anchor : '', notes: notes || '', saved: !!freq };
  }

  // A space's people: its members, and its staff (see the top of this file). Those placed in the space itself: who is in a space
  // under it is paid by that one, so nobody is paid twice
  async function peopleOf(me, k, p) {
    const out = [];
    for (const m of p.members) out.push({ id: N(m.id), handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role, how: 'member' });
    const staff = await portfolio.teamUsers(me).catch(() => null), pid = p.space.id;
    const hand = await setFor(k.ProjectTeamUser, pid);
    if (staff) for (const t of staff) {
      const said = hand.get(t.id), mark = said ? HAND.of(said.value) : '';
      const byConn = t.spaces.includes(pid), inIt = mark === 'in' || (byConn && mark !== 'out');
      if (!inIt || !t.genie) continue;
      if (out.some(x => x.id === t.id)) continue;
      out.push({ id: t.id, handle: t.handle, name: t.name, cover: '', kind: 'staff', job: t.job, email: t.email, phone: t.phone, via: t.via, how: mark === 'in' && !byConn ? 'added' : 'connection' });
    }
    return { people: out, staff, reading: staff === null };
  }

  // The periods added for a space: intents that reference @Payroll and the space, with their days, by who ran it then
  async function periodsOf(k, p) {
    const by = await spaces.ran(p.space.id), rows = await mench.intents(q, { body: mench.SOME, if: 'p.id IN (SELECT a.intent_in FROM mench.links a WHERE a.entity_in = :Payroll AND a.intent_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.links b WHERE b.intent_in = p.id AND b.entity_in = :id AND b.entity_out IS NULL AND b.intent_out IS NULL)', given: { Payroll: k.Payroll, id: p.space.id, PayrollStart: k.PayrollStart, PayrollEnd: k.PayrollEnd, PayrollPayDate: k.PayrollPayDate } }, 'p.id, p.version, p.creator, p.hashtag, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time, (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = :PayrollStart AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS start, (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = :PayrollEnd AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS "end", (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = :PayrollPayDate AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS pay', 'p.id DESC', 400);
    const seen = new Set(), out = [];
    for (const r of rows) {
      const start = String(r.start || '').trim(), end = String(r.end || '').trim();
      if (!isDay(start) || !isDay(end) || seen.has(start + end) || !by(r.creator, r.version)) continue;
      seen.add(start + end); out.push({ id: N(r.id), hashtag: r.hashtag, start, end, pay: isDay(String(r.pay || '').trim()) ? String(r.pay).trim() : '', time: r.time });
    }
    return out.sort((a, b) => b.start.localeCompare(a.start));
  }

  // Everything a period pays, person by person
  async function compute(me, k, p, people, period, set) {
    const ids = people.map(x => x.id), byId = new Map(people.map(x => [x.id, x])), cur = p.currency ? p.currency.code : '', zone = await zoneOf(p);
    const from = new Date(zones.startOf(period.start, zone)).toISOString(), to = new Date(zones.startOf(addDays(period.end, 1), zone)).toISOString();
    const rows = ids.length && k.todo && k.Finished ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${isOpen('$5')}) AS open, ${GRANTED('p', '$6')} AS granted, fin.at
        FROM mench.intents p JOIN LATERAL (SELECT l.entity_out AS state, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.intent_in = p.id AND l.intent_out = p.id AND ${onLists('l', '$4::bigint[]')} ORDER BY l.id DESC LIMIT 1) fin ON fin.state = $7
        WHERE p.body IS NOT NULL AND p.id IN (SELECT r.intent_in FROM mench.links r WHERE r.entity_in = ANY($1::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.links t WHERE t.intent_in = p.id AND t.entity_in = $8 AND t.entity_out IS NULL AND t.intent_out IS NULL)
          AND fin.at >= $2::timestamptz AND fin.at < $3::timestamptz ORDER BY fin.at LIMIT 3000`,
      [ids, from, to, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean), LIMITS, me.id, k.Finished, k.todo]) : [];
    const done = rows.filter(r => r.open || N(r.creator) === me.id || r.granted);
    // the time logged in the period, on any task that names one of them or that one of them logged
    const stretches = k.TimeTracked && k.TimeStarted && k.TimeEnded && ids.length ? await q(`SELECT t.intent_in AS task, s.value AS start, e.value AS "end", su.creator AS by
      FROM mench.links t JOIN mench.entities su ON su.id = t.entity_in
        JOIN mench.links s ON s.type = ${INCLUDE} AND s.entity_in = $2 AND s.entity_out = t.entity_in AND s.intent_in IS NULL AND s.intent_out IS NULL
        JOIN mench.links e ON e.type = ${INCLUDE} AND e.entity_in = $3 AND e.entity_out = t.entity_in AND e.intent_in IS NULL AND e.intent_out IS NULL
      WHERE ${onList('t', '$1')} AND t.intent_in IS NOT NULL AND t.intent_out IS NULL
        AND e.value ~ '^\\d{4}-\\d\\d-\\d\\dT' AND e.value::timestamptz >= $4::timestamptz AND e.value::timestamptz < $5::timestamptz
        AND (t.intent_in IN (SELECT r.intent_in FROM mench.links r WHERE r.entity_in = ANY($6::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
          OR su.creator = ANY($6::bigint[]))
      LIMIT 5000`, [k.TimeTracked, k.TimeStarted, k.TimeEnded, from, to, ids]) : [];
    const timedIds = [...new Set(stretches.map(s => N(s.task)))].filter(id => !done.some(r => N(r.id) === id));
    const timedRows = timedIds.length ? (await mench.intents(q, { id: timedIds, body: mench.SOME, given: { limits: LIMITS, me: me.id } }, `p.id, p.hashtag, p.body, p.creator, (${isOpen(':limits')}) AS open, ${GRANTED('p', ':me')} AS granted, NULL AS at`))
      .filter(r => r.open || N(r.creator) === me.id || r.granted) : [];
    const all = [...done, ...timedRows], taskIds = all.map(r => N(r.id));
    const cards = new Map((all.length ? await present(all) : []).map(c => [N(c.id), c]));
    // who each names among the space's people, its payout, its space
    const names = new Map(), payouts = new Map(), groups = new Map();
    if (taskIds.length) {
      for (const r of await mench.links(q, { intent_in: taskIds, entity_in: ids, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in, entity_in')) {
        const l = names.get(N(r.intent_in)) || []; if (!l.includes(N(r.entity_in))) l.push(N(r.entity_in)); names.set(N(r.intent_in), l);
      }
      for (const r of await mench.links(q, { intent_in: taskIds, entity_in: [k.FixedPayoutCAD, k.FixedPayoutUSD].filter(Boolean), entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) {
        const v = amountOf(r.value); if (v !== null) payouts.set(N(r.intent_in), { cur: N(r.entity_in) === k.FixedPayoutCAD ? 'CAD' : 'USD', amount: v });
      }
      const all = (await spaces.now()).byId;                  // the space each is in, where it names one: the first it names
      if (all.size) for (const r of await mench.links(q, { intent_in: taskIds, entity_in: [...all.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in', 'id'))
        if (!groups.has(N(r.intent_in))) groups.set(N(r.intent_in), { handle: all.get(N(r.entity_in)).handle, name: all.get(N(r.entity_in)).name });
    }
    const rate = await setFor(k.PayrollHourlyRate, p.space.id), rent = await setFor(k.PayrollRent, p.space.id);
    const sheet = new Map(people.map(x => [x.id, { person: x, tasks: [], earned: {}, hours: 0, custom: 0, expenses: [], adjustments: [], rent: 0, rate: rate.has(x.id) ? amountOf(rate.get(x.id).value) : null, net: {}, unpriced: 0 }]));
    const tasks = [];
    for (const r of done) {
      const id = N(r.id), card = cards.get(id) || {}, who = (names.get(id) || []).filter(x => byId.has(x)), pay = payouts.get(id);
      const t = { hashtag: r.hashtag, title: card.title || '#' + r.hashtag, finished: r.at, group: groups.get(id) || null, payees: who.map(x => byId.get(x).handle), payout: pay || null, share: null, hours: 0 };
      if (pay && who.length) { t.share = money(pay.amount / who.length); for (const x of who) { const s = sheet.get(x); s.tasks.push({ hashtag: t.hashtag, title: t.title, cur: pay.cur, amount: t.share, finished: t.finished, split: who.length }); addTo(s.earned, pay.cur, t.share); } }
      tasks.push(t);
    }
    // custom tasks: their logged hours
    const hoursOf = new Map();
    for (const s of stretches) { const h = (Date.parse(s.end) - Date.parse(s.start)) / 3600000; if (!(h > 0) || h > 24) continue; const l = hoursOf.get(N(s.task)) || []; l.push({ by: N(s.by), h }); hoursOf.set(N(s.task), l); }
    for (const [id, logs] of hoursOf) {
      if (payouts.has(id)) continue;                                              // a fixed payout pays the task, whatever time it took
      const row = all.find(r => N(r.id) === id); if (!row) continue;
      const card = cards.get(id) || {}, who = (names.get(id) || []).filter(x => byId.has(x)), total = logs.reduce((a, x) => a + x.h, 0);
      let t = tasks.find(x => x.hashtag === row.hashtag);
      if (!t) { t = { hashtag: row.hashtag, title: card.title || '#' + row.hashtag, finished: row.at || null, group: groups.get(id) || null, payees: who.map(x => byId.get(x).handle), payout: null, share: null, hours: 0 }; tasks.push(t); }
      t.hours = Math.round(total * 100) / 100;
      const split = who.length ? who.map(x => [x, total / who.length]) : logs.filter(x => byId.has(x.by)).map(x => [x.by, x.h]);
      for (const [x, h] of split) {
        const s = sheet.get(x); if (!s) continue;
        s.hours += h;
        const amount = s.rate !== null && cur ? money(h * s.rate) : null;
        if (amount === null) s.unpriced += h; else { s.custom = money(s.custom + amount); addTo(s.earned, cur, amount); }
        s.tasks.push({ hashtag: t.hashtag, title: t.title, cur: amount === null ? '' : cur, amount, hours: Math.round(h * 100) / 100, custom: true, split: who.length || 1 });
      }
    }
    // what this payroll adds or takes away for each of them: replies to its intent, by who ran the space then
    const by = await spaces.ran(p.space.id), items = period.id ? (await mench.intents(q, { body: mench.SOME, if: `p.id IN (SELECT r.intent_in FROM mench.links r WHERE r.intent_out = :period AND r.type = ${REPLY} AND r.intent_in IS NOT NULL)`, given: { period: period.id } }, `p.id, p.version, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time, (SELECT json_agg(json_build_object('u', l.entity_in, 'v', l.value)) FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs`, 'p.id')).filter(r => by(r.creator, r.version)) : [];
    const itemCards = new Map((items.length ? await present(items) : []).map(c => [N(c.id), c]));
    for (const it of items) {
      const refs = it.refs || [], kind = refs.find(x => N(x.u) === k.PayrollExpense) ? 'expense' : refs.find(x => N(x.u) === k.PayrollAdjustment) ? 'adjustment' : '';
      if (!kind) continue;
      const v = amountOf((refs.find(x => N(x.u) === (kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment)) || {}).v), who = refs.map(x => N(x.u)).find(x => byId.has(x));
      if (v === null || !who) continue;
      const s = sheet.get(who), line = { hashtag: it.hashtag, note: (itemCards.get(N(it.id)) || {}).title || '', amount: kind === 'expense' ? Math.abs(v) : v, cur, time: it.time };
      s[kind === 'expense' ? 'expenses' : 'adjustments'].push(line); addTo(s.earned, cur, line.amount);
    }
    // the reimbursements its people added themselves (apps/7703504.js): an intent one of its members wrote that references
    // the space and @Reimbursement with its amount, paid back to them in the period it was written in (by the space's clock). One
    // that answers an intent is an expense whoever runs the space added to a payroll, counted above.
    const members = people.filter(x => x.kind === 'member').map(x => x.id);
    const own = k.PayrollExpense && members.length ? await mench.intents(q, { with: { c: 'id' }, body: mench.SOME, creator: members, 'c.time': { from: from }, if: `c.time < :to AND EXISTS (SELECT 1 FROM mench.links e WHERE e.intent_in = p.id AND e.entity_in = :PayrollExpense AND e.entity_out IS NULL AND e.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.links j WHERE j.intent_in = p.id AND j.entity_in = :id AND j.entity_out IS NULL AND j.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.intent_in = p.id AND r.type = ${REPLY} AND r.intent_out IS NOT NULL)`, given: { to, PayrollExpense: k.PayrollExpense, id: p.space.id } }, 'p.id, p.hashtag, p.body, p.creator, c.time, (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = :PayrollExpense AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS v', 'p.id') : [];
    const ownCards = new Map((own.length ? await present(own) : []).map(c => [N(c.id), c]));
    for (const it of own) {
      const v = amountOf(it.v), s = sheet.get(N(it.creator));
      if (v === null || v <= 0 || !s) continue;
      const line = { hashtag: it.hashtag, note: (ownCards.get(N(it.id)) || {}).title || '', amount: v, cur, time: it.time, logged: true };
      s.expenses.push(line); addTo(s.earned, cur, line.amount);
    }
    for (const s of sheet.values()) {
      const r = rent.has(s.person.id) ? amountOf(rent.get(s.person.id).value) : null;
      s.rent = r && r > 0 ? r : 0;
      s.net = { ...s.earned }; if (s.rent && cur) addTo(s.net, cur, -s.rent);
      s.hours = Math.round(s.hours * 100) / 100; s.unpriced = Math.round(s.unpriced * 100) / 100;
    }
    const totals = {}; for (const s of sheet.values()) for (const [c, v] of Object.entries(s.net)) addTo(totals, c, v);
    return { sheet: [...sheet.values()], tasks, totals, currency: cur, from, to };
  }

  // The payroll page: a space (the first the member runs, unless one is asked for), its settings, its periods, the one
  // asked for (or the current one, by its settings), and what it pays
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), mine = (await spacesApp.brief(me)).filter(t => t.runs).map(({ handle, name, cover }) => ({ handle, name, cover }));
    if (!ready(k)) return { ok: true, preparing: true, spaces: mine };
    if (!mine.length) return { ok: true, spaces: [], none: true };
    // the one asked for; else the first whose payroll is set; else the first they run
    const want = String(query.space || '').replace(/^@/, '').toLowerCase();
    let pick = mine.find(x => x.handle.toLowerCase() === want);
    if (!pick) { const set = await withPayroll(k), held = (await spaces.now()).byId, has = new Set([...set].map(id => held.get(id)).filter(Boolean).map(t => t.handle.toLowerCase())); pick = mine.find(x => has.has(x.handle.toLowerCase())) || mine[0]; }
    const p = await spaceFor(me, pick.handle), saved = await settingsOf(k, p);
    // a payroll not set yet is shown as twice a month, paid on the 22nd and the 7th, until it is saved
    const set = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: usual('semimonthly') };
    const { people, reading } = await peopleOf(me, k, p), periods = await periodsOf(k, p), today = zones.dayIn(await zoneOf(p), now());
    let period = null;
    {
      const asked = isDay(query.start) ? periods.find(x => x.start === query.start) || periodOf(set, query.start) : null;
      const cur = periodOf(set, today);
      period = asked || periods.find(x => x.start === cur.start) || cur;
      period = { ...period, ...(periods.find(x => x.start === period.start && x.end === period.end) || {}) };
      period.current = period.start <= today && today <= period.end;
      period.before = beforeOf(set, period).start; period.after = nextOf(set, period).start;
    }
    const rate = await setFor(k.PayrollHourlyRate, p.space.id), rent = await setFor(k.PayrollRent, p.space.id);
    const out = { ok: true, spaces: mine, space: { handle: p.space.handle, name: p.space.name, cover: p.space.cover }, currency: p.currency ? { handle: p.currency.handle, name: p.currency.name, code: p.currency.code } : null,
      settings: set, freqs: FREQS.map(([key, handle]) => ({ key, handle })), periods: periods.map(({ id, time, ...x }) => x), today, reading,
      people: people.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, kind: x.kind, role: x.role, job: x.job, via: x.via, how: x.how,
        rate: rate.has(x.id) ? amountOf(rate.get(x.id).value) : null, rent: rent.has(x.id) ? amountOf(rent.get(x.id).value) : null })) };
    if (period) {
      const c = await compute(me, k, p, people, period, set);
      out.period = { start: period.start, end: period.end, pay: period.pay, hashtag: period.hashtag || null, added: !!period.hashtag, current: !!period.current, before: period.before, after: period.after };
      out.sheet = c.sheet.map(s => ({ handle: s.person.handle, tasks: s.tasks, earned: s.earned, hours: s.hours, unpriced: s.unpriced, custom: s.custom, expenses: s.expenses, adjustments: s.adjustments, rent: s.rent, rate: s.rate, net: s.net }));
      out.tasks = c.tasks; out.totals = c.totals;
    }
    return out;
  }

  // Which payroll of a space pays back what was paid for a home (Expenses, apps/7703504.js): { periods: its payrolls, each { id, start, end, pay }, of: a moment → the one it falls in }, by the
  // space's settings and its clock; null where how often it is paid is not set. `done`: its pay day has come
  async function paidIn(me, handle) {
    const k = await ids(); if (!ready(k)) return null;
    const p = await spacesApp.one(me, handle), set = await settingsOf(k, p); if (!set.freq) return null;
    const zone = await zoneOf(p), today = zones.dayIn(zone, now()), said = ({ id, start, end, pay }) => ({ id, start, end, pay, done: !!pay && pay <= today });
    return { periods: (await periodsOf(k, p)).map(said), of: time => said(periodOf(set, zones.dayIn(zone, Date.parse(time)))) };
  }

  // GET /api/payroll?view=mine&space=&page=: the member's own payroll history in a space, five payrolls a page. The spaces
  // offered: those they are one of the people of whose payroll is set, and those they run
  async function history(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!ready(k)) return { ok: true, preparing: true };
    // which spaces to offer: those whose payroll is set, that they are placed in themselves (who is paid) or run; none such, those
    // they run (the one whose payroll would pay the most people first), so the space's own tabs are there to set one
    const all = await spacesApp.brief(me), set = await withPayroll(k);
    let mine = all.filter(t => set.has(t.id) && (t.runs || t.role)).sort((a, b) => !!b.role - !!a.role);
    if (!mine.length) {
      const runs = all.filter(t => t.runs), staff = await staffIn(me, runs.map(t => t.id)).catch(() => null) || new Map(), size = t => (staff.get(t.id) || []).length;
      mine = runs.sort((a, b) => (size(b) - size(a)) || (b.direct - a.direct));
    }
    if (!mine.length) return { ok: true, spaces: [], none: true };
    const want = String(query.space || '').replace(/^@/, '').toLowerCase(), pick = mine.find(x => x.handle.toLowerCase() === want) || mine[0];
    const p = await spacesApp.one(me, pick.handle), saved = await settingsOf(k, p), sets = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: usual('semimonthly') };
    const m = p.members.find(x => N(x.id) === me.id), person = m ? { id: me.id, handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role } : null;
    const periods = await periodsOf(k, p), zone = await zoneOf(p), today = zones.dayIn(zone, now()), pages = Math.max(1, Math.ceil(periods.length / PAGES.periods));
    const at = Math.min(Math.max(0, Math.floor(N(query.page) || 0)), pages - 1), shown = person && saved.freq ? periods.slice(at * PAGES.periods, at * PAGES.periods + PAGES.periods) : [];
    const lines = await Promise.all(shown.map(async x => {
      const c = await compute(me, k, p, [person], x, sets), s = c.sheet[0] || { tasks: [], expenses: [], adjustments: [], net: {}, earned: {} };
      return { start: x.start, end: x.end, pay: x.pay, hashtag: x.hashtag, current: x.start <= today && today <= x.end, paid: !!x.pay && x.pay <= today,
        net: s.net, rate: s.rate, lines: { tasks: s.tasks, reimbursements: s.expenses, adjustments: s.adjustments, rent: s.rent }, breakdown: breakdown(s) };
    }));
    const cur = p.currency ? { handle: p.currency.handle, name: p.currency.name, code: p.currency.code } : null;
    return { ok: true, view: 'mine', spaces: mine.map(x => ({ handle: x.handle, name: x.name, runs: !!x.runs })),
      space: { handle: p.space.handle, name: p.space.name, cover: p.space.cover }, runs: !!p.runs, currency: cur, settings: { freq: sets.freq, saved: !!saved.freq },
      person: !!person, history: lines, page: at, pages, total: periods.length, perPage: PAGES.periods, today };
  }
  // what a member who runs a space changes in its payroll:
  //   settings  { space, freq, pay: "22,7", anchor, notes }
  //   person    { space, person, rate, rent }              an hourly rate and a rent for one of its people ('' takes it away)
  //   staff     { space, person, on, confirmed }             a team entity added to its staff, or taken out (confirmed)
  //   period    { space, start }                           the period that day falls in, added (once)
  //   item      { space, period, person, kind: 'expense' | 'adjustment', amount, note }
  async function act(site, me, body = {}) {
    const k = await ids();
    if (!ready(k)) throw new Say(Sx('SayPayrollIsBeingPreparedTryAgainInAMinute5aza', "{Payroll} is being prepared. Try again in a minute"));
    const p = await spaceFor(me, body.space), pid = p.space.id, what = String(body.do || '');
    // what a field says: of the space itself, or of a person for this space (`who`)
    const link = async (run, field, value, who = 0) => await mench.write(run, site.id, me.id, INCLUDE, { entity_in: field, entity_out: who || pid, num: who ? pid : null, value: value });
    const voidAll = async (run, field, who = 0) => { for (const l of await run(`SELECT l.id FROM mench.links l WHERE ${saysOf('l', '$1')} AND l.entity_out = $2 AND l.num IS NOT DISTINCT FROM $3 ORDER BY l.id`, [field, who || pid, who ? pid : null])) await mench.takeBack(run, site.id, me.id, N(l.id)); };
    const write = work => together(pool, work);
    if (what === 'settings') {
      const f = FREQS.find(x => x[0] === body.freq);
      if (!f) throw new Say(Sx('SayChooseHowOftenThePayrollIsMade', "Choose how often the {payroll} is made"));
      const pay = payDaysOf(f[0], body.pay).join(','), anchor = isDay(body.anchor) ? body.anchor : '', notes = String(body.notes || '').replace(/\r/g, '').trim().slice(0, 2000);
      const had = await settingsOf(k, p);
      await write(async run => {
        if (had.freq !== f[0]) { for (const id of choices(k)) await voidAll(run, id); await link(run, k[f[1]]); }
        for (const [field, v, was] of [[k.PayrollPayDays, pay, had.pay.join(',')], [k.PayrollStartsOn, anchor, had.anchor], [k.PayrollNotes, notes, had.notes]]) {
          if (!field || v === was) continue;
          await voidAll(run, field); if (v) await link(run, field, v);
        }
      });
      log('[payroll] member ' + me.id + ' set the payroll of space ' + pid + ': ' + f[0] + ' ' + pay);
      return { ok: true };
    }
    if (what === 'person' || what === 'staff') {
      const h = String(body.person || '').replace(/^@/, '').trim(), [u] = h ? await mench.entities(q, { named: h }, 'id, handle') : [];
      if (!u) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}"));
      const uid = N(u.id);
      if (what === 'staff') {
        const staff = await portfolio.teamUsers(me, 30000);
        const t = (staff || []).find(x => x.id === uid);
        if (!t) throw new Say(Sx('SayThatIsNotAStaffMemberYourConnectionsBroughtI4132', "That is not a staff {member} your {connections} brought in"));
        const on = body.on === true || body.on === 'true';
        if (on && !t.genie) throw new Say(Sx('SayTurnGenieOnForThemInPeopleFirst0sb9', "Turn {Genie} on for them in {People} first"));
        if (!on && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
        const byConn = t.spaces.includes(pid);
        await write(async run => { await voidAll(run, k.ProjectTeamUser, uid); if (on !== byConn) await link(run, k.ProjectTeamUser, on ? HAND.in : HAND.out, uid); });
        log('[payroll] member ' + me.id + (on ? ' added team entity ' : ' took team entity ') + uid + (on ? ' to' : ' out of') + ' space ' + pid);
        return { ok: true };
      }
      const { people } = await peopleOf(me, k, p);
      if (!people.some(x => x.id === uid)) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}"));
      const one = v => { if (v === undefined) return undefined; const s = String(v ?? '').trim(); if (!s) return ''; const n = amountOf(s); if (n === null || n < 0 || n > 100000) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25")); return String(n); };
      const rate = one(body.rate), rent = one(body.rent);
      await write(async run => {
        for (const [field, v] of [[k.PayrollHourlyRate, rate], [k.PayrollRent, rent]]) { if (v === undefined || !field) continue; await voidAll(run, field, uid); if (v) await link(run, field, v, uid); }
      });
      return { ok: true };
    }
    if (what === 'period') {
      const set = await settingsOf(k, p);
      if (!set.freq) throw new Say(Sx('SaySetHowOftenThePayrollIsMadeFirst', "Set how often the {payroll} is made first"));
      if (!isDay(body.start)) throw new Say(Sx('SayChooseADayOfThePeriod', "Choose a day of the period"));
      return addPeriod(site, me, k, p, set, periodOf(set, body.start), '');
    }
    if (what === 'item') {
      const periods = await periodsOf(k, p), per = periods.find(x => x.hashtag.toLowerCase() === String(body.period || '').replace(/^#/, '').toLowerCase());
      if (!per) throw new Say(Sx('SayAddThisPayrollFirst', "Add this {payroll} first"));
      const { people } = await peopleOf(me, k, p), h = String(body.person || '').replace(/^@/, '').toLowerCase(), who = people.find(x => x.handle.toLowerCase() === h);
      if (!who) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}"));
      const kind = body.kind === 'adjustment' ? 'adjustment' : 'expense', amount = amountOf(body.amount);      // 'expense': a reimbursement
      if (amount === null || amount === 0 || Math.abs(amount) > 100000 || (kind === 'expense' && amount < 0)) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25"));
      const [type] = await mench.entities(q, { id: kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment }, 'handle, name'), typeH = type.handle;
      const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 120) || type.name;
      // read by who runs the space (@OnlyWhoRunsTheSpace: spaces.js), and by whom it is for
      const text = [Sx('SayFor47q2', "{} for {}: {}", type.name, who.name, note), '@' + typeH + ' ' + amount, (who.id === me.id ? '@' : ';@') + who.handle, '+#' + per.hashtag, ';@' + p.space.handle].join('\n');
      const done = await pub.publish(pool, q, { site, me: { id: me.id }, text, language: 'en' });
      log('[payroll] member ' + me.id + ' added ' + (kind === 'expense' ? 'a reimbursement' : 'an adjustment') + ' to payroll #' + per.hashtag);
      return { ok: true, hashtag: done.hashtag };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }

  // A period's intent, written as whoever adds it: once (a period already added is said to be so)
  async function addPeriod(site, me, k, p, set, period, loopTag) {
    const had = (await periodsOf(k, p)).find(x => x.start === period.start && x.end === period.end);
    if (had) return { ok: true, already: true, hashtag: had.hashtag, period };
    const hs = new Map((await mench.entities(q, { id: [k.Payroll, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate] }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const label = d => { const [y, m, dd] = parts(d); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    const year = parts(period.end)[0], title = Sx('SayPayrollTo9ko1', "{Payroll}: {}, {} to {}, {}", p.space.name, label(period.start), label(period.end), year);
    const text = [title, '@' + hs.get(k.PayrollStart) + ' ' + period.start, '@' + hs.get(k.PayrollEnd) + ' ' + period.end, '@' + hs.get(k.PayrollPayDate) + ' ' + period.pay, '@' + hs.get(k.Payroll), loopTag ? '+#' + loopTag : '', ';@' + p.space.handle].filter(Boolean).join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id }, text, language: 'en' });
    log('[payroll] member ' + me.id + ' added the payroll of space ' + p.space.id + ' for ' + period.start + ' to ' + period.end + ' as #' + done.hashtag + (loopTag ? ', for the loop #' + loopTag : ''));
    return { ok: true, hashtag: done.hashtag, period };
  }

  // A loop that references @PayrollNextPeriod: for each space its writer runs whose payroll is set (those its intent names,
  // or every one), the period today falls in is added once it has begun. What it adds answers the loop.
  async function loopRun(site, me, loop, refs = []) {
    const k = await ids();
    if (!ready(k)) return { found: [], trouble: [Sx('SayPayrollIsNotReadyOnThisLedgerYet8bch', "{payroll} is not ready on this {ledger} yet")] };
    const mine = await runsAll(me), named = await mench.entities(q, { id: refs.map(N) }, 'id, handle');
    const some = mine.filter(p => named.some(n => n.handle.toLowerCase() === p.space.handle.toLowerCase())), found = [], trouble = [];
    for (const p of some.length ? some : mine) {
      try {
        const set = await settingsOf(k, p); if (!set.freq) continue;
        const r = await addPeriod(site, me, k, p, set, periodOf(set, zones.dayIn(await zoneOf(p), now())), loop.hashtag);
        if (!r.already) found.push(Sx('SayAddedThePayrollOfForToAs17av', "added the {payroll} of @{} for {} to {} as #{}", p.space.handle, r.period.start, r.period.end, r.hashtag));
      } catch (e) { trouble.push(Sx('SayThePayrollOfWasNotAdded47pd', "the {payroll} of @{} was not added: {}", p.space.handle, String(e && e.message || e).slice(0, 160))); }
    }
    return { found, trouble };
  }

  // A space as its line in Spaces opens: the space itself (apps/5734145.js, one), its staff and why each is in it, and the staff
  // Genie is on for that it could take
  async function spaceView(me, handle) {
    const k = await ids(), p = await spacesApp.one(me, handle);
    const { people, staff, reading } = await peopleOf(me, k, p), inIt = people.filter(x => x.kind === 'staff'), there = new Set(inIt.map(x => x.id));
    const conns = new Set(p.connections.map(c => c.handle));
    return { ...p, reading, staff: inIt.map(x => ({ id: x.id, handle: x.handle, name: x.name, job: x.job, via: x.via, how: x.how })),
      others: (staff || []).filter(t => t.genie && !there.has(t.id)).map(t => ({ handle: t.handle, name: t.name, job: t.job, via: t.via })),
      off: (staff || []).filter(t => !t.genie && t.via.some(h => conns.has(h))).length, near: p.runs ? await portfolio.zonesNear(me).catch(() => []) : [] };      // (near: the time zones the member's homes stand in, offered first)
  }
  // The staff of each of these spaces, for the list of Spaces: Map(space → [their ids]). Null while they are still being read
  // from the connections
  async function staffIn(me, pids) {
    const k = await ids(), out = new Map(pids.map(p => [N(p), []]));
    if (!out.size) return out;
    const staff = await portfolio.teamUsers(me, 1500).catch(() => null);
    if (!staff) return null;
    const hand = new Map();
    if (k.ProjectTeamUser) for (const r of await mench.links(q, { type: INCLUDE, entity_in: k.ProjectTeamUser, entity_out: mench.SOME, alone: true, num: [...out.keys()] }, 'l.num AS space, l.entity_out, l.value', 'l.id'))
      hand.set(N(r.space) + ':' + N(r.entity_out), HAND.of(r.value));
    for (const pid of out.keys()) out.set(pid, staff.filter(t => { const mark = hand.get(pid + ':' + t.id) || ''; return t.genie && (mark === 'in' || (t.spaces.includes(pid) && mark !== 'out')); }).map(t => t.id));
    return out;
  }
  // Which of these spaces have a payroll set: whoever is taken out of one is no longer paid by it (apps/5734145.js says so first)
  const paying = async list => { const k = await ids(); return !k.PayrollFrequency || !list.length ? new Set() : withPayroll(k, list.map(N)); };
  // the left menu's number for Payroll: the people of the first payroll the member runs, once one is set
  async function count(me) {
    if (!me) return null;
    const k = await ids(); if (!ready(k)) return null;
    // only the spaces whose payroll is set are looked at, the newest set first
    const set = await withPayroll(k);
    if (!set.size) return 0;
    for (const p of await runsAll(me)) {
      if (!set.has(p.space.id)) continue;
      const s = await settingsOf(k, p); if (!s.freq) continue;
      const { people, reading } = await peopleOf(me, k, p);
      return reading ? null : people.length;
    }
    return 0;
  }

  return { page, history, paidIn, act, loopRun, spaceView, staffIn, paying, count, ids, Say };
};
require('../numbers').live(module.exports, { periodOf, nextOf, beforeOf, payDaysOf, amountOf, FREQS, breakdown, get PER_PAGE() { return PAGES.periods; } });
