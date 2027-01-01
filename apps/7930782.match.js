// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). Its arithmetic: which money pays for which stay, and nothing of Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* Money is in cents and a day is a number, so nothing is rounded.

   A stay      { id, ch, on, up, a, z, b, nights, cur, due, fee, terms, got }: its channel, by the key apps/3900264.bookings.js gives it; the listing it is on and that one's multi-unit; the days it begins, ends and
               was booked; what the host is to be paid for it, and what its PMS says the channel keeps; when that money may come (termsFor); and what came of it already
   A payment   { id, via, day, cents, cur, acct, who, on, by, names }: through the bank or through Stripe; the account it came into; the channel that paid it, by the words of the bank; the listing it
               names; whose it is, as its service tells one payer from another; and the stays it names itself

   Money is looked for in this order, and only what is beyond doubt is matched by itself:

     code       the payment names the stay
     amount     a payment by its channel, of just that amount, in the days it may come. Stays that ask for one amount are matched where each of them finds a payment
     together   the stays of one day, or of some days in a row, that add up to a payment to the cent: of all homes, of one building or of one home. Then the few that do
     parts      several payments that add up to one stay

   A sum is only taken for true where so few were tried that one would seldom fit by chance (`chance`, of a hundred). Where money fits but for what may have come off, or fits late, a person decides. */
const N = Number, sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; };

/* What a payout rule says (apps/7949897.rules.js), as this file reads it: its channels, whether it is for stays on a listing where reservations wait for a home (`waits`), where the money comes in (`via`; one that does not say it
   leaves it open), how many days after it was booked, after check-in or after check-out it is sent, how many days it may take, how much may come off, and how many days lie between its parts; or that none comes (`never`). `is`: the
   statuses it is for, each by its entity. One that names none is for every stay that goes ahead */
function ruleOf(r) {
  const to = k => { const d = r.does.find(x => x.key === k); return d ? d.to ?? 0 : null; }, has = k => r.does.some(d => d.key === k);
  const said = ['bank', 'stripe'].filter(has);
  return { ...r, ch: new Set(r.does.filter(d => d.key.startsWith('ch ')).map(d => d.key.slice(3))), is: new Set(r.does.filter(d => d.key.startsWith('is ')).map(d => N(d.key.slice(3)))), waits: has('waits'), never: has('never'), via: said.length ? said : ['bank', 'stripe'], booked: to('booked'), in: to('in'), out: to('out'), arrives: to('arrives') || 0, less: Math.min(99, to('less') || 0), every: to('every') || 0 };
}
// whether a rule is for this stay: of its channel, on such a listing, of its status, and with everything else that it asks for (`says`: what the stay's own fields say). One that names neither channels nor those listings is for none
const isFor = (r, s, holds) => (r.ch.size || r.waits) && (!r.ch.size || r.ch.has(s.ch)) && (!r.waits || !!s.waits) && (!r.is.size || r.is.has(s.statusId)) && !!holds(r, { nights: s.nights, ...s.says }, { every: true });
// the day it names, of this stay; null where it names none
const dayIn = (r, s) => (r.booked !== null ? s.b + r.booked : r.in !== null ? s.a + r.in : r.out !== null ? s.z + r.out : null);
/* When the money of a stay may come, by the rules that hold for it: [{ rule, booked: it counts from the day of booking, via, sent, from, to, less, parts, every }]. What goes through Stripe can be charged from the day the stay was booked.
   One that was canceled (`off`) goes by the rules of its channel as well, or by those that name its status alone where they say a day themselves. What is left of it is owed from the day it was canceled on (`c`), and as one sum */
function termsFor(s, rules, holds) {
  const out = [], its = rules.filter(r => !r.never && dayIn(r, s) !== null && isFor(r, s, holds)), own = its.filter(r => r.is.size);
  for (const r of own.length ? own : its) {
    const day = dayIn(r, s), sent = s.off && s.c ? Math.max(day, s.c) : day, parts = r.every && !s.off ? Math.max(1, Math.ceil(s.nights / r.every)) : 1, to = sent + (parts - 1) * r.every + r.arrives;
    for (const via of r.via) out.push({ rule: r.h, ...(r.booked !== null ? { booked: true } : {}), via, sent, from: (via === 'stripe' ? Math.min(s.b, day) : day) - 1, to, less: r.less, parts, every: r.every });
  }
  return out;
}
/** The rule by which a stay that was canceled is still paid for: one that names its status, and not that nothing comes. '' where none does: then nothing is to come of it @returns {string} */
const stillOf = (s, rules, holds) => (rules.find(r => r.is.size && !r.never && isFor(r, s, holds)) || { h: '' }).h;
/** From which day on nothing is to come of a stay, and by which rule: the first of those that say so, null where none does. One that names no day holds from the day the stay was booked. What is owed for a stay that was canceled is so
    whether it got a home or not, so of those only a rule that names its status says it
    @returns {{ rule: string, from: number } | null} */
