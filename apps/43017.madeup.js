// App 43017 on mench.com: Guesty (@Guesty).
// A Guesty with nobody in it: it answers what the connector asks (apps/43017.js) as Guesty's Open API does, and every home, guest, stay, message and review in it is made up.
// What Mench is, in full: https://mench.com/about
'use strict';
/* answer(a, { method, url, body })   what an address gives out of an account: { status, body }. tools/guesty.js is a server around it, on which an import is tried
   world(says, now)                   the account of the demo (apps/7970506.demo.js) as it stands at a moment. What it is made of is Mench's: `says.homes` (#HomesThatAreMadeUp), `says.asks` (#WhatMadeUpGuestsWrite) and
                                      `says.thinks` (#WhatMadeUpGuestsThink), each the rows of a table. Who stays where and when, what they pay and what they write follows from these and from a throw of the dice that falls
                                      the same way each time it is asked, so a stay is the same one tomorrow. Time goes on in it by itself: a booking is there once it was made, a message once it was written, and
                                      what a guest asked lately is answered a day later, so that there is always something that waits
   asked(keys, account, other)        a fetch that answers for that account where it is asked with its keys, and hands on everything else */
const crypto = require('crypto');
const DAY = 86400000, HOUR = 3600000, MINUTE = 60000, iso = t => new Date(t).toISOString(), day = t => iso(t).slice(0, 10);
const hex = (s, n = 24) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, n), pick = (a, x) => a[Math.min(a.length - 1, Math.floor(x * a.length))];
const page = (rows, u) => { const skip = Number(u.searchParams.get('skip')) || 0, limit = Number(u.searchParams.get('limit')) || 25; return { results: rows.slice(skip, skip + limit), count: rows.length, limit, skip, total: rows.length }; };
const cursor = (rows, u, size) => { const from = Number(Buffer.from(u.searchParams.get('cursorAfter') || '', 'base64').toString() || 0), got = rows.slice(from, from + size), next = from + size; return { rows: got, after: next < rows.length ? Buffer.from(String(next)).toString('base64') : '' }; };

