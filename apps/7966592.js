// App 7966592 on mench.com: Monthly Report (@MonthlyReport, born @HostReports): how the homes do, a month at a time, beside their goals and the year before. A tab of Financials. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. A month is added up from the stays as the bookings hold them (paces, apps/3900176.js), and the homes are built as Pace Report builds them (unitsOf, apps/7930787.pace.js), so that no
   two pages say different numbers:

     income             what guests pay before taxes, as Billing counts it: the nights, the cleaning and the fees. A stay over two months earns in each by its nights there
     occupancy          the nights sold out of the nights that could be. A home counts from its first stay, or from the day its PMS made it where none was ever booked, and one that is switched off until its last. The
                        nights its calendar is closed are taken off from today on: which were closed before, nobody says
     the goal           how many of those nights are to be sold, in percent: the goal of each home as Pace Report has it (goals, apps/7930787.js), weighed by its nights where several are added up. `short`: how many nights are
                        missing to it, and `left`: how many can still be sold
     an average night   the nightly price of the nights sold, without the cleaning and the fees
     last year          the same month a year before. One that is not over yet is set beside what was booked of it by the same day last year, so that half a month never stands beside a whole one

     the payouts        what became of the money of the reservations that begin in the month, by the skills that say when each channel pays: what is paid, what is overdue, what is due and what is not due yet, all in one currency.
                        Payout Monitor weighs them (stood, apps/7930782.js), as it does on its own page. Of a city or an owner they are those of the same homes

     what is left       of what guests pay once the channel, the cleaning, Genie and the home are paid, by home, by channel and by lease (apps/7966592.left.js). What Payroll paid for a home and what Genie costs of it are theirs to say (`payroll`, `billing`), to whoever reads
                        them there; where they are not there within a few seconds the month is shown without them

     no home yet        a reservation on a listing where they wait for a home (@WaitingListings) is of no home: until it is over it brings in what it says, on a line of its own that has no nights, and once it is over without having got one it counts for
                        nothing, as in Payout Monitor. `never` says how many those are, and what they said

   A home that is listed twice is one. Each currency is added up on its own; `usd` is all of it in US dollars at the average rate of the day (apps/7970176.js), an estimate, by which the lines are put in order. Only the listings Genie is
   on for, for whoever may change their settings, as in Pace Report. */
const Sx = require('../say');
const zones = require('../zones'), { somewhere } = require('../rights'), READS = 'MayReadEarnings', LEASES = 'MayEditLeases';      // (who was given one of these, and is in the space: to see what the homes earn, or to say what those that are rented cost)
const LEFT = require('./7966592.left'), P = require('./7930787.pace'), B = require('./5733853.billing'), MENU = require('./7966592.menus'), { titles } = require('../listorder'), { inDollars } = require('./7970176');
const SAYS = require('../numbers')({ late: 'DaysACleaningMayTake' }), LEFTS = ['homes', 'channels', 'leases'];      // (how many days after a stay its cleaning may still be finished; and by what it is said what is left)
const VIEWS = Object.keys(MENU.ReportViews).filter(k => k !== '_'), isMonth = v => /^20\d{2}-(0[1-9]|1[0-2])$/.test(String(v || '')), low = s => String(s ?? '').trim().toLowerCase().replace(/^@/, '');
const WAITS = 'waits';                                        // the key of the line of those with no home yet
const put = (o, c, v) => { if (v) o[c] = (o[c] || 0) + v; }, cents = o => Object.fromEntries(Object.entries(o).map(([c, v]) => [c, Math.round(v * 100) / 100]).filter(x => x[1]));
const blank = () => ({ stays: 0, nights: 0, open: 0, aim: 0, left: 0, slept: 0, income: {}, clean: {}, tax: {}, fare: {}, priced: {} });

/* The homes of a reading: [{ key, l: the listing it goes by, ids: its listings, and the multi-units they are in, keepers: the connections that keep them, stays, unit, since, till, owners, city }]. The listings members say are one rental are one home. What stands on a multi-unit
   with no unit free for it is kept under the multi-unit, which has no nights of its own; and so are, under one line for all of them (`waits`), the stays on the listings where reservations wait for a home, without those that are over (`never`) */