function neverOf(s, rules, holds) { let first = null; for (const r of rules) if (r.never && (!s.off || r.is.size) && isFor(r, s, holds)) { const from = dayIn(r, s) ?? s.b; if (!first || from < first.from) first = { rule: r.h, from }; } return first; }

const pair = (p, s) => p.id + ' ' + s.id, left = s => s.due - (s.got || 0);
// what a stay asks for once its channel has kept its part, where a rule lets something come off; null where it keeps none
const net = (s, t) => t.less && s.fee > 0 && !s.got && s.fee * 100 <= s.due * t.less ? left(s) - s.fee : null;
/* Which currency an account keeps, where its bank does not say it: that of the stays its payments are matched to, once so many agree (`agree`), which are at least so many of a hundred (`share`) */
function currencies(ties, { agree = 3, share = 90 } = {}) {
  const seen = new Map(), out = new Map();
  for (const { pay, stay } of ties) if (!pay.cur && pay.acct && stay.cur) { const m = seen.get(pay.acct) || seen.set(pay.acct, new Map()).get(pay.acct); m.set(stay.cur, (m.get(stay.cur) || 0) + 1); }
  for (const [acct, m] of seen) { const [cur, n] = [...m].sort((a, b) => b[1] - a[1])[0], all = sum([...m.values()], x => x); if (n >= agree && n * 100 >= all * share) out.set(acct, cur); }
  return out;
}
/* The term by which this payment may be this stay's, or null. `late` and `early`: how many days after its time, and before it, it is still looked at */
const fitter = ({ apart, curs, late = 0, early = 0 }) => (p, s) => {
  if ((p.via !== 'stripe' && p.who !== s.ch) || (p.on && p.on !== s.on && p.on !== s.up) || apart.has(pair(p, s))) return null;
  const cur = p.cur || curs.get(p.acct); if (cur && s.cur && cur !== s.cur) return null;
  return s.terms.find(t => t.via === p.via && p.day >= t.from - early && p.day <= t.to + late) || null;
};

/** how many sets of k there are among n */
const choose = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - i + 1) / i; return v; };
/* Up to `first` sets of `k` of these amounts, sorted with the largest first, that add up to `target`: [[index]] */
function sums(list, target, k, first = 2) {
  const n = list.length, pre = [0], out = [], pick = []; for (const v of list) pre.push(pre[pre.length - 1] + v);
  const go = (i, rest, k) => {
    if (!k) { if (!rest) out.push([...pick]); return; }
    for (let j = i; j <= n - k && out.length < first; j++) {
      if (pre[j + k] - pre[j] < rest) return;                // the largest that are left do not reach it any more
      if (list[j] > rest || pre[n] - pre[n - k + 1] + list[j] > rest) continue;
      pick.push(j); go(j + 1, rest - list[j], k - 1); pick.pop();
    }
  };
  go(0, target, k); return out;
}
/* Which of these stays add up to a payment: { sets: [[stay]], sure }. First every run of days, of all homes, of one building and of one home; where no run does, every run but for one stay of it; where
   that does not either, sets of a few. It goes on until so many sums were tried that one would fit by chance in more than `chance` of a hundred cases (`all`: until `most` all the same, for a person to
   choose from). `must`: a stay each of them has to hold; `few`: whether more than runs is tried; `ask`: what a stay asks for */
