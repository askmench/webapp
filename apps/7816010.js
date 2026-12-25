// App 7816010 on mench.com: Direct Rentals (@DirectRentals): which of the listings Genie is on for are rented from a landlord, on what terms, and what
// each month leaves once the landlord is paid. What Mench is, in full: https://mench.com/about
'use strict';
/* On the ledger, each a link to the listing written as the member who says it:

     @DirectRental          the listing is rented from its landlord
     @DirectRentalRent      the rent of a month          @DirectRentalHydro      what hydro costs a month
     @DirectRentalDeposit   the deposit withheld         @DirectRentalLandlord   who the landlord is and how to reach them, one text

   The last four hold a value that no list, search or download shows (they stand under @PrivateValues): it is shown here, to
   whoever made the connection that brought the listing in and whoever runs a space it is shared with, and to nobody else. They
   alone choose and change. A multi-unit is rented as a whole or unit by unit, never both, so no stay is counted twice: the
   stays of a multi-unit are those of all its units.

   What a month comes to: the homeowner's payout (Owner Revenue, as the PMS works it out) of every confirmed stay whose check-in
   is in that month, whole, less the rent and the hydro of a month. What is not set is zero. The rent and the hydro are what
   they are today, for each of the months shown. */
const together = require('../together');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const N = Number, INCLUDE = 4230, VOID = 44395, low = s => String(s || '').toLowerCase().replace(/^@/, '');
const MARK = 'DirectRental', FIELDS = { rent: 'DirectRentalRent', hydro: 'DirectRentalHydro', deposit: 'DirectRentalDeposit', landlord: 'DirectRentalLandlord' };
const MONTHS = 6, MOST = { amount: 10000000, landlord: 4000 };

const cents = v => Math.round(v * 100) / 100;
// The months up to the one this day is in: ['2026-07', … '2026-12']
const monthsTo = (day, n = MONTHS) => { const [y, m] = String(day).split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - n + i, 1)).toISOString().slice(0, 7)); };
// What each month came to. `unpaid`: stays the PMS has no payout for yet; `other`: stays in another currency than the listing's. Neither is in the income
function earned(months, stays, { rent = 0, hydro = 0, cur = '' } = {}) {
  return months.map(month => {
    const all = stays.filter(s => s.in.slice(0, 7) === month), of = all.filter(s => !cur || !s.cur || s.cur === cur), income = cents(of.reduce((n, s) => n + (s.paid || 0), 0));
    return { month, stays: of.length, unpaid: of.filter(s => s.paid === null).length || undefined, other: all.length - of.length || undefined, income, net: cents(income - rent - hydro) };
  });
}
// An amount as somebody types it ("$3,200.50"): its number, null where nothing is said, undefined where it is no amount
const amountOf = v => { const t = String(v ?? '').replace(/[\s,$]/g, ''); return !t ? null : /^\d{1,9}(\.\d{1,2})?$/.test(t) && N(t) <= MOST.amount ? N(t) : undefined; };

