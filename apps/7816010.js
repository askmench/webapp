// App 7816010 on mench.com: Arbitrage (@DirectRentals when it was born): which of the listings are rented from a landlord, on what terms, and
// what each month leaves once the landlord is paid. What Mench is, in full: https://mench.com/about
'use strict';
/* On Mench, each a link to the listing written as the member who says it:

     @DirectRental          the listing is rented from its landlord
     @DirectRentalRent      the rent of a month          @DirectRentalHydro      what hydro costs a month
     @DirectRentalDeposit   the deposit withheld         @DirectRentalLandlord   who the landlord is and how to reach them, one text

   The last four hold a value that no list, search or download shows (they stand under @PrivateValues): it is shown here, to
   whoever made the connection that brought the listing in and whoever runs a space it is shared with, and to nobody else. They
   alone choose and change. What is rented is a listing by itself or a unit: a multi-unit is not chosen by itself, it only says which
   units are its own, so no stay is counted twice, and one parked on a multi-unit counts once it is given a unit.

   Listings that are mapped to one another as the same rental unit (a home below; apps/3900242.js), are one line here: chosen together, with one rent, and
   what each of them earned added up. A multi-unit among them brings all its units, and what is parked on it. The links stand on the first of them that was chosen, or on the first by
   name that is no multi-unit. How they are mapped says nothing of whether they are rented: one
   that is rented makes the home it is mapped into rented, choosing a home marks each of its listings, and taking it off takes every mark, so each keeps what it is once the mapping ends. A term is what the newest link says, on whichever of them it was written. No longer mapped, each is a line of its own again, with what stands on it.

   What a month comes to is said on Mench by #WorkOutWhatARentedHomeLeaves (sums.js), from the homeowner's payout (Owner Revenue, as the PMS works it out) of every confirmed stay whose check-in
   is in that month, whole, the rent and the hydro of that month, and how many stays those were: as that line stands today, for each of the months shown. What is not set is zero. A rent or a hydro that is changed counts from this month on, and the months
   before keep what it was (7816010.when.js). */
const mench = require('../interactions');
const together = require('../together'), { homesOf, headsOf } = require('./3900242'), W = require('./7816010.when'), zones = require('../zones');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL } = require('../ids'), { somewhere } = require('../rights'), READS = 'MayReadEarnings', LEASES = 'MayEditLeases';      // (who was given one of these, and is in the space: to see what each leaves, or to say what it costs)
const N = Number, low = s => String(s || '').toLowerCase().replace(/^@/, '');
const MONTHLY = ['rent', 'hydro'];                             // what is paid each month, and so has a month it counts from
const MARK = 'DirectRental', FIELDS = { rent: 'DirectRentalRent', hydro: 'DirectRentalHydro', deposit: 'DirectRentalDeposit', landlord: 'DirectRentalLandlord' };
const SHOWS = require('../numbers')({ months: 'MonthsOfRentShown' });
const MOST = require('../numbers')({ amount: 'LargestRent', landlord: 'CharactersAboutALandlord' });
const HOW = 'WorkOutWhatARentedHomeLeaves', LEFT = 'LeftOfARentedHome', skills = require('../skills'), sums = skills.reads({ [HOW]: { sums: { [LEFT]: 'OwnerPayoutsOfAMonth, DirectRentalRent, DirectRentalHydro, CheckInsOfAMonth' } } });

