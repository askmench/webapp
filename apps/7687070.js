// App 7687070 on mench.com: Payroll (@Payroll), as it was named on 15 December 2026. Until then this file was payroll.js.
/* Payroll (Shervin, 14 December 2026, 4:37 and 4:44 pm). A project's payroll, period by period, from what its people did:

   "the manager gets to set the frequency of payroll, which is every 2 weeks, twice a month, or once a month. Even once a
   week is an option. Based on that payroll frequency, all the tasks would translate into payroll ... We pay out our
   payroll for all the work done from the 1st to the 15th ... on the 22nd. All the work done from the 16th to the end of the
   month, we pay out on the 7th of the following month ... The Canadian project would have their payroll, and the US
   project would have their payroll. Each project member's tasks would be aggregated and populated."

   Who is paid: a project's people. Its members (the Mench members placed in it, who run it or not), and its team: the
   team users its connections brought in that Genie is on for, by default those of the connections shared with the
   project, and any added or taken out by hand (a link from the project to the team user under @ProjectTeamUser, `in` or
   `out`). A team user goes with their connection: shared with another project, they are in its team too.

   What a period pays each of them, in the currencies it is in:
     a task finished in the period (the day it was last set to Finished, in Vancouver time) that names them: its fixed
       payout (@FixedPayoutCAD or @FixedPayoutUSD), shared equally among the project's people it names;
     a task with no fixed payout ("custom"): the time logged on it in the period (each stretch that ended in it), at the
       person's hourly rate in the project's currency, shared the same way (or, naming none of them, paid to who logged it);
     a reimbursement or an adjustment written for them in this payroll (a reply to the period's post that references
       @PayrollExpense or @PayrollAdjustment with its amount, and them);
     a reimbursement they added themselves in the period (Reimbursements, apps/7687070.reimburse.js: a post of theirs that
       references the project and @PayrollExpense with its amount; until 16 December 2026 the app Expenses);
     less their rent, every payroll, where one is set for them (@PayrollRent).

   On the ledger, all of it written by whoever runs the project, and read only where it was:
     the frequency          a link from the project to @PayrollWeekly, @PayrollBiweekly, @PayrollSemimonthly or @PayrollMonthly (type @PayrollFrequency)
     the pay days           a link from the project to @Payroll (type @PayrollPayDays), its value "22,7" (twice a month: the
                            day the first half is paid, then the day of the next month the second half is), "7" once a month
                            (the day of the next month), or the days after a period ends (weekly, every two weeks)
     where weeks start      @PayrollStartsOn, its value a day (YYYY-MM-DD) a period starts on (weekly, every two weeks)
     notes                  @PayrollNotes, its value the words
     a person's rate, rent  links from the project to them under @PayrollHourlyRate and @PayrollRent, the amount as the value
     a period               a post, limited to the project, that references @Payroll and the project, with @PayrollStart,
                            @PayrollEnd and @PayrollPayDate and their days: added by hand, or by a loop that references
                            @PayrollNextPeriod (it then answers the loop in a public reply, as everything a loop writes does)

   What each member sees (Shervin, 16 December 2026, 4:29 am: "Merge the expenses app into the payroll app by having two
   sections ... the payroll history. It would basically be the first thing they see ... the last 5 payrolls, and then they
   can scroll to more ... 5 payrolls per page, they would see the total payroll payout, and then they can click to expand
   upon that and see the breakdown of that payout: how many hours, how much reimbursement, etc., through all the
   transactions ... That's their history of payroll that they earn as employees, and it's going to be an app that they use
   to just view their payroll, log expenses, and get paid back, all in one place."): `history`, every project they are one
   of the people of whose payroll is set, its payrolls (the periods added) newest first, five a page, each with what it pays
   them and every line of it; and under it their reimbursements, with the form that adds one. Whoever runs the project has
   its own payroll, its team members and its tasks beside that, as before. */
const Sx = require('../say');
const reimbursements = require('./7687070.reimburse');

const N = Number;
const INCLUDE = 4230, VOID = 44395, REPLY = 31834;
const FREQS = [['weekly', 'PayrollWeekly', 7], ['biweekly', 'PayrollBiweekly', 14], ['semimonthly', 'PayrollSemimonthly', 0], ['monthly', 'PayrollMonthly', 0]];
const NAMES = ['Payroll', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollNotes', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment',
  'PayrollHourlyRate', 'PayrollRent', 'ProjectTeamUser', 'PayrollNextPeriod', 'FixedPayoutCAD', 'FixedPayoutUSD', 'todo', 'workspace', 'Finished', 'Pending', 'Working', 'Cancelled',
  'TimeTracked', 'TimeStarted', 'TimeEnded', ...FREQS.map(f => f[1])];
const ZONE = 'America/Vancouver';

