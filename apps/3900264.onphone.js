// App 3900264 on mench.com: Reservations (@Reservations), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* Who comes, who leaves and who stays, by the quick choices Mench has for them, each reservation found by its guest, its code or its home; and one of them whole, with the conversation of its guest. */
const Sx = require('../say');
const { Messages } = require('../ids').WORDS;
const stays = (c, x) => [c.days(x.in, x.out), x.nights === 1 ? Sx('Say1Night2e98', "1 night") : x.nights ? Sx('SayNights2p49', "{} nights", c.n(x.nights)) : '', x.guests === 1 ? Sx('Say1Guest8u8q', "1 {guest}") : x.guests ? Sx('SayGuests4wwl', "{} {guests}", c.n(x.guests)) : '', x.ch].filter(Boolean).join(' · ');
/** a reservation as a line: who, where, and from when to when @param {any} c @param {any} x */
const line = (c, x) => ({ title: x.guest || x.code || '–', about: x.listing && x.listing.t, more: stays(c, x), value: x.total ? c.money(x.total, x.cur) : undefined, at: c.to(3900264, { booking: x.h }) });

module.exports = async c => {
  const { a } = c; if (a.booking) return one(c); const day = c.today(), next = c.today(new Date(Date.now() + 86400000)), asks = { 'in-today': { in: day + '..' + day }, 'in-tomorrow': { in: next + '..' + next }, 'out-today': { out: day + '..' + day }, staying: { stay: day }, all: {} };
  const quick = (await c.menu('ReservationsQuick')).filter(e => asks[e.key]), on = a.q || a.listing ? 'all' : quick.some(e => e.key === a.to) ? a.to : 'all', r = await c.read('reservations', { ...asks[on], q: a.q, listing: a.listing, skip: a.skip }), title = (await c.called('Reservations')).name, no = c.not(r, title); if (no) return no;
  if (r.none || r.activated === 0) return { title, rows: [{ words: Sx('SayGenieIsOnForNoListingYet', "{Genie} is on for no {listing} yet"), quiet: true }] };
  return { title, find: c.here({ q: '' }), typed: a.q || undefined, tabs: a.listing ? undefined : quick.map(e => ({ name: e.name, at: c.here({ to: e.key === 'all' ? '' : e.key }), on: e.key === on || undefined })), about: r.total === 1 ? Sx('Say1Reservation63da', "1 {reservation}") : Sx('SayReservations8a6i', "{} {reservations}", c.n(r.total)),
    rows: r.rows.length ? r.rows.map(x => line(c, x)) : [{ words: Sx('SayNoReservationsYet', "No {reservations} yet"), quiet: true }], next: r.more ? c.here({ ...a, skip: (r.skip || 0) + r.rows.length }) : undefined };
};
async function one(c) {
  const r = await c.read('reservations/one', { booking: c.a.booking }), no = c.not(r); if (no) return no; const x = r.booking; if (!x) return { no: Sx('SayThatReservationCouldNotBeOpened6ibc', "That {reservation} could not be opened.") };
  const [chat] = r.chats || [], says = f => { const v = String(f.value || ''); return f.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(v.slice(0, 10)) ? c.day(v) : v; };
  return { title: x.guest || x.code, about: [x.status, x.ch, x.code].filter(Boolean).join(' · '), rows: [{ numbers: [x.total ? { name: Sx('SayTotal', "Total"), value: c.money(x.total, x.cur), about: x.night ? Sx('SayANight0z88', "{} a night", c.money(x.night, x.cur)) : undefined } : null, { name: c.days(x.in, x.out), value: c.n(x.nights), about: x.nights === 1 ? Sx('Say1Night2e98', "1 night") : Sx('SayNights2p49', "{} nights", c.n(x.nights)) }].filter(Boolean) },
    x.listing && { title: x.listing.t, about: x.listing.parent || undefined, at: c.to(3900242, { listing: x.listing.h }) }, chat && { title: Sx('SayOpenTheConversation', "Open the {conversation}"), about: c.ago(chat.time), at: c.to(Messages, { thread: chat.tag }), fresh: !chat.done || undefined }, await c.asks('@' + x.h), ...(r.fields || []).filter(f => String(f.value || '').trim()).map(f => ({ title: says(f), about: f.name }))].filter(Boolean) };
}
module.exports.line = line;