function together(p, stays, { most, chance, all = false, first = 2, term, must = null, ask = left, few = true }) {
  const sets = new Map(), byCur = new Map(); let tried = 0;
  const found = list => { if (must && !list.includes(must)) return; const key = list.map(s => s.id).sort((a, b) => a - b).join(' '); if (!sets.has(key)) sets.set(key, list); }, add = (m, k, x) => { const had = m.get(k); if (had) had.push(x); else m.set(k, [x]); };
  for (const s of stays) { const t = term(p, s); if (t) add(byCur, s.cur, { s, sent: t.sent, c: ask(s) }); }
  const pools = [...byCur.values()].filter(l => l.length > 1 && (!must || l.some(x => x.s === must))), runs = [];
  for (const pool of pools) {
    const groups = new Map([['', pool]]); for (const x of pool) { add(groups, 'up ' + (x.s.up || x.s.on), x); add(groups, 'on ' + x.s.on, x); }
    for (const [k, group] of groups) if (group.length > 1 && !(k && group.length === pool.length)) { const days = new Map(); for (const x of group) add(days, x.sent, x); runs.push([...days].sort((a, b) => a[0] - b[0]).map(x => x[1])); }
  }
  const seldom = more => (tried + more) * 100 <= p.cents * chance, on = () => few && (all ? sets.size < first : !sets.size);
  for (const at of runs) for (let i = 0; i < at.length; i++) { let t = 0; const has = []; for (let j = i; j < at.length && t < p.cents; j++) { for (const x of at[j]) { t += x.c; has.push(x); } tried++; if (t === p.cents && has.length > 1) found(has.map(x => x.s)); } }
  const sure = seldom(0);
  // a run but for one of it, which was not paid, or not with the others
  if (on()) for (const at of runs) { const top = Math.max(...at.flat().map(x => x.c)); for (let i = 0; i < at.length; i++) { let t = 0; const has = []; for (let j = i; j < at.length && t <= p.cents + top; j++) { for (const x of at[j]) { t += x.c; has.push(x); } if (t <= p.cents || has.length < 3) continue; if (!all && !seldom(has.length)) break; tried += has.length; const out = has.find(x => x.c === t - p.cents); if (out) found(has.filter(x => x !== out).map(x => x.s)); } } }
  if (on()) for (let k = 2; k <= most && on(); k++) for (const pool of pools) {
    const own = must ? ask(must) : 0, list = pool.filter(x => x.s !== must && x.c < p.cents).sort((a, b) => b.c - a.c), of = must ? k - 1 : k, more = choose(list.length, of); if (list.length < of || (all ? more > 2e5 : !seldom(more))) continue;
    tried += more; for (const at of sums(list.map(x => x.c), p.cents - own, of, first)) found([...(must ? [must] : []), ...at.map(i => list[i].s)]);
  }
  return { sets: [...sets.values()].slice(0, first), sure: sure && sets.size === 1 };
}

/* Everything that fits, among the stays and the payments nothing is tied to yet: { ties: [{ pay, stay, how }], near: [{ pay, stays, off }] }. `ties` are beyond doubt. `near` fit but for a fee that is the same
   part of every price, as a payment processor's is, and wait for a person; `off` is that part, of a hundred. `known`: what is tied already ({ pay, stay }), `apart`: the pairs somebody took apart, which are
   not matched by themselves again. `fee`: how much of a price such a fee may be, of a hundred; `certain`: when the currency of an account is (currencies) */
