'use strict';
/* Portfolio: what a member's PMS connections brought in, read for four apps, each an entity of Mench with a page of its own:

     @Listings      "all the listings that have been imported from all the PMS sources", each turned on or off for Genie:
                    @GenieActivated placed over it. "Filter by tags and mass-activate or deactivate based on filters"
     @People        "search all the people, including guests, entities, and homeowners, with a filter to limit the
                    type of person". One person: their reservations, the tasks given to them, the listings they own
     @Reservations  "a list view and a calendar view of all the reservations for each of the properties that are
                    activated on Genie", filtered by check-in, check-out, price and the rest
     @Channels      "for all my Genie-activated listings, their active channels, and for listings that are either a
                    multi-unit parent or a single unit, their listings and ratings": how much exposure there is in all

   Who reads what: a member reads what their own connections brought in and what those of the companies they belong to
   did (pms.readable), with the earlier connections to the same account each took over. Values are what the
   connection that wrote them keeps, private values, read here for that member's page alone; nothing read is
   written anywhere or logged.

   Genie on a listing: a link from @GenieActivated to it, written by a member who reads the listing. A link written by anyone
   else counts for nothing. Turning Genie off takes back every link that turned it on, and is confirmed in a second step. Who
   switches it: whoever made the connection, and whoever runs a space it is shared with (sets). Genie is what the space is billed
   by. The same holds for people and for what a channel counts.

   The store: one for each set of connections read, filled when an app first asks for it, a part at a time so the site
   keeps answering (the listings, the people, the bookings: each opened only when an app needs it). Then it is kept up
   with Mench: every few seconds at most, the interactions those connections wrote since are read, and each object they
   touched is read again. A run that wrote more than twenty thousand interactions (an import) has the store read afresh. Left
   twenty minutes unasked, it is let go. */
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const { may, inside, through, noKey, shut } = require('../rights'), REACH = ['Email', 'OtherEmails', 'Phone', 'OtherPhones'], MONEY = ['AccommodationFare', 'CleaningFare', 'Subtotal', 'TotalTaxes', 'TotalFees', 'HostServiceFee', 'HostPayout', 'TotalPaid', 'TotalRefunded', 'BalanceDue', 'FullyPaid', 'Commission', 'OwnerRevenue', 'NetIncome'];      // the fields that say how somebody is reached, and the ones that say what a booking came to
const together = require('../together'), given = require('../given');
const Sx = require('../say');
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const born = require('../born'), { made, sign } = require('../memory');
const { onList, onLists } = require('../listed');      // what is said of an entity and of an intent, by the entities that say it
const standing = require('./3900264.bookings'), onMench = require('../entities');                // where a booking stands and how a listing is built, by what Mench says of a PMS's words
const theirWords = require('../theirwords'), { means } = theirWords;
const spaces = require('../spaces');                      // which entities are spaces
const sitekey = require('../sitekey');                    // the plain form of a phone number
const { joined } = require('./3900242');                 // which of the things that are tied belong together
const zones = require('../zones');                        // what day it is where a home stands
const M = require('./3900164.pmsmodel'), fromList = require('./3900164.named'), Several = require('./3900164.several');
const WHY = require('../named')(require('./7748583').births('MultiCalendarBlocks'));      // why a night is closed, as the link of a block names it
const RT = require('./3900252.ratings'), SE = require('./3900252.sentiment'), ranges = require('./3904641');
const { namesIn } = require('./7691979.checkout');        // what a listing's Cleaning Task Group names: its space, then whoever cleans it
const { tokenize } = require('../engine/mench');         // which words of a text are references
const BILL = require('./5733853.billing');                          // what a stay earns, for Genie Billing                             // the windows, the score filter and the patterns of Ratings
const N = x => Number(x) || 0;
const { INCLUDE, REMOVAL, REPLY, LISTED_INTENT: LISTED, EMAIL, PHONE } = require('../ids');
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const OPAQUE = /^S[0-9a-f]{14}$/;                            // an object an import made: its handle says nothing of it
const breathe = () => new Promise(r => setImmediate(r));
const interactionOf = x => ({ type: x.t, entity_in: x.a, entity_out: x.b, num: x.n, value: x.v, replaces: x.d });
const slices = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; };
const low = s => String(s || '').toLowerCase();
// where a listing's license stands, as the score counts it: only a license that holds is one, valid or expiring soon (never an expired one, nor one the city does not take)
const licenseCounts = state => state === 'ok' || state === 'soon' ? 'licensed' : state === 'none' ? 'missing' : state;
const num = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : null; };
const day = v => /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '';
const yes = v => v === undefined || v === '' ? null : /^(yes|true|1)$/i.test(String(v));
const digits = s => String(s || '').replace(/\D/g, '');
const words = s => low(s).normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').split(/\s+/).filter(Boolean);      // (accents, and the marks nobody sees that come with a name copied from elsewhere, are no part of a word)

const PEOPLE = ['Guests', 'TeamUsers', 'HomeOwners'], KINDS$ = [...PEOPLE, 'Landlords', 'LicenseHolders'];      // KINDS$: the kinds People has a tab for. The last two no connection brings in: a member adds them (apps/5699101.leads.js)
// what a guest ticks beside the scores of a review: what pleased them, and what did not
const TICKED = { ReviewLiked: 1, ReviewDisliked: -1 };
// what each app reads of each kind, by the keys the model gives its fields and choices (apps/3900164.pmsmodel.js)
const SECTIONS = {
  listings: { kinds: ['Listings'], choices: ['ListingTags', 'ListingType', 'Channels', 'PropertyType', 'RoomType'],      // (the room type: whether a channel that takes only some of them takes the listing)
    fields: ['Nickname', 'Title', 'Picture', 'Address', 'Street', 'City', 'State', 'Country', 'Bedrooms', 'Bathrooms', 'Accommodates', 'Active', 'Listed', 'BasePrice', 'Currency', 'AirbnbLink', 'BookingLink', 'VrboLink', 'CreatedAt', 'ChannelStatus',
      'Timezone', 'LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration', 'CityLicenseState', 'CityLicenseUntil', 'CityLicenseHolder', 'CalendarBlocks', 'BlockedFrom', 'BlockedTo', 'BlockedReservation', 'BlockedListing', 'BlockedBecause', 'DeletedAt'] },      // the clock it goes by; licensing; the nights its calendar is blocked; and when its PMS was found to have deleted it
  people: { kinds: PEOPLE, choices: [], fields: ['FullName', 'Email', 'Phone', 'Picture', 'City', 'Country', 'Company', 'JobTitle', 'BusinessName', 'DeletedAt'] },
  bookings: { kinds: ['Reservations'], choices: ['ReservationStatus', 'Channels'],
    fields: ['ConfirmationCode', 'GuestName', 'CheckInDate', 'CheckOutDate', 'Nights', 'GuestsCount', 'Subtotal', 'TotalTaxes', 'AccommodationFare', 'CleaningFare', 'TotalPaid', 'HostPayout', 'OwnerRevenue', 'Currency', 'BookedAt', 'ConfirmedAt', 'CanceledAt', 'HostServiceFee', 'TotalRefunded', 'Source', 'DeletedAt'] },
  // what came into the accounts members connected: for whoever made the connection, or runs a space it is shared with, alone (takings)
  transactions: { kinds: ['PMSTransactions'], choices: [], fields: ['TransactionDate', 'TransactionAmount', 'TransactionText', 'TransactionDetails', 'TransactionAccount', 'TransactionCategory', 'TransactionTags', 'TransactionReservation', 'TransactionProperty', 'TransactionPayer', 'TransactionID', 'Currency', 'DeletedAt'] }
};
// What a PMS's word for a listing's connection to a booking site says: live, not live, or a state between (waiting, in
// review) that needs a look. No word at all is live: the PMS says nothing against it.
const pmsSays = word => { const w = String(word || '').trim(); return !w || means('live', w, true) ? 'live' : means('off', w) ? 'off' : 'attention'; };
// What a guest still has to pay the host, or 0. A PMS calls a reservation unpaid until its channel has paid the host, though the guest has paid the channel long ago: only the guests of the channels of `direct` (by the key apps/3900264.bookings.js
// knows each by) pay the host themselves
const owesOf = (b, f, direct) => { const due = num(f.BalanceDue); return !direct.has(standing.siteOf(b.ch)) || yes(f.FullyPaid) || !(due > 0) ? 0 : Math.round(due * 100) / 100; };
// what a stay costs: before taxes and with them, from what the PMS says, or what was paid when it says nothing else
const totalOf = f => {
  const sub = num(f.Subtotal), tax = num(f.TotalTaxes) || 0, fare = num(f.AccommodationFare), clean = num(f.CleaningFare) || 0;
  return sub !== null ? sub + tax : fare !== null ? fare + clean + tax : num(f.TotalPaid);
};

/* Genie AI (apps/7704294.js): what Genie is told about a property and a stay, to answer a guest by. Three tiers, by who the guest
   is:
     anyone            what a listing says of itself to whoever finds it: its type, its size, its times, its rules, what it offers;
                       and of a stay the dates they asked about
     a confirmed guest their own booking (its guests, what they paid and owe) and, until the stay is over, the address, and who
                       is in their unit the night before and the night after: what an early check-in and a late check-out hang on
     near the stay     what lets someone in (the check-in instructions, a key code): only for a confirmed stay, from a few
                       days before it starts until it ends
   Which field stands in which is Mench's to say: each is placed under the entity that says who may be told (the choices of @GenieMayTell), in its order, and what
   stands under none of them is told to nobody: cleaning notes, what the host is paid, a listing's notes. What both a listing and a booking hold is told of the booking.
   Where a home is, and what lets someone in, is told no earlier than its link under @GenieNeverTellsBefore says (GENIE_BEFORE), wherever somebody placed it. A guest who asked, holds dates or has yet to pay has no
   confirmed booking, and so has one whose status this does not know. Of a booking whose site took the guest's money itself (apps/3900264.bookings.js, paidThere) no
   amount is told: what a PMS holds of it, and calls unpaid, is between the site and the host. */
const GENIE_AT = require('./7704294.menus').GenieMayTell, GENIE_TIERS = ['anyone', 'confirmed', 'near'];
const GENIE_BEFORE = 'GenieNeverTellsBefore';                // the list of what is told no earlier than its link says: a field stands under it, and the link names one of the choices
const GENIE_MONEY = new Set(['Currency', 'AccommodationFare', 'CleaningFare', 'Subtotal', 'TotalTaxes', 'TotalFees', 'TotalPaid', 'TotalRefunded', 'BalanceDue', 'FullyPaid']);
const GENIE = require('../numbers')({ near: 'DaysBeforeAStayItsKeyIsTold' });
const OF_STAY = { has: k => M.keysOf('Reservations').includes(k) }, OF_PLACE = { has: k => !OF_STAY.has(k) && M.keysOf('Listings').includes(k) };
// the list as Mench has it, [{ key, tier, name }] in its order: each once, the most open place it stands in, and none more open than it may be. `before`: Map(key → the choice it is told no earlier than)
const genieList = (rows, before = new Map()) => { const at = new Map(); for (const x of rows) { const t = Math.max(GENIE_TIERS.indexOf(x.tier), GENIE_TIERS.indexOf(before.get(x.key) || 'anyone')); if (GENIE_TIERS.includes(x.tier) && (!at.has(x.key) || at.get(x.key).t > t)) at.set(x.key, { ...x, tier: GENIE_TIERS[t], t }); }
  return [...at.values()].sort((a, b) => a.t - b.t).map(({ t, ...x }) => x); };
const geniePhase = (cin, cout, today) => { if (!cin || !cout || !today) return ''; if (cout < today) return 'after'; if (cin <= today) return 'during'; const soon = new Date(Date.parse(today + 'T00:00:00Z') + GENIE.near * 86400000).toISOString().slice(0, 10); return cin <= soon ? 'soon' : 'before'; };
const genieNear = phase => phase === 'soon' || phase === 'during';
// where a booking stands for Genie AI: whether it was confirmed, and where today is in it
const genieStands = (status, cin, cout, today) => { const booked = standing.wasSure(status); return { booked, phase: booked ? geniePhase(day(cin), day(cout), today) : '' }; };
// May a guest whose booking stands so be told what a tier covers? anyone: whoever asks; confirmed: a guest with a confirmed
// booking, until the stay is over; near: the same, from a few days before the stay until it ends. Any other word: nobody.
const genieMay = (tier, { booked = false, phase = '' } = {}) => tier === 'anyone' || (tier === 'confirmed' && booked && !!phase && phase !== 'after') || (tier === 'near' && booked && genieNear(phase));
// what of the list a guest whose booking stands so is told, of the stay (their own booking, once it is over too) or of the place
const genieOf = (list, at, of) => (list || []).filter(x => of.has(x.key) && (genieMay(x.tier, at) || (of === OF_STAY && x.tier === 'confirmed' && at.booked)));
// Which more than the store keeps is read of a booking and of its listing, for a booking that stands so: nothing is read
// that will not be told
const genieReads = (list, at = {}) => { const stay = genieOf(list, at, OF_STAY).map(x => x.key), place = genieOf(list, at, OF_PLACE).map(x => x.key), choice = k => M.choiceOf.has(k);
  return { stay: at.booked ? stay.filter(k => !choice(k)) : [], place: [...place.filter(k => !choice(k)), ...(place.includes('Address') && !place.includes('PostalCode') ? ['PostalCode'] : [])], options: place.filter(choice) }; };
/* What is told, by the tiers above, of a listing (`lf` its values, `lo` its options, `address` where it is, in one line) and
   of a booking (`bf`, `bo`, `guest` its guest's name), on the day `today`. Whatever it is handed, it tells no more than the
   tiers allow. `list`: the fields Mench lists, with who is told each. `also`: what whoever runs the space chose to have told besides (a PMS's custom fields), as
   { place: [{ name, value, tier }], stay: [...] }: each told to whom its tier says. `paid`: { id, name } where the site it was booked on took the guest's money.
   `beside`: who is in the unit around the stay (besideOf).
   { stay: { guest, status, booked, in, out, phase, facts } | null, place: facts | null }, facts as [[what, value, its entity]] */
function genieTold({ list = [], lf = null, lo = {}, bf = null, bo = {}, guest = '', address = '', today = '', also = null, paid = null, beside = null } = {}) {
  const more = (list, at) => (list || []).filter(x => x && GENIE_TIERS.includes(x.tier) && genieMay(x.tier, at) && String(x.name || '').trim() && String(x.value ?? '').trim()).map(x => [String(x.name).replace(/\s+/g, ' ').trim().slice(0, 80), String(x.value).trim().slice(0, 3000), ...byId(x)]);
  const byId = x => (x.id ? [N(x.id)] : []);                    // each with the entity that says it, for a skill that references it (apps/7704294.wants.js)
  // a value, the first option of a choice, or every option of one that takes several
  const said = (key, f, o) => { const spec = M.choiceOf.get(key), all = (((o || {})[key]) || []).map(x => String(x || '').trim()).filter(Boolean); return String((f || {})[key] ?? (spec && spec.many ? all.slice(0, 80).join(', ') : all[0]) ?? '').replace(/\s+\n/g, '\n').trim(); };
  let stay = null;
  if (bf) {
    const status = String(((bo || {}).ReservationStatus || [])[0] || '').trim(), { booked, phase } = genieStands(status, bf.CheckInDate, bf.CheckOutDate, today), name = String(guest || '').trim();
    const on = String(((bo || {}).Channels || [])[0] || '').trim();
    const facts = genieOf(list, { booked, phase }, OF_STAY).filter(x => !paid || !GENIE_MONEY.has(x.key)).map(x => [x.key === 'Channels' ? Sx('SayBookedOn', "Booked on") : x.name || x.key, (x.key === 'GuestName' ? name : x.key === 'Channels' ? on : said(x.key, bf, bo)).slice(0, booked ? 600 : 60), ...byId(x)]).filter(x => x[1]);
    if (paid && booked && on) facts.push([paid.name, on, ...byId(paid)]);
    if (beside && booked && phase && phase !== 'after') facts.push([Sx('SayInTheirUnitTheNightBeforeTheyArrive', "In their unit the night before they arrive"), beside.before], [Sx('SayInTheirUnitTheNightOfTheDayTheyLeave', "In their unit the night of the day they leave"), beside.after]);
    facts.push(...more(also && also.stay, { booked, phase }));
    stay = { guest: name, status: low(status), booked, in: day(bf.CheckInDate), out: day(bf.CheckOutDate), phase, facts };
  }
  let place = null;
  if (lf) {
    const fee = num(lf.ExtraPersonFee) || 0, takes = num(lf.GuestsIncluded) || 0;      // (0 is what a PMS says where nobody filled it in)
    const of = { Address: () => String(address || '').trim().slice(0, 300), GuestsIncluded: () => (fee && takes ? String(takes) : ''),
      ExtraPersonFee: () => (fee ? Sx('SayANightForEachGuestBeyondTheOnesThePriceInclu2ugx', "{} a night, for each {guest} beyond the ones the price includes", [String(lf.ExtraPersonFee).trim(), String(lf.Currency || '').trim()].filter(Boolean).join(' ')) : '') };
    place = genieOf(list, stay || {}, OF_PLACE).map(x => [x.name || x.key, of[x.key] ? of[x.key]() : said(x.key, lf, lo).slice(0, x.tier === 'near' ? 3000 : 1500), ...byId(x)]).filter(x => x[1]);
    place.push(...more(also && also.place, stay || {}));
  }
  return { stay, place };
}
/* Who is in the unit the night before a stay and the night after it, in words: { before, after }. `from`, `to`: the days it begins and ends. `stays`: the other bookings
   that hold nights of the same unit, [{ in, out }]; `loose`: those of its multi-unit that were given no unit yet; `shut`: the nights its calendar is closed, [{ a, z, why }],
   the first and the last; `multi`: the stay itself has no unit yet. What is not known is said to be not known: no early check-in is promised on a guess */
