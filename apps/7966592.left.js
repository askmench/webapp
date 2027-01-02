// App 7966592 on mench.com, Monthly Report: what a month leaves, by home, by channel and by lease, which is a home rented from a landlord as Arbitrage has it. What Mench is, in full: https://mench.com/about
'use strict';
/* How it is worked out is said on Mench, by #WorkOutWhatAMonthLeaves (sums.js). It knows these numbers of a month:

     @PaidByGuests         what guests pay for its nights, before taxes and before their channel takes its part. Of some channels the price a PMS has is before that part, of others after it, and no PMS says which. A channel keeps a round share,
                           such as 15 or 15.5 of 100: whichever of the two makes its shares round is the one (before)
     @KeptByTheChannel     what the PMS says the channel keeps of each stay
     @CleaningCosts        what the cleaning of its stays cost. From the first month a payroll paid for whole, what it paid for the cleaning of each (apps/7687070.js, forHomes); where it paid none yet, or no payroll does, what one cleaning costs:
                           said of the home or, where it says nothing, of the connection that brought it in. Until somebody says it, what guests paid for the cleaning counts
     @ExpensesOfAHome      what was spent on the home that month, as far as a payroll has it: the expenses that were approved, and what was paid for work there that is no cleaning of a stay, such as a repair
     @GenieFeeOfAMonth     what Genie costs of it, as Genie Billing counts it (apps/5733853.js, feesIn)
     @DirectRentalRent, @DirectRentalHydro, @HomeCostStaff       what a home costs a month while it is rented. The first two are Arbitrage's. Among channels they are shared out by the nights each of them sold in that home, and so is what was spent on it
     @NightsSold           how many of its nights were sold

   A stay over two months counts in each by its nights there, as in the rest of the report. What is typed is a link to the listing with the amount as its value, a private value: whoever may change the settings of a listing reads and writes it. An amount that changes counts from a month on,
   and the months before keep what it was (apps/7816010.when.js).
   Listings that are mapped to one another are one place with one rent, as in Arbitrage: a house and its rooms, or one home listed twice. The rented places that are units of one multi-unit stand under it, added up. */
const Sx = require('../say');
const mench = require('../interactions'), together = require('../together'), { INCLUDE } = require('../ids'), { titles } = require('../listorder'), { amountOf } = require('./7816010'), W = require('./7816010.when'), { homesOf: placesOf, headsOf } = require('./3900242');
const P = require('./7930787.pace'), B = require('./5733853.billing'), skills = require('../skills');
const HOW = 'WorkOutWhatAMonthLeaves', LEFT = 'LeftAfterCosts', KNOWN = 'PaidByGuests, KeptByTheChannel, CleaningCosts, ExpensesOfAHome, GenieFeeOfAMonth, DirectRentalRent, DirectRentalHydro, HomeCostStaff, NightsSold';
const sums = skills.reads({ [HOW]: { sums: { [LEFT]: KNOWN, LeftOfANight: LEFT + ', ' + KNOWN, NightsToBreakEven: KNOWN } } });
const COSTS = { mark: 'DirectRental', rent: 'DirectRentalRent', hydro: 'DirectRentalHydro', staff: 'HomeCostStaff', clean: 'HomeCostCleaning' }, HOME = ['rent', 'hydro', 'staff'], TYPED = [...HOME, 'clean'], MONEY = ['paid', 'fee', 'clean', 'spent', 'genie', ...HOME];
const N = Number, low = s => String(s ?? '').trim().toLowerCase().replace(/^@/, ''), put = (o, c, v) => { if (v) o[c] = (o[c] || 0) + v; }, cents = v => Math.round(v * 100) / 100, round = x => Math.abs(x * 200 - Math.round(x * 200)) < .02;      // round: a share of a hundred, to the half

/** Of which channels the price of a stay is all that guests pay, with the channel's part in it: a channel → true. Where neither share is round, or both are, it goes by which of the two the nights and the cleaning come to @param {any[]} stays */
function before(stays) {
  const votes = new Map();
  for (const { ch, of: { gross, fee, fare, clean } } of stays) if (fee > 0 && gross > 0) {
    const a = round(fee / gross), b = round(fee / (gross + fee)), near = Math.abs(gross - fare - clean) <= Math.abs(gross + fee - fare - clean), v = votes.get(ch) || votes.set(ch, [0, 0]).get(ch);
    v[(a === b ? near : a) ? 0 : 1] += a === b ? .1 : 1;
  }
  return new Map([...votes].map(([ch, [a, b]]) => [ch, a > b]));
}
const NONE = { stay: () => undefined, own: () => ({ clean: {}, spent: {} }) };
/* What payrolls paid for these places ([{ refs: what the task or the expense references, day, cur, v, spent: it is an expense, starts: it says when it begins, as every cleaning of a stay does }]): { stay(number): what the cleaning of that stay came to, by currency, undefined where nothing was paid for it yet;
   own(place): what was paid in that month for the place itself: for cleanings of a stay that does not count (`clean`), and for all other work and every expense (`spent`) } */