function match({ stays, pays, apart = new Set(), known = [], most = 6, chance = 1, fee: feeMost = 5, certain = {} }) {
  stays = stays.map(s => ({ ...s }));
  const ties = [], used = new Set(known.map(t => t.pay.id)), full = new Set(), fee = new Set(), byId = new Map(stays.map(s => [s.id, s])), sorted = [...pays].sort((a, b) => a.day - b.day || a.id - b.id), ways = { bank: sorted.filter(p => p.via === 'bank'), stripe: sorted.filter(p => p.via === 'stripe') };
  const tie = (pay, stay, how) => { ties.push({ pay, stay, how }); used.add(pay.id); if (how === 'code') stay.got = Math.min(stay.due, (stay.got || 0) + pay.cents); if (how !== 'code' || left(stay) <= 0) full.add(stay.id); };
  for (const s of stays) if (left(s) <= 0) full.add(s.id);
  for (const p of sorted) if (!used.has(p.id)) for (const id of p.names || []) { const s = byId.get(id); if (s && !apart.has(pair(p, s))) tie(p, s, 'code'); }
  const term = fitter({ apart, curs: currencies([...known, ...ties], certain) }), openStays = () => stays.filter(s => !full.has(s.id) && s.terms.length);
  // the payments nothing is tied to that came in the days of this term
  const from = (list, day) => { let a = 0, z = list.length; while (a < z) { const m = (a + z) >> 1; if (list[m].day < day) a = m + 1; else z = m; } return a; };
  const within = t => { const list = ways[t.via], out = []; for (let i = from(list, t.from); i < list.length && list[i].day <= t.to; i++) if (!used.has(list[i].id)) out.push(list[i]); return out; };
  // the stays of a channel by the first day their money may come, so that a payment looks at those of its own weeks alone
  const lanes = new Map(); for (const s of stays) for (const t of s.terms) if (t.via === 'bank') { const l = lanes.get(s.ch) || lanes.set(s.ch, { list: [], span: 0 }).get(s.ch); l.list.push({ day: t.from, s }); l.span = Math.max(l.span, t.to - t.from); }
  for (const l of lanes.values()) l.list.sort((a, b) => a.day - b.day);
  const around = p => { const l = lanes.get(p.who), out = new Set(); if (l) for (let i = from(l.list, p.day - l.span); i < l.list.length && l.list[i].day <= p.day; i++) { const s = l.list[i].s; if (!full.has(s.id) && !s.got) out.add(s); } return [...out]; };

  // `less`: the channels that keep their part before they pay; of every other a stay asks for the whole price. `few`: whether sums of a few stays are tried, besides runs
  function pass(less, few) {
    const ask = s => { if (less.has(s.ch)) for (const t of s.terms) { const c = net(s, t); if (c !== null) return c; } return left(s); };
    for (let round = 0; round < 3; round++) {
      const before = ties.length;
      // one payment for one stay, to the cent: what asks for the same amount is looked at together
      {
        const by = new Map(); for (const p of sorted) if (!used.has(p.id)) { const had = by.get(p.cents); if (had) had.push(p); else by.set(p.cents, [p]); }
        const edges = [], at = new Map(), root = k => { let r = k; while (at.get(r) !== r) r = at.get(r); at.set(k, r); return r; };
        for (const s of openStays()) for (const p of by.get(ask(s)) || []) { const t = term(p, s); if (!t) continue; const a = 's' + s.id, b = 'p' + p.id; for (const k of [a, b]) if (!at.has(k)) at.set(k, k); at.set(root(a), root(b)); edges.push({ p, s, to: t.to }); }
        const groups = new Map(); for (const e of edges) { const k = root('s' + e.s.id), had = groups.get(k); if (had) had.push(e); else groups.set(k, [e]); }
        for (const its of groups.values()) {
          const want = new Set(its.map(e => e.s.id)), got = new Map();
          for (const p of [...new Set(its.map(e => e.p))].sort((a, b) => a.day - b.day)) { const e = its.filter(e => e.p === p && !got.has(e.s.id)).sort((a, b) => a.to - b.to)[0]; if (e) got.set(e.s.id, e); }      // each payment goes to the stay whose time runs out first
          if (got.size === want.size) for (const e of got.values()) tie(e.p, e.s, e.s.got ? 'parts' : 'amount');
        }
      }
      // several stays in one payment. Stripe pays none together: there each payment is a charge of its own
      for (const p of ways.bank) if (!used.has(p.id) && p.who) { const its = around(p); if (its.length < 2) continue; const { sets, sure } = together(p, its, { most, chance, term, ask, few: few && !fee.has(p.who) }); if (sure) for (const s of sets[0]) tie(p, s, 'together'); }
      // several payments for one stay: all that one payer paid, or, where nobody says who paid, a few that add up to it
      for (const s of openStays()) {
        const its = [...new Set(s.terms.filter(t => t.parts > 1 || t.via === 'stripe').flatMap(within))].filter(p => p.cents < left(s) && term(p, s)); if (its.length < 2) continue;
        const by = new Map(); for (const p of its) if (p.by) by.set(p.by, [...(by.get(p.by) || []), p]);
        let hit = [...by.values()].filter(l => l.length > 1 && sum(l, p => p.cents) === left(s)), tried = by.size; if (hit.length > 1) continue;
        const some = its.filter(p => !p.by).sort((a, b) => b.cents - a.cents);
        for (let k = 2; !hit.length && k <= most; k++) { const more = choose(some.length, k); if (some.length < k || (tried + more) * 100 > left(s) * chance) break; tried += more; hit = sums(some.map(p => p.cents), left(s), k).map(at => at.map(i => some[i])); }
        if (hit.length === 1) for (const p of hit[0]) tie(p, s, 'parts');
      }
      if (ties.length === before) break;
    }
  }
  pass(new Set(), false);
  // a channel most of whose stays found no money of the whole price, in days there is money for, may keep its part before it pays: those are looked for again
  const [a, z] = sorted.length ? [sorted[0].day, sorted[sorted.length - 1].day] : [0, 0], all = new Map();
  for (const s of stays) if (s.terms.some(t => net(s, t) !== null || t.less) && s.terms.some(t => t.from >= a && t.to <= z)) { const x = all.get(s.ch) || all.set(s.ch, { n: 0, m: 0 }).get(s.ch); x.n++; if (full.has(s.id)) x.m++; }
  const less = new Set([...all].filter(([, x]) => x.m * 2 < x.n).map(([ch]) => ch)), near = [];

  /* Such a channel may take a fee off besides, as the same part of every price: which part that is shows in the payments themselves, since it is the one that comes back in most of them. Each day of stays and
     each run of days is weighed against each payment; the part that fits the most payments is the fee, and what fits a payment by that fee is what it was for. A fee of nothing says that its own part is all
     it keeps: what fits then fits to the cent */
  const cents = set => sum(set, x => x.s.due);
  function feeOf(ch) {
    const tries = [], put = (p, set) => { const off = (sum(set, x => x.c) - p.cents) / cents(set); if (off >= 0 && off * 100 <= feeMost) tries.push({ p, set, off }); };
    for (const p of ways.bank) if (!used.has(p.id) && p.who === ch) {
      const pool = around(p).map(s => ({ s, t: term(p, s) })).filter(x => x.t && x.t.less).map(x => ({ ...x, c: net(x.s, x.t) ?? left(x.s) }));
      for (const cur of new Set(pool.map(x => x.s.cur))) {
        const own = pool.filter(x => x.s.cur === cur), days = new Map(); for (const x of own) { const had = days.get(x.t.sent); if (had) had.push(x); else days.set(x.t.sent, [x]); }
        const at = [...days].sort((x, y) => x[0] - y[0]).map(x => x[1]); for (const x of own) put(p, [x]);
        for (let i = 0; i < at.length; i++) { const has = []; let t = 0; for (let j = i; j < at.length && t <= p.cents * 1.1; j++) { for (const x of at[j]) { has.push(x); t += x.c; } if (has.length > 1) put(p, [...has]); } }
      }
    }
    // The part most payments have in common, `step` apart: none where another one, not right beside it, fits half as many. A fee that is a fixed part of every price comes to the same to the cent, so it is
    // looked for finely first, and nothing a little beside it is taken for it. Where it varies with the stay, what is near it is
    const most = step => { const bins = new Map(); for (const x of tries) for (const d of [-1, 0, 1]) { const b = Math.round(x.off / step) + d; if (!bins.has(b)) bins.set(b, new Set()); bins.get(b).add(x.p.id); }
      const [[at, top] = [0, new Set()], ...rest] = [...bins].sort((x, y) => y[1].size - x[1].size || x[0] - y[0]), next = rest.find(([b]) => Math.abs(b - at) > 2); return top.size < 3 || top.size < 2 * (next ? next[1].size : 0) ? null : at * step; };
    const fixed = most(1e-5), at = fixed ?? most(5e-4); if (at === null || at < 3e-5) return null; const by = x => Math.abs(x.off - at);
    return tries.filter(x => by(x) <= (fixed !== null ? 3e-5 + x.set.length / cents(x.set) : .001)).sort((x, y) => by(x) - by(y));
  }
  for (const ch of less) {
    const its = feeOf(ch); if (!its) { pass(new Set([ch]), false); continue; }
    fee.add(ch); const taken = new Set(); for (const { p, set } of its) { if (taken.has(p.id) || set.some(y => taken.has(y.s.id))) continue; for (const id of [p.id, ...set.map(y => y.s.id)]) taken.add(id); used.add(p.id); for (const y of set) full.add(y.s.id); near.push({ pay: p, stays: set.map(y => y.s), off: (cents(set) - p.cents) / cents(set) * 100 }); }
  }
  pass(new Set([...less].filter(ch => !fee.has(ch))), true);
  return { ties, near };
}

