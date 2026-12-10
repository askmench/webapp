'use strict';
/* Portfolio (Shervin, 9 December 2026, 9:35 pm and 10:28 pm): what a member's PMS connections brought in, read for four
   apps, each a user of the ledger with a page of its own:

     @Listings      "all the listings that have been imported from all the PMS sources", each turned on or off for Genie:
                    @GenieActivated placed over it. "Filter by tags and mass-activate or deactivate based on filters"
     @People        "search all the people, including guests, users, vendors, and homeowners, with a filter to limit the
                    type of person". One person: their reservations, the tasks given to them, the listings they own
     @Reservations  "a list view and a calendar view of all the reservations for each of the properties that are
                    activated on Genie", filtered by check-in, check-out, price and the rest
     @Channels      "for all my Genie-activated listings, their active channels, and for listings that are either a
                    multi-unit parent or a single unit, their listings and ratings": how much exposure there is in all

   Who reads what: a member reads what their own connections brought in and what those of the companies they belong to
   did (pms.readable), with the earlier connections to the same account each took over. Values are what the
   connection that wrote them keeps, private values, read here for that member's page alone; nothing read is
   written anywhere or logged.

   Genie on a listing: a link from @GenieActivated to it, written by a member who reads the listing. A link written by
   anyone else counts for nothing. Turning Genie off voids every link that turned it on, and is confirmed in a second step.

   The store: one for each set of connections read, filled when an app first asks for it, a part at a time so the site
   keeps answering (the listings, the people, the bookings: each opened only when an app needs it). Then it is kept up
   with the ledger: every few seconds at most, the chains those connections wrote since are read, and each object they
   touched is read again. A run that wrote more than twenty thousand chains (an import) has the store read afresh. Left
   twenty minutes unasked, it is let go. */
const Sx = require('./say');
const born = require('./born');
const M = require('./pmsmodel');
const N = x => Number(x) || 0;
const INCLUDE = 4230, VOID = 44395;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const OPAQUE = /^S[0-9a-f]{14}$/;                            // an object an import made: its handle says nothing of it
const breathe = () => new Promise(r => setImmediate(r));
const slices = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; };
const low = s => String(s || '').toLowerCase();
const num = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : null; };
const day = v => /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '';
const yes = v => v === undefined || v === '' ? null : /^(yes|true|1)$/i.test(String(v));
const words = s => low(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);

const PEOPLE = ['Guests', 'TeamUsers', 'HomeOwners', 'Vendors', 'PhoneBook'];
// what each app reads of each kind, by the keys the model gives its fields and choices (pmsmodel.js)
const SECTIONS = {
  listings: { kinds: ['Listings'], choices: ['ListingTags', 'ListingType', 'Channels', 'PropertyType'],
    fields: ['Nickname', 'Title', 'Picture', 'Address', 'City', 'State', 'Country', 'Bedrooms', 'Bathrooms', 'Accommodates', 'Active', 'Listed', 'BasePrice', 'Currency', 'AirbnbLink', 'BookingLink', 'VrboLink'] },
  people: { kinds: PEOPLE, choices: [], fields: ['FullName', 'Email', 'Phone', 'Picture', 'City', 'Country', 'Company', 'JobTitle', 'BusinessName'] },
  bookings: { kinds: ['Reservations'], choices: ['ReservationStatus', 'Channels'],
    fields: ['ConfirmationCode', 'GuestName', 'CheckInDate', 'CheckOutDate', 'Nights', 'GuestsCount', 'Subtotal', 'TotalTaxes', 'AccommodationFare', 'CleaningFare', 'TotalPaid', 'HostPayout', 'Currency', 'BookedAt', 'Source'] }
};
// a booking that holds no nights: asked about, turned down, run out or taken back
const NOT_BOOKED = new Set(['inquiry', 'canceled', 'cancelled', 'declined', 'expired', 'closed']);
const isBooked = status => !NOT_BOOKED.has(low(status));
// a confirmed reservation, in the words the PMSs use: confirmed, and checked in (a confirmed stay that has begun)
const CONFIRMED = new Set(['confirmed', 'checked_in', 'checked in', 'checkedin', 'checked-in']);
// today in Vancouver, where the business is, for a count asked without the member's own day
const vancouverDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
// what a stay costs: before taxes and with them, from what the PMS says, or what was paid when it says nothing else
const totalOf = f => {
  const sub = num(f.Subtotal), tax = num(f.TotalTaxes) || 0, fare = num(f.AccommodationFare), clean = num(f.CleaningFare) || 0;
  return sub !== null ? sub + tax : fare !== null ? fare + clean + tax : num(f.TotalPaid);
};
const TYPE = { 'single unit': 'single', 'multi-unit': 'multi', 'sub-unit': 'sub' };

