// App 3904545 on mench.com: PriceLabs (@PriceLabs). PriceLabs, the first pricing tool Connectors speaks to (apps/3900164.js).
// Like apps/43017.js, this file knows how to ask one service and nothing about the ledger: the key is handed in, and
// apps/3900164.js keeps it as a private value on the connection.
//
//   What it is     a pricing tool prices the listings of a PMS. It has no listings of its own: each one it holds is a
//                  listing of Guesty, of Hostaway, and so on, named by that PMS and by the id the PMS gave it. So
//                  nothing it holds becomes a new entity on the ledger. `adopts` says so: apps/3900164.pmsimport.js finds the listing
//                  a PMS connection of the same company already brought in, and writes this connection's values on it.
//                  A listing no PMS connection has brought in is left out, and said
//   What is read   the key settings of each listing and nothing else: the base, minimum and maximum price, the
//                  currency, the base price PriceLabs recommends (where its API gives one), whether it is sending
//                  prices to the PMS, when it last did and when it last worked them out, and the group and subgroup
//                  the listing is in. Not each night's price, not date overrides, not the seasonal and minimum-stay
//                  rules, not market data: those stay in PriceLabs, to be asked for when they are needed
//   What is linked the listings that were mapped to one another at PriceLabs, which then have one price: which of them is
//                  the parent, whose prices the others get (`ties`). Read for the ledger, and changed at PriceLabs alone
//   What is asked  how booked each listing is over the next 30 days, beside its market, with its tags and whether it is
//                  syncing (`performance`): read from the same list each time Occupancy is opened, and never written.
//                  For Pace Report (apps/7930787.js), how booked its market is over more days (`market`), read once a day and kept on the
//                  ledger, and what each coming night costs (`nightly`), read as a listing is opened there
//   What is sent   a change of base, minimum or maximum price, or of the sync, for one listing: POST /v1/listings.
//                  apps/3900164.js sends it only after an administrator has read the change and confirmed it, then reads the
//                  listing again, so the ledger holds what PriceLabs holds and not what was asked for. Or a change of single nights:
//                  so much less or more than its own price, or a shortest stay, for each (`override`), confirmed the same way. A night that has
//                  a price or a rule of its own there is left as it is
//   The key        one API key for the account, sent with every request as X-API-Key. There is no token to ask for and
//                  none to keep: `keyed` tells apps/3900164.js to read the kept key each time and to keep no second copy
//   The account    PriceLabs does not say whose key it is, so an account is told apart by a digest of its key. The
//                  digest is kept as a private value, as the key is, and is never logged or shown
//   The limits     PriceLabs publishes none for reading; one request at a time, a second apart, is asked of it here
//
// Read from PriceLabs' own description of its Customer API (developers.pricelabs.co), December 2026:
//   GET  /v1/listings              { listings: [{ id, pms, name, currency, min, base, max, group, subgroup, push_enabled,
//                                    last_date_pushed, last_refreshed_at, ... }] }, every listing of the account at once
//   GET  /v1/listings_minimal      { listings: [{ listing_id, pms_name, parent_key, is_parent_listing, has_children, ... }] }: the listings
//                                  mapped to one another have one parent_key, a number, and one of them is_parent_listing
//   GET  /v1/listings/{id}         one listing
//   POST /v1/listings              { listings: [{ id, pms, base, min, max, push_enabled: "true" | "false" }] }, answered
//                                  with what each listing now holds and, where a part was refused, `errors`
//   GET  /v1/listing_metrics?listing_id=&pms_name=   { data: { listing_level, market_level } }, each measure by the days it is over: "30" the next
//                                  30, "-30" the last 30
//   POST /v1/listing_prices        { listings: [{ id, pms, dateFrom, dateTo }] }, answered with [{ id, pms, currency, data: [{ date, price, min_stay,
//                                  demand_desc, booking_status, unbookable, ... }] }]
//   GET  /v1/listings/{id}/overrides?pms=&start_date=&end_date=   { overrides: [{ date, price, price_type, min_stay, ... }] }
//   POST /v1/listings/{id}/overrides   { pms, overrides: [{ date, price, price_type: "percent", min_stay, reason }] }: all of them or none
'use strict';
const lanes = require('../lanes');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://api.pricelabs.co';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;

