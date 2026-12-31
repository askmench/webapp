// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). Its overview: what is still owed of the stays of some days, how much of it is overdue, and by which listings. Arithmetic alone, and nothing of
// Mench. What Mench is, in full: https://mench.com/about
'use strict';
const { titles } = require('../listorder');
/* A stay is as apps/7930782.match.js has it, with what its PMS says was paid (`paid`) and given back (`back`), and how it stands (`is` and `state`, apps/7930782.js). Money is in cents and a day is a number.

   What is owed of a stay is what its channel should have sent by today, less what is on file as paid, at its PMS or in the accounts that are connected, whichever says more:

     nothing is owed   before the day the payout rules say the money is sent. Of a channel no rule names, that is the day of check-in
     month by month    of a stay that is paid in parts, those that were sent by now
     not missing       is what comes to no more than its channel may keep for itself, once anything came, and what is a cent

   It is overdue once the last day its rule gives has passed. Where no rule gives one nobody knows, so it is never overdue. */
const low = s => String(s ?? '').toLowerCase(), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; }, group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (m.has(k)) m.get(k).push(x); else m.set(k, [x]); } return [...m]; };
const COLUMNS = 6;                                           // in how many parts the days since check-in are drawn

// the rule that gives a stay the longest, and the day its money is sent
const termOf = s => s.terms.reduce((a, t) => (!a || t.to > a.to ? t : a), null), begins = (s, t = termOf(s)) => (t ? t.sent : s.a);
/** What is owed of a stay today: { s, cents, late, age }, or null. `late`: for how many days it is overdue, 0 where it is not. `age`: how many days ago it began */
function owed(s, today) {
  const t = termOf(s); if (s.off || s.is === 'done' || begins(s, t) > today) return null;
  const parts = t ? t.parts : 1, asked = k => (k >= parts ? s.due : Math.round(s.due * Math.min(1, k * t.every / s.nights))), now = parts > 1 ? Math.min(parts, Math.floor((today - t.sent) / t.every) + 1) : 1;
  const has = Math.max(0, s.paid - s.back, (s.state && s.state.got) || 0), keeps = has && t && s.fee > 0 && s.fee * 100 <= s.due * t.less ? s.fee / s.due : 0, lacks = k => asked(k) * (1 - keeps) - has > 1;
  if (!lacks(now)) return null;
  let k = 1; while (!lacks(k)) k++;                          // the first of its parts that is not all there
  return { s, cents: asked(now) - has, late: t ? Math.max(0, today - (t.to - (parts - k) * t.every)) : 0, age: today - s.a };
}

/** The days of a span as they are drawn, by how long ago they were: [{ from, to }] */
function columns(from, to) { const step = Math.max(1, Math.ceil((to - from + 1) / COLUMNS)), out = []; for (let a = from; a <= to; a = out[out.length - 1].to + 1) out.push({ from: a, to: Math.min(to, from + step * (out.length + 1)) }); return out; }

/* The stays that began in some days, weighed: { its: what is owed of each, before: the same of the ones that began before, board: what is shown of them }
     today, days, from, to    the days: from one to another, or so many back from today, or 'all' of them
     since                    nothing that began before this day is looked at
     old                      and nothing that began before this one is counted among the older ones, which began before the days looked at
     tag, by                  of the listings with one tag alone, and of one channel
     tagsOf(stay)             the tags of its listing
     worth(cur)               what one of a currency is worth in US dollars, 0 where nobody knows: sums in several are added up in the one most of it is in
     most                     how many listings are told of each order: `listings` begins with the ones the most is owed of, and `many` says which of them have the most stays, by their place in it
   In the board, `homes` is how many listings something is owed of, `of` how many had a stay that should have been paid by now, and `lacks` the currencies nobody knows the rate of */
