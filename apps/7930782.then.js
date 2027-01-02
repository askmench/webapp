// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). What was so on an earlier day: how what is owed went day by day, what changed since somebody last looked, and how long each channel really took. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing of this is kept. All of it is read from the interactions that were written anyway: what the PMS of a stay had said of its money by a moment (portfolio.moneySaid), what came into an account by then, what was settled and what was
   written about it by then (apps/7930782.notes.js). The rates and the rules are those of today.

     course    what was due at the end of each day, and how much of it was overdue: a chart
     changes   since this member last looked, or since a day: what was paid, what became overdue, what was canceled and what was booked. Each time somebody opens the app is an interaction of its own (View App, apps/3453406.js), so when they looked
               last needs no word of theirs, and what is opened again within @MinutesAViewCountsOnce is the same look: what had changed stands there until it is over
     took      how many days after the day it counts from the money of each rule was really there, and which number would fit it. A rule is changed by whoever may change that intent, and only once they say so (`give`) */
const mench = require('../interactions'), zones = require('../zones'), B = require('./7930782.board'), NOTES = require('./7930782.notes'), { dayNo, dayOf } = require('./7930787.pace'), { SEEN_APP } = require('../ids');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; }, has = s => Math.max(0, s.paid - s.back, (s.state && s.state.got) || 0), low = s => String(s ?? '').toLowerCase();
const SAYS = require('../numbers')({ drawn: 'DaysPayoutsAreDrawnOver', visit: ['MinutesAViewCountsOnce', 60000], fits: 'PercentOfPayoutsARuleFits', few: 'PayoutsBeforeARuleIsWeighed', most: 'DaysAPayoutMayTake' });
const TERMS = { booked: 'PayoutDaysAfterBooking', in: 'PayoutDaysAfterCheckIn', out: 'PayoutDaysAfterCheckOut', arrives: 'PayoutDaysToArrive' };

/** The day by which so many of a hundred of these payouts were there, each said by how many days it took. Pure @param {number[]} took @param {number} percent @returns {number} */
const within = (took, percent) => [...took].sort((a, b) => a - b)[Math.max(0, Math.ceil(took.length * percent / 100) - 1)];

/* read(me)   everything this member looks after, as 7930782.js reads it, null while it is still being read   overview(all, f)   what is to come of it, of what was chosen over it (`over`: what can be)   termed(s)   when the money of a stay may come
   overdue()   from how many days past its last one a payout is overdue   dayIn(v)   a day, as the address says it   newRow   one that changed, as a list says it   change, writes   changes one line of an intent for whoever may, and says who may (apps/4592.js) */
