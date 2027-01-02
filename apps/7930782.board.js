// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). Its overview: what is still to come of the stays of some days, what of it is due and what overdue, by which listings, and how that went from day to day.
// Arithmetic alone, and nothing of Mench. What Mench is, in full: https://mench.com/about
'use strict';
const { titles } = require('../listorder');
/* A stay is as apps/7930782.match.js has it, with what its PMS says was paid (`paid`) and given back (`back`), and how it stands (`is` and `state`, apps/7930782.js). Money is in cents and a day is a number.

   What is still to come of a stay is what the host is to be paid for it, less what is on file as paid, at its PMS or in the accounts that are connected, whichever says more. It is one of three:

     not due yet   before the day the payout rules say the money is sent, which may be the day it was booked, or one after check-in or check-out. Of a channel no rule names, that is the day of check-in
     due           from that day on. Of a stay that is paid in parts, those that were sent by now are due, and the others are not yet
     overdue       so many days after the last one its rule gives (`from`, which a rule on Mench says as well: #CallAPayoutOverdueOnceItsTimeIsUp). Where no rule gives a last day nobody knows, so it is never overdue
     waiting       it would be overdue, but somebody wrote down by which day it is to come (`wait`, apps/7930782.notes.js), and that day is not over

   What comes to no more than its channel may keep for itself, once anything came, is not missing, and neither is a cent. Of a stay a rule says nothing is to come of (`never`, apps/7930782.match.js), nothing is from the day on that it
   says: it is none of the three, and not paid either. Of one that was canceled (`off`) what its PMS says is still paid for it is to come, where a rule names its status (`still`, stillOf), and nothing of any other. */
const low = s => String(s ?? '').toLowerCase(), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; }, group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (m.has(k)) m.get(k).push(x); else m.set(k, [x]); } return [...m]; };

// the rule that gives a stay the longest, and the day its money is sent
const termOf = s => s.terms.reduce((a, t) => (!a || t.to > a.to ? t : a), null), begins = (s, t = termOf(s)) => (t ? t.sent : s.a);
/** whether it was canceled, and nothing is paid for it any more */
const lost = s => !!s.off && !s.still;
/** What is still to come of a stay on a day, or null where all of it is there: { s, cents: what of it is due, later: what is not yet, by: the last day of the first of it that is missing, next: that of the first that is not due
    yet, late, age }. `late`: for how many days it is overdue, null where it is not. `wait`: the day it waits for, where it would be overdue without. `age`: how many days ago it began. `from`: from how many days past its last one it is overdue, null where no rule on Mench calls a payout late */
function weighed(s, today, from = 1) {
  if (lost(s) || s.is === 'done') return null; const t = termOf(s), parts = t ? t.parts : 1, asked = k => (k >= parts ? s.due : Math.round(s.due * Math.min(1, k * t.every / s.nights))), now = begins(s, t) > today ? 0 : parts > 1 ? Math.min(parts, Math.floor((today - t.sent) / t.every) + 1) : 1;
  const has = Math.max(0, s.paid - s.back, (s.state && s.state.got) || 0), keeps = has && t && s.fee > 0 && s.fee * 100 <= s.due * t.less ? s.fee / s.due : 0, lacks = k => asked(k) * (1 - keeps) - has > 1;
  if (!lacks(parts)) return null;
  let k = 1; while (!lacks(k)) k++;                          // the first of its parts that is not all there
  const last = n => (t ? t.to - (parts - n) * t.every : s.a), cents = k <= now ? asked(now) - has : 0, past = cents && t ? today - last(k) : -1, over = from !== null && past >= Math.max(0, from), wait = over && s.wait >= today ? s.wait : undefined;
  return { s, cents, later: s.due - has - cents, by: last(k), next: last(Math.min(parts, Math.max(k, now + 1))), late: over && !wait ? past : null, wait, age: today - s.a };
}
/** Whether a rule says, by that day, that nothing is to come of a stay some of whose money is missing */
const never = (s, today) => !!s.never && today >= s.never.from && !!weighed(s, today);
const stands = (s, today, from) => (never(s, today) ? null : weighed(s, today, from));
/** What is still to come of a stay, each part of it by itself: [{ cents, day: the last day its rule gives it, or the one somebody named, late: it is overdue and nobody knows when it comes }], what is due of it first. Of a stay that is paid in parts each of those that are not due yet has a day of its own */
function pieces(s, today, from) {
  const o = stands(s, today, from); if (!o) return []; const t = termOf(s), out = o.cents ? [{ cents: o.cents, day: o.wait || Math.max(today, o.by), late: o.late !== null }] : []; let rest = o.later, day = o.next;
  const each = t && t.parts > 1 ? Math.max(1, Math.round(s.due * t.every / s.nights)) : rest; while (rest > 0) { out.push({ cents: Math.min(each, rest), day: Math.max(today, day), late: false }); rest -= each; day += t ? t.every : 0; } return out;
}
/** The same of a stay something is due of, or null */
const owed = (s, today, from) => (o => (o && o.cents ? o : null))(stands(s, today, from));

