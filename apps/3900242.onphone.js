// App 3900242 on mench.com: Listings (@Listings), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* The homes, found by name, city or tag, the ones Genie is on for first; and one of them, with who comes next and everything its connection says of it. */
const Sx = require('../say');
const bookings = require('./3900264.onphone'), low = s => String(s || '').toLowerCase(), AT = 60;
const sleeps = (c, x) => [x.beds || x.beds === 0 ? (x.beds ? Sx('SayBedrooms8ux1', "{} bedrooms", c.n(x.beds)) : Sx('SayStudio', "Studio")) : '', x.guests ? (x.guests === 1 ? Sx('Say1Guest8u8q', "1 {guest}") : Sx('SayGuests4wwl', "{} {guests}", c.n(x.guests))) : ''].filter(Boolean).join(' · ');

module.exports = async c => {
  const { a } = c; if (a.listing) return one(c); const r = await c.read('listings'), title = (await c.called('Listings')).name, no = c.not(r, title); if (no) return no; const on = x => !!(x.genie && x.genie.on), want = low(a.q).split(/\s+/).filter(Boolean), skip = Math.max(0, Number(a.skip) || 0);
  const all = (r.listings || []).filter(x => !x.gone && (a.q || a.all ? true : x.active !== false) && want.every(w => low([x.t, x.full, x.where, ...(x.tags || []), x.parent && x.parent.t].join(' ')).includes(w))).sort((x, y) => on(y) - on(x) || (y.active !== false) - (x.active !== false) || String(x.t).localeCompare(String(y.t))), part = all.slice(skip, skip + AT);
  return { title, find: c.here({ q: '' }), typed: a.q || undefined, about: all.length === 1 ? Sx('Say1Listing25u1', "1 {listing}") : Sx('SayListings8f6b', "{} {listings}", c.n(all.length)), next: all.length > skip + part.length ? c.here({ ...a, skip: skip + part.length }) : undefined,
    rows: part.length ? part.map(x => ({ title: x.t, cover: x.pic || undefined, about: [x.where, x.parent && x.parent.t].filter(Boolean).join(' · ') || undefined, more: [sleeps(c, x), x.active === false ? Sx('SayInactiveInThePMS6syx', "Inactive in the {PMS}") : x.listed === false ? Sx('SayUnlisted', "Unlisted") : ''].filter(Boolean).join(' · ') || undefined, value: x.price ? c.money(x.price, x.cur) : undefined, tone: on(x) ? undefined : 'muted', at: c.here({ listing: x.h }) })) : [{ words: Sx('SayNoListingFitsTheseFilters', "No {listing} fits these filters"), quiet: true }] };
};
async function one(c) {
  const h = String(c.a.listing).replace(/^@/, ''), today = c.today(), [r, next] = await Promise.all([c.read('listings/one', { listing: h }), c.read('reservations', { listing: h, out: today + '..' }).catch(() => null)]), no = c.not(r); if (no) return no; const x = r.listing; if (!x) return { no: Sx('SayThatListingCouldNotBeOpened4pow', "That {listing} could not be opened.") };
  const ahead = ((next && next.rows) || []).filter(b => b.out >= today).sort((p, q) => String(p.in).localeCompare(String(q.in))), link = v => (/^https?:\/\//.test(v) ? 'web/' + v : undefined);
  return { title: x.t, about: [x.where, sleeps(c, x)].filter(Boolean).join(' · '), photo: x.pic || undefined, rows: [await c.asks('@' + x.h), ...(ahead.length ? [{ head: (await c.called('Reservations')).name, n: ahead.length }, ...ahead.slice(0, 6).map(b => bookings.line(c, b)), ...(ahead.length > 6 ? [{ title: Sx('SayShowMore', "Show more"), at: c.to(3900264, { listing: x.h }) }] : [])] : []),
    { head: x.full || x.t }, ...(r.fields || []).filter(f => String(f.value || '').trim()).map(f => ({ title: String(f.value), about: f.name, at: link(String(f.value)) }))].filter(Boolean) };
}
