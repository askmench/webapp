// App 3900264 on mench.com: Reservations (@Reservations). Bookings made at a PMS from Mench.
//
// "In the Connectors app, when you connect a PMS such as Guesty, see if there is an option to create a reservation,
// basically giving it read and write power. If we have such an option to write reservations, you can expand upon that
// power. This would be useful for duplicating reservations or creating homeowner reservations."
//
// Guesty has that option (apps/43017.js, `books`), so the Reservations app makes three things through a connection:
//
//   a new booking      a guest's stay on a listing: the nights, how many stay, who the guest is (one the connection already
//                      keeps, or a new one), the state it is made in, and optionally what it costs
//   a duplicate        the same, started from a booking Mench holds: its listing, its guest, how many stayed and what
//                      it cost are filled in, and the nights are chosen anew
//   an owner's stay    the owner of the listing, or their friends and family, confirmed at once and without a price
//
// Who may: the member who made the connection, whoever runs a space it is shared with, and whoever is in one and was given it (@MayMakeReservations, and
// @MayBlockNights for the nights its window takes off sale; rights.js), signed in on the site (never a key, an agent or a schedule), and only while the connection is given Read and write for Reservations in Connectors. That
// is said per connection, as for every kind, by whoever made it, and an existing one stays at Read until they say otherwise.
//
// Nothing is sent before it was read back to the member: the first call answers with what would be made (the listing, the
// nights, the guest, the bookings Mench already holds on those nights) and sends nothing; the same call with
// `confirm` makes it. A request that got no answer is never sent again. What was made is then read from the PMS and
// written onto Mench as any booking it brings in (apps/3900164.js, readSoon), so it shows in Reservations by itself.
//
// This file keeps nothing and opens no credential: apps/3900164.js hands it a way to ask, apps/3900176.js what Mench holds.
'use strict';
const often = require('../often');
const Sx = require('../say');
const { PmsError } = require('./43017'), { noKey } = require('../rights');

const N = Number, DAY = /^\d{4}-\d{2}-\d{2}$/, KINDS = ['guest', 'owner', 'family'], BORN = 'Reservations';
const whole = v => { const n = N(v); return Number.isInteger(n) && n >= 0 && n < 100 ? n : null; };
const nightsOf = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const money = v => { if (v === undefined || v === null || String(v).trim() === '') return null; const m = /^\s*(\d{1,7}(?:[.,]\d{1,2})?)\s*$/.exec(String(v).replace(/[$€£]/g, '')); return m ? N(m[1].replace(',', '.')) : NaN; };
const phoneOf = v => { const t = String(v || '').trim(), d = t.replace(/[\s().-]/g, ''); return /^\+[1-9]\d{6,14}$/.test(d) ? d : ''; };
const one = s => String(s || '').replace(/\s+/g, ' ').trim();