function homesOf(got, today) {
  const unit = P.unitsOf(got, today), on = got.listings.filter(l => !l.off), first = new Map(), rep = id => first.has(id) ? first.get(id) : id, groups = new Map();
  for (const { a, b } of got.ties || []) { const [x, y] = [rep(a), rep(b)].sort((p, q) => p - q); if (x !== y) for (const id of [a, b, y, ...[...first.keys()].filter(k => first.get(k) === y)]) first.set(id, x); }
  for (const l of on) { const k = l.waits ? WAITS : l.multi ? l.id : rep(l.id); groups.set(k, [...(groups.get(k) || []), l]); }
  const given = new Set(on.filter(l => !l.multi).flatMap(l => unit(l.id).stays));
  return [...groups].map(([k, of]) => {
    const l = of.find(x => !x.inactive) || of[0], units = of.map(x => unit(x.id)), stays = units.flatMap(u => u.stays).filter(s => !l.multi || !given.has(s)), ids = [...new Set(of.flatMap(x => [x.id, x.up]).filter(Boolean))], keepers = [...new Set(of.flatMap(x => (got.keepers && got.keepers.get(x.id)) || []))];
    if (k === WAITS) return { key: WAITS, waits: true, l, ids, stays: stays.filter(s => s.z > today), never: stays.filter(s => s.z <= today), unit: null, owners: [], city: '', goal: 0, keepers, since: Infinity, till: Infinity };
    const firsts = units.map(u => u.since).filter(Boolean), made = got.made.get(l.id);
    return { key: String(l.id), l, ids, stays, unit: unit(l.id), owners: of.map(x => got.owners.get(x.id) || []).find(o => o.length) || [], city: of.map(x => x.where).find(Boolean) || '', goal: 0,
      keepers, since: l.multi ? Infinity : firsts.length ? Math.min(...firsts) : made ? P.dayNo(made) : today, till: of.every(x => x.inactive) ? Math.max(0, ...stays.filter(s => !s.c).map(s => s.z)) : Infinity };
  });
}
/* One month of these homes as it stood on day `at`: Map(a row's key → its row), '*' being all of it. `keyOf(home, stay)`: the row a home's nights go to, and that of a stay. `slept`: the nights of its stays */
function tally(homes, ym, { at, today, keyOf = () => '' }) {
  const from = P.dayNo(ym + '-01'), to = P.dayNo(B.addMonth(ym, 1) + '-01'), rows = new Map([['*', blank()]]), both = k => [rows.get('*'), rows.get(k) || rows.set(k, blank()).get(k)];
  for (const h of homes) {
    const a = Math.max(from, h.since), z = Math.min(to, h.till), cut = at === today ? Math.min(z, Math.max(a, today)) : z;
    if (z > a) for (const [i, n] of [P.nightsOf([h.unit], a, cut, at, false), P.nightsOf([h.unit], cut, z, at, true)].entries()) for (const r of both(keyOf(h, null))) { const open = P.sum(n.open), sold = P.sum(n.sold); r.open += open; r.aim += open * h.goal / 100; r.nights += sold; if (i) r.left += open - sold; }
    for (const s of h.stays) {
      const k = Math.min(s.z, to) - Math.max(s.a, from); if (k <= 0 || s.own || !P.stood(s, at)) continue;
      const part = k / (s.z - s.a), c = s.cur || '?';
      for (const r of both(keyOf(h, s))) { r.stays++; r.slept += k; put(r.income, c, s.of.gross * part); put(r.clean, c, s.of.clean * part); put(r.tax, c, s.of.tax * part); if (s.night !== null) { put(r.fare, c, s.night * k); put(r.priced, c, k); } }
    }
  }
  return new Map([...rows].map(([k, { fare, priced, aim, ...r }]) => [k, { ...r, goal: r.open ? Math.round(aim / r.open * 1000) / 10 : 0, short: Math.max(0, Math.ceil(aim - r.nights - 1e-6)), income: cents(r.income), clean: cents(r.clean), tax: cents(r.tax), rate: cents(Object.fromEntries(Object.entries(fare).map(([c, v]) => [c, v / priced[c]]))) }]));
}
/** All of it in US dollars, an estimate; null where a currency has no rate @param {Record<string, number>} money @param {Map<string, any>} worth */
const dollars = (money, worth) => { let t = 0; for (const [c, v] of Object.entries(money)) { const d = inDollars(Math.round(v * 100), worth.get(c)); if (d === null) return null; t += d; } return Math.round(t) / 100; };
// what stands first: what brings in most, in dollars or, where a currency has no rate, as the numbers stand; then what was slept in most
const worthOf = r => r.usd ?? Object.values(r.income).reduce((t, v) => t + v, 0), most = (a, b) => worthOf(b) - worthOf(a) || b.slept - a.slept || titles(String(a.name || ''), String(b.name || ''));
/** A month, and the one a year before as it is to be seen beside it: { ym, prev, next, over, now, was }, each of the last two as `tally` gives them */
function beside(homes, ym, today, keyOf) {
  const month = P.dayOf(today).slice(0, 7), over = ym < month;
  return { ym, prev: B.addMonth(ym, -1), next: B.addMonth(ym, 1), over, now: tally(homes, ym, { at: today, today, keyOf }), was: tally(homes, B.addMonth(ym, -12), { at: over ? today : today - 365, today, keyOf }) };
}
// whose a home is, as one name: two owners of one home are one row
const ownerOf = h => ({ key: h.owners.map(o => o.h).sort().join(' '), name: h.owners.map(o => o.name).join(', '), owners: h.owners });

