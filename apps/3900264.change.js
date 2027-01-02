// App 3900264 on mench.com: Reservations (@Reservations). A booking of one's own changed at its PMS from Mench, and nights taken off sale. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking made by hand, an owner's stay, or one of the listing's own website (the channels under @OwnChannels) can be given other nights or another home, ended, and charged for a late
   check-out, an early check-in or anything else that was added to the stay (Upsells, apps/7970737.js). One of a booking site is changed there: whatever is changed at the PMS alone the site writes over. So here it is only said where.

     in two steps      the first call answers with what would be: the nights and the price as they are and as they would be, who holds a night that is wanted, what to mind. It changes
                       nothing. The same call with `confirm` changes it, if the booking still stands as it was shown (`seen`)
     no double booking the PMS is asked for those nights, for the preview and again right before it is told. Its calendar is never passed over, so it declines a taken night as well. One change
                       at a time for a home
     no price unseen   the PMS works the price out anew with every change of nights or home. It is asked for that price first, and it is shown beside the one there is. Whoever changes it says
                       which stands: the PMS's, the one there is, or another. What the PMS came to in the end is said where it is another than was shown
     who, what and why a line of why is asked for. What it was, what it is and why are written as the member, a link each from @PMSChanges to the booking, or to the listing whose nights they are
     never twice       what got no answer is not sent again: the PMS is asked how the booking stands, and that is said

   Who may: the member who made the connection, whoever runs a space it is shared with, and whoever is in one and was given it: to change one (@MayChangeReservations), to end one (@MayCancelReservations) and to take nights off
   sale (@MayBlockNights) are three key actions (rights.js). Signed in on the site and never through a key, while the connection is given Read and write for Reservations by whoever made it. */