const HOUR = require('../numbers')({ bookings: 'ReservationsMadeAnHour' }), STAY = require('../numbers')({ nights: 'NightsInAStay', years: 'YearsAheadAStayBegins' });
const TYPED = require('../numbers')({ note: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
module.exports = ({ pms, engine, portfolio, Say, Refuse, log = () => {}, now = Date.now, soon = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); } }) => {
  const mayMake = often(() => HOUR.bookings, { now }), making = new Set();     // bookings an hour for one member, and one at a time

  // A connection as a way to make a booking: its app can (`books`), what its member gave it for Reservations, whether this member speaks for it
  // (`mine`: they made it, or run a space it is shared with) and whether they made it (`own`). Read once for each connection a call names.
  async function wayOf(me, connId, memo, P) {
    if (memo.has(connId)) return memo.get(connId);
    const r = await pms.reach(connId).catch(() => null), A = r ? pms.adapterOf(r.conn) : null;
    const way = r && A && A.books ? { id: N(r.conn.id), handle: r.conn.handle, name: r.conn.name || r.conn.handle, app: r.conn.pms.name, books: A.books, adapter: A, blocks: P.manages(r.conn.id, 'MayBlockNights'), mine: P.manages(r.conn.id, 'MayMakeReservations'), own: N(r.conn.creator) === N(me.id), perm: await pms.permOf(r.conn.id, BORN) } : null;      // (what the window is for is asked last, so that it is what a refusal names: rights.js, lacks)
    memo.set(connId, way);
    return way;
  }
  const usable = w => !!(w && w.mine && w.perm === 'write' && w.books.make), shuts = w => !!(w && w.blocks && w.perm === 'write' && w.books.changes && w.books.changes.nights);
  const waysOf = async (me, l, memo, P) => (await Promise.all(l.keepers.map(k => wayOf(me, k, memo, P)))).filter(Boolean);
  // why none of a listing's connections can be used, in the member's words
  const whyNot = ways => !ways.length ? Sx('SayTheAppThisListingCameFromCannotMakeAReservat0fxp', "The app this {listing} came from cannot make {a reservation} from {Mench} yet")
    : ways.some(w => w.mine) && !ways.some(w => w.own) ? Sx('SayReadsReservationsAndDoesNotMakeThemWhoeverMa7nhg', "{} reads {reservations} and does not make them. Whoever made that {connection} can give it {Read and write} for {Reservations} in {Connectors}", ways.find(w => w.mine).name)
    : ways.some(w => w.mine) ? Sx('SayReadsReservationsAndDoesNotMakeThemInConnect1x6s', "{} reads {reservations} and does not make them. In {Connectors}, give it {Read and write} for {Reservations}", ways.find(w => w.mine).name)
    : noKey();

  // What the window offers. query: { from: a booking to make another like, listing: one to start on }
  async function form(me, query = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const P = await portfolio.forBooking(me);
    if (P.none) return { ok: true, none: true };
    if (P.loading) return { ok: true, loading: true, progress: P.progress };
    const memo = new Map(), listings = [], blocked = new Map();
    for (const l of P.listings()) {
      const ways = await waysOf(me, l, memo, P), w = ways.find(usable) || ways.find(shuts);
      if (w) listings.push({ makes: ways.some(usable), blocks: ways.some(shuts), h: l.h, t: l.t, parent: l.parent, type: l.type, active: l.active, genie: l.genie, max: l.max, cur: l.cur, conn: w.handle, owners: l.owners.map(o => ({ h: o.h, name: o.name || '@' + o.h })) });
      else for (const x of ways) blocked.set(x.id, x);
    }
    const conns = [...memo.values()].filter(Boolean).map(w => ({ handle: w.handle, name: w.name, app: w.app, perm: w.perm, mine: w.own, can: usable(w) || shuts(w) }));
    listings.sort((x, y) => (y.genie - x.genie) || (y.active - x.active));      // the ones Reservations shows come first, in the order of their names
    const out = { ok: true, can: listings.length > 0, listings: listings.slice(0, 1500), connections: conns, statuses: [...new Set([...memo.values()].filter(Boolean).flatMap(w => w.books.statuses))],
      why: listings.length ? '' : whyNot([...blocked.values()]) };
    const src = query.from ? P.booking(query.from) : null;
    if (src) out.from = { h: src.h, code: src.code, guest: src.guest, listing: src.listing ? src.listing.h : '', in: src.in, out: src.out, nights: src.nights, guests: src.guests, cur: src.cur, ...(out.can ? { fare: src.fare, cleaning: src.cleaning } : {}),
      guestOf: src.guestOf ? { h: src.guestOf.h, name: src.guestOf.name || src.guest } : null };
    if (query.listing) { const l = P.listing(query.listing); if (l) out.start = l.h; }
    return out;
  }

  // A booking as it would be made, read from what the member typed: refused in words where something is missing or wrong.
  async function read(me, body) {
    const P = await portfolio.forBooking(me, 60000);
    if (P.none || P.loading) throw new Say(P.loading ? Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment") : Sx('SayNoConnectionOfYoursBroughtInAListing', "No {connection} of yours brought in {a listing}"));
    const kind = KINDS.includes(body.kind) ? body.kind : 'guest', l = P.listing(body.listing);
    if (!l) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}"));
    const ways = await waysOf(me, l, new Map(), P), way = ways.find(usable);
    if (!way) throw new Refuse(whyNot(ways));
    const a = String(body.in || ''), b = String(body.out || '');
    if (!DAY.test(a) || !DAY.test(b) || isNaN(Date.parse(a)) || isNaN(Date.parse(b))) throw new Say(Sx('SayChooseTheDayOfArrivalAndTheDayOfDeparture', "Choose the day of arrival and the day of departure"));
    const nights = nightsOf(a, b);
    if (nights < 1) throw new Say(Sx('SayTheDayOfDepartureComesAfterTheDayOfArrival', "The day of departure comes after the day of arrival"));
    if (nights > STAY.nights) throw new Say(Sx('SayAStayIsNightsAtTheMost7haj', "A stay is {} nights at the most", STAY.nights));
    if (a > new Date(now() + STAY.years * 366 * 86400000).toISOString().slice(0, 10)) throw new Say(Sx('SayThatArrivalIsMoreThanYearsAway3imc', "That arrival is more than {} years away", STAY.years));
    const g = body.guests && typeof body.guests === 'object' ? body.guests : {}, adults = whole(g.adults ?? 1), children = whole(g.children ?? 0), infants = whole(g.infants ?? 0), pets = whole(g.pets ?? 0);
    if (adults === null || adults < 1 || children === null || infants === null || pets === null) throw new Say(Sx('SaySayHowManyStayAtLeastOneAdult23fn', "Say how many stay: at least one adult"));
    const listingId = await engine.pmsIdOf(way.id, 'Listings', l.id);
    if (!listingId) throw new Say(Sx('SayNoLongerKeepsThisListing9dna', "{} no longer keeps this {listing}", way.name));
    const warnings = [];
    if (b <= l.day) warnings.push(Sx('SayTheseNightsAreInThePast', "These nights are in the past"));
    if (l.max && adults + children > l.max) warnings.push(Sx('SayThisListingSleepsAndYouEntered4319', "This {listing} sleeps {}, and you entered {}", l.max, adults + children));
    if (!l.genie) warnings.push(Sx('SayGenieIsNotOnForThisListingSoTheReservationWi5m10', "{Genie} is not on for this {listing}, so the {reservation} will not show in {Reservations}"));
    if (!l.active) warnings.push(Sx('SayThisListingIsNotActiveAt5jk5', "This {listing} is not active at {}", way.app));
    // the guest: one this connection keeps, or a new one with all four of what the app asks
    let guest = null, guestId = '', shown = null;
    const gi = body.guest;
    if (typeof gi === 'string' && gi.trim()) {
      const p = P.person(gi);
      if (!p || p.kind !== 'Guests') throw new Say(Sx('SayThatIsNotAGuestYourConnectionsBroughtIn', "That is not {a guest} your {connections} brought in"));
      guestId = p.keepers.includes(way.id) ? await engine.pmsIdOf(way.id, 'Guests', p.id) : '';
      if (!guestId) throw new Say(Sx('SayDoesNotKeepThisGuestEnterThemAsANewGuest9mgn', "{} does not keep this {guest}: enter them as a new {guest}", way.name));
      shown = { name: p.name || '@' + p.h, h: p.h, existing: true };
    } else if (gi && typeof gi === 'object') {
      const first = one(gi.first).slice(0, 80), last = one(gi.last).slice(0, 80), email = one(gi.email).slice(0, 200), phone = phoneOf(gi.phone);
      if (!first || !last) throw new Say(Sx('SayGiveTheGuestsFirstAndLastName32yh', "Give the {guest}'s first and last name"));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Say(Sx('SayGiveTheGuestsEmailAddress9s6y', "Give the {guest}'s email address"));
      if (!phone) throw new Say(Sx('SayWriteTheGuestsPhoneWithItsCountryCodeLike1607k95', "Write the {guest}'s phone with its country code, like +1 604 555 0100"));
      guest = { first, last, email, phone }; shown = { name: first + ' ' + last, existing: false };
    }
    const want = { listing: listingId, in: a, out: b, adults, children, infants, pets, ...(guestId ? { guestId } : guest ? { guest } : {}) };
    const seen = { kind, listing: { h: l.h, t: l.t, parent: l.parent }, connection: { handle: way.handle, name: way.name, app: way.app }, in: a, out: b, nights, guests: { adults, children, infants, pets }, guest: shown, cur: l.cur };
    if (kind === 'guest') {
      if (!shown) throw new Say(Sx('SaySayWhoTheGuestIs', "Say who the {guest} is"));
      const status = way.books.statuses.includes(body.status) ? body.status : way.books.statuses[0], fare = money(body.fare), cleaning = money(body.cleaning), skip = body.skip && typeof body.skip === 'object' ? { calendar: !!body.skip.calendar, terms: !!body.skip.terms } : {};
      if (Number.isNaN(fare) || Number.isNaN(cleaning)) throw new Say(Sx('SayWriteAnAmountAsANumberLike4507twk', "Write an amount as a number, like 450"));
      Object.assign(want, { status, source: 'Mench', skip, ...(fare !== null ? { fare } : {}), ...(cleaning !== null ? { cleaning } : {}) });
      Object.assign(seen, { status, fare, cleaning, skip });
    } else {
      const pick = String(body.owner || '').replace(/^@/, '').toLowerCase(), o = pick ? l.owners.find(x => x.h.toLowerCase() === pick) : l.owners.length === 1 ? l.owners[0] : null;
      if (!o) throw new Say(l.owners.length ? Sx('SayChooseWhichOwnerItIsFor', "Choose which owner it is for") : Sx('SayNamesNoOwnerForThisListingSoAnOwnersStayCann8pc0', "{} names no owner for this {listing}, so an owner's stay cannot be made on it", way.app));
      const ownerId = o.keepers.includes(way.id) ? await engine.pmsIdOf(way.id, 'HomeOwners', o.id) : '';
      if (!ownerId) throw new Say(Sx('SayNoLongerKeepsThisOwner0gdn', "{} no longer keeps this owner", way.name));
      const note = String(body.note || '').replace(/\r/g, '').trim().slice(0, TYPED.note);
      Object.assign(want, { owner: { id: ownerId, name: o.name, email: o.email, phone: phoneOf(o.phone) }, family: kind === 'family', note });
      Object.assign(seen, { status: 'confirmed', owner: { h: o.h, name: o.name || '@' + o.h }, note });
    }
    seen.clashes = P.clashes(l.h, a, b);
    if (seen.clashes.length && !(want.skip && want.skip.calendar)) warnings.push(Sx('SayMenchAlreadyHoldsAReservationOnTheseNightsIs9ply', "{Mench} already holds {a reservation} on these nights: {} is likely to decline this one", way.app));
    seen.warnings = warnings;
    if (body.from) { const src = P.booking(body.from); if (src) seen.from = { h: src.h, code: src.code }; }
    return { kind, way, want, seen };
  }

  // body: { kind: 'guest' | 'owner' | 'family', listing, in, out, guests: { adults, children, infants, pets }, guest: a guest's handle or
  //         { first, last, email, phone }, status, fare, cleaning, skip: { calendar, terms }, owner, note, from, confirm }
  // Without `confirm`: what would be made, and nothing is sent. With it: made at the app, and read back onto Mench.
  async function make(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const { kind, way, want, seen } = await read(me, body);
    if (!body.confirm) return { ok: true, preview: seen };
    if (me.viaKey) throw new Refuse(Sx('SayAReservationIsMadeByAMemberSignedInOnTheSite1glf', "{A reservation} is made by {a member} signed in on the {site}, not through a key"));
    if (making.has(me.id)) throw new Say(Sx('SayYourLastReservationIsStillBeingMade', "Your last {reservation} is still being made"));
    if (!mayMake(me.id)) throw new Say(Sx('SayThatIsALotOfReservationsInOneHourTryAgainALi5bki', "That is a lot of {reservations} in one hour. Try again a little later"));
    making.add(me.id);
    let got;
    try {
      const client = await pms.clientFor(way.id);
      got = kind === 'guest' ? await way.books.make(client, want) : await way.books.owner(client, want);
    } catch (e) {
      if (!(e instanceof PmsError)) throw e;
      log('[reserve] a booking by member ' + me.id + ' through connection ' + way.id + ' was not made: ' + way.app + ' answered ' + (e.status || e.kind));
      if (e.kind === 'network') throw new Say(Sx('SayDidNotAnswerLookThereBeforeYouTryAgainTheRes4l6y', "{} did not answer. Look there before you try again: the {reservation} may have been made", way.app));
      throw new Say(e.said ? Sx('SayDidNotMakeIt4m1o', "{} did not make it: {}", way.app, e.said)
        : e.status === 401 || e.status === 409 ? Sx('SayDeclinedItTheseNightsAreTakenThereOrTheListi4eff', "{} declined it: these nights are taken there, or the {listing}'s terms do not allow this stay", way.app)
        : e.status ? Sx('SayDidNotMakeItItAnswered7o5x', "{} did not make it (it answered {})", way.app, e.status) : Sx('SayDidNotMakeIt8hc1', "{} did not make it", way.app));
    } finally { making.delete(me.id); }
    if (!got || !got.id) throw new Say(Sx('SayAnsweredWithoutSayingWhatItMadeLookThereBefo39xv', "{} answered without saying what it made. Look there before you try again", way.app));
    log('[reserve] member ' + me.id + ' made ' + (kind === 'guest' ? 'a booking' : kind === 'family' ? "an owner's friends and family stay" : "an owner's stay") + ' through connection ' + way.id + ' (@' + way.handle + '): ' + (got.code || got.id) + ', ' + (got.status || seen.status) + ', ' + seen.nights + ' nights from ' + seen.in + (seen.from ? ', like #' + seen.from.code : ''));
    // read back from the app, twice: the list it is read from can be a moment behind what was just made
    const back = () => { try { pms.readSoon(way.id, BORN, got.id, { code: got.code, createdAt: new Date(now() - 120000).toISOString() }); } catch (e) { /* the next update brings it in */ } };
    soon(back, 6000); soon(back, 60000);
    return { ok: true, made: { code: got.code, status: got.status || seen.status, id: got.id }, connection: way.handle, app: way.app, kind };
  }
  return { form, make };
};