/* How each stay and each payment stands, by what is tied: what is tied together is weighed together, since a payment for five stays says nothing of one alone. { stays: Map(id → { state, got, off, pays,
   with }), pays: Map(id → { state, over, stays }) }. A stay is `done` once its money came but for what may come off, or once somebody took the difference for good (`short`), and `part` where some of it
   came; a payment is `part` where its stays ask for less than it brought. `off`: what came off, in cents (below zero: more came than was due) */
const leastOf = s => s.due * (100 - Math.max(0, ...s.terms.map(t => t.less || 0))) / 100;      // what has to come of a stay at the least, in cents: its channel may keep the rest
function stand({ stays, pays, ties }) {
  const S = new Map(stays.map(s => [s.id, s])), P = new Map(pays.map(p => [p.id, p])), at = new Map(), root = k => { let r = k; while (at.get(r) !== r) r = at.get(r); at.set(k, r); return r; }, real = ties.filter(t => S.has(t.stay) && P.has(t.pay));
  for (const t of real) { for (const k of ['s' + t.stay, 'p' + t.pay]) if (!at.has(k)) at.set(k, k); at.set(root('s' + t.stay), root('p' + t.pay)); }
  const groups = new Map(); for (const t of real) { const k = root('s' + t.stay), g = groups.get(k) || groups.set(k, { s: new Set(), p: new Set(), short: false }).get(k); g.s.add(t.stay); g.p.add(t.pay); if (t.how === 'short') g.short = true; }
  const out = { stays: new Map(), pays: new Map() };
  for (const g of groups.values()) {
    const ss = [...g.s].map(id => S.get(id)), ps = [...g.p].map(id => P.get(id)), came = sum(ps, p => p.cents), due = sum(ss, s => s.due), least = sum(ss, leastOf);
    const done = g.short || came >= least - 1, off = due - came, over = !g.short && off < -1 ? -off : 0;
    for (const s of ss) out.stays.set(s.id, { state: done ? 'done' : 'part', got: ss.length === 1 ? came : done ? null : 0, came, due, off, pays: ps.map(p => p.id), with: ss.filter(x => x !== s).map(x => x.id) });
    for (const p of ps) out.pays.set(p.id, { state: over ? 'part' : 'done', over, stays: ss.map(s => s.id) });
  }
  return out;
}

