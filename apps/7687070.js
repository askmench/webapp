// App 7687070 on mench.com: Payroll (@Payroll).
/* Payroll. A space's payroll, period by period, from what its people did:

   "the manager gets to set the frequency of payroll, which is every 2 weeks, twice a month, or once a month. Even once a
   week is an option. Based on that payroll frequency, all the tasks would translate into payroll ... We pay out our
   payroll for all the work done from the 1st to the 15th ... on the 22nd. All the work done from the 16th to the end of the
   month, we pay out on the 7th of the following month ... The Canadian project would have their payroll, and the US
   project would have their payroll. Each project member's tasks would be aggregated and populated."

   Who is paid: a space's people. Its members (the Mench members placed in it, who run it or not), and its staff: the
   team entities its connections brought in that Genie is on for, by default those of the connections shared with the
   space, and any added or taken out by hand (a link from the space to the team entity under @SpaceMember, `in` or
   `out`). A team entity goes with their connection: shared with another space, they are on its staff too.

   What a period pays each of them, in the currencies it is in:
     a task finished in the period (the day it was last set to Finished, in Vancouver time) that names them: its fixed
       payout (@FixedPayoutCAD or @FixedPayoutUSD), shared equally among the space's people it names;
     a task with no fixed payout ("custom"): the time logged on it in the period (each stretch that ended in it), at the
       person's hourly rate in the space's currency, shared the same way (or, naming none of them, paid to who logged it);
     a reimbursement or an adjustment written for them in this payroll (a reply to the period's intent that references
       @Reimbursement or @PayrollAdjustment with its amount, and them);
     a reimbursement they added themselves in the period (Reimbursements, apps/7687070.reimburse.js: an intent of theirs that
       references the space and @Reimbursement with its amount);
     less their rent, every payroll, where one is set for them (@PayrollRent).

   On the ledger, all of it written by whoever runs the space, and read only where it was (spaces.js, ran: what an administrator
   wrote stands after they have left; what they write after leaving is no part of it):
     the frequency          a link from the space to @PayrollWeekly, @PayrollBiweekly, @PayrollSemimonthly or @PayrollMonthly (type @PayrollFrequency)
     the pay days           a link from the space to @Payroll (type @PayrollPayDays), its value "22,7" (twice a month: the
                            day the first half is paid, then the day of the next month the second half is), "7" once a month
                            (the day of the next month), or the days after a period ends (weekly, every two weeks)
     where weeks start      @PayrollStartsOn, its value a day (YYYY-MM-DD) a period starts on (weekly, every two weeks)
     notes                  @PayrollNotes, its value the words
     a person's rate, rent  links from the space to them under @PayrollHourlyRate and @PayrollRent, the amount as the value
     a period               an intent, limited to the space, that references @Payroll and the space, with @PayrollStart,
                            @PayrollEnd and @PayrollPaidOn and their days: added by hand, or by a loop that references
                            @PayrollNextPeriod (it then answers the loop in a public reply, as everything a loop writes does)

   What each member sees: `history`, every space they are one of the people of whose payroll is set, its payrolls (the periods
   added) newest first, five a page, each with what it pays them and every line of it; and under it their reimbursements, with the
   form that adds one. Whoever runs the space has its own payroll, its members and its tasks beside that, as before. */
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');
const reimbursements = require('./7687070.reimburse');
const spaces = require('../spaces');                    // who is in a space, who runs it, and who ran it when something was written