module.exports = ({ q, pool, pub, portfolio, born }) => {
  // the entities of this app: { mark, rent, hydro, deposit, landlord }, or null before the ledger holds them
  async function ids() { const at = await born.idsOf(q, [MARK, ...Object.values(FIELDS)]), out = { mark: N(at[low(MARK)]) || 0 }; for (const [k, h] of Object.entries(FIELDS)) out[k] = N(at[low(h)]) || 0; return Object.values(out).every(Boolean) ? out : null; }
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // what this member may read here: the listings, the ones that are direct rentals, and what stands on each: { got, marked, said: listing → { rent, … }, links: listing → { mark: [link], rent: [link], … } }
  async function read(me, at, span) {
    const got = await portfolio.payouts(me, Object.values(at), span); if (!got) return null;
    const what = new Map(Object.entries(at).map(([k, id]) => [id, k])), links = new Map(), said = new Map();
    for (const l of got.links) { const k = what.get(l.of), of = links.get(l.listing) || {}; links.set(l.listing, of); (of[k] = of[k] || []).push(l.id);      // (the newest says what it is)
      if (k !== 'mark') said.set(l.listing, { ...said.get(l.listing), [k]: k === 'landlord' ? String(l.value || '') : amountOf(l.value) }); }
    return { got, links, said, marked: new Set([...links].filter(([, of]) => of.mark).map(([id]) => id)) };
  }

  async function page(me, { day = '' } = {}) {
    signedIn(me);
    const at = await ids(); if (!at) return { ok: true, ready: false };
    const today = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : new Date().toISOString().slice(0, 10), months = monthsTo(today);
    const all = await read(me, at, { from: months[0] + '-01', to: months[MONTHS - 1] + '-31' }); if (!all) return { ok: true, ready: true, loading: true };
    const { got, marked, said } = all, title = new Map(got.listings.map(l => [l.id, l.t]));
    if (got.none || !got.any) return { ok: true, ready: true, none: !!got.none, may: false, months, rows: [], choices: [] };
    const units = id => got.listings.filter(l => l.up === id).map(l => l.id);
    const rows = got.listings.filter(l => marked.has(l.id)).map(l => { const v = said.get(l.id) || {}, of = new Set([l.id, ...units(l.id)]), stays = got.stays.filter(s => of.has(s.listing));
      return { h: l.h, t: l.t, up: l.up ? title.get(l.up) : '', units: of.size - 1 || undefined, cur: l.cur || (stays.find(s => s.cur) || {}).cur || '', rent: v.rent ?? null, hydro: v.hydro ?? null, deposit: v.deposit ?? null, landlord: v.landlord || '',
        months: earned(months, stays, { rent: v.rent || 0, hydro: v.hydro || 0, cur: l.cur }) }; });
    const h = new Map(got.listings.map(l => [l.id, l.h]));
    return { ok: true, ready: true, may: true, months, rows, choices: got.listings.map(l => ({ h: l.h, t: l.t, up: l.up ? h.get(l.up) : '', on: marked.has(l.id) || undefined, inactive: l.inactive })) };
  }
  // The number beside the app in the left menu: the direct rentals this member looks after. null while their listings are still being read
  async function count(me) { const at = me.viaKey ? null : await ids(); if (!at) return 0; const got = await portfolio.payouts(me, [at.mark], { wait: 3000 }); return got ? new Set(got.links.map(l => l.listing)).size : null; }

  const chain = (run, site, me, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7)`, [N(site.id), N(me.id), c.voids ? VOID : INCLUDE, c.a ?? null, c.b ?? null, c.v ?? null, c.voids ?? null]);
  // { do: 'choose', on: [handles], off: [handles], confirmed }: which listings are direct rentals. One taken off keeps its terms on the ledger: chosen again, they are there again
  // { do: 'set', listing, what: 'rent' | 'hydro' | 'deposit' | 'landlord', value }: one of the terms of one of them; an empty value takes it back
  async function act(site, me, body = {}) {
    signedIn(me);
    const at = await ids(), all = at && await read(me, at, { wait: 60000 });
    if (!all) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const { got, links, marked } = all, find = h => { const l = got.listings.find(x => low(x.h) === low(h)); if (!l) throw new pub.Refuse(Sx('SayThatIsNotAListingGenieIsOnForWhoseSettingsYo7hs9', "That is not {a listing} {Genie} is on for whose settings you may change")); return l; };
    if (body.do === 'set') {
      const l = find(body.listing), what = Object.hasOwn(FIELDS, String(body.what)) ? String(body.what) : ''; if (!what || !marked.has(l.id)) throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
      const text = String(body.value ?? '').replace(/\r\n?/g, '\n').trim(), amount = what === 'landlord' ? 0 : amountOf(body.value);
      if (amount === undefined) throw new pub.Say(Sx('SayWriteAnAmountSuchAs3200Or3200506fcu', "Write an amount, such as 3200 or 3,200.50"));
      if (text.length > MOST.landlord) throw new pub.Say(Sx('SayThatIsLongerThanCharacters44e6', "That is longer than {} characters", MOST.landlord));
      const value = what === 'landlord' ? text || null : amount === null ? null : String(amount), had = (links.get(l.id) || {})[what] || [], last = got.links.filter(x => x.listing === l.id && x.of === at[what]).pop();
      if (value === null ? !had.length : had.length === 1 && String(last.value) === value) return { ok: true, chains: 0 };
      await together(pool, async run => { for (const id of had) await chain(run, site, me, { voids: id }); if (value !== null) await chain(run, site, me, { a: at[what], b: l.id, v: value }); });
      return { ok: true, chains: had.length + (value === null ? 0 : 1) };
    }
    if (body.do !== 'choose') throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
    const some = list => (Array.isArray(list) ? list : []).slice(0, 1000).map(find), on = some(body.on).filter(l => !marked.has(l.id)), off = some(body.off).filter(l => marked.has(l.id)), then = new Set([...marked, ...on.map(l => l.id)].filter(id => !off.some(l => l.id === id)));
    const twice = got.listings.find(l => l.up && then.has(l.id) && then.has(l.up)); if (twice) throw new pub.Say(Sx('SayIsAUnitOfChooseTheWholeOrItsUnitsNotBothSoNo51va', "{} is a unit of {}: choose the whole or its units, not both, so no {reservation} is counted twice", twice.t, got.listings.find(l => l.id === twice.up).t));
    if (off.length && body.confirmed !== true) throw new pub.Say(Sx('SayTakingAListingOffIsConfirmedInASecondStep', "Taking {a listing} off is confirmed in a second step"));
    const gone = off.flatMap(l => links.get(l.id).mark);
    if (on.length || gone.length) await together(pool, async run => { for (const id of gone) await chain(run, site, me, { voids: id }); for (const l of on) await chain(run, site, me, { a: at.mark, b: l.id }); });
    return { ok: true, chains: on.length + gone.length, on: on.length, off: off.length };
  }
  return { page, count, act };
};
Object.assign(module.exports, { monthsTo, earned, amountOf, FIELDS, MARK });