/* `goals`: Pace Report (apps/7930787.js), which knows what a home is to reach; `rates`: what a currency is worth (apps/7970176.js); `payouts`: Payout Monitor (apps/7930782.js); `payroll`: what it paid for homes (forHomes, apps/7687070.js); `billing`: what Genie costs of them
   (feesIn, apps/5733853.js); `dayAt`: which day it is where the site is, or was at a moment */
const nobody = { forHomes: async () => null, feesIn: async () => null };
module.exports = ({ q, pool, born, pub, portfolio, goals, rates, payouts, payroll = nobody, billing = nobody, dayAt = async (...at) => zones.dayIn((await zones.now(q)).site, ...at), log }) => {
  const within$ = (p, ms, or) => Promise.race([p.catch(() => or), new Promise(done => { const t = setTimeout(() => done(or), ms); if (t.unref) t.unref(); })]);
  const left = LEFT({ q, pool, born, pub, dollars, dayAt, log, read: (me, wait) => read(me, wait, LEASES), mayChange: (me, its, h) => portfolio.mayChange(me, its, h, LEASES) });
  // what became of the payouts of a month's reservations, of these homes: { n, cur, from, to, mixed, lacks, sums }; undefined where that is not known within a few seconds
  async function paidOf(me, ym, homes) {
    const from = ym + '-01', to = P.dayOf(P.dayNo(B.addMonth(ym, 1) + '-01') - 1), ids = homes && new Set(homes.flatMap(h => h.ids));
    const r = await within$(payouts.stood(me, { from, to, fits: id => !ids || ids.has(id) }), 5000, null);
    return r ? { n: r.n, cur: r.cur, from, to, mixed: r.mixed, lacks: r.lacks, sums: { late: r.when.late.sum, wait: (r.when.wait || { sum: 0 }).sum, now: r.when.now.sum, later: r.when.later.sum, paid: r.there } } : undefined;
  }
  /** The homes a member looks after, and what day it is there: { today, homes, worth, channels: each there is, and what they cost (places, at, tops, conns) }, or what the page says where there are none to show. action: the key action that opens them to somebody who runs nothing (rights.js) @param {any} me @param {number} [wait] @param {string} [action] */
  async function read(me, wait, action = '') {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const at = await left.ids(), got = await portfolio.paces(me, [...await goals.linked(), ...Object.values(at)], { wait, money: true, action }); if (!got) return { not: { ok: true, ready: true, loading: true } }; if (got.none || !got.any) return { not: { ok: true, ready: true, none: !!got.none, may: false } };
    const today = P.dayNo([...got.day.values()].sort()[0] || new Date().toISOString()), goalOf = await goals.goalsIn(got), homes = homesOf(got, today).map(h => ({ ...h, goal: goalOf(h.ids) }));
    return { own: got.own !== false, today, homes, at, places: await left.places(got, at, homes), tops: new Map(got.listings.filter(l => l.multi).map(l => [l.id, l])), conns: [...new Set([...(got.keepers || new Map()).values()].flat())], worth: await rates.of([...new Set(got.stays.map(s => s.cur).filter(Boolean))]), channels: got.channels };
  }
  const monthAt = (ym, today) => isMonth(ym) ? ym : P.dayOf(today).slice(0, 7);

  // what is left of a month of these places, one way or another: with what payrolls paid for them, until so many days after the last stay of that month was over, and with what Genie costs
  async function leftOf(me, view, places, ym, how) {
    const a = P.dayNo(ym + '-01'), z = P.dayNo(B.addMonth(ym, 1) + '-01'), last = Math.max(z - 1, ...how.stays.filter(s => s.a < z && s.z > a && !s.c).map(s => s.z + SAYS.late));
    const [paid, fee] = await Promise.all([within$(payroll.forHomes(me, P.dayOf(a), P.dayOf(last)), 8000, null), within$(billing.feesIn(me, ym), 8000, null)]); return left.page(view, places, ym, { ...how, paid, fee });
  }

  // GET /api/hostreports?month=2026-12&view=homes|cities|owners|channels|leases|months. ?city= or ?owner= : the homes of one city, or of one owner, alone
  const KEYS = { homes: h => h.key, cities: h => (h.waits ? WAITS : h.city || '?'), owners: h => (h.waits ? WAITS : ownerOf(h).key), channels: (h, s) => s ? s.ch || '?' : '', months: () => '' };
  async function page(me, { month = '', view = '', city = '', owner = '' } = {}) {
    const { not, today, homes: all, worth, tops, places, own } = await read(me, undefined, [READS, LEASES]), sets = !!own || somewhere(me, LEASES); if (not) return not;
    const homes = all.filter(h => (!city || low(h.city) === low(city)) && (!owner || h.owners.some(o => low(o.h) === low(owner)))), of = city ? { city: (homes[0] || { city }).city } : owner ? { owner: homes.flatMap(h => h.owners).find(o => low(o.h) === low(owner)) || { h: low(owner), name: '@' + low(owner) } } : undefined;
    const ym = monthAt(month, today), v = VIEWS.includes(view) ? view : VIEWS[0], rest = LEFTS.includes(v) ? await leftOf(me, v, places.filter(p => p.homes.some(h => homes.includes(h))), ym, { today, worth, tops, stays: all.flatMap(h => h.stays) }) : undefined; if (v === 'leases') return { ok: true, ready: true, may: true, view: v, of, ym, prev: B.addMonth(ym, -1), next: B.addMonth(ym, 1), over: ym < P.dayOf(today).slice(0, 7), left: rest, sets };
    const x = beside(homes, ym, today, KEYS[v]), by = new Map(homes.map(h => [KEYS[v](h), h])), usd = r => ({ ...r, usd: dollars(r.income, worth) }), was = r => usd(r || blankRow());
    const there = new Set(v === 'cities' || v === 'owners' ? [...tally(homes, x.ym, { at: today, today, keyOf: KEYS.homes })].filter(([, r]) => r.open || r.stays).map(([k]) => k) : []), many = k => homes.filter(h => KEYS[v](h) === k && there.has(h.key) && !h.l.multi && !h.waits).length;      // (a home that is listed no more has no part in the month)
    const says = { homes: k => (k === WAITS ? { waits: true } : { h: by.get(k).l.h, name: by.get(k).l.t }), cities: k => (k === WAITS ? { waits: true } : { name: k === '?' ? '' : k, homes: many(k) }), owners: k => (k === WAITS ? { waits: true } : { ...ownerOf(by.get(k)), homes: many(k) }), channels: k => ({ name: k === '?' ? '' : k }) }[v];
    const rows = v === 'months' ? Array.from({ length: 12 }, (_, i) => B.addMonth(x.ym, -i)).map(m => { const y = m === x.ym ? x : beside(homes, m, today); return { key: m, ...usd(y.now.get('*')), was: was(y.was.get('*')) }; })
      : [...x.now].filter(([k, r]) => k !== '*' && (v !== 'channels' ? r.open || r.stays : k)).map(([k, r]) => ({ key: k, ...says(k), ...usd(r), ...(v === 'channels' ? { nights: r.slept } : {}), was: was(x.was.get(k)) })).sort((a, b) => Number(!!a.waits) - Number(!!b.waits) || most(a, b)), none = tally(homes.filter(h => h.waits).map(h => ({ ...h, stays: h.never })), x.ym, { at: today, today }).get('*');
    const paid = await paidOf(me, x.ym, of && homes), used = [...new Set(rows.flatMap(r => Object.keys(r.income)))], day = used.map(c => (worth.get(c) || {}).day).filter(Boolean).sort().pop() || '';
    return { ok: true, ready: true, may: true, view: v, of, ym: x.ym, prev: x.prev, next: x.next, over: x.over, total: usd(x.now.get('*')), was: was(x.was.get('*')), payouts: paid, mixed: used.some(c => c !== 'USD') || undefined, rated: day, lacks: used.filter(c => dollars({ [c]: 1 }, worth) === null), rows, never: none.stays ? { stays: none.stays, income: none.income } : undefined, left: rest, sets };
  }
  const blankRow = () => ({ stays: 0, nights: 0, open: 0, goal: 0, short: 0, left: 0, slept: 0, income: {}, clean: {}, tax: {}, rate: {} });
  return { read, monthAt, page, act: left.act };
};
Object.assign(module.exports, { homesOf, tally, beside, ownerOf, dollars });