const N = Number;
const INCLUDE = 4230, VOID = 44395, REPLY = 31834;
const FREQS = [['weekly', 'PayrollWeekly', 7], ['biweekly', 'PayrollBiweekly', 14], ['semimonthly', 'PayrollSemimonthly', 0], ['monthly', 'PayrollMonthly', 0]];
const NAMES = ['Payroll', 'PayrollFrequency', 'PayrollPayDays', 'PayrollStartsOn', 'PayrollNotes', 'PayrollStart', 'PayrollEnd', 'PayrollPayDate', 'PayrollExpense', 'PayrollAdjustment',
  'PayrollHourlyRate', 'PayrollRent', 'ProjectTeamUser', 'PayrollNextPeriod', 'FixedPayoutCAD', 'FixedPayoutUSD', 'todo', 'Finished', 'Pending', 'Working', 'Cancelled',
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
// What a space's payroll settings say, read back: { freq, pay: [days], anchor, notes }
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
  const len = set.freq === 'weekly' ? 7 : 14, anchor = isDay(set.anchor) ? set.anchor : '2026-01-05';      // a Monday, unless the space says
  const k = Math.floor((dayNum(day) - dayNum(anchor)) / len), start = addDays(anchor, k * len), end = addDays(start, len - 1);
  return { start, end, pay: addDays(end, pay[0]) };
}
const nextOf = (set, p) => periodOf(set, addDays(p.end, 1));
const beforeOf = (set, p) => periodOf(set, addDays(p.start, -1));

// a currency entity's three letters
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