/** The days of a span as they are drawn, by how far away they are, in so many parts at the most: [{ from, to }] */
function columns(from, to, parts) { const step = Math.max(1, Math.ceil((to - from + 1) / parts)), out = []; for (let a = from; a <= to; a = out[out.length - 1].to + 1) out.push({ from: a, to: Math.min(to, from + step * (out.length + 1)) }); return out; }

/* The stays that began in some days, or begin in them, weighed: { its: what is still to come of each, before: what is due of the ones that began before, paid: the stays all of whose money is there, none: what would be to come of those
   a rule says nothing is, board: what is shown of them }
     today, days, from, to    the days: from so many back on, or from the first there is ('all'), and whatever is ahead; or from one to another
     since                    nothing that began before this day is looked at
     old                      and nothing that began before this one is counted among the older ones, which began before the days looked at
     tag, by, status          of the listings with one tag alone, of one channel, and of one status, each by its name
     tagsOf(stay)             the tags of its listing
     worth(cur)               what one of a currency is worth in US dollars, 0 where nobody knows: sums in several are added up in the one most of it is in
     most                     how many listings are told of each order: `listings` begins with the ones the most is due of, and `many` says which of them have the most stays, by their place in it
     parts                    in how many parts the days since check-in are drawn, and those ahead
     soon                     how many days ahead what is not due yet is drawn, by the day it should have come
     overdue                  from how many days past its last one a payout is overdue (stands)
   In the board, `left` is all that is still to come, and `when` how much of it is overdue, waits, is due and is not due yet; `none` is what is not, by the rule that says so. `n`, `sum`, `late` and the listings are of what is due. `homes` is how many listings something is due of, `of` how many
   had a stay whose money should have been sent by now, and `lacks` the currencies nobody knows the rate of */
