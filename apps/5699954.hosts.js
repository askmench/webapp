// What an AI model may do at the apps a rental day runs on, Guesty, PriceLabs and Twilio, as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* apps/5699954.js asks the model, keeps what it proposes and asks the member. What an app's own file cannot know is here: whose booking it is, which home a name means, what may be changed and how that is kept on
   Mench. Each of these goes through the function the member's own press goes through, and is held by its rules:

     looked at first   what is proposed is what that function answers before it is confirmed: who holds a night, what it costs now and then, what does not fit. What cannot be done is not proposed, and the
                       model is told why
     once approved     the same function, confirmed, as the member. So what changed since it was proposed (a night taken, a price moved) is said, and nothing is done
     found by name     a model names a home, a guest or a person as its member does. The one it fits is meant; where it fits several it is told which there are. How somebody is reached is never told to it: a
                       text goes to somebody by name, or to a number its member wrote; nor is what a custom field of a listing holds, a door code among them
     told              by a skill of its own, as every action is (`is`: the hashtag it was born with), under #WorkInGuesty, #WorkInPriceLabs and #WorkInTwilio */
const mench = require('../interactions');
const Sx = require('../say');
const { PmsError } = require('./43017');
const sitekey = require('../sitekey');
const MOST = require('../numbers')({ nights: 'NightsLookedUpAtOnce', named: 'NamesOfferedToAModel' });
const N = Number, DAY = 86400000, low = s => String(s ?? '').trim().toLowerCase();
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const dayOf = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, shift = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const line = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most), given = v => v !== undefined && v !== null && String(v).trim() !== '';
const words = v => String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), fits = (asked, ...said) => { const hay = ' ' + words(said.filter(Boolean).join(' ')).join(' '); return words(asked).every(w => hay.includes(w)); };
const bare = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
const coin = (v, cur) => (cur ? cur + ' ' : '') + N(v).toFixed(2), home = l => (l ? l.t + (l.parent ? ' (' + l.parent + ')' : '') : '');
const goes = (was, now) => (was === now ? [' ' + now] : [...(was ? ['-' + was] : []), ...(now ? ['+' + now] : [])]);      // a line as it is, and as it would be