module.exports = ({ q, pub, born, portfolio, read, overview, over, termed, overdue, dayIn, newRow, change, writes = async () => false }) => {
  // The days of a home begin by its own clock
  const ends = all => { const at = new Map(); return (s, day) => { const zone = all.zones.get(s.on) || 'UTC', k = zone + ' ' + day; if (!at.has(k)) at.set(k, zones.startOf(dayOf(day + 1), zone)); return at.get(k); }; };
  /** These stays as they stood at a moment: stood(stay, by, day) gives one as it was before `by`, `day` being its day at its home, null where Mench did not hold it yet; known(stay, by) says whether it did; and `said` what each was said to be paid, by when */
  async function back(me, all, stays) {
    const said = await portfolio.moneySaid(me, stays.map(s => s.id)), known = (s, by) => { const l = said.get(s.id); return !!l && l[0].at < by; };
    const stood = (s, by, day) => {
      const mark = all.settled.get(s.id), own = s.state ? s.state.pays.map(id => all.P.get(id)) : [], came = own.filter(p => p.day <= day), x = { ...s, paid: 0, back: 0, is: 'open', state: null, wait: NOTES.waits(s.notes || [], by) }; if (!known(s, by)) return null;      // (nothing had come of it before its PMS first said so)
      if (s.off && s.cAt >= by) Object.assign(x, { off: undefined, terms: termed({ ...s, off: undefined }) });      // (it was not canceled yet: it was to pay what any other does)
      for (const m of said.get(s.id)) if (m.at < by) Object.assign(x, m.says);
      if ((mark && new Date(mark.at).getTime() < by) || (s.is === 'done' && !mark && came.length === own.length)) x.is = 'done'; else if (came.length && !s.state.with.length) x.state = { got: sum(came, p => p.cents) }; return x;
    };
    return { said, known, stood };      // (an object with a `then` is waited for as a promise is)
  }

  /* GET /api/reconciliation?course=1, with the days, the tag, the channel and the status of the overview: what was due at the end of each day, how much of it was overdue, and what was not due yet: { days: [{ day, n, sum, late, later }],
     cur }, back to the first day nearly all of it was on Mench (`SAYS.drawn` days at the most). A first day somebody said takes off the days before what it takes off today, and nothing where it takes off nothing today */
  async function course(me, f = {}) {
    const all = await read(me); if (!all) return { ok: true, loading: true }; if (!all.any) return { ok: true, days: [] };
    const { board: b, fits, rate } = await overview(all, f), wide = b.days === 'all' ? Infinity : N(b.days), from = b.days ? 0 : dayIn(b.from), to = b.days ? 0 : dayIn(b.to) || Infinity, first = all.today - SAYS.drawn + 1, own = all.own > (b.days ? all.today - wide + 1 : from) ? all.own : 0;
    const on = (s, day) => (b.days ? s.a > day - wide : s.a >= from && s.a <= to), stays = [...all.stays, ...all.gone].filter(s => !s.l.off && s.a >= own && on(s, first) && fits(s)), { known, stood } = await back(me, all, stays), end = ends(all);
    // the days on which no more than one of a hundred that count was not on Mench yet: what a connection brought in later says nothing of the days before
    const days = []; for (let day = all.today; day >= first; day--) { const its = stays.filter(s => on(s, day) && s.b < day); if (its.length && its.filter(s => !known(s, end(s, day))).length * 100 > its.length) break; days.unshift(day); }
    const as = (s, day) => (f.status && s.off && s.cAt >= end(s, day) ? null : stood(s, end(s, day), day));      // (of the canceled ones alone: nothing before they were)
    return { ok: true, cur: b.cur, days: B.course(days, stays, { then: as, on, rate, overdue: overdue() }).map(x => ({ ...x, day: dayOf(x.day) })) };
  }

  /* When this member last opened the app before the visit that goes on now, in milliseconds, 0 where they never did */
  async function looked(me) {
    const at = N(await born.idOf(q, 'Reconciliation')) || 0, [r] = at ? await mench.interactions(q, { entity_app: at, entity_type: SEEN_APP, entity_in: at, entity_out: me.id, if: 'c.time < :by', given: { by: new Date(Date.now() - SAYS.visit).toISOString() } }, 'c.time', 'c.id DESC', 1) : [];
    return r ? new Date(r.time).getTime() : 0;
  }
  /* What is otherwise than at a moment, of the stays the overview is of: { paid, late, off, fresh }, each a list of [stay, what it is worth in cents, when it happened]. Paid: what came of them since, as their PMS says it. Late: what became
     overdue, and was not then. Off: what those that were canceled were to bring, less what is still paid for them. Fresh: what those that were booked since are to bring */
  async function otherwise(me, all, f, since) {
    const seen = await overview(all, f), its = all.stays.filter(s => !s.l.off && seen.on(s) && seen.fits(s)), gone = all.gone.filter(s => !s.l.off && s.cAt >= since && seen.on(s) && seen.fits(s)), { said, known, stood } = await back(me, all, [...its, ...gone]), out = { paid: [], late: [], off: [], fresh: [] }, now = new Map(seen.its.map(o => [o.s, o]));
    for (const s of [...its, ...gone]) {
      const day = dayNo(zones.dayIn(all.zones.get(s.on) || 'UTC', since)), x = stood(s, since, day), o = now.get(s), last = (said.get(s.id) || []).filter(m => m.at >= since).pop(), was = x && B.stands(x, day, overdue());
      if (s.off && s.cAt >= since) { const less = (x ? x.due - has(x) : 0) - (o ? o.cents + o.later : 0); if (less > 1) out.off.push([s, less, s.cAt]); continue; }
      if (!known(s, since)) { if (s.bAt >= since) out.fresh.push([s, s.due, s.bAt]); continue; }
      if (x.is !== 'done' && has(s) - has(x) > 1) out.paid.push([s, has(s) - has(x), last ? last.at : 0]);
      if (o && o.late !== null && (!was || was.late === null)) out.late.push([s, o.cents, 0]);
    }
    for (const list of Object.values(out)) list.sort((a, b) => b[1] - a[1] || a[0].id - b[0].id); return { ...out, seen };
  }
  const KINDS = ['paid', 'late', 'off', 'fresh'], keyOf = f => JSON.stringify(over.map(k => f[k] || '')), told = new Map();      // what was worked out for a member as they looked, so that a press on it lists those at once
  async function seenSince(me, all, f, since) {
    const r = await otherwise(me, all, f, since), its = Object.fromEntries(KINDS.map(k => [k, r[k].map(([s, ...x]) => [s.id, ...x])])); if (told.size > 200) told.clear(); told.set(me.id, { key: keyOf(f), at: Date.now(), since, its }); return { ...r, its };
  }
  /** GET /api/reconciliation?news=1, with what is chosen over the overview, and since which day (`since`) where it is not since they last looked: { since: the moment, '' where they never looked before, cur, paid, late, off, fresh: each { n, sum },
      where there are any, and with `rows` the reservations they are made of, each with its `kind` } @param {any} me @param {Record<string, any>} f */
  async function changes(me, f = {}) {
    const all = await read(me); if (!all) return { ok: true, loading: true }; if (!all.any) return { ok: true, since: '' };
    const day = dayIn(f.since), since = day ? zones.startOf(dayOf(day), [...all.zones.values()][0] || 'UTC') : await looked(me); if (!since) return { ok: true, since: '' };
    const r = await (day ? otherwise : seenSince)(me, all, f, since), { rate, board: b } = r.seen, whole = list => (list.length ? { n: list.length, sum: Math.round(sum(list, ([s, cents]) => cents * rate(s.cur))) } : undefined);
    const now = new Map(r.seen.its.map(o => [o.s, o])); return { ok: true, since: new Date(since).toISOString(), cur: b.cur, ...Object.fromEntries(KINDS.map(k => [k, whole(r[k])])), ...(f.rows ? { rows: KINDS.flatMap(k => r[k].map(x => ({ kind: k, ...newRow(all, k, x, now) }))) } : {}) };
  }
  /** The stays one of those numbers is made of: [[stay, cents, when]] @param {any} me @param {any} all @param {Record<string, any>} f @param {string} which 'new-paid', 'new-late', 'new-off' or 'new-fresh' */
  async function listed(me, all, f, which) {
    const k = which.slice(4), had = told.get(me.id), still = had && Date.now() - had.at < SAYS.visit; if (!KINDS.includes(k)) return [];
    const since = still ? had.since : await looked(me), its = still && had.key === keyOf(f) ? had.its : since ? (await seenSince(me, all, f, since)).its : { [k]: [] }, by = new Map([...all.stays, ...all.gone].map(s => [s.id, s])); return its[k].map(([id, ...x]) => [by.get(id), ...x]).filter(x => x[0]);
  }

  /* What the days of a rule count from, of a stay, and how many of them it gives: as the rule says it itself */
  const from = r => ['booked', 'in', 'out'].find(k => r[k] !== null), base = (r, s) => ({ booked: s.b, in: s.a, out: s.z })[from(r)], gives = r => r[from(r)] + r.arrives;
  /** GET /api/reconciliation?took=1: how it really went, for each rule that says when a payout is due, of the payouts whose days by it are over: { rules: [{ h, n: how many, since: the first day one of them counts from, came: how many are here, from: 'booked', 'in'
      or 'out', gives: how many days the rule gives, half, most: by which day half of those that are here were, and `part` of a hundred, null where they are too few to say, give: that day where it is another than the rule's, for whoever may change it }] }. What
      never came says nothing of how long it takes, and is what the rule is there to find. One that counts from the booking says what guests are asked to do, and keeps it. A stay counts where the day its rule counts from came after Mench first knew it, so
      that none is missing because it was paid before @param {any} me */
  async function took(me) {
    const all = await read(me); if (!all) return { ok: true, loading: true }; if (!all.any) return { ok: true, rules: [] };
    const mine = all.stays.filter(s => !s.l.off && !s.off && s.terms.length && s.a > all.today - SAYS.drawn), { said } = await back(me, all, mine), by = new Map(), dayAt = (s, at) => dayNo(zones.dayIn(all.zones.get(s.on) || 'UTC', at));
    for (const s of mine) {
      const r = all.rules.find(x => x.h === s.terms[0].rule), l = said.get(s.id); if (!r || r.every || !l || !from(r)) continue; const on = base(r, s); if (on + gives(r) > all.today || on < dayAt(s, l[0].at)) continue;
      const x = { due: s.due, paid: 0, back: 0 }; let at; for (const m of l) { Object.assign(x, m.says); if (x.paid - x.back >= x.due * (100 - r.less) / 100 - 1) { at = m.at; break; } } const pays = s.state && s.state.state === 'done' ? Math.max(...s.state.pays.map(id => all.P.get(id).day)) : undefined;
      const day = pays ?? (at ? dayAt(s, at) : undefined); by.set(r, [...(by.get(r) || []), { on, took: day === undefined ? undefined : Math.max(0, day - on) }]);
    }
    const rules = []; for (const [r, its] of by) {
      if (its.length < SAYS.few) continue; const k = from(r), here = its.filter(x => x.took !== undefined).map(x => x.took), says = here.length >= SAYS.few, most = says ? within(here, SAYS.fits) : null;
      rules.push({ h: r.h, n: its.length, since: dayOf(Math.min(...its.map(x => x.on))), came: here.length, from: k, gives: gives(r), half: says ? within(here, 50) : null, most, part: SAYS.fits, give: says && k !== 'booked' && most !== gives(r) && await writes(me, { id: r.id, creator: r.by }) ? most : undefined });
    }
    return { ok: true, rules };
  }
  /** POST /api/reconciliation { do: 'give', rule, days }: that rule gives its channel so many days from then on, counted as it counts them. One line of its intent is changed, by whoever may change that (apps/4592.js): how many days it may take, or, where the
      money was there before the day the rule has it sent, that day @param {any} site @param {any} me @param {{ rules: any[] }} all @param {{ rule?: any, days?: any }} body */
  async function give(site, me, all, { rule, days }) {
    const r = all.rules.find(x => low(x.h) === low(rule)), d = Math.round(N(days)), k = r && from(r); if (!r || !k || r.never || !(d >= 0 && d <= SAYS.most)) throw new pub.Say(Sx('SayThatIsNoSkillWhoseDaysCanBeChangedHere', "That is no {skill} whose days can be changed here"));
    const at = await born.idsOf(q, Object.values(TERMS)), called = new Map((await mench.entities(q, { id: Object.values(at).map(N) }, 'id, handle')).map(u => [N(u.id), u.handle])), field = x => called.get(N(at[low(TERMS[x])])), had = x => (r.does.find(y => y.key === x) || {}).to;
    const sets = d >= r[k] ? [['arrives', d - r[k]]] : [[k, d], ...(r.arrives ? [['arrives', 0]] : [])];
    for (const [x, v] of sets) { const was = had(x), done = await change(site, me, { intent: r.h, field: field(x), ...(was === undefined ? { adds: true } : { was: String(was) }), value: String(v) }); if (!done || done.ok === false) throw new pub.Say((done && done.error) || Sx('SayNothingWasChanged', "Nothing was changed")); } return { ok: true };
  }
  return { course, changes, listed, took, give };
};
Object.assign(module.exports, { within });
