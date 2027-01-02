// App 43017 on mench.com: Guesty (@Guesty). What stands in its calendar, changed: a booking of one's own moved, given another home, ended or charged for more, and nights taken off sale.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What Guesty's API lets a booking become that was made by hand, by an owner or on the listing's own website (open-api-docs.guesty.com):

     PUT  /reservations-v3/{id}/dates                        other nights, and another hour of arriving or leaving. With every change of nights Guesty works the price out anew
     PUT  /reservations-v3/{id}/relocate                     another home
     PUT  /reservations-v3/{id}/status                       ended: `canceled`, an inquiry `closed`
     POST /price-adjustments/manual-total-amount             so much more or less on one line of its price
     POST /invoice-items/reservation/{id}                    a charge on it, such as a late check-out, each of a kind Guesty knows (open-api-docs.guesty.com/docs/predefined-additional-fee-types)
     PUT  /availability-pricing/api/calendar/listings/{id}   nights closed by hand, and opened again
     POST /quotes                                            what a stay would cost: it holds no night and makes nothing

   A booking of a booking site is changed there: what is changed at Guesty alone the site writes over. Guesty's calendar is never passed over (`ignoreCalendar`), so it declines nights
   that are taken as well; its flexible rules (the shortest stay, the time kept free around one) are, where whoever changes it says so (`terms`). */