function spread(paid, places, ym, today) {
  const at = new Map(), by = new Map(), stays = new Map(), own = new Map(places.map(p => [p.key, { clean: {}, spent: {} }])), add = (m, k, c, v) => { const o = m.get(k) || m.set(k, {}).get(k); put(o, c, v); };
  for (const p of places) { for (const id of [p.l.id, ...p.ids]) at.set(id, p); for (const s of p.homes.flatMap(h => h.stays)) by.set(s.of.id, { p, s }); }
  for (const x of paid) {
    const is = x.refs.map(id => by.get(id)).find(Boolean), p = is ? is.p : x.refs.map(id => at.get(id)).find(Boolean), clean = !!is && !x.spent && !!x.starts; if (!p) continue;
    if (clean && !is.s.own && P.stood(is.s, today)) add(stays, is.s.of.id, x.cur, x.v); else if (x.day.slice(0, 7) === ym) put(own.get(p.key)[clean ? 'clean' : 'spent'], x.cur, x.v);
  }
  return { stay: id => stays.get(id), own: p => own.get(p.key) };
}
/* A month of these places as it stands today: Map(a row's key → what its stays and its places add up to), '*' being all of it, each amount by its currency. `keyOf(place, stay)`: the row of a place, and that of a stay. `shared`: what a place costs is
   shared out among its stays; of one nobody stayed in it goes to the row ''. `also`: what payrolls paid (spread); `fee(the numbers of a home, an income)`: what Genie costs of it. `open`: how many nights could be sold, 0 where one of them is sold in several ways, since its nights are then not of one kind */
function rowsOf(places, ym, { today, keyOf, full, shared = false, also = NONE, fee = () => 0 }) {
  const from = P.dayNo(ym + '-01'), to = P.dayNo(B.addMonth(ym, 1) + '-01'), rows = new Map(), at = k => rows.get(k) || rows.set(k, { stays: 0, nights: 0, open: 0, slept: {}, ...Object.fromEntries(MONEY.map(m => [m, {}])) }).get(k), both = k => [at('*'), at(k)]; at('*');
  for (const p of places) {
    const its = p.homes.flatMap(h => h.stays).filter(s => !s.own && P.stood(s, today)).map(s => ({ s, k: Math.min(s.z, to) - Math.max(s.a, from) })).filter(x => x.k > 0), nights = P.sum(its.map(x => x.k)), cur = p.l.cur || (its[0] || { s: {} }).s.cur || '?', own = also.own(p), ids = p.homes.flatMap(h => h.ids || []);
    const costs = [...HOME.map(m => [m, { [cur]: p.costs[m] }]), ['clean', own.clean], ['spent', own.spent]].flatMap(([m, bag]) => Object.entries(bag).filter(x => x[1]).map(([c, v]) => [m, c, v]));      // (of the place itself, each in its currency)
    if (!shared) { const open = P.sum(p.homes.map(h => { const a = Math.max(from, h.since), z = Math.min(to, h.till), cut = Math.min(z, Math.max(a, today)); return z > a ? P.sum(P.nightsOf([h.unit], a, cut, today, false).open) + P.sum(P.nightsOf([h.unit], cut, z, today, true).open) : 0; })); for (const r of both(keyOf(p, null))) { r.open += open; r.ways = r.ways || p.homes.length > 1; } }
    for (const { s, k } of its) { const part = k / (s.z - s.a), c = s.cur || cur, clean = also.stay(s.of.id) || { [p.costs.clean === null ? c : cur]: p.costs.clean ?? s.of.clean }, genie = fee([s.of.listing, ...ids], s.of.gross);
      for (const r of both(keyOf(p, s))) { r.stays++; r.nights += k; put(r.slept, c, k); put(r.paid, c, (s.of.gross + (full.get(s.ch) ? 0 : s.of.fee)) * part); put(r.fee, c, s.of.fee * part); put(r.genie, c, genie * part); for (const [x, v] of Object.entries(clean)) put(r.clean, x, v * part); if (shared) for (const [m, x, v] of costs) put(r[m], x, v * k / nights); } }
    if (costs.length && (!shared || !nights)) for (const r of both(shared ? '' : keyOf(p, null))) for (const [m, x, v] of costs) put(r[m], x, v);
  }
  return rows;
}
const numbersOf = (r, c) => ({ PaidByGuests: r.paid[c] || 0, KeptByTheChannel: r.fee[c] || 0, CleaningCosts: r.clean[c] || 0, ExpensesOfAHome: r.spent[c] || 0, GenieFeeOfAMonth: r.genie[c] || 0, DirectRentalRent: r.rent[c] || 0, DirectRentalHydro: r.hydro[c] || 0, HomeCostStaff: r.staff[c] || 0, NightsSold: r.slept[c] || 0 });
/* What such a row comes to: { stays, nights, open, parts, left, night, even }. `parts`: what the line of @LeftAfterCosts adds and takes away, in its order. `even`: how many nights pay for the home, null where no number of them does, and
   undefined where nothing is to be paid */