/* ---------- days ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
const parts = s => String(s).split('-').map(N);
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const addDays = (s, k) => { const [y, m, d] = parts(s); return ymd(y, m, d + k); };
const lastOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dayNum = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);
// minutes a zone is ahead of UTC at a moment, and the moment a day starts there
function offsetOf(ms, zone) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms));
  const g = t => N((p.find(x => x.type === t) || {}).value);
  return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - Math.floor(ms / 1000) * 1000) / 60000;
}
function dayStarts(s, zone = ZONE) {
  const [y, m, d] = parts(s), base = Date.UTC(y, m - 1, d);
  let t = base - offsetOf(base, zone) * 60000;
  const again = base - offsetOf(t, zone) * 60000; if (again !== t) t = again;
  return t;
}
const todayIn = (ms, zone = ZONE) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

/* ---------- periods ---------- */
// What a project's payroll settings say, read back: { freq, pay: [days], anchor, notes }
const DEFAULT_PAY = { weekly: [7], biweekly: [7], semimonthly: [22, 7], monthly: [7] };
function payDaysOf(freq, value) {
  const got = String(value || '').split(/[^0-9]+/).filter(Boolean).map(N).filter(n => n >= 0 && n <= 60);
  const want = DEFAULT_PAY[freq] || [7];
  return want.map((d, i) => got[i] !== undefined ? got[i] : d);
}
// The period a day falls in, with the day it is paid: { start, end, pay }
function periodOf(set, day) {
  const [y, m, d] = parts(day), pay = set.pay || DEFAULT_PAY[set.freq] || [7];
  if (set.freq === 'semimonthly') {
    if (d <= 15) return { start: ymd(y, m, 1), end: ymd(y, m, 15), pay: ymd(y, m, Math.min(pay[0], lastOf(y, m))) };
    return { start: ymd(y, m, 16), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[1], lastOf(y, m + 1))) };
  }
  if (set.freq === 'monthly') return { start: ymd(y, m, 1), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[0], lastOf(y, m + 1))) };
  const len = set.freq === 'weekly' ? 7 : 14, anchor = isDay(set.anchor) ? set.anchor : '2026-01-05';      // a Monday, unless the project says
  const k = Math.floor((dayNum(day) - dayNum(anchor)) / len), start = addDays(anchor, k * len), end = addDays(start, len - 1);
  return { start, end, pay: addDays(end, pay[0]) };
}
const nextOf = (set, p) => periodOf(set, addDays(p.end, 1));
const beforeOf = (set, p) => periodOf(set, addDays(p.start, -1));

// a currency user's three letters
const CODES = { usdollars: 'USD', canadiandollars: 'CAD', euro: 'EUR', australiandollar: 'AUD', britishpound: 'GBP', poundsterling: 'GBP', mexicanpeso: 'MXN', japaneseyen: 'JPY' };
const codeOf = c => !c ? '' : CODES[String(c.handle).toLowerCase()] || (String(c.name || c.handle).match(/[A-Z]{3}/) || [String(c.handle).slice(0, 3).toUpperCase()])[0];
const money = v => Math.round(N(v) * 100) / 100;
const amountOf = v => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(v || '').replace(/,(?=\d{3}\b)/g, '')); return m ? money(m[0].replace(',', '.')) : null; };
const addTo = (bag, cur, v) => { if (!cur || !v) return; bag[cur] = money((bag[cur] || 0) + v); };

// What one payroll pays one person, in parts: the hours of tasks with no fixed payout and what they paid, the tasks with a fixed
// payout, the reimbursements, the adjustments and the rent, each in the currencies it is in; and what it comes to
const PER_PAGE = 5;
function breakdown(s) {
  const add = (bag, c, v) => { if (!c || !v) return; bag[c] = Math.round(((bag[c] || 0) + v) * 100) / 100; };
  const out = { hours: s.hours || 0, unpriced: s.unpriced || 0, hourly: {}, fixed: { count: 0, paid: {} }, reimbursed: { count: 0, paid: {} }, adjusted: { count: 0, paid: {} }, rent: s.rent || 0, net: s.net || {} };
  for (const t of s.tasks || []) { if (t.custom) add(out.hourly, t.cur, t.amount); else { out.fixed.count++; add(out.fixed.paid, t.cur, t.amount); } }
  for (const x of s.expenses || []) { out.reimbursed.count++; add(out.reimbursed.paid, x.cur, x.amount); }
  for (const x of s.adjustments || []) { out.adjusted.count++; add(out.adjusted.paid, x.cur, x.amount); }
  return out;
}