function overview(stays, { today, days = 'all', from = 0, to = 0, since = 0, old = 0, tag = '', by = '', status = '', tagsOf = () => [], worth = () => 0, most = 100, parts = 6, soon = 90, overdue = 1 }) {
  stays = stays.filter(s => s.a >= since);
  const z = to || Infinity, first = stays.reduce((a, s) => Math.min(a, s.a), today), a = Math.min(z, from || (days === 'all' ? first : today - days + 1)), on = s => s.a >= a && s.a <= z;
  const tagged = s => !tag || tagsOf(s).some(t => low(t) === low(tag)), booked = s => !by || low(s.name) === low(by), stood = s => !status || low(s.status) === low(status), fits = s => tagged(s) && booked(s) && stood(s);
  const all = stays.map(s => stands(s, today, overdue)).filter(Boolean), open = new Set(all.map(o => o.s)), near = all.filter(o => on(o.s)), its = near.filter(o => fits(o.s)), before = all.filter(o => o.cents && o.s.a < a && o.s.a >= old && fits(o.s)), none = stays.filter(s => on(s) && fits(s) && never(s, today)).map(s => weighed(s, today, overdue)), gone = new Set(none.map(o => o.s)), paid = stays.filter(s => on(s) && fits(s) && !lost(s) && !open.has(s) && !gone.has(s));
  const due = its.filter(o => o.cents), ahead = its.filter(o => o.later), late = list => list.filter(o => o.late !== null), cents = o => o.cents, later = o => o.later, left = o => o.cents + o.later;
  // money by its currency, the most of it first; and all of it in one, the currency most of what is still to come is in
  const money = (list, cur, of) => group(list, cur).map(([cur, its]) => ({ cur, cents: sum(its, of) })).sort((x, y) => y.cents * (worth(y.cur) || 1) - x.cents * (worth(x.cur) || 1)), own = (list, of = cents) => money(list, o => o.s.cur, of);
  const { cur } = own(its, left)[0] || own(all, left)[0] || money(stays, s => s.cur, s => s.due)[0] || { cur: '' }, rate = c => (c === cur ? 1 : worth(c) && worth(cur) ? worth(c) / worth(cur) : 0), total = (list, of = cents) => Math.round(sum(list, o => of(o) * rate(o.s.cur))), part = (list, of) => ({ n: list.length, sum: total(list, of), own: own(list, of) });

  const homes = group(due, o => o.s.on).map(([, list]) => ({ h: list[0].s.l.h, t: list[0].s.l.t, n: list.length, late: late(list).length, sum: total(list), own: own(list) })), first$ = (f, g) => [...homes].sort((x, y) => f(y) - f(x) || g(y) - g(x) || titles(x.t, y.t)).slice(0, most);
  const high = first$(x => x.sum, x => x.n), many = first$(x => x.n, x => x.sum), listings = [...new Set([...high, ...many])];
  // what each tag, each channel and each status would leave, the others as they are. One that is chosen stays to be seen where nothing is left of it
  const tags = group(near.filter(o => booked(o.s) && stood(o.s)).flatMap(o => [...new Set(tagsOf(o.s))]), t => t).map(([name, list]) => ({ name, n: list.length })), each = (of, others, chosen) => { const all = group(near.filter(o => others.every(f => f(o.s))), o => o.s[of]).map(([name, list]) => ({ name, n: list.length, sum: total(list, left) })); return chosen && !all.some(x => low(x.name) === low(chosen)) ? [...all, { name: chosen, n: 0, sum: 0 }] : all; };
  const channels = each('name', [tagged, stood], by), statuses = each('status', [tagged, booked], status); if (tag && !tags.some(x => low(x.name) === low(tag))) tags.push({ name: tag, n: 0 });
  // by how long ago the stay began, those that are still to begin first; and what is not due yet, by how many days are left until it should be there
  const drawn = (x, list) => ({ ...x, n: list.length, sum: total(list), late: total(late(list)) }), coming = (x, list) => ({ ...x, n: list.length, sum: total(list, later) }), early = due.filter(o => o.age < 0), end = Math.max(0, today - Math.min(z, today));
  const ages = [...(early.length ? [drawn({ ahead: true }, early)] : []), ...(a > today ? [] : columns(end, today - a, parts).map(x => drawn(x, due.filter(o => o.age >= x.from && o.age <= x.to))))];
  const next = ahead.length ? [...columns(0, soon - 1, parts).map((x, i, all) => ({ from: x.from || 1, to: i < all.length - 1 ? x.to : soon })).map(x => coming(x, ahead.filter(o => o.next - today >= x.from && o.next - today <= x.to))), coming({ from: soon + 1 }, ahead.filter(o => o.next - today > soon))] : [];
  return { its, before, paid, none, today, overdue, on, fits, rate, board: {
    from: a, to: to ? z : 0, cur, left: part(its, left), when: { late: part(late(due), cents), wait: part(due.filter(o => o.wait), cents), now: part(due.filter(o => o.late === null && !o.wait), cents), later: part(ahead, later) }, paid: { n: paid.length, ahead: paid.filter(s => s.z > today).length }, none: group(none, o => o.s.never.rule).map(([rule, list]) => ({ rule, ...part(list, left) })),
    sum: total(due), own: own(due), n: due.length, late: { n: late(due).length, sum: total(late(due)) }, before: { n: before.length, sum: total(before), from: Math.max(old, first), to: a - 1 }, lacks: [...new Set([...its, ...before].map(o => o.s.cur))].filter(c => !rate(c)),
    homes: homes.length, of: new Set(stays.filter(s => !lost(s) && on(s) && fits(s) && begins(s) <= today && !gone.has(s)).map(s => s.on)).size, listings, many: many.map(x => listings.indexOf(x)), ages, soon: next,
    channels: channels.sort((x, y) => y.sum - x.sum || y.n - x.n), statuses: statuses.sort((x, y) => y.n - x.n || y.sum - x.sum), tags: tags.sort((x, y) => titles(x.name, y.name)) } };
}
/** What of it one press shows: 'due', all that is due; 'late', what of it is overdue, 'wait', what waits for a day somebody named, and 'now', the rest; 'later', what is not due yet; 'never', what a rule says nothing is to come of; 'before', what is due of the ones that began
    before those days; 'ahead', what is due of a stay that is still to begin; '@Loft', what is due of one listing, or of every unit of a building, and 'late@Loft' or 'later@Loft' what of it is that; '16-30', of the stays that began so many days ago; 'in-16-30', what is not due yet and should be there in so many days, and 'in-91' in that many or
    more; 'on-3-9', all that should be there in so many days, what is due already too, as Cash Flow puts it into a week; anything else, all that is still to come */
