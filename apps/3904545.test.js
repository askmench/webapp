// Tests for apps/3904545.js. Run: node apps/3904545.test.js
// How PriceLabs is asked is said by an intent on Mench: SAYS holds it, as it was on the day this was written. PriceLabs is stood in for by a function that answers as its Customer API does, and time by a
// clock that only moves when the code under test sleeps.
'use strict';
const assert = require('assert');
const program = require('./3904545'), Said = require('./3900164.said');
const { PmsError } = require('./43017');
const M = require('./3900164.pmsmodel');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const SAYS = `Read the prices PriceLabs works out for each listing

@ConnectorSpeaksTo @PriceLabs
@ConnectorAddress https://api.pricelabs.co
@ConnectorKey X-API-Key: {{@PMSAPIKey}}
@ConnectorAMinute 60
@ConnectorList @Listings /v1/listings
@ConnectorRows listings
@ConnectorRowOf pms, id
@ConnectorRowName name
@ConnectorEvery 60
@PMSBasePrice base, not 0, not -1
@PMSMinPrice min, not 0, not -1
@PMSMaxPrice max, not 0, not -1
@PMSCurrency currency
@PMSRecommendedBasePrice recommended_base_price, recommended_base, recommendedBasePrice, not 0, not -1
@PMSPriceSync push_enabled
@PMSPricesPushedAt last_date_pushed
@PMSPricingGroup group
@PMSPricingSubgroup subgroup
@ConnectorList @PMSOccupancies /v1/listings
@ConnectorRows listings
@ConnectorRowOf pms, id
@ConnectorRowName name
@ConnectorEvery 1440
@OccupancyNext30 occupancy_next_30, adjusted_occupancy_next_30
@OccupancyMarket30 market_occupancy_next_30, market_adjusted_occupancy_next_30
@OccupancyNext7 occupancy_next_7, adjusted_occupancy_next_7
@OccupancyMarket7 market_occupancy_next_7, market_adjusted_occupancy_next_7
@OccupancyIndex30 mpi_next_30
@OccupancyLastBooked last_booked_date
@OccupancyPickup7 booking_pickup_unique_past_7
@OccupancyPickup30 booking_pickup_unique_past_30
@PMSPricingTags tags
@PMSPricingHidden isHidden, not No
@ConnectorStep Open Account Settings, then API Details
@ConnectorStep Press Get PriceLabs API Key, and copy it`;
const said = Said.read(SAYS, n => ({ id: n.length, born: n.toLowerCase() })), pricelabs = ({ fetch: call, ...more } = {}) => program.on(Said.adapter(said, { born: 'pricelabs', name: 'PriceLabs' }, { call, ...more }));
Object.assign(pricelabs, { listing: l => pricelabs().kinds[0].shape(l), numbers: all => program.alike(all).map(pricelabs().kinds[1].shape).filter(Boolean).map(r => r.fields), whereOf: program.whereOf, plain: program.plain, market: program.market });
function clock() { let t = 1700000000000; return { now: () => t, sleep: async ms => { t += Math.max(0, Math.ceil(ms)); } }; }
const answer = (status, data, headers = {}) => ({ status, data, headers });
function stub(c, routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url), call = { at: c.now(), path: u.pathname, method: init.method || 'GET', key: (init.headers || {})['x-api-key'] || '', body: init.body };
    calls.push(call);
    const r = await routes(call, calls.length);
    if (r === 'silent') return { status: 0, data: null };
    return r || answer(404, { error: 'Not found', status: 404 });
  };
  return { fetch, calls };
}
const KEY = 'k'.repeat(40);
const ONE = { id: '5f0a1b2c3d4e5f6a7b8c9d0e', pms: 'guesty', name: 'Sunset Villa', city_name: 'Vancouver', state: 'BC', currency: 'cad', min: 120, base: '180', max: 400, recommended_base_price: 195, group: 'Downtown', subgroup: '', tags: 'a,b', notes: 'not kept',
  isHidden: false, push_enabled: true, last_date_pushed: '2026-12-08T08:31:25.000Z', last_refreshed_at: '2026-12-08 07:02:11' };