module.exports = ({ q, pool, engine, readable, admins = new Set(), Say, Refuse, tasks = null, log = () => {} }) => {
  const stores = new Map();                                  // by the connections read: what they brought in, opened

  /* ---------- who reads what ---------- */
  const readers = new Map();                                 // a member → the connections they read, for half a minute
  async function readerOf(me) {
    const had = readers.get(me.id);
    if (had && Date.now() - had.at < 30000) return had.r;
    const conns = await readable(me), keepers = [...new Set(conns.flatMap(c => [N(c.id), ...(c.kin || []).map(N)]).filter(Boolean))].sort((a, b) => a - b);
    const r = { conns, keepers, key: keepers.join(','), names: new Map(conns.map(c => [N(c.id), { handle: c.handle, name: c.name, app: c.app ? c.app.name : '' }])) };
    if (readers.size > 500) readers.clear();
    readers.set(me.id, { at: Date.now(), r });
    return r;
  }
  function storeOf(r) {
    const now = Date.now();
    for (const [k, s] of stores) if (now - s.used > 20 * 60000 && !s.loading.size) stores.delete(k);
    let st = stores.get(r.key);
    if (!st) {
      st = { key: r.key, keepers: r.keepers, own: new Set(r.keepers), last: 0, checked: 0, used: now, objs: new Map(), handles: new Map(), loaded: new Set(), loading: new Map(), progress: {}, opts: null, optsAt: 0, chain: Promise.resolve() };
      stores.set(r.key, st);
      if (stores.size > 6) { const old = [...stores.values()].filter(s => s !== st && !s.loading.size).sort((a, b) => a.used - b.used)[0]; if (old) stores.delete(old.key); }
    }
    st.used = now;
    return st;
  }
  const serial = (st, work) => { const p = st.chain.then(work, work); st.chain = p.catch(() => {}); return p; };      // one read of the ledger at a time on a store
  // The parts these apps need, read: true once they are, false when they are still being read after `wait` milliseconds
  async function ensure(st, names, wait = 1500) {
    if (!st.loading.size) await serial(st, () => catchUp(st));
    const todo = names.filter(n => !st.loaded.has(n));
    if (!todo.length) return true;
    for (const n of todo) if (!st.loading.has(n)) st.loading.set(n, serial(st, () => load(st, n)).finally(() => st.loading.delete(n)));
    const all = Promise.all(todo.map(n => st.loading.get(n)));
    return Promise.race([all.then(() => true), new Promise(r => setTimeout(() => r(false), wait))]);
  }
  const progressOf = st => Object.fromEntries(Object.entries(st.progress).filter(([k]) => !st.loaded.has(k)).map(([k, p]) => [k, { done: p.done, total: p.total }]));

  /* ---------- reading the ledger ---------- */
  // the options of the choices these apps read (a tag, a channel, a status): option user → { choice, name }
  async function optionsOf(st, E) {
    if (st.opts && Date.now() - st.optsAt < 60000) return st.opts;
    const choices = new Map([...new Set(Object.values(SECTIONS).flatMap(s => s.choices))].map(k => [N(E.choice.get(k)), k]).filter(x => x[0]));
    const m = new Map();
    if (choices.size) for (const r of await q(`SELECT l.user_in, l.user_out, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND ${LIVE('l')}`, [[...choices.keys()], INCLUDE]))
      if (!m.has(N(r.user_out))) m.set(N(r.user_out), { choice: choices.get(N(r.user_in)), name: String(r.name || '').replace(/\s+/g, ' ').trim() });
    st.opts = m; st.optsAt = Date.now();
    return m;
  }
  // These objects read afresh into the store, for what `spec` says: each one's kind and the connections that placed it
  // under it, its options, what it is tied to, and its values. One no longer of these kinds leaves the store.
  async function readObjects(st, ids, spec, progress = null) {
    const E = await engine.ids();
    const kindIds = new Map(spec.kinds.map(k => [N(E.kind.get(k)), k]).filter(x => x[0])), fieldIds = new Map(spec.fields.map(k => [N(E.field.get(k)), k]).filter(x => x[0]));
    const opts = await optionsOf(st, E), keep = st.keepers;
    let work = 0;
    for (const part of slices(ids, 2000)) {
      const recs = new Map();
      for (const r of await q(`SELECT l.user_in, l.user_out, l.creator FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = $4 AND l.num IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`,
        [part, [...kindIds.keys()], keep, INCLUDE])) {
        const id = N(r.user_out);
        let o = recs.get(id);
        if (!o) { o = { id, handle: '', kind: kindIds.get(N(r.user_in)), by: N(r.creator), keepers: new Set(), f: {}, o: {}, rel: [] }; recs.set(id, o); }
        o.keepers.add(N(r.creator));
      }
      for (const id of part) if (!recs.has(id)) st.objs.delete(id);
      if (!recs.size) { if (progress) progress.done += part.length; continue; }
      const got = [...recs.keys()];
      for (const u of await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [got])) { recs.get(N(u.id)).handle = u.handle; st.handles.set(N(u.id), u.handle); }
      // links without a value: an option it has, or another object it is tied to (a booking to its listing and guest, a unit to its multi-unit, a listing to its owners)
      const bare = await q(`SELECT l.user_in, l.user_out FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.creator = ANY($2::bigint[]) AND l.type = $3 AND l.value IS NULL AND l.user_in IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [got, keep, INCLUDE]);
      const unknown = [...new Set(bare.map(l => N(l.user_in)).filter(a => !opts.has(a) && !st.own.has(a) && !st.handles.has(a)))];
      for (const s of slices(unknown, 5000)) for (const u of await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [s])) st.handles.set(N(u.id), u.handle);
      for (const l of bare) {
        const a = N(l.user_in), o = recs.get(N(l.user_out)), opt = opts.get(a);
        if (opt) { if (spec.choices.includes(opt.choice) && opt.name) { const list = o.o[opt.choice] || (o.o[opt.choice] = []); if (!list.includes(opt.name)) list.push(opt.name); } }
        else if (OPAQUE.test(st.handles.get(a) || '') && !o.rel.includes(a)) o.rel.push(a);
      }
      // values: the newest of each field, and what the connection that placed it wrote over another's (a PMS over a pricing tool)
      const from = new Map();
      if (fieldIds.size) for (const l of await q(`SELECT l.user_in, l.user_out, l.creator, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = $4 AND ${LIVE('l')} ORDER BY l.id DESC`,
        [got, [...fieldIds.keys()], keep, INCLUDE])) {
        const o = recs.get(N(l.user_out)), key = fieldIds.get(N(l.user_in)), by = N(l.creator);
        if (!o || !key || l.value === null || l.value === '') continue;
        const at = o.id + ':' + key, had = from.get(at);
        if (had !== undefined && (had === o.by || by !== o.by)) continue;
        const text = String(l.value);
        o.f[key] = text; from.set(at, by);
        if (++work % 1500 === 0) await breathe();
      }
      for (const o of recs.values()) st.objs.set(o.id, o);
      if (progress) progress.done += part.length;
      await breathe();
    }
  }
  async function load(st, name) {
    if (st.loaded.has(name)) return;
    const spec = SECTIONS[name], E = await engine.ids(), t0 = Date.now();
    if (!E.ready) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    if (!st.last) st.last = N((await q(`SELECT coalesce(max(id), 0) AS id FROM mench.chains`))[0].id);
    const kindIds = spec.kinds.map(k => N(E.kind.get(k))).filter(Boolean);
    const ids = kindIds.length && st.keepers.length ? (await q(`SELECT DISTINCT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.creator = ANY($2::bigint[]) AND l.type = $3 AND l.num IS NOT NULL AND l.user_out IS NOT NULL AND ${LIVE('l')}`,
      [kindIds, st.keepers, INCLUDE])).map(r => N(r.id)) : [];
    st.progress[name] = { done: 0, total: ids.length };
    await readObjects(st, ids, spec, st.progress[name]);
    st.loaded.add(name);
    log('[portfolio] ' + name + ' read for ' + st.keepers.length + ' connections: ' + ids.length + ' objects in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  }
  // What the connections wrote since the store was last brought up to date: each object of a part already read that a
  // chain touched (a value, an option, a tie, its place under its kind, or a link of these voided) is read again
  async function catchUp(st) {
    if (!st.loaded.size || Date.now() - st.checked < 4000) return;
    st.checked = Date.now();
    const rows = await q(`SELECT id, user_in, user_out, voids FROM mench.chains WHERE creator = ANY($1::bigint[]) AND id > $2 ORDER BY id LIMIT 20001`, [st.keepers, st.last]);
    if (!rows.length) return;
    if (rows.length > 20000) { st.objs.clear(); st.loaded.clear(); st.progress = {}; st.last = 0; log('[portfolio] a store of ' + st.keepers.length + ' connections is read afresh: over 20,000 chains since'); return; }
    st.last = N(rows[rows.length - 1].id);
    const E = await engine.ids(), spec = { kinds: [], fields: [], choices: [] };
    for (const name of st.loaded) for (const k of Object.keys(spec)) spec[k] = [...new Set([...spec[k], ...SECTIONS[name][k]])];
    const kinds = new Set(spec.kinds.map(k => N(E.kind.get(k))).filter(Boolean)), voided = rows.filter(r => r.voids).map(r => N(r.voids));
    const back = voided.length ? await q(`SELECT user_in, user_out FROM mench.chains WHERE id = ANY($1::bigint[]) AND user_out IS NOT NULL`, [voided]) : [];
    const touched = new Set();
    for (const r of [...rows, ...back]) { const o = N(r.user_out); if (o && (st.objs.has(o) || kinds.has(N(r.user_in)))) touched.add(o); }
    if (!touched.size) return;
    st.opts = null;                                          // a new tag or channel may have come with them
    await readObjects(st, [...touched], spec);
  }

  /* ---------- Genie ---------- */
  let genie = { at: 0, id: 0 };
  const genieId = async () => { if (!genie.id || Date.now() - genie.at > 600000) genie = { at: Date.now(), id: N(await born.idOf(q, 'GenieActivated').catch(() => 0)) }; return genie.id; };
  // Every listing of this store Genie is on for: listing id → { links, by, at }. A link counts when the member who wrote it
  // reads one of the connections that keep that listing
  async function genieOf(st) {
    const id = await genieId(), out = new Map();
    if (!id) return out;
    for (const r of await q(`SELECT l.id, l.user_out, l.creator, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.user_in = $1 AND l.type = $2 AND l.user_out IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [id, INCLUDE])) {
      const o = st.objs.get(N(r.user_out));
      if (!o || o.kind !== 'Listings') continue;
      const can = new Set((await readerOf({ id: N(r.creator), admin: admins.has(N(r.creator)) })).keepers);
      if (![...o.keepers].some(k => can.has(k))) continue;
      const had = out.get(o.id);
      if (had) had.links.push(N(r.id)); else out.set(o.id, { links: [N(r.id)], by: N(r.creator), at: r.time });
    }
    return out;
  }
  // and whom those are, by name
  async function peopleById(ids) {
    const list = [...new Set(ids.map(N).filter(Boolean))];
    return new Map((list.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [list]) : []).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }]));
  }

  /* ---------- the apps ---------- */
  const begin = async me => {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const r = await readerOf(me);
    return { r, st: r.keepers.length ? storeOf(r) : null };
  };
  const waiting = st => ({ ok: true, loading: true, progress: progressOf(st) });
  const kindOfListing = o => TYPE[low((o.o.ListingType || [])[0])] || 'single';
  const titleOf = o => o.f.Nickname || o.f.Title || '';
  const parentOf = (st, o) => o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Listings' && x.id !== o.id) || null;
  const sources = (r, o) => [...o.keepers].map(k => r.names.get(k)).filter(Boolean).map(c => c.name);

  // Listings: every one, with what a filter needs, and whether Genie is on for it
  async function listings(me) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, listings: [] };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const on = await genieOf(st), who = await peopleById([...on.values()].map(g => g.by)), units = new Map();
    const all = [...st.objs.values()].filter(o => o.kind === 'Listings');
    for (const o of all) { const p = parentOf(st, o); if (p) units.set(p.id, (units.get(p.id) || 0) + 1); }
    const rows = all.map(o => {
      const f = o.f, p = parentOf(st, o), g = on.get(o.id) || (p && on.get(p.id) ? { via: true, ...on.get(p.id) } : null);
      return { h: o.handle, t: titleOf(o), full: f.Title && f.Title !== titleOf(o) ? f.Title : '', pic: /^https:\/\//.test(f.Picture || '') ? f.Picture : '',
        where: [f.City, f.State || f.Country].filter(Boolean).join(', '), type: kindOfListing(o), parent: p ? { h: p.handle, t: titleOf(p) } : null, units: units.get(o.id) || 0,
        tags: o.o.ListingTags || [], ch: o.o.Channels || [], ptype: (o.o.PropertyType || [])[0] || '', active: yes(f.Active), listed: yes(f.Listed),
        beds: num(f.Bedrooms), baths: num(f.Bathrooms), guests: num(f.Accommodates), price: num(f.BasePrice), cur: f.Currency || '', src: sources(r, o),
        genie: g ? { on: true, via: !!g.via || undefined, by: who.get(g.by) || null, at: g.at } : null };
    }).sort((a, b) => a.t.localeCompare(b.t, undefined, { numeric: true, sensitivity: 'base' }));
    return { ok: true, listings: rows, connections: r.conns.map(c => ({ handle: c.handle, name: c.name, app: c.app ? c.app.name : '' })), genie: await genieId() ? true : undefined };
  }

  // Genie on or off for these listings: { on, listings: [handles], confirmed }. On writes a link from @GenieActivated to
  // each one it is not on for yet; off voids every link that turned it on, and only once it is confirmed.
  async function setGenie(site, me, body) {
    const { st } = await begin(me);
    if (!st) throw new Say(Sx('SayYouReadNoListingsYetConnectAPMSFirst7bfs', "You read no listings yet: connect a PMS first"));
    if (!(await ensure(st, ['listings'], 60000))) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
    const id = await genieId();
    if (!id) throw new Say(Sx('SayGenieIsNotOnThisLedgerYet', "Genie is not on this ledger yet"));
    const want = new Set((Array.isArray(body.listings) ? body.listings : []).slice(0, 5000).map(h => low(String(h).replace(/^@/, ''))));
    const picked = [...st.objs.values()].filter(o => o.kind === 'Listings' && want.has(low(o.handle)));
    if (!picked.length) throw new Say(Sx('SayNoneOfThoseIsAListingYouRead', "None of those is a listing you read"));
    const on = body.on === true || body.on === 'true';
    if (!on && body.confirmed !== true) throw new Say(Sx('SayTurningGenieOffIsConfirmedInASecondStep4ghh', "Turning Genie off is confirmed in a second step"));
    const now = await genieOf(st);
    // a link this member wrote themselves that does not count (they no longer read the listing) is theirs to take away too
    const mine = on ? [] : (await q(`SELECT id FROM mench.links WHERE user_in = $1 AND creator = $2 AND type = $3 AND user_out = ANY($4::bigint[]) AND ${LIVE('mench.links')}`, [id, me.id, INCLUDE, picked.map(o => o.id)])).map(r => N(r.id));
    const rows = on ? picked.filter(o => !now.has(o.id)).map(o => ({ t: INCLUDE, a: id, b: o.id })) : [...new Set([...picked.flatMap(o => (now.get(o.id) || { links: [] }).links), ...mine])].map(d => ({ t: VOID, d }));
    if (!rows.length) return { ok: true, changed: 0, on };
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      for (const part of slices(rows, 300)) await client.query(`SELECT mench.append($1, $2, x.t, p_user_in => x.a, p_user_out => x.b, p_voids => x.d) FROM (SELECT * FROM jsonb_to_recordset($3::jsonb) AS r(i int, t bigint, a bigint, b bigint, d bigint) ORDER BY i) x`,
        [site.id, me.id, JSON.stringify(part.map((x, i) => ({ i, t: x.t, a: x.a ?? null, b: x.b ?? null, d: x.d ?? null })))]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    log('[portfolio] member ' + me.id + ' turned Genie ' + (on ? 'on' : 'off') + ' for ' + (on ? rows.length : picked.length) + ' listings in ' + rows.length + ' chains');
    return { ok: true, changed: on ? rows.length : picked.length, chains: rows.length, on };
  }

  // People: everyone the connections brought in of the five kinds, searched by name, email, phone and company. Sixty a page
  async function people(me, query = {}) {
    const { r, st } = await begin(me);
    const kinds = PEOPLE.map(k => ({ kind: k, n: 0 }));
    if (!st) return { ok: true, none: true, rows: [], total: 0, kinds };
    if (!(await ensure(st, ['people']))) return waiting(st);
    const want = PEOPLE.includes(String(query.kind || '')) ? String(query.kind) : '', asked = words(String(query.q || '').slice(0, 120)), skip = Math.max(0, N(query.skip)), PAGE = 60;
    const bookings = st.loaded.has('bookings') ? bookedBy(st) : null, counted = new Map(kinds.map(k => [k.kind, k]));
    const fit = [];
    for (const o of st.objs.values()) {
      if (!PEOPLE.includes(o.kind)) continue;
      const f = o.f, name = f.FullName || f.BusinessName || f.Company || f.Email || f.Phone || '';
      if (asked.length) { const hay = words([f.FullName, f.BusinessName, f.Company, f.Email, f.Phone, String(f.Phone || '').replace(/\D/g, ''), f.JobTitle].filter(Boolean).join(' ')).join(' '); if (!asked.every(w => hay.includes(w))) continue; }
      counted.get(o.kind).n++;
      if (want && o.kind !== want) continue;
      fit.push({ o, name });
    }
    fit.sort((a, b) => (!a.name - !b.name) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    const rows = fit.slice(skip, skip + PAGE).map(({ o, name }) => ({ h: o.handle, k: o.kind, name, sub: [o.f.JobTitle || o.f.Company, o.f.Email, o.f.Phone].filter(Boolean).filter(x => x !== name).join(' · ').slice(0, 160),
      pic: /^https:\/\//.test(o.f.Picture || '') ? o.f.Picture : '', where: [o.f.City, o.f.Country].filter(Boolean).join(', '), n: bookings ? (bookings.get(o.id) || 0) : undefined, src: sources(r, o) }));
    return { ok: true, rows, total: fit.length, more: fit.length > skip + PAGE, skip, kinds };
  }
  const bookedBy = st => { const n = new Map(); for (const o of st.objs.values()) if (o.kind === 'Reservations') for (const id of o.rel) n.set(id, (n.get(id) || 0) + 1); return n; };

  // Everything one object holds that these connections opened, by the fields the ledger names: a person, a booking
  async function opened(st, o) {
    const E = await engine.ids(), byId = new Map([...E.field].map(([k, id]) => [N(id), k]));
    const links = await q(`SELECT l.user_in, l.creator, l.value FROM mench.links l WHERE l.user_out = $1 AND l.creator = ANY($2::bigint[]) AND l.type = $3 AND l.value IS NOT NULL AND ${LIVE('l')} ORDER BY l.id DESC`, [o.id, st.keepers, INCLUDE]);
    const vals = new Map();
    for (const l of links) {
      const key = byId.get(N(l.user_in));
      if (!key || vals.has(key) || !l.value) continue;
      vals.set(key, String(l.value));
    }
    const names = await peopleById([...vals.keys()].map(k => E.field.get(k))), order = M.keysOf(o.kind);
    return [...vals].sort((a, b) => ((order.indexOf(a[0]) + 1) || 999) - ((order.indexOf(b[0]) + 1) || 999))
      .map(([key, value]) => { const u = names.get(N(E.field.get(key))) || {}, spec = M.fieldOf.get(key) || {}; return { key, name: u.name || spec.name || key, type: spec.type || 'text', value }; });
  }
  const bookingRow = (st, o, on = null) => {
    const f = o.f, lists = o.rel.map(id => st.objs.get(id)).filter(x => x && x.kind === 'Listings');
    // the listing it shows under: one Genie is on for, a unit before its multi-unit
    const pick = (on ? lists.filter(x => on.has(x.id) || (parentOf(st, x) && on.has(parentOf(st, x).id))) : lists).sort((a, b) => (kindOfListing(a) === 'multi') - (kindOfListing(b) === 'multi'))[0] || lists[0] || null;
    const guest = o.rel.map(id => st.objs.get(id)).find(x => x && x.kind === 'Guests') || null, total = totalOf(f), nights = num(f.Nights);
    const other = guest ? guest.id : o.rel.find(id => { const x = st.objs.get(id); return !x || x.kind === 'Guests'; });      // what a booking is tied to besides its listings is its guest
    return { h: o.handle, code: f.ConfirmationCode || '', guest: f.GuestName || (guest && guest.f.FullName) || '', gh: other ? st.handles.get(other) || '' : '', in: day(f.CheckInDate), out: day(f.CheckOutDate),
      nights, guests: num(f.GuestsCount), total, night: total !== null && nights ? Math.round(total / nights * 100) / 100 : null, payout: num(f.HostPayout), cur: f.Currency || '',
      status: (o.o.ReservationStatus || [])[0] || '', ch: (o.o.Channels || [])[0] || '', src: f.Source || '', booked: f.BookedAt || '',
      listing: pick ? { h: pick.handle, t: titleOf(pick), parent: parentOf(st, pick) ? titleOf(parentOf(st, pick)) : '' } : null };
  };

  // One person: what they are, their bookings (every one, Genie or not), the tasks given to them, the listings they own
  async function person(me, handle) {
    const { r, st } = await begin(me);
    if (!st) throw new Say(Sx('SayThatIsNotSomeoneYourConnectionsBroughtIn', "That is not someone your connections brought in"));
    if (!(await ensure(st, ['people'], 60000))) return waiting(st);
    const want = low(String(handle || '').replace(/^@/, '')), o = [...st.objs.values()].find(x => PEOPLE.includes(x.kind) && low(x.handle) === want);
    if (!o) throw new Say(Sx('SayThatIsNotSomeoneYourConnectionsBroughtIn', "That is not someone your connections brought in"));
    const ready = await ensure(st, ['listings', 'bookings'], 20000);
    const fields = await opened(st, o);
    let stays = [], owns = [];
    if (ready) {
      stays = [...st.objs.values()].filter(x => x.kind === 'Reservations' && x.rel.includes(o.id)).map(x => bookingRow(st, x)).sort((a, b) => String(b.in).localeCompare(String(a.in)));
      owns = [...st.objs.values()].filter(x => x.kind === 'Listings' && x.rel.includes(o.id)).map(x => ({ h: x.handle, t: titleOf(x), where: [x.f.City, x.f.State || x.f.Country].filter(Boolean).join(', ') }));
    }
    const given = tasks ? await tasks.naming(me, [o.id], 60).catch(() => []) : [];
    return { ok: true, person: { h: o.handle, k: o.kind, name: o.f.FullName || o.f.BusinessName || o.f.Company || o.f.Email || '', pic: /^https:\/\//.test(o.f.Picture || '') ? o.f.Picture : '', src: sources(r, o) },
      fields, stays, staysReady: ready, owns, tasks: given.map(t => ({ hashtag: t.hashtag, title: t.title, state: t.state, due: t.due || '', workspace: t.workspace ? t.workspace.name : '' })) };
  }

  // Reservations: the bookings of every listing Genie is on for (a unit counts when its multi-unit has Genie), filtered.
  //   view: list (sixty a page, by check-in), or calendar (each listing a row, its bookings over `days` from `from`)
  //   in, out: a check-in and a check-out between two days ("2026-12-01..2026-12-31", either end left open)
  //   price: min, max, per (total, night or payout);  status: booked (the default), all, or one status;  channel, listing, q
  async function reservations(me, query = {}) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, rows: [], total: 0 };
    if (!(await ensure(st, ['listings', 'bookings']))) return waiting(st);
    const on = await genieOf(st), live = id => on.has(id) || (() => { const x = st.objs.get(id), p = x && parentOf(st, x); return !!(p && on.has(p.id)); })();
    const range = s => { const [a, b] = String(s || '').split('..'); return [day(a), day(b)]; }, [inA, inB] = range(query.in), [outA, outB] = range(query.out);
    const per = ['night', 'payout'].includes(query.per) ? query.per : 'total', min = num(query.min), max = num(query.max), status = String(query.status || 'booked'), ch = low(query.channel), place = low(String(query.listing || '').replace(/^@/, ''));
    const asked = words(String(query.q || '').slice(0, 120));
    const all = [], statuses = new Map(), channels = new Map();
    for (const o of st.objs.values()) {
      if (o.kind !== 'Reservations' || !o.rel.some(live)) continue;
      const b = bookingRow(st, o, on);
      if (b.status) statuses.set(b.status, (statuses.get(b.status) || 0) + 1);
      if (b.ch) channels.set(b.ch, (channels.get(b.ch) || 0) + 1);
      all.push(b);
    }
    const value = b => per === 'night' ? b.night : per === 'payout' ? b.payout : b.total;
    const rows = all.filter(b => (status === 'all' || (status === 'booked' ? isBooked(b.status) : low(b.status) === low(status)))
      && (!inA || b.in >= inA) && (!inB || (b.in && b.in <= inB)) && (!outA || b.out >= outA) && (!outB || (b.out && b.out <= outB))
      && (min === null || (value(b) !== null && value(b) >= min)) && (max === null || (value(b) !== null && value(b) <= max))
      && (!ch || low(b.ch) === ch) && (!place || (b.listing && (low(b.listing.h) === place)))
      && (!asked.length || asked.every(w => words([b.code, b.guest, b.listing && b.listing.t, b.listing && b.listing.parent].filter(Boolean).join(' ')).join(' ').includes(w))));
    const sums = {}; for (const b of rows) { const k = b.cur || ''; const s = sums[k] || (sums[k] = { n: 0, nights: 0, total: 0, payout: 0 }); s.n++; s.nights += b.nights || 0; s.total += b.total || 0; s.payout += b.payout || 0; }
    const base = { ok: true, total: rows.length, of: all.length, activated: on.size, sums, statuses: [...statuses].map(([name, n]) => ({ name, n, booked: isBooked(name) })).sort((a, b) => b.n - a.n), channels: [...channels].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n) };
    if (query.view === 'calendar') {
      const from = day(query.from) || new Date().toISOString().slice(0, 10), days = Math.max(7, Math.min(62, N(query.days) || 30)), to = new Date(Date.parse(from + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
      const shown = rows.filter(b => b.in && b.out && b.in < to && b.out > from);
      // each listing Genie is on for is a row, then any a booking was shown under. A multi-unit is a row too, at the head of its units:
      // the page groups the units under it, so it is there whenever one of its units is, with or without a booking of its own
      // (a unit Genie is on for through its multi-unit is a row only while the PMS keeps it active: one it says is not active
      // shows only when a booking of these days is on it)
      const lists = [...st.objs.values()].filter(o => o.kind === 'Listings' && live(o.id) && yes(o.f.Active) !== false);
      const up = o => kindOfListing(o) === 'multi' ? null : parentOf(st, o), byHandle = new Map([...st.objs.values()].filter(o => o.kind === 'Listings').map(o => [o.handle, o]));
      const laneOf = o => { const multi = kindOfListing(o) === 'multi', par = up(o); return { h: o.handle, t: titleOf(o), parent: par ? titleOf(par) : '', ph: par ? par.handle : '', multi: multi || undefined, bars: [] }; };
      const byH = new Map(lists.map(o => [o.handle, laneOf(o)]));
      for (const b of shown) { if (!b.listing) continue; if (!byH.has(b.listing.h)) { const o = byHandle.get(b.listing.h); byH.set(b.listing.h, o ? laneOf(o) : { h: b.listing.h, t: b.listing.t, parent: b.listing.parent, ph: '', bars: [] }); } byH.get(b.listing.h).bars.push(b); }
      for (const l of [...byH.values()]) if (l.ph && !byH.has(l.ph) && byHandle.has(l.ph)) byH.set(l.ph, laneOf(byHandle.get(l.ph)));
      const cmp = (x, y) => x.localeCompare(y, undefined, { numeric: true }), head = l => l.ph && byH.has(l.ph) ? byH.get(l.ph) : l;
      const lanes = [...byH.values()].sort((a, b) => { const x = head(a), y = head(b); return x === y ? (b === x) - (a === x) || cmp(a.t, b.t) : cmp(x.t, y.t) || cmp(x.h, y.h); });
      return { ...base, view: 'calendar', from, days, lanes: lanes.slice(0, 600), more: lanes.length > 600 || undefined };
    }
    // by default the stays still to end come first, the soonest first, then the ones that ended, the latest first
    const today = new Date().toISOString().slice(0, 10), ahead = b => !b.out || b.out >= today;
    const order = query.sort === 'booked' ? (a, b) => String(b.booked).localeCompare(String(a.booked)) : query.sort === 'price' ? (a, b) => (value(b) ?? -1) - (value(a) ?? -1)
      : query.sort === 'in' ? (a, b) => String(a.in).localeCompare(String(b.in)) || String(a.code).localeCompare(String(b.code))
      : (a, b) => (ahead(b) - ahead(a)) || (ahead(a) ? String(a.in).localeCompare(String(b.in)) : String(b.in).localeCompare(String(a.in))) || String(a.code).localeCompare(String(b.code));
    rows.sort(order);
    const skip = Math.max(0, N(query.skip)), PAGE = 60;
    return { ...base, view: 'list', rows: rows.slice(skip, skip + PAGE), skip, more: rows.length > skip + PAGE };
  }
  // One booking, everything its connection holds on it opened
  // One listing, for its window: what the Listings page says of it, its fields as its profile lists them, and its units
  async function listing(me, handle) {
    const all = await listings(me);
    if (all.loading || !all.listings) return all;
    const want = low(String(handle || '').replace(/^@/, '')), row = all.listings.find(x => low(x.h) === want);
    if (!row) throw new Say(Sx('SayThatIsNotAListingYourConnectionsBroughtIn', "That is not a listing your connections brought in"));
    const { st } = await begin(me), o = [...st.objs.values()].find(x => x.kind === 'Listings' && low(x.handle) === want);
    return { ok: true, listing: row, fields: o ? await opened(st, o) : [], units: all.listings.filter(x => x.parent && low(x.parent.h) === want).map(x => ({ h: x.h, t: x.t, active: x.active, listed: x.listed })) };
  }
  async function reservation(me, handle) {
    const { st } = await begin(me);
    if (!st) throw new Say(Sx('SayThatIsNotABookingYourConnectionsBroughtIn', "That is not a booking your connections brought in"));
    if (!(await ensure(st, ['listings', 'bookings'], 60000))) return waiting(st);
    const want = low(String(handle || '').replace(/^@/, '')), o = [...st.objs.values()].find(x => x.kind === 'Reservations' && low(x.handle) === want);
    if (!o) throw new Say(Sx('SayThatIsNotABookingYourConnectionsBroughtIn', "That is not a booking your connections brought in"));
    return { ok: true, booking: bookingRow(st, o), fields: await opened(st, o) };
  }

  // Channels: each listing Genie is on for that is a single unit or a multi-unit, the booking sites it is on, its page on
  // each, and its ratings there from the guest reviews these connections brought in (1 to 10, as they were brought in)
  async function channels(me) {
    const { r, st } = await begin(me);
    if (!st) return { ok: true, none: true, listings: [], totals: [] };
    if (!(await ensure(st, ['listings']))) return waiting(st);
    const on = await genieOf(st), lists = [...st.objs.values()].filter(o => o.kind === 'Listings' && on.has(o.id) && kindOfListing(o) !== 'sub');
    const rated = await ratingsOf(st, lists.map(o => o.id));
    const link = (o, c) => { const v = c === 'Airbnb' ? o.f.AirbnbLink : c === 'Booking.com' ? o.f.BookingLink : c === 'VRBO' ? o.f.VrboLink : ''; return /^https:\/\//.test(v || '') ? { url: v } : v ? { id: String(v).replace(/^ID:\s*/, '') } : null; };
    const totals = new Map(), add = (c, n, sum) => { const t = totals.get(c) || { name: c, listings: 0, reviews: 0, sum: 0 }; t.listings++; t.reviews += n; t.sum += sum; totals.set(c, t); };
    const rows = lists.map(o => {
      const units = [...st.objs.values()].filter(x => x.kind === 'Listings' && parentOf(st, x) && parentOf(st, x).id === o.id).length;
      const chans = [...new Set([...(o.o.Channels || []), ...[...(rated.get(o.id) || new Map()).keys()]])].filter(Boolean);
      const each = chans.map(c => { const rt = (rated.get(o.id) || new Map()).get(c) || { n: 0, sum: 0 }; add(c, rt.n, rt.sum); return { name: c, page: link(o, c), reviews: rt.n, rating: rt.n ? Math.round(rt.sum / rt.n * 100) / 100 : null }; });
      const all = each.reduce((s, x) => ({ n: s.n + x.reviews, sum: s.sum + (x.rating || 0) * x.reviews }), { n: 0, sum: 0 });
      return { h: o.handle, t: titleOf(o), pic: /^https:\/\//.test(o.f.Picture || '') ? o.f.Picture : '', where: [o.f.City, o.f.State || o.f.Country].filter(Boolean).join(', '), type: kindOfListing(o), units,
        channels: each, reviews: all.n, rating: all.n ? Math.round(all.sum / all.n * 100) / 100 : null };
    }).sort((a, b) => a.t.localeCompare(b.t, undefined, { numeric: true, sensitivity: 'base' }));
    const sum = [...totals.values()].map(t => ({ name: t.name, listings: t.listings, reviews: t.reviews, rating: t.reviews ? Math.round(t.sum / t.reviews * 100) / 100 : null })).sort((a, b) => b.listings - a.listings || a.name.localeCompare(b.name));
    return { ok: true, listings: rows, totals: sum, presences: rows.reduce((s, x) => s + x.channels.length, 0), reviewed: rated.size > 0 || undefined, reviewsRead: rated.read, onFile: await ratingsOnFile(st) };
  }
  // The guest reviews these connections brought in on these listings: listing id → channel → { n, sum } (ratings 1 to 10).
  // A review is a post in its guest's name, limited to its connection (pmsimport.js): it names its listing, its booking
  // site and its rating with links, the rating's value plain. A review of a unit counts for its multi-unit as well
  async function ratingsOf(st, listingIds) {
    const out = new Map(); out.read = 0;
    const E = await engine.ids(), kind = N(E.kind.get('GuestReviews')), rating = N(E.field.get('ReviewRating'));
    if (!kind || !rating || !listingIds.length) return out;
    const opts = await optionsOf(st, E), sites = [...opts].filter(([, o]) => o.choice === 'Channels').map(([id]) => id), wanted = new Set(listingIds);
    const units = new Map(); for (const o of st.objs.values()) if (o.kind === 'Listings') { const p = parentOf(st, o); if (p && wanted.has(p.id)) units.set(o.id, p.id); }
    const names = [...listingIds, ...units.keys()];
    const rows = await q(`SELECT r.post_in AS post, r.value, (SELECT array_agg(n.user_in) FROM mench.links n WHERE n.post_in = r.post_in AND n.user_in = ANY($3::bigint[]) AND n.user_out IS NULL AND n.post_out IS NULL) AS names,
        (SELECT array_agg(c.user_in) FROM mench.links c WHERE c.post_in = r.post_in AND c.user_in = ANY($4::bigint[]) AND c.user_out IS NULL AND c.post_out IS NULL) AS sites
      FROM mench.links r WHERE r.user_in = $1 AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = r.post_in AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = r.post_in AND w.user_in = ANY($5::bigint[]) AND w.user_out IS NULL AND w.post_out IS NULL)`, [rating, kind, names, sites, st.keepers]);
    const seen = new Set();
    for (const r of rows) {
      if (seen.has(String(r.post))) continue; seen.add(String(r.post));
      const value = num(r.value);
      if (value === null || value < 0 || value > 10) continue;
      const to = new Set((r.names || []).map(N).map(id => units.get(id) || id).filter(id => wanted.has(id)));
      if (!to.size) continue;
      out.read++;
      const site = ((r.sites || []).map(N).map(id => (opts.get(id) || {}).name).find(Boolean)) || '';
      for (const id of to) { const per = out.get(id) || new Map(); const t = per.get(site) || { n: 0, sum: 0 }; t.n++; t.sum += value; per.set(site, t); out.set(id, per); }
    }
    return out;
  }

  // Every rating on file (Shervin, 10 December, 12:25 pm: Ratings, the app born @Channels, counts all of them): each guest
  // review these connections brought in that carries a rating, whatever listing it is of and whether Genie is on for it,
  // in all and by booking site. Read again at most once a minute for a store.
  async function ratingsOnFile(st) {
    if (st.onFile && Date.now() - st.onFile.at < 60000) return st.onFile.v;
    const E = await engine.ids(), kind = N(E.kind.get('GuestReviews')), rating = N(E.field.get('ReviewRating')), v = { reviews: 0, sum: 0, channels: [] };
    if (kind && rating) {
      const opts = await optionsOf(st, E), sites = [...opts].filter(([, o]) => o.choice === 'Channels').map(([id]) => id), per = new Map();
      const rows = await q(`SELECT DISTINCT ON (r.post_in) r.post_in, r.value,
          (SELECT min(c.user_in) FROM mench.links c WHERE c.post_in = r.post_in AND c.user_in = ANY($3::bigint[]) AND c.user_out IS NULL AND c.post_out IS NULL) AS site
        FROM mench.links r WHERE r.user_in = $1 AND r.post_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL
          AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = r.post_in AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL)
          AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = r.post_in AND w.user_in = ANY($4::bigint[]) AND w.user_out IS NULL AND w.post_out IS NULL)
        ORDER BY r.post_in, r.id DESC`, [rating, kind, sites, st.keepers]);
      for (const r of rows) {
        const value = num(r.value);
        if (value === null || value < 0 || value > 10) continue;
        const name = (opts.get(N(r.site)) || {}).name || '', t = per.get(name) || { name, reviews: 0, sum: 0 };
        t.reviews++; t.sum += value; per.set(name, t); v.reviews++; v.sum += value;
      }
      v.channels = [...per.values()].map(t => ({ name: t.name, reviews: t.reviews, rating: Math.round(t.sum / t.reviews * 100) / 100 })).sort((a, b) => b.reviews - a.reviews || a.name.localeCompare(b.name));
    }
    const out = { reviews: v.reviews, rating: v.reviews ? Math.round(v.sum / v.reviews * 100) / 100 : null, channels: v.channels };
    st.onFile = { at: Date.now(), v: out };
    return out;
  }
  // The main count of an app, for the number beside it in the left menu (menucount.js): null while it is still being read
  async function counts(me, what, opts = {}) {
    const { st } = await begin(me);
    if (!st) return 0;
    if (what === 'reservations') {
      // Confirmed reservations that will check out in the future (Shervin, 10 December, 2:14 pm): every guest staying now
      // and every guest still to arrive, of every listing on file. A guest checking out today has left by the count's
      // reckoning, as a night count has it; a stay checked in is still a confirmed one.
      if (!(await ensure(st, ['bookings'], 3000))) return null;
      const today = day(opts.day) || vancouverDay();
      let n = 0;
      for (const o of st.objs.values()) {
        if (o.kind !== 'Reservations') continue;
        const status = low((o.o.ReservationStatus || [])[0] || ''), out = day(o.f.CheckOutDate);
        if (CONFIRMED.has(status) && out && out > today) n++;
      }
      return n;
    }
    if (what === 'ratings') return (await ratingsOnFile(st)).reviews;
    return null;
  }

  // for the health page and the log: how much is kept, never what
  const stats = () => ({ stores: stores.size, objects: [...stores.values()].reduce((s, x) => s + x.objs.size, 0) });
  return { listings, listing, setGenie, people, person, reservations, reservation, channels, counts, stats, SECTIONS };
};