module.exports = ({ q, pool, pub, spacesApp, portfolio, idsOf, OPEN, LIMITS, GRANTED, present, admins = new Set(), photoKind = 4260, log = () => {}, now = Date.now }) => {
  const Say = pub.Say, isOpen = at => OPEN.replace('$L', at);
  const rb = reimbursements({ q, pool, pub, spacesApp, portfolio, idsOf, present, codeOf, amountOf, photoKind, log });
  const ids = () => made('the entities of Payroll', async () => {
    const got = await idsOf(q, NAMES), k = {};
    for (const n of NAMES) k[n] = N(got[n.toLowerCase()]) || 0;
    const missing = ['todo'].filter(n => !k[n]);
    if (missing.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.entities WHERE lower(handle) = ANY($1) GROUP BY 1`, [missing.map(x => x.toLowerCase())])) k[missing.find(x => x.toLowerCase() === r.h)] = N(r.id);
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
  // The newest link of a type from the space to each entity it points at: Map entity id → { value, id }. Such a link is written
  // here, by who runs the space, or by a site administrator, and by nobody else
  async function setFrom(type, pid, to = null) {
    const out = new Map();
    if (!type) return out;
    for (const r of await q(`SELECT id, entity_out, value FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL${to ? ' AND entity_out = $3' : ''} ORDER BY id`,
      to ? [type, pid, to] : [type, pid])) out.set(N(r.entity_out), { value: r.value, id: N(r.id) });
    return out;
  }
  async function settingsOf(k, p) {
    const pid = p.space.id, f = await setFrom(k.PayrollFrequency, pid), last = [...f.entries()].sort((a, b) => b[1].id - a[1].id)[0];
    const freq = last ? (FREQS.find(x => k[x[1]] === last[0]) || [])[0] : '';
    const one = async type => { const m = await setFrom(type, pid, k.Payroll); const x = m.get(k.Payroll); return x ? x.value : ''; };
    const payV = await one(k.PayrollPayDays), anchor = await one(k.PayrollStartsOn), notes = await one(k.PayrollNotes);
    return { freq: freq || '', pay: freq ? payDaysOf(freq, payV) : [], anchor: isDay(anchor) ? anchor : '', notes: notes || '', saved: !!freq };
  }

  // A space's people: its members, and its staff (see the top of this file). Those placed in the space itself: who is in a space
  // under it is paid by that one, so nobody is paid twice
  async function peopleOf(me, k, p) {
    const out = [];
    for (const m of p.members) out.push({ id: N(m.id), handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role, how: 'member' });
    const staff = await portfolio.teamUsers(me).catch(() => null), pid = p.space.id;
    const hand = await setFrom(k.ProjectTeamUser, pid);
    if (staff) for (const t of staff) {
      const said = hand.get(t.id), mark = said ? String(said.value || '').toLowerCase() : '';
      const byConn = t.spaces.includes(pid), inIt = mark === 'in' || (byConn && mark !== 'out');
      if (!inIt || !t.genie) continue;
      if (out.some(x => x.id === t.id)) continue;
      out.push({ id: t.id, handle: t.handle, name: t.name, cover: '', kind: 'staff', job: t.job, email: t.email, phone: t.phone, via: t.via, how: mark === 'in' && !byConn ? 'added' : 'connection' });
    }
    return { people: out, staff, reading: staff === null };
  }

  // The periods added for a space: intents that reference @Payroll and the space, with their days, by who ran it then
  async function periodsOf(k, p) {
    const by = await spaces.ran(p.space.id), rows = await q(`SELECT p.id, p.version, p.creator, p.hashtag, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS start,
        (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $4 AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS "end",
        (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $5 AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS pay
      FROM mench.intents p WHERE p.body IS NOT NULL
        AND p.id IN (SELECT a.intent_in FROM mench.links a WHERE a.entity_in = $1 AND a.intent_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links b WHERE b.intent_in = p.id AND b.entity_in = $2 AND b.entity_out IS NULL AND b.intent_out IS NULL)
      ORDER BY p.id DESC LIMIT 400`, [k.Payroll, p.space.id, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate]);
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
    const ids = people.map(x => x.id), byId = new Map(people.map(x => [x.id, x])), cur = codeOf(p.currency);
    const from = new Date(dayStarts(period.start)).toISOString(), to = new Date(dayStarts(addDays(period.end, 1))).toISOString();
    const rows = ids.length && k.todo && k.Finished ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${isOpen('$5')}) AS open, ${GRANTED('p', '$6')} AS granted, fin.at
        FROM mench.intents p JOIN LATERAL (SELECT l.type, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.intent_in = p.id AND l.intent_out = p.id AND l.type = ANY($4::bigint[]) AND l.entity_out IS NULL ORDER BY l.id DESC LIMIT 1) fin ON fin.type = $7
        WHERE p.body IS NOT NULL AND p.id IN (SELECT r.intent_in FROM mench.links r WHERE r.entity_in = ANY($1::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.links t WHERE t.intent_in = p.id AND t.entity_in = $8 AND t.entity_out IS NULL AND t.intent_out IS NULL)
          AND fin.at >= $2::timestamptz AND fin.at < $3::timestamptz ORDER BY fin.at LIMIT 3000`,
      [ids, from, to, [k.Pending, k.Working, k.Finished, k.Cancelled].filter(Boolean), LIMITS, me.id, k.Finished, k.todo]) : [];
    const done = rows.filter(r => r.open || N(r.creator) === me.id || r.granted);
    // the time logged in the period, on any task that names one of them or that one of them logged
    const stretches = k.TimeTracked && k.TimeStarted && k.TimeEnded && ids.length ? await q(`SELECT t.intent_in AS task, s.value AS start, e.value AS "end",
        (SELECT m.entity_in FROM mench.links m WHERE m.type = $1 AND m.entity_out = t.entity_in AND m.intent_in IS NULL AND m.intent_out IS NULL ORDER BY m.id LIMIT 1) AS by
      FROM mench.links t JOIN mench.entities su ON su.id = t.entity_in
        JOIN mench.links s ON s.type = ${INCLUDE} AND s.entity_in = $2 AND s.entity_out = t.entity_in AND s.intent_in IS NULL AND s.intent_out IS NULL
        JOIN mench.links e ON e.type = ${INCLUDE} AND e.entity_in = $3 AND e.entity_out = t.entity_in AND e.intent_in IS NULL AND e.intent_out IS NULL
      WHERE t.type = $1 AND t.intent_in IS NOT NULL AND t.entity_out IS NULL AND t.intent_out IS NULL
        AND e.value ~ '^\\d{4}-\\d\\d-\\d\\dT' AND e.value::timestamptz >= $4::timestamptz AND e.value::timestamptz < $5::timestamptz
        AND (t.intent_in IN (SELECT r.intent_in FROM mench.links r WHERE r.entity_in = ANY($6::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)
          OR EXISTS (SELECT 1 FROM mench.links m2 WHERE m2.type = $1 AND m2.entity_out = t.entity_in AND m2.entity_in = ANY($6::bigint[]) AND m2.intent_in IS NULL AND m2.intent_out IS NULL))
      LIMIT 5000`, [k.TimeTracked, k.TimeStarted, k.TimeEnded, from, to, ids]) : [];
    const timedIds = [...new Set(stretches.map(s => N(s.task)))].filter(id => !done.some(r => N(r.id) === id));
    const timedRows = timedIds.length ? (await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${isOpen('$2')}) AS open, ${GRANTED('p', '$3')} AS granted, NULL AS at FROM mench.intents p WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL`, [timedIds, LIMITS, me.id]))
      .filter(r => r.open || N(r.creator) === me.id || r.granted) : [];
    const all = [...done, ...timedRows], taskIds = all.map(r => N(r.id));
    const cards = new Map((all.length ? await present(all) : []).map(c => [N(c.id), c]));
    // who each names among the space's people, its payout, its space
    const names = new Map(), payouts = new Map(), groups = new Map();
    if (taskIds.length) {
      for (const r of await q(`SELECT DISTINCT intent_in, entity_in FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL`, [taskIds, ids])) {
        const l = names.get(N(r.intent_in)) || []; if (!l.includes(N(r.entity_in))) l.push(N(r.entity_in)); names.set(N(r.intent_in), l);
      }
      for (const r of await q(`SELECT intent_in, entity_in, value FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL ORDER BY id`, [taskIds, [k.FixedPayoutCAD, k.FixedPayoutUSD].filter(Boolean)])) {
        const v = amountOf(r.value); if (v !== null) payouts.set(N(r.intent_in), { cur: N(r.entity_in) === k.FixedPayoutCAD ? 'CAD' : 'USD', amount: v });
      }
      const all = (await spaces.now()).byId;                  // the space each is in, where it names one: the first it names
      if (all.size) for (const r of await q(`SELECT intent_in, entity_in FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND entity_in = ANY($2::bigint[]) AND entity_out IS NULL AND intent_out IS NULL ORDER BY id`, [taskIds, [...all.keys()]]))
        if (!groups.has(N(r.intent_in))) groups.set(N(r.intent_in), { handle: all.get(N(r.entity_in)).handle, name: all.get(N(r.entity_in)).name });
    }
    const rate = await setFrom(k.PayrollHourlyRate, p.space.id), rent = await setFrom(k.PayrollRent, p.space.id);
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
    const by = await spaces.ran(p.space.id), items = period.id ? (await q(`SELECT p.id, p.version, p.hashtag, p.body, p.creator, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        (SELECT json_agg(json_build_object('u', l.entity_in, 'v', l.value)) FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs
      FROM mench.intents p WHERE p.body IS NOT NULL AND p.id IN (SELECT r.intent_in FROM mench.links r WHERE r.intent_out = $1 AND r.type = ${REPLY} AND r.intent_in IS NOT NULL) ORDER BY p.id`, [period.id])).filter(r => by(r.creator, r.version)) : [];
    const itemCards = new Map((items.length ? await present(items) : []).map(c => [N(c.id), c]));
    for (const it of items) {
      const refs = it.refs || [], kind = refs.find(x => N(x.u) === k.PayrollExpense) ? 'expense' : refs.find(x => N(x.u) === k.PayrollAdjustment) ? 'adjustment' : '';
      if (!kind) continue;
      const v = amountOf((refs.find(x => N(x.u) === (kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment)) || {}).v), who = refs.map(x => N(x.u)).find(x => byId.has(x));
      if (v === null || !who) continue;
      const s = sheet.get(who), line = { hashtag: it.hashtag, note: (itemCards.get(N(it.id)) || {}).title || '', amount: kind === 'expense' ? Math.abs(v) : v, cur, time: it.time };
      s[kind === 'expense' ? 'expenses' : 'adjustments'].push(line); addTo(s.earned, cur, line.amount);
    }
    // the reimbursements its people added themselves (apps/7687070.reimburse.js): an intent one of its members wrote that references
    // the space and @Reimbursement with its amount, paid back to them in the period it was written in (Vancouver time). One
    // that answers an intent is an expense whoever runs the space added to a payroll, counted above.
    const members = people.filter(x => x.kind === 'member').map(x => x.id);
    const own = k.PayrollExpense && members.length ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, c.time,
        (SELECT l.value FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1) AS v
      FROM mench.intents p JOIN mench.chains c ON c.id = p.id
      WHERE p.body IS NOT NULL AND p.creator = ANY($2::bigint[]) AND c.time >= $3 AND c.time < $4
        AND EXISTS (SELECT 1 FROM mench.links e WHERE e.intent_in = p.id AND e.entity_in = $1 AND e.entity_out IS NULL AND e.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links j WHERE j.intent_in = p.id AND j.entity_in = $5 AND j.entity_out IS NULL AND j.intent_out IS NULL)
        AND NOT EXISTS (SELECT 1 FROM mench.links r WHERE r.intent_in = p.id AND r.type = ${REPLY} AND r.intent_out IS NOT NULL)
      ORDER BY p.id`, [k.PayrollExpense, members, from, to, p.space.id]) : [];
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
    if (!pick) { const set = new Set((await q(`SELECT DISTINCT u.handle FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.type = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [k.PayrollFrequency])).map(r => r.handle.toLowerCase())); pick = mine.find(x => set.has(x.handle.toLowerCase())) || mine[0]; }
    const p = await spaceFor(me, pick.handle), saved = await settingsOf(k, p);
    // a payroll not set yet is shown as twice a month, paid on the 22nd and the 7th, until it is saved
    const set = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: DEFAULT_PAY.semimonthly };
    const { people, reading } = await peopleOf(me, k, p), periods = await periodsOf(k, p), today = todayIn(now());
    let period = null;
    {
      const asked = isDay(query.start) ? periods.find(x => x.start === query.start) || periodOf(set, query.start) : null;
      const cur = periodOf(set, today);
      period = asked || periods.find(x => x.start === cur.start) || cur;
      period = { ...period, ...(periods.find(x => x.start === period.start && x.end === period.end) || {}) };
      period.current = period.start <= today && today <= period.end;
      period.before = beforeOf(set, period).start; period.after = nextOf(set, period).start;
    }
    const rate = await setFrom(k.PayrollHourlyRate, p.space.id), rent = await setFrom(k.PayrollRent, p.space.id);
    const out = { ok: true, spaces: mine, space: { handle: p.space.handle, name: p.space.name, cover: p.space.cover }, currency: p.currency ? { handle: p.currency.handle, name: p.currency.name, code: codeOf(p.currency) } : null,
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

  // GET /api/payroll?view=mine&space=&page=: the member's own payroll history in a space, five payrolls a page, and their
  // reimbursements there. The spaces offered: those they are one of the people of whose payroll is set, and those they run
  async function history(me, query = {}) {
    if (!me) return { signin: true };
    const k = await ids();
    if (!ready(k)) return { ok: true, preparing: true };
    // which spaces to offer: those whose payroll is set, that they are placed in themselves (who is paid) or run; none such, those
    // they run (the one whose payroll would pay the most people first), so the space's own tabs are there to set one
    const all = await spacesApp.brief(me), set = new Set((await q(`SELECT DISTINCT l.entity_in FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1 AND l.type = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [k.PayrollFrequency])).map(r => N(r.entity_in)));
    let mine = all.filter(t => set.has(t.id) && (t.runs || t.role)).sort((a, b) => !!b.role - !!a.role);
    if (!mine.length) {
      const runs = all.filter(t => t.runs), staff = await staffIn(me, runs.map(t => t.id)).catch(() => null) || new Map(), size = t => (staff.get(t.id) || []).length;
      mine = runs.sort((a, b) => (size(b) - size(a)) || (b.direct - a.direct));
    }
    if (!mine.length) return { ok: true, spaces: [], none: true };
    const want = String(query.space || '').replace(/^@/, '').toLowerCase(), pick = mine.find(x => x.handle.toLowerCase() === want) || mine[0];
    const p = await spacesApp.one(me, pick.handle), saved = await settingsOf(k, p), sets = saved.freq ? saved : { ...saved, freq: 'semimonthly', pay: DEFAULT_PAY.semimonthly };
    const m = p.members.find(x => N(x.id) === me.id), person = m ? { id: me.id, handle: m.handle, name: m.name, cover: m.cover, kind: 'member', role: m.role } : null;
    const periods = await periodsOf(k, p), today = todayIn(now()), pages = Math.max(1, Math.ceil(periods.length / PER_PAGE));
    const at = Math.min(Math.max(0, Math.floor(N(query.page) || 0)), pages - 1), shown = person && saved.freq ? periods.slice(at * PER_PAGE, at * PER_PAGE + PER_PAGE) : [];
    const lines = await Promise.all(shown.map(async x => {
      const c = await compute(me, k, p, [person], x, sets), s = c.sheet[0] || { tasks: [], expenses: [], adjustments: [], net: {}, earned: {} };
      return { start: x.start, end: x.end, pay: x.pay, hashtag: x.hashtag, current: x.start <= today && today <= x.end, paid: !!x.pay && x.pay <= today,
        net: s.net, rate: s.rate, lines: { tasks: s.tasks, reimbursements: s.expenses, adjustments: s.adjustments, rent: s.rent }, breakdown: breakdown(s) };
    }));
    const cur = p.currency ? { handle: p.currency.handle, name: p.currency.name, code: codeOf(p.currency) } : null;
    const rk = await rb.ids(), currencies = new Set((p.currencies || []).map(c => String(c.handle).toLowerCase()));
    const rbs = person ? await rb.mine(me, rk, currencies, { space: N(p.space.id), periods: periods.map(x => x.id) }) : [];
    // the payroll each reimbursement is paid back in: the period of the day it was written, by the space's settings (Vancouver time)
    for (const x of rbs) { const d = todayIn(Date.parse(x.time)), per = periodOf(sets, d); x.period = { start: per.start, end: per.end }; if (!x.currency && cur) x.currency = cur.code; }
    return { ok: true, view: 'mine', spaces: mine.map(x => ({ handle: x.handle, name: x.name, runs: !!x.runs })),
      space: { handle: p.space.handle, name: p.space.name, cover: p.space.cover }, runs: !!p.runs, currency: cur, settings: { freq: sets.freq, saved: !!saved.freq },
      person: !!person, history: lines, page: at, pages, total: periods.length, perPage: PER_PAGE, today, reimbursements: rbs, canAdd: !!(person && cur && rk.expense) };
  }
  // the reimbursement form's data, and a reimbursement added (Reimbursements, apps/7687070.reimburse.js)
  const reimburseForm = (me, query) => rb.form(me, query);
  async function reimburse(site, me, body) { const done = await rb.add(site, me, body); forget(me); return done; }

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
    const link = async (run, type, to, value) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6) AS id`, [site.id, me.id, type, pid, to, value ?? null]))[0].id);
    const voidAll = async (run, type, to) => { for (const l of await run(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [type, pid, to])) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]); };
    const write = work => together(pool, work);
    if (what === 'settings') {
      const f = FREQS.find(x => x[0] === body.freq);
      if (!f) throw new Say(Sx('SayChooseHowOftenThePayrollIsMade', "Choose how often the {payroll} is made"));
      const pay = payDaysOf(f[0], body.pay).join(','), anchor = isDay(body.anchor) ? body.anchor : '', notes = String(body.notes || '').replace(/\r/g, '').trim().slice(0, 2000);
      const had = await settingsOf(k, p);
      await write(async run => {
        if (had.freq !== f[0]) { for (const [, h] of FREQS) if (k[h]) await voidAll(run, k.PayrollFrequency, k[h]); await link(run, k.PayrollFrequency, k[f[1]]); }
        for (const [type, v, was] of [[k.PayrollPayDays, pay, had.pay.join(',')], [k.PayrollStartsOn, anchor, had.anchor], [k.PayrollNotes, notes, had.notes]]) {
          if (!type || v === was) continue;
          await voidAll(run, type, k.Payroll); if (v) await link(run, type, k.Payroll, v);
        }
      });
      log('[payroll] member ' + me.id + ' set the payroll of space ' + pid + ': ' + f[0] + ' ' + pay);
      return { ok: true };
    }
    if (what === 'person' || what === 'staff') {
      const h = String(body.person || '').replace(/^@/, '').trim(), [u] = h ? await q(`SELECT id, handle FROM mench.entities WHERE lower(handle) = lower($1)`, [h]) : [];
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
        await write(async run => { await voidAll(run, k.ProjectTeamUser, uid); if (on !== byConn) await link(run, k.ProjectTeamUser, uid, on ? 'in' : 'out'); });
        log('[payroll] member ' + me.id + (on ? ' added team entity ' : ' took team entity ') + uid + (on ? ' to' : ' out of') + ' space ' + pid);
        return { ok: true };
      }
      const { people } = await peopleOf(me, k, p);
      if (!people.some(x => x.id === uid)) throw new Say(Sx('SayThatPersonIsNotInThisSpace', "That person is not in this {space}"));
      const one = v => { if (v === undefined) return undefined; const s = String(v ?? '').trim(); if (!s) return ''; const n = amountOf(s); if (n === null || n < 0 || n > 100000) throw new Say(Sx('SayAnAmountIsANumberSuchAs250usi', "An amount is a number, such as 25")); return String(n); };
      const rate = one(body.rate), rent = one(body.rent);
      await write(async run => {
        for (const [type, v] of [[k.PayrollHourlyRate, rate], [k.PayrollRent, rent]]) { if (v === undefined || !type) continue; await voidAll(run, type, uid); if (v) await link(run, type, uid, v); }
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
      const [type] = await q(`SELECT handle, name FROM mench.entities WHERE id = $1`, [kind === 'expense' ? k.PayrollExpense : k.PayrollAdjustment]), typeH = type.handle;
      const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 120) || type.name;
      // read by who runs the space (@OnlyWhoRunsTheSpace: spaces.js), and by whom it is for
      const text = [Sx('SayFor47q2', "{} for {}: {}", type.name, who.name, note), '@' + typeH + ' ' + amount, (who.id === me.id ? '@' : ';@') + who.handle, '+#' + per.hashtag, ';@' + p.space.handle].join('\n');
      const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
      log('[payroll] member ' + me.id + ' added ' + (kind === 'expense' ? 'a reimbursement' : 'an adjustment') + ' to payroll #' + per.hashtag);
      return { ok: true, hashtag: done.hashtag };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }

  // A period's intent, written as whoever adds it: once (a period already added is said to be so)
  async function addPeriod(site, me, k, p, set, period, loopTag) {
    const had = (await periodsOf(k, p)).find(x => x.start === period.start && x.end === period.end);
    if (had) return { ok: true, already: true, hashtag: had.hashtag, period };
    const hs = new Map((await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1::bigint[])`, [[k.Payroll, k.PayrollStart, k.PayrollEnd, k.PayrollPayDate]])).map(u => [N(u.id), u.handle]));
    const label = d => { const [y, m, dd] = parts(d); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    const year = parts(period.end)[0], title = Sx('SayPayrollTo9ko1', "{Payroll}: {}, {} to {}, {}", p.space.name, label(period.start), label(period.end), year);
    const text = [title, '@' + hs.get(k.PayrollStart) + ' ' + period.start, '@' + hs.get(k.PayrollEnd) + ' ' + period.end, '@' + hs.get(k.PayrollPayDate) + ' ' + period.pay, '@' + hs.get(k.Payroll), loopTag ? '+#' + loopTag : '', ';@' + p.space.handle].filter(Boolean).join('\n');
    const done = await pub.publish(pool, q, { site, me: { id: me.id, admin: !!me.admin }, text, language: 'en' });
    log('[payroll] member ' + me.id + ' added the payroll of space ' + p.space.id + ' for ' + period.start + ' to ' + period.end + ' as #' + done.hashtag + (loopTag ? ', for the loop #' + loopTag : ''));
    return { ok: true, hashtag: done.hashtag, period };
  }

  // A loop that references @PayrollNextPeriod: for each space its writer runs whose payroll is set (those its intent names,
  // or every one), the period today falls in is added once it has begun. What it adds answers the loop.
  async function loopRun(site, me, loop, refs = []) {
    const k = await ids();
    if (!ready(k)) return { found: [], trouble: [Sx('SayPayrollIsNotReadyOnThisLedgerYet8bch', "{payroll} is not ready on this {ledger} yet")] };
    const mine = await runsAll(me), named = await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1::bigint[])`, [refs.map(N)]);
    const some = mine.filter(p => named.some(n => n.handle.toLowerCase() === p.space.handle.toLowerCase())), found = [], trouble = [];
    for (const p of some.length ? some : mine) {
      try {
        const set = await settingsOf(k, p); if (!set.freq) continue;
        const r = await addPeriod(site, me, k, p, set, periodOf(set, todayIn(now())), loop.hashtag);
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
      off: (staff || []).filter(t => !t.genie && t.via.some(h => conns.has(h))).length };
  }
  // The staff of each of these spaces, for the list of Spaces: Map(space → [their ids]). Null while they are still being read
  // from the connections
  async function staffIn(me, pids) {
    const k = await ids(), out = new Map(pids.map(p => [N(p), []]));
    if (!out.size) return out;
    const staff = await portfolio.teamUsers(me, 1500).catch(() => null);
    if (!staff) return null;
    const hand = new Map();
    if (k.ProjectTeamUser) for (const r of await q(`SELECT entity_in, entity_out, value FROM mench.links WHERE type = $1 AND entity_in = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [k.ProjectTeamUser, [...out.keys()]]))
      hand.set(N(r.entity_in) + ':' + N(r.entity_out), String(r.value || '').toLowerCase());
    for (const pid of out.keys()) out.set(pid, staff.filter(t => { const mark = hand.get(pid + ':' + t.id) || ''; return t.genie && (mark === 'in' || (t.spaces.includes(pid) && mark !== 'out')); }).map(t => t.id));
    return out;
  }
  // Which of these spaces have a payroll set: whoever is taken out of one is no longer paid by it (apps/5734145.js says so first)
  const paying = async list => { const k = await ids(); return new Set(!k.PayrollFrequency || !list.length ? [] : (await q(`SELECT DISTINCT entity_in FROM mench.links WHERE type = $1 AND entity_in = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [k.PayrollFrequency, list])).map(r => N(r.entity_in))); };
  // the spaces whose payroll is set: only these are looked at
  const areSet = async k => new Set((await q(`SELECT DISTINCT l.entity_in FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1 AND l.type = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [k.PayrollFrequency])).map(r => N(r.entity_in)));
  // how many a member's payroll holds, for the left menu: the people of the first payroll they run, once one is set
  const counted = new Map();
  async function count(me) {
    if (!me) return null;
    const had = counted.get(me.id); if (had && now() - had.at < 120000) return had.n;
    const k = await ids(); if (!ready(k)) return null;
    const set = await areSet(k);
    const keep = n => { counted.set(me.id, { at: now(), n }); return n; };
    if (!set.size) return keep(0);
    for (const p of await runsAll(me)) {
      if (!set.has(p.space.id)) continue;
      const s = await settingsOf(k, p); if (!s.freq) continue;
      const { people, reading } = await peopleOf(me, k, p);
      return reading ? null : keep(people.length);
    }
    return keep(0);
  }
  // the payrolls a member has to pay now, the number beside Payroll: of each space they run whose payroll is set, the period that is over and whose pay day is today or still to come
  async function due(me) {
    if (!me) return null;
    const k = await ids(); if (!ready(k)) return null;
    const set = await areSet(k), today = todayIn(now()); let n = 0;
    for (const p of set.size ? await runsAll(me) : []) { if (!set.has(p.space.id)) continue; const s = await settingsOf(k, p), last = s.freq ? beforeOf(s, periodOf(s, today)) : null; if (last && last.pay >= today) n++; }
    return n;
  }
  const forget = me => counted.delete(me.id);

  return { page, history, reimburseForm, reimburse, act, loopRun, spaceView, staffIn, paying, count, due, forget, ids, Say };
};
Object.assign(module.exports, { periodOf, nextOf, beforeOf, payDaysOf, dayStarts, todayIn, codeOf, amountOf, FREQS, breakdown, PER_PAGE });