/* ---------- PriceLabs' answers, in the one shape (apps/3900164.pmsmodel.js) ---------- */
const first = (...vs) => vs.find(v => v !== undefined && v !== null && v !== '');
const text = v => typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : undefined;
// a price: a number above nothing. PriceLabs leaves one it does not hold empty, or at zero
const price = v => { const n = typeof v === 'string' && v.trim() !== '' ? N(v) : v; return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined; };
const flag = v => v === true || v === 'true' ? true : v === false || v === 'false' ? false : undefined;
const when = v => { if (v === undefined || v === null || v === '') return undefined; const t = typeof v === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(v.trim()) ? v.trim().replace(' ', 'T') + 'Z' : v;
  const d = new Date(typeof t === 'number' && t < 1e11 ? t * 1000 : t); return isNaN(d) ? undefined : d.toISOString(); };
// What PriceLabs calls a listing's PMS, and a name a PMS goes by on the ledger, brought to the same letters: "Guesty",
// "guesty" and "guesty_v2" would not all meet, but the first two do, and that is what the two are called today
const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (theirfields.js)
const fieldsOf = require('../theirfields'), F = fieldsOf(fieldsOf.REST, { listing: 'a PriceLabs listing has' });
const three = v => { const c = String(v || '').trim(); return /^[A-Za-z]{3}$/.test(c) ? c.toUpperCase() : undefined; };      // a currency, by its three letters

// One listing as PriceLabs gives it. Its id here is the PMS's name and the PMS's own id, since PriceLabs tells two
// listings apart by both; `at` keeps the two for asking PriceLabs again, and for finding the listing a PMS brought in.
// What it is called and where it is are the PMS's to say: they are kept only to name a listing that was left out.
function listing(l) {
  if (!l || typeof l !== 'object') return null;
  const id = text(l.id), pms = text(l.pms) || '';
  if (!id || /\n/.test(id) || /\s/.test(pms)) return null;
  const { PricesRefreshedAt, ...said } = F.read('listing', l, { any: text, decimal: price, time: when, Currency: three, PriceSync: flag });
  return { id: recordOf(l), at: { pms, id }, name: text(l.name) || '', where: [text(l.city_name), text(l.state)].filter(Boolean).join(', '),
    ties: l.leads ? { MirrorPricing: l.leads } : undefined,      // (apps/3900164.pmsimport.js, tie)
    fields: said, resting: { PricesRefreshedAt } };      // (it changes all day: apps/3900164.pmsimport.js, print)
}
// The id of its record, as the ledger keeps it: the PMS's name and the PMS's id; and the two back from it.
function recordOf(l) { return (text(l.pms) || '-') + ' ' + text(l.id); }
const whereOf = id => { const s = String(id ?? ''), i = s.indexOf(' '); return i < 0 ? null : { pms: s.slice(0, i) === '-' ? '' : s.slice(0, i), id: s.slice(i + 1) }; };

/* ---------- how booked a listing is: read when it is asked for, never written ----------
   PriceLabs' list of listings carries, besides the key settings, its own reading of each listing: the share of the next
   nights that are booked (`occupancy_next_30`), the same for its market (`market_occupancy_next_30`), its tags, whether it
   is syncing, when it was last booked. These change every day, so they are not brought onto the ledger: Connectors reads
   them from PriceLabs each time they are asked for (apps/3900164.js, occupancy) and shows them beside the listing a PMS brought in.
   An account set to count blocked nights out gives the `adjusted_…` figures instead; the one it gives is said. */
// A share of nights, in percent: "45 %", "45%", "45" and 45 are 45. A fraction (0.45) is turned to a percent by `performance`,
// for an account whose every share reads that way.
const share = v => { const s = typeof v === 'string' ? v.replace(/[%\s]/g, '') : v, n = typeof s === 'string' && s !== '' ? N(s) : s; return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1000 ? n : undefined; };
const number = v => { const s = typeof v === 'string' ? v.replace(/[%,\s]/g, '') : v, n = typeof s === 'string' && s !== '' ? N(s) : s; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; };
const day = v => { const t = text(v); if (!t) return undefined; if (/^\d{4}-\d\d-\d\d$/.test(t)) return t; const w = when(t); return w ? w.slice(0, 10) : undefined; };
// Its tags, as PriceLabs keeps them: a list of words, a list of { name }, or words joined by commas.
const tagsOf = v => { const seen = new Map();      // a tag given twice, in whatever letters, is one, as first given
  for (const t of Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []) { const s = String((typeof t === 'string' ? t : t && typeof t === 'object' ? first(t.name, t.tag, t.label, t.title) : '') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80); if (s && !seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s); }
  return [...seen.values()].slice(0, 40); };