const often = require('../often'), standing = require('./3900264.bookings'), entities = require('../entities');
const Sx = require('../say');
const { made } = require('../memory');
const { PmsError } = require('./43017'), { noKey } = require('../rights');
const CHANGES = 'MayChangeReservations', ENDS = 'MayCancelReservations', BLOCKS = 'MayBlockNights';
const TAKES = { dates: 'dates', home: 'home', late: 'leaves', early: 'comes', add: 'charge', end: 'end' }, ASKS = { [CHANGES]: ['dates', 'home', 'leaves', 'comes', 'charge'], [ENDS]: ['end'], [BLOCKS]: ['nights'] };      // what an app has to take for each: one that is described on Mench takes what its description says (3900164.does.js)
const N = Number, DAY = /^\d{4}-\d{2}-\d{2}$/, KINDS = ['dates', 'home', 'late', 'early', 'add', 'end'], BORN = 'Reservations';
const HOUR = require('../numbers')({ changes: 'ReservationsChangedAnHour' });
const NIGHTS = require('../numbers')({ stay: 'NightsInAStay', blocked: 'NightsBlockedAtOnce' });
const TYPED = require('../numbers')({ why: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
const nightsOf = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000), next = day => new Date(Date.parse(day + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
const low = s => String(s ?? '').trim().toLowerCase(), line = (s, most) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, most), cents = n => Math.round(n * 100) / 100;
const amountOf = v => { const m = /^\s*(\d{1,7}(?:[.,]\d{1,2})?)\s*$/.exec(String(v ?? '').replace(/[$€£]/g, '')); return m ? N(m[1].replace(',', '.')) : NaN; };
/** nights one after another, held for the same reason by the same booking, as one: [{ from, to, why, booking, note }], `to` the first day after */
const runs = list => { const out = []; for (const x of [...list].sort((a, b) => a.day.localeCompare(b.day))) { const last = out[out.length - 1]; if (last && last.to === x.day && last.why === x.why && last.booking === x.booking && last.note === x.note) last.to = next(x.day); else out.push({ from: x.day, to: next(x.day), why: x.why, booking: x.booking, note: x.note }); } return out; };
const stands = s => [s.in, s.out, s.listing, s.status].join('|');      // how a booking stood when it was shown

module.exports = ({ q, pms, engine, portfolio, Say, Refuse, log = () => {}, now = Date.now, soon = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); } }) => {
  const mayChange = often(() => HOUR.changes, { now }), busy = new Set();      // the homes and bookings a change is under way for
  const signed = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const byHand = me => { if (me.viaKey) throw new Refuse(Sx('SayAReservationIsChangedByAMemberSignedInOnTheS62g5', "{A reservation} is changed by {a member} signed in on the {site}, not through a key")); };

  // the connection a booking or a listing is changed through: one this member speaks for where it is about this key action, given Read and write
  async function wayOf(me, keepers, P, action) {
    let why = '';
    for (const id of keepers) {
      const r = await pms.reach(id).catch(() => null), A = r ? pms.adapterOf(r.conn) : null; if (!r || !A || !A.books || !A.books.changes || !ASKS[action].some(f => A.books.changes[f])) continue;
      const way = { id: N(r.conn.id), site: r.conn.site, handle: r.conn.handle, name: r.conn.name || r.conn.handle, app: r.conn.pms.name, does: A.books.changes, reasons: A.books.reasons || {} };
      if (!P.manages(way.id, action)) { why = why || noKey(); continue; }
      if (await pms.permOf(way.id, BORN) !== 'write') { why = N(r.conn.creator) !== N(me.id) ? Sx('SayReadsReservationsAndDoesNotChangeThemWhoever30z5', "{} reads {reservations} and does not change them. Whoever made that {connection} can give it {Read and write} for {Reservations} in {Connectors}", way.name) : Sx('SayReadsReservationsAndDoesNotChangeThemInConne9i9x', "{} reads {reservations} and does not change them. In {Connectors}, give it {Read and write} for {Reservations}", way.name); continue; }
      return { way };
    }
    return { why: why || Sx('SayTheAppThisReservationCameFromCannotChangeItF6t1a', "The app this {reservation} came from cannot change it from {Mench} yet") };
  }
  // the channels whose bookings are one's own to change, by every name each was ever called
  const own = () => made('the channels whose bookings are changed from here', async () => { const list = await entities.tree(q, 'OwnChannels', 1), names = await entities.called(q, ((list && list.kids) || []).map(x => x.id)); return new Set([...names.values()].flat().map(low)); });
  const isOwn = async b => (await own()).has(low(b.ch));
  const menchSays = async (me, wait = 60000) => { const P = await portfolio.forBooking(me, wait);
    if (P.none || P.loading) throw new Say(P.loading ? Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment") : Sx('SayNoConnectionOfYoursBroughtInAListing', "No {connection} of yours brought in {a listing}")); return P; };

  // Can this booking be changed from here? { can, does: { change, end: which of the two }, own, site: where else }. Asked as its window opens, so it says nothing that has to be asked of the PMS
  async function may(me, h) {
    if (!me) return { can: false };
    const P = await portfolio.forBooking(me, 1).catch(() => null), b = P && P.booking ? P.booking(h) : null; if (!b) return { can: false };
    if (!(await isOwn(b))) return { can: false, site: b.ch || '' };
    if (standing.stageOf(b.status) === 'off') return { can: false, past: await past(b.id) };      // (who ended it, and why)
    const [change, end] = [await wayOf(me, b.keepers, P, CHANGES), await wayOf(me, b.keepers, P, ENDS)], way = change.way || end.way; return way ? { can: true, does: { change: !!change.way, end: !!end.way }, app: way.app, past: await past(b.id) } : { can: false, why: change.why, past: await past(b.id) };
  }
  // what was changed from here before, the newest first: [{ id, by, lines }]
  async function past(id) {
    const list = await pms.changed(id).catch(() => []); return list.length ? list : undefined;
  }

  // The booking, the connection it is changed through and how it stands at the PMS at this moment. `actions`: what is wanted of it, the first of these they may
  async function open(me, h, actions) {
    signed(me); const P = await menchSays(me), b = P.booking(h);
    if (!b) throw new Say(Sx('SayThatIsNotAReservationYourConnectionsBroughtI48c1', "That is not {a reservation} your {connections} brought in"));
    if (!(await isOwn(b))) throw new Say(Sx('SayItCameFromAndIsChangedThereWhatIsChangedHere7ygv', "It came from {}, and is changed there: what is changed here alone it writes over", b.ch || Sx('SayABookingSite27li', "a booking site")));
    const ways = await Promise.all(actions.map(a => wayOf(me, b.keepers, P, a))), { way } = ways.find(w => w.way) || {}; if (!way) throw new Refuse(ways[0].why);
    const id = await engine.pmsIdOf(way.id, BORN, b.id); if (!id) throw new Say(Sx('SayTheConnectionNoLongerKeepsThis', "The {connection} no longer keeps this"));
    const client = await pms.clientFor(way.id), is = await said(way, () => way.does.now(client, id, { code: b.code }));
    if (!is || !DAY.test(is.in) || !DAY.test(is.out)) throw new Say(Sx('SayDoesNotGiveThisReservationLookThere3rbx', "{} does not give this {reservation}. Look there", way.app));
    if (standing.stageOf(is.status) === 'off') throw new Say(Sx('SayThisReservationDoesNotGoAheadAnyMore', "This {reservation} does not go ahead any more"));
    const home = P.listing(b.listing ? b.listing.h : '');
    return { P, b, way, id, client, is, home, does: { change: !actions.includes(CHANGES) ? undefined : !!ways[actions.indexOf(CHANGES)].way, end: !actions.includes(ENDS) ? undefined : !!ways[actions.indexOf(ENDS)].way } };
  }
  // what the PMS answers instead of doing it, in words a member can use
  async function said(way, work) {
    try { return await work(); }
    catch (e) {
      if (!(e instanceof PmsError)) throw e;
      if (e.kind === 'network') throw Object.assign(new Say(Sx('SayDidNotAnswer50me', "{} did not answer", way.app)), { silent: true });
      if (['pair', 'busy', 'tokens'].includes(e.kind)) throw new Say(e.message);
      throw new Say(e.said ? Sx('SayDidNotTakeIt5dkx', "{} did not take it: {}", way.app, e.said) : e.status === 401 || e.status === 409 ? Sx('SayDeclinedItANightIsTakenThereOrTheListingsTer1ow3', "{} declined it: a night is taken there, or the {listing}'s terms do not allow it", way.app) : Sx('SayDidNotTakeItItAnswered8r22', "{} did not take it (it answered {})", way.app, e.status || e.kind));
    }
  }
  // who holds these nights, for a person: the guest of a booking Mench knows, or why they are closed
  async function named(P, way, taken) {
    const out = [];
    for (const r of runs(taken).slice(0, 12)) { const obj = r.booking ? await engine.objOf(way.id, BORN, r.booking).catch(() => 0) : 0, b = obj ? P.bookingBy(obj) : null; out.push({ from: r.from, to: r.to, why: r.why, note: r.note || undefined, ...(b ? { h: b.h, code: b.code, guest: b.guest } : {}) }); }
    return out;
  }
  const show = (l, s) => ({ in: s.in, out: s.out, nights: nightsOf(s.in, s.out), listing: l ? { h: l.h, t: l.t, parent: l.parent } : null, money: s.money || null });

  /** The reservations of one's own that are still to come or under way, to pick one from (apps/6016312.lists.js): what is changed on one of a booking site is changed there @param {any} me */
  async function mine(me) {
    signed(me); const P = await portfolio.forBooking(me); if (P.none || P.loading) return []; const out = [], day = new Date(now() - 864e5).toISOString().slice(0, 10);
    for (const b of P.bookings(day)) if (out.length < 400 && await isOwn(b)) out.push({ h: b.h, t: b.guest || b.code || b.h, about: [b.in + ' → ' + b.out, b.listing ? b.listing.t : '', b.code].filter(Boolean).join(' · ') });
    return out;
  }
  // What the window begins with: the booking as it stands there, and the homes it could be moved to
  async function form(me, { booking } = {}) {
    const { P, b, way, is, home, does } = await open(me, booking, [CHANGES, ENDS]);
    const homes = P.listings().filter(l => l.keepers.includes(way.id) && l.active && (l.type !== 'multi') && (!home || l.id !== home.id)).map(l => ({ h: l.h, t: l.t, parent: l.parent, genie: l.genie, max: l.max }));
    return { ok: true, does, booking: { h: b.h, code: b.code, guest: b.guest, status: is.status || b.status, guests: is.guests }, now: show(home, is), asked: standing.stageOf(is.status) === 'asked', leaves: is.leaves || (home && home.leaves) || '', homes: homes.sort((x, y) => (y.genie - x.genie)).slice(0, 1500), app: way.app, connection: way.name, seen: stands(is) };
  }

  // body: { booking, do: 'dates' | 'home' | 'late' | 'early' | 'add' | 'end', in, out, listing, price: 'app' | 'same' | 'set', amount, time, title: what is charged for, where it is no hour, terms, by, why, seen, confirm }
  async function change(site, me, body = {}) {
    signed(me); if (body.confirm) byHand(me);
    const what = KINDS.includes(body.do) ? body.do : 'dates', why = line(body.why, TYPED.why); if (why.length < 3) throw new Say(Sx('SaySayInALineWhyItIsKeptWithTheChange8lop', "Say in a line why: it is kept with the change"));
    const x = await open(me, body.booking, [what === 'end' ? ENDS : CHANGES]), { P, b, way, id, client, is, home } = x, warnings = [], terms = !!body.terms; if (!way.does[TAKES[what]]) throw new Say(Sx('SayDoesNotTakeThatFromHereChangeItThere46mp', "{} does not take that from here. Change it there", way.app)); const today = home ? home.day : new Date(now()).toISOString().slice(0, 10);
    const then = { in: is.in, out: is.out, listing: is.listing, money: is.money }, asked = standing.stageOf(is.status) === 'asked'; let to = home, taken = [], extra = null;
    if (what === 'dates') {
      then.in = String(body.in || ''); then.out = String(body.out || ''); if (![then.in, then.out].every(d => DAY.test(d) && !isNaN(Date.parse(d)))) throw new Say(Sx('SayChooseTheDayOfArrivalAndTheDayOfDeparture', "Choose the day of arrival and the day of departure"));
      if (nightsOf(then.in, then.out) < 1) throw new Say(Sx('SayTheDayOfDepartureComesAfterTheDayOfArrival', "The day of departure comes after the day of arrival")); if (nightsOf(then.in, then.out) > NIGHTS.stay) throw new Say(Sx('SayAStayIsNightsAtTheMost7haj', "A stay is {} nights at the most", NIGHTS.stay));
      if (then.in === is.in && then.out === is.out) throw new Say(Sx('SayThoseAreItsNightsAlready', "Those are its nights already"));
      if (then.out <= today) warnings.push(Sx('SayTheseNightsAreInThePast', "These nights are in the past"));
    } else if (what === 'home') {
      to = P.listing(body.listing); if (!to) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}")); if (home && to.id === home.id) throw new Say(Sx('SayItIsInThatHomeAlready', "It is in that home already"));
      then.listing = to.keepers.includes(way.id) ? await engine.pmsIdOf(way.id, 'Listings', to.id) : ''; if (!then.listing) throw new Say(Sx('SayNoLongerKeepsThisListing9dna', "{} no longer keeps this {listing}", way.name));
      if (is.in <= today && !asked) warnings.push(Sx('SayTheyAreThereAlreadyThisMovesTheWholeStayTheN4l8n', "They are there already: this moves the whole stay, the nights behind them too"));
      if (to.max && is.guests > to.max) warnings.push(Sx('SayThisListingSleepsAndStay5rvv', "This {listing} sleeps {}, and {} stay", to.max, is.guests));
    } else if (what === 'late' || what === 'early') {
      const late = what === 'late', m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(body.time || '')); if (!m) throw new Say(late ? Sx('SayWriteTheHourTheyLeaveSuchAs14000xym', "Write the hour they leave, such as 14:00") : Sx('SayWriteTheHourTheyArriveSuchAs13003b31', "Write the hour they arrive, such as 13:00"));
      const amount = String(body.amount ?? '').trim() === '' ? 0 : amountOf(body.amount); if (Number.isNaN(amount)) throw new Say(Sx('SayWriteAnAmountAsANumberLike4507twk', "Write an amount as a number, like 450"));
      extra = { time: m[1].padStart(2, '0') + ':' + m[2], amount, was: (late ? is.leaves || (home && home.leaves) : is.comes || (home && home.comes)) || '' }; if (extra.was && (late ? extra.time <= extra.was : extra.time >= extra.was)) throw new Say(late ? Sx('SayTheyLeaveAtAlready71gm', "They leave at {} already", extra.was) : Sx('SayTheyArriveAtAlready5faa', "They arrive at {} already", extra.was));
      if (!late) for (const c of home ? P.clashes(home.h, new Date(Date.parse(is.in + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10), is.in) : []) if (c.out === is.in) warnings.push(Sx('SayLeavesThatDayTheCleaningHasLessTime8r36', "{} leaves that day: the cleaning has less time", c.guest || c.code));
      if (late) for (const c of home ? P.clashes(home.h, is.out, next(is.out)) : []) if (c.in === is.out) warnings.push(Sx('SayArrivesThatDayTheCleaningHasLessTime0ze9', "{} arrives that day: the cleaning has less time", c.guest || c.code));
    } else if (what === 'add') {
      const title = line(body.title, TYPED.why), amount = amountOf(body.amount); if (!title) throw new Say(Sx('SaySayWhatIsChargedFor', "Say what is charged for")); if (!(amount > 0)) throw new Say(Sx('SayWriteAnAmountAsANumberLike4507twk', "Write an amount as a number, like 450")); extra = { title, amount, time: '', was: '' };
    } else if (is.money && is.money.paid > 0) warnings.push(Sx('SayWasPaidEndingItGivesNothingBackThatIsDoneAt2nqs', "{} was paid. Ending it gives nothing back: that is done at {}", (is.money.cur ? is.money.cur + ' ' : '') + is.money.paid.toFixed(2), way.app));
    // the nights, asked of the PMS at this moment: only those it does not hold itself
    const wants = what === 'dates' || what === 'home', nights = async () => { if (!wants || asked) return []; const got = await said(way, () => way.does.taken(client, then.listing, then.in, then.out, id)); if (!got) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", way.app)); return got.filter(n => !(n.why === 'booked' && !n.booking && then.listing === is.listing && n.day >= is.in && n.day < is.out)); };      // (a night of its own that the PMS names no booking for is its own)
    taken = await nights();
    const price = wants && ['same', 'set'].includes(body.price) ? body.price : 'app', wanted = price === 'set' ? amountOf(body.amount) : price === 'same' ? is.money && is.money.fare : null; if (price !== 'app' && !(wanted >= 0)) throw new Say(price === 'set' ? Sx('SayWriteAnAmountAsANumberLike4507twk', "Write an amount as a number, like 450") : Sx('SaySaysNoPriceForItNow79pj', "{} says no price for it now", way.app));
    if (wants) {
      then.money = taken.length || !way.does.price ? null : await way.does.price(client, { listing: then.listing, in: then.in, out: then.out, guests: is.guests, party: is.party, source: 'manual' }).catch(e => { if (!(e instanceof PmsError)) throw e; return null; });
      if (!taken.length && !then.money && price === 'app') warnings.push(Sx('SayDoesNotSayWhatTheseNightsCostItWorksThePrice6cxf', "{} does not say what these nights cost. It works the price out as it changes them", way.app));
      if (wanted !== null) then.money = { ...(then.money || { cur: is.money ? is.money.cur : '', cleaning: null }), fare: wanted, taxes: null, total: null, payout: null };      // (what the PMS adds to a fare of one's own it says once it is changed)
    }
    const kept = stands(is);
    const preview = { do: what, booking: { h: b.h, code: b.code, guest: b.guest, status: is.status || b.status }, was: show(home, is), then: what === 'end' ? null : show(to, then), late: what === 'late' ? extra : null, adds: what === 'early' || what === 'add' ? extra : undefined, price, asked, taken: await named(P, way, taken), can: !taken.length, warnings, why, app: way.app, connection: way.name, seen: kept };
    if (!body.confirm) return { ok: true, preview };
    if (taken.length) throw new Say(Sx('SayANightWasTakenMeanwhileNothingWasChanged8ag0', "A night was taken meanwhile. Nothing was changed"));
    if (body.seen && body.seen !== kept) throw new Say(Sx('SayTheReservationWasChangedMeanwhileLookAtItAga5z5t', "The {reservation} was changed meanwhile. Look at it again before you change it"));
    const keys = ['b' + id, 'l' + is.listing, 'l' + then.listing]; if (keys.some(k => busy.has(k))) throw new Say(Sx('SayAnotherChangeOfThisHomeIsUnderWayTryAgainInA0aqb', "Another change of this home is under way. Try again in a moment"));
    if (!mayChange(me.id)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    for (const k of keys) busy.add(k);
    const notes = []; let after = null, silent = false;
    try {
      const tell = async work => { try { return await said(way, work); } catch (e) { if (!e.silent) throw e; silent = true; return null; } };      // no answer: asked below how it stands
      if (what === 'dates') after = await tell(() => way.does.dates(client, id, { in: then.in, out: then.out, terms }));
      else if (what === 'home') after = await tell(() => way.does.home(client, id, { listing: then.listing, terms }));
      else if (what === 'end') await tell(() => way.does.end(client, id, { asked, by: String(body.by || '').toLowerCase(), why }));
      else if (what !== 'add') await tell(() => way.does[what === 'late' ? 'leaves' : 'comes'](client, id, { time: extra.time }));
      if (silent) {
        const s = await way.does.now(client, id, { code: b.code }).catch(() => null), is2 = s && (what === 'end' ? s.status !== is.status : what === 'late' ? s.leaves === extra.time : what === 'early' ? s.comes === extra.time : s.in === then.in && s.out === then.out && (what !== 'home' || s.listing === then.listing));
        if (!is2) throw new Say(s ? Sx('SayDidNotAnswerAndTheReservationStandsAsItWasTr12f9', "{} did not answer, and the {reservation} stands as it was. Try again", way.app) : Sx('SayDidNotAnswerLookThereHowTheReservationStands13l7', "{} did not answer. Look there how the {reservation} stands before you try again", way.app)); after = s.money;
      }
      // the price: brought to the one that was chosen, or said where the PMS came to another than it had said
      if (wants && wanted !== null) {
        const fare = after && after.fare !== null ? after.fare : (await way.does.now(client, id, { code: b.code }).catch(() => null) || { money: null }).money?.fare, by = fare === null || fare === undefined ? null : cents(wanted - fare);
        try { if (by === null) throw new PmsError('', { kind: 'error' }); if (by) await way.does.fare(client, id, { by, why }); after = { cur: is.money ? is.money.cur : '', ...after, fare: wanted, ...(by ? { taxes: null, total: null, payout: null } : {}) }; }
        catch (e) { if (!(e instanceof PmsError)) throw e; notes.push(Sx('SayItWasChangedAndItsPriceIsNotTheOneYouChoseHo3qn1', "It was changed, and its price is not the one you chose: {} holds a fare of {}. Set it there", way.app, fare ?? '?')); }
      } else if (wants && after && then.money && Math.abs(after.total - then.money.total) >= 0.5) notes.push(Sx('SayCameToAndHadSaid18ei', "{} came to {}, and had said {}", way.app, (after.cur ? after.cur + ' ' : '') + after.total.toFixed(2), then.money.total.toFixed(2)));
      if (extra && extra.amount > 0) try { await way.does.charge(client, id, { title: what === 'late' ? Sx('SayLateCheckOutUntil2zbr', "Late check-out until {}", extra.time) : what === 'early' ? Sx('SayEarlyCheckInAt1yp1', "Early check-in at {}", extra.time) : extra.title, amount: extra.amount, why, day: what === 'late' ? is.out : is.in, as: what }); }
        catch (e) { if (!(e instanceof PmsError)) throw e; if (what === 'add') throw new Say(e.kind === 'network' ? Sx('SayDidNotAnswerWhenItWasAskedForTheChargeLookTh4xjb', "{} did not answer when it was asked for the charge: look there whether it is on the {reservation}", way.app) : Sx('SayDidNotTakeTheCharge5zr2', "{} did not take the charge{}", way.app, e.said ? ': ' + e.said : '')); extra.uncharged = true; notes.push(e.kind === 'network' ? Sx('SayTheHourIsChangedDidNotAnswerWhenItWasAskedFo9n6q', "The hour is changed. {} did not answer when it was asked for the charge: look there whether it is on the {reservation}", way.app) : Sx('SayTheHourIsChangedDidNotTakeTheCharge8mom', "The hour is changed. {} did not take the charge{}", way.app, e.said ? ': ' + e.said : '')); }
    } finally { for (const k of keys) busy.delete(k); }
    // who, what and why, as the member; and read back from the PMS, the booking and the calendars it was and is on
    const coin = (m, k) => (m && m[k] !== null && m[k] !== undefined ? (m.cur ? m.cur + ' ' : '') + m[k].toFixed(2) : '?'), facts = [], did = (field, name, from, to) => { if (from !== to) facts.push({ field, name, from, to }); };      // (`field`: the model's word for it, '' where it has none)
    if (what === 'dates') { did('CheckInDate', Sx('SayArrival', "Arrival"), is.in, then.in); did('CheckOutDate', Sx('SayDeparture', "Departure"), is.out, then.out); } if (what === 'home') did('Listings', Sx('SayListing', "{Listing}"), home ? home.t : is.listing, to.t);
    if (what === 'end') did('ReservationStatus', Sx('SayStatus', "Status"), is.status || b.status, asked ? Sx('SayClosed', "Closed") : Sx('SayCanceled', "Canceled")); if (what === 'late') did('PlannedDeparture', Sx('SayLeavesAt', "Leaves at"), extra.was, extra.time); if (what === 'early') did('PlannedArrival', Sx('SayArrivesAt', "Arrives at"), extra.was, extra.time); if (extra && extra.amount > 0 && !extra.uncharged) did('', what === 'late' ? Sx('SayLateCheckOut8v4a', "Late check-out") : what === 'early' ? Sx('SayEarlyCheckIn2q7v', "Early check-in") : extra.title, '', (is.money && is.money.cur ? is.money.cur + ' ' : '') + extra.amount.toFixed(2));
    if (wants) { if (wanted === null) did('', Sx('SayPrice', "Price"), coin(is.money, 'total'), coin(after, 'total')); else did('AccommodationFare', Sx('SayFare', "Fare"), coin(is.money, 'fare'), coin(after, 'fare')); }
    await pms.changedTo(way, me, b.id, { facts, why, words: body.signs ? [line(body.signs, 200)] : [] });
    log('[reserve] member ' + me.id + ' changed a booking through connection ' + way.id + ' (@' + way.handle + '): ' + what + ', ' + (b.code || id) + (silent ? ', after no answer' : '') + (notes.length ? ', with ' + notes.length + ' to mind' : ''));
    const back = () => { try { pms.readSoon(way.id, BORN, id, { code: b.code }); for (const l of new Set([is.listing, then.listing].filter(Boolean))) pms.readSoon(way.id, 'PMSBlocks', l); } catch (e) { /* the next look brings it in */ } };
    soon(back, 2500); soon(back, 20000);
    return { ok: true, done: { do: what, code: b.code, money: after }, notes, app: way.app };
  }

  // Who holds which nights of a listing at the PMS at this moment, for whoever may change them: { nights, taken }. body: { listing, in, out: the first day after }
  async function held(me, body = {}) {
    signed(me); const P = await menchSays(me), l = P.listing(body.listing), a = String(body.in || ''), z = String(body.out || ''); if (!l) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}")); if (![a, z].every(d => DAY.test(d) && !isNaN(Date.parse(d))) || nightsOf(a, z) < 1) throw new Say(Sx('SayChooseTheFirstNightAndTheDayItIsFreeAgain26gn', "Choose the first night, and the day it is free again"));
    const { way, why } = await wayOf(me, l.keepers, P, BLOCKS); if (!way) throw new Refuse(why); const id = await engine.pmsIdOf(way.id, 'Listings', l.id); if (!id) throw new Say(Sx('SayNoLongerKeepsThisListing9dna', "{} no longer keeps this {listing}", way.name));
    const client = await pms.clientFor(way.id), got = await said(way, () => way.does.taken(client, id, a, z)); if (!got) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNow3je2', "{} does not give the {calendar} of this home just now", way.app)); return { nights: nightsOf(a, z), taken: await named(P, way, got) };
  }
  // Nights of a listing closed by hand, for every booking site at once, or opened again. body: { listing, in, out: the first day that is free again, open, reason, why, confirm }
  async function nights(site, me, body = {}) {
    signed(me); if (body.confirm) byHand(me);
    const P = await menchSays(me), l = P.listing(body.listing), a = String(body.in || ''), z = String(body.out || ''), open$ = !!body.open, why = line(body.why, TYPED.why); if (!l) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}"));
    if (![a, z].every(d => DAY.test(d) && !isNaN(Date.parse(d)))) throw new Say(Sx('SayChooseTheFirstNightAndTheDayItIsFreeAgain26gn', "Choose the first night, and the day it is free again")); if (nightsOf(a, z) < 1) throw new Say(Sx('SayTheDayItIsFreeAgainComesAfterTheFirstNight', "The day it is free again comes after the first night")); if (nightsOf(a, z) > NIGHTS.blocked) throw new Say(Sx('SayNightsAtTheMost5p0u', "{} nights at the most", NIGHTS.blocked)); if (!open$ && why.length < 3) throw new Say(Sx('SaySayInALineWhyItIsKeptWithTheChange8lop', "Say in a line why: it is kept with the change"));
    const { way, why: no } = await wayOf(me, l.keepers, P, BLOCKS); if (!way) throw new Refuse(no); const id = await engine.pmsIdOf(way.id, 'Listings', l.id); if (!id) throw new Say(Sx('SayNoLongerKeepsThisListing9dna', "{} no longer keeps this {listing}", way.name));
    const client = await pms.clientFor(way.id), held = await said(way, () => way.does.taken(client, id, a, z)); if (!held) throw new Say(Sx('SayDoesNotGiveTheCalendarOfThisHomeJustNowNothi7ldw', "{} does not give the {calendar} of this home just now. Nothing was changed", way.app));
    // a night somebody stays, or that another rule closes, is neither blocked nor opened by hand
    const shut = held.filter(x => (open$ ? x.why !== 'hand' : x.why === 'booked' || x.why === 'owner')), some = held.filter(x => x.why === 'hand'), warnings = []; if (z <= l.day) warnings.push(Sx('SayTheseNightsAreInThePast', "These nights are in the past"));
    if (open$ && !some.length) throw new Say(Sx('SayNoneOfTheseNightsIsBlockedByHand', "None of these nights is blocked by hand"));
    const reason = Object.hasOwn(way.reasons, body.reason) ? body.reason : '', preview = { listing: { h: l.h, t: l.t, parent: l.parent }, in: a, out: z, nights: nightsOf(a, z), open: open$ || undefined, reason, why, taken: await named(P, way, shut), can: open$ ? true : !shut.length, warnings, app: way.app, connection: way.name };
    if (!body.confirm) return { ok: true, preview };
    if (!preview.can) throw new Say(Sx('SaySomebodyStaysThereOnOneOfTheseNightsNothingW19dj', "Somebody stays there on one of these nights. Nothing was changed")); const key = 'l' + id; if (busy.has(key)) throw new Say(Sx('SayAnotherChangeOfThisHomeIsUnderWayTryAgainInA0aqb', "Another change of this home is under way. Try again in a moment"));
    if (!mayChange(me.id)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later")); busy.add(key);
    try { for (const r of open$ ? runs(some) : [{ from: a, to: z }]) await said(way, () => way.does.nights(client, id, { from: r.from, to: r.to, open: open$, reason: way.reasons[reason], why })); }      // (opened: only the nights that were closed by hand)
    catch (e) { if (e.silent) throw new Say(Sx('SayDidNotAnswerLookThereWhetherTheNightsAreChan6cz8', "{} did not answer. Look there whether the nights are changed before you try again", way.app)); throw e; } finally { busy.delete(key); }
    await pms.changedTo(way, me, l.id, { why, words: [open$ ? Sx('SayNightsOpenedTo0xih', "Nights opened: {} to {}", a, z) : Sx('SayNightsBlockedTo9nqf', "Nights blocked: {} to {}", a, z), ...(body.signs ? [line(body.signs, 200)] : [])] });
    log('[reserve] member ' + me.id + (open$ ? ' opened ' : ' blocked ') + nightsOf(a, z) + ' nights of a listing through connection ' + way.id);
    const back = () => { try { pms.readSoon(way.id, 'PMSBlocks', id); } catch (e) { /* the next reading of the calendars brings it in */ } }; soon(back, 1500); soon(back, 20000);
    return { ok: true, done: preview, app: way.app };
  }
  // For a work that closes and opens nights by itself (3900264.oneopen.js): the connection this member may do so through, for each listing, and the listing's id there. It is the same right, on the same connection,
  // as for nights closed by hand. of({ id, keepers }) → { way, id, client }, or { why } where they may not or the connection keeps the listing no more
  async function hands(me) {
    signed(me); const P = await menchSays(me), ways = new Map();
    return async l => { const key = [...l.keepers].join(' '); if (!ways.has(key)) ways.set(key, await wayOf(me, l.keepers, P, BLOCKS)); const { way, why } = ways.get(key); if (!way) return { why };
      const id = await engine.pmsIdOf(way.id, 'Listings', l.id); return id ? { way, id, client: await pms.clientFor(way.id) } : { why: Sx('SayNoLongerKeepsThisListing9dna', "{} no longer keeps this {listing}", way.name) }; };
  }
  return { may, form, mine, change, nights, held, hands, said };
};
Object.assign(module.exports, { runs, stands });