/* ---------- what each address gives out ---------- */
function answer(a, { method = 'GET', url: u, body = '' }) {
  const p = u.pathname.replace(/^\/v1/, ''), send = (status, o) => ({ status, body: o });
  const kind = method + ' ' + p.replace(/[a-f0-9]{24}/g, ':id'); a.asked[kind] = (a.asked[kind] || 0) + 1;
  const id = (/([a-f0-9]{24})/.exec(p) || [])[1];
  if (method !== 'GET') {
    let j = {}; try { j = JSON.parse(body || '{}'); } catch (e) { /* not JSON */ }
    if (p === '/webhooks') { const h = { _id: hex('hook' + a.hooks.length + j.url), url: j.url, events: j.events }; a.hooks.push(h); return send(200, h); }
    if (/^\/webhooks\//.test(p)) { const h = a.hooks.find(x => x._id === id); if (method === 'DELETE') { a.hooks = a.hooks.filter(x => x !== h); return send(200, {}); } if (h) Object.assign(h, { url: j.url, events: j.events }); return send(200, h || {}); }
    if (/^\/availability-pricing\/api\/calendar\/listings\/[a-f0-9]{24}$/.test(p)) { const off = a.nights.get(id) || new Map(); a.nights.set(id, off); for (let t = Date.parse(j.startDate); t <= Date.parse(j.endDate); t += DAY) if (j.status === 'available') off.delete(day(t)); else off.set(day(t), j.note || ''); }      // nights closed by hand, and opened again
    a.changes.push({ at: new Date().toISOString(), what: kind, body: JSON.stringify(j).slice(0, 300) }); return send(200, { _id: id || hex('new' + a.changes.length), data: { _id: hex('sent' + a.changes.length), createdAt: new Date().toISOString() } });
  }
  if (p === '/accounts/me') return send(200, { _id: a.id, name: a.name, timezone: a.zone, email: 'demo@example.com' });
  if (/^\/accounts\/.+\/custom-fields$/.test(p)) return send(200, a.fields);
  if (/^\/properties-api\/custom-fields\//.test(p)) { const l = a.listings.find(x => x._id === id); return send(200, l ? l.__custom : []); }
  if (p === '/properties-api/amenities/supported') return send(200, ['Wireless Internet', 'Kitchen', 'Heating', 'Washer', 'Free parking on premises']);
  if (p === '/properties-api/complexes') return send(200, { results: [] });
  if (p === '/listings/tags') return send(200, [...new Set(a.listings.flatMap(l => l.tags))]);
  if (p === '/listings') { const act = u.searchParams.get('active'), ids = u.searchParams.get('ids'); let rows = a.listings; if (act !== null) rows = rows.filter(l => String(l.active) === act); if (u.searchParams.get('listed') !== null) rows = rows.filter(l => String(l.isListed) === u.searchParams.get('listed')); if (ids) rows = rows.filter(l => ids.split(',').includes(l._id)); return send(200, page(rows.map(({ __custom, ...l }) => l), u)); }
  if (/^\/listings\/[a-f0-9]{24}$/.test(p)) { const l = a.listings.find(x => x._id === id); if (!l) return send(404, {}); const { __custom, ...x } = l; return send(200, x); }
  if (p === '/integrations') return send(200, page([{ _id: hex('i1'), platform: 'airbnb2' }, { _id: hex('i2'), platform: 'bookingCom' }, { _id: hex('i3'), platform: 'homeaway2' }], u));
  if (p === '/owners') return send(200, page(a.owners, u));
  if (p === '/users') return send(200, page(a.users, u));
  if (p === '/guests-crud') return send(200, page(a.guests, u));
  if (/^\/guests-crud\//.test(p)) { const g = a.guests.find(x => x._id === id); return g ? send(200, g) : send(404, {}); }
  if (p === '/reservations-v3/search' || p === '/reservations-reports/reservations/search') { const since = u.searchParams.get('filter[lastUpdatedAt][gte]'), one = u.searchParams.get('filter[reservationId]'); let rows = a.bookings; if (since) rows = rows.filter(b => b.lastUpdatedAt >= since); if (one) rows = rows.filter(b => b._id === one); return send(200, page(rows, u)); }
  if (p === '/reservations-v3') { const ids = String(u.searchParams.get('reservationIds') || '').split(','); return send(200, a.bookings.filter(b => ids.includes(b._id))); }
  if (/^\/availability-pricing\/api\/calendar\/listings\/minified\//.test(p)) { const off = a.nights.get(id) || new Map(), calendar = []; for (let t = Date.parse(u.searchParams.get('startDate')); t <= Date.parse(u.searchParams.get('endDate')); t += DAY) calendar.push({ date: day(t), blocks: { m: off.has(day(t)) }, ...(off.has(day(t)) ? { blockIds: [day(t)] } : {}) }); return send(200, { data: { days: { calendar, blocks: Object.fromEntries([...off].map(([d, note]) => [d, { _id: d, type: 'm', note }])) } } }); }
  if (p === '/communication/conversations') { const f = u.searchParams.get('filters'); let rows = a.conversations; if (/modifiedAt/.test(u.searchParams.get('sort') || '')) rows = [...rows].sort((x, y) => y.modifiedAt.localeCompare(x.modifiedAt)); if (f) rows = []; const c$ = cursor(rows, u, Number(u.searchParams.get('limit')) || 100); return send(200, { status: 200, data: { conversations: c$.rows, count: rows.length, cursor: { after: c$.after } } }); }
  if (/^\/communication\/conversations\/[a-f0-9]{24}\/posts$/.test(p)) return send(200, { status: 200, data: { posts: a.posts.get(id) || [], cursor: { after: '' } } });
  if (p === '/reviews') { const since = u.searchParams.get('startDate'), rows = since ? a.reviews.filter(r => r.updatedAt >= since) : a.reviews, got = page(rows, u); return send(200, { data: got.results, count: rows.length }); }
  if (p === '/saved-replies') return send(200, page(a.replies, u));
  if (/^\/tasks-open-api\/tasks/.test(p)) return send(200, { data: [] });
  if (p === '/webhooks') return send(200, a.hooks);
  if (p === '/webhooks-v2/secret') return send(200, { secret: 'whsec_' + Buffer.from(hex(u.searchParams.get('url'), 32)).toString('base64') });
  a.asked['?? ' + kind] = (a.asked['?? ' + kind] || 0) + 1; return send(404, { error: 'not_found', at: p });
}

/* ---------- the account of the demo ---------- */
const zones = require('../zones'), AT = '@example.com';
const FIRST = ['Ana', 'Ben', 'Chloe', 'Diego', 'Elif', 'Finn', 'Grace', 'Hugo', 'Ines', 'Jonas', 'Kira', 'Liam', 'Mia', 'Noah', 'Olga', 'Pablo', 'Quinn', 'Rosa', 'Sven', 'Tara'], LAST = ['Ahlberg', 'Bauer', 'Costa', 'Dubois', 'Eriksen', 'Fischer', 'Gupta', 'Haddad', 'Ito', 'Jansen', 'Kowalski', 'Lopez', 'Moreau', 'Novak', 'Okafor', 'Petit', 'Rossi', 'Silva', 'Tanaka', 'Weber'];
const PRICE = [0.9, 0.92, 1, 1.02, 1.08, 1.25, 1.35, 1.35, 1.1, 1.02, 0.95, 1.12], EMPTY = [3, 2.6, 2, 1.6, 1.4, 0.8, 0.5, 0.5, 1.2, 1.5, 2.2, 1.6];      // by the month: what a night costs beside the usual, and how long a home stands empty between two stays
const WAYS = [[0.56, 'airbnb2', 0.155], [0.8, 'bookingCom', 0.15], [0.92, 'homeaway2', 0.08], [1, 'manual', 0]], TAKES = { airbnb2: 1, bookingCom: 2 };      // where a stay is booked and what that keeps of it; and which of these takes reviews, and out of how many fives
const dice = (...of) => parseInt(hex(of.join('|'), 8), 16) / 4294967296;
const TEAM = [['Mara', 'Lind', 'Manager'], ['Theo', 'Park', 'Guest care'], ['Ines', 'Duarte', 'Cleaner'], ['Jun', 'Sato', 'Cleaner'], ['Pavel', 'Novak', 'Repairs']], OWNERS = [['Ruth', 'Ahlberg'], ['Omar', 'Haddad'], ['Lena', 'Fischer'], ['Kenji', 'Ito']];

// everything that happens in these homes from `since` on, until long after today: each stay with what is written about it and when that is seen
function happens(says, until) {
  const out = [], { homes, asks, thinks, since } = says, ask = when => asks.filter(x => x.when === when);
  for (const [i, h] of homes.entries()) for (let at = since + Math.floor(dice(h.name, 'first') * 5) * DAY, k = 0; at < until; k++) {
    const d = x => dice(h.name, k, x), from = at + Math.floor(d('gap') ** 1.5 * (EMPTY[new Date(at).getUTCMonth()] * 2.2 + 1)) * DAY, nights = 2 + Math.floor(d('nights') ** 1.7 * 6), to = from + nights * DAY; at = to;
    const start = zones.startOf(day(from), h.zone), end = zones.startOf(day(to), h.zone), made = start + 16 * HOUR - (1 + d('lead') ** 2.2 * 90) * DAY - d('hour') * 9 * HOUR, [, way, cut] = WAYS.find(([x]) => d('way') < x), first = pick(FIRST, d('first')), last = pick(LAST, d('last')), id = hex(h.name + '|stay|' + k), off = d('off') < 0.07 ? made + d('when') * (start - made) : 0;
    let fare = 0; for (let t = from; t < to; t += DAY) fare += Math.round(h.night * PRICE[new Date(t).getUTCMonth()] * ([5, 6].includes(new Date(t).getUTCDay()) ? 1.15 : 1));
    const s = { id, home: i, k, from: day(from), to: day(to), start: start + 16 * HOUR, end: end + 11 * HOUR, nights, made, off, way, cut, fare, first, last, guest: hex(id + 'guest'), people: 1 + Math.floor(d('people') * h.guests), town: pick(homes.map(x => x.city), d('town')), slow: d('slow') < 0.05 ? 45 * DAY : 0, posts: [], review: null };
    const write = (at, who, body, seen = at) => s.posts.push({ at, seen, who, body: body.replaceAll('{first}', first).replaceAll('{home}', h.name) }), still = at => !off || at < off;
    // a question and its answer: a fifth of them are answered as they come, the others are seen to be answered a day or two later, so that some always wait
    const talk = (when, at, often, n = 0) => { const list = ask(when); if (!list.length || d(when + n) > often || !still(at)) return; const x = list[(k * 7 + i * 3 + n * 5 + Math.floor(d(when + 'what') * 3)) % list.length], then = at + (4 + d(when + 'soon' + n) * 25) * MINUTE; write(at, 'guest', x.says); write(then, 'host', x.answer, d(when + 'late' + n) < 0.2 ? then : at + (36 + d(when + 'seen' + n) * 30) * HOUR); };
    write(made + 2 * MINUTE, 'host', says.lines.booked); talk('before', made + (start - made) * (0.15 + d('asked') * 0.4), 0.8); talk('before', made + (start - made) * (0.6 + d('again') * 0.35), 0.5, 1); if (still(start)) write(start - 14 * HOUR, 'host', says.lines.arrives);
    talk('during', start + (20 + d('evening') * 6) * HOUR, 0.65); if (nights > 3) talk('during', start + (62 + d('later') * 8) * HOUR, 0.5, 1); if (still(end)) write(end + 8 * HOUR, 'host', says.lines.leaves); talk('after', end + (15 + d('thanks') * 8) * HOUR, 0.4);
    s.posts.sort((a, b) => a.at - b.at); if (!off && TAKES[way] && thinks.length && d('review') < 0.72) s.review = { at: end + (28 + d('days') * 60) * HOUR, ...pick(thinks, d('thinks')) };
    out.push(s);
  }
  return out;
}
/** The account as it stands at a moment. `kept`: what was asked of it and told it, which goes on from one moment to the next */
function world(says, now, kept = { nights: new Map(), hooks: [], asked: {}, changes: [] }) {
  const far = Math.ceil((now + 120 * DAY) / DAY) * DAY; if (!kept.all || kept.of !== says || kept.until < now + 100 * DAY) Object.assign(kept, { of: says, until: far, all: happens(says, far) });      // (nobody books more than 91 days ahead)
  const person = ([a, b, what], k, i) => ({ _id: hex(k + i), firstName: a, lastName: b, fullName: a + ' ' + b, email: (a + '.' + b).toLowerCase() + AT, active: true, createdAt: iso(says.since), ...(what ? { title: what } : {}) }), users = TEAM.map((x, i) => person(x, 'team', i)), owners = OWNERS.map((x, i) => person(x, 'owner', i));
  const fields = [['House Manual', 'listing'], ['Wifi', 'listing'], ['Cleaning Task Group', 'listing'], ['Cleaning Task Template', 'listing'], ['Arrival Time', 'reservation']].map(([name, object], i) => ({ fieldId: hex('field' + i), displayName: name, key: name, object, type: 'text' }));
  const listings = says.homes.map((h, i) => ({ _id: hex('home' + h.name), accountId: hex('the demo'), nickname: h.name, title: h.name + ', ' + h.city, type: 'SINGLE', propertyType: h.bedrooms > 2 ? 'House' : 'Apartment', roomType: 'Entire home/apt', active: true, isListed: true, timezone: h.zone, accommodates: h.guests, bedrooms: h.bedrooms, beds: Math.ceil(h.guests / 2), bathrooms: Math.max(1, h.bedrooms - 1), areaSquareFeet: 420 + 260 * h.bedrooms,
    address: { full: (12 + 7 * i) + ' Example Street, ' + h.city + ', ' + h.state + ', United States', street: (12 + 7 * i) + ' Example Street', city: h.city, state: h.state, country: 'United States', lat: h.at[0], lng: h.at[1] }, defaultCheckInTime: '16:00', defaultCheckOutTime: '11:00', tags: [h.city, ...(i % 3 ? [] : ['Pet friendly'])], amenities: ['Wireless Internet', 'Kitchen', 'Heating', 'Washer', ...(i % 2 ? [] : ['Free parking on premises'])],
    publicDescription: { summary: says.lines.home, space: says.lines.home, houseRules: says.lines.rules, access: says.lines.access }, prices: { basePrice: h.night, weekendBasePrice: Math.round(h.night * 1.15), currency: 'USD', cleaningFee: 60 + 35 * h.bedrooms, securityDepositFee: 300, guestsIncludedInRegularFee: h.guests, extraPersonFee: 0 }, terms: { minNights: 2, maxNights: 60, cancellation: 'moderate' },
    picture: h.picture ? { original: h.picture, thumbnail: h.picture } : undefined, pictures: h.picture ? [{ original: h.picture }] : [], owners: [owners[i % owners.length]._id], integrations: ['airbnb2', 'bookingCom', ...(i % 4 === 3 ? [] : ['homeaway2'])].map(x => ({ platform: x, [x]: { status: 'COMPLETED' } })),      // (with no number of its page there: that one could be somebody's)
    
    ...(i % 6 === 5 ? {} : { checkInInstructions: { primaryCheckIn: { type: 'smartlock', instructions: says.lines.access } } }), createdAt: iso(says.since), lastUpdatedAt: iso(says.changed || says.since), customFields: [], __custom: [says.lines.manual, says.lines.wifi, says.lines.cleans, says.lines.cleaning].map((value, i) => ({ fieldId: fields[i].fieldId, value: value || '' })) }));
  const there = kept.all.filter(s => s.made <= now), name = s => s.first + ' ' + s.last, off = s => s.off && s.off <= now, came = (...at) => iso(Math.max(...at.filter(t => t && t <= now)));
  const guests = there.map(s => ({ _id: s.guest, firstName: s.first, lastName: s.last, fullName: name(s), guestEmail: 'guest.' + s.guest.slice(0, 10) + AT, preferredLanguage: 'en', guestHometown: s.town }));
  const bookings = there.map(s => { const l = listings[s.home], clean = l.prices.cleaningFee, tax = Math.round((s.fare + clean) * 0.12), keeps = off(s) ? 0 : Math.round((s.fare + clean) * s.cut), paid = s.start + s.slow <= now && !off(s), cents = s.fare + clean + tax;      // (one in twenty is paid a month and a half late)
    return { _id: s.id, reservationId: s.id, confirmationCode: 'DEMO' + s.id.slice(0, 6).toUpperCase(), listingId: l._id, guestId: s.guest, guest: { _id: s.guest, fullName: name(s), firstName: s.first, lastName: s.last }, listing: { _id: l._id, nickname: l.nickname }, status: off(s) ? 'canceled' : 'confirmed', source: s.way, integration: { platform: s.way }, checkIn: iso(s.start), checkOut: iso(s.end), checkInDateLocalized: s.from, checkOutDateLocalized: s.to, nightsCount: s.nights, guestsCount: s.people, numberOfGuests: { numberOfAdults: s.people }, createdAt: iso(s.made), confirmationDate: iso(s.made), canceledAt: off(s) ? iso(s.off) : undefined, lastUpdatedAt: came(s.made, s.off, s.off ? 0 : s.start, s.off ? 0 : s.start + s.slow),
      money: { currency: 'USD', fareAccommodation: s.fare, fareCleaning: clean, subTotalPrice: s.fare + clean, totalTaxes: tax, hostServiceFee: keeps, hostPayout: off(s) ? 0 : s.fare + clean - keeps, totalPaid: paid ? cents : 0, balanceDue: paid || off(s) ? 0 : cents, isFullyPaid: paid }, notes: {}, customFields: [] }; });
  const conversations = [], posts = new Map(); for (const s of there) { const seen = s.posts.filter(x => x.seen <= now); if (!seen.length) continue; const id = hex(s.id + 'talk'), b = { _id: s.id, listing: listings[s.home]._id, source: s.way, status: off(s) ? 'canceled' : 'confirmed', checkIn: iso(s.start), checkOut: iso(s.end), confirmationCode: 'DEMO' + s.id.slice(0, 6).toUpperCase() };
    conversations.push({ _id: id, createdAt: iso(s.made), modifiedAt: iso(Math.max(...seen.map(x => x.seen))), status: 'OPEN', meta: { guest: { _id: s.guest, fullName: name(s) }, guestId: s.guest, reservations: [b] } });
    posts.set(id, seen.map(x => ({ _id: hex(id + x.at + x.who), createdAt: iso(x.at), module: { type: s.way === 'manual' ? 'email' : s.way }, sentBy: x.who, from: x.who === 'host' ? { _id: users[1]._id, fullName: users[1].fullName } : { fullName: name(s) }, body: x.body }))); }
  const reviews = there.filter(s => s.review && s.review.at <= now).map(s => { const r = s.review, of = ['cleanliness', 'accuracy', 'checkin', 'communication', 'location', 'value'], at = iso(r.at), give = (c, i) => Math.max(1, Math.min(5, r.stars + (dice(s.id, c) < 0.25 ? (i % 2 ? 1 : -1) : 0)));
    return { _id: hex(s.id + 'review'), channelId: s.way, reservationId: s.id, listingId: listings[s.home]._id, guestId: s.guest, createdAt: at, createdAtGuesty: at, updatedAt: at, rawReview: TAKES[s.way] === 1 ? { id: s.id, overall_rating: r.stars, public_review: r.says, submitted_at: at, category_ratings: of.map((c, i) => ({ category: c, rating: give(c, i) })) }
      : { review_id: s.id, created_timestamp: at, scoring: { review_score: r.stars * 2, clean: give('clean', 1) * 2, comfort: give('comfort', 2) * 2, staff: give('staff', 3) * 2, location: give('location', 5) * 2, value: give('value', 4) * 2 }, content: { headline: '', positive: r.stars > 3 ? r.says : '', negative: r.stars > 3 ? '' : r.says } } }; });
  const replies = asksOf(says).map((x, i) => ({ _id: hex('reply' + i), question: x.says, answer: x.answer.replaceAll('{first}', '{{guest_first_name}}'), type: 'TEXT' }));
  return { id: hex('the demo'), name: says.name, zone: says.homes[0].zone, listings, bookings, guests, owners, users, fields, conversations, posts, reviews, replies, ...pick$(kept) };
}
const asksOf = says => says.asks.filter((x, i) => i % 6 === 0).slice(0, 5), pick$ = ({ nights, hooks, asked, changes }) => ({ nights, hooks, asked, changes });

/** A fetch for the connector that answers for one account where it is asked with its keys, { id, secret, token }, and hands on everything else @param {any} keys @param {() => Promise<any>} account @param {typeof fetch} other */
const asked = (keys, account, other = (...a) => globalThis.fetch(...a)) => async (to, o = {}) => {
  const url = new URL(String(to)), says = (code, body) => new Response(body === undefined ? '' : JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json' } }), k = await keys();
  if (/\/oauth2\/token$/.test(url.pathname)) { const f = new URLSearchParams(String(o.body || '')); return !k || f.get('client_id') !== k.id ? other(to, o) : f.get('client_secret') !== k.secret ? says(401, { error: 'invalid_client' }) : says(200, { access_token: k.token, expires_in: 86400, token_type: 'Bearer', scope: 'open-api' }); }
  if (!k || new Headers(o.headers || {}).get('authorization') !== 'Bearer ' + k.token) return other(to, o);
  const got = answer(await account(), { method: o.method || 'GET', url, body: String(o.body || '') }); return says(got.status, got.body);
};
module.exports = { answer, world, asked };