module.exports = ({ q, portfolio, pms, rebook, reserve, editor, inbox, messaging, Say, Refuse, now = Date.now }) => {
  // what one of those functions says instead of doing it, said to the model, and on the proposal once it was approved
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse) refuse(e.message); throw e; } };
  const homesOf = async me => { const P = await portfolio.forBooking(me, 60000); if (P.none || P.loading) refuse(P.loading ? Sx('SayWhatYourConnectionsHoldIsStillBeingReadAskAg8l3n', "What your {connections} hold is still being read. Ask again in a minute") : Sx('SayNoConnectionOfYoursBroughtInAListing', "No {connection} of yours brought in {a listing}")); return P; };
  // the one of these a name means: the one called just so, else the only one whose name holds the words
  function meant(list, asked, nameOf, more, none) {
    const want = low(String(asked ?? '').replace(/^[@#]/, '')); if (!want) refuse(none); const names = x => [nameOf(x), ...more(x)].filter(Boolean), just = list.filter(x => names(x).some(n => low(n) === want)), hit = just.length ? just : list.filter(x => fits(want, ...names(x)));
    if (hit.length === 1) return hit[0]; if (!hit.length) refuse(none);
    return refuse(Sx('SayFitsSayWhich3fnr', "{} fits {}: {}. Say which", line(asked, 80), hit.length, hit.slice(0, MOST.named).map(nameOf).join(', ') + (hit.length > MOST.named ? '…' : '')));
  }
  async function listingOf(me, conn, asked, every = false) {
    const P = await homesOf(me), all = P.listings().filter(l => every || l.keepers.includes(N(conn.id))), l = meant(all.filter(x => x.active).length ? all.filter(x => x.active || low(x.t) === low(asked) || low(x.h) === low(asked)) : all, asked, home, x => [x.h, x.t], Sx('SayNoListingOfThisConnectionIsCalled274g', "No {listing} of this {connection} is called {}", line(asked, 80) || '?'));
    return { P, l };
  }
  // the reservation a confirmation code or a guest's name means: of several of one guest, the one that is not over
  async function bookingOf(me, conn, asked) {
    const P = await homesOf(me), want = line(asked, 120).replace(/^[@#]/, ''), none = Sx('SayNoReservationOfThisConnectionHasAsItsCodeOrI9tvh', "No {reservation} of this {connection} has {} as its code or its {guest}", want || '?'); if (!want) refuse(none);
    const got = await portfolio.reservations(me, { view: 'list', sort: 'in', status: 'all', q: want }), today = new Date(now()).toISOString().slice(0, 10), rows = (got.rows || []).filter(b => low(b.code) === low(want) || low(b.h) === low(want) || fits(want, b.guest));
    const just = rows.filter(b => low(b.code) === low(want) || low(b.h) === low(want)), ahead = rows.filter(b => b.out >= today), hit = just.length ? just : ahead.length ? ahead : rows, b = meant(hit, hit.length === 1 ? hit[0].code || hit[0].h : want, x => x.code + ' (' + [x.guest, x.in + ' → ' + x.out, home(x.listing)].filter(Boolean).join(', ') + ')', x => [x.code, x.h, x.guest], none), whole = P.booking(b.h);
    if (!whole || !whole.keepers.includes(N(conn.id))) refuse(none); return { P, b: whole };
  }
  const held = taken => taken.map(t => t.from + ' → ' + t.to + ': ' + (t.guest || t.code || (t.why === 'booked' ? Sx('SayBooked52he', "booked") : t.note || Sx('SayBlocked7gwu', "blocked")))).join('; ');
  const why = g => { const w = line(g.why); if (w.length < 3) refuse(Sx('SaySayInALineWhyItIsKeptWithTheChange8lop', "Say in a line why: it is kept with the change")); return w; };
  const stay = s => s.in + ' → ' + s.out + ', ' + (s.nights === 1 ? Sx('Say1Night2e98', "1 night") : Sx('SayNights2p49', "{} nights", s.nights));

  // A booking of the member's own changed (apps/3900264.change.js): looked at, and once approved confirmed as it was looked at
  const change = (what, body, says) => ({
    plan: async (client, g, { me, site, conn, signs }) => {
      const { b } = await bookingOf(me, conn, g.reservation), want = { booking: b.h, do: what, why: why(g), signs, ...(await body(g, { me, conn, b })) }, { preview: p } = await as(() => rebook.change(site, me, want)), m = p.was.money || {}, t = (p.then && p.then.money) || {};
      if (!p.can) refuse(Sx('SayThoseNightsAreNotFreeThere8en0', "Those nights are not free there. {}", held(p.taken))); const own = p.price !== 'app';
      const lines = [...(p.then ? [...goes(stay(p.was), stay(p.then)), ...goes(home(p.was.listing), home(p.then.listing)), ...(what === 'late' ? [] : own ? goes(m.fare === undefined || m.fare === null ? '' : Sx('SayFare58g1', "Fare {}", coin(m.fare, m.cur)), Sx('SayFare58g1', "Fare {}", coin(t.fare, m.cur || t.cur))) : goes(m.total === undefined || m.total === null ? '' : coin(m.total, m.cur), t.total === undefined || t.total === null ? '' : coin(t.total, t.cur || m.cur)))] : ['-' + stay(p.was)]),
        ...(p.late ? [...goes(p.late.was ? Sx('SayLeavesAt03wx', "Leaves at {}", p.late.was) : '', Sx('SayLeavesAt03wx', "Leaves at {}", p.late.time)), ...(p.late.amount ? ['+' + Sx('SayCharge7j7o', "Charge {}", coin(p.late.amount, m.cur))] : [])] : []), ' ' + Sx('SayWhy9nmb', "Why: {}", p.why), ...p.warnings.map(w => ' ' + w)];
      return { on: home(p.was.listing), with: { ...want, seen: p.seen }, says: says(p, [p.booking.guest, p.booking.code].filter(Boolean).join(', ')), shows: [{ path: [p.booking.guest, p.booking.code].filter(Boolean).join(' · '), what: 'change', lines }] };
    },
    run: async (client, w, { me, site }) => { const r = await as(() => rebook.change(site, me, { ...w, confirm: true })); return { said: [Sx('SayTookIt52ya', "{} took it", r.app), ...(r.notes || [])].join('. ') }; }
  });
  const priced = g => (given(g.fare) ? { price: 'set', amount: String(g.fare) } : low(g.price) === 'same' ? { price: 'same' } : { price: 'app' });
  // Nights of a listing closed by hand, or opened again
  const nights = open => ({
    plan: async (client, g, { me, site, conn, signs }) => {
      const { l } = await listingOf(me, conn, g.listing), from = dayOf(g.first_night), last = dayOf(g.last_night) || from; if (!from || last < from) refuse(Sx('SaySayTheFirstNightAndTheLastAs20261226And2026125l3', "Say the first night and the last, as 2026-12-26 and 2026-12-28"));
      const want = { listing: l.h, in: from, out: shift(last, 1), open, ...(open ? { why: line(g.why) } : { why: why(g), reason: low(g.reason) }), signs }, { preview: p } = await as(() => rebook.nights(site, me, want)); if (!p.can) refuse(Sx('SayThoseNightsAreNotFreeThere8en0', "Those nights are not free there. {}", held(p.taken)));
      const span = p.nights === 1 ? from : from + ' … ' + last; return { on: home(p.listing), with: want, says: open ? Sx('SayOpenAtAgainAnybodyCanBookIt06ve', "Open {} at {} again: anybody can book it", span, home(p.listing)) : Sx('SayBlockAtNobodyCanBookIt00mq', "Block {} at {}: nobody can book it", span, home(p.listing)),
        shows: [{ path: home(p.listing), what: 'change', lines: [(open ? '-' : '+') + Sx('SayBlockedNights0asi', "Blocked: {}, {} nights", span, p.nights), ...(p.why ? [' ' + Sx('SayWhy9nmb', "Why: {}", p.why)] : []), ...p.warnings.map(w => ' ' + w)] }] };
    },
    run: async (client, w, { me, site }) => { const r = await as(() => rebook.nights(site, me, { ...w, confirm: true })); return { said: Sx('SayTookIt52ya', "{} took it", r.app) }; }
  });
  // The fields a listing may have changed through this connection: [{ id, key, name, handle }], its own or its custom fields; and what it holds of them
  async function fieldsOf(me, conn, kind) {
    const c = (await pms.editing(me)).find(x => x.id === N(conn.id)); if (!c) return []; const at = await pms.engine.ids(), list = kind === 'Listings' ? c.fields.map(f => ({ id: N(at.field.get(f.key)), key: f.key })) : (await pms.engine.fieldsHeld(c.id, kind)).map(f => ({ id: N(f.entity), key: '@' + f.entity }));
    const named = new Map((list.length ? await mench.entities(q, { id: list.map(f => f.id).filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u])); return list.filter(f => named.has(f.id)).map(f => ({ ...f, name: named.get(f.id).name, handle: named.get(f.id).handle }));
  }
  const field = kind => ({
    plan: async (client, g, { me, site, conn }) => {
      const { l } = await listingOf(me, conn, g.listing), f = meant(await fieldsOf(me, conn, kind), g.field, x => x.name, x => [x.handle, x.key], Sx('SayNoFieldOfAListingThatCanBeChangedIsCalled56xx', "No field of {a listing} that can be changed is called {}", line(g.field, 80) || '?')), changes = [{ h: l.h, p: kind, k: f.key, to: String(g.to ?? '').replace(/\r/g, '').slice(0, 20000) }];
      const { says: [s] } = await as(() => editor.act(site, me, { changes })); if (!s || s.no) refuse((s && s.no) || Sx('SayThatCannotBeChangedFromHere', "That cannot be changed from here")); if (s.same) refuse(Sx('SayOfSaysThatAlready7v78', "{} of {} says that already", f.name, home(l)));
      const cut = v => String(v || '').split('\n'); return { on: home(l), with: { changes, was: s.from || '' }, says: Sx('SayChangeOf8cs0', "Change {} of {}", f.name, home(l)), shows: [{ path: home(l) + ' · ' + f.name, what: 'change', lines: [...cut(s.from).filter(Boolean).map(x => '-' + x), ...cut(s.to).filter(Boolean).map(x => '+' + x)] }] };
    },
    run: async (client, w, { me, site }) => {
      const look = await as(() => editor.act(site, me, { changes: w.changes })), s = look.says[0] || {}; if (s.no) refuse(s.no); if (!s.same && String(s.from || '') !== String(w.was || '')) refuse(Sx('SayItWasChangedSinceThisWasProposedAndIsNotWrit24oy', "It was changed since this was proposed, and is not written over. Ask again")); if (s.same) return { said: Sx('SayItSaysThatAlready', "It says that already") };
      await as(() => editor.act(site, me, { changes: w.changes, confirmed: true })); return { said: Sx('SayWrittenOnMenchAndOnItsWayToThePMSWhichIsRead0xyq', "Written on {Mench} and on its way to the {PMS}, which is read again as it takes it") };
    }
  });

  const actions = require('../skills').actions;
  const Guesty = actions([
    { key: 'reservation', is: 'SeeHowAReservationStands', takes: ['reservation'], run: async (client, g, { me, conn }) => {
      const { b } = await bookingOf(me, conn, g.reservation), row = { code: b.code, guest: b.guest, listing: home(b.listing), arrives: b.in, leaves: b.out, nights: b.nights, guests: b.guests, status: b.status, channel: b.ch, total: given(b.total) ? coin(b.total, b.cur) : '' }, may = await rebook.may(me, b.h);
      if (!may.can) return bare({ ...row, can_be_changed: false, why_not: may.site ? Sx('SayItWasBookedAtAndIsChangedThere9y6y', "It was booked at {}, and is changed there", may.site) : may.why || '' });
      const f = await as(() => rebook.form(me, { booking: b.h })), m = f.now.money || {}; return bare({ ...row, arrives: f.now.in, leaves: f.now.out, nights: f.now.nights, status: f.booking.status, leaves_at: f.leaves, fare: given(m.fare) ? coin(m.fare, m.cur) : '', total: given(m.total) ? coin(m.total, m.cur) : row.total, paid: m.paid ? coin(m.paid, m.cur) : '', can_be_changed: true, other_homes: f.homes.length });
    } },
    { key: 'nights', is: 'SeeWhatHoldsTheNightsOfAListing', takes: ['listing', 'first_night', 'last_night?'], run: async (client, g, { me, conn }) => {
      const { l } = await listingOf(me, conn, g.listing), from = dayOf(g.first_night), last = dayOf(g.last_night) || from; if (!from || last < from) refuse(Sx('SaySayTheFirstNightAndTheLastAs20261226And2026125l3', "Say the first night and the last, as 2026-12-26 and 2026-12-28")); const to = shift(from, Math.min(MOST.nights, Math.round((Date.parse(last) - Date.parse(from)) / DAY) + 1));
      const r = await as(() => rebook.held(me, { listing: l.h, in: from, out: to })), full = new Set(r.taken.flatMap(t => { const out = []; for (let d = t.from; d < t.to; d = shift(d, 1)) out.push(d); return out; })), free = []; for (let d = from; d < to; d = shift(d, 1)) if (!full.has(d)) free.push(d);
      return bare({ listing: home(l), first_night: from, last_night: shift(to, -1), free: free.length === r.nights ? 'every night' : free.join(', ') || 'none', taken: r.taken.map(t => bare({ first_night: t.from, last_night: shift(t.to, -1), by: t.guest || t.code || (t.why === 'booked' ? 'a reservation' : 'blocked'), code: t.code, why: t.note || (t.why === 'booked' ? '' : t.why) })) });
    } },
    { key: 'listing', is: 'SeeWhatAListingSays', takes: ['listing'], run: async (client, g, { me, conn }) => {
      const { l } = await listingOf(me, conn, g.listing), own = await fieldsOf(me, conn, 'Listings'), had = (await pms.engine.valuesHeld(conn.id, [l.id], own.map(f => f.id))).get(l.id) || new Map(), custom = await fieldsOf(me, conn, 'ListingCustomFields').catch(() => []);
      return bare({ listing: home(l), fields: Object.fromEntries(own.map(f => [f.name, had.get(f.id) || ''])), custom_fields: custom.map(f => f.name) });
    } },
    { key: 'change_nights', is: 'ChangeTheNightsOfAReservationOnceApproved', takes: ['reservation', 'arrives?', 'leaves?', 'price?', 'fare?', 'why'], ...change('dates', async (g, { b }) => ({ in: dayOf(g.arrives) || b.in, out: dayOf(g.leaves) || b.out, ...priced(g) }), (p, who) => Sx('SayGiveOtherNightsAt6qlj', "Give {} other nights: {} → {} at {}", who, p.then.in, p.then.out, home(p.then.listing))) },
    { key: 'change_home', is: 'MoveAReservationToAnotherHomeOnceApproved', takes: ['reservation', 'listing', 'price?', 'fare?', 'why'], ...change('home', async (g, { me, conn }) => ({ listing: (await listingOf(me, conn, g.listing)).l.h, ...priced(g) }), (p, who) => Sx('SayMoveFromTo9p05', "Move {} from {} to {}", who, home(p.was.listing), home(p.then.listing))) },
    { key: 'late_check_out', is: 'GiveALateCheckOutOnceApproved', takes: ['reservation', 'time', 'charge?', 'why'], ...change('late', async g => ({ time: line(g.time, 8), amount: given(g.charge) ? String(g.charge) : '' }), (p, who) => (p.late.amount ? Sx('SayLateCheckOutForUntilCharged18w3', "Late check-out for {}: until {}, charged {}", who, p.late.time, coin(p.late.amount, (p.was.money || {}).cur)) : Sx('SayLateCheckOutForUntil1fg1', "Late check-out for {}: until {}", who, p.late.time))) },
    { key: 'cancel_reservation', is: 'CancelAReservationOnceApproved', takes: ['reservation', 'by?', 'why'], ...change('end', async g => ({ by: low(g.by) }), (p, who) => Sx('SayCancelAt8y1u', "Cancel {}: {} at {}", who, p.was.in + ' → ' + p.was.out, home(p.was.listing))) },
    { key: 'block_nights', is: 'BlockNightsOnceApproved', takes: ['listing', 'first_night', 'last_night?', 'reason?', 'why'], ...nights(false) },
    { key: 'open_nights', is: 'OpenBlockedNightsOnceApproved', takes: ['listing', 'first_night', 'last_night?', 'why?'], ...nights(true) },
    { key: 'make_reservation', is: 'MakeAReservationOnceApproved', takes: ['listing', 'arrives', 'leaves', 'guest', 'email?', 'phone?', 'adults?', 'children?', 'fare?', 'cleaning?', 'state?'],
      plan: async (client, g, { me, site, conn }) => {
        const { P, l } = await listingOf(me, conn, g.listing), name = line(g.guest, 120); let guest = null;
        if (given(g.email) || given(g.phone)) { const [first, ...rest] = name.split(' '); guest = { first, last: rest.join(' '), email: line(g.email, 200), phone: line(g.phone, 40) }; }
        else { const got = await portfolio.people(me, { q: name, kind: 'Guests' }), rows = (got.rows || []).filter(p => (P.person(p.h) || { keepers: [] }).keepers.includes(N(conn.id))); guest = meant(rows, name, p => p.name, p => [p.h], Sx('SayNoGuestOfThisConnectionIsCalledGiveTheirEmai4f7n', "No {guest} of this {connection} is called {}. Give their email and their phone too, and they are made", name || '?')).h; }
        const want = { kind: 'guest', listing: l.h, in: dayOf(g.arrives), out: dayOf(g.leaves), guests: { adults: g.adults ?? 1, children: g.children ?? 0 }, guest, status: ['confirmed', 'reserved', 'inquiry'].includes(low(g.state)) ? low(g.state) : 'confirmed', ...(given(g.fare) ? { fare: String(g.fare) } : {}), ...(given(g.cleaning) ? { cleaning: String(g.cleaning) } : {}) }, { preview: p } = await as(() => reserve.make(site, me, want));
        if (p.clashes.length) refuse(Sx('SayThoseNightsAreNotFreeThere8en0', "Those nights are not free there. {}", p.clashes.map(c => c.in + ' → ' + c.out + ': ' + (c.guest || c.code)).join('; ')));
        return { on: home(l), with: want, says: Sx('SayMakeAReservationForAt6cu5', "Make {a reservation} for {} at {}: {} → {}", p.guest.name, home(l), p.in, p.out), shows: [{ path: home(l), what: 'change', lines: ['+' + stay(p), '+' + p.guest.name + ', ' + Sx('SayAdultsChildren1kz2', "{} adults, {} children", p.guests.adults, p.guests.children), '+' + p.status, ...(p.fare === null || p.fare === undefined ? [] : ['+' + Sx('SayFare58g1', "Fare {}", coin(p.fare, p.cur))]), ...p.warnings.map(w => ' ' + w)] }] };
      },
      run: async (client, w, { me, site }) => { const r = await as(() => reserve.make(site, me, { ...w, confirm: true })); return { said: Sx('SayMadeIt7flt', "{} made it: {}", r.app, r.made.code || '') }; } },
    { key: 'answer_guest', is: 'AnswerAGuestOnceApproved', takes: ['reservation', 'words'],
      plan: async (client, g, { me, conn }) => {
        const { b } = await bookingOf(me, conn, g.reservation), text = String(g.words ?? '').replace(/\r/g, '').trim(); if (!text) refuse(Sx('SaySayWhatToWrite', "Say what to write"));
        const { about } = await portfolio.reservation(me, b.h), [chat] = await inbox.about(me, about); if (!chat) refuse(Sx('SayThereIsNoConversationWithYet3b1e', "There is no {conversation} with {} yet", b.guest || b.code)); const can = await as(() => messaging.about(null, me, chat.tag)); if (!can.can || !can.can.text) refuse(can.why || Sx('SayThatConversationCannotBeAnsweredFromHere', "That {conversation} cannot be answered from here")); if (can.most && text.length > can.most) refuse(Sx('SayAnAnswerIsCharactersAtMost4bva', "An answer is {} characters at most", can.most));
        const way = (can.ways || [])[0]; return { on: b.guest || b.code, with: { thread: chat.tag, text, ...(way ? { way: way.key } : {}) }, says: way ? Sx('SayWriteToBy8fna', "Write to {} by {}", b.guest || b.code, way.name) : Sx('SayWriteTo5yvr', "Write to {}", b.guest || b.code), shows: [{ path: [b.guest, b.code, home(b.listing)].filter(Boolean).join(' · '), what: 'change', lines: text.split('\n').map(x => '+' + x) }] };
      },
      run: async (client, w, { me, site }) => { await as(() => messaging.send(site, me, w)); return { said: Sx('SaySent', "Sent") }; } },
    { key: 'change_listing', is: 'ChangeAListingOnceApproved', takes: ['listing', 'field', 'to'], ...field('Listings') },
    { key: 'change_custom_field', is: 'ChangeACustomFieldOnceApproved', takes: ['listing', 'field', 'to'], ...field('ListingCustomFields') }
  ]);

  const tool = (conn, l) => ({ connection: conn.handle, listing: l.h }), PRICE = { base: 'BasePrice', lowest: 'MinPrice', highest: 'MaxPrice' };
  const PriceLabs = actions([
    { key: 'prices', is: 'SeeThePricesOfAListing', takes: ['listing', 'first_night?', 'last_night?'], run: async (client, g, { me, site, conn }) => {
      const { l } = await listingOf(me, conn, g.listing, true), s = await as(() => pms.settings(site, me, tool(conn, l))), of = k => (s.holds.find(h => h.key === k) || {}).value, from = dayOf(g.first_night) || new Date(now()).toISOString().slice(0, 10), last = dayOf(g.last_night) || (g.first_night ? from : shift(from, 13)), to = shift(from, Math.max(0, Math.min(MOST.nights, Math.round((Date.parse(last) - Date.parse(from)) / DAY) + 1) - 1));
      const by = await as(() => pms.nightly(me, conn.handle, l.h, from, to)); return bare({ listing: home(l), currency: by.currency || of('Currency'), base: of('BasePrice'), lowest: of('MinPrice'), highest: of('MaxPrice'), recommended_base: of('RecommendedBasePrice'), nights: (by.nights || []).map(n => bare({ night: n.day, price: n.price, shortest_stay: n.stay, demand: n.demand, booked_or_blocked: n.shut || undefined })) });
    } },
    { key: 'change_price', is: 'ChangeABasePriceOnceApproved', takes: ['listing', 'base?', 'lowest?', 'highest?'],
      plan: async (client, g, { me, site, conn }) => {
        const { l } = await listingOf(me, conn, g.listing, true), set = Object.fromEntries(Object.entries(PRICE).filter(([k]) => given(g[k])).map(([k, f]) => [f, String(g[k])])); if (!Object.keys(set).length) refuse(Sx('SaySayTheNewBaseLowestOrHighestPrice8nsm', "Say the new base, lowest or highest price")); const r = await as(() => pms.settings(site, me, { ...tool(conn, l), set }));
        if (!r.may) refuse(Sx('SayOnlyWhoeverMayConnectAppsSendsAChangeTo9pnt', "Only whoever may connect {apps} sends a change to {}", r.app)); if (!r.review.length) refuse(Sx('SayNothingWouldChangeAlreadyHoldsThis5eo7', "Nothing would change: {} already holds this", r.app));
        return { on: home(l), with: { ...tool(conn, l), set, seen: Object.fromEntries(r.review.map(c => [c.key, c.from])) }, says: Sx('Say1leh', "{}: {}", home(l), r.review.map(c => c.name + ' ' + (c.from || '–') + ' → ' + c.to).join(', ')), shows: [{ path: home(l), what: 'change', lines: r.review.flatMap(c => goes(c.from ? c.name + ' ' + c.from : '', c.name + ' ' + c.to)) }] };
      },
      run: async (client, w, { me, site }) => { const r = await as(() => pms.settings(site, me, { ...w, confirmed: true })); return { said: [r.took.length ? Sx('SayTookIt52ya', "{} took it", r.app) : '', ...r.kept.map(c => Sx('SayHolds1pnd', "{}: {} holds {}", c.name, r.app, c.holds || '–')), ...(r.errors || []).map(e => line(e, 200))].filter(Boolean).join('. ') }; } },
    { key: 'change_night_prices', is: 'ChangeThePriceOfNightsOnceApproved', takes: ['listing', 'first_night', 'last_night?', 'percent?', 'price?', 'shortest_stay?', 'why'],
      plan: async (client, g, { me, site, conn }) => {
        const { l } = await listingOf(me, conn, g.listing, true), from = dayOf(g.first_night), last = dayOf(g.last_night) || from; if (!from || last < from) refuse(Sx('SaySayTheFirstNightAndTheLastAs20261226And2026125l3', "Say the first night and the last, as 2026-12-26 and 2026-12-28")); const days = Math.round((Date.parse(last) - Date.parse(from)) / DAY) + 1; if (days > MOST.nights) refuse(Sx('SayNightsAtTheMostAtOnce99h7', "{} nights at the most at once", MOST.nights));
        const stay$ = Math.round(N(g.shortest_stay) || 0), at = given(g.price) ? N(g.price) : 0, now = at ? new Map((await as(() => pms.nightly(me, conn.handle, l.h, from, last))).nights.map(n => [n.day, n.price])) : new Map(); if (given(g.price) && !(at > 0)) refuse(Sx('SayWriteAnAmountAsANumberLike4507twk', "Write an amount as a number, like 450"));
        const list = Array.from({ length: days }, (_, i) => shift(from, i)).map(day => ({ day, pct: at ? (now.get(day) ? Math.round((at / now.get(day) - 1) * 100) : 0) : Math.round(N(g.percent) || 0), stay: stay$ })), want = { ...tool(conn, l), nights: list, reason: why(g) }, r = await as(() => pms.nights(site, me, want));
        if (!r.may) refuse(Sx('SayOnlyWhoeverMayConnectAppsSendsAChangeTo9pnt', "Only whoever may connect {apps} sends a change to {}", r.app)); if (!r.nights.length) refuse(r.low ? Sx('SayThoseNightsAreAtTheLowestPriceThisListingMay3ns4', "Those nights are at the lowest price this {listing} may have") : Sx('SayThoseNightsHaveAPriceOfTheirOwnAtWhichStaysA99z4', "Those nights have a price of their own at {}, which stays as it is", r.app));
        const span = r.nights[0].day + (r.nights.length > 1 ? ' … ' + r.nights[r.nights.length - 1].day : ''); return { on: home(l), with: { ...want, nights: r.nights.map(({ day, pct, stay }) => ({ day, pct, stay })), seen: r.nights.map(x => x.price || 0) }, says: Sx('SayOtherPricesFor2j1x', "{}: other prices for {}", home(l), span),
          shows: [{ path: home(l), what: 'change', lines: [...r.nights.flatMap(x => (x.pct ? ['-' + x.day + ': ' + coin(x.price, r.currency), '+' + x.day + ': ' + coin(x.after, r.currency) + ' (' + (x.pct > 0 ? '+' : '−') + Math.abs(x.pct) + '%)'] : [])), ...(stay$ ? ['+' + Sx('SayShortestStay0fdm', "Shortest stay {}", stay$)] : []), ...(r.own ? [' ' + Sx('SayMoreHaveAPriceOfTheirOwnAndStayAsTheyAre1p0f', "{} more have a price of their own and stay as they are", r.own)] : []), ' ' + Sx('SayWhy9nmb', "Why: {}", want.reason)] }] };
      },
      run: async (client, w, { me, site }) => { const { seen, ...want } = w, look = await as(() => pms.nights(site, me, want)); if (look.nights.length !== want.nights.length || look.nights.some((x, i) => Math.abs((x.price || 0) - (seen[i] || 0)) > 1)) refuse(Sx('SayThePricesChangedSinceThisWasProposedAskAgain8qxg', "The prices changed since this was proposed. Ask again")); const r = await as(() => pms.nights(site, me, { ...want, confirmed: true })); return { said: Sx('SayTookTheChangeOfNights72u3', "{} took the change of {} nights", r.app, r.sent) }; } }
  ]);

  const Twilio = actions([
    { key: 'text', is: 'SendATextOnceApproved', takes: ['to', 'words', 'from?'],
      plan: async (client, g, { me, site, conn }) => {
        const text = String(g.words ?? '').replace(/\r/g, '').trim(), asked = line(g.to, 120); if (!text) refuse(Sx('SaySayWhatToWrite', "Say what to write")); if (text.length > 1600) refuse(Sx('SayATextIs1600CharactersAtMost2li7', "A text is 1,600 characters at most"));
        let to = /^\+?[\d\s().-]{7,}$/.test(asked) ? sitekey.phone(asked) : '', name = to; if (!to) { const P = await homesOf(me), got = await portfolio.people(me, { q: asked }), p = meant((got.rows || []).filter(x => (P.person(x.h) || {}).phone), asked, x => x.name, x => [x.h, x.aka], Sx('SayNobodyCalledHasAPhoneOnMenchGiveTheNumberWit6nea', "Nobody called {} has a phone on {Mench}. Give the number, with its country code", asked || '?')); name = p.name; to = sitekey.phone(P.person(p.h).phone); }
        if (!/^\+[1-9]\d{6,14}$/.test(to)) refuse(Sx('SayWriteTheNumberWithItsCountryCodeLike160455500q90', "Write the number with its country code, like +1 604 555 0100"));
        const src = ((await messaging.froms(site, me)) || { sources: [] }).sources.find(s => s.connection === conn.handle), lines = (src && src.numbers) || []; if (!lines.length) refuse(Sx('SayThisConnectionHasNoNumberATextCanBeSentFrom', "This {connection} has no number a text can be sent from")); const from = lines.length === 1 && !given(g.from) ? lines[0] : meant(lines, given(g.from) ? g.from : lines.length === 1 ? lines[0].number : ' ', x => x.name || x.number, x => [x.number], Sx('SaySayWhichOfTheseNumbersItIsSentFrom0lhe', "Say which of these numbers it is sent from: {}", lines.map(x => x.name || x.number).join(', ')));
        return { on: name, with: { connection: conn.handle, from: from.number, to, text }, says: Sx('SayTextFrom4cqd', "Text {} from {}", name, from.name || from.number), shows: [{ path: name === to ? to : name + ' · ' + to, what: 'change', lines: text.split('\n').map(x => '+' + x) }] };
      },
      run: async (client, w, { me, site }) => { await as(() => messaging.send(site, me, w)); return { said: Sx('SaySent', "Sent") }; } }
  ]);
  // What of this an app can do that is described on Mench: what its description says it takes, and no more (3900164.does.js)
  const does = A => (A.books && A.books.changes) || {}, CAN = { nights: A => !!does(A).nights, block_nights: A => !!does(A).nights, open_nights: A => !!does(A).nights, cancel_reservation: A => !!does(A).end, change_nights: A => !!does(A).dates, answer_guest: A => !!A.answers, listing: A => !!(A.writes && A.writes.Listings), change_listing: A => !!(A.writes && A.writes.Listings) };
  const described = A => (A && typeof A.said === 'string' ? Guesty.filter(a => CAN[a.key] && CAN[a.key](A)) : []);
  /** The one of a kind that a name, a handle or an address means to this member, by the number it has at the app of this connection: { id, name }; null where it is such a number already, as one the model looked up
      @param {any} me @param {any} conn @param {string} kind @param {string} asked */
  async function named(me, conn, kind, asked) {
    const typed = line(asked, 300), [, at] = /^@([A-Za-z0-9]+)$/.exec(typed) || [], [, tag] = /^(?:https?:\/\/[^/\s]+\/|[#/])([A-Za-z0-9]+)$/.exec(typed) || [], its = async (id, name) => { const own = id ? await pms.engine.pmsIdOf(N(conn.id), kind, N(id)) : ''; return own ? { id: own, name } : null; };
    if (at || tag) { const [x] = at ? await mench.entities(q, { named: at }, 'id') : await mench.intents(q, { named: tag }, 'id'); return (x && await its(x.id, typed)) || refuse(Sx('SayIsNothingThisConnectionBroughtInWithANumberO7k1z', "{} is nothing this {connection} brought in with a number of its own", typed)); }
    const look = { Listings: async () => { const { l } = await listingOf(me, conn, typed); return its(l.id, home(l)); }, Reservations: async () => { const { b } = await bookingOf(me, conn, typed); return its(b.id, [b.guest, b.code].filter(Boolean).join(', ')); },
      Guests: async () => { const P = await homesOf(me), got = await portfolio.people(me, { q: typed, kind: 'Guests' }), p = meant((got.rows || []).filter(x => (P.person(x.h) || { keepers: [] }).keepers.includes(N(conn.id))), typed, x => x.name, x => [x.h], Sx('SayNoGuestOfThisConnectionIsCalled2ft2', "No {guest} of this {connection} is called {}", typed)); return its(P.person(p.h).id, p.name); } }[kind];
    return look ? look().catch(e => { if (e instanceof PmsError && /\d/.test(typed) && !/\s/.test(typed)) return null; throw e; }) : null;
  }
  return Object.defineProperties({ Guesty, PriceLabs, twilio: Twilio }, { described: { value: described }, named: { value: named } });      // (by the name each adapter was born with)
};
Object.assign(module.exports, { fits });