function overview(stays, { today, days = 'all', from = 0, to = 0, since = 0, old = 0, tag = '', by = '', tagsOf = () => [], worth = () => 0, most = 100 }) {
  stays = stays.filter(s => s.a >= since);
  const z = to && to < today ? to : today, first = stays.reduce((a, s) => Math.min(a, s.a), z), a = Math.min(z, from || (days === 'all' ? first : z - days + 1)), on = s => s.a >= a && s.a <= z;
  const tagged = s => !tag || tagsOf(s).some(t => low(t) === low(tag)), booked = s => !by || low(s.name) === low(by), fits = s => tagged(s) && booked(s);
  const all = stays.map(s => owed(s, today)).filter(Boolean), near = all.filter(o => on(o.s)), its = near.filter(o => fits(o.s)), before = all.filter(o => o.s.a < a && o.s.a >= old && fits(o.s)), late = list => list.filter(o => o.late > 0);
  // money by its currency, the most of it first; and all of it in one, the currency most of what is owed is in
  const money = (list, cur, cents) => group(list, cur).map(([cur, its]) => ({ cur, cents: sum(its, cents) })).sort((x, y) => y.cents * (worth(y.cur) || 1) - x.cents * (worth(x.cur) || 1)), own = list => money(list, o => o.s.cur, o => o.cents);
  const { cur } = own(its)[0] || own(all)[0] || money(stays, s => s.cur, s => s.due)[0] || { cur: '' }, rate = c => (c === cur ? 1 : worth(c) && worth(cur) ? worth(c) / worth(cur) : 0), total = list => Math.round(sum(list, o => o.cents * rate(o.s.cur)));

  const homes = group(its, o => o.s.on).map(([, list]) => ({ h: list[0].s.l.h, t: list[0].s.l.t, n: list.length, late: late(list).length, sum: total(list), own: own(list) })), first$ = (f, g) => [...homes].sort((x, y) => f(y) - f(x) || g(y) - g(x) || titles(x.t, y.t)).slice(0, most);
  const high = first$(x => x.sum, x => x.n), many = first$(x => x.n, x => x.sum), listings = [...new Set([...high, ...many])];
  // what each tag and each channel would leave, the other as it is. One that is chosen stays to be seen where nothing is left of it
  const tags = group(near.filter(o => booked(o.s)).flatMap(o => [...new Set(tagsOf(o.s))]), t => t).map(([name, list]) => ({ name, n: list.length })), channels = group(near.filter(o => tagged(o.s)), o => o.s.name).map(([name, list]) => ({ name, n: list.length, sum: total(list) }));
  if (tag && !tags.some(x => low(x.name) === low(tag))) tags.push({ name: tag, n: 0 }); if (by && !channels.some(x => low(x.name) === low(by))) channels.push({ name: by, n: 0, sum: 0 });
  return { its, before, board: {
    from: a, to: z, cur, sum: total(its), own: own(its), n: its.length, late: { n: late(its).length, sum: total(late(its)) }, before: { n: before.length, sum: total(before), from: Math.max(old, first), to: a - 1 }, lacks: [...new Set([...its, ...before].map(o => o.s.cur))].filter(c => !rate(c)),
    homes: homes.length, of: new Set(stays.filter(s => !s.off && on(s) && fits(s) && begins(s) <= today).map(s => s.on)).size, listings, many: many.map(x => listings.indexOf(x)),
    ages: columns(today - z, today - a).map(x => { const list = its.filter(o => o.age >= x.from && o.age <= x.to); return { ...x, n: list.length, sum: total(list), late: total(late(list)) }; }),
    channels: channels.sort((x, y) => y.sum - x.sum || y.n - x.n), tags: tags.sort((x, y) => titles(x.name, y.name)) } };
}
/** What of it one press shows: 'late', what is overdue; 'before', what began before those days; '@Loft', of one listing; '16-30', so many days ago; anything else, all of it */
function some({ its, before }, which) {
  const [, from, to] = /^(\d+)-(\d+)$/.exec(which) || [];
  return which === 'before' ? before : which === 'late' ? its.filter(o => o.late > 0) : /^@/.test(which) ? its.filter(o => low(o.s.l.h) === low(which.slice(1))) : to ? its.filter(o => o.age >= Number(from) && o.age <= Number(to)) : its;
}
module.exports = { owed, columns, overview, some };