function worked(r) {
  const parts = [], left = {}, night = {}, home = Object.entries(HOME.reduce((o, m) => { for (const [c, v] of Object.entries(r[m])) put(o, c, v); return o; }, {})).sort((a, b) => b[1] - a[1])[0];
  for (const c of new Set(MONEY.flatMap(m => Object.keys(r[m])))) { const v = numbersOf(r, c), l = sums.sum(HOW, LEFT, v) ?? 0, n = sums.sum(HOW, 'LeftOfANight', { ...v, [LEFT]: l }); left[c] = cents(l); if (n !== null) night[c] = cents(n); sums.parts(HOW, LEFT, v).forEach((p, i) => put(parts[i] = parts[i] || {}, c, cents(p.value))); }
  const n = home && sums.sum(HOW, 'NightsToBreakEven', numbersOf(r, home[0])); return { stays: r.stays, nights: r.nights, open: r.ways ? 0 : r.open, parts, left, night, even: !home ? undefined : n !== null && n > 0 ? Math.ceil(n - 1e-9) : null };
}
/** An amount shared out evenly, to the cent: the first of them get the cents that are over @param {number} v @param {number} of @param {number} i */
const share = (v, of, i) => { const all = Math.round(v * 100), each = Math.floor(all / of); return (each + (i < all - each * of ? 1 : 0)) / 100; };

/** What was typed of a place, as it counts in a month: { rent, hydro, staff, clean }, null where nobody said it */
const typedIn = (p, ym) => Object.fromEntries(TYPED.map(k => [k, W.inMonth(p.typed[k], ym)]));
/** A place as it costs in a month: `said`: what was typed of it, `usual`: what a cleaning costs where a place says nothing, and `costs`: what counts */
function inMonth(p, ym) {
  const said = typedIn(p, ym), usual = p.usual.map(u => W.inMonth(u.said, ym)).find(v => v !== null) ?? null;
  return { ...p, said, usual, costs: { ...Object.fromEntries(HOME.map(m => [m, p.rented ? said[m] || 0 : 0])), clean: said.clean ?? usual } };
}