function besideOf({ from, to, stays = [], loose = [], shut = [], multi = false }) {
  if (!from || !to) return null;
  const holds = (list, night) => list.some(s => s.in && s.out && s.in <= night && s.out > night), closed = night => shut.filter(b => (!b.a || b.a <= night) && (!b.z || b.z >= night)).map(b => b.why);
  const who = night => { const why = closed(night);
    return holds(stays, night) || why.includes('linked') || why.includes('owner') ? Sx('SaySomebodyElse69zm', "somebody else") : multi || holds(loose, night) ? Sx('SayNotKnownYetTheirUnitIsStillToBeDecided97mo', "not known yet: their unit is still to be decided") : why.length ? Sx('SayNotKnownTheCalendarIsClosedThatNightAndAPers2459', "not known: the {calendar} is closed that night, and a person has to look") : Sx('SayNobody0pgj', "nobody"); };
  return { before: who(new Date(Date.parse(from + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10)), after: who(to) };
}

// The connections a member speaks for, among those they read: the ones they made, and the ones shared with a space they run (`how`: spaces.js, of). For one thing alone (`action`, a key action, or several, one of which will do), those of a space they are in as well, where they were given it
const theirs = (conns, how, me = null, action = '') => conns.filter(c => c.own || how.boss || (c.spaces || []).some(w => [].concat(action).some(a => inside(me, a, how, w))));
// ...and the companies whose bill they see (apps/5733853.js): each they run, and those a connection of theirs imports for. Whoever only works in one is not told what it owes
const billed = (conns, how, me) => new Set(conns.filter(c => c.own || how.boss || inside(me, 'MayPayGenieBill', how, c.company)).map(c => N(c.company)).filter(Boolean));      // (or was given that, in a space they are in: rights.js)

// When a channel is quiet, a rating asks for a reset and a license ends soon is said by rules on Mench (apps/7949897.js); these are the numbers they go by, for the sentences that name one
const warns = require('./7949897'), onChannel = warns.of('ListingChannels'), WARNS = { get quiet() { return onChannel.from('quiet'); }, get soon() { return onChannel.from('fewer'); }, get reset() { return onChannel.from('reset'); }, get license() { return warns.of('Licenses').from('renew'); } };
const KNOWN = require('../numbers')({ after: 'DaysAGuestIsKnownAfterTheirStay' }), sameNumber = (theirs, phone) => { const p = sitekey.phone(String(theirs || '').replace(/^00/, '+')); return !!p && p === phone; };      // (a guest's number as their PMS has it, with or without its marks)
const COUNTS = require('../numbers')({ rolling: 'ReviewsInARollingRating', told: 'ReviewsReadBeforeACall', kept: ['HoursListingsStayInMemory', 3600000], cells: 'FieldsChangedAtOnce', tasks: 'TasksMadeAtOnce', offered: 'ChoicesOfAConnection', lanes: 'HomesInACalendar' });
const ROWS = require('../numbers')({ tags: 'SpacesNamedInARow', people: 'PeopleOnAPage', reservations: 'ReservationsOnAPage', reviews: 'ReviewsOnAPage' });
module.exports = ({ q, pool, engine, readable, Say, Refuse, nearby = async () => [], tasks = null, newSpace = null, mates = async () => [], won = async () => [], tied = async () => new Map(), licensing = null, listingPages = null, cleaned = null, log = () => {} }) => {
  const stores = new Map();                                  // by the connections read: what they brought in, opened

  /* ---------- who reads what ---------- */
  // The connections a member reads: what these apps show. (There was a space a member was in, which narrowed it to that
  // space's connections; A connection belongs to the spaces it is shared with, and apps read them all.)
  const readerOf = me => made('the connections ' + me.id + ' reads what was brought in by', async () => {
    const conns = await readable(me), keepers = [...new Set(conns.flatMap(c => [N(c.id), ...(c.kin || []).map(N)]).filter(Boolean))].sort((a, b) => a - b);
    return { conns, keepers, key: keepers.join(','), names: new Map(conns.map(c => [N(c.id), { handle: c.handle, name: c.name, app: c.app ? c.app.name : '' }])) };
  }, { of: [me.id] });
  function storeOf(r) {
    const now = Date.now();
    for (const [k, s] of stores) if (now - s.used > COUNTS.kept && !s.loading.size) stores.delete(k);
    let st = stores.get(r.key);
    if (!st) {
      st = { key: r.key, keepers: r.keepers, own: new Set(r.keepers), last: 0, sign: null, used: now, objs: new Map(), lost: new Set(), handles: new Map(), loaded: new Set(), loading: new Map(), queue: [], busy: false, progress: {}, turn: Promise.resolve() };
      stores.set(r.key, st);
      if (stores.size > 6) { const old = [...stores.values()].filter(s => s !== st && !s.loading.size).sort((a, b) => a.used - b.used)[0]; if (old) stores.delete(old.key); }
    }
    st.used = now;
    return st;
  }
  const serial = (st, work) => { const p = st.turn.then(work, work); st.turn = p.catch(() => {}); return p; };      // one read of Mench at a time on a store
  // Why Listings was slow to open. They are, and the 602 of them are read in a tenth of a second. But a store reads one
  // part at a time, and the parts stood in the order they were asked for: the left menu's numbers ask for the people
  // (25,000) and the bookings (27,000) at the same moment a page opens, so the listings waited seconds behind them while
  // the page said it was opening. Three things, then:
  // - the small part is read first: of the parts waiting, listings before people before bookings (FIRST);
  // - a store is kept for hours, not twenty minutes (COUNTS.kept): what a connection writes meanwhile is caught up as before;
  // - warm(): the server reads an administrator's store soon after it starts, before anyone opens the app, since every
  //   start empties what was in memory.
  const FIRST = ['listings', 'people', 'bookings', 'transactions'];
  function pump(st) {
    if (st.busy || !st.queue.length) return;
    st.queue.sort((a, b) => FIRST.indexOf(a.name) - FIRST.indexOf(b.name));
    const next = st.queue.shift(); st.busy = true;
    serial(st, () => load(st, next.name)).then(next.done, next.fail).finally(() => { st.busy = false; st.loading.delete(next.name); pump(st); });
  }
  // The parts these apps need, read: true once they are, false when they are still being read after `wait` milliseconds
  async function ensure(st, names, wait = 1500) {
    if (!st.loading.size) await serial(st, () => catchUp(st));
    const todo = names.filter(n => !st.loaded.has(n));
    if (!todo.length) return true;
    for (const n of todo) if (!st.loading.has(n)) { const p = new Promise((done, fail) => st.queue.push({ name: n, done, fail })); p.catch(() => {}); st.loading.set(n, p); }
    pump(st);
    const all = Promise.all(todo.map(n => st.loading.get(n)));
    let t = /** @type {any} */ (null); return Promise.race([all.then(() => true), new Promise(r => { t = setTimeout(() => r(false), wait); })]).finally(() => clearTimeout(t));      // (nothing waits on for the clock once it has come: a test would go on for as long)
  }
  const progressOf = st => Object.fromEntries(Object.entries(st.progress).filter(([k]) => !st.loaded.has(k)).map(([k, p]) => [k, { done: p.done, total: p.total }]));

  /* ---------- reading Mench ---------- */
  // the options of the choices these apps read (a tag, a channel, a status): option entity → { choice, name }
  const optionsOf = E => made('every option of the choices a connection fills', async () => {
    const choices = new Map([...new Set([...Object.values(SECTIONS).flatMap(s => s.choices), ...Object.keys(TICKED)])].map(k => [N(E.choice.get(k)), k]).filter(x => x[0]));
    const m = new Map();
    if (choices.size) for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...choices.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, u.name'))
      if (!m.has(N(r.entity_out))) m.set(N(r.entity_out), { choice: choices.get(N(r.entity_in)), name: String(r.name || '').replace(/\s+/g, ' ').trim() });
    return m;
  });
  async function channelKeys(st) { const all = [...await optionsOf(await engine.ids())].filter(([, x]) => x.choice === 'Channels'); await standing.readSites(q, all.map(([id]) => id)); return new Map(all.map(([id, x]) => [id, { key: standing.siteOf(x.name), name: x.name }])); }
  // These objects read afresh into the store, for what `spec` says: each one's kind and the connections that placed it
  // under it, its options, what it is tied to, and its values. One no longer of these kinds leaves the store.
  async function readObjects(st, ids, spec, progress = null) {
    const E = await engine.ids();
    const kindIds = new Map(spec.kinds.map(k => [N(E.kind.get(k)), k]).filter(x => x[0])), fieldIds = new Map(spec.fields.map(k => [N(E.field.get(k)), k]).filter(x => x[0]));
    const opts = await optionsOf(E), keep = st.keepers;
    let work = 0;
    for (const part of slices(ids, 2000)) {
      const recs = new Map();
      for (const r of await mench.links(q, { entity_out: part, entity_in: [...kindIds.keys()], entity_creator: keep, entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator', 'l.id')) {
        const id = N(r.entity_out);
        let o = recs.get(id);
        if (!o) { o = { id, handle: '', kind: kindIds.get(N(r.entity_in)), by: N(r.creator), keepers: new Set(), f: {}, m: {}, o: {}, rel: [] }; recs.set(id, o); }
        o.keepers.add(N(r.creator));
      }
      for (const id of part) if (!recs.has(id)) st.objs.delete(id);
      if (!recs.size) { if (progress) progress.done += part.length; continue; }
      const got = [...recs.keys()];
      for (const u of await mench.entities(q, { id: got }, 'id, handle')) { recs.get(N(u.id)).handle = u.handle; st.handles.set(N(u.id), u.handle); }
      // links without a value: an option it has, or another object it is tied to (a booking to its listing and guest, a unit to its multi-unit, a listing to its owners)
      const from = new Map(), bare = await mench.links(q, { entity_out: got, entity_creator: keep, entity_type: INCLUDE, value: mench.NONE, entity_in: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator', 'l.id');
      const unknown = [...new Set(bare.map(l => N(l.entity_in)).filter(a => !opts.has(a) && !E.lists.fieldOf(a) && !st.own.has(a) && !st.handles.has(a)))];
      for (const s of slices(unknown, 5000)) for (const u of await mench.entities(q, { id: s }, 'id, handle')) st.handles.set(N(u.id), u.handle);
      for (const l of bare) {
        const a = N(l.entity_in), o = recs.get(N(l.entity_out)), opt = opts.get(a), key = fieldIds.get(E.lists.fieldOf(a));
        if (key) { const at = o.id + ':' + key, by = N(l.creator), had = from.get(at); if (had === by && o.f[key]) o.f[key] += ', ' + E.lists.word(a); else if (had !== o.by || by === o.by) { o.f[key] = E.lists.word(a); from.set(at, by); } }      // one of a list, by its letters (CAD): said as a value is
        else if (opt) { if (spec.choices.includes(opt.choice) && opt.name) { const list = o.o[opt.choice] || (o.o[opt.choice] = []); if (!list.includes(opt.name)) list.push(opt.name); } }
        else if (OPAQUE.test(st.handles.get(a) || '') && !o.rel.includes(a)) o.rel.push(a);
      }
      // values: the newest of each field, and what the connection that placed it wrote over another's (a PMS over a pricing tool)
      // (`m`: of a field that holds several things, such as the blocks of a calendar, each by itself and its number: 3900164.several.js)
      if (fieldIds.size) for (const l of Several.gather(E.several || new Map(), await mench.links(q, { entity_out: got, entity_in: [...fieldIds.keys()], entity_creator: keep, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value', 'l.id DESC'))) {
        const o = recs.get(N(l.entity_out)), key = fieldIds.get(N(l.entity_in)), by = N(l.creator);
        if (!o || !key || l.value === null || l.value === '') continue;
        const at = o.id + ':' + key, had = from.get(at);
        if (had !== undefined && (had === o.by || by !== o.by)) continue;
        const text = String(l.value);
        o.f[key] = text; o.m[key] = l.each; from.set(at, by);
        if (++work % 1500 === 0) await breathe();
      }
      // What its PMS has deleted stays on Mench with all it held. A booking is then in no list, calendar or count; a listing
      // or a person keeps its name for what is told of them, and is in no list of what there is now (`gone`; Listings shows its
      // deleted ones when asked for them)
      for (const o of recs.values()) { o.gone = !!o.f.DeletedAt; if (o.gone && o.kind === 'Reservations') { st.objs.delete(o.id); st.lost.add(o.id); } else { st.lost.delete(o.id); st.objs.set(o.id, o); } }
      if (progress) progress.done += part.length;
      await breathe();
    }
  }
  async function load(st, name) {
    if (st.loaded.has(name)) return;
    const spec = SECTIONS[name], E = await engine.ids(), t0 = Date.now();
    if (!E.ready) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!st.last) st.last = N((await mench.interactions(q, {}, 'coalesce(max(id), 0) AS id'))[0].id);
    const kindIds = spec.kinds.map(k => N(E.kind.get(k))).filter(Boolean);
    const ids = kindIds.length && st.keepers.length ? (await mench.links(q, { entity_in: kindIds, entity_creator: st.keepers, entity_type: INCLUDE, num: mench.SOME, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)) : [];
    st.progress[name] = { done: 0, total: ids.length };
    await readObjects(st, ids, spec, st.progress[name]);
    st.loaded.add(name);
    log('[portfolio] ' + name + ' read for ' + st.keepers.length + ' connections: ' + ids.length + ' objects in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  }
  // What the connections wrote since the store was last brought up to date: each object of a part already read that an
  // interaction touched (a value, an option, a tie, its place under its kind, or one of these links removed) is read again
  async function catchUp(st) {
    if (!st.loaded.size) return; const now = await sign('what the connections ' + st.key + ' write', st.keepers); if (now === st.sign) return;
    st.sign = now;
    const rows = await mench.interactions(q, { entity_creator: st.keepers, id: { over: st.last } }, 'id, entity_in, entity_out, replaces', 'id', 20001);
    if (!rows.length) return;
    if (rows.length > 20000) { st.objs.clear(); st.loaded.clear(); st.progress = {}; st.last = 0; log('[portfolio] a store of ' + st.keepers.length + ' connections is read afresh: over 20,000 interactions since'); return; }
    st.last = N(rows[rows.length - 1].id);
    const E = await engine.ids(), spec = { kinds: [], fields: [], choices: [] };
    for (const name of st.loaded) for (const k of Object.keys(spec)) spec[k] = [...new Set([...spec[k], ...SECTIONS[name][k]])];
    const kinds = new Set(spec.kinds.map(k => N(E.kind.get(k))).filter(Boolean)), replaced = rows.filter(r => r.replaces).map(r => N(r.replaces));
    const back = replaced.length ? await mench.interactions(q, { id: replaced, entity_out: mench.SOME }, 'entity_in, entity_out') : [];
    const touched = new Set();
    for (const r of [...rows, ...back]) { const o = N(r.entity_out); if (o && (st.objs.has(o) || kinds.has(N(r.entity_in)))) touched.add(o); }
    if (!touched.size) return;
    await readObjects(st, [...touched], spec);
  }

  /* ---------- Genie ---------- */
  const genieId = async () => N(await born.idOf(q, 'GenieActivated').catch(() => 0));
  // The links these entities hold to what the connections brought in, where it `fits`, the oldest first: [{ id, of, o, by, at, value }]. A link
  // counts when the member who wrote it reads one of the connections that keep the object, and of those that keep what holds it, where that was brought in too;
  // one a connection of the store wrote is that connection's word on what it brought in itself. `says`: those with one of these values, between two of these entities, or (`out`) from one of them to any other
  async function linksOn(st, entities, fits, says = null, out$ = false) {
    const want = entities.map(N).filter(Boolean), can = new Map(st.keepers.map(k => [N(k), new Set([N(k)])])), out = [];
    for (const r of want.length ? await q(`SELECT l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value, c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND ${says ? (out$ ? 'l.entity_out IS NOT NULL' : 'l.entity_out = ANY($1::bigint[])') + ' AND l.value = ANY($3::text[])' : 'l.entity_out IS NOT NULL'} AND ${LIVE('l')} ORDER BY l.id`, [want, INCLUDE, ...(says ? [says] : [])]) : []) {
      const o = st.objs.get(N(r.entity_out)), of = st.objs.get(N(r.entity_in)), by = N(r.creator); if (!o || !fits(o)) continue;
      if (!can.has(by)) can.set(by, new Set((await readerOf({ id: by })).keepers));
      if ([o, of].every(x => !x || [...x.keepers].some(k => can.get(by).has(k)))) out.push({ id: N(r.id), of: N(r.entity_in), o, by, at: r.time, num: r.num, value: r.value });
    }
    return out;
  }
  /* What ties two listings of this store, besides one being a unit of the other, the oldest first: [{ id, kind, a, b, by }]. Each is an Include link from one
     listing to the other, whose value says what ties them: an entity of the list @ListingLinks, by its number, so that one type of link holds every kind.
     `kinds`: which, by the handles those entities were born with. A connection writes what its app says (apps/3900164.pmsimport.js, tie), a member what
     they map (apps/3900242.js). What a connection said that another took the place of (`r`: the ones there are) is said no more */
  async function joinsOf(r, st, kinds) {
    const named = new Map(); for (const k of kinds) { const id = N(await born.idOf(q, k).catch(() => 0)); if (id) named.set('@' + id, k); }
    const at = o => o.kind === 'Listings', links = named.size ? await linksOn(st, [...st.objs.values()].filter(at).map(o => o.id), at, [...named.keys()]) : [];
    return links.filter(l => r.names.has(l.by) || !st.own.has(l.by)).map(l => ({ id: l.id, kind: named.get(l.value), a: l.of, b: l.o.id, by: l.by }));
  }
  // Which listings are one home, listed more than once, as members say in Mappings: a function from a listing to the one that stands for all it is one with. A
  // multi-unit is no home of its own, so what ties one says nothing of its units here
  const homesOf = async (r, st) => joined((await joinsOf(r, st, ['SameRentalUnit'])).filter(l => [l.a, l.b].every(id => kindOfListing(st.objs.get(id)) !== 'multi')));
  // what one entity is placed over: its id → { links, by, at }, by whom and when it first was
  async function placedOver(st, entity, fits) {
    const out = new Map();
    for (const l of await linksOn(st, [entity], fits)) { const had = out.get(l.o.id); if (had) had.links.push(l.id); else out.set(l.o.id, { links: [l.id], by: l.by, at: l.at }); }
    return out;
  }
  // Every listing of this store Genie is on for (on for none its PMS has deleted; one that comes back is on again)
  const standingListing = o => o.kind === 'Listings' && !o.gone, genieOf = async st => placedOver(st, await genieId(), standingListing);
  /* Genie for people: "allow team entities, homeowners to be set as active or inactive on Genie. This indicates which of
     these stakeholders are going to be enrolled and using Genie ... All the guests would be enrolled automatically since they
     are a stakeholder. Others need to be selected one by one or through a mass selector." A person is on when a link from
     @GeniePersonActivated is placed over them by a member who reads them, the same rule as a listing's; a guest of a Genie listing
     is on without one. Turning it off is confirmed in a second step. */
  const ENROLLED = ['TeamUsers', 'HomeOwners'];
  const entityGenieId = async () => N(await born.idOf(q, 'GenieUserActivated').catch(() => 0));
  const peopleOn = async st => placedOver(st, await entityGenieId(), o => ENROLLED.includes(o.kind));
  // Where a person stands with Genie: 'on' or 'off'; a guest follows the listings they booked: 'auto' while Genie is on for
  // one of them, 'away' while it is on for none, so turning a listing off takes its guests with it. `tied`: tiedTo()
  const genieSays = (o, on, tied) => o.kind === 'Guests' ? (tied.has(o.id) ? 'auto' : 'away') : on.has(o.id) ? 'on' : 'off';
  // whoever booked a listing Genie is on for, or owns one, by id
  async function tiedTo(st) {
    const live = liveOf(st, await genieOf(st)), tied = new Set();
    for (const o of st.objs.values()) if (o.kind === 'Reservations' ? o.rel.some(live) : o.kind === 'Listings' && live(o.id)) for (const id of o.rel) tied.add(id);
    return tied;
  }
  // the connections that brought a person in, by their handles (an earlier connection to the same account counts for the one that took it over)
  const handlesOf = (r, o) => { const out = new Set(); for (const k of o.keepers) { const c = r.names.get(k) || (() => { const x = r.conns.find(c => (c.kin || []).map(N).includes(k)); return x ? r.names.get(N(x.id)) : null; })(); if (c) out.add(c.handle); } return [...out]; };
  // each person's listings and reservations: the listings they own, the ones they stayed at, their bookings
  function personTies(st) {
    const ls = new Map(), add = (who, l, how) => { let m = ls.get(who); if (!m) ls.set(who, m = new Map()); if (!m.has(l)) m.set(l, how); };
    for (const o of st.objs.values()) {
      if (o.kind === 'Listings') { for (const id of o.rel) { const x = st.objs.get(id); if (x && PEOPLE.includes(x.kind)) add(id, o.id, 'owns'); } }
      else if (o.kind === 'Reservations') { const l = o.rel.find(id => (st.objs.get(id) || {}).kind === 'Listings'); if (l) for (const id of o.rel) { const x = st.objs.get(id); if (x && PEOPLE.includes(x.kind)) add(id, l, 'stayed'); } }
    }
    return ls;
  }
  const tagsOf = (st, lists) => { const t = new Map(); for (const id of lists) for (const g of (st.objs.get(id) || { o: {} }).o.ListingTags || []) t.set(low(g), g); return [...t.values()].sort((a, b) => a.localeCompare(b)); };
  // Genie first: "the first step is for Genie to activate listings. Then, for those related listings, you would
  // generate all these other statistics." Ratings, Reservations and People count and show only what belongs to a
  // listing Genie is on for: itself, or the multi-unit it is a unit of.
  const liveOf = (st, on) => id => { if ((st.objs.get(id) || {}).gone) return false; if (on.has(id)) return true; const x = st.objs.get(id), p = x && x.kind === 'Listings' ? parentOf(st, x) : null; return !!(p && on.has(p.id)); };
  // Every listing Genie is on for, by id, a unit of an activated multi-unit included: the properties Messages lists
  // conversations about. null while the listings are still being read
  async function genieLive(me, wait = 8000) {
    const { st } = await begin(me);
    if (!st) return new Set();
    if (!(await ensure(st, ['listings'], wait))) return null;
    return made('the listings Genie is on for, of the connections ' + st.key, async () => {
      const live = liveOf(st, await genieOf(st)), ids = new Set();
      for (const o of st.objs.values()) if (o.kind === 'Listings' && live(o.id)) ids.add(o.id);
      return ids;
    }, { of: [await genieId(), ...st.keepers] });
  }
  /* What a checkout cleaning needs, read from what a member's connections brought in (apps/7691979.checkout.js): every listing whose
     PMS custom field Cleaning Task Template holds a value, with that value, its Cleaning Task Group and its Instructions
     Checkin and Instructions Cleaner; and the reservations of those listings that touch the days asked for (from the day
     before `from`, so an extension across `from` is seen, to `to`), cancelled ones included, each with its guest, its
     days, its status and the time the guest said they will leave. Values read are those the connections that keep the
     listing wrote. null while the store is still being read. */
  const CLEAN_FIELDS = { template: 'CustomFieldCleaningTaskTemplate', group: 'CustomFieldCleaningTaskGroup', checkin: 'CustomFieldInstructionsCheckin', cleaner: 'CustomFieldInstructionsCleaner' };
  // and what an inspection of it needs (apps/7691979.follows.js)
  const LOOK_FIELDS = { look: 'CustomFieldInspectionTaskTemplate', lookers: 'CustomFieldInspectionTaskGroup', looker: 'CustomFieldInstructionsInspector', looks: 'CustomFieldInstructionsInspectorChecklist', minutes: 'CustomFieldInspectionBudgetMinutes' }, EVERY_FIELD = { ...CLEAN_FIELDS, ...LOOK_FIELDS };
  // the cleaning fields of every listing of a store, by listing id: what the connections that keep it wrote. `some`: these fields alone
  async function cleanValues(st, some = Object.keys(CLEAN_FIELDS)) {
    const ids = await born.idsOf(q, some.map(k => EVERY_FIELD[k])).catch(() => ({}));
    const byField = new Map(some.map(k => [N(ids[low(EVERY_FIELD[k])]), k]).filter(x => x[0]));
    const values = new Map();
    if (byField.size) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: [...byField.keys()], entity_creator: st.keepers, value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id DESC')) {
      const o = st.objs.get(N(l.entity_out)); if (!o || o.kind !== 'Listings') continue;
      const v = values.get(o.id) || {}, k = byField.get(N(l.entity_in));
      if (v[k] === undefined) v[k] = String(l.value).trim();
      values.set(o.id, v);
    }
    return values;
  }
  /* What the custom fields of a listing name: every #intent and @entity written in the value of any of them, whatever the field is called, each once, as it is written there, in the order of the fields. A unit has what
     its multi-unit says in a field it leaves empty itself. A number is no name: "#201" is a door, and "#7205" may be its code. Answers a function: a listing → ['#CleanTheHome', '@TheCleaners'] */
  async function namedIn(st) {
    const list = N((await engine.ids()).kind.get('ListingCustomFields')), of = new Map(); if (!list) return () => [];
    const fields = [...new Set((await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_creator: st.keepers, alone: true }, 'l.entity_out', 'l.id')).map(l => N(l.entity_out)))];
    for (const l of fields.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: fields, entity_creator: st.keepers, alone: true, if: `trim(l.value) <> ''` }, `l.entity_in, l.entity_out, CASE WHEN l.value ~ '[#@]' THEN l.value ELSE '' END AS value`, 'l.id DESC') : []) {
      const at = N(l.entity_out) + ':' + N(l.entity_in); if (!of.has(at)) of.set(at, tokenize(l.value).flatMap(x => x.segs).filter(s => s.ref && !/^\d+$/.test(s.name)).map(s => s.sign + s.name));
    }
    return o => { const p = parentOf(st, o), seen = new Set(); return fields.flatMap(f => of.get(o.id + ':' + f) || (p && of.get(p.id + ':' + f)) || []).filter(x => !seen.has(low(x)) && seen.add(low(x))); };
  }
  // a listing's cleaning fields, a unit taking what its multi-unit says where it says nothing itself (a template set
  // on a multi-unit is for all its rooms)
  const cleanOf = (st, values, o) => { const own = values.get(o.id) || {}, p = parentOf(st, o), up = p ? values.get(p.id) || {} : {};
    const v = {}; for (const k of Object.keys(EVERY_FIELD)) v[k] = own[k] || up[k] || ''; v.from = own.template ? 'own' : up.template ? 'multi-unit' : ''; return v; };
  /* The homes a teammate cleans: those whose Cleaning Task Group names them after its space, and, where it names nobody, a space they are placed in. Of the ones Genie
     is on for, a room and not its house. Whoever runs a space cleans none of its homes by being there. Answers a function: a teammate (teamOf) → their listings */
  async function homesTheyClean(st) {
    const values = await cleanValues(st, ['group']), live = liveOf(st, await genieOf(st)), all = [...st.objs.values()].filter(o => o.kind === 'Listings'), over = new Set(all.map(o => (parentOf(st, o) || {}).id)), of = new Map(), named = new Map();
    const put = (map, key, o) => map.set(key, [...(map.get(key) || []), o]);
    for (const o of all) { const [space, ...who] = live(o.id) && !over.has(o.id) ? namesIn(cleanOf(st, values, o).group).map(low) : [];
      if (who.length) for (const h of new Set(who)) put(named, h, o); else if (space) put(of, space, o); }
    return m => [...(named.get(low(m.handle)) || []), ...m.places.filter(x => x.role !== 'admin').flatMap(x => of.get(low(x.handle)) || [])];
  }
  // Every listing Genie is on for, with its cleaning fields. null while read
  async function cleaningSetup(me, wait = 60000) {
    const { st } = await begin(me);
    if (!st) return { listings: [] };
    if (!(await ensure(st, ['listings'], wait))) return null;
    const values = await cleanValues(st), live = liveOf(st, await genieOf(st)), parents = new Set();
    for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) parents.add(p.id); }
    const out = [];
    for (const o of st.objs.values()) {
      if (o.kind !== 'Listings' || !live(o.id)) continue;
      const v = cleanOf(st, values, o), p = parentOf(st, o);
      out.push({ handle: o.handle, title: titleOf(o) || o.handle, multi: parents.has(o.id), parent: p ? titleOf(p) || p.handle : '', template: v.template, group: v.group, from: v.from, checkin: !!v.checkin, cleaner: !!v.cleaner });
    }
    return { listings: out.sort((a, b) => (a.parent || a.title).localeCompare(b.parent || b.title) || (a.multi ? -1 : b.multi ? 1 : 0) || a.title.localeCompare(b.title)) };
  }
  // For the tasks that follow a stay (apps/7691979.checkout.js, 7691979.follows.js): the listings that name a Cleaning Task Template, each with what it says to a cleaner and to an inspector, and their stays. `spaces(id)`: those a listing is shared with. `all`: the listings that name none too
  // `also`: reservations told of wherever they stand, with the listing they are at now (0: none with a template). One its PMS has deleted is `gone`,
  // and one these connections do not hold is left out. `now`: what the connections wrote until this moment is read first
  // The newest value of some fields the store does not keep, of these objects alone: Map(id → { field: value })
  async function fieldsOf(st, ids, keys) {
    const E = await engine.ids(), at = new Map(keys.map(k => [N(E.field.get(k)), k]).filter(x => x[0])), out = new Map(ids.map(id => [id, {}])); if (!ids.length || !at.size) return out;
    for (const l of await fromList.said(q, E.lists, [...at.keys()], { entity_out: ids, entity_creator: st.keepers })) { const f = out.get(l.obj), k = at.get(l.field); if (!(k in f)) f[k] = String(l.value || ''); }
    return out;
  }
  async function checkouts(me, { from, to, wait = 60000, all = false, also = [], now = false } = {}) {
    const { r, st } = await begin(me);
    if (!st) return { listings: [], bookings: [], title: () => '', home: id => id, zone: () => '', spaces: () => [] };
    if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const E = await engine.ids(), values = await cleanValues(st, Object.keys(EVERY_FIELD)), days = await daysOf(r, st);
    const listings = [];
    const parents = new Set(); for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) parents.add(p.id); }
    for (const o of st.objs.values()) { if (o.kind !== 'Listings') continue; const v = cleanOf(st, values, o); if (!v.template && !all) continue;
      listings.push({ id: o.id, handle: o.handle, title: titleOf(o) || o.handle, nickname: o.f.Nickname || '', city: o.f.City || (parentOf(st, o) || { f: {} }).f.City || '', template: v.template, group: v.group, checkin: v.checkin, cleaner: v.cleaner, look: v.look, lookers: v.lookers, looker: v.looker, looks: v.looks, minutes: v.minutes, from: v.from, multi: parents.has(o.id) }); }
    const on = new Set(listings.map(l => l.id)), first = (() => { const d = new Date(from + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })();
    const stays = [], asked = new Set(also.map(N));
    for (const id of asked) if (st.lost.has(id)) stays.push({ id, handle: st.handles.get(id) || '', listing: 0, guest: 0, guestName: '', in: '', out: '', taken: false, gone: true, code: '' });
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue;
      const listing = o.rel.find(id => on.has(id) && !parents.has(id)) || o.rel.find(id => on.has(id)) || 0, told = asked.has(o.id); if (!listing && !told) continue;      // a room of a multi-unit before the multi-unit
      const a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate);
      if (!told && (!z || z < first || (a && a > to))) continue;
      const guest = guestIn(st, o), gu = guest ? st.objs.get(guest) : null;
      stays.push({ id: o.id, handle: o.handle, listing, guest: N(guest), guestName: o.f.GuestName || (gu && gu.f.FullName) || '', in: a, out: z, taken: standing.taken((o.o.ReservationStatus || [])[0]), code: o.f.ConfirmationCode || '', ch: String((o.o.Channels || [])[0] || '') });
    }
    // the time each guest said they will leave
    const said = await fieldsOf(st, stays.map(b => b.id), ['PlannedDeparture']); if (said.size) for (const b of stays) b.leaves = (said.get(b.id).PlannedDeparture || '').trim();
    return { listings, bookings: stays, home: await homesOf(r, st), title: id => { const o = st.objs.get(N(id)); return o ? titleOf(o) || o.handle : ''; }, zone: id => days.zone(st.objs.get(N(id))), spaces: id => { const o = st.objs.get(N(id)); return o ? [...new Set(sharedWith(r, o))] : []; } };
  }
  /* Every stay at the home it is at, for what follows one from another (apps/3900252.cleaned.js) and for whoever gets a home ready (apps/3900242.homes.js, comes): { stays: [{ id, home, in, out, taken, guests }], home: a listing → the one that stands for the home it is, or 0 for one that is none
     (a building with units), sleeps: a home → how many it takes, 0 where that is not said, zone: a listing → its time zone, listings: the homes by their number, teams: the Cleaning Task Groups the listings name }. A stay that is held on a building is at no home yet. null while they are being read */
  async function stays(me, { wait = 90000 } = {}) {
    const { r, st } = await begin(me); if (!st) return { stays: [], home: () => 0, sleeps: () => 0, zone: () => '', listings: [], teams: [] };
    if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const one = await homesOf(r, st), days = await daysOf(r, st), values = await cleanValues(st), all = [...st.objs.values()], lists = all.filter(o => o.kind === 'Listings'), over = new Set(lists.map(o => parentOf(st, o)).filter(Boolean).map(o => o.id));
    const homes = new Map(lists.filter(o => !over.has(o.id)).map(o => [o.id, one(o.id)])), at = o => o.rel.find(id => homes.has(id)) || 0;
    return { home: id => homes.get(N(id)) || 0, sleeps: id => Math.max(0, ...lists.filter(o => homes.get(o.id) === N(id)).map(o => num(o.f.Accommodates) || 0)), zone: id => days.zone(st.objs.get(N(id))), listings: [...homes.keys()], teams: [...new Set(lists.map(o => cleanOf(st, values, o).group).filter(Boolean))],
      stays: all.filter(o => o.kind === 'Reservations' && at(o)).map(o => ({ id: o.id, home: homes.get(at(o)), in: day(o.f.CheckInDate), out: day(o.f.CheckOutDate), taken: standing.taken((o.o.ReservationStatus || [])[0]), guests: num(o.f.GuestsCount) || 0 })) };
  }
  /* What some fields say of a listing now, for somebody who is told it and has no connection of their own (apps/7691979.wayin.js): { title, says: [{ name, says }] }, in the order of `fields` ([{ id, name }]), a unit with what its multi-unit says where it
     says nothing itself. null while the listings are being read */
  async function fieldsSay(me, id, fields, wait = 60000) {
    const { st } = await begin(me); if (!st) return { title: '', says: [] }; if (!(await ensure(st, ['listings'], wait))) return null;
    const o = st.objs.get(N(id)), p = o && parentOf(st, o), got = new Map(); if (!o) return { title: '', says: [] };
    for (const l of fields.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: fields.map(f => f.id), entity_out: [o.id, ...(p ? [p.id] : [])], entity_creator: st.keepers, value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id DESC') : []) { const at = N(l.entity_out) + ':' + N(l.entity_in); if (!got.has(at)) got.set(at, String(l.value).trim()); }
    return { title: titleOf(o) || o.handle, says: fields.map(f => ({ name: f.name, says: got.get(o.id + ':' + N(f.id)) || (p && got.get(p.id + ':' + N(f.id))) || '' })).filter(x => x.says) };
  }
  /* Custom Fields. The columns: every entity the member's connections mark as one of their fields under @ListingCustomFields,
     each with what each connection's PMS calls it. The rows: every listing Genie is on for, a multi-unit before its rooms. A
     cell: the newest value Mench holds for that field on that listing, written by a connection that keeps it, with when
     it was written; where a room holds none and its multi-unit does, the multi-unit's, marked as its (the checkout sync
     reads a room's cleaning fields so). null while the listings are still being read. */
  async function customGrid(me) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, fields: [], rows: [] };
    if (!(await ensure(st, ['listings'], 8000))) return waiting(st);
    const E = await engine.ids(), list = N(E.kind.get('ListingCustomFields')), live = liveOf(st, await genieOf(st));
    const connOf = k => r.conns.find(c => N(c.id) === k || (c.kin || []).map(N).includes(k));
    // the fields, each once, with the name each connection's PMS gives it (the second line of its mark)
    const fields = new Map();
    if (list) for (const m of await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, entity_creator: st.keepers, alone: true }, `l.entity_out AS id, l.entity_creator AS creator, l.value, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id')) {
      const f = fields.get(N(m.id)) || fields.set(N(m.id), { id: N(m.id), h: m.handle, name: String(m.name), as: [] }).get(N(m.id));
      const c = connOf(N(m.creator)), said = String(m.value || '').split('\n')[1] || '';
      if (c && !f.as.some(x => x.conn === c.handle)) f.as.push({ conn: c.handle, name: said.trim() });
    }
    const lists = [...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id)), parents = new Set();
    for (const o of lists) { const p = parentOf(st, o); if (p) parents.add(p.id); }
    // the newest value of each field on each listing, as its connections wrote it
    const got = new Map(), ids = [...fields.keys()], objIds = [...new Set([...lists.map(o => o.id), ...lists.map(o => (parentOf(st, o) || {}).id).filter(Boolean)])];
    if (ids.length && objIds.length) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: ids, entity_out: objIds, entity_creator: st.keepers, value: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.value, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS at', 'l.id DESC')) {
      const key = N(l.entity_out) + ':' + N(l.entity_in);
      if (!got.has(key) && String(l.value).trim() !== '') got.set(key, { v: String(l.value), at: l.at });
    }
    const cols = [...fields.values()];
    const rows = lists.map(o => {
      const p = parentOf(st, o);
      const cells = cols.map(f => { const own = got.get(o.id + ':' + f.id); if (own) return own; const up = p ? got.get(p.id + ':' + f.id) : null; return up ? { v: up.v, at: up.at, up: 1 } : null; });
      return { id: o.id, h: o.handle, t: titleOf(o) || o.handle, parent: p ? titleOf(p) || p.handle : '', multi: parents.has(o.id) || undefined, src: sources(r, o), cells };
    });
    // each listing's custom fields at its PMS, a press away
    const at = listingPages ? await listingPages(me, 'ListingCustomFields', rows.map(x => x.id)).catch(() => new Map()) : new Map();
    for (const x of rows) { const pg = at.get(x.id); if (pg) x.pms = { url: pg.url, name: pg.pms, own: pg.own || undefined }; delete x.id; }
    const cmp = (a, b) => listOrder.titles(String(a), String(b));
    rows.sort((a, b) => cmp(a.parent || a.t, b.parent || b.t) || (a.multi ? -1 : b.multi ? 1 : 0) || cmp(a.t, b.t));
    // each field with how many listings hold a value of their own in it: the fullest first
    const filled = cols.map((f, i) => rows.filter(x => x.cells[i] && !x.cells[i].up).length);
    const order = cols.map((f, i) => i).sort((a, b) => filled[b] - filled[a] || cmp(cols[a].name, cols[b].name));
    return { ok: true, fields: order.map(i => ({ h: cols[i].h, name: cols[i].name, as: cols[i].as, n: filled[i] })), rows: rows.map(x => ({ ...x, cells: order.map(i => x.cells[i]) })),
      connections: r.conns.filter(c => cols.some(f => f.as.some(a => a.conn === c.handle))).map(c => ({ handle: c.handle, name: c.name })) };      // the connections that brought custom fields in, not every one the member has
  }
  /* Expenses and Supply Orders: every listing Genie is on for that the member reads, a multi-unit before its rooms, each
     with what it is found by. `conns`, the connections of the space it is for (ids, their kin included): only the listings
     one of them keeps; none, all. null while the listings are being read. With `next`, each also says the day its next guest
     checks out (a booked stay that ends today or later, of it or of one of its rooms), once the reservations are read:
     `checkouts` says whether they were. */
  // a listing's address once: a PMS whose address already says the city and the province (Guesty's full address) is not
  // followed by them again
  const placeOf = f => [f.Address, f.City, f.State].map(x => String(x || '').trim()).filter(Boolean)
    .reduce((out, x) => out.toLowerCase().includes(x.toLowerCase()) ? out : out ? out + ', ' + x : x, '');
  /* `active`: only those that are active at their PMS, or whose last guest has not left yet. `finds`, the entities of fields a listing is found by besides (apps/3900242.homes.js): each row then says as well its city, its currency, the connections
     that keep it (`by`) and what those fields hold (`more`), a room's multi-unit's where it says nothing itself. Those words are for the search alone, and are never sent to a page. `teams`: and whom its Cleaning Task Group names
     (`team`): the handle of the space that cleans it, then whoever of it does; and whether it is no home, but a listing where reservations wait for one (`waits`). `next`: each with the day its next guest checks out (`next`), the first such day
     after today (`later`), what day it is there (`day`) and its time zone (`zone`). */
  async function genieChoices(me, conns = null, { next = false, active = false, finds = null, ties = false, teams = false } = {}) {
    const { r, st } = await begin(me);
    if (!st) return { none: true, rows: [] };
    if (!(await ensure(st, ['listings'], 8000))) return null;
    const booked = next || active ? await ensure(st, ['bookings'], next ? 6000 : 0) : false, ends = new Map(), after = new Map(), days = next || booked ? await daysOf(r, st) : null;
    if (booked) {
      const sooner = (id, z, today) => { const was = ends.get(id); if (!was || z < was) ends.set(id, z); if (z > today && !(after.get(id) <= z)) after.set(id, z); };      // (after: the first that is not today's)
      for (const o of st.objs.values()) {
        if (o.kind !== 'Reservations' || !standing.taken((o.o.ReservationStatus || [])[0])) continue;
        const z = day(o.f.CheckOutDate); if (!z) continue;
        for (const id of o.rel || []) { const x = st.objs.get(id); if (!x || x.kind !== 'Listings' || z < days.at(x)) continue; sooner(x.id, z, days.at(x)); const p = parentOf(st, x); if (p) sooner(p.id, z, days.at(x)); }
      }
    }
    const live = liveOf(st, await genieOf(st)), want = conns && conns.length ? new Set(conns.map(N)) : null, parents = new Set();
    const lists = [...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id) && (!active || (!o.gone && (yes(o.f.Active) !== false || ends.has(o.id)))) && (!want || [...(o.keepers || [])].some(k => want.has(N(k))))), more = new Map();
    if (finds && finds.length && lists.length) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: finds, entity_out: [...new Set(lists.flatMap(o => [o.id, (parentOf(st, o) || {}).id]).filter(Boolean))], entity_creator: st.keepers, value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id')) more.set(N(l.entity_out) + ':' + N(l.entity_in), String(l.value));
    for (const o of lists) { const p = parentOf(st, o); if (p) parents.add(p.id); else if (ties && kindOfListing(o) === 'multi') parents.add(o.id); }
    const clean = teams && lists.length ? await cleanValues(st, ['group']) : null, waits = clean ? await waitsAt() : () => false;
    const rows = lists.map(o => { const p = parentOf(st, o);
      return { id: o.id, pid: p ? p.id : 0, h: o.handle, t: titleOf(o) || o.handle, nick: o.f.Nickname || '', title: o.f.Title || '', address: placeOf(o.f),      // (id, pid: the listing's own entity and its multi-unit's, for what is kept by them: a skill's scope, apps/7704290.js)
        parent: p ? titleOf(p) || p.handle : '', multi: parents.has(o.id) || undefined, ...(next && booked ? { next: ends.get(o.id) || '', later: after.get(o.id) || '' } : {}), ...(next ? { day: days.at(o), zone: days.zone(o) } : {}),
        ...(finds ? { city: o.f.City || (p && p.f.City) || '', state: o.f.State || (p && p.f.State) || '', cur: o.f.Currency || (p && p.f.Currency) || '', by: [...(o.keepers || [])].map(N), more: finds.map(f => more.get(o.id + ':' + N(f)) || (p && more.get(p.id + ':' + N(f))) || '').filter(Boolean) } : {}), ...(clean ? { team: namesIn(cleanOf(st, clean, o).group).map(low), ...(waits(o) ? { waits: true } : {}) } : {}) }; });      // (day: what day it is there)
    const cmp = (a, b) => listOrder.titles(String(a), String(b));
    rows.sort((a, b) => cmp(a.parent || a.t, b.parent || b.t) || (a.multi ? -1 : b.multi ? 1 : 0) || cmp(a.t, b.t));
    return { rows, checkouts: next ? booked : undefined, ...(ties ? { ties: (await joinsOf(r, st, ['SameRentalUnit'])).map(({ a, b }) => ({ a, b })) } : {}) };
  }
  // More of one object than the store keeps of every object (SECTIONS holds what the lists show, of thousands): the newest
  // value of each of these fields, by the rule readObjects goes by (what the connection that placed the object wrote, over
  // another's), and the options it has of these choices. Asked of Mench for the one object, when it is needed.
  async function moreOf(st, o, fields = [], choices = [], entities = []) {
    const E = await engine.ids(), f = {}, opts = {}, from = new Map();
    const fieldIds = new Map(fields.map(k => [N(E.field.get(k)), k]).filter(x => x[0])), choiceIds = new Map(choices.map(k => [N(E.choice.get(k)), k]).filter(x => x[0]));
    for (const id of entities) if (N(id)) fieldIds.set(N(id), '@' + N(id));      // a field named by its own entity (a custom field): its value is kept under @<id>
    if (fieldIds.size) for (const l of await fromList.said(q, E.lists, [...fieldIds.keys()], { entity_out: o.id, entity_creator: st.keepers })) {
      const key = fieldIds.get(l.field), by = l.creator, had = from.get(key);
      if (!key || l.value === null || l.value === '' || (had !== undefined && (had === o.by || by !== o.by))) continue;
      f[key] = String(l.value); from.set(key, by);
    }
    if (choiceIds.size) for (const r of await q(`SELECT c.entity_in AS choice, u.name FROM mench.active_links l JOIN mench.active_links c ON c.entity_out = l.entity_in AND c.entity_in = ANY($2::bigint[]) AND c.entity_type = $4 AND ${LIVE('c')}
        JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.entity_out = $1 AND l.entity_creator = ANY($3::bigint[]) AND l.entity_type = $4 AND l.value IS NULL AND ${LIVE('l')} ORDER BY l.id`, [o.id, [...choiceIds.keys()], st.keepers, INCLUDE])) {
      const key = choiceIds.get(N(r.choice)), name = String(r.name || '').replace(/\s+/g, ' ').trim(), list = key ? opts[key] || (opts[key] = []) : null;
      if (list && name && !list.includes(name)) list.push(name);
    }
    return { f, o: opts };
  }
  // The fields of a listing and of a booking Genie AI may tell, and whom, as Mench has them: [{ key, tier, name }]
  const genieTells = () => made('what Genie may tell a guest', async () => {
    const E = await engine.ids(), keyOf = new Map([...E.field, ...E.choice].map(([k, id]) => [N(id), k])), at = await born.idsOf(q, [GENIE_BEFORE, ...GENIE_TIERS.map(t => GENIE_AT[t])]), tierOf = new Map(GENIE_TIERS.map(t => [N(at[GENIE_AT[t].toLowerCase()]), t]).filter(x => x[0]));
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...tierOf.keys()], entity_type: INCLUDE, alone: true }, `l.entity_in AS at, l.entity_out AS id, coalesce(nullif(u.name, ''), u.handle) AS name`, listOrder.UNDER('l'));
    // what is told no earlier than its link says; one that names none of the choices is told near the stay alone
    const shut = N(at[GENIE_BEFORE.toLowerCase()]) ? await mench.links(q, { entity_in: N(at[GENIE_BEFORE.toLowerCase()]), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.value') : [], before = new Map(shut.filter(r => keyOf.has(N(r.id))).map(r => [keyOf.get(N(r.id)), tierOf.get(N(String(r.value || '').slice(1))) || 'near']));
    const [where] = await mench.entities(q, { id: N(await born.idOf(q, 'ListingChannels')) }, 'name');      // (the entity the channels stand under is the app Reviews as well, and is called that: what a stay was booked on is said by the name of the channels)
    return genieList(rows.filter(r => keyOf.has(N(r.id))).map(r => ({ key: keyOf.get(N(r.id)), tier: tierOf.get(N(r.at)) || '', name: (keyOf.get(N(r.id)) === 'Channels' && where && where.name) || r.name, id: N(r.id) })), before);
  });
  /* What Genie AI is told about a property and a stay, by the tiers genieTold keeps (above). `listing`, `reservation`: handles.
     { listing: { id, pid, h, t, live, keepers, title: what it is called to guests, photo, facts } | null, stay: { id, h, who: the guest's entity, guest, status, booked, in, out, phase, facts } | null,
     today }, facts as [[what it is, value]]; null while the listings or the bookings are still being read. */
  /* `tells`: what whoever runs the space has Genie AI tell besides, each a custom field of a PMS: [{ id (its entity), name,
     tier (anyone | confirmed | near), of (Listings | Reservations) }]. One whose tier does not cover this guest is not read. */
  /** A listing and the multi-unit it is a unit of, by their numbers; none where it is not one of theirs @param {any} me @param {any} id @returns {Promise<number[]>} */
  async function wholeOf(me, id) { const { st } = await begin(me), o = st && st.objs.get(N(id)); return o ? [o, parentOf(st, o)].filter(Boolean).map(x => x.id) : []; }
  async function genieFacts(me, { listing = '', reservation = '', tells = [] } = {}, wait = 8000) {
    const { r, st } = await begin(me);
    if (!st) return { listing: null, stay: null };
    if (!(await ensure(st, reservation ? ['listings', 'bookings'] : ['listings'], wait))) return null;
    const find = (h, kind) => { const want = low(String(h || '').replace(/^@/, '')); return want ? [...st.objs.values()].find(x => x.kind === kind && low(x.handle) === want) || null : null; };
    const found = find(reservation, 'Reservations'), live = liveOf(st, await genieOf(st));
    // the listing asked about, or the one the booking names: the unit before its multi-unit
    const named = found ? found.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings') : [];
    const l = find(listing, 'Listings') || named.find(x => !named.some(y => y !== x && parentOf(st, y) === x)) || named[0] || null, today = (await daysOf(r, st)).at(l);      // (what a guest may be told turns on the day it is at the home)
    // a booking of another property says nothing here
    const b = found && (!l || !named.length || named.includes(l) || named.includes(parentOf(st, l))) ? found : null;
    const at = b ? genieStands((b.o.ReservationStatus || [])[0], b.f.CheckInDate, b.f.CheckOutDate, today) : { booked: false, phase: '' }, list = await genieTells(), need = genieReads(list, at);
    // A unit of a multi-unit says little of itself: a PMS keeps the description, the rules and how to get in on the multi-unit
    // (at Guesty, two in three of the properties Genie is on for are such units). What the unit does not say, its multi-unit
    // says for it; what the unit says stands.
    const p = l ? parentOf(st, l) : null;
    const may = (tells || []).filter(x => x && N(x.id) && GENIE_TIERS.includes(x.tier) && genieMay(x.tier, at)), ofPlace = may.filter(x => x.of === 'Listings'), ofStay = may.filter(x => x.of === 'Reservations');
    const [more, over, mine] = await Promise.all([l ? moreOf(st, l, need.place, need.options, ofPlace.map(x => x.id)) : null, p ? moreOf(st, p, need.place, need.options, ofPlace.map(x => x.id)) : null,
      b && (need.stay.length || ofStay.length) ? moreOf(st, b, need.stay, [], ofStay.map(x => x.id)) : null]);
    const lf = l ? { ...(p ? { ...p.f, ...over.f } : {}), ...l.f, ...more.f } : null, lo = l ? { ...(p ? { ...p.o, ...over.o } : {}), ...l.o, ...more.o } : {};
    const see = await eyes(me, r), open = !b || see.pays(b), coins = new Set(open ? [] : await engine.ids().then(E => MONEY.map(k => N(E.field.get(k))))), guest = b ? b.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null : null, bf = b ? { ...b.f, ...(mine ? mine.f : {}), ...(open ? {} : Object.fromEntries(MONEY.map(k => [k, '']))) } : null;      // (a guest is told what they paid, and a member who looks at it as one only where they are told that themselves: eyes)
    const said = (list, f) => list.map(x => ({ id: N(x.id), name: x.name, tier: x.tier, value: (f || {})['@' + N(x.id)] || '' }));
    // who holds the unit the night before the stay and the night after it: of a stay that has no unit yet, nobody can say
    let beside = null;
    if (b && l && at.booked && at.phase && at.phase !== 'after') {
      const units = x => [...st.objs.values()].filter(y => y.kind === 'Listings' && parentOf(st, y) === x).map(y => y.id), own = p ? [] : units(l), kin = new Set(p ? units(p) : []), stays = [], loose = [], from = day(b.f.CheckInDate), to = day(b.f.CheckOutDate);
      for (const o of st.objs.values()) {
        const a = o !== b && o.kind === 'Reservations' ? day(o.f.CheckInDate) : '', z = a ? day(o.f.CheckOutDate) : ''; if (!a || !z || z < from || a > to || !standing.taken((o.o.ReservationStatus || [])[0])) continue;
        const rel = o.rel || []; if (rel.includes(l.id)) stays.push({ in: a, out: z }); else if (p && rel.includes(p.id) && !rel.some(id => kin.has(id))) loose.push({ in: a, out: z });
      }
      beside = besideOf({ from, to, stays: own.length ? [] : stays, loose, shut: blocksOf(l, '0', '9'), multi: own.length > 0 });
    }
    const paid = b && at.booked ? await standing.paidThere(q, String((b.o.Channels || [])[0] || '')) : null;
    const told = genieTold({ list, lf, lo, bf, bo: b ? b.o : {}, paid, beside, guest: b ? b.f.GuestName || (guest && guest.f.FullName) || '' : '',
      address: l ? [placeOf(lf), String(lf.PostalCode || '').trim()].filter(Boolean).join(' ') : '', today, also: { place: said(ofPlace, lf), stay: said(ofStay.filter(x => !coins.has(N(x.id))), bf) } });
    if (told.place) told.place.push(...await nearby([l.id, p && p.id].filter(Boolean), at.booked).catch(() => []));      // what is near, and how far (apps/11256405.js)
    return { listing: l ? { id: l.id, pid: p ? p.id : 0, h: l.handle, t: titleOf(l) || l.handle, live: live(l.id), keepers: [...(l.keepers || [])].map(N), title: String((lf || {}).Title || '').trim(), photo: String((lf || {}).Picture || '').trim(), facts: told.place } : null,
      stay: told.stay ? { id: b.id, h: b.handle, who: guestIn(st, b), ...told.stay, ...(open ? {} : { paid: false }) } : null, today };      // (paid: false, they are not told what was paid)
  }
  // The stays of one property that are booked and not over, the soonest first: what Genie AI's chat offers to answer about.
  // [{ h, guest, code, in, out, status }], or null while the bookings are still being read.
  async function genieStays(me, listing, wait = 6000) {
    const { r, st } = await begin(me);
    if (!st) return [];
    if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const want = low(String(listing || '').replace(/^@/, '')), l = want ? [...st.objs.values()].find(x => x.kind === 'Listings' && low(x.handle) === want) : null;
    if (!l) return [];
    const today = (await daysOf(r, st)).at(l), out = [];
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !(o.rel || []).includes(l.id) || !standing.taken((o.o.ReservationStatus || [])[0])) continue;
      const z = day(o.f.CheckOutDate); if (!z || z < today) continue;
      const guest = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null;
      out.push({ h: o.handle, guest: String(o.f.GuestName || (guest && guest.f.FullName) || '').trim(), code: String(o.f.ConfirmationCode || ''), in: day(o.f.CheckInDate), out: z, status: low((o.o.ReservationStatus || [])[0] || '') });
    }
    return out.sort((a, b) => String(a.in).localeCompare(String(b.in))).slice(0, COUNTS.offered);
  }
  /* Who a phone number belongs to among the guests of these connections, and which bookings these codes name: what the assistant of a number goes by (apps/3541686.who.js). Of the bookings that hold their
     nights and are not over for longer than @DaysAGuestIsKnownAfterTheirStay: [{ h, guest, code, by: 'phone' | 'code', in, out, booked, phase, listing: { h, t, live } | null }], the one under way first, then the
     next to come. A guest is known by the number their PMS has of them, and a booking by its confirmation code. null while they are still being read */
  async function staysBy(me, { phone = '', codes = [], conns = null }, wait = 8000) {
    const { r, st } = await begin(me);
    if (!st) return [];
    if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const mine = o => !conns || [...(o.keepers || [])].some(k => conns.has(N(k))), bare = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), want = new Set(codes.map(bare).filter(c => c.length >= 5)), days = await daysOf(r, st), live = liveOf(st, await genieOf(st)), out = [];
    const theirs = new Set(); if (phone) for (const o of st.objs.values()) if (o.kind === 'Guests' && mine(o) && sameNumber(o.f.Phone, phone)) theirs.add(o.id);
    if (!theirs.size && !want.size) return [];
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !mine(o)) continue;
      const code = bare(o.f.ConfirmationCode), named = !!code && want.has(code), by = (o.rel || []).some(id => theirs.has(id)) ? 'phone' : named ? 'code' : ''; if (!by || !standing.taken((o.o.ReservationStatus || [])[0])) continue;
      const homes = o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings'), l = homes.find(x => !homes.some(y => y !== x && parentOf(st, y) === x)) || homes[0] || null, today = days.at(l), z = day(o.f.CheckOutDate);
      if (!z || Date.parse(z) < Date.parse(today) - KNOWN.after * 86400000) continue;
      const guest = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null, at = genieStands((o.o.ReservationStatus || [])[0], o.f.CheckInDate, o.f.CheckOutDate, today);
      out.push({ h: o.handle, guest: String(o.f.GuestName || (guest && guest.f.FullName) || '').replace(/\s+/g, ' ').trim(), code: String(o.f.ConfirmationCode || ''), said: named, by, in: day(o.f.CheckInDate), out: z, booked: at.booked, phase: at.phase, listing: l ? { h: l.handle, t: titleOf(l) || l.handle, live: live(l.id) } : null });
    }
    const rank = x => (x.phase === 'during' ? 0 : x.phase === 'after' ? 2 : 1);
    return out.sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? b.out.localeCompare(a.out) : a.in.localeCompare(b.in))).slice(0, 20);
  }
  /* Unassign: every booking of the member's connections, still to come or under way (checking out today or later) and
     booked, that names a multi-unit and none of its units. A booking given a unit names the unit too (the import ties a
     unit's booking to its multi-unit as well), so naming the multi-unit alone is what parked means. A booking on a listing
     where bookings wait for a home (waitsAt) is parked there the same way (`multi.waits`). `also`: bookings asked
     about by id, each said as it stands now: parked, assigned (with its unit), cancelled, ended, or gone (no longer read).
     null while the bookings are being read. */
  /** Which listings are no home, but where bookings wait for one: each that stands under @WaitingListings, and each that wears a tag which does. f(a listing of the store) */
  async function waitsAt() {
    const list = N(await born.idOf(q, 'WaitingListings').catch(() => 0)); if (!list) return () => false;
    const ids = new Set((await made('where bookings wait for a home', () => mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out'))).map(r => N(r.entity_out)));
    const opts = ids.size ? await optionsOf(await engine.ids()) : new Map(), tags = new Set([...ids].map(id => opts.get(id)).filter(x => x && x.choice === 'ListingTags').map(x => low(x.name)));
    return o => ids.has(o.id) || (o.o.ListingTags || []).some(t => tags.has(low(t)));
  }
  async function parked(me, { wait = 8000, also = [] } = {}) {
    const { r, st } = await begin(me);
    if (!st) return { rows: [], also: new Map() };
    if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const days = await daysOf(r, st), parents = new Map(), waits = await waitsAt();
    for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) parents.set(p.id, (parents.get(p.id) || 0) + 1); }
    const guestOf = o => { const g = (o.rel || []).map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests'); return o.f.GuestName || (g && g.f.FullName) || ''; };
    const stand = o => {
      const status = String((o.o.ReservationStatus || [])[0] || ''), out = day(o.f.CheckOutDate), ls = (o.rel || []).map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings');
      const units = ls.filter(x => !parents.has(x.id) && !waits(x)), multi = ls.find(x => parents.has(x.id)) || ls.find(waits) || null, today = days.at(multi || units[0]);
      const state = !standing.taken(status) ? 'cancelled' : out && out < today ? 'ended' : multi && !units.length ? 'parked' : units.length ? 'assigned' : 'none';
      return { id: o.id, h: o.handle, guest: guestOf(o), code: o.f.ConfirmationCode || '', in: day(o.f.CheckInDate), out, status: low(status), channel: String((o.o.Channels || [])[0] || ''),
        guests: N(o.f.GuestsCount) || undefined, state, day: today, keepers: [...(o.keepers || [])].map(N),
        multi: multi ? { id: multi.id, h: multi.handle, t: titleOf(multi) || multi.handle, units: parents.get(multi.id), waits: !parents.has(multi.id) || undefined } : null,
        unit: units[0] ? { id: units[0].id, h: units[0].handle, t: titleOf(units[0]) || units[0].handle } : null };
    };
    const rows = [];
    for (const o of st.objs.values()) if (o.kind === 'Reservations') { const x = stand(o); if (x.state === 'parked') rows.push(x); }
    rows.sort((a, b) => (a.in || '').localeCompare(b.in || '') || a.h.localeCompare(b.h));
    const told = new Map();
    for (const id of also.map(N)) { const o = st.objs.get(id); told.set(id, o && o.kind === 'Reservations' ? stand(o) : { id, state: 'gone' }); }
    return { rows, also: told };
  }
  /* Task Mapper (apps/7691979.js): every listing Genie is on for, with its cleaning fields and what any of its custom fields names (namedIn), and every reservation of those
     listings, whatever its status or days, each under the listing it shows under elsewhere (a room of a multi-unit before the
     multi-unit). null while the store is still being read. */
  async function checkoutBook(me, wait = 8000) {
    const { r, st } = await begin(me);
    if (!st) return { none: true, listings: [], bookings: [], activated: 0 };
    if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const on = await genieOf(st), live = liveOf(st, on), values = await cleanValues(st), names = await namedIn(st), home = await homesOf(r, st), days = await daysOf(r, st), waits = await waitsAt(), listings = new Map();
    const parents = new Set(); for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) parents.add(p.id); }
    for (const o of st.objs.values()) {
      if (o.kind !== 'Listings' || !live(o.id)) continue;
      const v = cleanOf(st, values, o), p = parentOf(st, o);
      listings.set(o.id, { id: o.id, handle: o.handle, title: titleOf(o) || o.handle, parent: p ? titleOf(p) || p.handle : '', multi: parents.has(o.id), template: v.template, group: v.group, from: v.from, home: home(o.id), zone: days.zone(o), names: names(o), off: yes(o.f.Active) === false || undefined, waits: waits(o) || undefined });
    }
    const bookings = [], under = shownUnder(st, on);
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue;
      const its = under(o), at = its && listings.has(its.l.id) ? its.l.id : 0;
      if (!at) continue;
      const b = bookingRow(st, o, on, under), guest = guestIn(st, o);
      bookings.push({ id: o.id, h: b.h, code: b.code, guest: b.guest, gid: N(guest), in: b.in, out: b.out, status: low(b.status), taken: !b.off, ch: b.ch, listing: at });
    }
    return { listings: [...listings.values()], bookings, activated: on.size };
  }
  /* For Today (apps/7970729.js): one day of the homes Genie is on for, each by the clock where it stands. `shift`: 0 is the day it is there now, 1 the one after; `date`: that day, past or to come, the same in every home. Who arrives and who leaves, in a stay that was confirmed, each as a line
     of a list, the earliest first: `at` when they said they would, `given` whether it is known which home it is (it is not while the reservation names a building alone, or waits for a home: waitsAt), `turn` for an arrival where somebody leaves that home first, `next`
     for a departure where somebody arrives there after. `direct`: of the channels there are (an entity → { key }), the keys of those whose guests pay the host themselves; `says`: of these stays (a reservation → its guest), when the guest comes and goes, by what they said on their page and by what was agreed with them: { in, out }. One guest who goes on in the same home with another reservation does neither, and is counted under `on`. `owes`: what a guest who arrives, or is staying, has still to pay.
     `homes`, `taken`: how many homes there are, or were on a day that is over, and how many are slept in that night, one that is listed twice once; one the PMS has turned off is a home while somebody sleeps there, and a listing where reservations wait for a home is none. Of a day that is over, `staying` are all who had come before and slept there on. null while the listings or the reservations are still being read */
  async function dayBook(me, { shift = 0, date = '', wait = 8000, direct = async () => new Set(), says = async () => new Map() } = {}) {
    const { r, st } = await begin(me); if (!st) return { none: true }; if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const on = await genieOf(st), live = liveOf(st, on), days = await daysOf(r, st), home = await homesOf(r, st), waits = await waitsAt(), above = new Set(), stays = [], next = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), today = await siteDay(), site = date || next(today, shift), over = site < today, before = next(site, -1), after = next(site, 1);
    for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) above.add(p.id); else if (kindOfListing(o) === 'multi') above.add(o.id); }
    const there = o => !over || !(day(o.f.CreatedAt) > site), homes = new Set([...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id) && !above.has(o.id) && !waits(o) && there(o) && yes(o.f.Active) !== false).map(o => home(o.id))); if (!homes.size) return { none: true, off: [...st.objs.values()].filter(standingListing).length };      // (off: how many listings are in that Genie is on for none of)
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue; const a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate); if (!a || !z || a > after || z < before || !standing.wasSure((o.o.ReservationStatus || [])[0])) continue;
      const its = o.rel.filter(live).map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings'), l = its.find(x => !above.has(x.id)) || its[0]; if (!l) continue; const at = date || next(days.at(l), shift); if (a > at || z < at) continue;
      const who = guestIn(st, o); stays.push({ o, a, z, at, who, home: home(l.id), given: !above.has(l.id) && !waits(l) });
    }
    const goesOn = x => stays.some(y => y !== x && x.who && y.who === x.who && y.home === x.home && (x.z === x.at ? y.a === x.at : x.a === x.at && y.z === x.at)), said = await fieldsOf(st, stays.map(x => x.o.id), ['PlannedArrival', 'PlannedDeparture', 'BalanceDue', 'FullyPaid']), pays = await direct(await channelKeys(st));
    const comes = stays.filter(x => x.a === x.at && !goesOn(x)), goes = stays.filter(x => x.z === x.at && !goesOn(x)), sleeps = stays.filter(x => x.z > x.at), hour = v => { const m = /(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
    const see = await eyes(me, r), told = await says(new Map([...comes, ...goes].map(x => [x.o.id, x.who]))), when$ = { PlannedArrival: 'in', PlannedDeparture: 'out' };
    const line = (x, when) => { const b = bookingRow(st, x.o, on), f = said.get(x.o.id); return { h: b.h, code: b.code, guest: b.guest, nights: b.nights, guests: b.guests, ch: b.ch, cur: b.cur, listing: b.listing, in: x.a, out: x.z, at: when ? (told.get(x.o.id) || {})[when$[when]] || hour(f[when]) : '', given: x.given, owes: over || x.z === x.at || !see.pays(x.o) ? undefined : owesOf(b, f, pays) || undefined }; };
    const sooner = (p, s) => (p.at || '99').localeCompare(s.at || '99') || listOrder.titles(p.listing.t, s.listing.t);
    const taken = new Set(sleeps.filter(x => x.given).map(x => x.home));
    return { day: site, homes: new Set([...homes, ...taken]).size, taken: taken.size, on: stays.filter(x => x.a === x.at && goesOn(x)).length,
      arrivals: comes.map(x => ({ ...line(x, 'PlannedArrival'), turn: ((x.given && goes.find(y => y.given && y.home === x.home)) || { o: {} }).o.handle })).sort(sooner), staying: sleeps.filter(x => x.a < x.at).map(x => line(x, '')).filter(x => over || x.owes).sort(sooner),
      departures: goes.map(x => { const n = x.given && comes.find(y => y.given && y.home === x.home); return { ...line(x, 'PlannedDeparture'), next: n ? (told.get(n.o.id) || {}).in || hour(said.get(n.o.id).PlannedArrival) || true : undefined }; }).sort(sooner) };
  }
  /* For Guest Care (apps/11211337.js): the confirmed stays of the homes Genie is on for, from those that ended `back` days ago to those that begin in `ahead` days, each by the clock where its home stands: what a line of a list says of it (bookingRow), with
     `id`, `who` and `phone` (its guest), `home`, `zone` and `day` (the day it is there), `before` (how many stays of theirs ended before this one), `arrives` (when they said they come), `owes`, `rated` (what they gave it, of 10, and the hashtag of their
     review) and `lacks` (what the latest reviews of that home miss, the most missed first). `home`: a listing → the home it is. `direct`: as of dayBook. null while the reservations are still being read */
  async function guestBook(me, { back = 14, ahead = 2, wait = 8000, direct = async () => new Set() } = {}) {
    const { r, st } = await begin(me); if (!st) return { none: true }; if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const on = await genieOf(st), live = liveOf(st, on), days = await daysOf(r, st), home = await homesOf(r, st), under = shownUnder(st, on), left = new Map(), next = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), its = [], rated = new Map(), lacks = new Map(), K = await ratingIds();
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !standing.wasSure((o.o.ReservationStatus || [])[0])) continue; const a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate), who = guestIn(st, o), at = a && z && under(o); if (who && z) { if (left.has(who)) left.get(who).push(z); else left.set(who, [z]); } if (!at || !live(at.l.id)) continue;
      const now = days.at(at.l); if (z >= next(now, -back) && a <= next(now, ahead)) its.push({ o, a, z, now, l: at.l });
    }
    for (const x of await ratingRows(st)) {      // (the latest stands first)
      const { b } = tiesOf(st, x), p = x.listing && propertyOf(st, x.listing); if (b && !rated.has(b.id)) rated.set(b.id, { of: x.value, tag: x.tag }); if (!p) continue;
      const had = lacks.get(p.id) || { n: 0, of: new Map() }; lacks.set(p.id, had); if (had.n++ < COUNTS.told) for (const z of x.reasons) if (z.feel < 0 && (K.byId.get(z.p) || { key: RT.NO_REASON }).key !== RT.NO_REASON) had.of.set(z.p, (had.of.get(z.p) || 0) + 1);
    }
    const see = await eyes(me, r), said = await fieldsOf(st, its.map(x => x.o.id), ['PlannedArrival', 'BalanceDue', 'FullyPaid']), pays = await direct(await channelKeys(st)), clock = v => { const m = /(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
    return { home, stays: its.map(({ o, a, z, now, l }) => { const b = bookingRow(st, o, on, under), f = said.get(o.id), who = guestIn(st, o), g = st.objs.get(who), p = propertyOf(st, l.id), miss = (p && lacks.get(p.id)) || { of: new Map() };
      return { h: b.h, id: o.id, code: b.code, guest: b.guest, who, phone: (g && see.of(g).Phone) || '', in: a, out: z, day: now, zone: days.zone(l), home: home(l.id), nights: b.nights, guests: b.guests, ch: b.ch, cur: b.cur, listing: b.listing, before: (left.get(who) || []).filter(d => d <= a).length, arrives: clock(f.PlannedArrival), owes: z > now && see.pays(o) ? owesOf(b, f, pays) : 0,
        rated: rated.get(o.id) || null, lacks: [...miss.of].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id]) => K.byId.get(id).name) }; }) };
  }
  /* For Upsells (apps/7970737.js): these stays, and the room around each: Map(a stay → { ...what its line says (bookingRow), cur, cleaning, taxes, who: its guest, day: the day it is there, before, after: how many nights are free right before it and
     right after, `most` at most, or as many as the listing takes at least; first: the night before it is free; last: the night of the day it ends is; least: the fewest nights the listing takes; from, till: when it lets in and has a guest leave }).
     A night is free where nothing stands on it in that home: no booking that takes its nights and no block, on the listing and on any other of the same rental; and no booking on the multi-unit it is a unit of that names none of the units, which may be
     in this one. A block of a twin that this very stay made is none. null while the listings or the reservations are still being read */
  async function room(me, ids, { most = 14, wait = 8000 } = {}) {
    const { r, st } = await begin(me), out = new Map(); if (!st) return out; if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const next = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), clock = v => { const m = /(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
    const placeOf$ = o => { const its = o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings'); return its.find(x => !its.some(y => y !== x && parentOf(st, y) === x)) || null; };      // (the unit, where it names one and its multi-unit)
    const home = await homesOf(r, st), days = await daysOf(r, st), twins = new Map(), units = new Map(), taken = new Map(), add = (at, k, v) => { if (at.has(k)) at.get(k).push(v); else at.set(k, [v]); };
    for (const o of st.objs.values()) if (o.kind === 'Listings') { add(twins, home(o.id), o); const p = parentOf(st, o); if (p) add(units, p.id, o); }
      else if (o.kind === 'Reservations') { const status = (o.o.ReservationStatus || [])[0], a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate), l = status && a && z && standing.taken(status) ? placeOf$(o) : null; if (l) add(taken, l.id, { o, a, z }); }
    const its = []; for (const id of new Set(ids.map(N))) { const o = st.objs.get(id), l = o && o.kind === 'Reservations' ? placeOf$(o) : null, a = l && day(o.f.CheckInDate), z = l && day(o.f.CheckOutDate); if (a && z) its.push({ o, l, up: parentOf(st, l), a, z }); }
    const said = await fieldsOf(st, [...new Set(its.flatMap(x => [x.l.id, ...(x.up ? [x.up.id] : [])]))], ['MinNights', 'CheckInTime', 'CheckOutTime']), says = (x, k) => said.get(x.l.id)[k] || (x.up ? said.get(x.up.id)[k] : '') || '';
    for (const x of its) {
      const same = twins.get(home(x.l.id)) || [x.l], all = new Set(same); for (const l of same) { const p = parentOf(st, l); if (p) all.add(p); for (const u of units.get(l.id) || []) all.add(u); }
      x.least = Math.max(1, num(says(x, 'MinNights')) || 1); x.most = Math.min(60, Math.max(most, x.least)); const from = next(x.a, -x.most - 1), to = next(x.z, x.most + 1);
      x.busy = [...all].flatMap(l => (taken.get(l.id) || []).filter(y => y.o !== x.o && y.a < to && y.z > from).map(y => [y.a, y.z])); x.shut = same.flatMap(l => blocksOf(l, from, to));
    }
    const stay = await byPmsId(st, 'Reservations', its.flatMap(x => x.shut.map(b => b.booking)));
    for (const x of its) {
      const busy = [...x.busy, ...x.shut.filter(b => !b.booking || stay(b.booking) !== x.o).map(b => [b.a || '', b.z ? next(b.z, 1) : '9999'])], free = d => !busy.some(([a, z]) => a <= d && d < z), today = days.at(x.l), f = x.o.f;
      let before = 0, after = 0; while (before < x.most && next(x.a, -before - 1) >= today && free(next(x.a, -before - 1))) before++; while (after < x.most && free(next(x.z, after))) after++;
      const b = bookingRow(st, x.o); out.set(x.o.id, { ...b, id: x.o.id, cur: String(b.cur || x.l.f.Currency || '').toUpperCase(), cleaning: num(f.CleaningFare), taxes: num(f.TotalTaxes), who: guestIn(st, x.o), day: today, before, after, first: free(next(x.a, -1)), last: free(x.z), least: x.least, from: clock(says(x, 'CheckInTime')), till: clock(says(x, 'CheckOutTime')) });
    }
    return out;
  }
  // The team entities a member's connections brought in, each with whether Genie is on for them, the connections that keep
  // them and the spaces those connections are shared with: who a space's staff is, by default. null while the people
  // are still being read.
  async function teamUsers(me, wait = 8000) {
    const { r, st } = await begin(me);
    if (!st) return [];
    if (!(await ensure(st, ['people'], wait))) return null;
    const on = await peopleOn(st), out = [];
    const connOf = k => r.conns.find(c => N(c.id) === k || (c.kin || []).map(N).includes(k));
    for (const o of st.objs.values()) {
      if (o.kind !== 'TeamUsers') continue;
      const f = o.f, cs = [...o.keepers].map(connOf).filter(Boolean);
      out.push({ id: o.id, handle: o.handle, name: f.FullName || f.Email || f.Phone || o.handle, email: f.Email || '', phone: f.Phone || '', job: f.JobTitle || '',
        genie: on.has(o.id), via: [...new Set(cs.map(c => c.handle))], spaces: [...new Set(cs.flatMap(c => (c.spaces || []).map(N)))] });
    }
    return out.sort((a, b) => listOrder.names(a.name, b.name));
  }
  // and whom those are, by name
  async function peopleById(ids) {
    const list = [...new Set(ids.map(N).filter(Boolean))];
    return new Map((list.length ? await mench.entities(q, { id: list }, `id, handle, name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
  }

  /* ---------- the apps ---------- */
  const begin = async me => {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const r = await readerOf(me); if (!r.keepers.length) return { r, st: null };
    await standing.read(q);                                  // where each booking stands, before any is judged (apps/3900264.bookings.js)
    return { r, st: storeOf(r) };
  };
  const waiting = st => ({ ok: true, loading: true, progress: progressOf(st) });
  /* What somebody who reads these connections is not told all the same (rights.js): how a guest or a homeowner is reached (the key action @MayReadContacts), and what a booking came to (@MayReadMoney). Whoever made a connection or runs a space it is
     shared with is told all of it, and so is whoever reads private values. A teammate's email and phone are everybody's who reads them.
       of(o)       what it holds (its fields), without what they are not told;  reach(o), pays(o)  are they told it, of this one?
       row(o, b)   a line of a booking, without its money where they are not told that;  some  are they told how anybody is reached?
       shut        the same for whoever reads values somewhere else (valuesOf): [{ keys, of: the connections, but: the kinds it does not hold for }] */
  async function eyes(me, r) {
    const all = may(me, 'MayReadPrivateValues'), how = all ? null : await spaces.of(me), ids = list => list.flatMap(c => [c.id, ...(c.kin || [])].map(N)), told = action => r.conns.filter(c => all || through(me, action, c, how));
    const has = list => { const on = new Set(ids(list)); return o => all || [...(o.keepers || [])].some(k => on.has(N(k))); }, [contacts, money] = [told('MayReadContacts'), told('MayReadMoney')], [known, paid] = [has(contacts), has(money)], reach = o => o.kind === 'TeamUsers' || known(o), bare = { total: null, night: null, payout: null };
    const none = (o, keys) => ({ ...o.f, ...Object.fromEntries(keys.map(k => [k, ''])) }), left = some => { const on = new Set(ids(some)); return ids(r.conns).filter(id => !on.has(id)); }, [far, poor] = [left(contacts), left(money)];
    return { reach, pays: paid, some: all || contacts.length > 0, of: o => (o.kind === 'Reservations' ? (paid(o) ? o.f : none(o, MONEY)) : reach(o) ? o.f : none(o, REACH)), row: (o, b) => (paid(o) ? b : { ...b, ...bare }), fields: (o, list) => list.filter(f => (paid(o) || !MONEY.includes(f.key)) && (reach(o) || !REACH.includes(f.key))),
      shut: [...(far.length ? [{ keys: REACH, of: far, but: ['TeamUsers'] }] : []), ...(poor.length ? [{ keys: MONEY, of: poor, but: [] }] : [])] };
  }
  /* What day it is at a home: by the time zone its PMS says it stands in (its multi-unit's, where a unit says none), else by that of a space its connection
     is shared with (zones.js). One reading for one answer: { zone(listing), at(listing): the day there }; no listing: the site's */
  async function daysOf(r, st) {
    const z = await zones.now(q), by = new Map(), seen = new Map(), dayOf = zone => by.get(zone) || by.set(zone, zones.dayIn(zone)).get(zone);
    const zone = o => { if (!o) return z.site; if (!seen.has(o.id)) seen.set(o.id, z.home(o.f.Timezone || (parentOf(st, o) || o).f.Timezone, sharedWith(r, o))); return seen.get(o.id); };
    return { zone, at: o => dayOf(zone(o)) };
  }
  // the day where nobody's own page says it: by the site's clock
  const siteDay = async () => zones.dayIn((await zones.now(q)).site);
  // the time zones a member's homes stand in, the one most of them do first: offered first where a space's is chosen. Of what is read already
  async function zonesNear(me) {
    const { st } = await begin(me), n = new Map(); if (!st || !st.loaded.has('listings')) return [];
    for (const o of st.objs.values()) if (o.kind === 'Listings' && zones.ok(o.f.Timezone)) n.set(o.f.Timezone, (n.get(o.f.Timezone) || 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  }
  // Which of what these connections brought in this member may switch: { any: something is, may: this one is, only: throws unless all of these are }. `action`: the key action it is about, where it is one that can be given by itself
  async function sets(me, r, action = '') {
    const conns = theirs(r.conns, await spaces.of(me), me, action), keepers = new Set(conns.flatMap(c => [N(c.id), ...(c.kin || []).map(N)])), may = o => [...o.keepers].some(k => keepers.has(N(k)));
    return { any: conns.length > 0, may, only: list => { if (!conns.length || !list.every(may)) throw new Refuse(noKey()); } };
  }
  // What a member's connections brought in, read ahead of their first click: nothing is waited for, and nothing is said
  async function warm(me, wait = 0) { const { st } = await begin(me); if (st) { const read = ensure(st, FIRST, wait).catch(() => false); if (wait) await read; } return !!st; }
  const kindOfListing = o => standing.builtOf((o.o.ListingType || [])[0]);
  const titleOf = o => o.f.Nickname || o.f.Title || '';
  // the guest of a booking, by number, whether or not the people were read yet: what it is tied to besides its listings. 0 where its PMS names none
  const guestIn = (st, o) => o.rel.find(id => { const x = st.objs.get(id); return !x || x.kind === 'Guests'; }) || 0;
  const parentOf = (st, o) => o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Listings' && x.id !== o.id) || null;
  const sources = (r, o) => [...o.keepers].map(k => r.names.get(k)).filter(Boolean).map(c => c.name);

  // Listings: every one, with what a filter needs, and whether Genie is on for it
  async function listings(me) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, listings: [] };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const on = await genieOf(st), who = await peopleById([...on.values()].map(g => g.by)), units = new Map(), waits = await waitsAt();
    const all = [...st.objs.values()].filter(o => o.kind === 'Listings');
    for (const o of all) { const p = o.gone ? null : parentOf(st, o); if (p) units.set(p.id, (units.get(p.id) || 0) + 1); }
    const rows = all.map(o => {
      const f = o.f, p = parentOf(st, o), g = on.get(o.id) || (p && on.get(p.id) ? { via: true, ...on.get(p.id) } : null);
      return { h: o.handle, t: titleOf(o), full: f.Title && f.Title !== titleOf(o) ? f.Title : '', pic: /^https:\/\//.test(f.Picture || '') ? f.Picture : '',
        where: [f.City, f.State || f.Country].filter(Boolean).join(', '), type: kindOfListing(o), parent: p ? { h: p.handle, t: titleOf(p) } : null, units: units.get(o.id) || 0,
        tags: o.o.ListingTags || [], ch: o.o.Channels || [], ptype: (o.o.PropertyType || [])[0] || '', active: yes(f.Active), listed: yes(f.Listed), waits: waits(o) || undefined, gone: o.gone ? day(f.DeletedAt) || '-' : undefined,
        beds: num(f.Bedrooms), baths: num(f.Bathrooms), guests: num(f.Accommodates), price: num(f.BasePrice), cur: f.Currency || '', src: sources(r, o),
        genie: g ? { on: true, via: !!g.via || undefined, by: who.get(g.by) || null, at: g.at } : null };
    }).sort((a, b) => listOrder.titles(a.t, b.t));
    return { ok: true, listings: rows, connections: r.conns.map(c => ({ handle: c.handle, name: c.name, app: c.app ? c.app.name : '' })), genie: await genieId() ? true : undefined, can: (await sets(me, r)).any || undefined };
  }

  // Genie on or off for these listings: { on, listings: [handles], confirmed }. On writes a link from @GenieActivated to
  // each one it is not on for yet; off takes back every link that turned it on, and only once it is confirmed.
  async function setGenie(site, me, body) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayYouReadNoListingsYetConnectAPMSFirst7bfs', "You read no {listings} yet: connect {a PMS} first"));
    if (!(await ensure(st, ['listings'], 60000))) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const id = await genieId();
    if (!id) throw new Say(Sx('SayGenieIsNotOnThisMenchYet6rsi', "{Genie} is not on this {Mench} yet"));
    const want = new Set((Array.isArray(body.listings) ? body.listings : []).slice(0, 5000).map(h => low(String(h).replace(/^@/, ''))));
    const picked = [...st.objs.values()].filter(o => o.kind === 'Listings' && want.has(low(o.handle)));
    if (!picked.length) throw new Say(Sx('SayNoneOfThoseIsAListingYouRead', "None of those is {a listing} you read"));
    (await sets(me, r)).only(picked);
    const on = body.on === true || body.on === 'true';
    if (!on && body.confirmed !== true) throw new Say(Sx('SayTurningGenieOffIsConfirmedInASecondStep4ghh', "Turning {Genie} off is confirmed in a second step"));
    const now = await genieOf(st);
    // a link this member wrote themselves that does not count (they no longer read the listing) is theirs to take away too
    const mine = on ? [] : (await mench.links(q, { entity_in: id, entity_creator: me.id, entity_type: INCLUDE, entity_out: picked.map(o => o.id), alone: true }, 'id')).map(r => N(r.id));
    const rows = on ? picked.filter(o => !now.has(o.id)).map(o => ({ t: INCLUDE, a: id, b: o.id })) : [...new Set([...picked.flatMap(o => (now.get(o.id) || { links: [] }).links), ...mine])].map(d => ({ t: REMOVAL, d }));
    if (!rows.length) return { ok: true, changed: 0, on };
    await together(pool, async run => {
      for (const part of slices(rows, 300)) await mench.writeAll(run, site.id, me.id, part.map(interactionOf));
    });
    log('[portfolio] member ' + me.id + ' turned Genie ' + (on ? 'on' : 'off') + ' for ' + (on ? rows.length : picked.length) + ' listings in ' + rows.length + ' interactions');
    return { ok: true, changed: on ? rows.length : picked.length, interactions: rows.length, on };
  }

  /* The picture somebody stands here with: the photo or the emoji their account wears on Mench, then a photo that what the PMS brought in of them was given on Mench (`worn`), then the one the PMS has. The icon an
     account begins with (apps/4269.js) says nothing of them, so it comes last. Whoever changes somebody's picture on Mench sees it here */
  const faceOf = (o, own, worn) => [own && !/^[\w -]*\bfa-/.test(own.cover) && own.cover, worn && /^(https:\/\/|@)/.test(worn.cover) && worn.cover, /^https:\/\//.test(o.f.Picture || '') && o.f.Picture, own && own.cover].find(Boolean) || '';
  // People: everyone the connections brought in of the three kinds, searched by name, email, phone and company. Sixty a page, or as many as a list that was lengthened holds already (`upto`)
  async function people(me, query = {}) {
    const { r, st } = await begin(me);
    const kinds = KINDS$.map(k => ({ kind: k, n: 0 }));
    if (!st) return { ok: true, none: true, rows: [], total: 0, kinds };
    if (!(await ensure(st, ['people', 'listings', 'bookings']))) return waiting(st);
    const see = await eyes(me, r), on = await peopleOn(st), team = await teamOf(me, r, st), fit = await peopleFit(r, st, query, on, kinds, team, see), skip = Math.max(0, N(query.skip)), many = Math.max(ROWS.people, Math.min(ROWS.people * 10, N(query.upto) || 0)), page = fit.list.slice(skip, skip + many);
    const bookings = bookedBy(st), ties = personTies(st), homes = page.some(x => x.mate || team.same.has(x.o.id)) ? await homesTheyClean(st) : () => [], worn = await peopleById(page.map(x => x.o && x.o.id));
    const rows = page.map(({ o, name, mate, says }) => { if (mate) return { h: mate.handle, at: mate.lead ? undefined : mate.handle, k: mate.kind || 'TeamUsers', name, sub: [mate.lead ? '' : '@' + mate.handle, ...(mate.lead && !see.some ? [] : [mate.email, mate.phone])].filter(Boolean).join(' · '), cover: mate.cover, where: mate.where || '', src: [], g: says, own: true, ls: mate.lead ? (mate.homes || []).length : homes(mate).length, tags: mate.spaces.slice(0, ROWS.tags) };
      const own = team.same.get(o.id), aka = own && o.f.FullName && words(o.f.FullName).sort().join(' ') !== words(name).sort().join(' ') ? o.f.FullName : undefined, ls = [...new Set([...(ties.get(o.id) || new Map()).keys(), ...(own ? homes(own).map(l => l.id) : [])])];
      return { h: o.handle, at: own && own.handle, k: o.kind, name, aka, sub: [own && '@' + own.handle, aka, o.f.JobTitle || o.f.Company, see.of(o).Email, see.of(o).Phone].filter(Boolean).filter(x => x !== name).join(' · ').slice(0, 200),
        cover: faceOf(o, own, worn.get(o.id)), where: [o.f.City, o.f.Country].filter(Boolean).join(', '), n: bookings ? (bookings.get(o.id) || 0) : undefined, src: sources(r, o),
        g: genieSays(o, on, fit.tied), ls: ls.length, tags: tagsOf(st, ls).slice(0, ROWS.tags) }; });
    return { ok: true, rows, total: fit.list.length, more: fit.list.length > skip + many, skip, kinds, genie: fit.genie, view: fit.view, sources: fit.sources, bulk: fit.bulk, enrolled: ENROLLED, can: !!(await entityGenieId()) && (await sets(me, r)).any };
  }
  /* The teammates who have an account on Mench: the people of the spaces the staff's connections are shared with, and of the ones above and under those (apps/5734145.js, mates). One whom a PMS has
     among its staff too, by the same email address or phone number, or by the same name, stands there once, as the PMS has them, with the handle of the account: `same`, Map(staff → account). `alone` are
     the others, such as somebody who was given an account on Mench itself; `on`, the links by which Genie is on for one. `email` and `phone`, the newest of each they log in with, are said to whoever
     may read them, as on their own page: who may read private values, themselves, and who wrote them down, signed in on the site and never through a key, an agent or a loop.
     Whom this member won (apps/5699101.leads.js) stands beside them as what they became, a homeowner or a guest too, with the lead they were; not where a connection or a space has them already: by their entity, or by the same email address or phone number */
  async function teamOf(me, r, st) {
    const staff = [...st.objs.values()].filter(o => o.kind === 'TeamUsers' && !o.gone), of = new Set(staff.flatMap(o => [...o.keepers])), near = r.conns.filter(c => [c.id, ...(c.kin || [])].some(k => of.has(N(k)))).flatMap(c => (c.spaces || []).map(N));
    const all = near.length ? await mates(me, new Set(near)) : [], at = new Map(all.map(m => [m.id, m])), by = new Map(), same = new Map(), called = name => 'n' + words(name).sort().join(' '), keys = (field, v) => { const x = field === EMAIL ? sitekey.email(v) : sitekey.phone(v); return x ? field + x : ''; };
    const reads = me.viaKey || me.viaLoop ? () => false : may(me, 'MayReadPrivateValues') ? () => true : l => [l.creator, l.entity_out].some(id => N(id) === N(me.id));
    if (all.length) for (const l of await mench.links(q, { entity_in: [EMAIL, PHONE], entity_out: [...at.keys()], value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.value, l.entity_creator AS creator', 'l.id DESC')) {
      const m = at.get(N(l.entity_out)), key = keys(N(l.entity_in), l.value), k = N(l.entity_in) === EMAIL ? 'email' : 'phone';
      by.set(key, m); if (key && !m[k] && reads(l)) m[k] = k === 'email' ? l.value : sitekey.spaced(sitekey.phone(l.value));
    }
    for (const m of all) if (!by.has(called(m.name))) by.set(called(m.name), m);
    for (const o of staff) { const m = [keys(EMAIL, o.f.Email), keys(PHONE, o.f.Phone), called(o.f.FullName || '')].filter(k => k.length > 1).map(k => by.get(k)).find(Boolean); if (m) same.set(o.id, m); }
    const had = new Set([...same.values()].map(m => m.id)), alone = all.filter(m => !had.has(m.id)), wins = (await won(me)).filter(w => !at.has(w.id) && !st.objs.has(w.id)), kinds = new Set(wins.map(w => w.kind));
    const ways = x => [keys(EMAIL, x.email), keys(PHONE, x.phone)].filter(k => k.length > 1), here = new Set(); if (wins.length) for (const o of st.objs.values()) if (kinds.has(o.kind) && !o.gone) for (const k of ways({ email: o.f.Email, phone: o.f.Phone })) here.add(o.kind + k);
    for (const w of wins) if (!ways(w).some(k => here.has(w.kind + k) || (w.kind === 'TeamUsers' && by.has(k)))) { alone.push(w); at.set(w.id, w); }
    const genie = alone.length ? await entityGenieId() : 0;
    // Genie is on for one of them as for anybody else here, by a link of whoever runs a space they are in
    if (genie) for (const l of await mench.links(q, { entity_in: genie, entity_out: alone.map(m => m.id), entity_type: INCLUDE, alone: true }, 'l.id, l.entity_out, l.entity_creator AS creator')) { const m = at.get(N(l.entity_out)); if (m.runners.includes(N(l.creator))) (m.on = m.on || []).push(N(l.id)); }
    return { same, alone };
  }
  // Who fits the People page's search and filters: kind, Genie ('on' a person who uses it, a guest included; 'off' one who
  // does not) and the connection that brought them in. With how many each choice would leave, and how many of those shown
  // the mass switch would turn on or off.
  async function peopleFit(r, st, query, on, kinds = KINDS$.map(k => ({ kind: k, n: 0 })), { same = new Map(), alone: team = [] } = {}, see = { of: o => o.f, some: true }) {
    // Genie first: a guest is one who booked a listing Genie is on for, an owner one who owns such a listing. Team members
    // belong to the account and to no listing, so they stay
    const tied = await tiedTo(st), here = o => PEOPLE.includes(o.kind) && !o.gone && (o.kind === 'TeamUsers' || tied.has(o.id));
    const want = KINDS$.includes(String(query.kind || '')) ? String(query.kind) : '', asked = words(String(query.q || '').slice(0, 120));
    // Which of them a tab shows: `views`, "HomeOwners:all,TeamUsers:off", is what was chosen in each; a tab where nothing was opens on
    // the ones Genie is on for, once there is more than one of them. Without `views`, `genie` holds for every kind
    const chosen = new Map(String(query.views || '').split(',').map(x => x.split(':'))), size = {};
    if (typeof query.views === 'string') for (const o of st.objs.values()) if (ENROLLED.includes(o.kind) && here(o) && on.has(o.id)) size[o.kind] = (size[o.kind] || 0) + 1;
    if (typeof query.views === 'string') for (const m of team) if (m.on) size[m.kind || 'TeamUsers'] = (size[m.kind || 'TeamUsers'] || 0) + 1;
    const viewOf = kind => { const x = typeof query.views !== 'string' ? query.genie : !ENROLLED.includes(kind) ? '' : chosen.get(kind) || (size[kind] > 1 ? 'on' : ''); return ['on', 'off'].includes(x) ? x : ''; };
    const views = new Map(KINDS$.map(k => [k, viewOf(k)])), src = low(String(query.source || '').replace(/^@/, ''));
    const counted = new Map(kinds.map(k => [k.kind, k])), genie = { on: 0, off: 0 }, srcN = new Map(), list = [], bulk = { on: 0, off: 0 };
    const isOn = x => x === 'auto' || x === 'on';
    for (const o of st.objs.values()) {
      if (!here(o)) continue;
      const f = see.of(o), own = same.get(o.id) || {}, name = own.name || f.FullName || f.BusinessName || f.Company || f.Email || f.Phone || '';      // (who has an account goes by the name they have on Mench, and is found by the one their PMS has too)
      if (asked.length) { const hay = words([own.name, f.FullName, f.BusinessName, f.Company, f.Email, f.Phone, digits(f.Phone), f.JobTitle, own.handle, own.email, own.phone, digits(own.phone)].filter(Boolean).join(' ')).join(' '); if (!asked.every(w => hay.includes(w))) continue; }
      const g = views.get(o.kind), says = genieSays(o, on, tied), hs = handlesOf(r, o);
      // each filter's counts leave out only that filter, so a choice says how many it would show
      const okKind = !want || o.kind === want, okG = !g || (g === 'on' ? isOn(says) : !isOn(says)), okSrc = !src || hs.some(h => low(h) === src);
      if (okG && okSrc) counted.get(o.kind).n++;
      if (okKind && okSrc) genie[isOn(says) ? 'on' : 'off']++;
      if (okKind && okG) for (const h of hs) srcN.set(h, (srcN.get(h) || 0) + 1);
      if (!okKind || !okG || !okSrc) continue;
      if (says === 'off') bulk.on++; else if (says === 'on') bulk.off++;
      list.push({ o, name, says });
    }
    // a teammate with an account of their own, whom no connection brought in, and whom this member won
    for (const mate of team) {
      const hay = words([mate.name, mate.handle, ...(mate.lead && !see.some ? [] : [mate.email, mate.phone, digits(mate.phone)]), ...mate.spaces].filter(Boolean).join(' ')).join(' '), kind = mate.kind || 'TeamUsers', says = !ENROLLED.includes(kind) ? 'away' : mate.on ? 'on' : 'off', g = views.get(kind); if (!asked.every(w => hay.includes(w))) continue;
      const okKind = !want || want === kind, okG = !g || (g === 'on') === (says === 'on'); if (!counted.has(kind)) continue;      // (a kind somebody placed on Mench that has no tab)
      if (okG && !src) counted.get(kind).n++; if (okKind && !src) genie[says === 'on' ? 'on' : 'off']++;
      if (okKind && okG && !src) { if (says !== 'away') bulk[says === 'off' ? 'on' : 'off']++; list.push({ mate, name: mate.name, says }); }
    }
    list.sort((a, b) => (!a.name - !b.name) || listOrder.names(a.name, b.name));
    return { list, genie, bulk, tied, view: views.get(want) || '', sources: r.conns.map(c => ({ handle: c.handle, name: c.name, n: srcN.get(c.handle) || 0 })) };
  }
  // Genie on or off for people: { on, people: [handles] } or { on, filter: { q, kind, views, source } } for everyone the page's
  // search and filters show. Only team entities and home owners are switched (a guest follows the listing they booked); on writes a
  // link from @GeniePersonActivated to each one it is not on for yet, off takes back every link that turned it on, once confirmed.
  async function setPeopleGenie(site, me, body) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayYourConnectionsBroughtInNobodyYetConnectAPMS79os', "Your {connections} brought in nobody yet: connect {a PMS} first"));
    if (!(await ensure(st, ['people', 'listings', 'bookings'], 60000))) throw new Say(Sx('SayThePeopleAreStillBeingReadTryAgainInAMoment7ymu', "The people are still being read. Try again in a moment"));
    const id = await entityGenieId();
    if (!id) throw new Say(Sx('SayGenieIsNotOnThisMenchYet6rsi', "{Genie} is not on this {Mench} yet"));
    const on = body.on === true || body.on === 'true', now = await peopleOn(st);
    if (!on && body.confirmed !== true) throw new Say(Sx('SayTurningGenieOffForPeopleIsConfirmedInASecond2oio', "Turning {Genie} off for people is confirmed in a second step"));
    const all = await teamOf(me, r, st), { alone } = all; let picked, team;
    if (body.filter && typeof body.filter === 'object') { const { list } = await peopleFit(r, st, body.filter, now, undefined, all); picked = list.map(x => x.o).filter(Boolean); team = list.map(x => x.mate).filter(m => m && ENROLLED.includes(m.kind || 'TeamUsers')); }
    else { const want = new Set((Array.isArray(body.people) ? body.people : []).slice(0, 20000).map(h => low(String(h).replace(/^@/, '')))); picked = [...st.objs.values()].filter(o => PEOPLE.includes(o.kind) && want.has(low(o.handle))); team = alone.filter(m => want.has(low(m.handle)) && ENROLLED.includes(m.kind || 'TeamUsers')); }
    picked = picked.filter(o => ENROLLED.includes(o.kind));
    if (!picked.length && !team.length) throw new Say(Sx('SayNoneOfThoseIsAStaffMemberOrHomeOwnerYouRead', "None of those is a staff {member} or {home owner} you read"));
    if (picked.length) (await sets(me, r)).only(picked); if (!team.every(m => m.runs)) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceTheyAreInChangesThis', "Only whoever runs {a space} they are in changes this"));
    const mine = on ? [] : (await mench.links(q, { entity_in: id, entity_creator: me.id, entity_type: INCLUDE, entity_out: [...picked, ...team].map(o => o.id), alone: true }, 'id')).map(x => N(x.id));
    const rows = on ? [...picked.filter(o => !now.has(o.id)), ...team.filter(m => !m.on)].map(o => ({ t: INCLUDE, a: id, b: o.id })) : [...new Set([...picked.flatMap(o => (now.get(o.id) || { links: [] }).links), ...team.flatMap(m => m.on || []), ...mine])].map(d => ({ t: REMOVAL, d }));
    if (!rows.length) return { ok: true, changed: 0, on };
    await together(pool, async run => {
      for (const part of slices(rows, 300)) await mench.writeAll(run, site.id, me.id, part.map(interactionOf));
    });
    log('[portfolio] member ' + me.id + ' turned Genie ' + (on ? 'on' : 'off') + ' for ' + (on ? rows.length : picked.length + team.length) + ' people in ' + rows.length + ' interactions');
    return { ok: true, changed: on ? rows.length : picked.filter(o => now.has(o.id)).length + team.filter(m => m.on).length, interactions: rows.length, on };
  }
  const bookedBy = st => { const n = new Map(); for (const o of st.objs.values()) if (o.kind === 'Reservations') for (const id of o.rel) n.set(id, (n.get(id) || 0) + 1); return n; };

  // Everything one object holds that these connections opened, by the fields Mench names: a person, a booking
  async function opened(st, o) {
    const E = await engine.ids(), byId = new Map([...E.field].map(([k, id]) => [N(id), k]));
    const links = Several.gather(E.several || new Map(), await mench.links(q, { entity_out: o.id, entity_creator: st.keepers, entity_type: INCLUDE, value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value', 'l.id DESC'));
    const vals = new Map();
    for (const l of links) {
      const key = byId.get(N(l.entity_in));
      if (!key || vals.has(key) || !l.value) continue;
      vals.set(key, String(l.value));
    }
    for (const l of await fromList.said(q, E.lists, [...E.lists.fields.keys()], { entity_out: o.id, entity_creator: st.keepers })) { const key = byId.get(l.field); if (l.of && key && !vals.has(key)) vals.set(key, l.of.map(E.lists.name).join(', ')); }      // one of a list, by what it is called
    // a block of its calendar is said in one line: from, to, why, and what somebody wrote
    if (o.kind === 'Listings') { for (const key of M.KINDS.PMSBlocks.keys) vals.delete(key); const its = blocksIn(o).map(b => [(b.a || '…') + ' → ' + (b.z || '…'), WHY.name(b.why), b.note].filter(Boolean).join(' · ')); if (its.length) vals.set('CalendarBlocks', its.join('\n')); }
    const names = await peopleById([...vals.keys()].map(k => E.field.get(k))), order = M.keysOf(o.kind);
    return [...vals].sort((a, b) => ((order.indexOf(a[0]) + 1) || 999) - ((order.indexOf(b[0]) + 1) || 999))
      .map(([key, value]) => { const u = names.get(N(E.field.get(key))) || {}, spec = M.fieldOf.get(key) || {}; return { key, name: u.name || spec.name || key, type: spec.type || 'text', value }; });
  }
  // What a booking says by itself. Asked of twenty-eight thousand at a time, so it is read once: one that changes is another object from then on (readObjects)
  const read$ = new WeakMap(), saysOf = o => { let x = read$.get(o); if (x) return x; const f = o.f, total = totalOf(f), nights = num(f.Nights);
    read$.set(o, x = { in: day(f.CheckInDate), out: day(f.CheckOutDate), nights, guests: num(f.GuestsCount), total, night: total !== null && nights ? Math.round(total / nights * 100) / 100 : null, payout: num(f.HostPayout) }); return x; };
  // The listing a booking shows under, as a function of the booking: one Genie is on for (`on`; null: any), a unit before its multi-unit. What it asks of a listing it asks once
  const shownUnder = (st, on = null) => { const of = new Map(), at = id => { if (of.has(id)) return of.get(id); const l = st.objs.get(id), up = l && l.kind === 'Listings' ? parentOf(st, l) : null, x = l && l.kind === 'Listings' ? { l, on: !on || on.has(id) || (!!up && on.has(up.id)), multi: kindOfListing(l) === 'multi', says: { h: l.handle, t: titleOf(l), parent: up ? titleOf(up) : '' } } : null; of.set(id, x); return x; };
    return o => { let any = null, best = null; for (const id of o.rel) { const x = at(id); if (!x) continue; any = any || x; if (x.on && (!best || (best.multi && !x.multi))) best = x; } return best || any; }; };
  const bookingRow = (st, o, on = null, under = shownUnder(st, on)) => {
    const f = o.f, x = saysOf(o), pick = under(o), other = guestIn(st, o), guest = f.GuestName ? null : o.rel.map(id => st.objs.get(id)).find(y => y && y.kind === 'Guests'), status = (o.o.ReservationStatus || [])[0];
    return { h: o.handle, code: f.ConfirmationCode || '', guest: f.GuestName || (guest && guest.f.FullName) || '', gh: other ? st.handles.get(other) || '' : '', in: x.in, out: x.out,
      nights: x.nights, guests: x.guests, total: x.total, night: x.night, payout: x.payout, cur: f.Currency || '',
      status: status || '', off: !standing.taken(status) || undefined, ch: (o.o.Channels || [])[0] || '', src: f.Source || '', booked: f.BookedAt || '',
      from: other && st.objs.get(other) ? [st.objs.get(other).f.City, st.objs.get(other).f.Country].filter(Boolean).join(', ') || undefined : undefined, listing: pick ? { ...pick.says } : null };
  };

  // The nights a listing is blocked with no booking of its own on them, each block put together from what its fields say under its number (apps/43017.js, blocksRec), those that
  // touch the days from `from` to before `to`: { a, z, why, booking, listing, note }, its first and its last night ('' where it goes on beyond what
  // was read) and, of another listing's booking, the ids their PMS gives the two
  const PARTS = { a: 'BlockedFrom', z: 'BlockedTo', booking: 'BlockedReservation', listing: 'BlockedListing', note: 'BlockedBecause' };
  const blocksIn = o => { const of = Object.entries(PARTS).map(([k, key]) => [k, new Map((o.m[key] || []).map(x => [x.n, x.text]))]); return (o.m.CalendarBlocks || []).map(x => ({ why: WHY.of(x.text), ...Object.fromEntries(of.map(([k, its]) => [k, its.get(x.n) || ''])) })); };
  const blocksOf = (o, from, to) => (o.blocks || (o.blocks = blocksIn(o))).filter(b => (!b.a || b.a < to) && (!b.z || b.z >= from));
  // What these connections brought in, found by the id its PMS gives it: a function from an id to the object. An id stands for one object for good, so it is asked once
  async function byPmsId(st, kind, ids) {
    const at = N((await engine.ids()).kind.get(kind)), had = st.pmsIds || (st.pmsIds = new Map()), lacks = [...new Set(ids)].filter(id => id && !had.has(kind + id));
    if (at && lacks.length) for (const r of await mench.links(q, { entity_in: at, entity_creator: st.keepers, entity_type: INCLUDE, num: mench.SOME, alone: true, if: `split_part(l.value, E'\\n', 1) = ANY(:lacks::text[])`, given: { lacks } }, `split_part(l.value, E'\\n', 1) AS id, l.entity_out`, 'l.id')) had.set(kind + r.id, N(r.entity_out));
    return id => st.objs.get(had.get(kind + id)) || null;
  }

  // One person: what they are, their bookings (every one, Genie or not), the tasks given to them, the listings they own. Of a teammate with an account on Mench, whether a connection brought them in
  // or not, that account as well, the homes they clean and the tasks given to it
  async function person(me, handle) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayThatIsNotSomeoneYourConnectionsBroughtIn', "That is not someone your {connections} brought in"));
    if (!(await ensure(st, ['people'], 60000))) return waiting(st);
    const want = low(String(handle || '').replace(/^@/, '')), o = [...st.objs.values()].find(x => PEOPLE.includes(x.kind) && low(x.handle) === want);
    const team = !o || o.kind === 'TeamUsers' ? await teamOf(me, r, st) : null, m = team && (o ? team.same.get(o.id) : team.alone.find(x => low(x.handle) === want));
    if (!o && !m) throw new Say(Sx('SayThatIsNotSomeoneYourConnectionsBroughtIn', "That is not someone your {connections} brought in"));
    const ready = await ensure(st, ['listings', 'bookings'], 20000), see = await eyes(me, r);
    const fields = o ? see.fields(o, await opened(st, o)) : [];
    let stays = [], owns = [];
    if (ready && o) {
      stays = [...st.objs.values()].filter(x => x.kind === 'Reservations' && x.rel.includes(o.id)).map(x => see.row(x, bookingRow(st, x))).sort((a, b) => String(b.in).localeCompare(String(a.in)));
      owns = [...st.objs.values()].filter(x => x.kind === 'Listings' && x.rel.includes(o.id)).map(x => ({ h: x.handle, t: titleOf(x), where: [x.f.City, x.f.State || x.f.Country].filter(Boolean).join(', ') }));
    }
    // every listing they are tied to (they own it, stayed there or clean it) and those listings' tags
    const tie = new Map(ready && o ? personTies(st).get(o.id) || [] : []); if (ready && m) for (const x of (await homesTheyClean(st))(m).sort((a, b) => listOrder.titles(titleOf(a), titleOf(b)))) if (!tie.has(x.id)) tie.set(x.id, 'cleans');
    const listings = [...tie].map(([id, how]) => { const x = st.objs.get(id); return x ? { h: x.handle, t: titleOf(x), how, where: [x.f.City, x.f.State || x.f.Country].filter(Boolean).join(', ') } : null; }).filter(Boolean);
    const on = await peopleOn(st), tied = await tiedTo(st), g = o ? on.get(o.id) : m.on ? (await mench.interactions(q, { id: m.on }, 'c.entity_creator AS by, c.time AS at', 'c.id DESC', 1))[0] : null, who = g ? await peopleById([g.by]) : new Map();
    const given = tasks ? await tasks.naming(me, [o && o.id, m && m.id].filter(Boolean), 60).catch(() => []) : [];
    const is = o ? { h: o.handle, k: o.kind, name: (m && m.name) || o.f.FullName || o.f.BusinessName || o.f.Company || see.of(o).Email || '', cover: faceOf(o, m, (await peopleById([o.id])).get(o.id)), src: sources(r, o), g: o.kind === 'Guests' && !ready ? null : genieSays(o, on, tied) }
      : { h: m.handle, k: m.kind || 'TeamUsers', name: m.name, cover: m.cover, src: [], own: true, g: m.kind === 'Guests' ? 'away' : m.on ? 'on' : 'off', lead: m.lead };
    return { ok: true, person: { ...is, gby: g ? who.get(N(g.by)) || null : null, gat: g ? g.at : null },
      account: m && !m.lead ? { h: m.handle, email: m.email, phone: m.phone, places: m.places.map(x => ({ h: x.handle, name: x.name, role: x.role })) } : undefined, fields, stays, staysReady: ready, owns, listings, tags: tagsOf(st, [...tie.keys()]), tasks: given.map(t => ({ hashtag: t.hashtag, title: t.title, state: t.state, done: t.done, due: t.due || '', space: t.space ? t.space.name : '' })) };
  }

  /* A home, a guest or a booking as its story needs it (apps/3445693.story.js): { kind, id, h, t: what it is called, sub, zone: its clock, listings: every listing that is the same home, and the units of a multi-unit, stays: its bookings,
     each { id, h, code, guest, who, home, in, out, nights, ch, booked, off, sure }, homes: what every listing there is is called, keepers: the connections it is read by, tells: as of `valuesOf` }. null while they are being read, and { none } where the connections this member reads hold no such thing */
  async function lineage(me, handle, wait = 20000) {
    const { r, st } = await begin(me); if (!st) return { none: true }; if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const want = low(String(handle || '').replace(/^@/, '')), all = [...st.objs.values()], o = all.find(x => ['Listings', 'Guests', 'Reservations'].includes(x.kind) && low(x.handle) === want); if (!o) return { none: true };
    const see = await eyes(me, r), days = await daysOf(r, st), homes = o.kind === 'Listings' ? await homesOf(r, st) : null, face = x => ({ id: x.id, h: x.handle, t: titleOf(x) || x.handle }), under = shownUnder(st), its = o.kind === 'Listings' ? all.filter(x => x.kind === 'Listings' && (x.id === o.id || homes(x.id) === homes(o.id) || (parentOf(st, x) || {}).id === o.id)) : [], on = new Set(its.map(x => x.id));
    const stays = all.filter(x => x.kind === 'Reservations' && !x.gone && (o.kind === 'Listings' ? x.rel.some(id => on.has(id)) : o.kind === 'Guests' ? x.rel.includes(o.id) : x === o)).map(x => { const b = see.row(x, bookingRow(st, x, null, under)), l = x.rel.map(id => st.objs.get(id)).find(y => y && y.kind === 'Listings');
      return { id: x.id, h: b.h, code: b.code, guest: b.guest, gh: b.gh, who: guestIn(st, x), listing: l ? l.id : 0, home: b.listing ? b.listing.t || b.listing.parent : '', hh: b.listing ? b.listing.h : '', in: b.in, out: b.out, nights: b.nights, guests: b.guests, ch: b.ch || b.src, booked: b.booked, status: b.status, off: b.off, sure: standing.wasSure(b.status), zone: days.zone(l) }; });
    const at = stays.find(s => s.listing), zone = o.kind === 'Listings' ? days.zone(o) : at ? at.zone : days.zone(null), name = o.kind === 'Listings' ? titleOf(o) || o.handle : o.kind === 'Guests' ? o.f.FullName || o.handle : stays[0].guest || stays[0].code || o.handle;
    return { kind: o.kind, id: o.id, h: o.handle, t: name, sub: o.kind === 'Listings' ? placeOf(o.f) : o.kind === 'Guests' ? [o.f.City, o.f.Country].filter(Boolean).join(', ') : [stays[0].home, stays[0].code].filter(Boolean).join(', '), zone, listings: its.map(face), stays, homes: new Map(all.filter(x => x.kind === 'Listings').map(x => [x.id, titleOf(x) || x.handle])), keepers: r.keepers, tells: (await valuesOf(me)).told };
  }

  // Reservations: the bookings of every listing Genie is on for (a unit counts when its multi-unit has Genie), filtered.
  //   view: list (sixty a page, by check-in), or calendar (each listing a row, its bookings and the nights it is blocked over `days` from `from`;
  //         `every`: the ones its PMS keeps inactive too, each row saying how it stands there and its tags, for a calendar that is narrowed on the page)
  //   in, out, booked: a check-in, a check-out and the day it was booked, between two days ("2026-12-01..2026-12-31", either end left open)
  //   stay: the guest is staying on a day, or on any night between two days (checked in by then and not yet checked out)
  //   nights, guests: between two numbers ("2..7", either end left open)
  //   price: min, max, per (total, night or payout);  status: booked (the default), all, or one status;  channel, listing, q
  async function reservations(me, query = {}) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, rows: [], total: 0 };
    if (!(await ensure(st, ['listings', 'bookings']))) return waiting(st);
    const see = await eyes(me, r), on = await genieOf(st), live = id => on.has(id) || (() => { const x = st.objs.get(id), p = x && parentOf(st, x); return !!(p && on.has(p.id)); })();
    const range = s => { const [a, b] = String(s || '').split('..'); return [day(a), day(b)]; }, [inA, inB] = range(query.in), [outA, outB] = range(query.out), [bkA, bkB] = range(query.booked);
    const [sA, sB] = range(query.stay), stayA = sA || sB, stayB = sB || sA;      // one day alone is that day
    const span = s => { const [a, b] = String(s || '').split('..'); return [num(a), num(b)]; }, [nA, nB] = span(query.nights), [gA, gB] = span(query.guests);
    const within = (v, a, b) => (a === null && b === null) || (v !== null && v !== undefined && (a === null || v >= a) && (b === null || v <= b));
    const per = ['night', 'payout'].includes(query.per) ? query.per : 'total', min = num(query.min), max = num(query.max), status = String(query.status || 'booked'), ch = low(query.channel), place = low(String(query.listing || '').replace(/^@/, ''));
    const asked = words(String(query.q || '').slice(0, 120));
    const all = [], statuses = new Map(), channels = new Map(); let told = false;      // (told: what any of them came to)
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !o.rel.some(live)) continue;
      const b = see.row(o, bookingRow(st, o, on)); if (see.pays(o)) told = true;
      if (b.status) statuses.set(b.status, (statuses.get(b.status) || 0) + 1);
      if (b.ch) channels.set(b.ch, (channels.get(b.ch) || 0) + 1);
      all.push(b);
    }
    const value = b => per === 'night' ? b.night : per === 'payout' ? b.payout : b.total;
    const rows = all.filter(b => (status === 'all' || (status === 'booked' ? standing.taken(b.status) : low(b.status) === low(status)))
      && (!inA || b.in >= inA) && (!inB || (b.in && b.in <= inB)) && (!outA || b.out >= outA) && (!outB || (b.out && b.out <= outB))
      && (!stayA || (b.in && b.out && b.in <= stayB && b.out > stayA))
      && (!bkA || day(b.booked) >= bkA) && (!bkB || (day(b.booked) && day(b.booked) <= bkB))
      && within(b.nights, nA, nB) && within(b.guests, gA, gB)
      && (min === null || (value(b) !== null && value(b) >= min)) && (max === null || (value(b) !== null && value(b) <= max))
      && (!ch || low(b.ch) === ch) && (!place || (b.listing && (low(b.listing.h) === place)))
      && (!asked.length || asked.every(w => words([b.code, b.guest, b.listing && b.listing.t, b.listing && b.listing.parent].filter(Boolean).join(' ')).join(' ').includes(w))));
    const sums = {}; for (const b of rows) { const k = b.cur || ''; const s = sums[k] || (sums[k] = { n: 0, nights: 0, total: 0, payout: 0 }); s.n++; s.nights += b.nights || 0; s.total += b.total || 0; s.payout += b.payout || 0; }
    // the listings a booking can be narrowed to: every one Genie is on for, a unit under its multi-unit's name
    const places = [...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id)).map(o => { const p = parentOf(st, o); return { h: o.handle, t: titleOf(o) + (p && kindOfListing(o) !== 'multi' ? ' · ' + titleOf(p) : '') }; })
      .sort((a, b) => listOrder.titles(a.t, b.t)).slice(0, 800);
    const base = { ok: true, total: rows.length, of: all.length, money: told || !all.length, activated: on.size, sums, places, statuses: [...statuses].map(([name, n]) => ({ name, n, booked: standing.taken(name) })).sort((a, b) => b.n - a.n), channels: [...channels].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n) };
    if (query.view === 'calendar') {
      const from = day(query.from) || await siteDay(), days = Math.max(7, Math.min(62, N(query.days) || 30)), to = new Date(Date.parse(from + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
      const shown = rows.filter(b => b.in && b.out && b.in < to && b.out > from);
      // each listing Genie is on for is a row, then any a booking was shown under. A multi-unit is a row too, at the head of its units:
      // the page groups the units under it, so it is there whenever one of its units is, with or without a booking of its own
      // (a unit Genie is on for through its multi-unit is a row only while the PMS keeps it active: one it says is not active
      // shows only when a booking of these days is on it)
      const lists = [...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id) && !o.gone && (query.every === true || yes(o.f.Active) !== false));
      const up = o => kindOfListing(o) === 'multi' ? null : parentOf(st, o), byHandle = new Map([...st.objs.values()].filter(o => o.kind === 'Listings').map(o => [o.handle, o]));
      // a tag by its entity, so a filter that is kept goes on after the tag is renamed
      const tagId = new Map([...await optionsOf(await engine.ids())].filter(([, x]) => x.choice === 'ListingTags').map(([id, x]) => [low(x.name), id])), tagged = o => (o.o.ListingTags || []).map(t => tagId.get(low(t))).filter(Boolean);
      const waits = await waitsAt(), laneOf = o => { const multi = kindOfListing(o) === 'multi', par = up(o); return { h: o.handle, t: titleOf(o), parent: par ? titleOf(par) : '', ph: par ? par.handle : '', multi: multi || undefined, inactive: yes(o.f.Active) === false || undefined, unlisted: yes(o.f.Listed) === false || undefined, waits: waits(o) || undefined, tags: tagged(o), bars: [], blocks: blocksOf(o, from, to) }; };
      const byH = new Map(lists.map(o => [o.handle, laneOf(o)]));
      for (const b of shown) { if (!b.listing) continue; if (!byH.has(b.listing.h)) { const o = byHandle.get(b.listing.h); byH.set(b.listing.h, o ? laneOf(o) : { h: b.listing.h, t: b.listing.t, parent: b.listing.parent, ph: '', tags: [], bars: [], blocks: [] }); } byH.get(b.listing.h).bars.push(b); }
      for (const l of [...byH.values()]) if (l.ph && !byH.has(l.ph) && byHandle.has(l.ph)) byH.set(l.ph, laneOf(byHandle.get(l.ph)));
      const cmp = (x, y) => listOrder.titles(x, y), head = l => l.ph && byH.has(l.ph) ? byH.get(l.ph) : l;
      const lanes = [...byH.values()].sort((a, b) => { const x = head(a), y = head(b); return x === y ? (b === x) - (a === x) || cmp(a.t, b.t) : cmp(x.t, y.t) || cmp(x.h, y.h); });
      // a block that another listing's booking makes says which, and one that is a booking of the row's own is its bar already
      const all$ = lanes.flatMap(l => l.blocks), [stay, place] = await Promise.all([byPmsId(st, 'Reservations', all$.map(b => b.booking)), byPmsId(st, 'Listings', all$.map(b => b.listing))]);
      for (const l of lanes) l.blocks = l.blocks.map(({ booking, listing, ...b }) => { const o = stay(booking), w = o ? bookingRow(st, o) : null, x = place(listing), at = w && w.listing ? w.listing : x ? { h: x.handle, t: titleOf(x) } : null;
        return l.bars.some(z => w && z.h === w.h) ? null : { ...b, note: b.note || undefined, ...(w ? { stay: w.h, guest: w.guest, in: w.in, out: w.out } : {}), ...(at && at.h !== l.h ? { of: at.t, oh: at.h } : {}) }; }).filter(Boolean);
      const used = new Set(lanes.flatMap(l => l.tags)), tags = [...await optionsOf(await engine.ids())].filter(([id]) => used.has(id)).map(([id, x]) => ({ id, name: x.name })).sort((a, b) => listOrder.titles(a.name, b.name));
      return { ...base, view: 'calendar', from, days, lanes: lanes.slice(0, COUNTS.lanes), more: lanes.length > COUNTS.lanes || undefined, tags };
    }
    // by default the stays still to end come first, the soonest first, then the ones that ended, the latest first
    const today = await siteDay(), ahead = b => !b.out || b.out >= today;
    const order = query.sort === 'booked' ? (a, b) => String(b.booked).localeCompare(String(a.booked)) : query.sort === 'price' ? (a, b) => (value(b) ?? -1) - (value(a) ?? -1)
      : query.sort === 'in' ? (a, b) => String(a.in).localeCompare(String(b.in)) || String(a.code).localeCompare(String(b.code))
      : (a, b) => (ahead(b) - ahead(a)) || (ahead(a) ? String(a.in).localeCompare(String(b.in)) : String(b.in).localeCompare(String(a.in))) || String(a.code).localeCompare(String(b.code));
    rows.sort(order);
    const skip = Math.max(0, N(query.skip));
    return { ...base, view: 'list', rows: rows.slice(skip, skip + ROWS.reservations), skip, more: rows.length > skip + ROWS.reservations };
  }
  // One booking, everything its connection holds on it opened
  // One listing, for its window: what the Listings page says of it, its fields as its profile lists them, and its units
  async function listing(me, handle) {
    const all = await listings(me);
    if (all.loading || !all.listings) return all;
    const want = low(String(handle || '').replace(/^@/, '')), row = all.listings.find(x => low(x.h) === want);
    if (!row) throw new Say(Sx('SayThatIsNotAListingYourConnectionsBroughtIn', "That is not {a listing} your {connections} brought in"));
    const { st } = await begin(me), o = [...st.objs.values()].find(x => x.kind === 'Listings' && low(x.handle) === want), its = o ? (await tied(me)).get(o.id) || [] : [];
    return { ok: true, people: its.length ? its.map(({ lead, name, kind }) => ({ lead, name, kind })) : undefined, listing: row, fields: o ? await opened(st, o) : [], activated: o ? await activatedOn(st, await readerOf(me), o) : [], units: all.listings.filter(x => x.parent && low(x.parent.h) === want).map(x => ({ h: x.h, t: x.t, active: x.active, listed: x.listed })) };
  }
  // Where a listing is activated, read from Mench: for each connection that holds listings, what its last sync wrote
  // on this one. A PMS writes whether the listing is active and listed; a pricing tool (PriceLabs) is on a listing once
  // it has written its values on it, and writes whether it is sending prices. A connection that wrote nothing on this
  // listing does not have it. Each is a link by that connection, with its time.
  async function activatedOn(st, r, o) {
    const E = await engine.ids(), F = k => N(E.field.get(k)), kind = N(E.kind.get('Listings')), ids = [kind, F('Active'), F('Listed'), F('PriceSync')].filter(Boolean);
    const listers = await made('which of the connections ' + st.key + ' hold listings', async () => new Set((await mench.links(q, { entity_in: [kind, F('PriceSync')].filter(Boolean), entity_creator: st.keepers, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_creator AS creator')).map(x => N(x.creator))), { of: [], not: st.keepers });
    const conns = connOf(r), per = new Map();
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_out: o.id, entity_in: ids, entity_creator: st.keepers, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_creator AS creator, l.value, c.time', 'l.id DESC')) {
      const c = conns.get(N(l.creator)); if (!c) continue;
      const t = per.get(N(c.id)) || { at: l.time }; per.set(N(c.id), t);
      const key = N(l.entity_in) === F('Active') ? 'active' : N(l.entity_in) === F('Listed') ? 'listed' : N(l.entity_in) === F('PriceSync') ? 'sync' : '';
      if (key && t[key] === undefined) t[key] = yes(l.value);
    }
    const holds = c => [N(c.id), ...(c.kin || []).map(N)].some(k => listers.has(k));
    return r.conns.filter(c => per.has(N(c.id)) || holds(c)).map(c => { const t = per.get(N(c.id));
      return { h: c.handle, name: c.name, app: c.app ? c.app.name : '', has: !!t, active: t ? t.active ?? null : null, listed: t ? t.listed ?? null : null, sync: t ? t.sync ?? null : null, at: t ? t.at : undefined,
        on: !t ? false : t.sync !== undefined ? t.sync === true : t.active !== false }; });
  }
  async function reservation(me, handle) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayThatIsNotAReservationYourConnectionsBroughtI48c1', "That is not {a reservation} your {connections} brought in"));
    if (!(await ensure(st, ['listings', 'bookings'], 60000))) return waiting(st);
    const want = low(String(handle || '').replace(/^@/, '')), o = [...st.objs.values()].find(x => x.kind === 'Reservations' && low(x.handle) === want);
    if (!o) throw new Say(Sx('SayThatIsNotAReservationYourConnectionsBroughtI48c1', "That is not {a reservation} your {connections} brought in"));
    const guest = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests');
    const see = await eyes(me, r); return { ok: true, booking: see.row(o, bookingRow(st, o)), fields: see.fields(o, await opened(st, o)), about: [o.id, guest ? guest.id : 0].filter(Boolean) };      // (about: whose conversations the server looks for, then leaves out)
  }

  /* Ratings, the app born @Channels. Its main number is the rolling average: the mean of the last 100 ratings received, whatever
     the channel, out of 10 (every rating is kept from 1 to 10 whatever its booking site: five stars are doubled when a review is
     brought in). Four tabs:
       ratings      every rating received, the latest first, a batch at a time, narrowed by channel, connection or property
       connections  each connection read: how many ratings it brought in, and their average
       channels     each channel in use: how many active listings are on it, its ratings and their average
       properties   each active property (a single unit or a multi-unit, whose units' ratings count for it): its ratings,
                    their average, and the average on each channel
     A rating is a guest review these connections brought in that carries one: an intent in its guest's name, limited to its
     connection (apps/3900164.pmsimport.js), which names its listing, its booking site, its rating and when it was given with links. */
  const AVG = (sum, n) => n ? Math.round(sum / n * 100) / 100 : null;
  // What Ratings keeps on Mench besides the ratings: the patterns, each an entity under @RatingPatterns; the marker of a
  // suggested task; the lists a reason and a suggestion set aside stand on (listed.js); and what makes an intent a task
  async function ratingIds() {
    const got = await born.idsOf(q, ['ReviewCategories', 'RatingPatterns', 'RatingTask', 'RatingReason', 'RatingTaskDismissed', 'todo', 'Pending', 'Working', 'Finished', 'Cancelled']);
    const list = got.ratingpatterns ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: got.ratingpatterns, entity_type: INCLUDE, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about, ${born.BORN('u')} AS born`, listOrder.UNDER('l')) : [];
    const rated = got.reviewcategories ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: got.reviewcategories, entity_type: INCLUDE, alone: true }, `u.id, coalesce(nullif(u.name, ''), u.handle) AS name`, listOrder.UNDER('l')) : [];      // what a guest rates beside the whole stay
    const patterns = list.map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, about: u.about, key: RT.keyOf(u.born) })), ticks = new Map();
    // what stands under a pattern: words a guest can tick, each of which counts toward it
    for (const l of list.length ? await mench.links(q, { entity_in: list.map(u => u.id), entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_in, l.entity_out', 'l.id') : []) ticks.set(N(l.entity_out), [...(ticks.get(N(l.entity_out)) || []), N(l.entity_in)]);
    return { ticks, marker: N(got.ratingtask), reason: N(got.ratingreason), dismissed: N(got.ratingtaskdismissed), todo: N(got.todo), rated: new Map(rated.map(u => [N(u.id), u.name])), patterns, byId: new Map(patterns.map(x => [x.id, x])), byKey: new Map(patterns.map(x => [x.key, x])),
      states: new Map(['Pending', 'Working', 'Finished', 'Cancelled'].map(k => [N(got[k.toLowerCase()]), k]).filter(x => x[0])) };
  }
  // What was read of these ratings: the reasons each is mapped to, and the tasks suggested from it, by the rating's intent
  async function readOf(intents, K) {
    const reasons = new Map(), tasks = new Map(); if (!intents.length || !K.reason) return { reasons, tasks };
    for (const r of await q(`SELECT l.intent_in, l.entity_in, l.num, l.value FROM mench.active_links l WHERE ${onList('l', '$1')} AND l.intent_in = ANY($2::bigint[]) AND l.entity_in IS NOT NULL AND l.intent_out IS NULL ORDER BY l.id`, [K.reason, intents])) {
      const list = reasons.get(N(r.intent_in)) || []; list.push({ p: N(r.entity_in), feel: N(r.num) > 0 ? 1 : -1, why: String(r.value || '') }); reasons.set(N(r.intent_in), list); }
    if (!K.marker) return { reasons, tasks };
    const pats = K.patterns.map(x => x.id), states = [...K.states.keys()];
    for (const r of await q(`SELECT a.intent_out AS rating, p.id, p.hashtag, left(p.body, 900) AS body,
        (SELECT n.entity_in FROM mench.active_links n WHERE n.intent_in = p.id AND n.entity_in = ANY($3::bigint[]) AND n.entity_out IS NULL AND n.intent_out IS NULL ORDER BY n.id LIMIT 1) AS pattern,
        EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $4 AND t.entity_out IS NULL AND t.intent_out IS NULL) AS task,
        EXISTS (SELECT 1 FROM mench.active_links d WHERE ${onList('d', '$5')} AND d.intent_out = p.id) AS dismissed,
        (SELECT x.entity_out FROM mench.active_links x WHERE x.intent_out = p.id AND x.intent_in = p.id AND ${onLists('x', '$6::bigint[]')} ORDER BY x.id DESC LIMIT 1) AS state
      FROM mench.active_links m JOIN mench.active_links a ON a.intent_in = m.intent_in AND a.entity_type = $7 AND a.intent_out = ANY($2::bigint[]) JOIN mench.active_intents p ON p.id = m.intent_in
      WHERE m.entity_in = $1 AND m.intent_in IS NOT NULL AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY p.id`, [K.marker, intents, pats, K.todo || 0, K.dismissed || 0, states, REPLY])) {
      const list = tasks.get(N(r.rating)) || [], w = RT.taskWords(r.body);
      if (list.some(x => x.intent === N(r.id))) continue;
      list.push({ intent: N(r.id), tag: r.hashtag, title: w.title, what: w.what, p: N(r.pattern), state: r.task ? K.states.get(N(r.state)) || 'Pending' : r.dismissed ? 'dismissed' : 'suggested' }); tasks.set(N(r.rating), list); }
    return { reasons, tasks };
  }
  // Every rating these connections brought in, the latest first
  const ratingRows = st => made('the ratings the connections ' + st.key + ' brought in, beside their ' + [...st.loaded].sort().join(' and '), async () => {
    const E = await engine.ids(), kind = N(E.kind.get('GuestReviews')), rating = N(E.field.get('ReviewRating')), when = N(E.field.get('ReviewedAt')), came = N(E.field.get('ReviewPublishedAt')), rows = [];
    const K = await ratingIds(), skip = new Set([rating, kind, N(E.field.get('RatingOutOf')), N(E.field.get('MessageAt')), N(E.field.get('Language'))]);
    if (kind && rating) {
      const opts = await optionsOf(E), keeps = new Set(st.keepers);
      const got = await q(`SELECT DISTINCT ON (r.intent_in) r.intent_in AS intent, r.value, p.hashtag, p.entity_creator AS creator, left(p.body, 2400) AS body, (SELECT c.time FROM mench.interactions c WHERE c.id = r.intent_in) AS time,
          (SELECT json_agg(json_build_array(n.entity_in, n.value)) FROM mench.active_links n WHERE n.intent_in = r.intent_in AND n.entity_in IS NOT NULL AND n.entity_out IS NULL AND n.intent_out IS NULL) AS names
        FROM mench.active_links r JOIN mench.active_intents p ON p.id = r.intent_in
        WHERE r.entity_in = $1 AND r.entity_creator = ANY($3::bigint[]) AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL      -- (written by the connection that brought it in: anybody can write an intent that names a rating and a home)
          AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = r.intent_in AND k.entity_in = $2 AND k.entity_out IS NULL AND k.intent_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = r.intent_in AND w.entity_in = ANY($3::bigint[]) AND w.entity_out IS NULL AND w.intent_out IS NULL)
        ORDER BY r.intent_in, r.id DESC`, [rating, kind, st.keepers]);
      let work = 0;
      for (const r of got) {
        const value = num(r.value);
        if (value === null || value < 0 || value > 10) continue;
        const row = { intent: N(r.intent), tag: r.hashtag, value, at: 0, wrote: 0, came: 0, site: '', keeper: 0, listing: 0, booking: 0, guest: N(r.creator), words: RT.wordsOf(r.body), refs: [], sub: {}, ticked: [], reasons: [], tasks: [] };
        for (const [id, v] of r.names || []) {
          const u = N(id), o = st.objs.get(u);
          if (u === when || (came && u === came)) { const t = Date.parse(v); if (Number.isFinite(t)) row[u === when ? 'wrote' : 'came'] = t; }
          else if (K.rated.has(u)) { const x = num(v); if (x !== null) row.sub[u] = x; }
          else if (skip.has(u)) continue;
          else if (keeps.has(u)) row.keeper = row.keeper || u;
          else if (opts.has(u) && opts.get(u).choice === 'Channels') row.site = row.site || opts.get(u).name;
          else if (opts.has(u) && TICKED[opts.get(u).choice]) row.ticked.push({ id: u, name: opts.get(u).name, feel: TICKED[opts.get(u).choice] });
          else if (o && o.kind === 'Listings') row.listing = row.listing || u;
          else if (o && o.kind === 'Reservations') row.booking = row.booking || u;
          else if (row.refs.length < 16) row.refs.push(u);      // its reservation or its guest, where those are not read yet: placed when they are (tiesOf)
        }
        if (!row.wrote) row.wrote = row.came || new Date(r.time).getTime() || 0;      // one with no day of its own: when it was brought in
        row.at = SE.received(row.wrote, row.came);
        rows.push(row);
        if (++work % 2000 === 0) await breathe();
      }
      rows.sort((a, b) => b.at - a.at || b.intent - a.intent);
      const read = await readOf(rows.map(x => x.intent), K), none = (K.byKey.get(RT.NO_REASON) || {}).id;
      for (const x of rows) { const said = read.reasons.get(x.intent) || []; x.read = said.length > 0; x.reasons = RT.withTicks(said, x.ticked, K.ticks, none); x.tasks = read.tasks.get(x.intent) || []; }
    }
    return rows;
  }, { of: [], not: st.keepers });
  // the property a rating counts for: its listing, or the multi-unit that listing is a unit of
  const propertyOf = (st, id) => { const o = st.objs.get(id); if (!o || o.kind !== 'Listings') return null; return parentOf(st, o) || o; };
  // the connection a keeper stands for: itself, or the one that took an earlier connection to the same account over
  const connOf = r => { const m = new Map(); for (const c of r.conns) { m.set(N(c.id), c); for (const k of c.kin || []) if (!m.has(N(k))) m.set(N(k), c); } return m; };
  // the rolling average: the mean of the last hundred ratings received
  const rollingOf = rows => { const last = rows.slice(0, COUNTS.rolling); return { rating: AVG(last.reduce((t, x) => t + x.value, 0), last.length), of: last.length, total: rows.length }; };

  // a rating is read once its words are mapped to a pattern. One with no words has nothing to read where it is a 10, or where its guest ticked what was wrong
  const isRead = x => x.read || (!x.words && (x.value >= 10 || x.reasons.some(z => z.feel < 0)));
  // what a rating is tied to besides its property: its reservation and its guest, once those parts are read
  const tiesOf = (st, x) => { const near = x.refs.map(id => st.objs.get(id)).filter(Boolean);
    return { b: st.objs.get(x.booking) || near.find(o => o.kind === 'Reservations') || null, g: [st.objs.get(x.guest), ...near].find(o => o && PEOPLE.includes(o.kind)) || null }; };
  const day = v => String(v || '').slice(0, 10);
  // a rating as the page shows it. `full`: everything read of it, for its own window; `cols`: what the columns of the table say; otherwise what a line of a list needs. `by`: who cleaned before that stay (apps/3900252.cleaned.js)
  function ratingOut(st, x, K, { rank, counts, conns, propOf, by = [], full = false, cols = false }) {
    const o = propOf(x), c = conns.get(x.keeper), { b, g } = tiesOf(st, x), open = x.tasks.filter(t => t.state === 'suggested'), iso = t => t ? new Date(t).toISOString() : '';
    const pat = id => { const p = K.byId.get(id); return p ? { key: p.key, h: p.handle, name: p.name, cover: p.cover } : null; };
    const task = t => ({ tag: t.tag, title: t.title, what: full ? t.what : undefined, state: t.state, pattern: pat(t.p) || undefined });
    return { tag: x.tag, rank, counts, rating: x.value, at: iso(x.at), came: iso(x.came), wrote: iso(x.wrote), channel: x.site, guest: (g && g.f.FullName) || (b && b.f.GuestName) || '', words: full || cols ? x.words : x.words.slice(0, 700),
      listing: o ? { h: o.handle, t: titleOf(o) || '@' + o.handle } : null, connection: c ? { h: c.handle, name: c.name } : null,
      reservation: b ? { h: b.handle, code: b.f.ConfirmationCode || '', from: day(b.f.CheckInDate), to: day(b.f.CheckOutDate) } : null, person: g ? { h: g.handle, name: g.f.FullName || '@' + g.handle } : null,
      read: isRead(x), sub: (full || cols) && Object.keys(x.sub).length ? x.sub : undefined, ticked: (full || cols) && x.ticked.length ? x.ticked.map(t => ({ h: String(t.id), name: t.name, feel: t.feel })) : undefined, cleaned: by.length ? by.map(c => ({ tag: c.tag, by: c.by.map(({ id, ...u }) => u) })) : undefined,
      reasons: x.reasons.map(z => ({ ...(pat(z.p) || { key: '', name: '' }), feel: z.feel, why: full ? z.why : undefined })).filter(z => z.key),
      tasks: (full ? x.tasks : open.slice(0, 2)).map(task), open: open.length, made: x.tasks.filter(t => t.state !== 'suggested' && t.state !== 'dismissed').length };
  }
  const REVIEW_TABS = ['sentiment', 'ratings', 'listings', 'cleaners', 'patterns', 'connections', 'channels', 'filters'], listIn = v => String(v || '').split(',').map(x => low(x.trim().replace(/^@/, ''))).filter(Boolean);
  /* What a page of Reviews shows. Every tab is narrowed alike: `status` whose reviews, those of the listings Genie is on for, of the ones that are active and listed ('listed'), or of every one ('every'); `tag`, every one of
     these; `listing`, `channel`, `connection`, `cleaner`, any of these. They are ranked by when they were received, or by when they were written (`by`). What counts of them is the latest 10, 100 or 1,000 (`window`), or
     those of some days (`range`, or `from` and `to`). On Listings so many of each listing count (`each`), and the tabs that add everything up count all there are, until days are chosen */
  async function ratings(me, query = {}) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const tab = query.tab === 'properties' ? 'listings' : REVIEW_TABS.includes(query.tab) ? query.tab : 'ratings';
    if (query.property && !query.listing) query = { ...query, listing: query.property };
    const [tags, places, sites, sources$, hands] = ['tag', 'listing', 'channel', 'connection', 'cleaner'].map(k => listIn(query[k])), whose = hands.length > 0 || ['ratings', 'cleaners', 'filters'].includes(tab) || !!query.rating;
    // a rating's reservation and its guest are read with Reservations and People: the list does not wait long for them
    const tied = !whose ? true : await ensure(st, ['bookings', 'people'], query.rating || tab === 'cleaners' ? 8000 : 2500);
    const on = await genieOf(st), live = liveOf(st, on), every = (await ratingRows(st)).filter(x => x.listing), rows = every.filter(x => live(x.listing)), conns = connOf(r), K = await ratingIds();      // (every: whoever cleaned counts by all of theirs, those of a home Genie is on for no more too, as they see them themselves)
    const prop = new Map(); for (const x of every) if (!prop.has(x.listing)) prop.set(x.listing, propertyOf(st, x.listing));
    const propOf = x => (x.listing && prop.get(x.listing)) || null;
    // who cleaned the home before the guest of each came in: rating → [{ tag: the cleaning, by: [{ id, h, name, cover }] }]
    const stayOf = x => (tiesOf(st, x).b || {}).id || 0, who = !tied || !cleaned || !whose ? { stays: new Map(), people: [] } : await cleaned({ stays: every.map(stayOf).filter(Boolean), listings: tab === 'cleaners' ? [...st.objs.values()].filter(o => o.kind === 'Listings').map(o => o.id) : [], me });
    const byOf = x => who.stays.get(stayOf(x)) || [], cleanersOf = x => [...new Map(byOf(x).flatMap(c => c.by).map(u => [u.id, u])).values()];
    const size = RT.windowOf(query.window);
    // one rating, with everything read of it: where it stands among all of them, what it is tied to, why, and what to do
    if (query.rating) {
      const want = low(String(query.rating).replace(/^#/, '')), is = x => low(x.tag) === want, all = rows.some(is) ? rows : every, i = all.findIndex(is);
      if (i < 0) throw new Say(Sx('SayThatIsNotARatingOfYourListings', "That is not {a rating} of your {listings}"));
      return { ok: true, tied, window: size, rating: ratingOut(st, all[i], K, { rank: i + 1, counts: all === rows && i < size, conns, propOf, by: byOf(all[i]), full: true }) };
    }
    const status = ['listed', 'every'].includes(query.status) ? query.status : '', stands = o => !!o && (status === 'every' || (status === 'listed' ? !o.gone && counts_(o) : live(o.id)));
    const from = status === 'listed' ? every.filter(x => stands(propOf(x))) : status || hands.length || tab === 'cleaners' ? every : rows;
    const opts = tags.length || tab === 'filters' ? await optionsOf(await engine.ids()) : new Map(), wears = tags.map(id => low((opts.get(N(id)) || {}).name)).filter(Boolean), worn = o => (o && o.o.ListingTags) || [], wornBy = x => [...worn(st.objs.get(x.listing)), ...worn(propOf(x))], wearing = list => { const has = new Set(list.map(low)); return wears.every(t => has.has(t)); };
    const kept = from.filter(x => (!sites.length || sites.includes(low(x.site) || '-')) && (!sources$.length || sources$.includes(low((conns.get(x.keeper) || {}).handle))) && (!places.length || [propOf(x), st.objs.get(x.listing)].some(o => o && places.includes(low(o.handle))))
      && (!hands.length || cleanersOf(x).some(u => hands.includes(low(u.h)))) && (!wears.length || wearing(wornBy(x))));
    const byWritten = query.by === 'written', scope = byWritten ? SE.sorted(kept.map(x => ({ ...x, at: x.wrote })), 'wrote') : kept;
    const asked = query.range || query.from || query.to ? await ranges.resolve(q, born, { range: query.range, from: query.from, to: query.to, tz: query.tz }) : null; if (asked && !asked.ok) throw new Say(asked.error);
    const span = asked ? { from: asked.range.from, to: asked.range.to } : { size }, { on: now, before } = SE.split(scope, span), counted = new Set(now), summed = asked ? now : scope;
    // perfect and imperfect: a 10 out of 10, and everything else, among those that count
    const perfect = now.filter(x => x.value >= 10).length, titled = o => ({ h: o.handle, name: titleOf(o) || '@' + o.handle }), listed$ = h => [...st.objs.values()].find(o => o.kind === 'Listings' && low(o.handle) === h);
    const head = { ok: true, tab, by: byWritten ? 'written' : undefined, status: status || undefined, rolling: { rating: SE.average(now), of: now.length, total: scope.length }, mix: { perfect, imperfect: now.length - perfect }, spread: RT.spread(now), window: asked ? 0 : size, windows: RT.WINDOWS,
      over: { ranges: (asked ? asked.options : await ranges.list(q, born)).filter(o => !['today', 'yesterday'].includes(o.kind)).map(o => ({ h: o.handle, name: o.name, kind: o.kind })), range: asked ? asked.range.handle : undefined, custom: asked ? asked.range.kind === 'custom' || undefined : undefined, from: asked ? asked.range.since : undefined, to: asked ? asked.range.until : undefined },
      genie: on.size, empty: !rows.length || undefined, unread: rows.filter(x => !isRead(x)).length,
      chosen: { tag: tags.map(N).filter(id => opts.has(id)).map(id => ({ h: String(id), name: opts.get(id).name })), listing: places.map(listed$).filter(Boolean).map(titled), channel: sites.map(c => ({ h: c, name: (every.find(x => low(x.site) === c) || {}).site || '' })),
        connection: sources$.map(h => r.conns.find(c => low(c.handle) === h)).filter(Boolean).map(c => ({ h: c.handle, name: c.name })), cleaner: hands.map(h => who.people.find(u => low(u.h) === h) || { h, name: '@' + h }).map(u => ({ h: u.h, name: u.name })) } };
    if (tab === 'sentiment') {
      const wrote = SE.written(now, K.patterns.filter(p => p.key !== RT.NO_REASON)), out = x => ratingOut(st, x, K, { rank: 0, counts: true, conns, propOf });
      return { ...head, was: SE.says(before.length, now.length) ? { rating: SE.average(before), of: before.length } : undefined, categories: SE.categories(now, before), trend: SE.trend(now, { unit: query.unit, tz: query.tz }),
        ticked: (({ of, list }) => ({ of, list: list.map(({ id, ...t }) => ({ h: String(id), ...t, toward: (K.ticks.get(id) || []).map(p => K.byId.get(p).name) })) }))(SE.ticked(now)),
        written: { read: wrote.read, of: wrote.of.map(({ id, ...t }) => { const p = K.byId.get(id); return { key: p.key, h: p.handle, name: p.name, cover: p.cover, ...t }; }) }, worst: SE.worst(now).map(out),
        lowest: SE.lowest(now, x => (propOf(x) || {}).id || 0).map(({ id, ...t }) => ({ ...titled(st.objs.get(id)), ...t })) };
    }
    // what there is to narrow by, each with how many reviews it holds
    const tally = (list, keys) => { const m = new Map(); for (const x of list) for (const [k, as] of keys(x)) { const t = m.get(k) || { ...as, n: 0 }; t.n++; m.set(k, t); } return [...m.values()]; }, byName = (a, b) => listOrder.titles(a.name, b.name);
    if (tab === 'filters') {
      const named = new Map([...opts].filter(([, o]) => o.choice === 'ListingTags').map(([id, o]) => [low(o.name), { h: String(id), name: o.name }]));
      return { ...head, filters: { status: { '': rows.length, listed: every.filter(x => { const o = propOf(x); return !!o && !o.gone && counts_(o); }).length, every: every.length },
        tag: tally(from, x => [...new Set(wornBy(x).map(low))].filter(t => named.has(t)).map(t => [t, named.get(t)])).sort(byName),
        listing: tally(from, x => { const o = propOf(x); return o ? [[o.id, titled(o)]] : []; }).sort(byName), channel: tally(from, x => [[x.site, { h: low(x.site) || '-', name: x.site }]]).sort((a, b) => b.n - a.n || byName(a, b)),
        connection: tally(from, x => { const c = conns.get(x.keeper); return c ? [[c.id, { h: c.handle, name: c.name }]] : []; }).sort(byName), cleaner: tally(every, x => cleanersOf(x).map(u => [u.id, { h: u.h, name: u.name }])).sort(byName) } };
    }
    if (tab === 'ratings') {
      // A score, a pattern or "with a task" narrows what is shown, and every review keeps the number it has: so the ones that still count are seen among those that fit. In another order than by when they came,
      // and where days were chosen, only the ones that count are shown
      const score = RT.scoreOf(query), pat = K.byKey.get(low(query.pattern)) || null, feel = query.feel === 'praised' ? 1 : query.feel === 'lacking' ? -1 : 0, todo = query.todo === '1', tick = N(query.ticked) || 0, sort = SE.SORTS.includes(query.sort) || K.rated.has(N(query.sort)) ? query.sort : '', place = new Map(scope.map((x, i) => [x, i + 1]));
      const held = (query.inwindow === '1' || sort || asked ? now : scope).filter(x => RT.scoreFits(x.value, score) && (!pat || x.reasons.some(z => z.p === pat.id && (!feel || z.feel === feel))) && (!todo || x.tasks.some(t => t.state === 'suggested')) && (!tick || x.ticked.some(t => t.id === tick))), fit = sort ? SE.sorted(held, sort, query.turn === '1') : held;
      const skip = Math.max(0, Math.floor(N(query.skip))), page = fit.slice(skip, skip + ROWS.reviews);
      const untied = tied ? { reservation: scope.filter(x => !tiesOf(st, x).b).length, guest: scope.filter(x => !tiesOf(st, x).g).length } : undefined;
      const one = tick && every.flatMap(x => x.ticked).find(t => t.id === tick);
      return { ...head, ...(tick ? { ticked: one ? { h: String(tick), name: one.name, feel: one.feel } : { h: String(tick), name: '', feel: 0 } } : {}), shown: fit.length !== scope.length || undefined, tied, sort: sort || undefined, patterns: K.patterns.map(p => ({ key: p.key, name: p.name, n: scope.filter(x => x.reasons.some(z => z.p === p.id)).length })).filter(p => p.n),
        total: fit.length, of: scope.length, inWindow: fit.filter(x => counted.has(x)).length, average: SE.average(fit), untied, skip, more: skip + page.length < fit.length ? skip + page.length : undefined,
        rows: page.map(x => ratingOut(st, x, K, { rank: place.get(x), counts: counted.has(x), conns, propOf, by: byOf(x), cols: true })) };
    }
    // Patterns: what lies behind the ratings, added up. For each pattern, how many ratings found it lacking (and how many
    // of those are among the ones that count), how many praised it, the average of the ratings that found it lacking,
    // and the tasks suggested for it: still open, made, and done.
    if (tab === 'patterns') {
      const sum = new Map(K.patterns.map(p => [p.id, { lacking: 0, counting: 0, praised: 0, sum: 0, open: 0, made: 0, done: 0, last: 0, at: new Map(), fix: new Map() }]));
      // Across the board: for each pattern, the listings it was found lacking at most, and what was suggested for it most
      // often, the same words counted together however they were written
      const said = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      for (const x of summed) {
        for (const z of x.reasons) { const t = sum.get(z.p); if (!t) continue; if (z.feel > 0) t.praised++; else { t.lacking++; t.sum += x.value; if (counted.has(x)) t.counting++; if (x.at > t.last) t.last = x.at; const o = propOf(x); if (o) t.at.set(o.id, (t.at.get(o.id) || 0) + 1); } }
        for (const k of x.tasks) { const t = sum.get(k.p); if (!t) continue; if (k.state === 'suggested') t.open++; else if (k.state === 'Finished') t.done++; else if (k.state !== 'dismissed' && k.state !== 'Cancelled') t.made++;
          const w = said(k.title); if (w && k.state !== 'dismissed') { const f = t.fix.get(w) || { title: k.title, n: 0 }; f.n++; t.fix.set(w, f); } }
      }
      const top = (m, most) => [...m].sort((a, b) => (b[1].n ?? b[1]) - (a[1].n ?? a[1])).slice(0, most), ticks = SE.ticked(summed).list;
      return { ...head, read: summed.filter(isRead).length, total: summed.length,
        rows: K.patterns.map(p => { const t = sum.get(p.id); return { key: p.key, h: p.handle, name: p.name, cover: p.cover, about: p.about, lacking: t.lacking, counting: t.counting, praised: t.praised, rating: AVG(t.sum, t.lacking), open: t.open, made: t.made,
          fixes: top(t.fix, 3).map(([, f]) => ({ title: f.title, n: f.n })), at: top(t.at, 3).map(([id, n]) => { const o = st.objs.get(id); return o ? { h: o.handle, t: titleOf(o) || '@' + o.handle, n } : null; }).filter(Boolean), ticks: ticks.filter(k => (K.ticks.get(k.id) || []).includes(p.id)).map(({ id, ...k }) => ({ h: String(id), ...k })), done: t.done, last: t.last ? new Date(t.last).toISOString() : '' }; })
          .filter(x => x.lacking || x.praised || x.open || x.made || x.done).sort((a, b) => b.counting - a.counting || b.lacking - a.lacking || b.praised - a.praised || a.name.localeCompare(b.name)) };
    }
    // Cleaners: whoever did a cleaning at these homes, with the average of the latest ratings of the stays that followed, how all of those spread from 1 to 10, how many cleanings they did, and how those were found by whoever looked at one afterwards (`found`, apps/3900252.cleaned.js)
    if (tab === 'cleaners') {
      const last = RT.CLEANER, of = new Map(who.people.filter(u => !hands.length || hands.includes(low(u.h))).map(({ id, ...u }) => [id, { ...u, all: [], last: 0 }]));
      for (const x of summed) for (const u of cleanersOf(x)) { const t = of.get(u.id); if (t) { t.all.push(x); if (x.at > t.last) t.last = x.at; } }
      // each inspection with the home that was cleaned, as its reader calls it
      const told = f => f && { ...f, latest: f.latest.map(({ home, ...x }) => { const o = propertyOf(st, home); return { ...x, listing: o ? titleOf(o) || '@' + o.handle : undefined }; }) };
      return { ...head, last, rows: [...of.values()].map(({ all, last: at, found, ...u }) => ({ ...u, found: told(found), ratings: all.length, ...(r => ({ rating: r.rating, of: r.of }))(RT.rolling(all, last)), spread: RT.spread(all), last: at ? new Date(at).toISOString() : '' }))
        .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || b.ratings - a.ratings || b.done - a.done || listOrder.titles(a.name, b.name)) };
    }
    const sums = key => { const m = new Map(); for (const x of summed) { const k = key(x); if (k === null || k === undefined) continue; const t = m.get(k) || { n: 0, sum: 0, last: 0 }; t.n++; t.sum += x.value; if (x.at > t.last) t.last = x.at; m.set(k, t); } return m; };
    const iso = t => t ? new Date(t).toISOString() : '';
    if (tab === 'connections') {
      const by = sums(x => (conns.get(x.keeper) || {}).id ? N(conns.get(x.keeper).id) : null);
      return { ...head, rows: r.conns.filter(c => !sources$.length || sources$.includes(low(c.handle))).map(c => { const t = by.get(N(c.id)) || { n: 0, sum: 0, last: 0 }; return { h: c.handle, name: c.name, app: c.app ? c.app.name : '', ratings: t.n, rating: AVG(t.sum, t.n), last: iso(t.last) }; })
        .sort((a, b) => b.ratings - a.ratings || a.name.localeCompare(b.name)) };
    }
    // the properties: every listing that is not a unit of another, as its PMS says it stands. One where reservations wait for a home is none, and is here only where a guest rated a stay there
    const waits = await waitsAt(), props = [...st.objs.values()].filter(o => o.kind === 'Listings' && !o.gone && kindOfListing(o) !== 'sub' && !parentOf(st, o) && stands(o) && (!waits(o) || scope.some(x => propOf(x) === o)) && (!places.length || places.includes(low(o.handle))) && (!wears.length || wearing(worn(o)))), active = o => yes(o.f.Active) !== false, some = sites.length + sources$.length + hands.length > 0;
    if (tab === 'channels') {
      const by = sums(x => x.site), on = new Map();
      for (const o of props) if (active(o)) for (const c of new Set(o.o.Channels || [])) if (c) on.set(c, (on.get(c) || 0) + 1);
      const names = [...new Set([...(some ? [] : on.keys()), ...by.keys()])];
      return { ...head, rows: names.map(c => { const t = by.get(c) || { n: 0, sum: 0, last: 0 }; return { name: c, listings: on.get(c) || 0, ratings: t.n, rating: AVG(t.sum, t.n), last: iso(t.last) }; })
        .sort((a, b) => b.ratings - a.ratings || b.listings - a.listings || a.name.localeCompare(b.name)) };
    }
    // Listings: "every listing only occupies a single line ... all the channels are reflected in each column ... the
    // aggregate of their reviews, considering each property's last 10 reviews ... across different channels". Each listing:
    // the average of its latest `each` ratings from every channel, and on each channel the average of its latest `each`
    // ratings there, with how many made it. The rows are in the order of the listings' latest ratings; the columns are the
    // channels ratings came from, the most rated first.
    const each = RT.WINDOWS.includes(N(query.each)) ? N(query.each) : RT.WINDOWS[0], by = new Map();                                    // listing id → { all: [values, latest first], per: channel → [values], last }
    for (const x of summed) { const o = propOf(x); if (!o) continue; let t = by.get(o.id); if (!t) by.set(o.id, t = { all: [], per: new Map(), last: 0 });
      if (t.all.length < each) t.all.push(x.value); const c = t.per.get(x.site || '') || []; if (c.length < each) c.push(x.value); t.per.set(x.site || '', c); if (x.at > t.last) t.last = x.at; }
    const mean = list => list.length ? AVG(list.reduce((a, b) => a + b, 0), list.length) : null;
    const shown = props.filter(o => (active(o) && !some && !asked) || by.has(o.id));      // an active listing, and one no longer active that was rated; where the reviews themselves are narrowed, the ones they are of
    const seen = new Map(); for (const t of by.values()) for (const [c, list] of t.per) seen.set(c, (seen.get(c) || 0) + list.length);
    return { ...head, each, eaches: RT.WINDOWS, unplaced: summed.filter(x => !propOf(x)).length || undefined, columns: [...seen].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name),
      rows: shown.map(o => { const t = by.get(o.id) || { all: [], per: new Map(), last: 0 };
        return { h: o.handle, t: titleOf(o) || '@' + o.handle, where: [o.f.City, o.f.State || o.f.Country].filter(Boolean).join(', '), active: active(o) || undefined, multi: kindOfListing(o) === 'multi' || undefined,
          ratings: t.all.length, rating: mean(t.all), last: iso(t.last), per: Object.fromEntries([...t.per].map(([c, list]) => [c, { n: list.length, rating: mean(list) }])) }; })
      .sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0) || (b.last || '').localeCompare(a.last || '') || listOrder.titles(a.t, b.t)) };
  }
  // For the reader (apps/3900252.ratingsread.js): this member's ratings that are not read yet, the latest first, each with what is
  // asked about it and what a task suggested from it names; and the patterns they are mapped to
  async function ratingsToRead(me, most = 5000) {
    const { r, st } = await begin(me);
    if (!st || !(await ensure(st, ['listings', 'bookings', 'people'], 180000))) return null;
    const on = await genieOf(st), live = liveOf(st, on), rows = (await ratingRows(st)).filter(x => x.listing && live(x.listing)), conns = connOf(r), K = await ratingIds();
    const items = [];
    for (const x of rows) {
      if (isRead(x) || items.length >= most) continue;
      const c = conns.get(x.keeper), o = st.objs.get(x.listing), p = propertyOf(st, x.listing), { b, g } = tiesOf(st, x); if (!c) continue;
      // what a task suggested from it references, by id, as the rating itself does: its property, its reservation, its guest, and the connection it is limited to
      items.push({ intent: x.intent, tag: x.tag, value: x.value, site: x.site, words: x.words, sub: Object.fromEntries([...K.rated].filter(([id]) => x.sub[id] !== undefined).map(([id, name]) => [name, x.sub[id]])), place: (p && titleOf(p)) || (o && titleOf(o)) || '', limit: x.keeper, about: [o && o.id, b && b.id, g && g.id].filter(Boolean), had: x.tasks.length });
    }
    return { items, total: rows.length, K };
  }
  // For what ties a review to what it is of (apps/3904406.ties.js): every review of this member's homes, with the connection that brought it in, its stay, and what it complains of. Where it names no stay, `only` is the one it has to be of: the only stay at that home, booked where the
  // review was written, that had ended by then, half a year before it at most, and has no other review. null while they are being read
  async function reviewsOf(me) {
    const { r, st } = await begin(me); if (!st) return []; if (!(await ensure(st, ['listings', 'bookings', 'people'], 180000))) return null;
    const one = await homesOf(r, st), K = await ratingIds(), rows = (await ratingRows(st)).filter(x => x.listing && x.keeper).map(x => ({ x, b: tiesOf(st, x).b })), taken$ = new Set(rows.filter(y => y.b).map(y => y.b.id)), byHome = new Map(), half = 183 * 86400000;
    if (rows.some(y => !y.b)) for (const o of st.objs.values()) if (o.kind === 'Reservations' && !taken$.has(o.id) && standing.taken((o.o.ReservationStatus || [])[0])) for (const h of new Set(o.rel.filter(id => (st.objs.get(id) || {}).kind === 'Listings').map(id => one(id)))) { const l = byHome.get(h); if (l) l.push(o); else byHome.set(h, [o]); }
    return rows.map(({ x, b }) => {
      const fit = b ? [] : (byHome.get(one(x.listing)) || []).filter(o => { const z = Date.parse(day(o.f.CheckOutDate)); return z <= x.wrote && x.wrote - z < half && low((o.o.Channels || [])[0]) === low(x.site); });
      return { intent: x.intent, by: x.keeper, at: x.wrote, stay: b ? b.id : 0, from: b ? day(b.f.CheckInDate) : '', only: fit.length === 1 ? fit[0].id : 0, fit: fit.length, complaints: x.reasons.filter(z => z.feel < 0 && z.why && K.byId.has(z.p) && K.byId.get(z.p).key !== RT.NO_REASON).map(z => ({ p: z.p, name: K.byId.get(z.p).name, why: z.why })) }; });
  }
  // For Genie Billing (apps/5733853.js): every property of a company whose bill this member sees (billed) whose listing Genie was ever on for, with each
  // stretch it was on (a link from @GenieActivated, until it was taken back), the company of the connection that keeps it,
  // and whether a PMS keeps it or only a booking site connected straight; and the stays booked at each, before taxes. A
  // unit of a multi-unit Genie was on for earns for the multi-unit.
  async function billingOf(me, wait = 4000, every = false) {      // null while its listings and reservations are still being read after `wait` milliseconds; `every`: whichever space the member is in, and whoever runs it. `closed`: how many more companies they are in
    const { r, st } = await begin(me, every);
    if (!st) return { props: [], stays: [], companies: [] };
    if (!(await ensure(st, ['listings', 'bookings'], wait))) return null;
    const id = await genieId(), hist = new Map(), cmap = connOf(r);
    if (id) {
      const can = new Map();
      for (const x of await mench.interactions(q, { entity_in: id, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'c.id, c.entity_out, c.entity_creator AS creator, c.time, (SELECT v.time FROM mench.interactions v WHERE v.replaces = c.id ORDER BY v.id LIMIT 1) AS ended', 'c.id')) {
        const o = st.objs.get(N(x.entity_out)); if (!o || o.kind !== 'Listings') continue;
        const who = N(x.creator); if (!can.has(who)) can.set(who, new Set((await readerOf({ id: who })).keepers));
        if (![...o.keepers].some(k => can.get(who).has(k))) continue;      // as genieOf: only a member who reads the listing turns Genie on for it
        if (!hist.has(o.id)) hist.set(o.id, []);
        hist.get(o.id).push([new Date(x.time).getTime(), x.ended ? new Date(x.ended).getTime() : null]);
      }
    }
    const props = [];
    for (const [lid, iv] of hist) {
      const o = st.objs.get(lid), p = parentOf(st, o); if (p && hist.has(p.id)) continue;
      const keeps = [...o.keepers].map(k => cmap.get(k)).filter(Boolean), company = (keeps.find(c => c.company) || {}).company || 0;
      const direct = keeps.length > 0 && keeps.every(c => c.app && c.app.group === 'BookingChannels');
      props.push({ id: lid, h: o.handle, title: titleOf(o) || '@' + o.handle, kind: direct ? 'direct' : 'pms', company, via: [...new Set(keeps.map(c => c.name))].slice(0, 3), multi: kindOfListing(o) === 'multi', intervals: iv.sort((a, b) => a[0] - b[0]), on: iv.some(x => x[1] === null), currency: o.f.Currency || '' });
    }
    const of = new Set(props.map(p => p.id)), stays = [];
    let work = 0;
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !standing.taken((o.o.ReservationStatus || [])[0])) continue;
      let prop = 0;
      for (const id of o.rel) { const l = st.objs.get(id); if (!l || l.kind !== 'Listings') continue; if (of.has(l.id)) { prop = l.id; break; } const p = parentOf(st, l); if (p && of.has(p.id)) { prop = p.id; break; } }
      if (!prop) continue;
      stays.push({ prop, in: day(o.f.CheckInDate), out: day(o.f.CheckOutDate), gross: BILL.grossOf(o.f), currency: o.f.Currency || st.objs.get(prop).f.Currency || '' });
      if (++work % 2000 === 0) await breathe();
    }
    const all = new Set(r.conns.map(c => N(c.company)).filter(Boolean)), shown = every ? all : billed(r.conns, await spaces.of(me), me), own = new Set(props.filter(p => !p.company || shown.has(p.company)).map(p => p.id));
    return { props: props.filter(p => own.has(p.id)), stays: stays.filter(x => own.has(x.prop)), companies: [...shown], closed: all.size - shown.size };
  }
  // a task suggested from one of this member's ratings, by the hashtag of its intent: { rating, task } or null
  async function ratingTask(me, tag) {
    const { st } = await begin(me); if (!st || !(await ensure(st, ['listings'], 20000))) return null;
    const on = await genieOf(st), live = liveOf(st, on), want = low(String(tag || '').replace(/^#/, ''));
    for (const x of (await ratingRows(st)).filter(x => x.listing && live(x.listing))) { const t = x.tasks.find(k => low(k.tag) === want); if (t) return { rating: x, task: t, K: await ratingIds() }; }
    return null;
  }
  /* Channels (the app born @ListingChannels): the booking sites each listing Genie is on for is connected to, and whether each
     is live there and taking reservations. The more channels are live, the more the listings are seen, so the app's number is
     their total.

     A property is a listing Genie is on for that is not a unit of one it is on for too; a channel a unit is connected to
     counts for its property, and a channel counts once for a property however many connections lead to it. What is known
     of a channel on a property, from what the connections brought in:
       live    connected, and its listing is active in the PMS and listed on its channels (one the PMS did not say counts as on)
       off     connected, but its listing is not active in the PMS, or not listed: it takes no reservations there
       quiet   live, but no reservation came from it in the last WARNS.quiet days and none is ahead: one to look at
     with its page there, its rating (the average of that property's ratings from that channel, out of 10), when it last
     brought a reservation and how many confirmed stays are still ahead. `missing`: the channels other properties are
     on and this one is not. */
  // (a red ring, and "live, no reservation in 30 days" an orange one)
  // (by which site it is: Mench may call it otherwise than the import wrote it)
  const pageOn = (o, c, plan = null) => { const id = plan && plan.byName.get(c), set = id ? plan.seen.page.get(o.id + '|' + id) : null; if (set) return { url: set.url, set: true }; const k = siteKey(c), v = k === 'airbnb' ? o.f.AirbnbLink : k === 'bookingcom' ? o.f.BookingLink : k === 'vrbo' ? o.f.VrboLink : ''; return /^https:\/\//.test(v || '') ? { url: v } : v ? { id: String(v).replace(/^ID:\s*/, '') } : null; };
  // the properties Genie is on for, each with its units, and every listing of them by the property it counts for. `waits`: the listings that are none, where reservations wait for a home (waitsAt)
  function propertiesOf(st, on, waits) {
    const props = [...st.objs.values()].filter(o => { if (o.kind !== 'Listings' || !on.has(o.id) || waits(o)) return false; const p = parentOf(st, o); return !(p && on.has(p.id)); });
    const mine = new Map(props.map(o => [o.id, o])), units = new Map(props.map(o => [o.id, []]));
    for (const o of st.objs.values()) { if (o.kind !== 'Listings' || mine.has(o.id)) continue; const p = parentOf(st, o); if (p && units.has(p.id) && props.some(x => x.id === p.id)) { units.get(p.id).push(o); mine.set(o.id, p); } }
    return { props, units, mine };
  }
  // the channels a property is connected to: name → the listing that holds the connection (the property itself before a unit)
  const channelsOf = (o, units) => { const out = new Map(); for (const x of [o, ...units]) for (const c of x.o.Channels || []) if (c && !out.has(c)) out.set(c, x); return out; };
  const offWhy = x => yes(x.f.Active) === false ? 'inactive' : yes(x.f.Listed) === false ? 'unlisted' : '';
  // What the PMS says of each of a listing's connections to a booking site (@ChannelStatus: "hopper: ACTIVE", a line a site),
  // by which site it is, whatever it is called on Mench today (apps/3900264.bookings.js): "VRBO" and "Vrbo" are one
  const siteKey = standing.siteOf;
  const statesOf = x => new Map(String(x.f.ChannelStatus || '').split('\n').map(l => { const i = l.indexOf(':'); return i > 0 ? [siteKey(l.slice(0, i)), l.slice(i + 1).trim()] : null; }).filter(Boolean));
  // How a property stands on one channel: as its PMS says. Live where the PMS says that connection is live and the listing that
  // holds it is active and listed; not live where the listing that holds it is inactive or unlisted, or the PMS says the
  // connection is not live; needing attention where the PMS's word is neither.
  // Where the PMS says nothing of the connection (another PMS, or before Guesty was read again), it is live while its listing is.
  // { state: 'live' | 'attention' | 'off', why, pms: the PMS's own word }
  function chanOf(holder, name, plan = null) {
    const why = offWhy(holder), word = statesOf(holder).get(siteKey(name)) || '';
    if (why) return { state: 'off', why, pms: word || undefined };
    // two connections to one site ("NOT_STARTED, COMPLETED"): the best of them is how the site stands
    const said = word ? word.split(',').map(w => pmsSays(w)).sort((a, b) => ['live', 'attention', 'off'].indexOf(a) - ['live', 'attention', 'off'].indexOf(b))[0] : 'live';
    if (said !== 'live') return { state: said, why: 'pms', pms: word };
    // Live as the PMS says, and what its live page says: "If the website URL is not there, you should flag that listing
    // channel connection as needs attention ... You cannot verify the liveliness of the channel". So does a page the last
    // reading found gone or closed.
    if (plan) { const c = plan.byName.get(name), gone = c ? plan.seen.gone.get(holder.id + '|' + c) : null;
      if (gone) return { state: 'attention', why: 'gone', pms: word || undefined, gone: gone.said };
      const page = pageOn(holder, name, plan); if (!(page && page.url) && !(c && plan.pageless.has(c))) return { state: 'attention', why: 'nopage', pms: word || undefined };
      // a live rating a rule says asks for a reset: still live, and it needs one
      const s = c ? plan.seen.live.get(holder.id + '|' + c) : null, pct = s && s.n && s.rating !== null && s.of ? s.rating / s.of * 100 : null;
      // (never on a channel placed under @ChannelsWithoutReset: Airbnb, "very strict in listing resetting")
      if (pct !== null && !plan.resetless.has(c) && onChannel.says({ rating: pct }).includes('reset')) return { state: 'live', pms: word || undefined, reset: Math.round(pct) }; }
    return { state: 'live', pms: word || undefined };
  }
  // A property counts when Genie is on for it and its PMS has it active and listed. The rest are tucked away under the grid:
  // shown when asked for, with no expectation on them, and counted nowhere.
  const counts_ = o => yes(o.f.Active) === true && yes(o.f.Listed) === true;
  /* What each channel is expected of: "a checkbox underneath each channel ... when I activate a channel, it's expecting all the
     listings that qualify for that channel to be connected to that channel", and per cell "a customized override of whether
     that particular cell is not applicable, which means it would not count towards the overall channel data ... If it's a dash,
     it means that it's missing, so that missing is going to count towards the stats, but the N/A would not ... automatically,
     the listing should apply N/A to, for example, VRBO listings that are not entire homes". Each is said by an entity on
     Mench, under which it places whom it says it of, with the channel as the number of that link (listed.js):
       @ChannelNotCounted     of the space the member is in (their own entity for their personal one): it does not count
                              that channel, as a member says who reads that space's connections. Every channel the
                              connections brought in counts until it is unticked
       @ChannelNotApplicable  of a property: N/A on that channel, whatever the rule says
       @ChannelApplicable     of a property: it counts on that channel, whatever the rule says
       @ChannelTakesOnly      of a channel: a room type it takes (the number). A property whose room type (its own, else
                              its units') is none of them is N/A there by itself. Vrbo takes Entire Home/Apt.
     A link a member wrote counts when they read one of the connections that keep the property (or, for a channel, one of the
     space's), as Genie's switch. A channel that counts is expected on every property that qualifies: one missing from
     it counts against the score. */
  async function chanIds() {
    const got = await born.idsOf(q, ['ChannelDeactivated', 'ChannelNotApplicable', 'ChannelApplicable', 'ChannelAccepts', 'ChannelTask', 'ChannelTaskProjects', 'CompletedTasks', 'todo', 'ChannelLiveRating', 'ChannelPageGone', 'ChannelPage', 'ChannelsWithoutPages', 'ChannelsWithoutReset']).catch(() => ({}));
    return { live: N(got.channelliverating), gone: N(got.channelpagegone), page: N(got.channelpage), nopage: N(got.channelswithoutpages), noreset: N(got.channelswithoutreset), off: N(got.channeldeactivated), na: N(got.channelnotapplicable), yes: N(got.channelapplicable), takes: N(got.channelaccepts), task: N(got.channeltask), spaces: N(got.channeltaskprojects), done: N(got.completedtasks), todo: N(got.todo) };
  }
  async function planOf(st, r, me, props, units) {
    // Channels is set for a space (a channel ticked off there is off for its listings). With no space in use any more,
    // it reads what was set for any space the member's connections are shared with, and their own, and writes for the one
    // most of those connections are in (else the member's own)
    const counts = new Map(); for (const c of r.conns) for (const w of (c.spaces || [])) if (N(w) && N(w) !== me.id) counts.set(N(w), (counts.get(N(w)) || 0) + 1);
    const spaces = [...[...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([w]) => w), me.id], space = spaces[0];
    const K = await chanIds(), E = await engine.ids(), opts = await optionsOf(E);
    const byName = new Map(), name = new Map(), rooms = new Map();      // the channels by name and by id; the room types by id
    for (const [id, o] of opts) { if (o.choice === 'Channels') { if (!byName.has(o.name)) byName.set(o.name, id); name.set(id, o.name); } else if (o.choice === 'RoomType') rooms.set(id, o.name); }
    await standing.readSites(q, [...name.keys()]);
    const first = (((await onMench.tree(q, 'ChannelsFirst')) || {}).kids || []).map(x => x.id);      // the channels a grid begins with, in Mench's order
    const reads = new Map(), readsOf = async by => { if (!reads.has(by)) reads.set(by, new Set((await readerOf({ id: by })).keepers)); return reads.get(by); };
    const off = new Map();                                   // channel id → the links that unticked it for this space
    if (K.off) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: K.off, alone: true, entity_out: spaces }, 'l.id, l.num AS channel, l.entity_creator AS creator', 'l.id')) {
      const c = N(l.channel); if (!name.has(c)) continue;
      const can = await readsOf(N(l.creator)); if (!st.keepers.some(k => can.has(k))) continue;
      off.set(c, [...(off.get(c) || []), N(l.id)]);
    }
    const set = new Map();                                   // property id|channel id → { kind: 'na' | 'yes', links }: the newest stands
    const kinds = [K.na, K.yes].filter(Boolean), ids = props.map(o => o.id);
    if (kinds.length && ids.length) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: kinds, alone: true, entity_out: ids }, 'l.id, l.entity_in AS says, l.entity_out AS listing, l.num AS channel, l.entity_creator AS creator', 'l.id')) {
      const o = st.objs.get(N(l.listing)); if (!o) continue;
      const can = await readsOf(N(l.creator)); if (![...o.keepers].some(k => can.has(k))) continue;
      const key = o.id + '|' + N(l.channel), had = set.get(key) || { links: [] };
      had.links.push(N(l.id)); had.kind = N(l.says) === K.na ? 'na' : 'yes'; set.set(key, had);
    }
    // What the live pages said (a loop that references @LiveRatings), the pages found gone, and the page addresses members
    // gave: each said of a listing (the property or the unit that holds the connection) for a channel, the newest standing,
    // counted where its writer reads that listing's connections
    const seen = { live: new Map(), gone: new Map(), page: new Map() }, holders = [...new Set([...ids, ...props.flatMap(o => (units.get(o.id) || []).map(u => u.id))])];
    const seenKinds = [K.live, K.gone, K.page].filter(Boolean);
    if (seenKinds.length && holders.length) for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: seenKinds, alone: true, entity_out: holders }, 'l.id, l.entity_in AS says, l.entity_out AS listing, l.num AS channel, l.entity_creator AS creator, l.value, c.time', 'l.id')) {
      const o = st.objs.get(N(l.listing)); if (!o || !name.has(N(l.channel))) continue;
      const can = await readsOf(N(l.creator)); if (![...o.keepers].some(k => can.has(k))) continue;
      const k = o.id + '|' + N(l.channel), v = String(l.value || ''), at = l.time ? new Date(l.time).toISOString() : '';
      // (every link of a cell is kept, the newest standing: one written twice, as by two runs at once, is taken back whole)
      const says = N(l.says), was = (says === K.live ? seen.live : says === K.gone ? seen.gone : seen.page).get(k), links = [...((was && was.links) || []), N(l.id)];
      if (says === K.live) { const m = LIVE_SAID.exec(v); seen.live.set(k, { link: N(l.id), links, n: m ? Number(m[3]) || 0 : 0, rating: m ? Number(m[1]) : null, of: m ? Number(m[2]) : null, at, said: v }); }
      else if (says === K.gone) seen.gone.set(k, { link: N(l.id), links, said: v, at });
      else if (/^https:\/\/\S+$/.test(v)) seen.page.set(k, { link: N(l.id), url: v, at });
    }
    // the channels that give no page address (Hopper): live there with none
    const resetless = new Set(K.noreset ? (await mench.links(q, { entity_in: K.noreset, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out')).map(x => N(x.entity_out)) : []);
    const pageless = new Set(K.nopage ? (await mench.links(q, { entity_in: K.nopage, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out')).map(x => N(x.entity_out)) : []);
    const takes = new Map();                                 // channel id → the room types it takes
    if (K.takes && name.size) for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: K.takes, alone: true, entity_out: [...name.keys()] }, 'l.entity_out AS channel, l.num AS room')) {
      const c = N(l.channel); if (!takes.has(c)) takes.set(c, new Set()); takes.get(c).add(N(l.room)); }
    const roomId = new Map([...rooms].map(([id, n]) => [low(n), id]));
    const roomsOf = o => { const own = o.o.RoomType || []; return own.length ? own : [...new Set((units.get(o.id) || []).flatMap(u => u.o.RoomType || []))]; };
    // the rule of a channel on a property: true where it takes none of the property's room types (a property whose room type is not known qualifies)
    const ruled = (o, c) => { const t = takes.get(c); if (!t || !t.size) return false; const has = roomsOf(o).map(n => roomId.get(low(n))).filter(Boolean); return has.length > 0 && !has.some(x => t.has(x)); };
    // a cell: { na: 'set' | 'rule' | '', forced: a member said it counts, rule: the channel's rule would make it N/A }
    const cellOf = (o, chan) => { const c = byName.get(chan); if (!c) return { na: '' }; const s = set.get(o.id + '|' + c), rule = ruled(o, c);
      return s && s.kind === 'na' ? { na: 'set', rule } : s && s.kind === 'yes' ? { na: '', forced: true, rule } : { na: rule ? 'rule' : '', rule }; };
    const offNames = new Set([...off.keys()].map(c => name.get(c)));
    return { K, space, spaces, byName, name, first, rooms, off, offNames, set, takes, seen, pageless, resetless, cellOf, roomsOf };
  }
  /* Tasks from what needs attention. Each task Channels makes is an intent that references @todo, @ChannelTask, its property and
     its channel, written by the member and given to them (+@), in their Channels space in Tasks (an entity under @Space,
     listed under @ChannelTaskSpaces), private to that space. A task is open until its state is one @CompletedTasks lists
     (Finished, Cancelled); while one is open for a property and a channel, no other is made for them. */
  // this member's open Channels tasks, by property id|channel id → hashtag
  async function chanTasks(me, K, props, chans) {
    const out = new Map(); if (!K.task || !props.length || !chans.length) return out;
    const done = K.done ? (await mench.links(q, { entity_in: K.done, entity_type: INCLUDE, alone: true }, 'l.entity_out')).map(r => N(r.entity_out)) : [];
    const pids = new Set(props), cids = new Set(chans);
    for (const r of await mench.intents(q, { entity_creator: me.id, if: `p.id IN (SELECT m.intent_in FROM mench.active_links m WHERE m.entity_in = :task AND m.intent_in IS NOT NULL AND m.entity_out IS NULL AND m.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_out = p.id AND s.intent_in = p.id AND s.entity_type = ${LISTED} AND s.entity_out = ANY(:done::bigint[]))`, given: { task: K.task, done, x: [...pids, ...cids] } }, 'p.id, p.hashtag, (SELECT array_agg(x.entity_in) FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in = ANY(:x::bigint[]) AND x.entity_out IS NULL AND x.intent_out IS NULL) AS refs', 'p.id')) {
      const refs = (r.refs || []).map(N), pid = refs.find(x => pids.has(x)), cid = refs.find(x => cids.has(x));
      if (pid && cid) out.set(pid + '|' + cid, r.hashtag);
    }
    return out;
  }
  // what needs attention on a cell that counts: missing, not live, or a state the PMS does not call live; null when it is live
  const needOn = (o, units, name, plan = null) => { const holder = channelsOf(o, units.get(o.id) || []).get(name); if (!holder) return { kind: 'missing' }; const at = chanOf(holder, name, plan); return at.reset ? { kind: 'reset', reset: at.reset } : at.state === 'live' ? null : { kind: at.state, why: at.why, pms: at.pms, gone: at.gone }; };
  // Two rules beyond its word: a channel with confirmed reservations still ahead counts as live, whatever the PMS's word (Guesty says NOT_STARTED on
  //       an Airbnb listing that is taking bookings)
  //   a site Guesty calls DISCONNECTED and nothing else is one never set up (Google, on nearly every listing): not
  //       applicable, counted nowhere, unless reservations are ahead on it
  // ahead: property id|channel (lower case) → how many confirmed stays end after today
  function aheadOf(st, mine, today) {
    const out = new Map();
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue;
      const p = o.rel.map(id => mine.get(id)).find(Boolean), c = (o.o.Channels || [])[0], status = low((o.o.ReservationStatus || [])[0] || ''), end = day(o.f.CheckOutDate);
      if (!p || !c || !standing.sure(status) || !(end && end > today)) continue;
      const k = p.id + '|' + low(c); out.set(k, (out.get(k) || 0) + 1);
    }
    return out;
  }
  const asCounted = (at, ahead) => !at || at.state === 'live' ? at : ahead ? { ...at, state: 'live', why: 'ahead', ahead }
    : at.pms && String(at.pms).split(',').every(w => means('never', w, true)) ? { ...at, unset: true } : at;
  // The score: of the cells that count on the properties that count, how many are live. A cell counts where its channel
  // is not unticked for the space and it is not N/A; one the property is not connected to is missing, and counts against.
  // { total, of, each: property id → { live, need, missing, cells: name → { counts, na, forced, rule } } }
  function grade(st, plan, props, units, ahead = new Map()) {
    const each = new Map(), names = new Set();
    const conns = props.filter(counts_).map(o => { const ch = new Map([...channelsOf(o, units.get(o.id) || [])].map(([name, holder]) => [name, asCounted(chanOf(holder, name, plan), ahead.get(o.id + '|' + low(name)) || 0)])); for (const n of ch.keys()) names.add(n); return [o, ch]; });
    let total = 0, of = 0;
    for (const [o, ch] of conns) {
      const cells = {}, missing = []; let live = 0, need = 0;
      for (const n of names) {
        const c0 = plan.cellOf(o, n), at = ch.get(n), c = !c0.na && !c0.forced && at && at.unset ? { ...c0, na: 'unset' } : c0, counts = !c.na && !plan.offNames.has(n);
        cells[n] = { counts, na: c.na || undefined, forced: c.forced || undefined, rule: c.rule || undefined };
        if (!counts) continue;
        of++;
        if (at && at.state === 'live') { live++; if (at.reset) need++; } else { need++; if (!at) missing.push(n); }
      }
      total += live;
      each.set(o.id, { live, need, missing, cells });
    }
    return { total, of, names, each };
  }
  async function exposure(me, opts = {}) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const booked = await ensure(st, ['bookings'], 2500);      // the reservations say which channels bring them; without them yet, the page says so and asks again
    const on = await genieOf(st), { props, units, mine } = propertiesOf(st, on, await waitsAt()), today = day(opts.day) || await siteDay();
    const plan = await planOf(st, r, me, props, units), ahead = booked ? aheadOf(st, mine, today) : new Map(), score = grade(st, plan, props, units, ahead);
    const opened = await chanTasks(me, plan.K, props.map(o => o.id), [...plan.name.keys()]);
    const see = await eyes(me, r), key = (id, c) => id + '|' + low(c), came = new Map(); let anyBooking = false;
    if (booked) for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue;
      const p = o.rel.map(id => mine.get(id)).find(Boolean), c = (o.o.Channels || [])[0], status = low((o.o.ReservationStatus || [])[0] || '');
      if (!p || !c || !standing.taken(status)) continue;
      anyBooking = true;
      const t = came.get(key(p.id, c)) || { last: '', ahead: 0, n: 0, list: [] }, at = day(o.f.BookedAt) || day(o.f.CheckInDate), out = day(o.f.CheckOutDate);
      t.n++; if (at && at > t.last && at <= today) t.last = at; if (standing.sure(status) && out && out > today) t.ahead++;
      // for a quick look from the cell: "the last three reservations of that channel and the listing, with simply the dates,
      // the guest name, and the total of the reservation"; the latest booked first
      t.list.push({ h: o.handle, at, in: day(o.f.CheckInDate), out, guest: o.f.GuestName || '', total: see.pays(o) ? totalOf(o.f) : null, cur: o.f.Currency || '', status: (o.o.ReservationStatus || [])[0] || '' });
      came.set(key(p.id, c), t);
    }
    for (const t of came.values()) { t.list.sort((a, b) => (b.at || '').localeCompare(a.at || '') || (b.in || '').localeCompare(a.in || '')); t.list = t.list.slice(0, 3); }
    const rated = new Map(), all = new Map();                // property and channel → { n, sum }; property → { n, sum } over every channel
    for (const x of await ratingRows(st)) { const p = x.listing && mine.get(x.listing); if (!p) continue;
      const a = all.get(p.id) || { n: 0, sum: 0 }; a.n++; a.sum += x.value; all.set(p.id, a);
      if (x.site) { const t = rated.get(key(p.id, x.site)) || { n: 0, sum: 0 }; t.n++; t.sum += x.value; rated.set(key(p.id, x.site), t); } }
    const sums = new Map(), sumOf = c => { let t = sums.get(c); if (!t) sums.set(c, t = { name: c, listings: 0, live: 0, attention: 0, quiet: 0, soon: 0, off: 0, reset: 0, ratings: 0, sum: 0, ahead: 0, last: '', na: 0, expected: 0, missing: 0 }); return t; };
    for (const n of score.names) sumOf(n);
    const all_ = props.map(o => {
      const core = counts_(o), us = units.get(o.id) || [], g = score.each.get(o.id), chans = [...channelsOf(o, us)].map(([name, holder]) => {
        const at = asCounted(chanOf(holder, name, plan), ahead.get(o.id + '|' + low(name)) || 0), b = came.get(key(o.id, name)) || { last: '', ahead: 0, n: 0 }, rt = rated.get(key(o.id, name)) || { n: 0, sum: 0 }, cid = plan.byName.get(name), seen = cid ? plan.seen.live.get(holder.id + '|' + cid) : null;
        const made = day(holder.f.CreatedAt);      // a listing made in these days has had no time to be booked
        // quiet: live, and no reservation came from it in as many days as a rule names (90, or 30 as a first sign), and none is ahead. Said
        // beside it as the number of days; it is not a state, since the PMS says it is live
        const idle = at.state === 'live' && booked && anyBooking && !b.ahead;
        const for$ = idle ? Math.min(...[b.last, made].map(d => warns.past(d, today) ?? Infinity)) : null, calm = onChannel.says({ idle: for$ }), quiet = calm.includes('quiet') ? WARNS.quiet : calm.includes('fewer') ? WARNS.soon : 0;
        if (core) { const t = sumOf(name); t.listings++; if (g && g.cells[name] && g.cells[name].counts) { t[at.state]++; if (at.reset) t.reset++; if (quiet === WARNS.quiet) t.quiet++; else if (quiet) t.soon++; } t.ratings += rt.n; t.sum += rt.sum; t.ahead += b.ahead; if (b.last > t.last) t.last = b.last; }
        return { name, state: at.state, why: at.why, pms: at.pms, gone: at.gone, reset: at.reset, quiet: quiet || undefined, page: pageOn(holder, name, plan), live: seen ? { rating: seen.rating, of: seen.of, n: seen.n, at: seen.at } : undefined, ratings: rt.n, rating: AVG(rt.sum, rt.n), last: b.last, ahead: b.ahead, bookings: b.n, unit: holder.id !== o.id ? titleOf(holder) : undefined };
      }).sort((a, b) => a.name.localeCompare(b.name));
      if (core && g) for (const [n, c] of Object.entries(g.cells)) { const t = sumOf(n); if (c.na) t.na++; if (c.counts) t.expected++; }
      if (core && g) for (const n of g.missing) sumOf(n).missing++;
      const a = all.get(o.id) || { n: 0, sum: 0 }, names = [...new Set([...score.names, ...chans.map(c => c.name)])];
      // each cell's N/A and override, and the reservations it came with, for the cells there are
      const cell = {}; for (const n of names) { const c = g ? g.cells[n] : plan.cellOf(o, n), b = came.get(key(o.id, n)), task = opened.get(o.id + '|' + plan.byName.get(n));
        const x = { na: c.na || undefined, forced: c.forced || undefined, rule: c.rule || undefined, counts: core ? !!(c.counts) : undefined, last: b && b.last ? b.last : undefined, recent: b && b.list.length ? b.list : undefined, task: task || undefined };
        if (Object.values(x).some(v => v !== undefined)) cell[n] = x; }
      return { h: o.handle, t: titleOf(o) || '@' + o.handle, pic: /^https:\/\//.test(o.f.Picture || '') ? o.f.Picture : '', where: [o.f.City, o.f.State || o.f.Country].filter(Boolean).join(', '), type: kindOfListing(o), units: us.length, room: plan.roomsOf(o).join(', '),
        active: yes(o.f.Active), listed: yes(o.f.Listed), core, src: sources(r, o), channels: chans, live: g ? g.live : chans.filter(c => c.state === 'live').length, need: g ? g.need : 0, ratings: a.n, rating: AVG(a.sum, a.n), cell,
        missing: g ? g.missing : [] };
    }).sort((a, b) => listOrder.titles(a.t, b.t));
    const rows = all_.filter(x => x.core), tucked = all_.filter(x => !x.core);
    const names = [...sums.keys()].sort((a, b) => sums.get(b).listings - sums.get(a).listings || a.localeCompare(b));
    for (const x of tucked) { const has = new Set(x.channels.map(c => c.name)); x.missing = names.filter(c => !has.has(c)); }
    for (const x of all_) delete x.core;
    const na = rows.reduce((t, x) => t + Object.values(x.cell).filter(c => c.na).length, 0);
    return { ok: true, genie: props.length, counted: rows.length, total: score.total, connected: score.of, percent: score.of ? Math.round(score.total / score.of * 100) : null, average: rows.length ? Math.round(score.total / rows.length * 10) / 10 : null, quietDays: WARNS.quiet, soonDays: WARNS.soon, resetBelow: WARNS.reset, booked: booked || undefined,
      na, can: !me.viaKey && (await sets(me, r, 'MayChooseChannels')).any,
      channels: names.map(c => { const t = sums.get(c), id = plan.byName.get(c) || 0, takes = id && plan.takes.get(id) ? [...plan.takes.get(id)].map(x => plan.rooms.get(x)).filter(Boolean) : [];
        return { id, name: c, first: plan.first.indexOf(id) + 1 || undefined, own: siteKey(c) === 'direct' || undefined, on: !plan.offNames.has(c), listings: t.listings, live: t.live, attention: t.attention, quiet: t.quiet, soon: t.soon, off: t.off, reset: t.reset, na: t.na, expected: t.expected, missing: t.missing, percent: t.expected ? Math.round(t.live / t.expected * 100) : null,
          takes: takes.length ? takes : undefined, ratings: t.ratings, rating: AVG(t.sum, t.ratings), ahead: t.ahead, last: t.last }; }),
      tucked, rows };
  }
  // A channel ticked or unticked for the space a member is in, and the override of many cells at once, by a member signed in on
  // the site (server.js): { do: 'activate', channel: id, on, confirmed } or { do: 'cells', cells: [{ listing: handle, channel: id
  // }], set: 'auto' | 'na' | 'counts', confirmed }. What takes something back (a channel unticked, an override taken away) is
  // confirmed in a second step; an override is taken back by taking back every link that set it.
  // What a loop that references @LiveRatings opens (server.js, liveRatingsRun): for every listing Genie is on for, every
  // channel it is connected to with a page address, the listing that holds the connection and the address. And what it found,
  // written: a rating that changed, a page found gone, a page back. Written as the loop's writer, who reads these listings.
  async function liveTargets(me) {
    const { r, st } = await begin(me);
    if (!st || !(await ensure(st, ['listings'], 120000))) return null;
    const { props, units } = propertiesOf(st, await genieOf(st), await waitsAt()), plan = await planOf(st, r, me, props, units), out = [];
    // and each listing's license numbers, to look for on its live pages (Licenses)
    const reads = new Map(), readsOf = async by => { if (!reads.has(by)) reads.set(by, new Set((await readerOf({ id: by })).keepers)); return reads.get(by); };
    const lics = await licSeenOf(st, props, readsOf), src = await licSources(me, props);
    let nopage = 0;
    for (const o of props) for (const [name, holder] of channelsOf(o, units.get(o.id) || [])) {
      const cid = plan.byName.get(name); if (!cid) continue;
      const page = pageOn(holder, name, plan);
      if (!page || !page.url) { if (chanOf(holder, name, plan).why === 'nopage') nopage++; continue; }      // counted where it is live by its PMS, which is where it needs attention for want of one
      const c = src.of.get(o.id), t = c && c.perm !== 'none' ? licOf(st, licPms(o, units.get(o.id) || []), { of: x => x.f }) : null, find = t ? [t.local || '', t.fed || ''] : [];
      out.push({ listing: o.handle, title: titleOf(o) || o.handle, holder: holder.id, channel: name, cid, url: page.url, had: plan.seen.live.get(holder.id + '|' + cid) || null, gone: plan.seen.gone.get(holder.id + '|' + cid) || null,
        find, licSeen: lics.seen.get(holder.id + '|' + cid) || null });
    }
    return { targets: out, nopage, K: plan.K };
  }
  // What is said of a listing or a space for a channel, written, and what no longer holds taken back, all of it or none. Each row:
  // { says, of, to, v }: the field, whom it says it of, the channel and the value; or { d }: a link to take back
  const LIVE_SAID = /^(\d+(?:\.\d+)?)\/(\d+) (\d+)$/;        // a live rating as its value has it: "4.87/5 213", the last the number of reviews
  const saidOfChannels = (site, me, rows) => together(pool, async run => {
    for (const part of slices(rows, 300)) await mench.writeAll(run, site.id, me.id, part.map(x => (x.d ? { type: REMOVAL, replaces: x.d } : { type: INCLUDE, entity_in: x.says, entity_out: x.of, num: x.to, value: x.v })));
  });
  // found: [{ holder, cid, had, gone, read: { rating, of, n } | null, gone$: what the page said when it is gone | '' }]
  async function setLive(site, me, found) {
    const K = await chanIds(), L = await licIds(); if (!K.live || !K.gone) return { changed: 0, gone: 0, back: 0 };
    const rows = []; let changed = 0, gone = 0, back = 0, shown = 0, missing = 0;
    for (const f of found) {
      // what the page showed of the listing's license numbers: written again only when that changed (f.shows: [local, other])
      if (L.seen && f.find && f.find.some(Boolean) && Array.isArray(f.shows)) {
        const v = f.find.filter(Boolean).join(' '), n = (f.find[0] && f.shows[0] ? 1 : 0) + (f.find[1] && f.shows[1] ? 2 : 0), all = (!f.find[0] || f.shows[0]) && (!f.find[1] || f.shows[1]);
        if (all) shown++; else missing++;
        if (!f.licSeen || f.licSeen.value !== v || f.licSeen.num !== n) { if (f.licSeen) rows.push({ d: f.licSeen.link }); rows.push({ says: L.seen, of: f.holder, to: f.cid, v: n + ' ' + v }); }
      }
      if (f.read) {
        const v = (f.read.n ? f.read.rating + '/' + f.read.of : '0/' + f.read.of) + ' ' + (f.read.n || 0);
        const twice = f.had && f.had.links && f.had.links.length > 1;
        if (!f.had || f.had.said !== v || twice) { if (f.had) for (const d of f.had.links || [f.had.link]) rows.push({ d }); rows.push({ says: K.live, of: f.holder, to: f.cid, v }); if (!twice || f.had.said !== v) changed++; }
        if (f.gone) { for (const d of f.gone.links || [f.gone.link]) rows.push({ d }); back++; }
      } else if (f.goneSaid && !f.gone) { rows.push({ says: K.gone, of: f.holder, to: f.cid, v: f.goneSaid }); gone++; }
      else if (f.goneSaid && f.gone && f.gone.links && f.gone.links.length > 1) for (const d of f.gone.links.slice(0, -1)) rows.push({ d });      // gone still, written twice: one stands
    }
    if (!rows.length) return { changed, gone, back, shown, missing };
    await saidOfChannels(site, me, rows);
    log('[channels] the live pages read for member ' + me.id + ': ' + changed + ' ratings changed, ' + gone + ' pages gone, ' + back + ' back, license numbers shown on ' + shown + ' and not on ' + missing + ', in ' + rows.length + ' interactions');
    return { changed, gone, back, shown, missing };
  }
  /* Licenses. The listings that count, as in Channels (Genie on, active and listed in the PMS), each with its license as its PMS
     holds it (PMSLicenses, a part of each listing, read through a connection given Read or Read and write for it): its local and
     its provincial or federal number, when it expires, who holds it (by the name the PMS gives, found among the team entities and
     home owners), and the holder's email and phone.
     "The only way you want to allow the entity to set the license is if you can sync it back to the PMS": a license is changed
     here only through a connection given Read and write whose PMS takes the change (apps/3900164.js licensing); everywhere else it
     is read only, and changed at the PMS, then synchronized. Against the three channels that show a listing's registration:
     where it is on each, how it stands there, and what the live page showed of the numbers (LicenseSeen, from the loop). */
  const licChannels = async () => { const list = ((await onMench.tree(q, 'LicenseChannels')) || {}).kids || []; await standing.readSites(q, list.map(x => x.id)); return list.map(x => [siteKey(x.name), x.name]); };      // the channels that show a license, as Mench lists them
  const licIds = async () => { const got = await born.idsOf(q, ['Licenses', 'LicenseSeen']); return { app: N(got.licenses), seen: N(got.licenseseen) }; };
  // holder id|channel id → what the live page showed of the license numbers (the loop's LicenseSeen), counted where its writer reads the listing
  async function licSeenOf(st, props, readsOf) {
    const L = await licIds(), seen = new Map(), ids = [...new Set(props.flatMap(o => [o.id, ...[...st.objs.values()].filter(u => u.kind === 'Listings' && parentOf(st, u) && parentOf(st, u).id === o.id).map(u => u.id)]))];
    if (!L.seen || !ids.length) return { L, seen };
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: L.seen, alone: true, entity_out: ids }, 'l.id, l.entity_out AS listing, l.num AS channel, l.entity_creator AS creator, l.value, c.time', 'l.id')) {
      const o = st.objs.get(N(l.listing)); if (!o) continue;
      const can = await readsOf(N(l.creator)); if (![...o.keepers].some(k => can.has(k))) continue;
      const [, n = '0', v = ''] = /^(\d) ([\s\S]*)$/.exec(String(l.value || '')) || [];      // which of the two numbers the page showed (1 the local one, 2 the other, 3 both), then the numbers looked for
      seen.set(o.id + '|' + N(l.channel), { link: N(l.id), num: N(n), value: v, at: l.time ? new Date(l.time).toISOString() : '' });
    }
    return { L, seen };
  }
  // What the PMS holds of a listing's licensing (apps/43017.js licenseOf): on the property, or where it holds none, on the first
  // of its units that does. null where it holds nothing.
  const LIC_PMS = ['LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration'];
  const licPms = (o, us) => { const x = [o, ...us].find(u => LIC_PMS.some(k => u.f[k])); if (!x) return null; const f = x.f;
    return { number: f.LicenseNumber || '', booking: f.BookingLicenseNumber || '', reg: f.BookingRegistration || '', expires: day(f.BookingLicenseExpires) || '', holder: f.BookingLicenseHolder || '', exempt: f.BookingLicenseExempt || '',
      airbnb: String(f.AirbnbRegistration || '').split('\n').map(x => x.trim()).filter(Boolean),
      // what the city's own list says of that number, where one is connected (3900164.said.js), and whether it means that the license stands (theirwords.js): one that waits, was cancelled or is not on it does not
      city: f.CityLicenseState ? { state: f.CityLicenseState, until: day(f.CityLicenseUntil) || '', holder: f.CityLicenseHolder || '', stands: !theirWords.wordsOf('stands').length || means('stands', f.CityLicenseState, true) } : undefined }; };
  const bare = v => low(v).replace(/[^a-z0-9]/g, '');
  // the team entity or home owner whose name is the one the PMS gives (its words, in any order and case): one alone, or none
  const holderNamed = (st, name) => { const want = words(name).sort().join(' '); if (!want) return null;
    const hits = [...st.objs.values()].filter(p => (p.kind === 'TeamUsers' || p.kind === 'HomeOwners') && words(p.f.FullName || p.f.BusinessName || '').sort().join(' ') === want);
    return hits.length === 1 ? hits[0] : hits.find(p => p.kind === 'HomeOwners') || hits[0] || null; };
  // The license, as the PMS holds it: its local number (the one Booking.com was given, else the PMS's own, the other kept when
  // they differ), its provincial registration, when it ends (as the city says, else as Booking.com was told), and who holds it. null where the PMS holds no number.
  const licOf = (st, g, see) => { if (!g) return null; const local = g.booking || g.number, fed = g.reg; if (!local && !fed) return null;
    const named = g.holder || (g.city && g.city.holder) || '', p = named ? holderNamed(st, named) : null;      // (the city names whoever holds it, where the PMS does not)
    return { local, also: g.booking && g.number && bare(g.booking) !== bare(g.number) ? g.number : '', fed, localExp: (g.city && g.city.until) || g.expires, city: g.city,
      holder: p ? { h: p.handle, name: p.f.FullName || p.f.BusinessName || '@' + p.handle, kind: p.kind, email: see.of(p).Email || '', phone: see.of(p).Phone || '' } : named ? { h: '', name: named, kind: '' } : null }; };
  const licState = (t, g, today) => {
    if (!t) return g && g.exempt ? 'exempt' : 'none';
    const d = t.localExp, gone = warns.past(d, today);
    if (gone !== null && gone > 0) return 'expired'; if (t.city && !t.city.stands) return 'cityno';      // (what the city says goes before a day it may still have)
    return gone !== null && warns.of('Licenses').says({ left: -gone }).includes('renew') ? 'soon' : 'ok';
  };
  // where each listing's license comes from: the first connection that brought it in and reads licenses, else the first that
  // brought it in (its licenses not read). Map(listing id → connection) and the connections, as apps/3900164.js licensing gives them.
  async function licSources(me, props) {
    const conns = licensing ? await licensing.conns(me).catch(() => []) : [], out = new Map();
    for (const o of props) { const keep = [...o.keepers], c = conns.find(x => keep.includes(x.id) && x.perm !== 'none') || conns.find(x => keep.includes(x.id)); if (c) out.set(o.id, c); }
    return { conns, of: out };
  }
  async function licenses(me, opts = {}) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, rows: [] };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const people = await ensure(st, ['people'], 2500);
    const on = await genieOf(st), { props, units } = propertiesOf(st, on, await waitsAt()), plan = await planOf(st, r, me, props, units), today = day(opts.day) || await siteDay();
    const reads = new Map(), readsOf = async by => { if (!reads.has(by)) reads.set(by, new Set((await readerOf({ id: by })).keepers)); return reads.get(by); };
    const { seen } = await licSeenOf(st, props, readsOf), counted$ = props.filter(counts_), src = await licSources(me, counted$), shows = await licChannels();
    // each listing's page at its PMS, where a member changes its license
    const pages = new Map();
    if (licensing) for (const c of src.conns.filter(x => x.page)) { const objs = counted$.filter(o => src.of.get(o.id) === c).map(o => o.id); if (objs.length) for (const [k, v] of await licensing.pages(me, c.id, objs).catch(() => new Map())) pages.set(k, v); }
    const sum = { total: 0, licensed: 0, missing: 0, soon: 0, expired: 0, cityno: 0, unseen: 0, exempt: 0, unread: 0, editable: 0 };      // (missing, not none: none says a member reads no connection)
    const see = await eyes(me, r), hold = await tied(me), as$ = name => words(name).sort().join(' '), holderOf = (o, t) => { const p = t && !(t.holder && t.holder.h) ? (hold.get(o.id) || []).find(x => x.kind === 'LicenseHolders' && (!t.holder || as$(x.name) === as$(t.holder.name))) : null; if (p) t.holder = { h: p.lead, name: p.name, kind: p.kind, email: (see.some && p.email) || '', phone: (see.some && p.phone) || '' }; return t; };      // (whom the member tied to the home, where the PMS names nobody, or them)
    const rows = counted$.map(o => {
      const c = src.of.get(o.id) || null, reads$ = !!(c && c.perm !== 'none'), g = reads$ ? licPms(o, units.get(o.id) || []) : null, t = holderOf(o, licOf(st, g, see)), state = reads$ ? licState(t, g, today) : 'unread', chans = channelsOf(o, units.get(o.id) || []);
      const channels = shows.map(([key, label]) => {
        const name = [...chans.keys()].find(n => siteKey(n) === key), holder = name ? chans.get(name) : null, cid = name ? plan.byName.get(name) : null;
        if (!holder) return { key, name: label, on: false };
        const at = chanOf(holder, name, plan), page = pageOn(holder, name, plan), s = cid ? seen.get(holder.id + '|' + cid) : null, want = t ? [t.local, t.fed].filter(Boolean) : [];
        // what the live page showed of the numbers it has now: a reading of other numbers says nothing of these
        const looked = s && want.length && s.value === want.join(' ') ? { local: !!(s.num & 1) || !t.local, fed: !!(s.num & 2) || !t.fed, at: s.at } : null;
        return { key, name, on: true, state: at.state, why: at.why, page: page && page.url ? page.url : '', seen: looked || undefined };
      });
      sum.total++; sum[licenseCounts(state)]++;
      if (state === 'soon') sum.soon++; if (c && c.can) sum.editable++;
      if (t && channels.some(x => x.on && x.seen && !(x.seen.local && x.seen.fed))) sum.unseen++;
      return { h: o.handle, t: titleOf(o) || '@' + o.handle, where: [o.f.City, o.f.State || o.f.Country].filter(Boolean).join(', '), room: plan.roomsOf(o).join(', '), state,
        license: t || null, pms: g || undefined, channels,
        from: c ? { conn: c.handle, name: c.name, pms: c.pms, perm: c.perm, can: c.can || undefined, keys: c.can && c.keys.length ? c.keys : undefined, writes: c.writes || undefined, url: pages.get(o.id) || '' } : null };
    }).sort((a, b) => listOrder.titles(a.t, b.t));
    const counts$ = sum.total - sum.exempt;
    return { ok: true, today, soonDays: WARNS.license, people: !!people, ...sum, percent: counts$ > 0 ? Math.round(sum.licensed / counts$ * 100) : null, can: !me.viaKey,
      // the connections the licenses come from: what each may do with them, and whether it is reading them right now
      sources: src.conns.filter(c => [...src.of.values()].includes(c)).map(c => ({ conn: c.handle, name: c.name, pms: c.pms, perm: c.perm, writes: c.writes, can: c.can, own: c.own, running: c.running })),
      syncing: src.conns.some(c => c.running && c.perm !== 'none') || undefined, rows };
  }
  /** Whom the listings of a member name as the holder of their license, each once, with those listings: [{ values: { name, email, phone }, homes }]. None while the listings are being read */
  async function heldBy(me) {
    const r = await licenses(me), by = new Map(); for (const x of (r && r.rows) || []) { const w = x.license && x.license.holder; if (!w || w.kind === 'LicenseHolders') continue; const k = words(w.name).sort().join(' '), had = by.get(k); if (had) had.homes.push(x.h); else by.set(k, { values: { name: w.name, email: w.email || '', phone: w.phone || '' }, homes: [x.h] }); }
    return [...by.values()];
  }
  // Who can hold a license: the team entities and home owners the member's connections brought in, the listing's own owners
  // first, each with their email and phone
  async function licenseHolders(me, query = {}) {
    const { r, st } = await begin(me), see = st && await eyes(me, r);
    if (!st) return { ok: true, rows: [] };
    if (!(await ensure(st, ['people', 'listings'], 20000))) return waiting(st);
    const o = query.listing ? [...st.objs.values()].find(x => x.kind === 'Listings' && low(x.handle) === low(String(query.listing).replace(/^@/, ''))) : null;
    const own = new Set(o ? [o, ...[...st.objs.values()].filter(u => u.kind === 'Listings' && parentOf(st, u) && parentOf(st, u).id === o.id)].flatMap(x => x.rel) : []);
    const asked = words(String(query.q || '').slice(0, 120)), rows = [];
    for (const p of st.objs.values()) {
      if (p.kind !== 'TeamUsers' && p.kind !== 'HomeOwners') continue;
      const f = see.of(p), name = f.FullName || f.BusinessName || f.Company || f.Email || f.Phone || ''; if (!name) continue;
      if (asked.length) { const hay = words([f.FullName, f.BusinessName, f.Company, f.Email, f.Phone, String(f.Phone || '').replace(/\D/g, '')].filter(Boolean).join(' ')).join(' '); if (!asked.every(w => hay.includes(w))) continue; }
      rows.push({ h: p.handle, name, kind: p.kind, email: f.Email || '', phone: f.Phone || '', owns: own.has(p.id) || undefined });
    }
    rows.sort((a, b) => (b.owns ? 1 : 0) - (a.owns ? 1 : 0) || (a.kind === b.kind ? 0 : a.kind === 'HomeOwners' ? -1 : 1) || listOrder.names(a.name, b.name));
    return { ok: true, rows: rows.slice(0, COUNTS.offered), more: rows.length > COUNTS.offered || undefined };
  }
  // A listing's license changed, where its connection may send the change to its PMS (licensing conns: can): body { listing,
  // set: { a license field's key → its new value } }, sent as the PMS takes it and read back from it. Anywhere else it is read
  // only: changed at the PMS, then synchronized.
  async function setLicense(site, me, body = {}) {
    const { st } = await begin(me);
    if (!st) throw new Say(Sx('SayYouReadNoListingsYetConnectAPMSFirst7bfs', "You read no {listings} yet: connect {a PMS} first"));
    if (!(await ensure(st, ['listings'], 60000))) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const { props } = propertiesOf(st, await genieOf(st), await waitsAt()), o = props.find(x => low(x.handle) === low(String(body.listing || '').replace(/^@/, '')));
    if (!o) throw new Say(Sx('SayThatIsNotAListingGenieIsOnForThatYouRead0xvf', "That is not {a listing} {Genie} is on for that you read"));
    const c = (await licSources(me, [o])).of.get(o.id);
    if (!c) throw new Say(Sx('SayNoneOfYourConnectionsReadsThisListingsLicens65z9', "None of your {connections} reads this {listing}'s {license}"));
    if (!c.can) throw new Say(c.perm === 'none' ? Sx('SayDoesNotReadLicensesGiveItReadInItsSettingsFi1qdt', "{} does not read {licenses}: give it {Read} in its settings first", '@' + c.handle) : c.writes ? Sx('SayOnlyReadsLicensesGiveItReadAndWriteInItsSett7xle', "{} only reads {licenses}: give it {Read and write} in its settings to change one here", '@' + c.handle)
      : Sx('SayDoesNotTakeAChangeOfALicenseFromMenchChangeI6u1g', "{} does not take a change of {a license} from {Mench}: change it in {}, then {[Synchronize]}", c.pms, c.pms));
    const set = {}; for (const [k, v] of Object.entries(body.set && typeof body.set === 'object' ? body.set : {}).slice(0, 12)) if (LIC_PMS.includes(k)) set[k] = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const changed = await licensing.change(site, me, o.id, set);
    log('[licenses] member ' + me.id + ' changed the license of listing ' + o.id + ' through @' + c.handle + ': ' + changed + ' interactions, waiting to be sent');
    return { ok: true, changed };
  }
  // Synchronize: every listing's license read again now from its PMS, through each of the member's connections that reads them
  async function syncLicenses(site, me) {
    if (!licensing) throw new Say(Sx('SayLicensesCannotBeSynchronizedOnThisServer', "{Licenses} cannot be synchronized on this server"));
    return { ok: true, ...(await licensing.sync(site, me)) };
  }
  // The resets asked for, made into tasks by themselves: every cell that counts and needs a reset, with no task open for it,
  // given to the member in their Channels space as the Needs attention window makes them. Run after the live pages are read.
  async function resetTasks(site, me) {
    const { r, st } = await begin(me);
    if (!st || !(await ensure(st, ['listings'], 60000))) return { made: 0 };
    const { props, units } = propertiesOf(st, await genieOf(st), await waitsAt()), plan = await planOf(st, r, me, props, units), cells = [];
    for (const o of props.filter(counts_)) for (const [name, holder] of channelsOf(o, units.get(o.id) || [])) {
      const c = plan.cellOf(o, name); if (c.na || plan.offNames.has(name)) continue;
      if (chanOf(holder, name, plan).reset) cells.push({ listing: o.handle, channel: plan.byName.get(name) });
    }
    return cells.length ? chanTasksMake(site, me, plan, props, units, { cells }) : { made: 0 };
  }
  async function setChannels(site, me, body = {}) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayYouReadNoListingsYetConnectAPMSFirst7bfs', "You read no {listings} yet: connect {a PMS} first"));
    if (!(await ensure(st, ['listings'], 60000))) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    const K = await chanIds();
    if (!K.off || !K.na || !K.yes) throw new Say(Sx('SayChannelsCannotBeSetOnThisMenchYet3tcq', "{Channels} cannot be set on this {Mench} yet"));
    const { props, units } = propertiesOf(st, await genieOf(st), await waitsAt()), plan = await planOf(st, r, me, props, units), may = await sets(me, r, 'MayChooseChannels');
    const rows = [], mineOf = async (of, to, says) => (await mench.links(q, { entity_type: INCLUDE, entity_in: says, alone: true, entity_out: of, num: to, entity_creator: me.id }, 'l.id')).map(x => N(x.id));
    let said = {};
    if (body.do === 'activate') {
      const cid = N(body.channel); if (!plan.name.has(cid)) throw new Say(Sx('SayThatIsNotAChannel', "That is not {a channel}"));
      may.only(props);      // a channel is counted, or not, for every property at once
      const want = body.on === true || body.on === 'true';
      if (want) { for (const d of new Set([...(plan.off.get(cid) || []), ...(await mineOf(plan.space, cid, [K.off]))])) rows.push({ d }); }
      else {
        if (body.confirmed !== true) throw new Say(Sx('SayTurningAChannelOffIsConfirmedInASecondStep', "Turning {a channel} off is confirmed in a second step"));
        if (!plan.off.has(cid)) rows.push({ says: K.off, of: plan.space, to: cid });
      }
      said = { channel: plan.name.get(cid), on: want };
    } else if (body.do === 'cells' || body.do === 'cell') {
      const list = body.do === 'cell' ? [{ listing: body.listing, channel: body.channel }] : Array.isArray(body.cells) ? body.cells : [];
      if (!list.length) throw new Say(Sx('SayPickTheCellsToChangeFirst', "Pick the cells to change first"));
      if (list.length > COUNTS.cells) throw new Say(Sx('SayThatIsMoreCellsThanOneChangeTakesPickFewer3qm8', "That is more cells than one change takes: pick fewer"));
      const to = ['auto', 'na', 'counts'].includes(body.set) ? body.set : null;
      if (!to) throw new Say(Sx('SaySayHowTheCellsCountAutoNaOrCounts4qvo', "Say how the cells count: auto, na or counts"));
      const byHandle = new Map(props.map(p => [low(p.handle), p])), seen = new Set(), todo = [];
      for (const x of list) {
        const o = byHandle.get(low(String((x && x.listing) || '').replace(/^@/, ''))), cid = N(x && x.channel);
        if (!o) throw new Say(Sx('SayThatIsNotAListingGenieIsOnForThatYouRead0xvf', "That is not {a listing} {Genie} is on for that you read"));
        if (!plan.name.has(cid)) throw new Say(Sx('SayThatIsNotAChannel', "That is not {a channel}"));
        const key = o.id + '|' + cid; if (seen.has(key)) continue; seen.add(key);
        const had = plan.set.get(key), now = had ? (had.kind === 'na' ? 'na' : 'counts') : 'auto';
        if (now !== to) todo.push({ o, cid, had });
      }
      if (to === 'auto' && todo.length && body.confirmed !== true) throw new Say(Sx('SayTakingAnOverrideBackIsConfirmedInASecondStep', "Taking an override back is confirmed in a second step"));
      may.only(todo.map(x => x.o));
      for (const { o, cid, had } of todo) {
        for (const d of new Set([...(had ? had.links : []), ...(await mineOf(o.id, cid, [K.na, K.yes]))])) rows.push({ d });
        if (to !== 'auto') rows.push({ says: to === 'na' ? K.na : K.yes, of: o.id, to: cid });
      }
      said = { set: to, cells: seen.size, changedCells: todo.length };
    } else if (body.do === 'tasks') return chanTasksMake(site, me, plan, props, units, body);
    // A page address given by hand: where the PMS gives none, so the live rating can be read. An empty one takes it back.
    else if (body.do === 'page') {
      const o = props.find(p => low(p.handle) === low(String(body.listing || '').replace(/^@/, ''))), cid = N(body.channel), url = String(body.url || '').trim();
      if (!o) throw new Say(Sx('SayThatIsNotAListingGenieIsOnForThatYouRead0xvf', "That is not {a listing} {Genie} is on for that you read"));
      if (!plan.name.has(cid)) throw new Say(Sx('SayThatIsNotAChannel', "That is not {a channel}"));
      if (url && (!/^https:\/\/[^\s/]+\.[^\s/]+\S*$/.test(url) || url.length > 600)) throw new Say(Sx('SayAPageAddressStartsWithHttpsAndIsOneLine2hz5', "A page address starts with https:// and is one line"));
      may.only([o]);
      const holder = channelsOf(o, units.get(o.id) || []).get(plan.name.get(cid)) || o, key = holder.id + '|' + cid, had = plan.seen.page.get(key);
      if (had && had.url === url) return { ok: true, changed: 0 };
      for (const d of new Set([...(had ? [had.link] : []), ...(await mineOf(holder.id, cid, [K.page]))])) rows.push({ d });
      if (url) rows.push({ says: K.page, of: holder.id, to: cid, v: url });
      said = { page: url || null };
    }
    else throw new Say(Sx('SaySayWhatToDoActivateCellsOrTasks1kwv', "Say what to do: activate, cells or {tasks}"));
    if (!rows.length) return { ok: true, changed: 0, ...said };
    await saidOfChannels(site, me, rows);
    log('[portfolio] member ' + me.id + (body.do === 'activate' ? ' turned channel ' + said.channel + ' ' + (said.on ? 'on' : 'off') + ' for space ' + plan.space : ' set ' + said.changedCells + ' cells to ' + said.set) + ' in ' + rows.length + ' interactions');
    return { ok: true, changed: rows.length, ...said };
  }
  // The cells that need attention, made into tasks: { cells: [{ listing: handle, channel: id }] }. One already open for a
  // property and a channel is left as it is; a cell that no longer needs attention is passed over.
  const inert = t => String(t || '').replace(/[\r\n]+/g, ' ').replace(/([@#])/g, '$1⁠').trim().slice(0, 120);      // a name from a PMS names nobody and makes no intent
  async function chanTasksMake(site, me, plan, props, units, body) {
    const K = plan.K;
    if (!tasks || !newSpace || !K.task || !K.spaces || !K.todo) throw new Say(Sx('SayTasksAreNotSetUpForChannelsOnThisMenchYet44np', "{Tasks} are not set up for {Channels} on this {Mench} yet"));
    const list = Array.isArray(body.cells) ? body.cells : [];
    if (!list.length) throw new Say(Sx('SayPickTheCellsToMakeTasksOfFirst', "Pick the cells to make {tasks} of first"));
    if (list.length > COUNTS.tasks) throw new Say(Sx('SayThatIsMoreTasksThanOneGoMakesAtMost505i', "That is more {tasks} than one go makes: {} at most", COUNTS.tasks));
    const byHandle = new Map(props.map(p => [low(p.handle), p])), opened = await chanTasks(me, K, props.map(o => o.id), [...plan.name.keys()]), todo = [], seen = new Set();
    let had = 0, fine = 0;
    for (const x of list) {
      const o = byHandle.get(low(String((x && x.listing) || '').replace(/^@/, ''))), cid = N(x && x.channel), name = plan.name.get(cid);
      if (!o || !name) continue;
      const key = o.id + '|' + cid; if (seen.has(key)) continue; seen.add(key);
      if (opened.has(key)) { had++; continue; }
      const c = plan.cellOf(o, name), need = !c.na && !plan.offNames.has(name) ? needOn(o, units, name, plan) : null;
      if (!need) { fine++; continue; }
      todo.push({ o, cid, name, need });
    }
    if (!todo.length) return { ok: true, made: 0, had, fine };
    // the member's Channels space: theirs, listed under @ChannelTaskSpaces and still a space; made the first time
    const every = (await spaces.now()).byId, [mine] = await mench.links(q, { with: { u: 'entity_out' }, entity_in: K.spaces, entity_creator: me.id, entity_type: INCLUDE, alone: true, 'u.id': [...every.keys()] }, 'u.id, u.handle', 'l.id', 1);
    const [who] = await mench.entities(q, { id: me.id }, 'handle');
    if (!who) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    let ws = mine ? mine.handle : '';
    // (whoever may start no space has them in the one their listings are in: the space most of these connections belong to, of those they open)
    if (!ws && !may(me, 'MayStartSpaces')) { const { opens } = await spaces.of(me), near = plan.spaces.map(w => every.get(w)).find(t => t && opens.has(t.id)); if (near) ws = near.handle; }
    if (!ws) {
      const taken = async h => (await q(`SELECT 1 FROM mench.active_entities WHERE lower(handle) = lower($1) UNION ALL SELECT 1 FROM mench.active_intents WHERE lower(hashtag) = lower($1) LIMIT 1`, [h])).length > 0;
      let want = 'ChannelTasks';
      if (await taken(want)) want = ('ChannelTasks' + String(who.handle).replace(/[^A-Za-z0-9]/g, '')).slice(0, 55);
      if (await taken(want)) want = '';
      const made = await newSpace(site, me, { name: Sx('SayChannels', "{Channels}"), handle: want, cover: picture('PictureOfAChannelsSpace'), bio: Sx('SayTasksFromTheChannelsAppEachAListingThatNeeds4rab', "{Tasks} from the {Channels} {app}: each {a listing} that needs attention on {a channel}, given to whoever made it.") });
      ws = made.handle;
      const [u] = await mench.entities(q, { named: ws }, 'id');
      if (u) await mench.write(q, site.id, me.id, INCLUDE, { entity_in: K.spaces, entity_out: N(u.id) });
    }
    const handles = new Map((await mench.entities(q, { id: [K.task, ...new Set(todo.map(t => t.cid))] }, 'id, handle')).map(u => [N(u.id), u.handle]));
    let made = 0;
    for (const t of todo) {
      const place = inert(titleOf(t.o) || t.o.handle), chan = inert(t.name), n = t.need;
      const title = n.kind === 'reset' ? Sx('SayNeedsAResetOn5b43', "{} needs a reset on {}", place, chan) : n.kind === 'missing' ? Sx('SayIsNotOn1m1c', "{} is not on {}", place, chan) : n.kind === 'off' ? Sx('SayIsNotLiveOn78tc', "{} is not live on {}", place, chan) : Sx('SayNeedsAttentionOn1i1g', "{} needs attention on {}", place, chan);
      const why = [n.why === 'inactive' ? Sx('SayItIsInactiveInThePMS7za0', "It is inactive in the {PMS}.") : n.why === 'unlisted' ? Sx('SayItIsUnlistedInThePMS6jgp', "It is unlisted in the {PMS}.") : '',
        n.kind === 'reset' ? Sx('SayItsLiveRatingOnIsBelowResetTheListingThereSo8s3v', "Its live {rating} on {} is {}%, below {}%: reset the {listing} there, so its {rating} starts fresh.", chan, n.reset, WARNS.reset) : '',
        n.why === 'nopage' ? Sx('SayItHasNoPageAddressOnSoItsLiveRatingCannotBeR5hwk', "It has no page address on {}, so its live {rating} cannot be read: add the address in {Channels}.", chan) : n.why === 'gone' ? Sx('SayItsPageOnWasNotThereWhenItWasLastOpened90n9', "Its page on {} was not there when it was last opened ({}).", chan, inert(n.gone || '')) : '', n.pms ? Sx('SayThePMSSays4f81', "The {PMS} says {}.", inert(n.pms)) : '',
        n.kind === 'missing' ? Sx('SayConnectItToOrSetTheCellToNotApplicableInChan85md', "Connect it to {}, or set the cell to not applicable in {Channels} if it does not qualify.", chan) : ''].filter(Boolean).join(' ');
      const text = [title, ...(why ? ['', why] : []), '', '@' + t.o.handle, '@' + (handles.get(t.cid) || t.cid), '@' + (handles.get(K.task) || 'ChannelTask'), given.now.mark + who.handle].join('\n');
      await tasks.create(site, me, { text, private: true, space: ws, importing: may(me, 'MayGoPastLimits'), maker: 'ChannelTask' });
      made++;
    }
    log('[portfolio] member ' + me.id + ' made ' + made + ' Channels tasks in @' + ws + ' (' + had + ' open already)');
    return { ok: true, made, had, fine, space: ws };
  }
  // The confirmed reservations that check out in the future: every guest staying now and every guest still to arrive, of the listings Genie is on for. A guest checking out today has
  // left by this reckoning, as a night count has it; a stay checked in is still a confirmed one. What Reservations counts, and what Financials adds up
  const aheadNow = (st, live, today) => [...st.objs.values()].filter(o => o.kind === 'Reservations' && day(o.f.CheckOutDate) > today && standing.sure((o.o.ReservationStatus || [])[0]) && o.rel.some(live));
  /* For the widgets of the left menu (apps/7661211.js), of the listings Genie is on for: the confirmed stays that begin from today on, the soonest first, and the reviews that came in last. `most` lines of each, or null while what they are
     of is still being read */
  async function nextStays(me, most) {
    const { st } = await begin(me); if (!st) return { none: true, rows: [] }; if (!(await ensure(st, ['listings', 'bookings']))) return null;
    const on = await genieOf(st), today = await siteDay(), under = shownUnder(st, on), its = aheadNow(st, liveOf(st, on), today).map(o => ({ o, a: day(o.f.CheckInDate) })).filter(x => x.a >= today).sort((x, y) => x.a.localeCompare(y.a) || x.o.id - y.o.id);
    return { rows: its.slice(0, most).map(({ o }) => { const b = bookingRow(st, o, on, under); return { line: 1, opens: 'booking', h: b.h, title: b.guest || b.code || b.h, sub: b.listing ? b.listing.t : '', day: b.in }; }) };
  }
  async function newestReviews(me, most) {
    const { st } = await begin(me); if (!st) return { none: true, rows: [] }; if (!(await ensure(st, ['listings', 'bookings', 'people']))) return null;
    const live = liveOf(st, await genieOf(st)), its = (await ratingRows(st)).filter(x => x.listing && live(x.listing)).slice(0, most);      // (the latest stands first)
    return { rows: its.map(x => { const { b, g } = tiesOf(st, x), o = propertyOf(st, x.listing); return { line: 1, opens: 'rating', h: x.tag, title: (g && g.f.FullName) || (b && b.f.GuestName) || x.site, sub: o ? titleOf(o) : '', count: x.value }; }) };
  }
  // The main count of an app, for the number beside it in the left menu (apps/7950527.js): null while it is still being read
  async function counts(me, what, opts = {}) {
    const { st } = await begin(me);
    if (!st) return 0;
    if (what === 'customfields') { const g = await customGrid(me); return g && g.ok && !g.loading && !g.none ? g.fields.filter(f => f.n).length : g && g.none ? 0 : null; }      // Custom Fields: the fields that hold a value on a Genie listing
    if (what === 'licenses') { const r = await licenses(me, opts); return r && r.ok && !r.loading && !r.none ? r.percent : null; }      // Licenses: the share of the listings that count with a license
    if (what === 'reservations') { if (!(await ensure(st, ['listings', 'bookings'], 3000))) return null; return aheadNow(st, liveOf(st, await genieOf(st)), day(opts.day) || await siteDay()).length; }
    // Multi Calendar: the guests staying now, checked in on or before today and leaving after it, in a confirmed reservation of a
    // listing Genie is on for the listings Genie is on for, among those this member reads: with one, Calendar and Reservations
    // offer Multi Calendar. null while the listings are still being read
    if (what === 'genie') { if (!(await ensure(st, ['listings'], 2500))) return null; return (await genieOf(st)).size; }
    if (what === 'staying') {
      if (!(await ensure(st, ['listings', 'bookings'], 3000))) return null;
      const today = day(opts.day) || await siteDay(), live = liveOf(st, await genieOf(st));
      let n = 0;
      for (const o of st.objs.values()) {
        if (o.kind !== 'Reservations' || !o.rel.some(live)) continue;
        const status = low((o.o.ReservationStatus || [])[0] || ''), a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate);
        if (standing.sure(status) && a && z && a <= today && z > today) n++;
      }
      return n;
    }
    // Ratings: the rolling average, the last hundred ratings received out of 10, to one decimal; no number before the first rating
    if (what === 'ratings') { if (!(await ensure(st, ['listings'], 3000))) return null; const live = liveOf(st, await genieOf(st)), v = rollingOf((await ratingRows(st)).filter(x => x.listing && live(x.listing))).rating; return v === null ? null : Math.round(v * 10) / 10; }
    // Listings: the ones Genie is on for, a unit of an activated multi-unit included, as the page's own "Genie on" counts
    if (what === 'listings') { if (!(await ensure(st, ['listings'], 3000))) return null; const on = await genieOf(st); let n = 0;
      for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (on.has(o.id) || (p && on.has(p.id))) n++; }
      return n; }
    // Tags, a tab of Listings: how many tags the listings have that Genie is on for
    if (what === 'tags') { if (!(await ensure(st, ['listings'], 3000))) return null; const live = liveOf(st, await genieOf(st)); return new Set([...st.objs.values()].filter(o => standingListing(o) && live(o.id)).flatMap(o => (o.o.ListingTags || []).map(low))).size; }
    // Channels: the share of the channels of the properties that count (Genie on, active and listed in the PMS) that are live
    // and working as their PMS says, out of 100 (of the cells that count, as the page reckons it: an N/A one never does, and
    // once a channel is activated, a property that qualifies and is missing from it counts against the score: grade())
    if (what === 'exposure') { if (!(await ensure(st, ['listings'], 3000))) return null; const { props, units, mine } = propertiesOf(st, await genieOf(st), await waitsAt()), g = grade(st, await planOf(st, (await begin(me)).r, me, props, units), props, units, aheadOf(st, mine, await siteDay()));
      return g.of ? Math.round(g.total / g.of * 100) : null; }
    return null;
  }

  // for the health page and the log: how much is kept, never what
  /* ---------- what making a booking needs (apps/3900264.reserve.js) ---------- */
  // Of what a member's connections brought in, in the space they are in: every listing with the connections that keep it
  // and the owners it names; one booking opened, to make another like it; one person; and the bookings Mench holds on
  // a listing over some nights. `manages`: whether they made this connection, or run a space it is shared with, or were given this key action and are in one. { none } with nothing to read, { loading } while it is still being read after `wait`.
  async function forBooking(me, wait = 20000) {
    const { r, st } = await begin(me);
    if (!st) return { none: true };
    if (!(await ensure(st, ['listings', 'bookings', 'people'], wait))) return { loading: true, progress: progressOf(st) };
    const byHandle = (h, kinds) => { const want = low(String(h || '').replace(/^@/, '')); return want ? [...st.objs.values()].find(x => kinds.includes(x.kind) && low(x.handle) === want) || null : null; };
    const days = await daysOf(r, st), on = await genieOf(st), live = o => on.has(o.id) || !!(parentOf(st, o) && on.has(parentOf(st, o).id));      // Reservations shows the bookings of the listings Genie is on for
    const how = await spaces.of(me), managed = (action = '') => new Set(theirs(r.conns, how, me, action).flatMap(c => [N(c.id), ...(c.kin || []).map(N)]));
    const personOf = o => o ? { id: o.id, h: o.handle, kind: o.kind, name: o.f.FullName || o.f.BusinessName || '', email: o.f.Email || '', phone: o.f.Phone || '', keepers: [...o.keepers] } : null;
    const listingOf = o => { if (!o) return null; const p = parentOf(st, o); return { id: o.id, h: o.handle, t: titleOf(o), parent: p ? titleOf(p) : '', type: kindOfListing(o), active: yes(o.f.Active) !== false, genie: live(o), max: num(o.f.Accommodates), cur: o.f.Currency || '', day: days.at(o), leaves: o.f.CheckOutTime || '', comes: o.f.CheckInTime || '', keepers: [...o.keepers],
      owners: o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'HomeOwners').map(personOf) }; };
    // the listings whose nights a booking on this one takes: itself, its units and the multi-unit it belongs to
    const around = o => { const p = parentOf(st, o), ids = new Set([o.id]); if (p) ids.add(p.id); for (const x of st.objs.values()) if (x.kind === 'Listings' && x.id !== o.id && (parentOf(st, x) || {}).id === o.id) ids.add(x.id); return ids; };
    return {
      names: r.names, manages: (id, action) => managed(action).has(N(id)),
      listings: () => [...st.objs.values()].filter(o => o.kind === 'Listings').map(listingOf).sort((a, b) => listOrder.titles(a.t, b.t)),
      listing: h => listingOf(byHandle(h, ['Listings'])),
      person: h => personOf(byHandle(h, PEOPLE)),
      booking: h => { const o = byHandle(h, ['Reservations']); if (!o) return null; const b = bookingRow(st, o), g = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null;
        return { ...b, id: o.id, by: o.by, keepers: [...o.keepers], guestOf: personOf(g), fare: num(o.f.AccommodationFare), cleaning: num(o.f.CleaningFare) }; },
      // every booking from this day on, by the day it begins
      bookings: day => [...st.objs.values()].filter(o => o.kind === 'Reservations').map(o => bookingRow(st, o)).filter(b => b.in && b.out >= day && standing.taken(b.status)).sort((a, b) => a.in.localeCompare(b.in)),
      bookingBy: id => { const o = st.objs.get(N(id)); return o && o.kind === 'Reservations' ? bookingRow(st, o) : null; },
      clashes: (h, a, b) => { const o = byHandle(h, ['Listings']); if (!o || !a || !b) return []; const ids = around(o);
        return [...st.objs.values()].filter(x => x.kind === 'Reservations' && x.rel.some(id => ids.has(id))).map(x => bookingRow(st, x)).filter(x => x.in && x.out && x.in < b && x.out > a && standing.taken(x.status) && x.status)
          .sort((x, y) => x.in.localeCompare(y.in)).slice(0, 8).map(x => ({ h: x.h, code: x.code, guest: x.guest, in: x.in, out: x.out, status: x.status, listing: x.listing ? x.listing.t : '' })); }
    };
  }
  /* The listings whose settings this member may change, a multi-unit before its units, `off` where Genie is not on for one, as two tabs of Listings show them: Arbitrage and
     Mappings. `ties`: what members tied to one another, as one rental (apps/3900242.js), each { id, kind, a, b, by }, whether Genie is on for them or
     not, so what belongs together stays so whichever of its listings are shown. { none } with nothing to read, null while it is still being read after `wait` milliseconds.
     `read`: every listing they read, each with whether they `may` change it and the spaces its connections are shared with (`in`). `action`: the key action it is asked for, where whoever was given that may as well (rights.js) */
  async function settable(me, sections, wait = 8000, read = false, action = '') {
    const { r, st } = await begin(me);
    if (!st) return { none: true, listings: [], ties: [] };
    if (!(await ensure(st, sections, wait))) return null;
    const live = liveOf(st, await genieOf(st)), { any, may } = await sets(me, r, action), waits = await waitsAt(), mine = new Map([...st.objs.values()].filter(o => standingListing(o) && (read || may(o))).map(o => [o.id, o]));
    const listings = [...mine.values()].map(o => { const p = parentOf(st, o), up = p && mine.has(p.id) ? p : null; return { ...facts(o), ...(read ? { may: may(o), in: sharedWith(r, o) } : {}), off: !live(o.id) || undefined, waits: waits(o) || undefined, up: up ? up.id : 0, group: titleOf(up || o) }; })
      .sort((a, b) => listOrder.titles(a.group, b.group) || (a.up || a.id) - (b.up || b.id) || (a.up ? 1 : 0) - (b.up ? 1 : 0) || listOrder.titles(a.t, b.t)).map(({ group, ...l }) => l);
    return { any, st, r, live, mine, listings, own: !action || (await sets(me, r)).any, ties: await joinsOf(r, st, ['SameRentalUnit']) };      // (own: they change the settings of some of them without it)
  }
  // the spaces a listing is in: the ones the connections that keep it are shared with
  const sharedWith = (r, o) => [...o.keepers].flatMap(k => (r.conns.find(c => N(c.id) === k || (c.kin || []).map(N).includes(k)) || {}).spaces || []).map(N);
  /* Refuses where one of these handles (a list of them, or of lists) names no listing among `its`, the ones a member may change with this key action. Of one they read it says what they lack, in the spaces it is in (rights.js, shut), so that it can be asked for */
  async function mayChange(me, its, handles, action) {
    const not = [].concat(handles).flat(3).map(h => low(String(h || '').replace(/^@/, ''))).filter(Boolean).find(h => !its.some(l => low(l.h) === h)); if (!not) return;
    const { r, st } = await begin(me), o = st && [...st.objs.values()].find(x => x.kind === 'Listings' && low(x.handle) === not), says = Sx('SayThatIsNotAListingWhoseSettingsYouMayChange', "That is not {a listing} whose settings you may change"); throw new Refuse(o ? shut(me, action, sharedWith(r, o), says) : says);
  }
  // For Inventory (apps/7929284.js): every listing this member reads, whether they say what is to be in stock there, and what ties them as one rental
  async function stock(me, { wait } = {}) { const got = await settable(me, ['listings'], wait, true, 'MaySetStock'); return got && (got.none ? { none: true, listings: [], ties: [] } : { listings: got.listings, ties: got.ties }); }
  // For Editor (apps/3900242.editor.js): every listing this member reads, whether they may change its settings, the spaces it is in, and the connections that keep it
  async function edited(me, { wait } = {}) { const got = await settable(me, ['listings'], wait, true); return got && { any: got.any, none: got.none, listings: got.listings.map(l => ({ ...l, keepers: [...got.mine.get(l.id).keepers] })) }; }
  // For Listing Studio (apps/7970733.js): the photos of those listings, in their order, each by its address: Map(handle → [url]), and the channels there are (channelKeys)
  async function shown(me, { wait } = {}) {
    const got = await settable(me, ['listings'], wait); if (!got || got.none) return got && { photos: new Map(), channels: new Map(), at: new Map() }; const its = got.listings.filter(l => !l.off), said = await fieldsOf(got.st, its.map(l => l.id), ['Pictures']);
    return { photos: new Map(its.map(l => [l.h, String(said.get(l.id).Pictures || '').split('\n').map(x => x.trim()).filter(x => /^https:\/\//.test(x))])), channels: await channelKeys(got.st), at: new Map(its.map(l => [l.h, { id: l.id, spaces: sharedWith(got.r, got.mine.get(l.id)) }])) };      // (at: the number of each, and the spaces it is in)
  }
  // For Home File (apps/7970731.js): the listings whose settings this member may change, what ties them as one rental, and what is linked to them under `entities`, the oldest first
  async function marked(me, entities, { wait } = {}) {
    const got = await settable(me, ['listings'], wait); if (!got || got.none) return got && { none: true, any: false, listings: [], ties: [], links: [] };
    return { any: got.any, listings: got.listings, ties: got.ties, links: (await linksOn(got.st, entities, o => got.mine.has(o.id))).map(l => ({ id: l.id, of: l.of, listing: l.o.id, num: l.num === null ? null : N(l.num), value: l.value, by: l.by })) };
  }
  // what tells a listing from another where they are chosen or compared
  const facts = o => ({ id: o.id, h: o.handle, t: titleOf(o) || '@' + o.handle, multi: kindOfListing(o) === 'multi' || undefined, inactive: yes(o.f.Active) === false || undefined, cur: o.f.Currency || '', pic: /^https:\/\//.test(o.f.Picture || '') ? o.f.Picture : '',
    street: o.f.Street || '', where: [o.f.City, o.f.State || o.f.Country].filter(Boolean).join(', '), beds: num(o.f.Bedrooms), baths: num(o.f.Bathrooms), guests: num(o.f.Accommodates) });
  // the listing of these a booking is on: the unit it was given, before that unit's multi-unit
  const bookedOn = (mine, o) => { const on = o.rel.map(id => mine.get(id)).filter(Boolean); return on.find(x => kindOfListing(x) !== 'multi') || on[0]; };
  /* For Arbitrage (apps/7816010.js): those listings; what stands on them under `entities` (the app's mark, its amounts), the oldest first, but for a
     multi-unit, which is not rented itself; and, where `from` is said, what the homeowner is paid for each confirmed stay that begins from that day to `to`, and the day of the first check-in of each listing (`first`) */
  async function payouts(me, entities, { from = '', to = '', wait, action } = {}) {
    const got = await settable(me, from ? ['listings', 'bookings'] : ['listings'], wait, false, action); if (!got || got.none) return got && { ...got, links: [], stays: [], first: new Map() };
    const { st, r, live, mine, ...said } = got, stays = [], first = new Map();
    const links = (await linksOn(st, entities, o => mine.has(o.id) && kindOfListing(o) !== 'multi')).map(l => ({ id: l.id, of: l.of, listing: l.o.id, num: l.num, value: l.value, at: l.at }));
    if (from) for (const o of st.objs.values()) {
      const a = o.kind === 'Reservations' ? day(o.f.CheckInDate) : ''; if (!a || a > to || !standing.wasSure((o.o.ReservationStatus || [])[0])) continue;
      const at = bookedOn(mine, o); if (at && !(first.get(at.id) <= a)) first.set(at.id, a);
      if (at && a >= from) stays.push({ listing: at.id, in: a, paid: num(o.f.OwnerRevenue), cur: o.f.Currency || at.f.Currency || '' });
    }
    return { ...said, links, stays, first };
  }
  /* For Pace Report (apps/7930787.js): those listings, which price follows which (`priced`), a stay of which closes another (`closes`: its calendar follows that one's, or members say both are one rental),
     what is linked to them under `entities`, and every stay there was on one of them, with the day it was booked and the day it was called off: { listing, h, a, z, b, c, fare, cur, ch, none }. Only one
     that was confirmed counts, whether it stands or not. `none`: it earns nothing, as an owner's own. `money`, for Reports (apps/7966592.js): each stay by its entity (`id`), with its guest and what they pay before taxes (`gross`, as Billing counts it), what its channel keeps (`fee`),
     of that price the cleaning, and the taxes on top; and the homeowners each listing names (`owners`; a unit that names none has its multi-unit's) with the day its PMS made it (`made`), and every channel there is (`channels`). `shut`: the nights each is closed with no booking, as [first night, day it opens again] ('' where nobody knows); `day`, what day it is at each.
     `rooms`: the room types of each, by name, and `unlisted`: the ones its PMS shows nobody, such as a place where bookings wait for a home (What Would My Home Earn?, apps/5699101.earns.js) */
  async function paces(me, entities, { wait, money = false, action } = {}) {
    const got = await settable(me, ['listings', 'bookings', ...(money ? ['people'] : [])], wait, false, action); if (!got || got.none) return got && { ...got, links: [], stays: [], shut: new Map(), priced: [], closes: [], keepers: new Map() };
    const { st, r, live, mine, ...said } = got, stays = [], days = await daysOf(r, st), next = d => d ? new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10) : '';
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations') continue; const a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate), at = a && z > a && bookedOn(mine, o); if (!at) continue;
      const word = (o.o.ReservationStatus || [])[0], stage = standing.stageOf(word), off = stage === 'off', b = day(o.f.ConfirmedAt) || day(o.f.BookedAt) || (money ? a : ''); if (!b || (off ? !(o.f.ConfirmedAt && o.f.CanceledAt) : !standing.wasSure(word))) continue;
      const fare = num(o.f.AccommodationFare); stays.push({ listing: at.id, h: o.handle, a, z, b, c: off ? day(o.f.CanceledAt) : '', fare, cur: o.f.Currency || at.f.Currency || '', ch: (o.o.Channels || [])[0] || '', none: !(fare > 0) && !(totalOf(o.f) > 0) && !(num(o.f.HostPayout) > 0) || undefined,
        ...(money ? { id: o.id, gross: BILL.grossOf(o.f), fee: num(o.f.HostServiceFee) || 0, clean: num(o.f.CleaningFare) || 0, tax: num(o.f.TotalTaxes) || 0, code: o.f.ConfirmationCode || '', guest: o.f.GuestName || '' } : {}) });
    }
    const links = (await linksOn(st, entities, o => mine.has(o.id))).map(l => ({ id: l.id, of: l.of, listing: l.o.id, num: l.num, value: l.value, by: l.by, at: l.at })), shut = new Map([...mine.values()].map(o => [o.id, blocksOf(o, '0', '9').map(b => [b.a, next(b.z)])]).filter(x => x[1].length));
    const named = v => String(v || '').replace(/[\s,;:(/|-]*\S+@\S+.*$/s, '').trim(), ownersOf = o => o ? o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'HomeOwners').map(x => ({ h: x.handle, name: named(x.f.FullName) || named(x.f.BusinessName) || '@' + x.handle })) : [];      // (a name up to an email address somebody typed into it: what follows one may be a password)
    const whose = money ? { owners: new Map([...mine.values()].map(o => { const own = ownersOf(o); return [o.id, own.length ? own : ownersOf(parentOf(st, o))]; })), made: new Map([...mine.values()].map(o => [o.id, day(o.f.CreatedAt)])), channels: await channelKeys(st) } : {};
    return { ...said, ...whose, links, stays, shut, day: new Map([...mine.values()].map(o => [o.id, days.at(o)])), tags: new Map([...mine.values()].map(o => [o.id, o.o.ListingTags || []])), keepers: new Map([...mine.values()].map(o => [o.id, [...o.keepers]])), rooms: new Map([...mine.values()].map(o => [o.id, o.o.RoomType || []])), unlisted: new Set([...mine.values()].filter(o => yes(o.f.Listed) === false).map(o => o.id)), priced: await joinsOf(r, st, ['MirrorPricing']), closes: [...await joinsOf(r, st, ['CalendarSync']), ...(await joinsOf(r, st, ['SameRentalUnit'])).flatMap(({ a, b }) => [{ a, b }, { a: b, b: a }])] };
  }
  /* For Access (apps/7966591.js): every guest who arrives in the coming days at a listing Genie is on for, and which of these fields (`ways`: entities, a PMS's own fields and its custom ones) say something for them: of their
     reservation, of the unit they were given, or of the multi-unit it is in. Only whether one is filled in is asked for, and never what it says. null while they are still being read, or
     { rows: [{ h, guest, code, ch, nights, in, day: what day it is there, listing: { h, t }, given: a unit is, ways: [the entities that say something] }] }. A guest who stays on with a new reservation is inside already */
  async function arrivals(me, { days: ahead, ways = [], wait = 8000 }) {
    const { r, st } = await begin(me); if (!st) return { none: true, rows: [] }; if (!(await ensure(st, ['listings', 'people', 'bookings'], wait))) return null;
    const live = liveOf(st, await genieOf(st)), days = await daysOf(r, st), above = new Set(), found = [], leaves = new Set(), plus = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
    for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p) above.add(p.id); }
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !standing.sure((o.o.ReservationStatus || [])[0])) continue;
      const homes = o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings' && live(x.id)), l = homes.find(x => !above.has(x.id)) || homes[0], a = day(o.f.CheckInDate), z = day(o.f.CheckOutDate); if (!l || !a || !z) continue;
      const g = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null, today = days.at(l); if (g) leaves.add([g.id, l.id, z].join());
      if (a >= today && a <= plus(today, ahead)) found.push({ o, l, p: parentOf(st, l), g, a, z, today });
    }
    const soon = found.filter(x => !x.g || !leaves.has([x.g.id, x.l.id, x.a].join())), at = [...new Set(soon.flatMap(x => [x.o.id, x.l.id, x.p && x.p.id]).filter(Boolean))], says = new Map();
    for (const l of at.length && ways.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: ways, entity_out: at, entity_creator: st.keepers, alone: true, if: "coalesce(btrim(l.value), '') <> ''" }, 'DISTINCT l.entity_in AS way, l.entity_out AS id') : []) says.set(N(l.id), new Set([...(says.get(N(l.id)) || []), N(l.way)]));
    return { rows: soon.map(({ o, l, p, g, a, z, today }) => ({ h: o.handle, guest: String(o.f.GuestName || (g && g.f.FullName) || '').trim(), code: String(o.f.ConfirmationCode || ''), ch: String((o.o.Channels || [])[0] || ''), nights: Math.round((Date.parse(z) - Date.parse(a)) / 864e5), in: a, day: today, listing: { h: l.handle, t: titleOf(l) || l.handle }, given: !above.has(l.id),
      ways: ways.filter(id => [o, l, p].some(x => x && (says.get(x.id) || new Set()).has(N(id)))) })).sort((x, y) => x.in.localeCompare(y.in) || listOrder.titles(x.listing.t, y.listing.t)) };
  }
  /* For Upcoming (apps/7930776.js): the reservations Reservations counts, those of the listings this member may change the settings of, each as a line of a list with what it brings in: `total`, what the stay comes
     to with its taxes, as Reservations says it, `owner`, what its homeowner gets of it, `cleaning` and `taxes`. `waiting`: the handles of the listings that are no home, but where bookings wait for one (waitsAt) */
  async function ahead(me, { day: on = '', wait, action } = {}) {
    const got = await settable(me, ['listings', 'bookings'], wait, false, action); if (!got || got.none) return got && { any: false, none: true, today: '', stays: [], waiting: new Set() };
    const { st, live, mine, any } = got, waits = await waitsAt(), today = day(on) || await siteDay(), genie = await genieOf(st), its = aheadNow(st, live, today).filter(o => o.rel.some(id => mine.has(id)));
    return { any, today, waiting: new Set([...mine.values()].filter(waits).map(o => o.handle)), stays: its.map(o => { const b = bookingRow(st, o, genie), at = bookedOn(mine, o); return { ...b, id: o.id, who: guestIn(st, o), cur: String(b.cur || at.f.Currency || '').toUpperCase(), owner: num(o.f.OwnerRevenue), cleaning: num(o.f.CleaningFare), taxes: num(o.f.TotalTaxes) }; }) };
  }
  /* For Payout Monitor (apps/7930782.js): those listings; every stay on one of them the host is to be paid for (`due`: what its PMS says of it, `fee`: what it says the channel keeps, `paid`: what it says was paid; and as Reservations
     shows them its `guest`, and what it comes to, `total`, with what of that is the homeowner's, the cleaning fee and the taxes), with its `status`, as Mench calls it, and when it was booked (`bAt`) and, of one that does not go ahead (`off`), canceled (`cAt`): one of those that was confirmed is here also where nothing is paid for it any more; what came into the accounts this member connected, or runs a space of; what is linked to either under `entities`; and what ties a transaction to a stay: an Include
     link whose value names one of `ways`. Money is in cents. `channels`: every channel there is, by its entity, with the key apps/3900264.bookings.js knows it by; `tagIds` and `statusIds`: the entity of each tag and of each status, by its name; `zones`: the clock of each listing; `waiting`: the listings that are no home, but where bookings wait for one (waitsAt) */
  const cents = v => { const x = num(v); return x === null ? 0 : Math.round(x * 100); }, said$ = x => (x === null || x === undefined ? null : Math.round(x * 100)), cameIn = (o, may) => o.kind === 'PMSTransactions' && !o.gone && may(o) && !!day(o.f.TransactionDate) && cents(o.f.TransactionAmount) > 0;
  async function takings(me, entities, ways, { wait, action } = {}) {
    const got = await settable(me, ['listings', 'bookings', 'transactions'], wait, false, action); if (!got || got.none) return got && { ...got, stays: [], came: [], ties: [], links: [], conns: [] };
    const { st, r, live, mine, ...said } = got, { may } = await sets(me, r, action), days = await daysOf(r, st), stays = [], came = [], channels = await channelKeys(st), waits = await waitsAt(), options = [...await optionsOf(await engine.ids())], idsOf = choice => new Map(options.filter(([, x]) => x.choice === choice).map(([id, x]) => [low(x.name), id]));
    for (const o of st.objs.values()) {
      if (o.kind === 'PMSTransactions') { if (cameIn(o, may)) { const f = o.f, d = day(f.TransactionDate), c = cents(f.TransactionAmount); came.push({ id: o.id, h: o.handle, from: N([...o.keepers][0]), day: d, cents: c, cur: String(f.Currency || '').toUpperCase(), text: f.TransactionText || '', details: f.TransactionDetails || '', acct: f.TransactionAccount || '', category: f.TransactionCategory || '', tags: f.TransactionTags || '', code: f.TransactionReservation || '', place: f.TransactionProperty || '', by: f.TransactionPayer || '', tid: f.TransactionID || '' }); } continue; }
      if (o.kind !== 'Reservations') continue; const due = cents(o.f.HostPayout), a = day(o.f.CheckInDate), word = (o.o.ReservationStatus || [])[0], off = standing.stageOf(word) === 'off', cAt = off ? Date.parse(o.f.CanceledAt || '') || 0 : 0, at = (due > 0 || (cAt && o.f.ConfirmedAt)) && a && bookedOn(mine, o); if (!at || (!off && !standing.wasSure(word))) continue;
      const paid = cents(o.f.TotalPaid), back = cents(o.f.TotalRefunded);
      const z = day(o.f.CheckOutDate) || a, ch = (o.o.Channels || [])[0] || ''; stays.push({ id: o.id, h: o.handle, on: at.id, code: o.f.ConfirmationCode || '', a, z, b: day(o.f.BookedAt) || day(o.f.ConfirmedAt) || a, bAt: Date.parse(o.f.BookedAt || o.f.ConfirmedAt || '') || 0, due, fee: cents(o.f.HostServiceFee), paid, back, cur: String(o.f.Currency || at.f.Currency || '').toUpperCase(), ch, key: standing.siteOf(ch), status: word, off: off || undefined, cAt: cAt || undefined,
        guest: o.f.GuestName || ((o.rel.map(id => st.objs.get(id)).find(y => y && y.kind === 'Guests') || { f: {} }).f.FullName) || '', total: said$(totalOf(o.f)), owner: said$(num(o.f.OwnerRevenue)), cleaning: said$(num(o.f.CleaningFare)), taxes: said$(num(o.f.TotalTaxes)) });
    }
    const isStay = o => o.kind === 'Reservations' && o.rel.some(id => mine.has(id)), ties = came.length ? (await linksOn(st, came.map(x => x.id), isStay, ways, true)).map(l => ({ id: l.id, pay: l.of, stay: l.o.id, value: l.value, by: l.by, at: l.at })) : [];
    const links = (await linksOn(st, entities, o => isStay(o) || (o.kind === 'PMSTransactions' && may(o)))).map(l => ({ id: l.id, of: l.of, on: l.o.id, num: l.num, value: l.value, by: l.by, at: l.at }));
    return { ...said, stays, came, ties, links, channels, conns: r.conns.filter(c => c.own || may({ keepers: new Set([N(c.id)]) })), today: [...mine.values()].map(o => days.at(o)).sort()[0] || '', keepers: new Map([...mine.values()].map(o => [o.id, [...o.keepers]])), tags: new Map([...mine.values()].map(o => [o.id, o.o.ListingTags || []])),
      tagIds: idsOf('ListingTags'), statusIds: idsOf('ReservationStatus'), zones: new Map([...mine.values()].map(o => [o.id, days.zone(o)])), waiting: new Set([...mine.values()].filter(waits).map(o => o.id)) };
  }
  /* The fields that operators added to reservations in their PMS, as a rule may ask for them (apps/7949897.rules.js): Map(the entity of one → what the code calls it). And what such fields say of these reservations or
     listings: Map(entity → Map(field → its value)) */
  const ownFields = () => made('the fields operators added to reservations', async () => { const list = N((await engine.ids()).kind.get('ReservationCustomFields')); return new Map((list ? await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out AS id') : []).map(r => [N(r.id), 'field ' + r.id])); });
  async function saying(me, fields, ids) {
    const { st } = await begin(me), out = new Map(); if (!st || !fields.length || !ids.length) return out;
    for (const l of await mench.links(q, { entity_in: fields, entity_out: ids, entity_creator: st.keepers, entity_type: INCLUDE, value: mench.SOME, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id')) (out.get(N(l.entity_out)) || out.set(N(l.entity_out), new Map()).get(N(l.entity_out))).set(N(l.entity_in), String(l.value));
    return out;
  }
  /* What the PMS of these stays ever said of their money, for the chart of Payout Monitor: Map(stay → [{ at: when, says: { due, paid, back } }], the oldest first), each time only what it said anew, in cents. Read from the interactions themselves, which hold every word
     there was, each until another took its place. Where two connections say a field of a stay, the one that placed it counts, as in readObjects */
  async function moneySaid(me, stays) {
    const { st } = await begin(me), E = await engine.ids(), as = new Map(Object.entries({ HostPayout: 'due', TotalPaid: 'paid', TotalRefunded: 'back' }).map(([k, v]) => [N(E.field.get(k)), v]).filter(x => x[0])), out = new Map(), held = new Map(); if (!st || !stays.length || !as.size) return out;
    for (const r of await mench.interactions(q, { entity_type: INCLUDE, entity_in: [...as.keys()], entity_out: stays, entity_creator: st.keepers, alone: true }, 'c.id, c.replaces, c.entity_in, c.entity_out, c.entity_creator AS creator, c.value, c.time', 'c.id')) {
      const o = st.objs.get(N(r.entity_out)); if (!o) continue; const k = o.id + ':' + r.entity_in, stand = (held.get(k) || []).filter(x => x.id !== N(r.replaces)); stand.push({ id: N(r.id), by: N(r.creator), v: cents(r.value) }); held.set(k, stand);
      const at = new Date(r.time).getTime(), list = out.get(o.id) || out.set(o.id, []).get(o.id), last = list[list.length - 1], says = { [as.get(N(r.entity_in))]: (stand.filter(x => x.by === o.by).pop() || stand[stand.length - 1]).v };
      if (last && last.at === at) Object.assign(last.says, says); else list.push({ at, says });
    }
    return out;
  }
  /* For Mappings (apps/3900242.js): those listings; `links`, what members tied to one of them, and every price and calendar that
     ties one Genie is on for to another listing, whoever wrote it; `ends`, the listings at the
     other end that are not among them, `off` where Genie is not on for one; and `by`, who wrote the links: a connection with its app, or a member. A unit has the
     prices of its multi-unit: so `priced`, every link of a price there is, `over`, the multi-unit of each of these listings, and `called`, what a listing is called */
  async function linked(me, { wait, action } = {}) {
    const got = await settable(me, ['listings'], wait, false, action); if (!got || got.none) return got && { ...got, links: [], ends: [], by: new Map(), priced: [], over: new Map(), called: () => '' };
    const { st, r, live, mine, ...said } = got, at = id => st.objs.get(id), all = (await joinsOf(r, st, ['MirrorPricing', 'SameRentalUnit', 'CalendarSync'])).filter(l => [l.a, l.b].every(id => !at(id).gone)), said$ = l => l.kind === 'SameRentalUnit', links = all.filter(l => [l.a, l.b].some(id => mine.has(id) && (said$(l) || live(id))));
    const told = [...new Set(links.flatMap(l => [l.a, l.b]))], ends = told.filter(id => !mine.has(id)).map(id => ({ ...facts(at(id)), up: 0, off: !live(id) || undefined })), who = await peopleById(all.map(l => l.by));
    return { ...said, links, ends, by: new Map([...who].map(([id, u]) => [id, { ...u, app: (r.names.get(id) || {}).app || '' }])), priced: all.filter(l => l.kind === 'MirrorPricing'),
      over: new Map(told.flatMap(id => { const p = parentOf(st, at(id)); return p ? [[id, p.id]] : []; })), called: id => titleOf(at(id)) || '@' + at(id).handle };
  }
  const stats = () => ({ stores: stores.size, objects: [...stores.values()].reduce((s, x) => s + x.objs.size, 0) });
  // the connections whose imported values a member reads in the space they are in, and which kind each imported object is
  const keepersOf = async me => (await readerOf(me)).keepers;
  /** What this member reads of what connections brought in, for whoever shows a value somewhere else, such as the page of an entity or a search: { keepers: the connections they read, told(field, connection, about): are they told what it says there of this
      one?, sql(l): the same as SQL, of a link, far: the connections whose guests they are not told how to reach } (eyes) */
  async function valuesOf(me) {
    const r = await readerOf(me), { shut } = await eyes(me, r), list = some => `'{${[...some].map(N).filter(Boolean).join(',')}}'::bigint[]`, far = shut.filter(x => x.keys === REACH).flatMap(x => x.of); if (!shut.length) return { keepers: r.keepers, told: () => true, sql: () => '', far };
    const E = await engine.ids(); if (!E.ready) return { keepers: [], told: () => false, sql: () => ' AND false', far };
    const all = await Promise.all(shut.map(async x => { const but = x.but.map(k => N(E.kind.get(k))).filter(Boolean); return { fields: new Set(x.keys.map(k => N(E.field.get(k))).filter(Boolean)), of: new Set(x.of), free: new Set((but.length ? await mench.links(q, { entity_in: but, entity_creator: x.of, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT entity_out') : []).map(l => N(l.entity_out))) }; }));
    return { far, keepers: r.keepers, told: (field, by, about) => !all.some(x => x.fields.has(N(field)) && x.of.has(N(by)) && !x.free.has(N(about))), sql: (l = 'l') => all.map(x => ` AND NOT (${l}.entity_in = ANY(${list(x.fields)}) AND ${l}.entity_creator = ANY(${list(x.of)}) AND coalesce(${l}.entity_out, 0) <> ALL(${list(x.free)}))`).join('') };
  }
  return { warm, mayChange, keepersOf, valuesOf, payouts, paces, ahead, takings, moneySaid, ownFields, saying, stock, edited, marked, shown, linked, genieLive, teamUsers, zonesNear, checkouts, checkoutBook, stays, fieldsSay, dayBook, guestBook, room, customGrid, genieChoices, wholeOf, genieFacts, genieTells, genieStays, arrivals, staysBy, parked, cleaningSetup, listings, listing, setGenie, setPeopleGenie, people, person, reservations, reservation, forBooking, ratings, ratingsToRead, reviewsOf, lineage, ratingTask, nextStays, newestReviews, billingOf, exposure, setChannels, liveTargets, setLive, resetTasks, licenses, licenseHolders, heldBy, setLicense, syncLicenses, counts, stats, SECTIONS };
};
Object.assign(module.exports, { pmsSays, theirs, billed, owesOf, licenseCounts });
module.exports.genie = { AT: GENIE_AT, get near() { return GENIE.near; }, list: genieList, told: genieTold, beside: besideOf, reads: genieReads, stands: genieStands, phase: geniePhase, may: genieMay, TIERS: GENIE_TIERS };      // what Genie AI is told, for its tests