module.exports = ({ q, pool, pub, pms, portfolio, idsOf, OPEN, LIMITS, GRANTED, present, admins = new Set(), photoKind = 4260, log = () => {}, now = Date.now }) => {
  const Say = pub.Say, isOpen = at => OPEN.replace('$L', at);
  const rb = reimbursements({ q, pool, pub, pms, portfolio, idsOf, present, codeOf, amountOf, photoKind, log });
  let kept = null;
  async function ids() {
    if (kept && now() - kept.at < 600000 && kept.k.payroll) return kept.k;
    const got = await idsOf(q, NAMES), k = {};
    for (const n of NAMES) k[n] = N(got[n.toLowerCase()]) || 0;
    const missing = ['todo', 'workspace'].filter(n => !k[n]);
    if (missing.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [missing.map(x => x.toLowerCase())])) k[missing.find(x => x.toLowerCase() === r.h)] = N(r.id);
    kept = { at: now(), k };
    return k;
  }
  const ready = k => !!(k.Payroll && k.PayrollFrequency && k.PayrollStart && k.PayrollEnd && k.PayrollPayDate);

  // The project as whoever asks sees it (apps/3900164.js), and whether they run it: only they read and write its payroll
  async function projectFor(me, handle) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    const p = await pms.project(me, handle);
    if (!p.runs) throw new Say(Sx('SayOnlyWhoRunsThisTeamSeesItsPayroll', "Only who runs this team sees its payroll"));
    return p;
  }
  // who writes for a project: its maker, its administrators and the site's
  const runnersOf = p => new Set([p.project.creator, ...[...admins].map(N), ...p.members.filter(m => m.role === 'admin' || m.role === 'maker').map(m => N(m.id))].filter(Boolean));

  // The newest link of a type from the project to each user it points at, written by one of these: Map user id → { value, id }
  async function setFrom(type, pid, by, to = null) {
    const out = new Map();
    if (!type) return out;
    for (const r of await q(`SELECT id, user_out, value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND creator = ANY($3::bigint[])${to ? ' AND user_out = $4' : ''} ORDER BY id`,
      to ? [type, pid, [...by], to] : [type, pid, [...by]])) out.set(N(r.user_out), { value: r.value, id: N(r.id) });
    return out;
  }
  async function settingsOf(k, p, by) {
    const pid = p.project.id, f = await setFrom(k.PayrollFrequency, pid, by), last = [...f.entries()].sort((a, b) => b[1].id - a[1].id)[0];
    const freq = last ? (FREQS.find(x => k[x[1]] === last[0]) || [])[0] : '';
    const one = async type => { const m = await setFrom(type, pid, by, k.Payroll); const x = m.get(k.Payroll); return x ? x.value : ''; };
    const payV = await one(k.PayrollPayDays), anchor = await one(k.PayrollStartsOn), notes = await one(k.PayrollNotes);
    return { freq: freq || '', pay: freq ? payDaysOf(freq, payV) : [], anchor: isDay(anchor) ? anchor : '', notes: notes || '', saved: !!freq };
  }

  // A project's people: its members, and its team (see the top of this file)
  async function peopleOf(me, k, p, by) {
    const out = [];
    for (const m of p.members) out.push({ id: N(m.id), handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role, how: 'member' });
    const team = await portfolio.teamUsers(me).catch(() => null), pid = p.project.id;
    const hand = await setFrom(k.ProjectTeamUser, pid, by);
    if (team) for (const t of team) {
      const said = hand.get(t.id), mark = said ? String(said.value || '').toLowerCase() : '';
      const byConn = t.projects.includes(pid), inIt = mark === 'in' || (byConn && mark !== 'out');
      if (!inIt || !t.genie) continue;
      if (out.some(x => x.id === t.id)) continue;
      out.push({ id: t.id, handle: t.handle, name: t.name, cover: '', kind: 'team', job: t.job, email: t.email, phone: t.phone, via: t.via, how: mark === 'in' && !byConn ? 'added' : 'connection' });
    }
    return { people: out, team, reading: team === null };
  }

  // The periods added for a project: posts that reference @Payroll and the project, with their days, by who runs it
  async function periodsOf(k, p, by) {
    const rows = await q(`SELECT p.id, p.hashtag, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT l.value FROM mench.links l WHERE l.post_in = p.id AND l.user_in = $3 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 1) AS start,
        (SELECT l.value FROM mench.links l WHERE l.post_in = p.id AND l.user_in = $4 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 1) AS "end",
        (SELECT l.value FROM mench.links l WHERE l.post_in = p.id AND l.user_in = $5 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 1) AS pay
      FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = ANY($6::bigint[])
        AND p.id IN (SELECT a.post_in FROM mench.links a WHERE a.user_in = $1 AND a.post_in IS NOT NULL AND a.user_out IS NULL AND a.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links b WHERE b.post_in = p.id AND b.user_in = $2 AND b.user_out IS NULL AND b.post_out IS NULL)
      ORDER BY p.id DESC LIMIT 400`, [k.Payroll, p.project.id, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate, [...by]]);
    const seen = new Set(), out = [];
    for (const r of rows) {
      const start = String(r.start || '').trim(), end = String(r.end || '').trim();
      if (!isDay(start) || !isDay(end) || seen.has(start + end)) continue;
      seen.add(start + end); out.push({ id: N(r.id), hashtag: r.hashtag, start, end, pay: isDay(String(r.pay || '').trim()) ? String(r.pay).trim() : '', time: r.time });
    }
    return out.sort((a, b) => b.start.localeCompare(a.start));
  }

  // Everything a period pays, person by person
  async function compute(me, k, p, by, people, period, set) {
    const ids = people.map(x => x.id), byId = new Map(people.map(x => [x.id, x])), cur = codeOf(p.currency);
    const from = new Date(dayStarts(period.start)).toISOString(), to = new Date(dayStarts(addDays(period.end, 1))).toISOString();
    const rows = ids.length && k.todo && k.Finished ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${isOpen('$5')}) AS open, ${GRANTED('p', '$6')} AS granted, fin.at
        FROM mench.posts p JOIN LATERAL (SELECT l.type, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.post_in = p.id AND l.post_out = p.id AND l.type = ANY($4::bigint[]) AND l.user_out IS NULL ORDER BY l.id DESC LIMIT 1) fin ON fin.type = $7
        WHERE p.body IS NOT NULL AND p.id IN (SELECT r.post_in FROM mench.links r WHERE r.user_in = ANY($1::bigint[]) AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $8 AND t.user_out IS NULL AND t.post_out IS NULL)
          AND fin.at >= $2::timestamptz AND fin.at < $3::timestamptz ORDER BY fin.at LIMIT 3000`,
      [ids, from, to, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean), LIMITS, me.id, k.Finished, k.todo]) : [];
    const done = rows.filter(r => r.open || N(r.creator) === me.id || r.granted);
    // the time logged in the period, on any task that names one of them or that one of them logged
    const stretches = k.TimeTracked && k.TimeStarted && k.TimeEnded && ids.length ? await q(`SELECT t.post_in AS task, s.value AS start, e.value AS "end",
        (SELECT m.user_in FROM mench.links m WHERE m.type = $1 AND m.user_out = t.user_in AND m.post_in IS NULL AND m.post_out IS NULL ORDER BY m.id LIMIT 1) AS by
      FROM mench.links t JOIN mench.users su ON su.id = t.user_in
        JOIN mench.links s ON s.type = ${INCLUDE} AND s.user_in = $2 AND s.user_out = t.user_in AND s.post_in IS NULL AND s.post_out IS NULL
        JOIN mench.links e ON e.type = ${INCLUDE} AND e.user_in = $3 AND e.user_out = t.user_in AND e.post_in IS NULL AND e.post_out IS NULL
      WHERE t.type = $1 AND t.post_in IS NOT NULL AND t.user_out IS NULL AND t.post_out IS NULL
        AND e.value ~ '^\\d{4}-\\d\\d-\\d\\dT' AND e.value::timestamptz >= $4::timestamptz AND e.value::timestamptz < $5::timestamptz
        AND (t.post_in IN (SELECT r.post_in FROM mench.links r WHERE r.user_in = ANY($6::bigint[]) AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL)
          OR EXISTS (SELECT 1 FROM mench.links m2 WHERE m2.type = $1 AND m2.user_out = t.user_in AND m2.user_in = ANY($6::bigint[]) AND m2.post_in IS NULL AND m2.post_out IS NULL))
      LIMIT 5000`, [k.TimeTracked, k.TimeStarted, k.TimeEnded, from, to, ids]) : [];
    const timedIds = [...new Set(stretches.map(s => N(s.task)))].filter(id => !done.some(r => N(r.id) === id));
    const timedRows = timedIds.length ? (await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted, NULL AS at FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL`, [timedIds, LIMITS, me.id]))
      .filter(r => r.open || N(r.creator) === me.id || r.granted) : [];
    const all = [...done, ...timedRows], taskIds = all.map(r => N(r.id));
    const cards = new Map((all.length ? await present(all) : []).map(c => [N(c.id), c]));
    // who each names among the project's people, its payout, its task group
    const names = new Map(), payouts = new Map(), groups = new Map();
    if (taskIds.length) {
      for (const r of await q(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [taskIds, ids])) {
        const l = names.get(N(r.post_in)) || []; if (!l.includes(N(r.user_in))) l.push(N(r.user_in)); names.set(N(r.post_in), l);
      }
      for (const r of await q(`SELECT post_in, user_in, value FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL ORDER BY id`, [taskIds, [k.FixedPayoutCAD, k.FixedPayoutUSD].filter(Boolean)])) {
        const v = amountOf(r.value); if (v !== null) payouts.set(N(r.post_in), { cur: N(r.user_in) === k.FixedPayoutCAD ? 'CAD' : 'USD', amount: v });
      }
      if (k.workspace) for (const r of await q(`SELECT r.post_in, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.links r JOIN mench.users u ON u.id = r.user_in
          WHERE r.post_in = ANY($1::bigint[]) AND r.user_out IS NULL AND r.post_out IS NULL AND EXISTS (SELECT 1 FROM mench.links g WHERE g.type = ${INCLUDE} AND g.user_in = $2 AND g.user_out = r.user_in AND g.post_in IS NULL AND g.post_out IS NULL) ORDER BY r.id`, [taskIds, k.workspace]))
        if (!groups.has(N(r.post_in))) groups.set(N(r.post_in), { handle: r.handle, name: r.name });
    }
    const rate = await setFrom(k.PayrollHourlyRate, p.project.id, by), rent = await setFrom(k.PayrollRent, p.project.id, by);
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
    // what this payroll adds or takes away for each of them: replies to its post, by who runs the project
    const items = period.id ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT json_agg(json_build_object('u', l.user_in, 'v', l.value)) FROM mench.links l WHERE l.post_in = p.id AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL) AS refs
      FROM mench.posts p WHERE p.body IS NOT NULL AND p.creator = ANY($2::bigint[]) AND p.id IN (SELECT r.post_in FROM mench.links r WHERE r.post_out = $1 AND r.type = ${REPLY} AND r.post_in IS NOT NULL) ORDER BY p.id`, [period.id, [...by]]) : [];
    const itemCards = new Map((items.length ? await present(items) : []).map(c => [N(c.id), c]));
    for (const it of items) {
      const refs = it.refs || [], kind = refs.find(x => N(x.u) === k.PayrollExpense) ? 'expense' : refs.find(x => N(x.u) === k.PayrollAdjustment) ? 'adjustment' : '';
      if (!kind) continue;
      const v = amountOf((refs.find(x => N(x.u) === (kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment)) || {}).v), who = refs.map(x => N(x.u)).find(x => byId.has(x));
      if (v === null || !who) continue;
      const s = sheet.get(who), line = { hashtag: it.hashtag, note: (itemCards.get(N(it.id)) || {}).title || '', amount: kind === 'expense' ? Math.abs(v) : v, cur, time: it.time };
      s[kind === 'expense' ? 'expenses' : 'adjustments'].push(line); addTo(s.earned, cur, line.amount);
    }
    // the reimbursements its people added themselves (apps/7687070.reimburse.js, until 16 December 2026 Expenses; Shervin, 16 December 2026, 12:28 am: "Later on,
    // it's going to show up in the payroll for them to be reimbursed as an expense"): a post one of its members wrote that
    // references the project and @PayrollExpense with its amount, paid back to them in the period it was written in (Vancouver
    // time). One that answers a post is an expense whoever runs the project added to a payroll, counted above.
    const members = people.filter(x => x.kind === 'member').map(x => x.id);
    const own = k.PayrollExpense && members.length ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, c.time,
        (SELECT l.value FROM mench.links l WHERE l.post_in = p.id AND l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 1) AS v
      FROM mench.posts p JOIN mench.chains c ON c.id = p.id
      WHERE p.body IS NOT NULL AND p.creator = ANY($2::bigint[]) AND c.time >= $3 AND c.time < $4
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.post_in = p.id AND e.user_in = $1 AND e.user_out IS NULL AND e.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links j WHERE j.post_in = p.id AND j.user_in = $5 AND j.user_out IS NULL AND j.post_out IS NULL)
        AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.post_in = p.id AND r.type = ${REPLY} AND r.post_out IS NOT NULL)
      ORDER BY p.id`, [k.PayrollExpense, members, from, to, p.project.id]) : [];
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

  // The payroll page: a project (the first the member runs, unless one is asked for), its settings, its periods, the one
  // asked for (or the current one, by its settings), and what it pays
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids(), mine = await pms.runsWhat(me);
    if (!ready(k)) return { ok: true, preparing: true, projects: mine };
    if (!mine.length) return { ok: true, projects: [], none: true };
    // the one asked for; else the first whose payroll is set; else the first they run
    const want = String(query.project || '').replace(/^@/, '').toLowerCase();
    let pick = mine.find(x => x.handle.toLowerCase() === want);
    if (!pick) { const set = new Set((await q(`SELECT DISTINCT u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.type = $1 AND l.post_in IS NULL AND l.post_out IS NULL`, [k.PayrollFrequency])).map(r => r.handle.toLowerCase())); pick = mine.find(x => set.has(x.handle.toLowerCase())) || mine[0]; }
    const p = await projectFor(me, pick.handle), by = runnersOf(p), saved = await settingsOf(k, p, by);
    // a payroll not set yet is shown as twice a month, paid on the 22nd and the 7th, until it is saved (Shervin's own, 4:37 pm)
    const set = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: DEFAULT_PAY.semimonthly };
    const { people, reading } = await peopleOf(me, k, p, by), periods = await periodsOf(k, p, by), today = todayIn(now());
    let period = null;
    {
      const asked = isDay(query.start) ? periods.find(x => x.start === query.start) || periodOf(set, query.start) : null;
      const cur = periodOf(set, today);
      period = asked || periods.find(x => x.start === cur.start) || cur;
      period = { ...period, ...(periods.find(x => x.start === period.start && x.end === period.end) || {}) };
      period.current = period.start <= today && today <= period.end;
      period.before = beforeOf(set, period).start; period.after = nextOf(set, period).start;
    }
    const rate = await setFrom(k.PayrollHourlyRate, p.project.id, by), rent = await setFrom(k.PayrollRent, p.project.id, by);
    const out = { ok: true, projects: mine, project: { handle: p.project.handle, name: p.project.name, cover: p.project.cover }, currency: p.currency ? { handle: p.currency.handle, name: p.currency.name, code: codeOf(p.currency) } : null,
      settings: set, freqs: FREQS.map(([key, handle]) => ({ key, handle })), periods: periods.map(({ id, time, ...x }) => x), today, reading,
      people: people.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, kind: x.kind, role: x.role, job: x.job, via: x.via, how: x.how,
        rate: rate.has(x.id) ? amountOf(rate.get(x.id).value) : null, rent: rent.has(x.id) ? amountOf(rent.get(x.id).value) : null })) };
    if (period) {
      const c = await compute(me, k, p, by, people, period, set);
      out.period = { start: period.start, end: period.end, pay: period.pay, hashtag: period.hashtag || null, added: !!period.hashtag, current: !!period.current, before: period.before, after: period.after };
      out.sheet = c.sheet.map(s => ({ handle: s.person.handle, tasks: s.tasks, earned: s.earned, hours: s.hours, unpriced: s.unpriced, custom: s.custom, expenses: s.expenses, adjustments: s.adjustments, rent: s.rent, rate: s.rate, net: s.net }));
      out.tasks = c.tasks; out.totals = c.totals;
    }
    return out;
  }

  // GET /api/payroll?view=mine&project=&page=: the member's own payroll history in a project, five payrolls a page, and their
  // reimbursements there. The projects offered: those they are one of the people of whose payroll is set, and those they run
  async function history(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!ready(k)) return { ok: true, preparing: true };
    // which projects to offer is said by the list of the member's projects alone (who runs each, its people, how many
    // connections it has): only the one shown is read in full
    const all = (await pms.workspaces(me)).list.filter(x => !x.personal), set = new Set((await q(`SELECT DISTINCT l.user_in FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1 AND l.type = $1 AND l.post_in IS NULL AND l.post_out IS NULL`, [k.PayrollFrequency])).map(r => N(r.user_in)));
    const idOf = new Map(all.length ? (await q(`SELECT id, lower(handle) AS h FROM mench.users WHERE lower(handle) = ANY($1)`, [all.map(x => x.handle.toLowerCase())])).map(r => [r.h, N(r.id)]) : []);
    const isIn = w => (w.people || []).some(m => N(m.id) === me.id);
    // those whose payroll is set, that they are one of the people of or run; none such, those they run (the one whose payroll
    // would pay the most people first: the largest team, then the most connections), so the project's own tabs are there to set one
    const withPay = all.filter(w => set.has(idOf.get(w.handle.toLowerCase())) && (w.runs || isIn(w))).sort((a, b) => isIn(b) - isIn(a));
    let mine = withPay;
    if (!mine.length) {
      const runs = all.filter(w => w.runs), teams = await teamCounts(me, runs.map(w => idOf.get(w.handle.toLowerCase())).filter(Boolean)).catch(() => null) || new Map();
      const team = w => teams.get(idOf.get(w.handle.toLowerCase())) || 0;
      mine = runs.sort((a, b) => (team(b) - team(a)) || ((N(b.connections) || 0) - (N(a.connections) || 0)));
    }
    if (!mine.length) return { ok: true, projects: [], none: true };
    const want = String(query.project || '').replace(/^@/, '').toLowerCase(), pick = mine.find(x => x.handle.toLowerCase() === want) || mine[0];
    const p = await pms.project(me, pick.handle);
    const by = runnersOf(p), saved = await settingsOf(k, p, by), sets = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: DEFAULT_PAY.semimonthly };
    const m = p.members.find(x => N(x.id) === me.id), person = m ? { id: me.id, handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role } : null;
    const periods = await periodsOf(k, p, by), today = todayIn(now()), pages = Math.max(1, Math.ceil(periods.length / PER_PAGE));
    const at = Math.min(Math.max(0, Math.floor(N(query.page) || 0)), pages - 1), shown = person && saved.freq ? periods.slice(at * PER_PAGE, at * PER_PAGE + PER_PAGE) : [];
    const lines = await Promise.all(shown.map(async x => {
      const c = await compute(me, k, p, by, [person], x, sets), s = c.sheet[0] || { tasks: [], expenses: [], adjustments: [], net: {}, earned: {} };
      return { start: x.start, end: x.end, pay: x.pay, hashtag: x.hashtag, current: x.start <= today && today <= x.end, paid: !!x.pay && x.pay <= today,
        net: s.net, rate: s.rate, lines: { tasks: s.tasks, reimbursements: s.expenses, adjustments: s.adjustments, rent: s.rent }, breakdown: breakdown(s) };
    }));
    const cur = p.currency ? { handle: p.currency.handle, name: p.currency.name, code: codeOf(p.currency) } : null;
    const rk = await rb.ids(), currencies = new Set((p.currencies || []).map(c => String(c.handle).toLowerCase()));
    const rbs = person ? await rb.mine(me, rk, currencies, { project: N(p.project.id), by: [...by], periods: periods.map(x => x.id) }) : [];
    // the payroll each reimbursement is paid back in: the period of the day it was written, by the project's settings (Vancouver time)
    for (const x of rbs) { const d = todayIn(Date.parse(x.time)), per = periodOf(sets, d); x.period = { start: per.start, end: per.end }; if (!x.currency && cur) x.currency = cur.code; }
    return { ok: true, view: 'mine', projects: mine.map(x => ({ handle: x.handle, name: x.name, runs: !!x.runs })),
      project: { handle: p.project.handle, name: p.project.name, cover: p.project.cover }, runs: !!p.runs, currency: cur, settings: { freq: sets.freq, saved: !!saved.freq },
      person: !!person, history: lines, page: at, pages, total: periods.length, perPage: PER_PAGE, today, reimbursements: rbs, canAdd: !!(person && cur && rk.expense) };
  }
  // the reimbursement form's data, and a reimbursement added (Reimbursements, apps/7687070.reimburse.js)
  const reimburseForm = (me, query) => rb.form(me, query);
  async function reimburse(site, me, body) { const done = await rb.add(site, me, body); forget(me); return done; }

  // what a member who runs a project changes in its payroll:
  //   settings  { project, freq, pay: "22,7", anchor, notes }
  //   person    { project, person, rate, rent }              an hourly rate and a rent for one of its people ('' takes it away)
  //   team      { project, person, on, confirmed }           a team user added to its team, or taken out (confirmed)
  //   period    { project, start }                           the period that day falls in, added (once)
  //   item      { project, period, person, kind: 'expense' | 'adjustment', amount, note }
  async function act(site, me, body = {}) {
    const k = await ids();
    if (!ready(k)) throw new Say(Sx('SayPayrollIsBeingPreparedTryAgainInAMinute5aza', "Payroll is being prepared. Try again in a minute"));
    const p = await projectFor(me, body.project), by = runnersOf(p), pid = p.project.id, what = String(body.do || '');
    const link = async (run, type, to, value) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6) AS id`, [site.id, me.id, type, pid, to, value ?? null]))[0].id);
    const voidAll = async (run, type, to) => { for (const l of await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [type, pid, to])) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]); };
    const write = async work => { const c = await pool.connect(); try { await c.query('BEGIN'); await c.query('SELECT pg_advisory_xact_lock(64167)'); const r = await work((t, a) => c.query(t, a).then(x => x.rows)); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } };
    if (what === 'settings') {
      const f = FREQS.find(x => x[0] === body.freq);
      if (!f) throw new Say(Sx('SayChooseHowOftenThePayrollIsMade', "Choose how often the payroll is made"));
      const pay = payDaysOf(f[0], body.pay).join(','), anchor = isDay(body.anchor) ? body.anchor : '', notes = String(body.notes || '').replace(/\r/g, '').trim().slice(0, 2000);
      const had = await settingsOf(k, p, by);
      await write(async run => {
        if (had.freq !== f[0]) { for (const [, h] of FREQS) if (k[h]) await voidAll(run, k.PayrollFrequency, k[h]); await link(run, k.PayrollFrequency, k[f[1]]); }
        for (const [type, v, was] of [[k.PayrollPayDays, pay, had.pay.join(',')], [k.PayrollStartsOn, anchor, had.anchor], [k.PayrollNotes, notes, had.notes]]) {
          if (!type || v === was) continue;
          await voidAll(run, type, k.Payroll); if (v) await link(run, type, k.Payroll, v);
        }
      });
      log('[payroll] member ' + me.id + ' set the payroll of project ' + pid + ': ' + f[0] + ' ' + pay);
      return { ok: true };
    }
    if (what === 'person' || what === 'team') {
      const h = String(body.person || '').replace(/^@/, '').trim(), [u] = h ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [h]) : [];
      if (!u) throw new Say(Sx('SayThatPersonIsNotInThisTeam', "That person is not in this team"));
      const uid = N(u.id);
      if (what === 'team') {
        const team = await portfolio.teamUsers(me, 30000);
        const t = (team || []).find(x => x.id === uid);
        if (!t) throw new Say(Sx('SayThatIsNotAStaffMemberYourConnectionsBroughtI4132', "That is not a staff member your connections brought in"));
        const on = body.on === true || body.on === 'true';
        if (on && !t.genie) throw new Say(Sx('SayTurnGenieOnForThemInPeopleFirst0sb9', "Turn Genie on for them in People first"));
        if (!on && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
        const byConn = t.projects.includes(pid);
        await write(async run => { await voidAll(run, k.ProjectTeamUser, uid); if (on !== byConn) await link(run, k.ProjectTeamUser, uid, on ? 'in' : 'out'); });
        log('[payroll] member ' + me.id + (on ? ' added team user ' : ' took team user ') + uid + (on ? ' to' : ' out of') + ' project ' + pid);
        return { ok: true };
      }
      const { people } = await peopleOf(me, k, p, by);
      if (!people.some(x => x.id === uid)) throw new Say(Sx('SayThatPersonIsNotInThisTeam', "That person is not in this team"));
      const one = v => { if (v === undefined) return undefined; const s = String(v ?? '').trim(); if (!s) return ''; const n = amountOf(s); if (n === null || n < 0 || n > 100000) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25")); return String(n); };
      const rate = one(body.rate), rent = one(body.rent);
      await write(async run => {
        for (const [type, v] of [[k.PayrollHourlyRate, rate], [k.PayrollRent, rent]]) { if (v === undefined || !type) continue; await voidAll(run, type, uid); if (v) await link(run, type, uid, v); }
      });
      return { ok: true };
    }
    if (what === 'period') {
      const set = await settingsOf(k, p, by);
      if (!set.freq) throw new Say(Sx('SaySetHowOftenThePayrollIsMadeFirst', "Set how often the payroll is made first"));
      if (!isDay(body.start)) throw new Say(Sx('SayChooseADayOfThePeriod', "Choose a day of the period"));
      return addPeriod(site, me, k, p, by, set, periodOf(set, body.start), '');
    }
    if (what === 'item') {
      const periods = await periodsOf(k, p, by), per = periods.find(x => x.hashtag.toLowerCase() === String(body.period || '').replace(/^#/, '').toLowerCase());
      if (!per) throw new Say(Sx('SayAddThisPayrollFirst', "Add this payroll first"));
      const { people } = await peopleOf(me, k, p, by), h = String(body.person || '').replace(/^@/, '').toLowerCase(), who = people.find(x => x.handle.toLowerCase() === h);
      if (!who) throw new Say(Sx('SayThatPersonIsNotInThisTeam', "That person is not in this team"));
      const kind = body.kind === 'adjustment' ? 'adjustment' : 'expense', amount = amountOf(body.amount);      // 'expense': a reimbursement (its name since 16 December 2026)
      if (amount === null || amount === 0 || Math.abs(amount) > 100000 || (kind === 'expense' && amount < 0)) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25"));
      const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 120) || (kind === 'expense' ? 'Reimbursement' : 'Adjustment');
      const typeH = (await q(`SELECT handle FROM mench.users WHERE id = $1`, [kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment]))[0].handle;
      const text = [(kind === 'expense' ? 'Reimbursement' : 'Adjustment') + ' for ' + who.name + ': ' + note, '@' + typeH + ' ' + amount, '@' + who.handle, '+#' + per.hashtag, ';@' + p.project.handle].join('\n');
      const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
      log('[payroll] member ' + me.id + ' added ' + (kind === 'expense' ? 'a reimbursement' : 'an adjustment') + ' to payroll #' + per.hashtag);
      return { ok: true, hashtag: done.hashtag };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this app does"));
  }

  // A period's post, written as whoever adds it: once (a period already added is said to be so)
  async function addPeriod(site, me, k, p, by, set, period, loopTag) {
    const had = (await periodsOf(k, p, by)).find(x => x.start === period.start && x.end === period.end);
    if (had) return { ok: true, already: true, hashtag: had.hashtag, period };
    const hs = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[k.Payroll, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate]])).map(u => [N(u.id), u.handle]));
    const label = d => { const [y, m, dd] = parts(d); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    const year = parts(period.end)[0], title = 'Payroll: ' + p.project.name + ', ' + label(period.start) + ' to ' + label(period.end) + ', ' + year;
    const text = [title, '@' + hs.get(k.PayrollStart) + ' ' + period.start, '@' + hs.get(k.PayrollEnd) + ' ' + period.end, '@' + hs.get(k.PayrollPayDate) + ' ' + period.pay, '@' + hs.get(k.Payroll), loopTag ? '+#' + loopTag : '', ';@' + p.project.handle].filter(Boolean).join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[payroll] member ' + me.id + ' added the payroll of project ' + p.project.id + ' for ' + period.start + ' to ' + period.end + ' as #' + done.hashtag + (loopTag ? ', for the loop #' + loopTag : ''));
    return { ok: true, hashtag: done.hashtag, period };
  }

  // A loop that references @PayrollNextPeriod: for each project its writer runs whose payroll is set (those its post names,
  // or every one), the period today falls in is added once it has begun. What it adds answers the loop.
  async function loopRun(site, me, loop, refs = []) {
    const k = await ids();
    if (!ready(k)) return { found: [], trouble: ['payroll is not ready on this ledger yet'] };
    const mine = await pms.runsWhat(me), named = await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [refs.map(N)]);
    const some = mine.filter(x => named.some(n => n.handle.toLowerCase() === x.handle.toLowerCase())), list = some.length ? some : mine, found = [], trouble = [];
    for (const x of list) {
      try {
        const p = await pms.project(me, x.handle); if (!p.runs) continue;
        const by = runnersOf(p), set = await settingsOf(k, p, by); if (!set.freq) continue;
        const r = await addPeriod(site, me, k, p, by, set, periodOf(set, todayIn(now())), loop.hashtag);
        if (!r.already) found.push('added the payroll of @' + p.project.handle + ' for ' + r.period.start + ' to ' + r.period.end + ' as #' + r.hashtag);
      } catch (e) { trouble.push('the payroll of @' + x.handle + ' was not added: ' + String(e && e.message || e).slice(0, 160)); }
    }
    return { found, trouble };
  }

  // Projects' team section (Shervin, 14 December 2026, 4:37 pm: "In the projects app, allow the selection of team users to be
  // assigned once they're imported and Genie is activated"): its people with their roles, its settings, its team users and
  // why each is in it, and the Genie team users it could take
  async function projectView(me, handle) {
    const k = await ids(), p = await pms.project(me, handle), by = runnersOf(p);
    const { people, team, reading } = await peopleOf(me, k, p, by), inIt = people.filter(x => x.kind === 'team'), there = new Set(inIt.map(x => x.id));
    const conns = new Set(p.connections.map(c => c.handle));
    // (its id, the teams under it and their members go along: the page places it in the tree by its id, and lists both; Shervin, 18 December 2026, 5:50 am)
    return { ok: true, project: { id: p.project.id, handle: p.project.handle, name: p.project.name, cover: p.project.cover }, runs: p.runs,
      members: p.members.map(({ id, ...m }) => m), below: (p.below || []).map(({ id, ...m }) => m), subteams: p.subteams || [], asking: p.asking.map(({ id, ...m }) => m), currency: p.currency, language: p.language, currencies: p.currencies, languages: p.languages,
      connections: p.connections.map(c => ({ handle: c.handle, name: c.name, app: c.app })), reading,
      team: inIt.map(x => ({ handle: x.handle, name: x.name, job: x.job, via: x.via, how: x.how })),
      others: (team || []).filter(t => t.genie && !there.has(t.id)).map(t => ({ handle: t.handle, name: t.name, job: t.job, via: t.via })),
      off: (team || []).filter(t => !t.genie && t.via.some(h => conns.has(h))).length };
  }
  // How many team users each project has, for the list of Projects, where they are counted with its members (Shervin, 15 December
  // 2026, 8:25 am: team and members are one list). Null while the team is still being read from the connections.
  async function teamCounts(me, pids) {
    const k = await ids(), out = new Map(pids.map(p => [N(p), 0]));
    if (!out.size) return out;
    const team = await portfolio.teamUsers(me, 1500).catch(() => null);
    if (!team) return null;
    const hand = new Map();
    if (k.ProjectTeamUser) for (const r of await q(`SELECT user_in, user_out, value FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [k.ProjectTeamUser, [...out.keys()]]))
      hand.set(N(r.user_in) + ':' + N(r.user_out), String(r.value || '').toLowerCase());
    for (const pid of out.keys()) out.set(pid, team.filter(t => { const mark = hand.get(pid + ':' + t.id) || ''; return t.genie && (mark === 'in' || (t.projects.includes(pid) && mark !== 'out')); }).length);
    return out;
  }
  // the left menu's number for Payroll: the people of the first payroll the member runs, once one is set
  const counted = new Map();
  async function count(me) {
    if (!me) return null;
    const had = counted.get(me.id); if (had && now() - had.at < 120000) return had.n;
    const k = await ids(); if (!ready(k)) return null;
    // only the projects whose payroll is set are looked at, the newest set first
    const set = new Set((await q(`SELECT DISTINCT l.user_in FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1 AND l.type = $1 AND l.post_in IS NULL AND l.post_out IS NULL`, [k.PayrollFrequency])).map(r => N(r.user_in)));
    const keep = n => { counted.set(me.id, { at: now(), n }); return n; };
    if (!set.size) return keep(0);
    for (const x of await pms.runsWhat(me)) {
      const p = await pms.project(me, x.handle).catch(() => null); if (!p || !p.runs || !set.has(p.project.id)) continue;
      const by = runnersOf(p), s = await settingsOf(k, p, by); if (!s.freq) continue;
      const { people, reading } = await peopleOf(me, k, p, by);
      return reading ? null : keep(people.length);
    }
    return keep(0);
  }
  const forget = me => counted.delete(me.id);

  return { page, history, reimburseForm, reimburse, act, loopRun, projectView, teamCounts, count, forget, ids, Say };
};
Object.assign(module.exports, { periodOf, nextOf, beforeOf, payDaysOf, dayStarts, todayIn, codeOf, amountOf, FREQS, breakdown, PER_PAGE });