/* `read`: the homes of a member, and `dollars`: what an amount is in US dollars (both apps/7966592.js); `dayAt`: which day it is where the site is, or was at a moment */
module.exports = ({ q, pool, born, pub, read, mayChange, dollars, dayAt, log = () => {} }) => {
  // the entities of what is typed: { mark, rent, hydro, staff, clean }, each once Mench holds it
  const ids = async () => { const at = await born.idsOf(q, Object.values(COSTS)); return Object.fromEntries(Object.entries(COSTS).map(([k, h]) => [k, N(at[low(h)]) || 0]).filter(x => x[1])); };
  /* The places of a member, each the listings that are one rental: [{ key, l: the listing it goes by, with: the others it is known by, ids: its listings, homes: its homes as the report has them, rented, links, typed, usual }]. `typed`: what was typed of it, by the month it counts from ({ rent: [{ from, v }] },
     apps/7816010.when.js), and `links`: the links that say it. `usual`: what a cleaning costs where a place says nothing, the same of each connection that brought it in ([{ conn, links, said }]) */
  async function places({ listings, links = [], ties = [], keepers = new Map() }, at, homes) {
    const what = new Map(Object.entries(at).map(([k, id]) => [id, k])), conns = [...new Set([...keepers.values()].flat())], usual = new Map(), by = new Map(homes.map(h => [h.l.id, h])), all = placesOf(listings.filter(l => !l.off && !l.waits), ties), held = new Set(all.flat().map(l => l.id)), here = new Map();
    const list = [...all.map(of => ({ l: headsOf(of)[0], with: headsOf(of).slice(1).map(l => l.t), ids: of.filter(l => !l.multi).map(l => l.id), homes: of.map(l => by.get(l.id)).filter(Boolean) })), ...homes.filter(h => !held.has(h.l.id)).map(h => ({ l: h.l, with: [], ids: [], homes: [h] }))].filter(p => p.homes.length);
    for (const p of list) for (const id of p.ids) here.set(id, p); for (const l of links) { const k = what.get(l.of), p = here.get(l.listing); if (k && p) (p.is = p.is || {})[k] = [...(p.is[k] || []), l]; }
    const every = at.clean && conns.length ? await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: at.clean, entity_out: conns, alone: true }, 'l.id, l.entity_out AS listing, l.num, l.value, c.time AS at', 'l.id') : [];
    for (const c of conns) { const links = every.filter(l => N(l.listing) === N(c)); usual.set(c, { conn: c, links, said: W.saidOf(links, amountOf) }); }
    return list.map(({ is = {}, ...p }) => ({ ...p, key: String(p.l.id), rented: !!is.mark, links: is, typed: Object.fromEntries(TYPED.map(k => [k, W.saidOf(is[k] || [], amountOf)])), usual: [...new Set([p.l.id, ...p.ids].flatMap(id => keepers.get(id) || []))].map(c => usual.get(c)).filter(Boolean) }));
  }
  /* A month of these places: { lines, all, how, usual, guessed, paid }. By home a line is a place in which somebody slept or that cost something; by lease a rented one, and under the multi-unit of several of them, or of one with a stay no unit was free for, each of them (`under`). `guessed`: for some
     of them what guests paid for a cleaning counts as what it costs. `stays`: every stay there was, which say what a channel keeps; `paid`: what payrolls paid (spread), null where none paid for all of the month; `fee`: what Genie costs, as `rowsOf` takes it */
  function page(view, every, ym, { today, worth, tops, stays, paid = null, fee = null }) {
    const all = every.map(p => inMonth(p, ym)), byLease = view === 'leases', rented = all.filter(p => p.rented), ups = new Set(rented.map(p => p.l.up).filter(Boolean)), its = byLease ? all.filter(p => p.rented || (p.l.multi && ups.has(p.l.id))) : all, full = before(stays), also = paid ? spread(paid, all, ym, today) : undefined;
    const rows = (keyOf, shared) => rowsOf(its, ym, { today, full, keyOf, shared, also, fee: fee || undefined });
    const usd = r => dollars(r.left, worth) ?? P.sum(Object.values(r.left)), most = (a, b) => usd(b) - usd(a) || b.nights - a.nights || titles(a.name, b.name), how = { says: sums.formula(HOW, LEFT), at: skills.at(HOW), parts: sums.parts(HOW, LEFT, numbersOf({ ...Object.fromEntries(MONEY.map(m => [m, { x: 1 }])), slept: { x: 1 } }, 'x')).map(p => ({ says: p.says, of: p.of })) };
    const some = { how, usual: (all.find(p => p.usual !== null) || {}).usual ?? null, guessed: its.some(p => p.costs.clean === null) || undefined, paid: !!paid || undefined };
    const paidBy = p => { const out = Object.fromEntries(TYPED.map(k => [k, p.typed[k].map(({ from, v }) => ({ from, v }))]).filter(([, l]) => l.some(a => a.from))); return Object.keys(out).length ? out : undefined; };      // (what was said of it for one month or another)
    const line = (p, r) => ({ h: p.l.h, name: p.l.t, with: p.with.length ? p.with : undefined, cur: p.l.cur || '', waits: p.homes.some(h => h.waits) || undefined, rented: p.rented || undefined, said: p.said, typed: paidBy(p), ...worked(r) });
    if (view === 'homes') { const of = rows(p => p.key); return { ...some, all: worked(of.get('*')), lines: its.map(p => [p, of.get(p.key)]).filter(([, r]) => r && (r.nights || MONEY.some(m => Object.values(r[m]).some(Boolean)))).map(([p, r]) => line(p, r)).sort((a, b) => Number(!!a.waits) - Number(!!b.waits) || most(a, b)) }; }
    if (!byLease) { const of = rows((p, s) => s ? s.ch || '?' : '', true); return { ...some, all: worked(of.get('*')), lines: [...of].filter(([k]) => k !== '*').map(([k, r]) => ({ name: k === '?' ? '' : k, idle: !k || undefined, ...worked(r) })).sort((a, b) => (a.idle ? 1 : 0) - (b.idle ? 1 : 0) || most(a, b)) }; }
    const upOf = p => String(p.l.multi && !p.rented ? p.l.id : p.l.up || p.l.id), each = rows(p => p.key), whole = rows(upOf), under = new Map(); for (const p of its) under.set(upOf(p), [...(under.get(upOf(p)) || []), p]);
    const own = p => line(p, each.get(p.key)), together = (k, of) => { const top = tops.get(N(k)), units = of.filter(p => p.rented), one = m => units.every(p => p.said[m] === units[0].said[m]) ? units[0].said[m] : null;
      return { h: top.h, name: top.t, cur: units[0].l.cur || '', units: units.length, rented: true, said: { ...Object.fromEntries(HOME.map(m => [m, units.some(p => p.said[m] !== null) ? cents(P.sum(units.map(p => p.said[m] || 0))) : null])), clean: one('clean') }, ...worked(whole.get(k)), lines: units.map(own).sort(most) }; };
    return { ...some, all: worked(whole.get('*')), lines: [...under].map(([k, of]) => { const units = of.filter(p => p.rented); return units.length > 1 || whole.get(k).nights > each.get(units[0].key).nights ? together(k, of) : own(units[0]); }).sort(most).flatMap(({ lines = [], ...l }) => [l, ...lines.map(x => ({ ...x, under: true }))]) };
  }
  /* POST /api/hostreports { home, rent, hydro, staff, clean, month, from }: what a rented home costs a month, and what one cleaning of it costs, which is all that is said of a home nobody rents. Of a multi-unit it is for all its rented units together, shared out evenly among them, and a cleaning costs
     the same in each. { clean } with no home: what one costs wherever a home says nothing. What is not given stays as it is, and an empty amount is taken back. One that takes the place of another counts from `month` on, the month that is looked at, else from this one; `from`: from that month instead, or '' from
     the beginning (apps/7816010.when.js). The answer says from when it does */
  async function act(site, me, body = {}) {
    const { not, places: all, at, tops, conns } = await read(me, 60000); if (not) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const given = [...HOME, 'clean'].filter(k => body[k] !== undefined).map(k => [k, amountOf(body[k])]); if (given.some(x => x[1] === undefined)) throw new pub.Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50"));
    const there = all.filter(p => p.ids.length), rented = there.filter(p => p.rented && [p.l.h, (tops.get(p.l.up) || {}).h].some(x => x && low(x) === low(body.home))), its = rented.length ? rented : there.filter(p => low(p.l.h) === low(body.home)), list = [];
    if (body.home) { await mayChange(me, there.flatMap(p => [p.l, tops.get(p.l.up)]).filter(Boolean), body.home); if (!its.length) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change")); }
    if (body.home && !rented.length && given.some(([k]) => k !== 'clean')) throw new pub.Refuse(Sx('SayIsNotRentedFromALandlordSoOnlyWhatOneOfItsCl7mc9', "{} is not rented from {a landlord}, so only what one of its cleanings costs is said of it", its[0].l.t));
    const from = body.from === undefined || body.from === null ? undefined : String(body.from); if (from && !W.numOf(from)) throw new pub.Say(Sx('SayWriteAMonthAs20270360n0', "Write a month as 2027-03"));
    const held = c => (all.flatMap(p => p.usual).find(u => u.conn === c) || { links: [] }).links, now = await W.clock(dayAt, [...its.flatMap(p => given.flatMap(([k]) => p.links[k] || [])), ...conns.flatMap(c => held(c))]), month = W.numOf(String(body.month || '')) ? String(body.month) : now.month;
    const say = (k, links, on, v) => list.push([at[k], on, W.change(links, { value: v, from, month, on, amountOf, sameDay: now.sameDay })]);
    for (const [k, v] of given) if (!at[k]) throw new pub.Say(Sx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
      else if (body.home) its.forEach((p, i) => say(k, p.links[k] || [], p.ids.includes(p.l.id) ? p.l.id : p.ids[0], v === null || k === 'clean' ? v : share(v, its.length, i))); else if (k === 'clean') for (const c of conns) say(k, held(c), c, v);
    const interactions = await together(pool, async run => { let n = 0; for (const [of, on, c] of list) n += await W.write(run, site.id, me.id, of, on, c); return n; }); if (interactions) log('[reports] member ' + me.id + ' said what ' + (body.home ? (its.length === 1 ? 'a home costs' : its.length + ' homes cost') : 'a cleaning costs') + ': ' + given.map(x => x[0]).join(', ')); return { ok: true, interactions, from: (list.find(x => x[2].put) || [0, 0, {}])[2].from || undefined };
  }
  return { ids, places, page, act };
};
Object.assign(module.exports, { before, rowsOf, worked, share, spread });