const of = (s, listing) => [s.l.h, s.l.over].some(h => h && low(h) === low(listing));      // (over: the building a unit is of)
function some({ its, before, none, today, overdue }, which) {
  const [, how, home] = /^([a-z]*)@(.+)$/i.exec(which) || []; if (home) return some({ its, before, none, today, overdue }, how || 'due').filter(o => of(o.s, home));
  const [, a, z] = /^on-(\d+)-(\d+)$/.exec(which) || []; if (a) return its.flatMap(o => { const all = pieces(o.s, today, overdue), here = all.filter(p => !p.late && p.day - today >= Number(a) && p.day - today <= Number(z)), cents = o.cents && here[0] === all[0] ? here[0].cents : 0; return here.length ? [{ ...o, cents, later: sum(here, p => p.cents) - cents, next: here[0].day, by: here[0].day }] : []; });
  const [, soon, from, to] = /^(in-)?(\d+)(?:-(\d+))?$/.exec(which) || [], within = v => v >= Number(from) && (!to || v <= Number(to)), due = its.filter(o => o.cents);
  return which === 'before' ? before : which === 'never' ? none : which === 'due' ? due : which === 'late' ? due.filter(o => o.late !== null) : which === 'wait' ? due.filter(o => o.wait) : which === 'now' ? due.filter(o => o.late === null && !o.wait) : which === 'later' ? its.filter(o => o.later) : which === 'ahead' ? due.filter(o => o.age < 0)
    : from && soon ? its.filter(o => o.later && within(o.next - today)) : from ? due.filter(o => within(o.age)) : its;
}
/* How it went: what was due at the end of each of these days, how much of it was overdue, and what was not due yet: [{ day, n, sum, late, later }], `n` of the ones something was due of.
     then(stay, day)          the stay as it stood that day, null where Mench did not hold it yet
     on(stay, day)            whether it is one of those that count that day
     rate(cur)                what one of its currency is worth in the one the sums are in */
function course(days, stays, { then, on, rate, overdue = 1 }) {
  return days.map(day => { const list = stays.flatMap(s => { const x = on(s, day) && then(s, day), o = x && stands(x, day, overdue); return o ? [o] : []; }), all = (its, f = o => o.cents) => Math.round(sum(its, o => f(o) * rate(o.s.cur))), due = list.filter(o => o.cents); return { day, n: due.length, sum: all(due), late: all(due.filter(o => o.late !== null)), later: all(list, o => o.later) }; });
}
module.exports = { stands, lost, never, owed, pieces, columns, overview, some, of, course };