const cents = v => Math.round(v * 100) / 100;
// The months up to the one this day is in: ['2026-07', … '2026-12']
const monthsTo = (day, n = SHOWS.months) => { const [y, m] = String(day).split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - n + i, 1)).toISOString().slice(0, 7)); };
// What each month came to. `unpaid`: stays the PMS has no payout for yet; `other`: stays in another currency than the listing's. Neither is in the income
// `rent` and `hydro`: what each month costs, as a number or by the month. `from`: the month of the first check-in there ever was. A month before it says nothing of the home (`none`), and counts in no average. `parts`: what its line adds and takes away, in its order
function earned(months, stays, { rent = 0, hydro = 0, cur = '', from = '0' } = {}) {
  return months.map(month => {
    if (!from || month < from) return { month, stays: 0, income: 0, net: 0, none: true };
    const all = stays.filter(s => s.in.slice(0, 7) === month), of = all.filter(s => !cur || !s.cur || s.cur === cur), income = cents(of.reduce((n, s) => n + (s.paid || 0), 0));
    return { month, stays: of.length, unpaid: of.filter(s => s.paid === null).length || undefined, other: all.length - of.length || undefined, income, ...leaves({ income, rent: inIt(rent, month), hydro: inIt(hydro, month), stays: of.length }) };
  });
}
const inIt = (v, month) => (typeof v === 'function' ? v(month) : v) || 0;
const leaves = ({ income = 0, rent = 0, hydro = 0, stays = 0 }) => { const v = { OwnerPayoutsOfAMonth: income, DirectRentalRent: rent, DirectRentalHydro: hydro, CheckInsOfAMonth: stays }; return { net: cents(sums.sum(HOW, LEFT, v) ?? 0), parts: sums.parts(HOW, LEFT, v).map(p => cents(p.value) || 0) }; };
// An amount as somebody types it ("$3,200.50"): its number, null where nothing is said, undefined where it is no amount
const amountOf = v => { const t = String(v ?? '').replace(/[\s,$]/g, ''); return !t ? null : /^\d{1,9}(\.\d{1,2})?$/.test(t) && N(t) <= MOST.amount ? N(t) : undefined; };

/** What somebody wrote about a landlord, as who they are: the first line without the address and the number in it is the name, and what else it says is kept as it was @param {string} text */
function whoIn(text) {
  const all = String(text || '').trim(), email = (/[^\s,;<>()]+@[^\s,;<>()]+\.[^\s,;<>()]+/.exec(all) || [''])[0], rest = all.replace(email, ' '), phone = (/\+?\d[\d\s().-]{6,}\d/.exec(rest) || [''])[0], lines = rest.replace(phone, ' ').split(/\n|,|;/).map(l => l.replace(/\s+/g, ' ').replace(/^[\s:.-]+|[\s:.-]+$/g, '')).filter(Boolean);
  return { name: lines[0] || '', email, phone: phone.replace(/\s+/g, ' ').trim(), details: lines.slice(1).join('\n') };
}