// PriceLabs gives some names as a web page would ("Beach &amp; Promenade"): read as the words they stand for.
const unescaped = t => String(t ?? '').replace(/&(#\d+|#x[0-9a-f]+|amp|lt|gt|quot|apos|#39);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e.toLowerCase()]);
// One listing's reading. `at` and `name` as `listing` gives them, so it is met with the listing a PMS brought in the same way.
function reading(l) {
  const base = listing(l);
  if (!base) return null;
  // the plain figures where the account gives them, else the adjusted ones; its market's of the same sort, so the two compare
  const plainOne = share(l.occupancy_next_30) !== undefined, adj = !plainOne && share(l.adjusted_occupancy_next_30) !== undefined;
  const pick = (p, a) => adj ? share(a) : share(p);
  return { id: base.id, at: base.at, name: unescaped(base.name), where: unescaped(base.where), tags: tagsOf(l.tags).map(unescaped), syncing: flag(l.push_enabled) === true, hidden: flag(l.isHidden) === true,
    adjusted: adj, occupancy: pick(l.occupancy_next_30, l.adjusted_occupancy_next_30), market: adj ? share(first(l.market_adjusted_occupancy_next_30, l.market_occupancy_next_30)) : share(first(l.market_occupancy_next_30, l.market_adjusted_occupancy_next_30)),
    occupancy7: pick(l.occupancy_next_7, l.adjusted_occupancy_next_7), market7: adj ? share(first(l.market_adjusted_occupancy_next_7, l.market_occupancy_next_7)) : share(first(l.market_occupancy_next_7, l.market_adjusted_occupancy_next_7)),
    mpi: number(l.mpi_next_30), lastBooked: day(l.last_booked_date), pickup7: number(l.booking_pickup_unique_past_7), pickup30: number(l.booking_pickup_unique_past_30), bedrooms: number(l.no_of_bedrooms),
    base: base.fields.BasePrice, min: base.fields.MinPrice, max: base.fields.MaxPrice, recommended: base.fields.RecommendedBasePrice, currency: base.fields.Currency,
    pushedAt: base.fields.PricesPushedAt, refreshedAt: base.resting.PricesRefreshedAt, group: base.fields.PricingGroup };
}
// Every listing of an account, read. Where every share the account gives is a number no higher than 1 and some are not whole,
// they are fractions, and are given as percents like the rest.
function performance(all) {
  const out = (Array.isArray(all) ? all : []).map(reading).filter(Boolean);
  const keys = ['occupancy', 'market', 'occupancy7', 'market7'], raw = (Array.isArray(all) ? all : []).flatMap(l => l && typeof l === 'object' ? ['occupancy_next_30', 'adjusted_occupancy_next_30', 'market_occupancy_next_30', 'market_adjusted_occupancy_next_30'].map(k => l[k]) : []).filter(v => v !== undefined && v !== null && v !== '');
  if (raw.length && raw.every(v => typeof v === 'number' && v <= 1) && raw.some(v => !Number.isInteger(v))) for (const r of out) for (const k of keys) if (r[k] !== undefined) r[k] = Math.round(r[k] * 1000) / 10;
  for (const r of out) for (const k of keys) if (r[k] !== undefined) r[k] = Math.round(r[k] * 10) / 10;
  return out;
}

// How booked the market of a listing is, and how many of its nights stand at its lowest price, from its measures: { next7, next30, next90, last30, rate, atMinimum }, each left out
// where PriceLabs does not say. Where the account counts blocked nights out, so does its market
function market(body) {
  const d = (body && body.data) || {}, m = d.market_level || {}, own = d.listing_level || {}, at = (map, k) => share((map || {})[k]), booked = k => at(m.adjusted_occupancy, k) ?? at(m.occupancy, k), out = {};
  for (const [k, v] of [['next7', booked('7')], ['next30', booked('30')], ['next90', booked('90')], ['last30', booked('-30')], ['rate', number((m.adr || {})['30'])], ['atMinimum', at(own.min_prices, '30')]]) if (v !== undefined) out[k] = Math.round(v * 10) / 10;
  return out;
}
// What each night of a listing costs, as PriceLabs prices it: [{ day, price, stay, demand, shut }]
const nightly = row => (row && Array.isArray(row.data) ? row.data : []).map(x => ({ day: day(x.date), price: price(x.price), stay: number(x.min_stay), demand: text(x.demand_desc), shut: number(x.unbookable) === 1 || undefined })).filter(x => x.day);

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, gap = 1000, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each account (lanes.js)

  // What a member is asked for, by the handle the field was born with on the ledger.
  const asks = [{ key: 'apiKey', born: 'PMSAPIKey', secret: true }];
  const looksRight = c => /^[\x21-\x7e]{12,300}$/.test(String(c.apiKey || '')) ? '' : Sx('SayThatDoesNotLookLikeAPriceLabsAPIKey9657', "That does not look like {a PriceLabs} API key");
  // The key is what PriceLabs takes on every request: nothing is exchanged for it, and it does not run out.
  const issue = async c => ({ token: String(c.apiKey), until: now() + 3650 * 86400000 });

  // What PriceLabs said went wrong, in its own few words: about the request, never about the key.
  const saidBy = body => { let b = null; try { b = JSON.parse(body); } catch (e) { return ''; } const e = b && (b.desc || (b.error && typeof b.error === 'object' ? b.error.message : b.error) || b.message);
    return typeof e === 'string' ? e.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; };

  // A way to ask one account. `lane` names the account; `token` is its key.
  function open({ lane: laneKey, token }) {
    const lane = laneFor(String(laneKey)), key = String(token || '');
    let kept = null;                                         // every listing of the account, as last read through this way of asking
    async function call(method, path, body) {
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(base + path, { method, headers: { 'x-api-key': key, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // a change that got no answer is not sent a second time: PriceLabs may have taken it
        if (!res) { if (method !== 'GET' || attempt >= 3) throw new PmsError(Sx('SayPriceLabsDidNotAnswer4aim', "{PriceLabs} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { if (!got) return null; try { return JSON.parse(got); } catch (e) { throw new PmsError(Sx('SayPriceLabsAnsweredWithSomethingThatIsNotJSON3xjn', "{PriceLabs} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        if (res.status === 429) {
          const s = N(res.headers.get('retry-after'));
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, s > 0 ? s : 5 * attempt) * 1000);
          if (attempt >= 5) throw new PmsError(Sx('SayPriceLabsKeptRefusingForBeingAskedTooOften95ct', "{PriceLabs} kept refusing for being asked too often"), { kind: 'busy', path, status: 429 });
          continue;
        }
        if (res.status >= 500 && method === 'GET' && attempt < 3) { await sleep(900 * attempt); continue; }
        if (res.status === 401 || res.status === 403) throw new PmsError(Sx('SayPriceLabsDidNotAcceptThisAPIKeyItIsUnderAcco52f9', "{PriceLabs} did not accept this API key. It is under Account Settings, API Details, where the API is also switched on"), { kind: 'pair', path, status: res.status });
        throw new PmsError(Sx('SayPriceLabsAnswered55or', "{PriceLabs} answered {}", res.status), { kind: res.status === 404 ? 'missing' : 'error', path, status: res.status, said: key ? saidBy(got).split(key).join('…') : saidBy(got) });      // its own words, and never the key, should it ever repeat it
      }
    }
    // Every listing of the account. PriceLabs gives them all at once, the hidden ones among them.
    async function listings(fresh = false) {
      if (kept && !fresh) return kept;
      const r = await call('GET', '/v1/listings');
      if (!r || !Array.isArray(r.listings)) throw new PmsError(Sx('SayPriceLabsDidNotListItsListings5k5i', "{PriceLabs} did not list its {listings}"), { kind: 'error', path: '/v1/listings' });
      kept = r.listings.filter(l => l && typeof l === 'object');
      return kept;
    }
    // Every listing with the ids of the ones that lead its price (`leads`). Listings mapped to one another at PriceLabs have one price: they share a key,
    // and one of them is the parent, whose prices the others get. Which they are is in a list of its own; where PriceLabs does not give it, nothing is said of it
    async function mapped() {
      const all = await listings(true), got = await call('GET', '/v1/listings_minimal').catch(e => { if (e.kind === 'pair' || e.kind === 'busy' || e.kind === 'network') throw e; return null; });
      if (!got || !Array.isArray(got.listings)) return all;
      const named = l => plain(l.pms_name) + ' ' + text(l.listing_id), key = new Map(), parent = new Map(), ids = new Map(all.map(l => [plain(l.pms) + ' ' + text(l.id), l]));
      for (const l of got.listings) if (l && text(l.listing_id) && text(l.parent_key)) { key.set(named(l), text(l.parent_key)); if (flag(l.is_parent_listing)) parent.set(text(l.parent_key), named(l)); }
      return all.map(l => { const own = plain(l.pms) + ' ' + text(l.id), of = parent.get(key.get(own)), lead = of && of !== own ? ids.get(of) : null; return { ...l, leads: key.has(own) ? lead ? [recordOf(lead)] : [] : undefined }; });
    }
    // One listing as PriceLabs holds it now, or null. Asked for by itself; where PriceLabs does not answer that way, found in the whole list.
    async function one(at) {
      const fits = l => l && typeof l === 'object' && String(l.id) === at.id && (!at.pms || !l.pms || plain(l.pms) === plain(at.pms));
      try {
        const r = await call('GET', '/v1/listings/' + encodeURIComponent(at.id)), found = [...(r && Array.isArray(r.listings) ? r.listings : []), r && r.listing, r].find(fits);
        if (found) return found;
      } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy' || e.kind === 'network') throw e; }
      return (await listings(true)).find(fits) || null;
    }
    // Change one listing's settings: only what is given is sent. Answers what PriceLabs says it now holds, and what it refused.
    async function change(at, what) {
      const row = { id: at.id, pms: at.pms };
      for (const k of ['base', 'min', 'max']) if (what[k] !== undefined) row[k] = what[k];
      if (what.push_enabled !== undefined) row.push_enabled = what.push_enabled ? 'true' : 'false';      // PriceLabs takes this one as a word, not as true or false
      const r = await call('POST', '/v1/listings', { listings: [row] }), got = r && Array.isArray(r.listings) ? r.listings.find(l => l && String(l.id) === at.id) || r.listings[0] : null;
      kept = null;
      return { answered: !!got, errors: got && Array.isArray(got.errors) ? got.errors.filter(e => typeof e === 'string').map(e => e.replace(/\s+/g, ' ').trim().slice(0, 200)).slice(0, 6) : [] };
    }
    const named = at => ({ id: at.id, pms: at.pms });
    // The measures of one listing beside its market, or null where PriceLabs keeps none of it
    async function metrics(at) {
      try { return market(await call('GET', '/v1/listing_metrics?listing_id=' + encodeURIComponent(at.id) + '&pms_name=' + encodeURIComponent(at.pms))); }
      catch (e) { if (e instanceof PmsError && [404, 422].includes(e.status)) return null; throw e; }
    }
    // What each night from one day to another costs, of one listing. PriceLabs says why where it has no prices for it (its sync is off)
    async function prices(at, from, to) {
      const r = await call('POST', '/v1/listing_prices', { listings: [{ ...named(at), dateFrom: from, dateTo: to }] }), row = (Array.isArray(r) ? r : []).find(x => x && String(x.id) === at.id) || (Array.isArray(r) ? r[0] : null);
      return { nights: nightly(row), currency: text(row && row.currency) || '', why: text(row && (row.error_status || row.error)) || '' };
    }
    // The nights that have a price or a rule of their own there: Set('2026-12-31')
    async function overridden(at, from, to) {
      const r = await call('GET', '/v1/listings/' + encodeURIComponent(at.id) + '/overrides?pms=' + encodeURIComponent(at.pms) + '&start_date=' + from + '&end_date=' + to);
      return new Set((r && Array.isArray(r.overrides) ? r.overrides : []).map(x => day(x && x.date)).filter(Boolean));
    }
    // Single nights changed: each { day, pct, stay }, so much less or more than the price PriceLabs works out, and the shortest stay. PriceLabs takes all of them or none
    async function override(at, nights, reason) {
      const r = await call('POST', '/v1/listings/' + encodeURIComponent(at.id) + '/overrides', { pms: at.pms, overrides: nights.map(x => ({ date: x.day, ...(x.pct ? { price: String(x.pct), price_type: 'percent' } : {}), ...(x.stay ? { min_stay: x.stay } : {}), ...(reason ? { reason } : {}) })) });
      kept = null; return new Set((r && Array.isArray(r.overrides) ? r.overrides : []).map(x => day(x && x.date)).filter(Boolean));
    }
    return { listings, mapped, one, change, metrics, prices, overridden, override, spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('pricelabs:' + key).digest('hex').slice(0, 32) };
  }

  // Which account the key opens. PriceLabs does not say, so it is known by a digest of the key; reading its listings
  // is how the key is tried. It has no name of its own.
  async function account(client) {
    const all = await client.listings();
    return { id: client.ring, name: '', raw: { listings: all.length } };
  }

  // The one kind a pricing tool is read for: the listings it prices.
  const kinds = [{ born: 'Listings', read: async c => { const all = await c.listings(); return { total: all.length, exact: true, sample: all, weigh: all }; }, pull: async function* (c) { yield await c.mapped(); }, shape: listing }];

  // What a member may change from Mench, by the model's keys: what each is, and how PriceLabs calls it (F).
  const settings = {
    get fields() { return [{ key: 'BasePrice', is: 'price' }, { key: 'MinPrice', is: 'price' }, { key: 'MaxPrice', is: 'price' }, { key: 'PriceSync', is: 'flag' }].map(f => ({ ...f, as: F.name('listing', f.key) })).filter(f => f.as); },
    // the listing as PriceLabs holds it right now, in the one shape, or null when it no longer has it
    read: async (client, id) => { const at = whereOf(id); if (!at) return null; const raw = await client.one(at); return raw ? listing(raw) : null; },
    // `what`: { base, min, max, push_enabled }, only the ones that change
    write: async (client, id, what) => { const at = whereOf(id); if (!at) throw new PmsError(Sx('SayThisListingCannotBeFoundAtPriceLabs7wta', "This {listing} cannot be found at {PriceLabs}"), { kind: 'missing' }); return client.change(at, what); },
    // the three prices have to stand in order: PriceLabs prices between the lowest and the highest
    wrong: f => f.MinPrice !== undefined && f.MaxPrice !== undefined && f.MinPrice > f.MaxPrice ? Sx('SayTheMinimumPriceIsAboveTheMaximumPrice', "The minimum price is above the maximum price")
      : f.MinPrice !== undefined && f.BasePrice !== undefined && f.BasePrice < f.MinPrice ? Sx('SayTheBasePriceIsBelowTheMinimumPrice', "The base price is below the minimum price")
      : f.MaxPrice !== undefined && f.BasePrice !== undefined && f.BasePrice > f.MaxPrice ? Sx('SayTheBasePriceIsAboveTheMaximumPrice', "The base price is above the maximum price") : ''
  };

  return { born: 'PriceLabs', whereOf, get who() { return Sx('SayPriceLabs0g6f', "{PriceLabs}"); }, asks, looksRight, issue, keyed: true, adopts: true, open, account, kinds, settings, performance, pace: { Listings: 60 },      /* read whole every hour: three requests (apps/3900164.js, in step by itself) */
    get steps() { return [Sx('SayOpenAccountSettingsThenAPIDetails8k5f', "Open Account Settings, then API Details"), Sx('SayPressGetPriceLabsAPIKeyAndCopyItConnectYourP5u2i', "Press Get {PriceLabs} API Key, and copy it. Connect your {PMS} first: prices are read onto the {listings} it brought in.")]; },
    get where() { return Sx('SayInPriceLabsAccountSettingsThenAPIDetailsSwit9611', "In {PriceLabs}: Account Settings, then API Details. Switch the API on there and copy the key. Import the {PMS} first: {PriceLabs} is read onto the {listings} the {PMS} brought in, and makes none of its own."); } };      // read when it is shown, so it follows the ledger
};
module.exports.listing = listing;
module.exports.whereOf = whereOf;
module.exports.plain = plain;
module.exports.performance = performance;
module.exports.market = market;
module.exports.nightly = nightly;