(async () => {
  await test('it is a pricing tool: it makes nothing of its own, keeps no token, and is read for listings alone', async () => {
    const p = pricelabs();
    assert.deepStrictEqual([program.born, p.born], ['PriceLabs', 'PriceLabs']); assert.strictEqual(p.adopts, true); assert.strictEqual(p.keyed, true);
    assert.deepStrictEqual(p.kinds.map(k => k.born), ['Listings', 'PMSOccupancies']);
    assert.deepStrictEqual(said.wrong, []); assert.deepStrictEqual(p.asks, [{ key: 'pmsapikey', born: 'pmsapikey', most: 4000 }]); assert.deepStrictEqual([p.pace.Listings, p.hosts, p.before, p.steps.length], [60, ['api.pricelabs.co'], ['api.pricelabs.co'], 2]);
    assert.ok(p.kinds.every(k => M.KINDS[k.born] && typeof k.read === 'function' && typeof k.pull === 'function' && typeof k.shape === 'function'));
    assert.ok(!(await p.issue({ pmsapikey: KEY })).token.includes(KEY.slice(0, 8)), 'the key is kept once, and never as a token'); assert.strictEqual(p.looksRight({ pmsapikey: KEY }), ''); assert.ok(p.looksRight({}));
  });

  await test('a listing is read for its key settings, each under a field the model holds', async () => {
    const l = pricelabs.listing(ONE);
    assert.strictEqual(l.id, 'guesty 5f0a1b2c3d4e5f6a7b8c9d0e'); assert.deepStrictEqual(l.at, { pms: 'guesty', id: '5f0a1b2c3d4e5f6a7b8c9d0e' });
    assert.strictEqual(l.name, 'Sunset Villa'); assert.strictEqual(l.where, 'Vancouver, BC');
    assert.deepStrictEqual(l.fields, { BasePrice: 180, MinPrice: 120, MaxPrice: 400, Currency: 'CAD', RecommendedBasePrice: 195, PriceSync: 'Yes', PricesPushedAt: '2026-12-08T08:31:25.000Z', PricingGroup: 'Downtown', PricingSubgroup: undefined });
    for (const key of Object.keys(l.fields)) assert.ok(M.fieldOf.has(key), key + ' is a field of the model');
    assert.ok(M.keysOf('Listings').includes('MinPrice') && M.keysOf('Listings').includes('PricingSubgroup'), 'the listing profile lists them');
    assert.ok(!JSON.stringify(l).includes('not kept') && !JSON.stringify(l.fields).includes('a,b'), 'intents and tags are not read');
  });

  await test('listings mapped to one another at PriceLabs follow the one that is the parent, and where it does not say which are, nothing is said', async () => {
    const row = id => ({ id, pms: 'guesty', name: id }), least = (listing_id, parent_key, is_parent_listing) => ({ listing_id, pms_name: 'guesty', parent_key, is_parent_listing });
    const read = async (minimal, status = 200) => { const c = clock(), s = stub(c, call => answer(call.path.endsWith('_minimal') ? status : 200, { listings: call.path.endsWith('_minimal') ? minimal : ['A', 'B', 'C', 'D'].map(row) })), p = pricelabs({ fetch: s.fetch, ...c }), k = p.kinds[0], out = [];
      for await (const rows of k.pull(p.open({ lane: 'a', creds: { pmsapikey: KEY } }))) out.push(...rows.map(k.shape)); return Object.fromEntries(out.map(r => [r.id.split(' ')[1], r.ties && r.ties.MirrorPricing])); };
    assert.deepStrictEqual(await read([least('A', 7001, true), least('B', 7001, false), least('C', 7002, true)]), { A: [], B: ['guesty A'], C: [], D: undefined });
    assert.deepStrictEqual(await read([least('A', 7001, false), least('B', 7001, false)]), { A: [], B: [], C: undefined, D: undefined }, 'two with no parent among them');
    assert.deepStrictEqual(await read(null, 404), { A: undefined, B: undefined, C: undefined, D: undefined }, 'the prices are read all the same');
  });

  await test('what PriceLabs does not hold is left empty, and a record without an id is no record', async () => {
    const l = pricelabs.listing({ id: 'X1', pms: 'hostaway', base: 0, min: null, max: '', push_enabled: 'false', currency: 'dollars' });
    assert.deepStrictEqual(Object.fromEntries(Object.entries(l.fields).filter(([, v]) => v !== undefined)), { PriceSync: 'No' });
    assert.strictEqual(pricelabs.listing({ pms: 'guesty' }), null); assert.strictEqual(pricelabs.listing(null), null); assert.strictEqual(pricelabs.listing({ id: 'a\nb', pms: 'guesty' }), null);
    assert.strictEqual(pricelabs.listing({ id: 12345, pms: 'guesty' }).id, 'guesty 12345');
    assert.strictEqual(pricelabs.listing({ id: 'Z9' }).id, '- Z9');
  });

  await test('a record\'s id gives back the PMS and the PMS\'s own id, whatever the id holds', async () => {
    assert.deepStrictEqual(pricelabs.whereOf('guesty 5f0a'), { pms: 'guesty', id: '5f0a' });
    assert.deepStrictEqual(pricelabs.whereOf('smartbnb SUNSET PROPERTIES___123'), { pms: 'smartbnb', id: 'SUNSET PROPERTIES___123' });
    assert.deepStrictEqual(pricelabs.whereOf('- Z9'), { pms: '', id: 'Z9' });
    assert.strictEqual(pricelabs.whereOf('nospace'), null);
    assert.strictEqual(pricelabs.plain('Guesty'), 'guesty'); assert.strictEqual(pricelabs.plain('Owner Rez'), 'ownerrez');
  });

  await test('every request carries the key, and the listings are asked for once for a run', async () => {
    const c = clock(), s = stub(c, call => call.path === '/v1/listings' ? answer(200, { listings: [ONE, null, 'x'] }) : null);
    const p = pricelabs({ fetch: s.fetch, ...c }), client = p.open({ lane: 'a', creds: { pmsapikey: KEY } });
    const acct = await p.account(client), read = await p.kinds[0].read(client);
    assert.strictEqual(read.total, 1); assert.strictEqual(read.exact, true); assert.strictEqual(read.sample.length, 1);
    assert.strictEqual(s.calls.length, 1); assert.strictEqual(s.calls[0].key, KEY);
    assert.strictEqual(acct.name, ''); assert.strictEqual(acct.id.length, 32); assert.ok(!acct.id.includes(KEY.slice(0, 8)));
    assert.strictEqual((await p.account(p.open({ lane: 'b', creds: { pmsapikey: KEY } }))).id, acct.id, 'the same key is the same account');
    assert.notStrictEqual((await p.account(p.open({ lane: 'c', creds: { pmsapikey: KEY + 'x' } }))).id, acct.id);
    const pages = []; for await (const page of p.kinds[0].pull(client)) pages.push(page);
    assert.strictEqual(pages.length, 1); assert.strictEqual(s.calls.filter(x => x.path === '/v1/listings').length, 4, 'an import reads them afresh');
  });

  await test('requests to one account start a second apart', async () => {
    const c = clock(), s = stub(c, () => answer(200, { listings: [] }));
    const p = pricelabs({ fetch: s.fetch, ...c }), client = p.open({ lane: 'pace', creds: { pmsapikey: KEY } });
    await client.listings(true); await client.listings(true); await client.listings(true);
    assert.deepStrictEqual(s.calls.map(x => x.at - s.calls[0].at), [0, 1000, 2000]);
    assert.deepStrictEqual(client.spent(), { requests: 3, limited: 0 });
  });

  await test('a key PriceLabs does not take says so, in words that do not hold it', async () => {
    const c = clock(), s = stub(c, () => answer(403, { error: { code: 'FORBIDDEN', message: 'Missing or invalid API key' } }));
    const p = pricelabs({ fetch: s.fetch, ...c });
    await assert.rejects(p.account(p.open({ lane: 'x', creds: { pmsapikey: KEY } })), e => e instanceof PmsError && e.kind === 'pair' && /did not accept this key\. Open Account Settings/.test(e.message) && !e.message.includes(KEY));
    assert.strictEqual(s.calls.length, 1, 'it is not asked again');
  });

  await test('being asked too often is waited out, and given up on after five tries', async () => {
    const c = clock(); let n = 0;
    const s = stub(c, () => ++n < 3 ? answer(429, { message: 'slow down' }, { 'retry-after': '7' }) : answer(200, { listings: [ONE] }));
    const p = pricelabs({ fetch: s.fetch, ...c }), client = p.open({ lane: 'r', creds: { pmsapikey: KEY } });
    assert.strictEqual((await client.listings()).length, 1);
    assert.ok(s.calls[1].at - s.calls[0].at >= 7000 && s.calls[2].at - s.calls[1].at >= 7000); assert.strictEqual(client.spent().limited, 2);
    const s2 = stub(c, () => answer(429, {})), p2 = pricelabs({ fetch: s2.fetch, ...c });
    await assert.rejects(p2.open({ lane: 'r2', creds: { pmsapikey: KEY } }).listings(), e => e instanceof PmsError && e.kind === 'busy');
    assert.strictEqual(s2.calls.length, 5);
  });

  await test('one listing is asked for by itself, and found in the whole list where PriceLabs will not give it so', async () => {
    const c = clock(), other = { ...ONE, id: 'OTHER' };
    const s = stub(c, call => call.path === '/v1/listings/' + ONE.id ? answer(200, { listings: [ONE] }) : call.path === '/v1/listings' ? answer(200, { listings: [other, ONE] }) : null);
    const p = pricelabs({ fetch: s.fetch, ...c }), client = p.open({ lane: 'o', creds: { pmsapikey: KEY } });
    assert.strictEqual((await p.settings.read(client, 'guesty ' + ONE.id)).fields.BasePrice, 180);
    assert.deepStrictEqual(s.calls.map(x => x.path), ['/v1/listings/' + ONE.id]);
    const s2 = stub(c, call => call.path === '/v1/listings' ? answer(200, { listings: [other, ONE] }) : answer(400, { error: 'Bad request', desc: 'pms is required' }));
    const p2 = pricelabs({ fetch: s2.fetch, ...c }), c2 = p2.open({ lane: 'o2', creds: { pmsapikey: KEY } });
    assert.strictEqual((await p2.settings.read(c2, 'guesty ' + ONE.id)).name, 'Sunset Villa');
    assert.deepStrictEqual(s2.calls.map(x => x.path), ['/v1/listings/' + ONE.id, '/v1/listings']);
    assert.strictEqual(await p2.settings.read(c2, 'guesty GONE'), null, 'one PriceLabs no longer has');
    assert.strictEqual(await p2.settings.read(c2, 'hostaway ' + ONE.id), null, 'the same id under another PMS is another listing');
  });

  await test('a change sends only what changes, the sync as a word, and says what PriceLabs refused', async () => {
    const c = clock();
    const s = stub(c, call => call.method === 'POST' ? answer(200, { listings: [{ id: ONE.id, base: 195, min: 120, max: 400, push_enabled: false, errors: ['max is out of range and was not changed'] }] }) : null);
    const p = pricelabs({ fetch: s.fetch, ...c }), client = p.open({ lane: 'w', creds: { pmsapikey: KEY } });
    const got = await p.settings.write(client, 'guesty ' + ONE.id, { base: 195, max: 9000, push_enabled: false });
    assert.deepStrictEqual(s.calls[0].body, { listings: [{ id: ONE.id, pms: 'guesty', base: 195, max: 9000, push_enabled: 'false' }] });
    assert.strictEqual(s.calls[0].path, '/v1/listings'); assert.strictEqual(s.calls[0].key, KEY);
    assert.deepStrictEqual(got, { answered: true, errors: ['max is out of range and was not changed'] });
  });

  await test('a change that got no answer is not sent a second time', async () => {
    const c = clock(), s = stub(c, () => 'silent'), p = pricelabs({ fetch: s.fetch, ...c });
    await assert.rejects(p.settings.write(p.open({ lane: 'n', creds: { pmsapikey: KEY } }), 'guesty ' + ONE.id, { base: 195 }), e => e instanceof PmsError && e.kind === 'network');
    assert.strictEqual(s.calls.length, 1);
    const s2 = stub(c, () => 'silent'), p2 = pricelabs({ fetch: s2.fetch, ...c });
    await assert.rejects(p2.open({ lane: 'n2', creds: { pmsapikey: KEY } }).listings(), e => e.kind === 'network');
    assert.strictEqual(s2.calls.length, 3, 'reading is tried three times');
  });

  await test('what PriceLabs says of a request it refuses is passed on in its own words', async () => {
    const c = clock(), s = stub(c, () => answer(400, { error: 'Bad request', desc: 'Missing listings, or id/pms is blank or not a string' })), p = pricelabs({ fetch: s.fetch, ...c });
    await assert.rejects(p.settings.write(p.open({ lane: 'b', creds: { pmsapikey: KEY } }), 'guesty ' + ONE.id, { base: 195 }), e => e instanceof PmsError && e.kind === 'error' && e.status === 400 && /Missing listings/.test(e.said));
  });

  await test('the three prices have to stand in order', async () => {
    const w = pricelabs().settings.wrong;
    assert.strictEqual(w({ BasePrice: 180, MinPrice: 120, MaxPrice: 400 }), ''); assert.strictEqual(w({ BasePrice: 180 }), ''); assert.strictEqual(w({ MinPrice: 120, MaxPrice: 120, BasePrice: 120 }), '');
    assert.ok(/minimum price is above the maximum/.test(w({ BasePrice: 180, MinPrice: 500, MaxPrice: 400 })));
    assert.ok(/below the minimum/.test(w({ BasePrice: 90, MinPrice: 120, MaxPrice: 400 })));
    assert.ok(/above the maximum/.test(w({ BasePrice: 450, MinPrice: 120, MaxPrice: 400 })));
    assert.deepStrictEqual(pricelabs().settings.fields.map(f => [f.key, f.as, f.is]), [['BasePrice', 'base', 'price'], ['MinPrice', 'min', 'price'], ['MaxPrice', 'max', 'price'], ['PriceSync', 'push_enabled', 'flag']]);
  });

  // Occupancy: numbers of a listing, read out of the same list once a day
  await test('how booked a listing is: its share of the next 30 nights beside its market, when it was last booked, and its tags', async () => {
    const of = more => ({ ...ONE, tags: ['Superhost Management', ' Downtown ', 'superhost management'], occupancy_next_30: '23 %', market_occupancy_next_30: '61.04 %', occupancy_next_7: '0 %', market_occupancy_next_7: '48%', mpi_next_30: 0.38, last_booked_date: '2026-11-28', booking_pickup_unique_past_7: 0, booking_pickup_unique_past_30: '3', ...more });
    const c = clock(), s = stub(c, call => call.path === '/v1/listings' ? answer(200, { listings: [of({}), of({ id: 'x2', isHidden: true })] }) : null), A = pricelabs({ fetch: s.fetch, ...c }), k = A.kinds.find(x => x.born === 'PMSOccupancies'), client = A.open({ lane: 'x', creds: { pmsapikey: 'k' } }), got = []; for await (const rows of k.pull(client, {})) got.push(...rows.map(k.shape));
    assert.deepStrictEqual([got[0].id, got[0].at, A.pace], ['guesty 5f0a1b2c3d4e5f6a7b8c9d0e', { pms: 'guesty', id: '5f0a1b2c3d4e5f6a7b8c9d0e' }, { Listings: 60, PMSOccupancies: 1440 }], 'known as the listing is, and read once a day');
    assert.deepStrictEqual(got[0].fields, { OccupancyNext30: 23, OccupancyMarket30: 61.04, OccupancyNext7: 0, OccupancyMarket7: 48, OccupancyIndex30: 0.38, OccupancyLastBooked: '2026-11-28', OccupancyPickup7: 0, OccupancyPickup30: 3, OccupancyAdjusted: undefined, PricingTags: 'Superhost Management, Downtown', PricingHidden: undefined }, 'a tag given twice in other letters is one'); assert.strictEqual(got[1].fields.PricingHidden, 'Yes');
    assert.ok(!JSON.stringify(got).includes('not kept'), 'intents are not read'); assert.ok(!Object.keys(pricelabs.listing(of({})).fields).some(f => /Occupancy|Tags/.test(f)), 'and nothing of it is among what is read of a listing every hour');
  });
  await test('an account that counts blocked nights out gives adjusted figures, and they are said to be', async () => {
    const [r] = pricelabs.numbers([{ ...ONE, adjusted_occupancy_next_7: '12 %', occupancy_next_7: '10 %', adjusted_occupancy_next_30: '35 %', market_adjusted_occupancy_next_30: '52 %', market_occupancy_next_30: '50 %', market_occupancy_next_7: '40 %', market_adjusted_occupancy_next_7: '45 %' }]);
    assert.deepStrictEqual([r.OccupancyAdjusted, r.OccupancyNext30, r.OccupancyMarket30, r.OccupancyNext7, r.OccupancyMarket7], ['Yes', 35, 52, 12, 45], 'the next seven nights the same way, so that they compare');
  });
  await test('what is not given stays empty; tags come as words, as { name } or joined by commas; fractions are percents', async () => {
    const [a] = pricelabs.numbers([{ id: 'x1', pms: 'guesty', push_enabled: 'false', isHidden: 'true', tags: 'Superhost Management, Lakeside' }]); assert.deepStrictEqual([a.OccupancyNext30, a.OccupancyMarket30, a.PricingHidden, a.PricingTags], [undefined, undefined, 'Yes', 'Superhost Management, Lakeside']);
    assert.strictEqual(pricelabs.numbers([{ id: 'x2', pms: 'guesty', tags: [{ name: 'Superhost Management' }, { tag: 'Pool' }, 7, 'A &amp; B'] }])[0].PricingTags, 'Superhost Management, Pool, A & B', 'words PriceLabs gives as a web page would are read as they are meant');
    const fr = pricelabs.numbers([{ id: 'x3', pms: 'guesty', occupancy_next_30: 0.235, market_occupancy_next_30: 0.6 }, { id: 'x4', pms: 'guesty', occupancy_next_30: 1, market_occupancy_next_30: 0.5 }]); assert.deepStrictEqual(fr.map(r => [r.OccupancyNext30, r.OccupancyMarket30]), [[23.5, 60], [100, 50]]);
    const [whole] = pricelabs.numbers([{ id: 'x5', pms: 'guesty', occupancy_next_30: 1, market_occupancy_next_30: 0 }]); assert.deepStrictEqual([whole.OccupancyNext30, whole.OccupancyMarket30], [1, 0], 'whole numbers no higher than 1 are percents, not fractions');
    assert.deepStrictEqual(pricelabs.numbers([null, 'x', { pms: 'guesty' }]), [], 'a listing without an id is none');
  });

  // Pace Report: the market over more days, what each night costs, and single nights changed
  const AT = { id: ONE.id, pms: 'guesty' };
  await test('the market of a listing is read from its measures, each by the days it is over, and a listing PriceLabs keeps none of has none', async () => {
    const body = { data: { listing_level: { min_prices: { 30: 35 } }, market_level: { occupancy: { 7: 72, 30: 61.44, 90: 40, '-30': 58 }, adjusted_occupancy: { 7: 69 }, adr: { 30: 165.25 } } } };
    assert.deepStrictEqual(pricelabs.market(body), { next7: 69, next30: 61.4, next90: 40, last30: 58, rate: 165.3, atMinimum: 35 }); assert.deepStrictEqual([pricelabs.market({}), pricelabs.market(null)], [{}, {}]);
    const c = clock(), s = stub(c, call => call.path === '/v1/listing_metrics' ? answer(200, body) : null), client = pricelabs({ fetch: s.fetch, ...c }).open({ lane: 'm', creds: { pmsapikey: KEY } });
    assert.strictEqual((await client.metrics(AT)).next30, 61.4); const s2 = stub(c, () => answer(404, {})); assert.strictEqual(await pricelabs({ fetch: s2.fetch, ...c }).open({ lane: 'm2', creds: { pmsapikey: KEY } }).metrics(AT), null);
    const s3 = stub(c, () => answer(401, {})); await assert.rejects(pricelabs({ fetch: s3.fetch, ...c }).open({ lane: 'm3', creds: { pmsapikey: KEY } }).metrics(AT), e => e.kind === 'pair', 'a key that is refused is said');
  });
  await test('what each night costs, and why there are no prices', async () => {
    const c = clock(), s = stub(c, call => answer(200, [{ id: ONE.id, pms: 'guesty', currency: 'CAD', data: [{ date: '2026-12-31', price: 240, min_stay: 2, demand_desc: 'High Demand', unbookable: 0 }, { date: '2027-01-01', price: -1, unbookable: 1 }, { price: 9 }] }]));
    assert.deepStrictEqual(await pricelabs({ fetch: s.fetch, ...c }).open({ lane: 'p', creds: { pmsapikey: KEY } }).prices(AT, '2026-12-31', '2027-01-01'), { nights: [{ day: '2026-12-31', price: 240, stay: 2, demand: 'High Demand', shut: undefined }, { day: '2027-01-01', price: undefined, stay: undefined, demand: undefined, shut: true }], currency: 'CAD', why: '' });
    assert.deepStrictEqual(s.calls[0].body, { listings: [{ id: ONE.id, pms: 'guesty', dateFrom: '2026-12-31', dateTo: '2027-01-01' }] });
    const s2 = stub(c, () => answer(200, [{ id: ONE.id, error: 'x', error_status: 'LISTING_TOGGLE_OFF' }])); assert.deepStrictEqual(await pricelabs({ fetch: s2.fetch, ...c }).open({ lane: 'p2', creds: { pmsapikey: KEY } }).prices(AT, 'a', 'b'), { nights: [], currency: '', why: 'LISTING_TOGGLE_OFF' });
  });
  await test('single nights are changed by a percentage of their own price and a shortest stay, and the ones with a rule of their own are known', async () => {
    const c = clock(), s = stub(c, call => call.method === 'POST' ? answer(200, { overrides: call.body.overrides }) : answer(200, { overrides: [{ date: '2026-12-31', price: '400', price_type: 'fixed' }] })), client = pricelabs({ fetch: s.fetch, ...c }).open({ lane: 'v', creds: { pmsapikey: KEY } });
    assert.deepStrictEqual([...await client.overridden(AT, '2026-12-30', '2027-01-02')], ['2026-12-31']);
    assert.deepStrictEqual([...await client.override(AT, [{ day: '2026-12-30', pct: -15, stay: 0 }, { day: '2027-01-01', pct: 0, stay: 1 }], 'Pace Report')], ['2026-12-30', '2027-01-01']);
    assert.strictEqual(s.calls[1].path, '/v1/listings/' + ONE.id + '/overrides'); assert.deepStrictEqual(s.calls[1].body, { pms: 'guesty', overrides: [{ date: '2026-12-30', price: '-15', price_type: 'percent', reason: 'Pace Report' }, { date: '2027-01-01', min_stay: 1, reason: 'Pace Report' }] });
    const s2 = stub(c, () => 'silent'); await assert.rejects(pricelabs({ fetch: s2.fetch, ...c }).open({ lane: 'v2', creds: { pmsapikey: KEY } }).override(AT, [{ day: '2026-12-30', pct: -15 }]), e => e.kind === 'network'); assert.strictEqual(s2.calls.length, 1, 'a change that got no answer is not sent twice');
  });

  console.log('pricelabs: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