/* `people`: who belongs to each listing of a member, as Map(a listing → [{ lead, name, kind }]) (apps/5699101.leads.js, tied); `dayAt`: which day it is where the site is, or was at a moment */
module.exports = ({ q, pool, pub, portfolio, born, people = async () => new Map(), dayAt = async (...at) => zones.dayIn((await zones.now(q)).site, ...at) }) => {
  // the entities of this app: { mark, rent, hydro, deposit, landlord }, or null before Mench holds them
  async function ids() { const at = await born.idsOf(q, [MARK, ...Object.values(FIELDS)]), out = { mark: N(at[low(MARK)]) || 0 }; for (const [k, h] of Object.entries(FIELDS)) out[k] = N(at[low(h)]) || 0; return Object.values(out).every(Boolean) ? out : null; }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // what this member may read here: { got, homes }, each home the listings that are one ({ of }, by name) and the ones it is known by ({ top }), the links on any of them ({ links: { mark: [link],
  // rent: [link], … } }), what the newest of each says ({ said: { rent, … } }), what is paid each month by the month it counts from ({ paid: { rent: [{ from, v }], hydro } }), the listing its terms stand on ({ on }), 0 where it is not rented from a landlord, and which of its listings are marked ({ marked })
  // the listings of a home that choosing it marks, the one it is known by first
  const toMark = x => [...x.top, ...x.of.filter(l => !x.top.includes(l))].filter(l => !l.multi && !x.marked.has(l.id)), rented = homes => homes.filter(x => x.on).flatMap(x => x.of).filter(l => !l.multi).length;
  async function read(me, at, span) {
    const got = await portfolio.payouts(me, Object.values(at), span); if (!got) return null;
    const what = new Map(Object.entries(at).map(([k, id]) => [id, k])), homes = homesOf(got.listings, got.ties).map(of => ({ of, top: headsOf(of), links: {}, said: {}, on: 0, marked: new Set() })), home = new Map(homes.flatMap(x => x.of.map(l => [l.id, x])));
    for (const l of got.links) { const k = what.get(l.of), x = home.get(l.listing); (x.links[k] = x.links[k] || []).push(l); if (k === 'mark') { x.on = x.on || l.listing; x.marked.add(l.listing); } else x.said[k] = String(l.value ?? ''); }
    for (const x of homes) x.paid = Object.fromEntries(MONTHLY.map(k => [k, W.saidOf(x.links[k] || [], amountOf)]));
    return { got, homes };
  }

  // what was said of it for one month or another, where that is more than one amount from the beginning on: { rent: [{ from, v }] }
  const paidBy = x => { const out = Object.fromEntries(MONTHLY.map(k => [k, x.paid[k].map(({ from, v }) => ({ from, v }))]).filter(([, l]) => l.some(a => a.from))); return Object.keys(out).length ? out : undefined; };

  async function page(me, { day = '' } = {}) {
    signedIn(me);
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const today = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : new Date().toISOString().slice(0, 10), months = monthsTo(today);
    const all = await read(me, at, { from: months[0] + '-01', to: months[SHOWS.months - 1] + '-31', action: [READS, LEASES] }); if (!all) return { ok: true, ready: true, loading: true };
    const whose = await people(me), { got, homes } = all, by = new Map(got.listings.map(l => [l.id, l])), first = new Map(homes.map(x => [x.top[0].id, x])), held = new Set(homes.flatMap(x => x.of.map(l => l.id)));
    if (got.none || !got.any) return { ok: true, ready: true, none: !!got.none, may: false, months, rows: [], choices: [] };
    const rows = homes.filter(x => x.on).map(x => { const [l] = x.top, of = new Set(x.of.map(o => o.id)), stays = got.stays.filter(s => of.has(s.listing)), this$ = months[SHOWS.months - 1], v = k => x.paid[k] ? W.inMonth(x.paid[k], this$) : amountOf(x.said[k]) ?? null, terms = { rent: m => W.inMonth(x.paid.rent, m), hydro: m => W.inMonth(x.paid.hydro, m), cur: l.cur, from: x.of.map(o => got.first.get(o.id)).filter(Boolean).sort()[0]?.slice(0, 7) || '' };
      const parts = x.top.length > 1 ? x.top : x.of.filter(o => o !== l), its = o => stays.filter(s => s.listing === o.id || by.get(s.listing).up === o.id);
      return { h: l.h, t: l.t, up: l.up ? by.get(l.up).t : '', at: l.street || '', cur: l.cur || (stays.find(s => s.cur) || {}).cur || '', rent: v('rent'), hydro: v('hydro'), paid: paidBy(x), deposit: v('deposit'), landlord: x.said.landlord || '', people: [...new Map(x.of.flatMap(o => whose.get(o.id) || []).filter(p => p.kind === 'Landlords').map(p => [p.lead, { lead: p.lead, name: p.name }])).values()], off: x.of.every(o => o.off) || undefined, months: earned(months, stays, terms),
        each: parts.length ? parts.map(o => ({ h: o.h, t: o.t, months: earned(months, its(o), { cur: l.cur }).map(m => [m.income, m.stays]) })) : undefined }; });      // each: what every listing it is known by earned (or every unit of the one multi-unit it is), and on how many stays
    // what can be chosen: a home, by the first of the listings it is known by, and the multi-units that head the units among them
    const choices = got.listings.filter(l => !l.waits && (l.multi ? first.has(l.id) || !held.has(l.id) : first.has(l.id))).map(l => { const x = first.get(l.id);
      return { h: l.h, t: l.t, up: l.up ? by.get(l.up).h : '', multi: l.multi && !x || undefined, ...(x ? { on: !!x.on || undefined, n: x.of.filter(o => !o.multi).length, off: x.of.every(o => o.off) || undefined, inactive: x.of.every(o => o.inactive) || undefined, with: x.of.length > 1 ? (x.top.length > 1 ? x.top : x.of).filter(o => o !== l).map(o => o.t) : undefined } : {}) }; });
    const on = rented(homes);
    return { ok: true, ready: true, may: true, sets: !!got.own || somewhere(me, LEASES), months, rows, choices, how: { says: sums.formula(HOW, LEFT), at: skills.at(HOW), parts: sums.parts(HOW, LEFT, { OwnerPayoutsOfAMonth: 1, DirectRentalRent: 1, DirectRentalHydro: 1, CheckInsOfAMonth: 1 }).map(p => ({ says: p.says, of: p.of, by: p.of && p.value })) }, on, all: on + homes.filter(x => !x.on).flatMap(x => x.of).filter(l => !l.multi && !l.off && !l.waits).length };      // how many listings are rented, of those and the ones Genie is on for
  }
  /** For Cash Flow (apps/12779729.js): each home that is rented from a landlord, with what it costs: [{ h, t, ids: the numbers of its listings, cur, rent, hydro: what this month costs, of(what, month): what another one does, off: Genie is on for none of them }], the amounts as they were typed, 0 where nobody said one. null while the listings are still being read @param {any} me @param {number} [wait] */
  async function costs(me, wait) {
    const at = !me || me.viaKey ? null : await ids(); if (!at) return []; const all = await read(me, { mark: at.mark, rent: at.rent, hydro: at.hydro }, { wait, action: [READS, LEASES] }); if (!all) return null;
    const { month } = await W.clock(dayAt, []);
    return all.homes.filter(x => x.on).map(x => { const of = (what, m) => W.inMonth(x.paid[what], m) || 0; return { h: x.top[0].h, t: x.top[0].t, ids: x.of.map(l => l.id), cur: x.top[0].cur || '', rent: of('rent', month), hydro: of('hydro', month), of, off: x.of.every(l => l.off) || undefined }; });
  }
  /** Whom the text beside a rented home names as its landlord, each once, with those homes: [{ values: { name, email, phone, details }, homes }] */
  async function named(me) {
    const at = await ids(), all = at ? await read(me, { mark: at.mark, landlord: at.landlord }, { wait: 3000 }) : null, by = new Map(); if (!all) return [];
    for (const x of all.homes) if (x.on && x.said.landlord) { const had = by.get(low(x.said.landlord)); if (had) had.homes.push(x.top[0].h); else by.set(low(x.said.landlord), { values: whoIn(x.said.landlord), homes: [x.top[0].h] }); } return [...by.values()];
  }
  // The number beside the tab: the listings this member looks after that are rented from a landlord. null while their listings are still being read
  async function count(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const all = await read(me, { mark: at.mark }, { wait: 3000, action: [READS, LEASES] }); return all ? rented(all.homes) : null; }

  const interaction = (run, site, me, c) => mench.write(run, site.id, me.id, c.replaces ? REMOVAL : INCLUDE, { entity_in: c.a, entity_out: c.b, value: c.v, replaces: c.replaces });
  // { do: 'choose', on: [handles], off: [handles], confirmed }: which homes are rented from a landlord, each by any of its listings. One taken off keeps its terms on Mench: chosen again, they are there again
  // { do: 'set', listing, what: 'rent' | 'hydro' | 'deposit' | 'landlord', value, from }: one of the terms of one of them; an empty value takes it back. What is paid each month counts from this month on, where an amount was there before, and the months before keep that (W.change);
  //   `from`: from another month, such as 2027-03, or '' from the beginning. The answer says from when it does
  // { do: 'terms', listing, rent, hydro, deposit, landlord }: what a form says of one of them (apps/6016312.trees.js). It is rented from a landlord from then on, and each term that was given is set
  async function terms(site, me, body) {
    const said = Object.keys(FIELDS).filter(what => String(body[what] ?? '').trim()); if (said.some(what => what !== 'landlord' && amountOf(body[what]) === undefined)) throw new pub.Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50"));
    let { interactions } = await act(site, me, { do: 'choose', on: [body.listing] }); for (const what of said) interactions += (await act(site, me, { do: 'set', listing: body.listing, what, value: body[what] })).interactions; return { ok: true, interactions };
  }
  async function act(site, me, body = {}) {
    signedIn(me); if (body.do === 'terms') return terms(site, me, body);
    const at = await ids(), all = at && await read(me, at, { wait: 60000, action: LEASES });
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    await portfolio.mayChange(me, all.got.listings, [body.listing, body.on, body.off], LEASES); const find = h => { const l = all.got.listings.find(x => low(x.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change"));
      const x = all.homes.find(y => y.of.includes(l)); if (!x) throw new pub.Say(Sx('SayIsAMultiUnitWhichIsNotRentedItselfChooseItsU9qmx', "{} is {a multi-unit}, which is not rented itself. Choose its units", l.t)); return x; };
    if (body.do === 'set') {
      const x = find(body.listing), what = Object.hasOwn(FIELDS, String(body.what)) ? String(body.what) : ''; if (!what || !x.on) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
      const text = String(body.value ?? '').replace(/\r\n?/g, '\n').trim(), amount = what === 'landlord' ? 0 : amountOf(body.value);
      if (amount === undefined) throw new pub.Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50"));
      if (text.length > MOST.landlord) throw new pub.Say(Sx('SayThatIsLongerThanCharacters44e6', "That is longer than {} characters", MOST.landlord));
      if (MONTHLY.includes(what)) {
        const now = await W.clock(dayAt, x.links[what] || []), from = body.from === undefined || body.from === null ? undefined : String(body.from); if (from && !W.numOf(from)) throw new pub.Say(Sx('SayWriteAMonthAs20270360n0', "Write a month as 2027-03"));
        const c = W.change(x.links[what] || [], { value: amount, from, on: x.on, amountOf, ...now }), n = await together(pool, run => W.write(run, site.id, me.id, at[what], x.on, c)); return { ok: true, interactions: n, from: c.from || undefined };
      }
      const value = what === 'landlord' ? text || null : amount === null ? null : String(amount), had = (x.links[what] || []).map(l => l.id);
      if (value === null ? !had.length : had.length === 1 && x.said[what] === value) return { ok: true, interactions: 0 };
      await together(pool, async run => { for (const id of had) await interaction(run, site, me, { replaces: id }); if (value !== null) await interaction(run, site, me, { a: at[what], b: x.on, v: value }); });
      return { ok: true, interactions: had.length + (value === null ? 0 : 1) };
    }
    if (body.do !== 'choose') throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
    const some = list => [...new Set((Array.isArray(list) ? list : []).slice(0, 1000).map(find))], on = some(body.on).filter(x => toMark(x).length), off = some(body.off).filter(x => x.on);
    if (off.length && body.confirmed !== true) throw new pub.Say(Sx('SayTakingAListingOffIsConfirmedInASecondStep', "Taking {a listing} off is confirmed in a second step"));
    const gone = off.flatMap(x => x.links.mark.map(l => l.id));
    if (on.length || gone.length) await together(pool, async run => { for (const id of gone) await interaction(run, site, me, { replaces: id }); for (const x of on) for (const l of toMark(x)) await interaction(run, site, me, { a: at.mark, b: l.id }); });
    return { ok: true, interactions: on.reduce((k, x) => k + toMark(x).length, 0) + gone.length, on: on.length, off: off.length };
  }
  return { page, count, costs, act, named };
};
Object.assign(module.exports, { monthsTo, earned, amountOf, whoIn, FIELDS, MARK, MONTHLY });
