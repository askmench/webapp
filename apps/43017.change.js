// App 43017 on mench.com: Guesty (@Guesty). What stands in its calendar, changed: a booking of one's own moved, given another home, ended or charged for more, and nights taken off sale.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What Guesty's API lets a booking become that was made by hand, by an owner or on the listing's own website (open-api-docs.guesty.com):

     PUT  /reservations-v3/{id}/dates                        other nights, and another hour of leaving. With every change of nights Guesty works the price out anew
     PUT  /reservations-v3/{id}/relocate                     another home
     PUT  /reservations-v3/{id}/status                       ended: `canceled`, an inquiry `closed`
     POST /price-adjustments/manual-total-amount             so much more or less on one line of its price
     POST /invoice-items/reservation/{id}                    a charge on it, such as a late check-out
     PUT  /availability-pricing/api/calendar/listings/{id}   nights closed by hand, and opened again
     POST /quotes                                            what a stay would cost: it holds no night and makes nothing

   A booking of a booking site is changed there: what is changed at Guesty alone the site writes over. Guesty's calendar is never passed over (`ignoreCalendar`), so it declines nights
   that are taken as well; its flexible rules (the shortest stay, the time kept free around one) are, where whoever changes it says so (`terms`). */
const { first, pick, list } = { first: (...vs) => vs.find(v => v !== undefined && v !== null && v !== ''), pick: (o, ...path) => path.reduce((v, k) => (v === null || v === undefined ? undefined : v[k]), o), list: v => (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]) };
const num = v => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) ? n : null; }, cents = n => Math.round(n * 100) / 100;
const at = id => encodeURIComponent(id), before = day => new Date(Date.parse(day + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const BY_ITSELF = new Set(['an', 'bw', 'a']);                 // what Guesty works out from the day it is asked on (too soon, too far ahead) and from a multi-unit's units: nobody's night

/** What a booking or a quote costs, in the parts a person compares; null where it says none */
function money(m) {
  if (!m || typeof m !== 'object') return null;
  const fare = num(first(m.fareAccommodationAdjusted, m.fareAccommodation)), cleaning = num(m.fareCleaning), taxes = num(m.totalTaxes), sub = num(m.subTotalPrice), whole = num(m.guestTotalPrice);
  if (fare === null && sub === null && whole === null) return null;
  return { cur: String(m.currency || ''), fare, cleaning, taxes, total: whole !== null ? whole : sub !== null ? cents(sub + (taxes || 0)) : cents((fare || 0) + (cleaning || 0) + (taxes || 0)), payout: num(m.hostPayout), paid: num(m.totalPaid), due: num(m.balanceDue) };
}

/** `one`: a booking read on its own, with its money. `status`: how it stands, as it is called here. `closed`: why a night is closed, by the letter Guesty says it with; `booked`: does that letter say a booking? */
module.exports = ({ one, status, closed, booked, note = () => {} }) => {
  const terms = w => (w.terms ? { ignoreTerms: true, ignoreBlocks: true } : {});
  return {
    // A booking as Guesty holds it at this moment. Guesty gives one booking in three places, and they do not always agree on its nights: the list with its money, which the ledger is kept by; its search; and
    // the booking by its own id, which can still say the nights it was booked with after they were changed. Two that agree are believed, else the list; where one does not, that is said, with days alone
    async now(c, id, hint = {}) {
      const its = x => list(x).find(y => y && String(first(y.reservationId, y._id, y.id)) === String(id)) || null, or = p => p.catch(() => null);
      const [r, found, own] = await Promise.all([one(c, {}, id, { ...hint }), or(c.get('/reservations-v3/search', { 'filter[reservationId]': id, limit: 1 })).then(x => its(x && x.results)), or(c.get('/reservations-v3', { reservationIds: id })).then(its)]), all = [r, found, own].filter(Boolean); if (!all.length) return null;
      const parts = x => [x, ...list(x.stay).filter(y => y && typeof y === 'object').slice(-1)], of = k => { const vs = all.map(x => first(...parts(x).map(p => p[k]))).filter(v => v !== undefined); return vs.find((v, i) => typeof v !== 'object' && vs.indexOf(v) !== i) ?? vs[0]; };
      const day = (a, b) => { const vs = all.map(x => String(first(...parts(x).map(p => p[a]), ...parts(x).map(p => p[b])) || '').slice(0, 10)).filter(Boolean); return vs.find((v, i) => vs.indexOf(v) !== i) || vs[0] || ''; }, party = of('numberOfGuests') || {};
      const says = x => (x ? parts(x).map(p => String(p.checkInDateLocalized || '-').slice(0, 10) + '..' + String(p.checkOutDateLocalized || '-').slice(0, 10)).join(' stay(' + list(x.stay).length + ') ') : 'none'), told = [r, found, own].map(says); if (new Set(told.map(t => t.split(' ')[0])).size > 1) note('[guesty] one booking\'s nights are said differently: the list ' + told[0] + ' | search ' + told[1] + ' | by its id ' + told[2]);
      return { in: day('checkInDateLocalized', 'checkIn'), out: day('checkOutDateLocalized', 'checkOut'), listing: String(first(of('unitId'), of('listingId'), of('unitTypeId'), pick(r, 'listing', '_id')) || ''), status: status(of('status')),
        guests: num(of('guestsCount')) || 1, party: { adults: num(party.numberOfAdults), children: num(party.numberOfChildren), infants: num(party.numberOfInfants), pets: num(party.numberOfPets) }, leaves: String(of('plannedDeparture') || ''), money: money(r && r.money) };
    },
    // Which of the nights from `from` to before `to` cannot be had on a listing at this moment: [{ day, why, booking, note }], one for each night. What `own`, a booking's id, takes itself is not counted
    async taken(c, listing, from, to, own = '') {
      const r = await c.get('/availability-pricing/api/calendar/listings/minified/' + at(listing), { startDate: from, endDate: before(to), view: 'full' }), of = [r, pick(r, 'days'), pick(r, 'data'), pick(r, 'data', 'days')].find(x => x && Array.isArray(x.calendar));
      if (!of) return null;                                    // a calendar that is not given is not taken for a free one
      const held = of.blocks && typeof of.blocks === 'object' ? of.blocks : {}, days = of.calendar.filter(x => x && typeof x.date === 'string' && x.date >= from && x.date < to), whose = b => String(first(b.reservationId, pick(b, 'reservation', '_id'), pick(b, 'reservation', 'id')) || '');
      const out = [];
      for (const x of days) {
        const named = list(x.blockIds).map(i => held[i]).filter(b => b && typeof b === 'object' && !BY_ITSELF.has(b.type)), by = named.filter(b => !own || whose(b) !== String(own)), said = new Set(named.map(b => b.type));
        const bare = Object.entries(x.blocks || {}).filter(([k, on]) => on === true && !BY_ITSELF.has(k) && !said.has(k)).map(([k]) => k), b = by[0], k = b ? b.type : bare[0];
        if (k) out.push({ day: x.date, why: booked(k) ? 'booked' : closed(k) || 'closed', booking: b ? whose(b) : '', note: (b && typeof b.note === 'string' && b.note.replace(/\s+/g, ' ').trim().slice(0, 200)) || '' });
      }
      return days.length ? out : null;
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
    end: async (c, id, w) => { await c.send('PUT', '/reservations-v3/' + at(id) + '/status', { status: w.asked ? 'closed' : 'canceled', ...(w.asked ? {} : { canceledBy: w.by || 'TEAM_MEMBER', cancellationReason: w.why, cancellationNote: w.why }) }, { plain401: true, once: true }); },
    // so much more (or less, below zero) on its fare: what Guesty worked out, brought to what was agreed
    fare: async (c, id, w) => { await c.send('POST', '/price-adjustments/manual-total-amount', { reservationId: String(id), priceAdjustments: [{ amount: cents(w.by), normalType: 'AF', description: w.why }] }, { plain401: true }); },
    // the hour it is left at, and what that costs: two requests, the one that can be sent again first
    leaves: async (c, id, w) => { await c.send('PUT', '/reservations-v3/' + at(id) + '/dates', { plannedDeparture: w.time, applyRecalculation: false }, { plain401: true, once: true }); },
    charge: async (c, id, w) => { await c.send('POST', '/invoice-items/reservation/' + at(id), { title: w.title, amount: cents(w.amount), normalType: 'AFE', secondIdentifier: 'LATE_CHECKOUT', isUpsellFee: true, ...(w.why ? { description: w.why } : {}), ...(w.day ? { realizationDates: [{ date: w.day }] } : {}) }, { plain401: true }); },
    // nights of a listing closed by hand, for every booking site at once, or opened again. `to`: the first day that is free again
    nights: async (c, listing, w) => { await c.send('PUT', '/availability-pricing/api/calendar/listings/' + at(listing), { startDate: w.from, endDate: before(w.to), status: w.open ? 'available' : 'unavailable', ...(w.open ? {} : { ...(w.reason ? { blockReason: w.reason } : {}), note: w.why }) }, { plain401: true }); }
  };
};
module.exports.money = money;