const { first, pick, list } = { first: (...vs) => vs.find(v => v !== undefined && v !== null && v !== ''), pick: (o, ...path) => path.reduce((v, k) => (v === null || v === undefined ? undefined : v[k]), o), list: v => (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]) };
const num = v => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) ? n : null; }, cents = n => Math.round(n * 100) / 100;
const at = id => encodeURIComponent(id), before = day => new Date(Date.parse(day + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const KIND = { late: 'LATE_CHECKOUT', early: 'EARLY_CHECK_IN', add: 'ADDITIONAL_CHARGE' };      // what Guesty calls a charge, by what it is for
const AFTER = 15 * 60000;                                     // for how long after a booking was changed Guesty's list may be behind

/** What a booking or a quote costs, in the parts a person compares; null where it says none */
function money(m) {
  if (!m || typeof m !== 'object') return null;
  const fare = num(first(m.fareAccommodationAdjusted, m.fareAccommodation)), cleaning = num(m.fareCleaning), taxes = num(m.totalTaxes), sub = num(m.subTotalPrice), whole = num(m.guestTotalPrice);
  if (fare === null && sub === null && whole === null) return null;
  return { cur: String(m.currency || ''), fare, cleaning, taxes, total: whole !== null ? whole : sub !== null ? cents(sub + (taxes || 0)) : cents((fare || 0) + (cleaning || 0) + (taxes || 0)), payout: num(m.hostPayout), paid: num(m.totalPaid), due: num(m.balanceDue) };
}

/** `one`: a booking read on its own, with its money. `status`: how it stands, as it is called here. `closed`: why a night is closed, by the letter Guesty says it with; `booked`: does that letter say a booking? `itself`: or what Guesty works out from the
    day it is asked on (too soon, too far ahead) and from a multi-unit's units, which is nobody's night? `enders`: what Guesty calls whoever ends a booking, by the key each has here */
module.exports = ({ one, status, closed, booked, itself = () => false, enders = () => ({}) }) => {
  const terms = w => (w.terms ? { ignoreTerms: true, ignoreBlocks: true } : {});
  const whose = b => String(first(b.reservationId, pick(b, 'reservation', '_id'), pick(b, 'reservation', 'id')) || '');
  const night = (day, k, b) => ({ day, why: booked(k) ? 'booked' : closed(k) || 'closed', booking: b ? whose(b) : '', note: (b && typeof b.note === 'string' && b.note.replace(/\s+/g, ' ').trim().slice(0, 200)) || '' });
  // A listing's calendar from `from` to before `to`, a line for each night it gives: [{ day, named: the blocks that close it, bare: the letters it is closed by with no block named }], what Guesty works out itself left out. null where it gives none
  async function calendar(c, listing, from, to) {
    const r = await c.get('/availability-pricing/api/calendar/listings/minified/' + at(listing), { startDate: from, endDate: before(to), view: 'full' }), of = [r, pick(r, 'days'), pick(r, 'data'), pick(r, 'data', 'days')].find(x => x && Array.isArray(x.calendar));
    if (!of) return null;                                      // a calendar that is not given is not taken for a free one
    const held = of.blocks && typeof of.blocks === 'object' ? of.blocks : {};
    return of.calendar.filter(x => x && typeof x.date === 'string' && x.date >= from && x.date < to).map(x => { const named = list(x.blockIds).map(i => held[i]).filter(b => b && typeof b === 'object' && !itself(b.type)), said = new Set(named.map(b => b.type));
      return { day: x.date, named, bare: Object.entries(x.blocks || {}).filter(([k, on]) => on === true && !itself(k) && !said.has(k)).map(([k]) => k) }; });
  }
  return {
    // A booking as Guesty holds it at this moment. It gives one in two places: the list with its money, which Mench is kept by and which is a moment behind, and its search, which is not, and which can still
    // say the nights an older booking was made with after they were changed. So the search is believed for what was changed just now (AFTER), and the list for all else
    async now(c, id, hint = {}) {
      const [r, found] = await Promise.all([one(c, {}, id, { ...hint }), c.get('/reservations-v3/search', { 'filter[reservationId]': id, limit: 1 }).then(x => list(x && x.results).find(y => y && String(first(y.reservationId, y._id, y.id)) === String(id)) || null, () => null)]);
      const all = (found && Date.now() - Date.parse(found.lastUpdatedAt || '') < AFTER ? [found, r] : [r, found]).filter(Boolean); if (!all.length) return null;
      const of = k => first(...all.flatMap(x => [x[k], ...list(x.stay).slice(-1).map(p => p && p[k])])), party = of('numberOfGuests') || {}, day = (a, b) => String(first(of(a), of(b)) || '').slice(0, 10);
      return { in: day('checkInDateLocalized', 'checkIn'), out: day('checkOutDateLocalized', 'checkOut'), listing: String(first(of('unitId'), of('listingId'), of('unitTypeId'), pick(r, 'listing', '_id')) || ''), status: status(of('status')),
        guests: num(of('guestsCount')) || 1, party: { adults: num(party.numberOfAdults), children: num(party.numberOfChildren), infants: num(party.numberOfInfants), pets: num(party.numberOfPets) }, leaves: String(of('plannedDeparture') || ''), comes: String(of('plannedArrival') || ''), money: money(r && r.money) };
    },
    // Which of the nights from `from` to before `to` cannot be had on a listing at this moment: [{ day, why, booking, note }], one for each night. What `own`, a booking's id, takes itself is not counted
    async taken(c, listing, from, to, own = '') {
      const days = await calendar(c, listing, from, to); if (!days) return null;
      const out = [];
      for (const x of days) { const b = x.named.filter(y => !own || whose(y) !== String(own))[0], k = b ? b.type : x.bare[0]; if (k) out.push(night(x.day, k, b)); }
      return days.length ? out : null;
    },
    // Everything that holds a night of a listing at this moment, a line for each: where `taken` says one thing of a night, a night two things close has two lines here. { nights: how many its calendar gave, from: the first
    // of them, to: the day after the last, list }; null where it gives none. `of`: the other listing a night is closed from, where a rule of Guesty's carried it over (a booking there, or a block somebody set there by hand)
    async holds(c, listing, from, to) {
      const days = await calendar(c, listing, from, to); if (!days) return null; const all = days.map(x => x.day).sort();
      const source = b => { const w = b.reservation && typeof b.reservation === 'object' ? b.reservation : {}, id = String(first(w.listingId, pick(w, 'listing', '_id'), w.unitId, pick(b, 'scr', 'sourceListingId')) || ''); return closed(b.type) === 'linked' && id !== String(listing) ? id : ''; };
      return { nights: days.length, from: all[0] || '', to: all.length ? new Date(Date.parse(all[all.length - 1] + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10) : '', list: days.flatMap(x => [...x.named.map(b => ({ ...night(x.day, b.type, b), of: source(b) })), ...x.bare.map(k => ({ ...night(x.day, k, null), of: '' }))]) };
    },
    // What a stay would cost there now. The nights and the rules are not asked about here (they were, by themselves): a stay is priced that this same booking already holds
    async price(c, w) {
      const p = w.party || {}, r = await c.send('POST', '/quotes', { listingId: String(w.listing), checkInDateLocalized: w.in, checkOutDateLocalized: w.out, source: w.source || 'manual', guestsCount: Math.max(1, w.guests || 1),
        ...(p.adults ? { numberOfGuests: { numberOfAdults: p.adults, ...(p.children ? { numberOfChildren: p.children } : {}), ...(p.infants ? { numberOfInfants: p.infants } : {}), ...(p.pets ? { numberOfPets: p.pets } : {}) } } : {}), ignoreCalendar: true, ignoreTerms: true, ignoreBlocks: true }, { plain401: true });
      const plans = list(pick(r, 'rates', 'ratePlans')), plan = plans.find(x => x && !x.notApplicable) || plans[0];
      return money(first(pick(plan, 'money', 'money'), pick(plan, 'money'), pick(r, 'money')));
    },
    // Each of these gives the booking's money as Guesty answers it, where it does
    dates: async (c, id, w) => money(pick(await c.send('PUT', '/reservations-v3/' + at(id) + '/dates', { checkInDateLocalized: w.in, checkOutDateLocalized: w.out, ignoreCalendar: false, ...terms(w) }, { plain401: true, once: true }), 'money')),
    home: async (c, id, w) => money(pick(await c.send('PUT', '/reservations-v3/' + at(id) + '/relocate', { listingId: String(w.listing), ignoreCalendar: false, ...terms(w) }, { plain401: true, once: true }), 'money')),
    end: async (c, id, w) => { await c.send('PUT', '/reservations-v3/' + at(id) + '/status', { status: w.asked ? 'closed' : 'canceled', ...(w.asked ? {} : { canceledBy: enders()[w.by] || enders().us, cancellationReason: w.why, cancellationNote: w.why }) }, { plain401: true, once: true }); },
    // so much more (or less, below zero) on its fare: what Guesty worked out, brought to what was agreed
    fare: async (c, id, w) => { await c.send('POST', '/price-adjustments/manual-total-amount', { reservationId: String(id), priceAdjustments: [{ amount: cents(w.by), normalType: 'AF', description: w.why }] }, { plain401: true }); },
    // the hour somebody leaves, or arrives, and what that costs: two requests, the one that can be sent again first. `as`: what the charge is for (KIND)
    leaves: async (c, id, w) => { await c.send('PUT', '/reservations-v3/' + at(id) + '/dates', { plannedDeparture: w.time, applyRecalculation: false }, { plain401: true, once: true }); },
    comes: async (c, id, w) => { await c.send('PUT', '/reservations-v3/' + at(id) + '/dates', { plannedArrival: w.time, applyRecalculation: false }, { plain401: true, once: true }); },
    charge: async (c, id, w) => { await c.send('POST', '/invoice-items/reservation/' + at(id), { title: w.title, amount: cents(w.amount), normalType: 'AFE', secondIdentifier: KIND[w.as] || KIND.late, isUpsellFee: true, ...(w.why ? { description: w.why } : {}), ...(w.day ? { realizationDates: [{ date: w.day }] } : {}) }, { plain401: true }); },
    // nights of a listing closed by hand, for every booking site at once, or opened again. `to`: the first day that is free again
    nights: async (c, listing, w) => { await c.send('PUT', '/availability-pricing/api/calendar/listings/' + at(listing), { startDate: w.from, endDate: before(w.to), status: w.open ? 'available' : 'unavailable', ...(w.open ? {} : { ...(w.reason ? { blockReason: w.reason } : {}), note: w.why }) }, { plain401: true }); }
  };
};
module.exports.money = money;