/* What may be the money of one stay, for a person to choose from, the likeliest first: [{ pays: [payment], stays: [stay], off, late, why }]: the same amount, perhaps late; the same but for what came off; a
   payment it adds up to with others. `late` and `early`: how many days after its time, and before it, a payment is still offered */
function offers(s, { stays, pays, apart = new Set(), curs = new Map(), most = 6, late = 60, early = 3, first = 6 }) {
  const term = fitter({ apart, curs, late, early }), out = [];
  for (const p of pays) {
    const t = term(p, s); if (!t) continue; const x = weigh(p, s, t); if (x) out.push({ pays: [p], stays: [s], ...x });
    else if (p.via === 'bank' && p.cents > left(s)) for (const set of together(p, stays.filter(x => x === s || !x.got), { most, chance: 100, all: true, first: 2, term, must: s }).sets) out.push({ pays: [p], stays: set, off: 0, late: Math.max(0, p.day - t.to), why: 'together', far: 1 + set.length / 100 });
  }
  return out.sort((a, b) => a.far - b.far).slice(0, first).map(({ far, ...o }) => o);
}
const weigh = (p, s, t) => { const off = left(s) - p.cents, late = Math.max(0, p.day - t.to), n = net(s, t); return !off || p.cents === n ? { off, late, why: 'same', far: late / 1000 } : off > 0 && off * 100 <= left(s) * t.less ? { off, late, why: 'less', far: 2 + Math.abs(off - s.fee) / left(s) + late / 1000 } : null; };
/* What one payment may be for, the likeliest first: [{ stays, off, late, why }] */
function uses(p, { stays, apart = new Set(), curs = new Map(), most = 6, late = 60, early = 3, first = 4 }) {
  const term = fitter({ apart, curs, late, early }), its = stays.map(s => ({ s, t: term(p, s) })).filter(x => x.t), out = its.flatMap(({ s, t }) => { const x = weigh(p, s, t); return x ? [{ stays: [s], ...x }] : []; });
  if (p.via === 'bank') for (const set of together(p, its.map(x => x.s).filter(s => !s.got), { most, chance: 100, all: true, first, term }).sets) out.push({ stays: set, off: 0, late: 0, why: 'together', far: 1 + set.length / 100 });
  return out.sort((a, b) => a.far - b.far).slice(0, first).map(({ far, ...o }) => o);
}

module.exports = { ruleOf, termsFor, stillOf, neverOf, currencies, sums, choose, together, match, leastOf, stand, offers, uses, fitter, pair };
