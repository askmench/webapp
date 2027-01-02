// The store of what connections brought in reads its small part first (apps/3900176.js, FIRST). A stand-in Mench that
// takes its time: the people and the bookings are slow to list, the listings quick, as on the real one (25,000, 27,000
// and 600 objects).
const assert = require('assert'), spaces = require('../spaces'), fromList = require('./3900164.named'), { fits, writes } = require('../tools/standin');
spaces.stub([{ id: 50, handle: 'Company', people: { 1: 'admin', 2: 'member' } }], { admins: [9] });
// what Mench says where a booking stands, how a listing is built and what a booking site means by its words (apps/3900264.bookings.js, theirwords.js)
require('./3900264.bookings').put({ stage: { inquiry: 'asked', confirmed: 'sure', 'checked in': 'in', 'checked out': 'over', completed: 'over', canceled: 'off', cancelled: 'off', declined: 'off', expired: 'off' }, built: { 'multi-unit': 'multi', 'sub-unit': 'sub' } });
const WHY = require('../named')(require('./7748583').births('MultiCalendarBlocks'));
const KIND = { Listings: 1, Reservations: 2, Guests: 3, TeamUsers: 4, HomeOwners: 5 }, SLOW = { 1: 5, 2: 120, 3: 80 };
const wait = ms => new Promise(r => setTimeout(r, ms));
function make() {
  const read = [], asked = [];
  const q = async (sql, args) => {
    if (/SELECT DISTINCT l\.entity_out AS id FROM mench\.active_links/.test(sql)) { const kind = Number(args[0][0]); asked.push(kind); await wait(SLOW[kind] || 5); return []; }      // the objects of a part
    if (/max\(id\)/.test(sql)) return [{ id: 100 }];
    return [];
  };
  const engine = { ids: async () => ({ ready: true, kind: new Map(Object.entries(KIND)), field: new Map(), choice: new Map(), lists: await fromList.read(q, []) }) };
  const p = require('./3900176')({ q, pool: null, engine, readable: async () => [{ id: 11, handle: 'Conn', name: 'Conn' }], Say: class extends Error {}, Refuse: class extends Error {}, log: m => read.push(String(m).replace(/^\[portfolio\] (\w+) read.*$/, '$1')) });
  return { p, read, asked };
}
(async () => {
  let n = 0;
  const test = async (name, fn) => { await fn(); n++; };
  const ME = { id: 1 }, WAITS = 603;      // (WAITS: the list Listings Where Reservations Wait)
  await test('listings asked for last are read before the bookings that were waiting', async () => {
    const { p, read } = make();
    // the left menu's numbers and the page, at the same moment: People, Reservations, then Listings
    const people = p.people(ME, {}), bookings = p.counts(ME, 'reservations'), t0 = Date.now(), listings = await p.listings(ME);
    assert.ok(!listings.loading, 'the listings are there in the first answer'); assert.ok(Date.now() - t0 < 1000);
    await Promise.all([people, bookings]); await wait(250);
    assert.deepStrictEqual(read.filter(x => /^(listings|people|bookings)$/.test(x)), ['listings', 'people', 'bookings'], 'the small part first, whatever the order asked');
  });
  await test('a part being read is not broken off, and each part is read once', async () => {
    const { p, read, asked } = make();
    const a = p.counts(ME, 'reservations'); while (!asked.includes(2)) await wait(2);      // the listings are read, the bookings are being read
    const b = p.people(ME, {}), c = p.listings(ME), d = p.listings(ME);
    await Promise.all([a, b, c, d]); await wait(250);
    assert.deepStrictEqual(read.filter(x => /^(listings|people|bookings)$/.test(x)), ['listings', 'bookings', 'people']);
    assert.strictEqual(asked.filter(k => k === 1).length, 1, 'the listings are listed once, whoever asks');
  });
  await test('read ahead of anyone asking: listings, people, bookings, and the next answer waits for nothing', async () => {
    const { p, read } = make();
    assert.strictEqual(await p.warm(ME), true); await wait(400);
    assert.deepStrictEqual(read.filter(x => /^(listings|people|bookings)$/.test(x)), ['listings', 'people', 'bookings']);
    const t0 = Date.now(), r = await p.listings(ME); assert.ok(!r.loading && Date.now() - t0 < 100);
  });
  await test('a channel stands as its PMS words it: live, not live, or a state between that needs a look', async () => {
    const says = require('./3900176').pmsSays;
    for (const w of ['ACTIVE', 'active', 'COMPLETED', 'Listed', 'connected', '', undefined]) assert.strictEqual(says(w), 'live', String(w));
    for (const w of ['INACTIVE', 'unlisted', 'Not listed', 'ERROR', 'disconnected', 'Rejected', 'paused']) assert.strictEqual(says(w), 'off', w);
    for (const w of ['pending', 'PENDING_REVIEW', 'in review', 'syncing']) assert.strictEqual(says(w), 'attention', w);
  });
  await test('Genie is switched by whoever made the connection and whoever runs a space it is shared with, and by nobody who only reads it', async () => {
    const conns = [{ id: 11, spaces: [50] }, { id: 12, own: true, spaces: [] }, { id: 13, spaces: [51] }], may = async id => require('./3900176').theirs(conns, await spaces.of({ id })).map(c => c.id);
    assert.deepStrictEqual(await may(1), [11, 12], 'runs the space, and made the other'); assert.deepStrictEqual(await may(2), [12], 'a member of the space reads it, and switches nothing'); assert.deepStrictEqual(await may(9), [11, 12, 13], 'a site administrator');
    // the bill of a company: whoever runs that company, or made the connection that imports for it; not whoever runs another space it is shared with
    const bills = async (id, powers) => [...require('./3900176').billed([{ id: 11, company: 50, spaces: [50, 51] }, { id: 12, company: 51, spaces: [50] }], await spaces.of({ id }), { id, powers })]; assert.deepStrictEqual([await bills(1), await bills(2), await bills(9)], [[50], [], [50, 51]]);
    assert.deepStrictEqual([await bills(2, ['maypaygeniebill']), await bills(3, ['maypaygeniebill'])], [[50], []], 'a member of it who was given that, and nobody given it who is not in it');
    const { p } = make(); assert.strictEqual((await p.listings(ME)).can, undefined, 'the page is told it is not theirs to switch');
  });
  // What two connections brought in, as links of a stand-in Mench: the questions the store asks of it are answered from the list
  function store(more = () => {}, { reviews = [], patterns = [], reasons = [], cleaned = null, team = [], won = [], tied = [], wrote = [], tasks = null, worn = {}, fields = {}, licensing = null } = {}) {      // (reviews: what guests wrote of a stay; patterns: what lies behind them, and reasons: which of these an AI model read in one; cleaned: who cleaned before it, apps/3900252.cleaned.js; team: who has an account, and what they sign in with, the newest first, each written by somebody; tied: who belongs to a listing, as apps/5699101.leads.js says it; worn: the picture an entity has on Mench)
    const F = { Nickname: 301, CheckInDate: 302, CheckOutDate: 303, GuestName: 304, OwnerRevenue: 305, Active: 306, Listed: 307, CalendarBlocks: 308, Currency: 309, Street: 310, Timezone: 311, Subtotal: 312, TotalTaxes: 313, CleaningFare: 314, PlannedArrival: 315, PlannedDeparture: 316, BalanceDue: 317, FullyPaid: 318, Title: 319, Picture: 320, MinNights: 321, CheckInTime: 322, CheckOutTime: 323, FullName: 324, Email: 325, Phone: 326, GuestsCount: 327, Accommodates: 328, BlockedFrom: 351, BlockedTo: 352, BlockedReservation: 353, BlockedListing: 354, BlockedBecause: 355 }, C = { ListingTags: 401, ReservationStatus: 402, ListingType: 403, ReviewLiked: 404, ReviewDisliked: 405 }, GENIE = 500, SAME = 600, PRICE = 601, CALENDAR = 602, INC = 4230;
    const names = { 411: 'Zone: VA', 412: 'Sea view', 421: 'Confirmed', 422: 'Canceled', 431: 'Multi-Unit', 432: 'Sub-Unit', 441: 'Looked like photos', 451: 'Unexpected noise' }, links = [], handle = id => 'S' + String(id).padStart(14, '0');
    const link = (a, b, more = {}) => links.push({ id: 1000 + links.length, type: INC, entity_in: a, entity_out: b, creator: 11, num: null, value: null, ...more });
    for (const [c, os] of [[401, [411, 412]], [402, [421, 422]], [403, [431, 432]], [404, [441]], [405, [451]]]) for (const o of os) link(c, o, { creator: 1 });
    // a currency is one of a list Mench holds (3900164.named.js): what is paid in Canadian dollars stands under them, and a word nobody placed yet is read as well
    const COINS = { 451: ['CanadianDollars', 'Canadian Dollars', 'CAD'], 452: ['USDollars', 'US Dollars', 'USD'] }, coins = fromList.read(async () => Object.entries(COINS).map(([id, [handle, name, value]]) => ({ list: 450, id, handle, name, value, born: handle })), [{ id: F.Currency, key: 'Currency', many: false, list: 450 }]);
    const put = (kind, id, pms, fields, under = [], by = 11) => { link(KIND[kind], id, { num: id, value: pms + '\nprint', creator: by }); for (const [k, v] of Object.entries(fields)) if (v === 'CAD') link(451, id, { creator: by }); else if (k === 'blocks') v.forEach((b, i) => b.forEach((text, n) => { if (text) link(F[['CalendarBlocks', 'BlockedFrom', 'BlockedTo', 'BlockedReservation', 'BlockedListing', 'BlockedBecause'][n]], id, { num: i + 1, value: n ? text : WHY[text], creator: by }); })); else link(F[k], id, { value: String(v), creator: by }); for (const u of under) link(u, id, { creator: by }); };
    const q = async (sql, args) => {
      const inc = (list, x) => [].concat(list).map(Number).includes(x);
      if (/AS born, c\.id/.test(sql)) return [['genieactivated', GENIE], ['genieuseractivated', 501], ['samerentalunit', SAME], ['mirrorpricing', PRICE], ['calendarsync', CALENDAR], ['customfieldcleaningtaskgroup', 340], ['reviewcategories', 336], ['waitinglistings', WAITS], ...(patterns.length ? [['ratingpatterns', 337], ['ratingreason', 338]] : [])].filter(([b]) => args[0].includes('@' + b)).map(([b, id]) => ({ born: b, id, live: true }));
      if (/AS way, l\.entity_out AS id/.test(sql)) return links.filter(l => String(l.value || '').trim() && fits(sql, args)(l)).map(l => ({ way: l.entity_in, id: l.entity_out }));      // which fields say something of these, and never what
      if (/date_trunc\('day', now\(\)/.test(sql)) return [{ cfrom: new Date(args[2] + 'T00:00:00Z'), cto: new Date(Date.parse(args[3] + 'T00:00:00Z') + 86400000) }];
      if (/max\(id\)/.test(sql)) return [{ id: 100 }]; if (/SELECT DISTINCT ON \(l\.intent_in\) l\.intent_in AS intent/.test(sql)) return reviews;
      if (/SELECT DISTINCT l\.entity_out AS id/.test(sql)) return [...new Set(links.filter(l => l.num !== null && inc(args[0], l.entity_in) && inc(args[1], l.creator)).map(l => l.entity_out))].map(id => ({ id }));
      if (/^SELECT u\.id, coalesce\(nullif\(u\.name, ''\), u\.handle\) AS name FROM/.test(sql) && inc(args[0], 336)) return [{ id: 335, name: 'Value' }, { id: 334, name: 'Cleanliness' }];      // what guests rate, in the order Mench has it
      if (patterns.length && /^SELECT u\.id, u\.handle, coalesce/.test(sql) && args.some(a => inc(a, 337))) return patterns; if (/^SELECT l\.intent_in, l\.entity_in, l\.num, l\.value FROM/.test(sql)) return reasons; if (patterns.length && /^SELECT l\.entity_in, l\.entity_out FROM mench\.active_links/.test(sql) && args.some(a => inc(a, patterns[0].id))) return links.filter(l => patterns.some(p => p.id === l.entity_in));      // what stands under them
      if (/u\.name FROM mench\.active_links l JOIN mench\.active_entities u/.test(sql)) return links.filter(l => inc(args[0], l.entity_in)).map(l => ({ ...l, name: names[l.entity_out] }));
      if (/c\.time FROM mench\.active_links l JOIN mench\.interactions c/.test(sql)) return links.filter(l => inc(args[0], l.entity_in) && l.type === INC && (args.length < 2 || args[args.length - 1].includes(l.value)) && (args.length < 3 || inc(args[1], l.entity_out))).map(l => ({ ...l, time: '2026-12-01' }));
      if (/SELECT id, handle, name, coalesce\(cover/.test(sql)) return args[0].map(id => ({ id, handle: 'E' + id, name: { 1: 'Ana', 11: 'Mine', 13: 'Theirs' }[id], cover: worn[id] || '' }));
      if (/^SELECT split_part/.test(sql)) return links.filter(l => l.num !== null && l.entity_in === args[0] && inc(args[1], l.creator) && args[2].includes(l.value.split('\n')[0])).map(l => ({ id: l.value.split('\n')[0], entity_out: l.entity_out }));
      if (/SELECT id, handle FROM mench\.active_entities/.test(sql)) return args[0].map(id => ({ id, handle: names[id] || handle(id) }));
      if (/^SELECT l\.id, l\.entity_out, l\.entity_creator AS creator FROM mench\.active_links/.test(sql)) return links.filter(fits(sql, args));
      if (/^SELECT l\.entity_out FROM mench\.active_links/.test(sql)) return links.filter(l => inc(args.flat(), l.entity_in) && [342, WAITS].includes(l.entity_in));      // the custom fields there are, and the listings that are no home
      if (/^SELECT l\.entity_in, l\.entity_out, CASE WHEN l\.value ~/.test(sql)) return links.filter(l => [340, 341, 343].includes(l.entity_in) && String(l.value).trim()).map(l => ({ ...l, value: /[#@]/.test(l.value) ? l.value : '' })).reverse();
      if (/^SELECT l\.entity_in, l\.entity_out, l\.value, l\.entity_creator AS creator FROM mench\.active_links/.test(sql) && args.some(a => inc(a, 3288))) return team.flatMap(m => (m.by || []).map(([field, value, creator = 77]) => ({ entity_in: field, entity_out: m.id, value, creator })));
      if (/^SELECT l\.entity_in, l\.entity_out, l\.value FROM mench\.active_links/.test(sql) && args.some(a => inc(a, 340))) return links.filter(l => l.entity_in === 340 && args.some(a => inc(a, l.creator))).reverse();
      if (/^SELECT c\.entity_creator AS by, c\.time AS at FROM mench\.interactions/.test(sql)) return links.filter(l => args.some(a => inc(a, l.id))).map(l => ({ by: l.creator, at: '2026-12-01' }));
      if (/^SELECT l\.entity_in, l\.entity_out, l\.value FROM mench\.active_links/.test(sql)) return links.filter(l => l.value !== null && inc(args[0], l.entity_in) && inc(args[1], l.entity_out) && inc(args[2], l.creator)).reverse();
      if (/l\.value IS NULL AND l\.entity_in IS NOT NULL/.test(sql)) return links.filter(l => l.value === null && inc(args[0], l.entity_out) && inc(args[1], l.creator));
      if (/l\.num IS NOT NULL/.test(sql)) return links.filter(l => l.num !== null && inc(args[0], l.entity_out) && inc(args[1], l.entity_in) && inc(args[2], l.creator));
      if (/l\.entity_creator AS creator, (l\.num, )?l\.value FROM mench\.active_links/.test(sql)) return links.filter(l => (l.value !== null || COINS[l.entity_in]) && (l.num === null || l.entity_in === F.CalendarBlocks || l.entity_in > 350) && inc(args[0], l.entity_out) && inc(args[1], l.entity_in) && inc(args[2], l.creator)).reverse();
      return [];
    };
    // two listings of one home, each blocked while the other is booked; a house of two rooms; one that is turned off; and one of a connection somebody else runs
    put('Listings', 101, 'pFam', { Nickname: 'Home, family', Active: 'yes', Currency: 'CAD', blocks: [['owner', '2026-12-24', '2027-01-02', 'r1']] }, [411]);
    put('Listings', 102, 'pPar', { Nickname: 'Home, party', Active: 'yes', Listed: 'no', Currency: 'CAD', blocks: [['limit', '', '2026-11-30'], ['linked', '2026-12-24', '2027-01-02', 'r1', 'pFam'], ['linked', '2027-01-04', '2027-01-05', '', 'pFam'], ['hand', '2026-12-28', '2026-12-29', '', '', 'Painters in'], ['closed', '2027-01-10']] }, [411, 412]);
    put('Listings', 103, 'pHouse', { Nickname: 'House', Active: 'yes', Currency: 'CAD', Street: '1 Main Street' }, [431]); put('Listings', 104, 'pRoom', { Nickname: 'Room 1', Active: 'yes', Currency: 'CAD' }, [432, 103]);
    put('Listings', 105, 'pOff', { Nickname: 'Turned off', Active: 'no', Currency: 'CAD' }); put('Listings', 106, 'pTheirs', { Nickname: 'Theirs', Active: 'yes' }, [], 13);
    const stay = (id, pms, a, z, pay, on, status = 421, by = 11) => put('Reservations', id, pms, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z, Currency: 'CAD', ...(pay === null ? {} : { OwnerRevenue: pay }) }, [...on, status], by);
    stay(201, 'r1', '2026-12-24', '2027-01-03', '900.5', [101]); stay(202, 'r2', '2026-12-05', '2026-12-07', '200', [103, 104]); stay(203, 'r3', '2026-12-31', '2027-02-02', null, [103]); stay(204, 'r4', '2026-12-06', '2026-12-09', '300', [101], 422); stay(205, 'r5', '2026-12-06', '2026-12-09', '300', [106], 421, 13);
    for (const id of [101, 102, 103, 105, 106]) link(GENIE, id, { creator: 1 });
    // the home listed twice is mapped, and somebody who reads another connection alone says so of one more; its price and its calendar are linked where they are kept, the price said once more by a
    // connection that is no longer there; a house closes with its room, one that is turned off with another space's; and a value that is none of these ties nothing
    link(101, 102, { value: '@' + SAME, creator: 1 }); link(105, 101, { value: '@' + SAME, creator: 66 }); link(101, 102, { value: '@' + PRICE }); link(101, 102, { value: '@' + PRICE, creator: 12 });
    link(102, 101, { value: '@' + CALENDAR }); link(101, 102, { value: '@' + CALENDAR }); link(103, 104, { value: '@' + CALENDAR }); link(106, 105, { value: '@' + CALENDAR, creator: 1 }); link(101, 105, { value: 'the same', creator: 1 });
    more({ put, link, links, genie: id => link(GENIE, id, { creator: 1 }) });
    const engine = { ids: async () => ({ ready: true, kind: new Map(Object.entries({ ...KIND, GuestReviews: 6, ListingCustomFields: 342 })), field: new Map(Object.entries({ ...F, ...fields, ReviewRating: 331, ReviewedAt: 332, ReviewPublishedAt: 333, RatingCleanliness: 334, RatingValue: 335 })), choice: new Map(Object.entries(C)), lists: await coins, several: new Map(Object.entries(F).filter(([k]) => k.startsWith('Block') || k === 'CalendarBlocks').map(([, id]) => [id, { names: 0, find: () => 0, name: () => '' }])) }) };
    const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: writes(sql, args, c => { wrote.push(c); return 9000 + wrote.length; }) || await q(sql, args || []) }), release() {} }) };
    return Object.assign(require('./3900176')({ q, pool, engine, cleaned, tasks, licensing, mates: async (m, near) => (near.has(50) ? team : []).map(({ by, ...x }) => x), won: async m => (m.id === 1 ? won : []), tied: async m => new Map(m.id === 1 ? tied : []), readable: async m => [{ id: 11, handle: 'Mine', name: 'Mine', spaces: [50], app: { name: 'Guesty' }, kin: [12] }, { id: 13, handle: 'Theirs', name: 'Theirs', spaces: [51] }].filter(c => m.id !== 66 || c.id === 13), Say: class extends Error {}, Refuse: class extends Error {} }), { engine });
  }
  await test('Multi Calendar draws the nights a listing is blocked: which reservation of a linked listing blocks them, and never its own twice', async () => {
    const r = await store().reservations(ME, { view: 'calendar', status: 'booked', every: true, from: '2026-12-20', days: '30' }), lane = t => r.lanes.find(l => l.t === t);
    assert.deepStrictEqual(lane('Home, family').bars.map(b => [b.in, b.out]), [['2026-12-24', '2027-01-03']]); assert.deepStrictEqual(lane('Home, family').blocks, [], 'its own booking is its bar');
    const [linked, over, hand, closed, ...more] = lane('Home, party').blocks; assert.deepStrictEqual(more, [], 'one that ended before these days is not among them');
    assert.deepStrictEqual([linked.why, linked.a, linked.z, linked.of, linked.guest, linked.in, linked.out], ['linked', '2026-12-24', '2027-01-02', 'Home, family', 'Guest 201', '2026-12-24', '2027-01-03']); assert.ok(linked.stay && linked.oh);
    assert.deepStrictEqual([over.why, over.of, over.stay], ['linked', 'Home, family', undefined], 'one a rule carried over from a block set by hand says the listing it was set on');
    assert.deepStrictEqual([hand.why, hand.note, hand.of], ['hand', 'Painters in', undefined]); assert.deepStrictEqual([closed.a, closed.z], ['2027-01-10', '']);
  });
  await test('each row of it says how it stands with its PMS and its tags, and a listing turned off there is given only where all are asked for', async () => {
    const p = store(), all = await p.reservations(ME, { view: 'calendar', every: true, from: '2026-12-20', days: '14' }), row = t => all.lanes.find(l => l.t === t);
    assert.deepStrictEqual(all.lanes.map(l => l.t), ['Home, family', 'Home, party', 'House', 'Room 1', 'Theirs', 'Turned off']); assert.deepStrictEqual([row('Turned off').inactive, row('Home, party').unlisted, row('House').inactive], [true, true, undefined]);
    assert.deepStrictEqual(all.tags, [{ id: 412, name: 'Sea view' }, { id: 411, name: 'Zone: VA' }]); assert.deepStrictEqual(row('Home, party').tags, [411, 412]);
    assert.ok(!(await p.reservations(ME, { view: 'calendar', from: '2026-12-20', days: '14' })).lanes.some(l => l.t === 'Turned off'));
  });
  await test('whom a member won stands in the tab of what they became, with the lead they were: not where a connection or a space has them already', async () => {
    const win = (id, kind, name, more = {}) => ({ id, handle: 'S0000000000000' + (id - 900), name, kind, cover: 'far fa-user', where: '', lead: 'Lead' + id, spaces: ['Owners'], places: [], runners: [1], runs: true, ...more });
    const won = [win(911, 'HomeOwners', 'Ana Diaz', { email: 'ana@x.co', phone: '+1 604 555 0188', where: 'Oslo' }), win(912, 'HomeOwners', 'B. Cho', { phone: '+1 604 555 0155' }), win(913, 'Guests', 'Gus Orr', { email: 'gus@x.co' }), win(914, 'TeamUsers', 'Finn'), win(905, 'TeamUsers', 'Finn Orr')], wrote = [];
    const p = store(({ put, link }) => { put('HomeOwners', 721, 'o1', { FullName: 'Bo Cho', Phone: '604-555-0155' }); link(721, 101); put('Guests', 821, 'g1', { FullName: 'Gus O', Email: 'gus@x.co' }); link(501, 911, { creator: 1 }); }, { won, wrote, team: [{ id: 905, handle: 'Finn', name: 'Finn Orr', cover: '', spaces: ['Cleaning'], places: [], runs: true, runners: [1], by: [] }] });
    const see = async (kind, views = kind + ':all', me = ME, query = {}) => { const r = await p.people(me, { kind, views, ...query }); return [r.rows.map(x => [x.name, x.sub, x.g, !!x.own]), r.kinds.find(k => k.kind === kind).n, r.bulk]; };
    assert.deepStrictEqual(await see('HomeOwners'), [[['Ana Diaz', 'ana@x.co · +1 604 555 0188', 'on', true], ['Bo Cho', '604-555-0155', 'off', false]], 2, { on: 1, off: 1 }], 'the one their PMS has too stands there once, as the PMS has them');
    assert.deepStrictEqual((await see('TeamUsers'))[0].map(x => x[0]), ['Finn', 'Finn Orr'], 'who has an account stands there as a teammate'); assert.deepStrictEqual((await see('HomeOwners', undefined, { id: 2 }))[0].length, 1, 'whoever does not read the lead is not told');
    assert.deepStrictEqual((await see('HomeOwners', undefined, ME, { q: '555 0188' }))[0].map(x => x[0]), ['Ana Diaz']);
    const r = await p.person(ME, 'S000000000000011'); assert.deepStrictEqual([r.person.lead, r.person.k, r.person.g, r.account], ['Lead911', 'HomeOwners', 'on', undefined]);
    assert.strictEqual((await p.setPeopleGenie({ id: 1 }, ME, { on: false, confirmed: true, people: ['S000000000000011'] })).changed, 1); await assert.rejects(p.setPeopleGenie({ id: 1 }, ME, { on: true, people: ['S000000000000013'] }), /None of those/, 'a guest is never switched');
  });
  await test('landlords and license holders have a tab each, whom no connection brings in: each with how many homes are theirs, and nothing of Genie to switch', async () => {
    const is = (id, kind, name, homes) => ({ id, handle: 'S0000000000000' + (id - 900), name, kind, cover: '', where: '', email: name.split(' ')[0].toLowerCase() + '@x.co', homes, lead: 'Lead' + id, spaces: ['Owners'], places: [], runners: [1], runs: true });
    const p = store(undefined, { won: [is(921, 'Landlords', 'Lou Land', [101, 103]), is(922, 'LicenseHolders', 'Lia Hold', []), is(923, '77', 'Somebody placed there', [])], tied: [[101, [{ lead: 'Lead921', name: 'Lou Land', kind: 'Landlords', email: 'lou@x.co' }]]] });
    const r = await p.people(ME, { kind: 'Landlords', views: '' }); assert.deepStrictEqual(r.rows.map(x => [x.name, x.sub, x.ls, x.g, x.k]), [['Lou Land', 'lou@x.co', 2, 'away', 'Landlords']]); assert.deepStrictEqual(r.kinds.map(k => [k.kind, k.n]), [['Guests', 0], ['TeamUsers', 0], ['HomeOwners', 0], ['Landlords', 1], ['LicenseHolders', 1]], 'a kind that has no tab is counted in none');
    assert.deepStrictEqual((await p.people({ id: 2 }, { kind: 'Landlords', views: '' })).rows, [], 'and whoever does not read them is not told');
    assert.deepStrictEqual((await p.listing(ME, 'S' + '101'.padStart(14, '0'))).people, [{ lead: 'Lead921', name: 'Lou Land', kind: 'Landlords' }], 'the window of a home names them, with no way to reach them'); assert.strictEqual((await p.listing(ME, 'S' + '102'.padStart(14, '0'))).people, undefined);
  });
  await test('whoever holds a license is the one the PMS names, else whom somebody tied to the home; and the ones the PMS names can be brought in', async () => {
    const LIC = { LicenseNumber: 601, BookingLicenseHolder: 602 }, home = ({ put, link, genie }, id, name, number, holder = '') => { put('Listings', id, 'l' + id, { Nickname: name, Active: 'yes', Listed: 'yes' }); genie(id); link(LIC.LicenseNumber, id, { value: number }); if (holder) link(LIC.BookingLicenseHolder, id, { value: holder }); }, ties = (...of) => of.map(([id, name]) => [id, [{ lead: 'L' + id, name, kind: 'LicenseHolders', email: 'x@x.co' }]]);
    const p = store(x => { x.put('HomeOwners', 721, 'o1', { FullName: 'Bo Cho', Email: 'bo@x.co' }); home(x, 131, 'One', '25-1', 'Cho Bo'); home(x, 132, 'Two', '25-2'); home(x, 133, 'Three', '25-3', 'Nobody Known'); home(x, 134, 'Four', '25-4', 'Ida Kept'); home(x, 135, 'Five', '25-5', 'Bo Cho'); }, { tied: ties([131, 'Somebody Else'], [132, 'Lia Hold'], [133, 'Lia Hold'], [134, 'kept ida']), fields: LIC, licensing: { conns: async () => [{ id: 11, handle: 'Mine', name: 'Mine', pms: 'Guesty', perm: 'read', keys: [] }] } });
    const r = await p.licenses(ME), who = Object.fromEntries(r.rows.map(x => [x.t, x.license && x.license.holder && [x.license.holder.name, x.license.holder.kind]]));
    assert.deepStrictEqual(who, { One: ['Bo Cho', 'HomeOwners'], Two: ['Lia Hold', 'LicenseHolders'], Three: ['Nobody Known', ''], Four: ['kept ida', 'LicenseHolders'], Five: ['Bo Cho', 'HomeOwners'] }, 'whom the PMS names goes first');
    assert.deepStrictEqual((await p.heldBy(ME)).map(x => [x.values.name, x.values.email, x.homes.length]), [['Bo Cho', 'bo@x.co', 2], ['Nobody Known', '', 1]], 'and nobody who is tied to a home already is offered again');
  });
  await test('the multi-units Genie is on for are given with their units, the reservations that wait on each for a unit, and whether its PMS says it is exempt from a license', async () => {
    const LIC = { LicenseNumber: 601, BookingLicenseExempt: 612 }, reads = { conns: async () => [{ id: 11, handle: 'Mine', name: 'Mine', pms: 'Guesty', perm: 'read', keys: [] }] };
    const homes = ({ put, link, genie }) => { const home = (id, name, more = {}, under = []) => put('Listings', id, 'l' + id, { Nickname: name, Active: 'yes', Listed: 'yes', ...more }, under), stay = (id, a, z, on, status = 421) => put('Reservations', id, 'r' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z }, [...on, status]);
      home(140, 'Tower', {}, [431]); genie(140); home(142, 'Tower 10', {}, [432, 140]); home(141, 'Tower 2', {}, [432, 140]); home(143, 'Tower 3', { Active: 'no' }, [432, 140]); link(LIC.BookingLicenseExempt, 140, { value: 'Time share properties' });
      home(150, 'Block', {}, [431]); genie(150); home(151, 'Block 1', {}, [432, 150]); link(LIC.BookingLicenseExempt, 151, { value: 'Time share properties' }); link(LIC.LicenseNumber, 150, { value: '25-9' });
      home(160, 'Lone', {}, []); genie(160); link(LIC.BookingLicenseExempt, 160, { value: 'Time share properties' }); home(170, 'Not ours to run', {}, [431]); home(171, 'Room', {}, [432, 170]);
      stay(260, '2031-03-01', '2031-03-04', [140]); stay(261, '2031-03-02', '2031-03-05', [140, 141]); stay(262, '2031-04-01', '2031-04-03', [140], 422); stay(263, '2031-02-01', '2031-02-02', [140]); stay(264, '2020-01-01', '2020-01-03', [140]);
      link(141, 171, { value: '@602' }); link(160, 142, { value: '@600', creator: 1 }); link(141, 143, { value: '@602' }); link(141, 151, { value: 'the same', creator: 1 }); };      // (602: a rule keeps their calendars in step; 600: a member says they are one home)
    const p = store(homes, { fields: LIC, licensing: reads }), r = await p.multis(ME, { also: [141, 171, 104, 999] });
    assert.deepStrictEqual(r.rows.map(x => [x.t, x.exempt, x.units.map(u => [u.t, u.active]), x.parked.map(b => [b.id, b.in, b.out])]), [['Tower', true, [['Tower 2', true], ['Tower 3', false], ['Tower 10', true]], [[263, '2031-02-01', '2031-02-02'], [260, '2031-03-01', '2031-03-04']]], ['Block', false, [['Block 1', true]], []]],
      'one that has no unit is none, nor is one Genie is not on for; a number goes before what a unit says of an exemption; a reservation that has a unit, was cancelled or is over does not wait');
    assert.deepStrictEqual([...r.units].map(([id, u]) => [id, u.t, u.multi, u.active, /^\d{4}-\d{2}-\d{2}$/.test(u.day)]), [[141, 'Tower 2', 140, true, true], [171, 'Room', 170, true, true], [104, 'Room 1', 103, true, true]]); assert.deepStrictEqual(r.of([260, 261, 203, 999]), [140]);
    assert.ok(r.rows.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.day) && x.keepers.includes(11)));
    assert.deepStrictEqual([r.rows[0].units.map(u => u.tied), r.units.get(171).tied, r.rows[1].units[0].tied], [[[171], [141], [160]], [141], []], 'each unit says which listings it shares its nights with, whichever of the two the tie begins at: none that takes no reservations (Tower 3 does not, so Tower 2 does not name it), and no tie of another kind');
    assert.deepStrictEqual((await store(homes, { fields: LIC }).multis(ME)).rows.map(x => [x.t, x.exempt]), [['Tower', null], ['Block', null]], 'where no connection reads licenses, nothing is known of them');
  });
  await test('a teammate with an account stands among the Users: once, where the PMS has them too, and on a line of their own where it does not, with Genie on or off like anybody', async () => {
    const mate = (id, handle, name, by, more = {}) => ({ id, handle, name, cover: 'far fa-deer', spaces: ['Cleaning'], places: [{ id: 50, handle: 'CleanEast', name: 'Cleaning', role: 'member' }], runs: true, runners: [1], by, ...more }), folk = [mate(901, 'Ana', 'Ana Reyes', [[3288, 'ana@example.com']]), mate(902, 'Bo', 'Bo Lind', [[4783, '+16045550102']]), mate(903, 'Cy', 'Cy  Marsh'), mate(904, 'Dana', 'Dana Fox', [[3288, 'dana@example.com']]), mate(905, 'Finn', 'Finn Orr')];
    const world = (team, more = () => {}, wrote = []) => store(({ put, link, links }) => { put('TeamUsers', 701, 'u1', { FullName: 'A. Reyes', Email: 'Ana@Example.com' }); put('TeamUsers', 702, 'u2', { FullName: 'Bo L', Phone: '604 555 0102' }); put('TeamUsers', 703, 'u3', { FullName: 'Marsh Cy' }); put('TeamUsers', 704, 'u4', { FullName: 'Eve Noor', Email: 'eve@example.com' });
      link(501, 701, { creator: 1 }); link(501, 904, { creator: 1 }); link(501, 905, { creator: 77 }); more(link, links); }, { team, wrote });
    const see = async (p, query) => { const r = await p.people(ME, { kind: 'TeamUsers', views: 'TeamUsers:all', ...query }); return { rows: r.rows.map(x => [x.name, x.sub.split(' · ')[0], x.g, !!x.own]), n: r.kinds.find(k => k.kind === 'TeamUsers').n, genie: r.genie, bulk: r.bulk, view: r.view }; };
    const p = world(folk), all = await see(p, {}); assert.deepStrictEqual(all.rows, [['Ana Reyes', '@Ana', 'on', false], ['Bo Lind', '@Bo', 'off', false], ['Cy  Marsh', '@Cy', 'off', false], ['Dana Fox', '@Dana', 'on', true], ['Eve Noor', 'eve@example.com', 'off', false], ['Finn Orr', '@Finn', 'off', true]], 'a link of somebody who runs none of their spaces turns nobody on');
    assert.deepStrictEqual([all.n, all.genie, all.bulk], [6, { on: 2, off: 4 }, { on: 4, off: 2 }]); assert.deepStrictEqual((await see(p, { views: '' })).rows.map(x => x[0]), ['Ana Reyes', 'Dana Fox'], 'the tab opens on the ones Genie is on for'); assert.deepStrictEqual((await see(p, { views: 'TeamUsers:off' })).rows.map(x => x[0]), ['Bo Lind', 'Cy  Marsh', 'Eve Noor', 'Finn Orr']);
    assert.deepStrictEqual((await see(p, { q: 'dana' })).rows.map(x => x[0]), ['Dana Fox']); assert.deepStrictEqual((await see(p, { q: 'cleaning' })).rows.map(x => x[0]), ['Dana Fox', 'Finn Orr']); assert.deepStrictEqual((await see(p, { q: 'dana@example.com' })).rows, [], 'what somebody signs in with is not told to whoever may not read it'); assert.strictEqual((await see(p, { source: 'Mine' })).rows.length, 4, 'no connection brought them in');
    assert.strictEqual((await p.people(ME, { kind: 'Guests', views: '' })).kinds.find(k => k.kind === 'TeamUsers').n, 2);
    // whoever may read private values is shown how they log in, and finds them by it
    const READS = { id: 1, powers: ['mayreadprivatevalues'] }, told = async (me, x, query = {}) => (await x.people(me, { kind: 'TeamUsers', views: 'TeamUsers:all', ...query })).rows.filter(r => r.own).map(r => r.sub), both = world([{ ...folk[3], by: [[3288, 'dana@example.com'], [4783, '+16045550199']] }, folk[4]]);
    assert.deepStrictEqual(await told(READS, both), ['@Dana · dana@example.com · +1 604 555 0199', '@Finn']); assert.deepStrictEqual(await told(READS, both, { q: '0199' }), ['@Dana · dana@example.com · +1 604 555 0199']);
    for (const me of [ME, { ...READS, viaKey: true }]) assert.deepStrictEqual(await told(me, both), ['@Dana', '@Finn']);
    // switched like anybody, by whoever runs a space they are in
    const wrote = [], w = world(folk, undefined, wrote), turn = (x, body) => x.setPeopleGenie({ id: 1 }, ME, body);
    assert.strictEqual((await turn(w, { on: true, people: ['@Finn'] })).changed, 1); assert.deepStrictEqual(wrote.splice(0).map(x => [Number(x.type), Number(x.entity_in), Number(x.entity_out)]), [[4230, 501, 905]]);
    assert.strictEqual((await turn(w, { on: false, confirmed: true, people: ['Dana'] })).changed, 1); assert.strictEqual(wrote.splice(0).length, 1); assert.strictEqual((await turn(w, { on: true, filter: { kind: 'TeamUsers', views: 'TeamUsers:all' } })).changed, 4); assert.strictEqual(wrote.splice(0).length, 4);
    await assert.rejects(turn(world([{ ...folk[4], runs: false }], undefined, wrote), { on: true, people: ['Finn'] }), /Only whoever runs/); assert.strictEqual(wrote.length, 0);
  });
  await test('a teammate is shown whole: what they log in with, to whoever may read it alone, the homes their space cleans, and in their window their spaces, those homes and the tasks given to their account', async () => {
    const at = (handle, role = 'member') => ({ id: 50, handle, name: handle, role }), mate = (id, handle, name, by, ...places) => ({ id, handle, name, cover: 'far fa-deer', spaces: places.map(x => x.name), places, runs: true, runners: [1], by });
    const folk = [mate(901, 'Ana', 'Ana Reyes', [[3288, 'ana@example.com']], at('CleanEast')), mate(904, 'Dana', 'Dana Fox', [[3288, 'new@example.com'], [3288, 'old@example.com'], [4783, '+16045550177', 1]], at('CleanEast'), at('Office')), mate(905, 'Finn', 'Finn Orr', [], at('CleanEast', 'admin'))], asked = [];
    const p = store(({ put, link }) => { put('TeamUsers', 701, 'u1', { FullName: 'A. Reyes', Email: 'ana@example.com' }); link(501, 904, { creator: 1 }); link(701, 102);      // (her PMS ties her to one home itself)
      for (const [id, says, by = 11] of [[101, '@CleanEast'], [102, '@CleanWest'], [103, '@cleaneast'], [105, 'CleanEast'], [106, '@CleanEast', 13]]) link(340, id, { value: says, creator: by }); }, { team: folk, tasks: { naming: async (me, ids) => { asked.push(ids); return ids.includes(904) ? [{ hashtag: 'T1', title: 'Clean it', state: 'Pending' }] : []; } } });
    const all = { ...ME, powers: ['mayreadprivatevalues'] }, line = async (me, q = 'dana') => { const r = await p.people(me, { kind: 'TeamUsers', views: 'TeamUsers:all', q }); return r.rows.map(x => [x.sub, x.ls]); };
    assert.deepStrictEqual(await line(all), [['@Dana · new@example.com · +1 604 555 0177', 4]], 'the newest email; the home, the room and not its house, and those of every connection they read');
    assert.deepStrictEqual(await line(ME), [['@Dana · +1 604 555 0177', 4]], 'whoever wrote a number down reads it, and not the email somebody else wrote'); assert.deepStrictEqual(await line({ id: 904 }), [['@Dana · new@example.com · +1 604 555 0177', 4]], 'and so do they themselves');
    for (const other of [{ id: 2 }, { ...all, viaKey: 'k' }, { ...all, viaLoop: true }, { ...all, admin: true, viaLoop: true }]) assert.deepStrictEqual(await line(other), [['@Dana', 4]], JSON.stringify(other)); assert.deepStrictEqual(await line(all, 'finn'), [['@Finn', 0]], 'whoever runs the space cleans none of its homes');
    for (const q of ['new@example.com', '6045550177', '(604)']) assert.strictEqual((await line(all, q)).length, q === '(604)' ? 0 : 1, q); assert.strictEqual((await line({ id: 2 }, 'new@example.com')).length, 0); assert.deepStrictEqual((await line(all, 'reyes')).map(x => x[1]), [5], 'one the PMS brought in too: the homes it ties them to, and those they clean');
    const d = await p.person(all, 'dana'); assert.deepStrictEqual([d.person.h, d.person.k, d.person.own, d.person.g, d.person.gby.name], ['Dana', 'TeamUsers', true, 'on', 'Ana']); assert.deepStrictEqual(d.account, { h: 'Dana', email: 'new@example.com', phone: '+1 604 555 0177', places: [{ h: 'CleanEast', name: 'CleanEast', role: 'member' }, { h: 'Office', name: 'Office', role: 'member' }] });
    assert.deepStrictEqual(d.listings.map(x => [x.t, x.how]), [['Home, family', 'cleans'], ['Room 1', 'cleans'], ['Theirs', 'cleans'], ['Turned off', 'cleans']]); assert.deepStrictEqual([d.tasks.map(t => t.hashtag), d.stays, d.fields], [['T1'], [], []]);
    const a = await p.person(ME, 'S' + String(701).padStart(14, '0')); assert.deepStrictEqual([a.person.own, a.account.h, a.account.email], [undefined, 'Ana', undefined]); assert.deepStrictEqual(a.listings.map(x => x.how), ['owns', 'cleans', 'cleans', 'cleans', 'cleans']); assert.deepStrictEqual(asked, [[904], [701, 901]], 'the tasks given to either');
    await assert.rejects(p.person(all, 'nobody'), /not someone your/);
    // a listing whose field names who cleans it, after the space, is theirs alone, whether they are placed in the space or run it
    const named = store(({ put, link }) => { put('TeamUsers', 701, 'u1', { FullName: 'A. Reyes', Email: 'ana@example.com' }); for (const [id, says] of [[101, '@CleanEast @Finn'], [103, '@CleanEast']]) link(340, id, { value: says }); }, { team: folk }), homes = async who => (await named.person(all, who)).listings.map(x => x.t);
    assert.deepStrictEqual([await homes('finn'), await homes('dana')], [['Home, family'], ['Room 1']]);
    const says = async how => Object.fromEntries((await named.genieChoices(ME, null, how)).rows.map(r => [r.t, r.team])); assert.strictEqual((await says({})).House, undefined, 'said only where it is asked for');
    assert.deepStrictEqual(await says({ teams: true }), { 'Home, family': ['cleaneast', 'finn'], 'Home, party': [], House: ['cleaneast'], 'Room 1': ['cleaneast'], 'Turned off': [], Theirs: [] }, 'whom each listing names, a room what its house does where it names nobody itself');
  });
  await test('how a guest is reached and what their stay came to is told to whoever made the connection or runs its space, and to whoever is in it and was given that; anybody else who reads it reads the rest', async () => {
    const h = id => 'S' + String(id).padStart(14, '0'), p = store(({ put }) => { put('Guests', 701, 'g1', { FullName: 'Rosa Reed', Email: 'rosa@mail.test', Phone: '+16045550123' }); put('Guests', 702, 'g2', { Email: 'nameless@mail.test' }); put('TeamUsers', 703, 't1', { FullName: 'Tom', Email: 'tom@team.test' });
      put('Reservations', 302, 'm302', { GuestName: 'Rosa Reed', CheckInDate: '2026-12-20', CheckOutDate: '2099-12-29', Currency: 'CAD', Subtotal: 1470.33, TotalTaxes: 272.01, CleaningFare: 89 }, [101, 701, 421]); put('Reservations', 303, 'm303', { CheckInDate: '2026-12-20', CheckOutDate: '2099-12-29', Currency: 'CAD' }, [102, 702, 421]); });
    const reads = { id: 2 }, reach = { id: 2, powers: ['mayreadcontacts'] }, paid = { id: 2, powers: ['mayreadmoney'] }, keyed = { ...reach, powers: ['mayreadcontacts', 'mayreadmoney'], viaKey: 'k' }, all = { id: 2, powers: ['mayreadprivatevalues'] };
    const people = async (me, q = '') => (await p.people(me, { kind: 'Guests', views: '', q })).rows.map(x => [x.name, x.sub]);
    for (const me of [ME, reach, all]) assert.deepStrictEqual(await people(me, 'rosa'), [['Rosa Reed', 'rosa@mail.test · +16045550123']]); for (const me of [reads, paid, keyed]) assert.deepStrictEqual(await people(me, 'rosa'), [['Rosa Reed', '']]);
    assert.deepStrictEqual([await people(reads, '6045550123'), await people(reads, 'nameless'), (await people(reach, '6045550123')).length, (await people(reach, 'nameless')).length], [[], [], 1, 1], 'nor is anybody found by what they are not told');
    assert.deepStrictEqual((await p.people(reads, { kind: 'TeamUsers', views: 'TeamUsers:all' })).rows.map(x => x.sub), ['tom@team.test'], 'somebody of the team is reached by everybody who reads them'); assert.ok(!(await people(reads)).some(([name]) => /nameless/.test(name)), 'and an address is no name');
    const stay = async me => { const r = await p.reservations(me, { status: 'all' }), b = r.rows.find(x => x.h === h(302)), one = await p.reservation(me, h(302)), his = (await p.person(me, h(701))).stays[0]; return [r.money, Math.round(r.sums.CAD.total), b.in, b.total && Math.round(b.total), one.booking.total && Math.round(one.booking.total), his.total && Math.round(his.total)]; };
    for (const me of [ME, paid, all]) assert.deepStrictEqual(await stay(me), [true, 1742, '2026-12-20', 1742, 1742, 1742]); for (const me of [reads, reach, keyed]) assert.deepStrictEqual(await stay(me), [false, 0, '2026-12-20', null, null, null]);
    assert.deepStrictEqual([(await p.reservations(reads, { status: 'all', min: '1' })).total, (await p.reservations(paid, { status: 'all', min: '1' })).total], [0, 1], 'and no price is found out by narrowing the list');
    // the same for whoever shows a value of them somewhere else: the page of an entity, a search, what an AI model is told
    const F = (await p.engine.ids()).field, told = async me => { const v = await p.valuesOf(me); return [v.keepers, v.told(F.get('Phone'), 11, 701), v.told(F.get('Subtotal'), 11, 302), v.told(F.get('FullName'), 11, 701), v.told(F.get('Phone'), 99, 701), v.far]; };
    assert.deepStrictEqual(await told(reads), [[11, 12, 13], false, false, true, true, [11, 12, 13]]); assert.deepStrictEqual(await told(paid), [[11, 12, 13], false, true, true, true, [11, 12, 13]]); assert.deepStrictEqual(await told(reach), [[11, 12, 13], true, false, true, true, [13]], 'of the other connection nothing: they are in no space it is shared with'); assert.deepStrictEqual(await told(all), [[11, 12, 13], true, true, true, true, []]);
    assert.match((await p.valuesOf(reads)).sql('l'), /AND NOT \(l\.entity_in = ANY\('\{[\d,]+\}'::bigint\[\]\) AND l\.entity_creator = ANY/); assert.strictEqual((await p.valuesOf(all)).sql('l'), '');
  });
  await test('whoever has an account shows with the picture and the name of their own entity, which a photo or an emoji given to it changes at once, and is found by the name their PMS has too', async () => {
    const mate = (id, handle, name, cover) => ({ id, handle, name, cover, spaces: ['Cleaning'], places: [{ id: 50, handle: 'CleanEast', name: 'Cleaning', role: 'member' }], runs: true, runners: [1], by: [[3288, handle + '@x.co']] }), at = n => 'https://pms.test/' + n + '.jpg';
    const team = [mate(901, 'Ana', 'Ana', '@Image1ab'), mate(902, 'Bo', 'Bo Lind', 'far fa-deer'), mate(903, 'Cy', 'Cy', '🧞'), mate(904, 'Dee', 'Dee', 'far fa-cat'), mate(905, 'Eli', 'Eli', '')];
    const p = store(({ put }) => { for (const [id, pms, name, Email, photo] of [[701, 'u1', 'Ana Reyes', 'ana@x.co', 1], [702, 'u2', 'Bo\u202a Lind', 'bo@x.co', 1], [703, 'u3', 'Cy', 'cy@x.co', 1], [704, 'u4', 'Dee', 'dee@x.co'], [705, 'u5', 'Eli', 'eli@x.co'], [706, 'u6', 'Fay', 'fay@x.co', 1], [707, 'u7', 'Gil', 'gil@x.co', 1], [708, 'u8', 'Hal', 'hal@x.co']]) put('TeamUsers', id, pms, { FullName: name, Email, ...(photo ? { Picture: at(id) } : {}) }); },
      { team, worn: { 701: '👥', 705: 'https://x.test/eli.png', 706: '👥', 707: '@Image2cd', 708: '👥' } });
    const all = await p.people(ME, { kind: 'TeamUsers', views: 'TeamUsers:all' }); assert.deepStrictEqual(all.rows.map(x => [x.name, x.at, x.cover]), [['Ana', 'Ana', '@Image1ab'], ['Bo Lind', 'Bo', at(702)], ['Cy', 'Cy', '🧞'], ['Dee', 'Dee', 'far fa-cat'], ['Eli', 'Eli', 'https://x.test/eli.png'], ['Fay', undefined, at(706)], ['Gil', undefined, '@Image2cd'], ['Hal', undefined, '']],
      'the icon an account begins with gives way to a photo their PMS has; of what a PMS brought in a photo it was given on Mench counts, and not the picture all of its kind have');
    assert.deepStrictEqual([all.rows[0].sub, all.rows[0].aka, all.rows[1].sub, all.rows[1].aka], ['@Ana · Ana Reyes · ana@x.co', 'Ana Reyes', '@Bo · bo@x.co', undefined], 'their PMS\'s name for them stands beside it where it is another, and not where only a mark nobody sees is');
    for (const q of ['reyes', 'ana']) assert.deepStrictEqual((await p.people(ME, { kind: 'TeamUsers', views: 'TeamUsers:all', q })).rows.map(x => x.name), ['Ana']);
    const one = async id => { const { person: x, account: a } = await p.person(ME, 'S' + String(id).padStart(14, '0')); return [x.name, x.cover, a && a.h]; }; assert.deepStrictEqual([await one(701), await one(702), await one(707)], [['Ana', '@Image1ab', 'Ana'], ['Bo Lind', at(702), 'Bo'], ['Gil', '@Image2cd', undefined]], 'and so in their window');
  });
  await test('a list that was lengthened is read again as long as it is, ten pages at the most', async () => {
    const p = store(({ put }) => { for (let i = 0; i < 700; i++) put('TeamUsers', 7000 + i, 'm' + i, { FullName: 'P' + String(i).padStart(3, '0') }); }), see = async query => { const r = await p.people(ME, { kind: 'TeamUsers', views: 'TeamUsers:all', ...query }); return [r.rows.length, r.rows[0].name, r.more]; };
    assert.deepStrictEqual([await see({}), await see({ skip: 60 }), await see({ upto: 180 }), await see({ upto: 9999 }), await see({ upto: 7 }), await see({ skip: 660 })], [[60, 'P000', true], [60, 'P060', true], [180, 'P000', true], [600, 'P000', true], [60, 'P000', true], [40, 'P660', false]]);
  });
  await test('Users and Homeowners open on the ones Genie is on for where there are several, stay as they were left, and a guest follows the listing they booked', async () => {
    const world = (on, off = []) => store(({ put, link, links }) => { for (const id of [701, 702, 703]) put('TeamUsers', id, 'u' + id, {}); put('Guests', 801, 'g1', {}); put('Guests', 802, 'g2', {});
      link(801, 201); link(802, 204); link(802, 202); for (const id of on) link(501, id, { creator: 1 }); for (const l of off) links.splice(links.findIndex(x => x.entity_in === 500 && x.entity_out === l), 1); });
    const see = async (p, query) => { const r = await p.people(ME, query); return [r.view, r.rows.map(x => +x.h.slice(1)), r.kinds.find(k => k.kind === query.kind).n]; }, users = views => ({ kind: 'TeamUsers', views });
    const two = world([701, 702]); assert.deepStrictEqual(await see(two, users('')), ['on', [701, 702], 2]); assert.deepStrictEqual(await see(two, users('TeamUsers:all')), ['', [701, 702, 703], 3]); assert.deepStrictEqual(await see(two, users('TeamUsers:off')), ['off', [703], 1]);
    assert.deepStrictEqual(await see(two, { kind: 'TeamUsers' }), ['', [701, 702, 703], 3], 'an API that asks for all is given all'); assert.deepStrictEqual(await see(world([701]), users('')), ['', [701, 702, 703], 3], 'one alone does not hide the rest');
    assert.deepStrictEqual((await see(two, { kind: 'Guests', views: 'TeamUsers:off' }))[1], [801, 802]);
    const off = world([], [101]); assert.deepStrictEqual((await see(off, { kind: 'Guests', views: '' }))[1], [802], 'a listing turned off takes its guests with it, and not the ones of another');
    const g = async (p, id) => (await p.person(ME, 'S' + String(id).padStart(14, '0'))).person.g; assert.deepStrictEqual([await g(two, 801), await g(off, 801), await g(off, 802), await g(two, 703)], ['auto', 'away', 'auto', 'off']);
    assert.strictEqual((await off.genieFacts(ME, { reservation: 'S' + String(201).padStart(14, '0') })).listing.live, false, 'and Genie AI does not answer them');
    const stay = await store(({ put, link }) => { put('Guests', 801, 'g1', {}); link(801, 201); put('Listings', 108, 'pBay', { Nickname: 'VA2-Bay', Title: 'Bright suite by the bay', Picture: '/f/bay.jpg', Active: 'yes' }); put('Reservations', 207, 'b207', { CheckInDate: '2026-12-24', CheckOutDate: '2026-12-30' }, [108, 421]); link(801, 207); }).genieFacts(ME, { reservation: 'S' + String(207).padStart(14, '0') }); assert.deepStrictEqual([stay.listing.t, stay.listing.title, stay.listing.photo, stay.stay.who], ['VA2-Bay', 'Bright suite by the bay', '/f/bay.jpg', 801], 'and the page of a stay is told whose it is, and the home by the name guests know');
  });
  await test('Arbitrage is given the listings a member may change, and each confirmed stay by its check-in, on the room it is in before its house', async () => {
    const p = store(), got = await p.payouts(ME, [500], { from: '2026-12-01', to: '2026-12-31' }), by = id => got.listings.find(l => l.id === id);
    assert.deepStrictEqual(got.listings.map(l => l.t), ['Home, family', 'Home, party', 'House', 'Room 1', 'Turned off'], 'none of a connection of a space they do not run'); assert.deepStrictEqual([by(104).up, by(103).multi, by(103).up, by(103).street], [103, true, 0, '1 Main Street']);
    assert.deepStrictEqual(got.stays.map(s => [s.listing, s.in, s.paid]), [[101, '2026-12-24', 900.5], [104, '2026-12-05', 200], [103, '2026-12-31', null]], 'a cancelled one earns nothing'); assert.strictEqual((await p.payouts(ME, [500], { from: '2026-12-20', to: '2026-12-31' })).first.get(104), '2026-12-05', 'the first check-in of a listing, though it was before'); assert.deepStrictEqual(got.links.map(l => l.listing), [101, 102, 105], 'what stands on a multi-unit is not given: its units are rented, not the house');
    assert.strictEqual((await p.payouts({ id: 77 }, [500])).any, false, 'whoever only reads them runs nothing');
    const books = async id => { const P = await p.forBooking({ id }, 4000); return [11, 12, 13].map(c => P.manages(c)); }; assert.deepStrictEqual([await books(1), await books(77)], [[true, true, false], [false, false, false]], 'and books through none of them');
  });
  await test('the room around a stay: the nights nothing stands on in that home, whichever of its listings they stand on, and never what this very stay blocks itself', async () => {
    const on = k => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10), at = async more => { const m = await store(({ put, link }) => {
      const stay = (id, a, z, where, status = 421) => put('Reservations', id, 'm' + id, { CheckInDate: on(a), CheckOutDate: on(z), Subtotal: 300, TotalTaxes: 36, CleaningFare: 60, Nights: z - a }, [...where, status]);
      put('Listings', 110, 'pA', { Nickname: 'Loft, family', Active: 'yes', Currency: 'CAD', MinNights: '2', CheckInTime: '16:00', CheckOutTime: '11:00' }); put('Listings', 111, 'pB', { Nickname: 'Loft, party', Active: 'yes', blocks: [['linked', on(30), on(32), 'm301', 'pA'], ...(more.block ? [more.block(on)] : [])] }); link(110, 111, { value: '@600', creator: 1 });
      put('Listings', 120, 'pH', { Nickname: 'Hotel', Active: 'yes', MinNights: '3' }, [431]); put('Listings', 121, 'pU1', { Nickname: 'Unit 1', Active: 'yes', CheckInTime: '9:30' }, [432, 120]); put('Listings', 122, 'pU2', { Nickname: 'Unit 2', Active: 'yes' }, [432, 120]);
      stay(301, 30, 33, [110]); stay(302, 40, 42, [121, 120]); stay(303, 38, 45, [122, 120]); for (const [id, a, z, where, status] of more.stays || []) stay(id, a, z, where, status); }).room(ME, [301, 302, 999], { most: 5 }); return id => { const x = m.get(id); return x && [x.before, x.after, x.first, x.last]; }; };
    let r = await at({}); assert.deepStrictEqual([r(301), r(302), r(999)], [[5, 5, true, true], [5, 5, true, true], undefined], 'the twin is blocked by this very stay, and what stands on another unit of the building leaves this one free');
    r = await at({ stays: [[311, 27, 28, [111]], [312, 36, 37, [111]], [313, 42, 44, [120]], [314, 25, 30, [110], 422]] }); assert.deepStrictEqual([r(301), r(302)], [[2, 3, true, true], [5, 0, true, false]], 'a stay of the twin counts, one of the building that names no unit may be in this one, and one that was called off is none');
    r = await at({ block: d => ['hand', d(33), d(33), '', '', 'Painters in'] }); assert.deepStrictEqual(r(301), [5, 0, true, false]); r = await at({ block: d => ['closed', d(35)] }); assert.deepStrictEqual(r(301), [5, 2, true, true], 'a block with no end');
    const [x, u] = await store(({ put }) => { put('Listings', 120, 'pH', { Nickname: 'Hotel', Active: 'yes', MinNights: '9', CheckOutTime: '10:00' }, [431]); put('Listings', 121, 'pU1', { Nickname: 'Unit 1', Active: 'yes', CheckInTime: '9:30', Currency: 'usd' }, [432, 120]); put('Guests', 801, 'g1', {}); put('Reservations', 302, 'm302', { CheckInDate: on(0), CheckOutDate: on(2), Subtotal: 300, TotalTaxes: 36, CleaningFare: 60 }, [121, 120, 801, 421]); }).room(ME, [302], { most: 5 }).then(m => [m.get(302), m.size]);
    assert.deepStrictEqual([u, x.before, x.after, x.least, x.from, x.till, x.cur, x.cleaning, x.taxes, x.total, x.who, x.listing.t], [1, 0, 9, 9, '09:30', '10:00', 'USD', 60, 36, 336, 801, 'Unit 1'], 'what the unit does not say its building says, and as many nights are looked at as the listing takes at least'); assert.strictEqual((await store().room({ id: 66 }, [201])).size, 0, 'nor is anybody told of a stay they do not read');
  });
  await test('Access is given who arrives in the coming days, day by day, with which ways in say something for them, and never what they say', async () => {
    const real = Date.now; Date.now = () => Date.parse('2026-12-23T20:00:00Z');
    try {
      const p = store(({ put, link }) => {
        put('Guests', 801, 'g1', {}); for (const id of [201, 206]) link(801, id);      // the guest of the 24th stays on with a new reservation: they are inside already
        put('Reservations', 206, 'r6', { GuestName: 'Guest 206', CheckInDate: '2027-01-03', CheckOutDate: '2027-01-05' }, [101, 421]); put('Reservations', 207, 'r7', { GuestName: 'Guest 207', CheckInDate: '2026-12-26', CheckOutDate: '2026-12-27' }, [103, 104, 421]);
        put('Reservations', 208, 'r8', { GuestName: 'Guest 208', CheckInDate: '2026-12-26', CheckOutDate: '2026-12-29' }, [102, 422]); put('Reservations', 209, 'r9', { GuestName: 'Guest 209', CheckInDate: '2026-12-27', CheckOutDate: '2026-12-29' }, [105, 421]);
        link(900, 101, { value: 'the box beside the door' }); link(901, 103, { value: ' ' }); link(902, 103, { value: 'side door' }); link(901, 207, { value: '1' }); link(900, 104, { value: 'x', creator: 77 }); });
      const got = await p.arrivals(ME, { days: 11, ways: [900, 901, 902] });
      assert.deepStrictEqual(got.rows.map(x => [x.guest, x.in, x.nights, x.listing.t, x.given, x.ways]), [['Guest 201', '2026-12-24', 10, 'Home, family', true, [900]], ['Guest 207', '2026-12-26', 1, 'Room 1', true, [901, 902]], ['Guest 209', '2026-12-27', 2, 'Turned off', true, []], ['Guest 203', '2026-12-31', 33, 'House', false, [902]]],
        'a room has the ways of its house; one that was called off does not arrive; what a stranger wrote is no way in');
      assert.ok(!JSON.stringify(got).includes('side door')); assert.deepStrictEqual((await p.arrivals(ME, { days: 2, ways: [] })).rows.map(x => x.guest), ['Guest 201'], 'and no further than the days asked for');
    } finally { Date.now = real; }
  });
  await test('Financials adds up the very reservations that Reservations counts: confirmed, not over, of a listing Genie is on for, and for whoever may change that listing', async () => {
    const p = store(({ put, link }) => { put('Listings', 107, 'pOut', { Nickname: 'Not Genie', Active: 'yes', Currency: 'CAD' }); const more = (id, a, z, on, status, money = {}, by = 11) => put('Reservations', id, 'm' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z, ...money }, [on, status], by);
      more(301, '2026-12-20', '2026-12-28', 101, 421); more(302, '2026-12-20', '2026-12-29', 101, 421, { Subtotal: 1470.33, TotalTaxes: 272.01, CleaningFare: 89, OwnerRevenue: 1248.37 }); more(303, '2027-01-05', '2027-01-09', 101, 422); more(304, '2027-01-05', '2027-01-09', 107, 421); more(305, '2027-01-05', '2027-01-09', 106, 421, {}, 13); });
    const got = await p.ahead(ME, { day: '2026-12-28' }), count = who => p.counts(who, 'reservations', { day: '2026-12-28' }), codes = got.stays.map(s => s.guest).sort();
    assert.deepStrictEqual([codes, got.any, got.today], [['Guest 201', 'Guest 203', 'Guest 302'], true, '2026-12-28'], 'not one that leaves today, that was cancelled, or of a listing Genie is not on for, nor one of a space they do not run');
    assert.strictEqual(await count(ME), 4, 'which they read and do not run: Reservations counts it'); assert.strictEqual((await p.ahead({ id: 9 }, { day: '2026-12-28' })).stays.length, await count({ id: 9 }), 'whoever runs all of them has the same number in both');
    const s = got.stays.find(x => x.guest === 'Guest 302'); assert.deepStrictEqual([Math.round(s.total * 100), s.owner, s.cleaning, s.taxes, s.cur, s.listing.t], [174234, 1248.37, 89, 272.01, 'CAD', 'Home, family'], 'in the currency of its listing where it says none'); assert.strictEqual(s.who, 0, 'and no guest where its PMS names none'); assert.strictEqual((await p.ahead({ id: 77 }, {})).any, false);
  });
  await test('Mappings is given what ties two listings, each by what the value of an Include link says, with who wrote it', async () => {
    const p = store(), got = await p.linked(ME), says = got.links.map(l => [l.kind, l.a, l.b, l.by]);
    assert.deepStrictEqual(says, [['SameRentalUnit', 101, 102, 1], ['MirrorPricing', 101, 102, 11], ['CalendarSync', 102, 101, 11], ['CalendarSync', 101, 102, 11], ['CalendarSync', 103, 104, 11], ['CalendarSync', 106, 105, 1]], 'not from whoever does not read both, nor from a connection another took the place of');
    assert.deepStrictEqual(got.ties.map(l => [l.kind, l.a, l.b]), [['SameRentalUnit', 101, 102]], 'what members say of them besides'); assert.deepStrictEqual(got.ends.map(l => [l.id, l.t, l.off]), [[106, 'Theirs', undefined]], 'the listing at the other end, though it is not theirs to change');
    assert.deepStrictEqual([...got.by].map(([id, u]) => [id, u.name, u.app]), [[1, 'Ana', ''], [11, 'Mine', 'Guesty']]); assert.deepStrictEqual(Object.keys(got).sort(), ['any', 'by', 'called', 'ends', 'links', 'listings', 'over', 'own', 'priced', 'ties']); assert.deepStrictEqual([got.priced.map(l => [l.a, l.b]), [...got.over], got.called(103)], [[[101, 102]], [[104, 103]], 'House']); assert.strictEqual((await p.linked({ id: 77 })).any, false);
    assert.deepStrictEqual((await p.payouts(ME, [500])).ties.length, 1, 'and Arbitrage is given that too');
    const row = (await p.listings(ME)).listings.find(l => l.t === 'Home, party'); assert.ok(!row.parent && !row.up, 'what ties two listings makes neither a unit of the other');
  });
  await test('what day it is at a home: by its own time zone, a room by its house\'s, one that says none by that of the space its connection is shared with', async () => {
    const zones = require('../zones'), real = Date.now, ms = Date.parse('2026-12-08T07:30:00Z');      // half past midnight on the 8th in Vancouver, half past eleven on the 7th in Los Angeles
    zones.stub({ site: 'America/Vancouver', own: { 50: 'America/Cancun' } }); Date.now = () => ms;
    try {
      const p = store(({ link }) => { for (const [id, value] of [[101, 'America/Vancouver'], [103, 'America/Los_Angeles'], [105, 'Nowhere/Land']]) link(311, id, { value }); }), rows = (await p.genieChoices(ME, null, { next: true })).rows, by = Object.fromEntries(rows.map(r => [r.t, r]));
      assert.deepStrictEqual(['Home, family', 'Home, party', 'House', 'Room 1', 'Turned off', 'Theirs'].map(t => [t, by[t].day]), [['Home, family', '2026-12-08'], ['Home, party', '2026-12-08'], ['House', '2026-12-07'], ['Room 1', '2026-12-07'], ['Turned off', '2026-12-08'], ['Theirs', '2026-12-08']]);
      assert.deepStrictEqual([by['Room 1'].next, by['Home, family'].next], ['2026-12-07', '2027-01-03'], 'who leaves on the 7th leaves today there, though it is over in Vancouver');
      const book = await p.checkoutBook(ME); assert.deepStrictEqual(book.listings.map(l => [l.title, l.zone]), [['Home, family', 'America/Vancouver'], ['Home, party', 'America/Cancun'], ['House', 'America/Los_Angeles'], ['Room 1', 'America/Los_Angeles'], ['Turned off', 'America/Cancun'], ['Theirs', 'America/Vancouver']]);
      assert.deepStrictEqual((await p.genieStays(ME, by['Room 1'].h)).map(x => x.out), ['2026-12-07']); assert.deepStrictEqual((await p.parked(ME)).rows.map(x => [x.multi.t, x.day]), [['House', '2026-12-07']]);
      assert.deepStrictEqual(await p.zonesNear(ME), ['America/Vancouver', 'America/Los_Angeles'], 'offered where the time zone of a space is chosen'); assert.deepStrictEqual(await store().zonesNear(ME), [], 'and none while nothing is read');
      const plain = Object.fromEntries((await store().genieChoices(ME)).rows.map(r => [r.t, r.day])); assert.strictEqual(plain.House, undefined, 'said only where the days are asked for');
    } finally { Date.now = real; zones.stub(); }
  });
  await test('a booking on a listing that is no home waits for one: a listing that stands under Listings Where Reservations Wait, or that wears a tag which does', async () => {
    const real = Date.now, on = async more => (await store(more).parked(ME)).rows.map(x => [x.multi.t, !!x.multi.waits]); Date.now = () => Date.parse('2026-12-08T07:30:00Z');
    try {
      const before = await on(() => {}); assert.ok(before.length && before.every(x => !x[1]), 'none while nothing stands there');
      const one = await on(({ link }) => { link(WAITS, 101, { creator: 1 }); }); assert.deepStrictEqual(one.filter(x => x[1]).map(x => x[0]).filter((t, i, all) => all.indexOf(t) === i), ['Home, family']); assert.strictEqual(one.filter(x => !x[1]).length, before.length, 'and those on a multi-unit still do');
      const tagged = async tag => [...new Set((await on(({ link }) => { link(WAITS, tag, { creator: 1 }); })).filter(x => x[1]).map(x => x[0]))]; assert.deepStrictEqual([await tagged(411), await tagged(412)], [['Home, family'], []], 'whatever wears the tag, and nothing that does not');
      // ...so it is counted among no homes, a guest who arrives on it has none yet, and nobody has to leave it first; and whoever reads the settings of the listings is told so
      const stays = (more = () => {}) => store(t => { more(t); const stay = (id, a, z) => t.put('Reservations', id, 'm' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z }, [101, 421]); stay(301, '2026-12-08', '2026-12-11'); stay(302, '2026-12-05', '2026-12-08'); }), day = async p => { const r = await p.dayBook(ME), x = r.arrivals.find(y => y.guest === 'Guest 301'); return [r.homes, x.given, !!x.turn, !!r.departures.find(y => y.guest === 'Guest 302').next]; };
      const home = await day(stays()), none = await day(stays(t => t.link(WAITS, 411, { creator: 1 }))); assert.deepStrictEqual([home, none], [[3, true, true, true], [2, false, false, false]], 'the two names of that home are none then'); assert.strictEqual((await stays(t => t.link(WAITS, 101, { creator: 1 })).paces(ME, [])).listings.find(l => l.id === 101).waits, true);
      const counted = async p => { const e = await p.exposure(ME, { day: '2026-12-08' }), b = await p.checkoutBook(ME), r = await p.ratings(ME, { tab: 'listings' }); return [e.genie, b.listings.find(l => l.id === 101).waits, r.rows.map(x => x.h), [...(await p.ahead(ME, { day: '2026-12-08' })).waiting]]; }, [yes, no] = [await counted(stays()), await counted(stays(t => t.link(WAITS, 101, { creator: 1 })))];
      assert.deepStrictEqual([no[0], yes[1], no[1], yes[2].filter(h => !no[2].includes(h)), yes[3], no[3]], [yes[0] - 1, undefined, true, [no[3][0]], [], [yes[2].find(h => !no[2].includes(h))]], 'Channels, the listings of Reviews and Task Mapper know it is none'); assert.strictEqual((await stays().paces(ME, [])).listings.find(l => l.id === 101).waits, undefined);
      assert.deepStrictEqual((await store(({ link }) => { link(WAITS, 411, { creator: 1 }); }).genieChoices(ME, null, { teams: true })).rows.filter(r => r.waits).map(r => r.t), ['Home, family', 'Home, party'], 'and the forms about a home are told which those are');
    } finally { Date.now = real; }
  });
  await test('what the custom fields of a listing name, whatever a field is called: each intent and each entity once, the newest value alone, a unit with what its house says in a field it leaves empty, and neither a number nor an address', async () => {
    const book = await store(({ link }) => { for (const f of [340, 341, 343]) link(342, f, { value: 'cf\nname' }); link(340, 103, { value: '@CleanEast @Finn' }); link(341, 103, { value: '#CleanTheHouse' });
      link(343, 103, { value: 'Buzz #201, then call @Finn or write to keys@example.com.\nThe code is #7205.' }); link(341, 104, { value: '#CleanARoom' }); link(343, 104, { value: 'Nothing special' }); link(340, 101, { value: '@CleanSouth' }); link(340, 101, { value: '@CleanWest (#CleanARoom) @cleanwest' }); }).checkoutBook(ME);
    assert.deepStrictEqual(['House', 'Room 1', 'Home, family', 'Home, party'].map(t => book.listings.find(l => l.title === t).names), [['@CleanEast', '@Finn', '#CleanTheHouse'], ['@CleanEast', '@Finn', '#CleanARoom'], ['@CleanWest', '#CleanARoom'], []]);
  });
  await test('what some fields say of a listing now, in the order they are asked: a unit with what its house says in a field it leaves empty, and nothing of a home that is not theirs', async () => {
    const p = store(({ link }) => { link(345, 103, { value: 'Lockbox 1' }); link(346, 103, { value: 'The key is under the mat' }); link(345, 104, { value: 'Door 4' }); link(345, 104, { value: 'Door 5' }); }), ask = async (id, fields = [[346, 'Key'], [345, 'Code'], [347, 'Lift']]) => { const r = await p.fieldsSay(ME, id, fields.map(([id, name]) => ({ id, name }))); return [r.title, r.says.map(x => x.name + ': ' + x.says)]; };
    assert.deepStrictEqual([await ask(104), await ask(103), await ask(101), await ask(999), await ask(104, [])], [['Room 1', ['Key: The key is under the mat', 'Code: Door 5']], ['House', ['Key: The key is under the mat', 'Code: Lockbox 1']], ['Home, family', []], ['', []], ['Room 1', []]]);
  });
  await test('a home that is turned off at its PMS counts until its last guest has left', async () => {
    const zones = require('../zones'), real = Date.now; zones.stub({ site: 'America/Vancouver' }); Date.now = () => Date.parse('2026-12-08T20:00:00Z');
    try {
      const active = async (a, z, status = 421) => { const p = store(({ put }) => { if (a) put('Reservations', 209, 'r9', { GuestName: 'Guest 209', CheckInDate: a, CheckOutDate: z }, [105, status]); }); await p.genieChoices(ME, null, { next: true }); return (await p.genieChoices(ME, null, { active: true })).rows; };
      const has = async (...of) => (await active(...of)).some(r => r.t === 'Turned off'); assert.deepStrictEqual([await has(), await has('2026-12-20', '2026-12-24'), await has('2026-12-05', '2026-12-08'), await has('2026-12-01', '2026-12-07'), await has('2026-12-20', '2026-12-24', 422)], [false, true, true, false, false], 'on the day they leave too, and not for a stay that was canceled');
      assert.ok((await active('2026-12-20', '2026-12-24')).every(r => !('next' in r) && !('day' in r)), 'when the next one leaves is said only where it is asked for');
    } finally { Date.now = real; zones.stub(); }
  });
  await test('every stay is given at the home it is at, a room and not its house, with whether it goes ahead, for what follows one from another', async () => {
    const s = await store(({ link }) => { link(327, 201, { value: '4' }); link(328, 102, { value: '6' }); }).stays(ME), of = id => s.stays.find(x => x.id === id);
    assert.deepStrictEqual([of(201), of(202), of(203), of(204).taken], [{ id: 201, home: 101, in: '2026-12-24', out: '2027-01-03', taken: true, guests: 4 }, { id: 202, home: 104, in: '2026-12-05', out: '2026-12-07', taken: true, guests: 0 }, undefined, false], 'one that is held on the house alone is at no home yet');
    assert.deepStrictEqual([s.home(102), s.home(103), s.home(104), s.listings.includes(103)], [101, 0, 104, false], 'a home listed twice is one, and a house of rooms is none');
    assert.deepStrictEqual([s.sleeps(101), s.sleeps(104)], [6, 0], 'how many it takes, as whichever of its listings says');
  });
  await test('whoever cleaned before a stay counts by its review, by the latest ten, those of a home Genie is on for no more too; the list is narrowed to one of them, and each review says who it was', async () => {
    const ANN = { id: 801, h: 'Ann', name: 'Ann', cover: '' }, BO = { id: 802, h: 'Bo', name: 'Bo', cover: '' }, asked = [], cleaned = async x => { asked.push(x); return { stays: new Map([[201, [{ tag: 'CleanA', by: [ANN] }]], [202, [{ tag: 'CleanB', by: [ANN, BO] }]], [301, [{ tag: 'CleanC', by: [BO] }]]]), people: [{ ...ANN, done: 4, found: { rating: 4, of: 2, total: 2, cleanings: 2 } }, { ...BO, done: 2 }, { id: 803, h: 'Cy', name: 'Cy', cover: '', done: 1 }] }; };
    const review = (intent, value, day, listing, stay) => ({ intent, value: String(value), hashtag: 'Rev' + intent, creator: 701, body: 'x\n[y]\nWords ' + intent, time: '2026-12-01', names: [[6, null], [331, String(value)], [332, day + 'T10:00:00Z'], [listing, null], [stay, null], [11, null]] });
    const p = store(({ put }) => { put('Listings', 107, 'pOut', { Nickname: 'Not Genie', Active: 'yes' }); put('Reservations', 301, 'm301', { GuestName: 'Guest 301', CheckInDate: '2026-11-01', CheckOutDate: '2026-11-04' }, [107, 421]); }, { cleaned, reviews: [review(901, 9, '2027-01-04', 101, 201), review(902, 6, '2026-12-08', 104, 202), review(903, 10, '2026-11-05', 107, 301), review(904, 2, '2026-12-01', 102, 204)] });
    const all = await p.ratings(ME, { tab: 'cleaners' }); assert.deepStrictEqual([all.tab, all.last, all.rolling.total, all.rows.map(x => [x.h, x.rating, x.of, x.ratings, x.done, x.last.slice(0, 10), x.spread])], ['cleaners', 10, 4,
      [['Bo', 8, 2, 2, 2, '2026-12-08', [0, 0, 0, 0, 0, 1, 0, 0, 0, 1]], ['Ann', 7.5, 2, 2, 4, '2027-01-04', [0, 0, 0, 0, 0, 1, 0, 0, 1, 0]], ['Cy', null, 0, 0, 1, '', Array(10).fill(0)]]]); assert.ok(asked[0].stays.includes(301) && asked[0].listings.includes(107)); assert.strictEqual(asked[0].me, ME, 'how their cleanings were found is read as whoever asks'); assert.deepStrictEqual(all.rows.map(x => x.found), [undefined, { rating: 4, of: 2, total: 2, cleanings: 2 }, undefined], 'and how their cleanings were found goes along as it is');
    const list = await p.ratings(ME, {}); assert.deepStrictEqual([list.rows.map(x => [x.tag, (x.cleaned || []).map(c => c.tag + ' ' + c.by.map(u => u.h).join('+') + ' ' + ('id' in c.by[0]))]), (await p.ratings(ME, { tab: 'filters' })).filters.cleaner.map(c => [c.h, c.n])], [[['Rev901', ['CleanA Ann false']], ['Rev902', ['CleanB Ann+Bo false']], ['Rev904', []]], [['Ann', 2], ['Bo', 2]]]);
    const bo = await p.ratings(ME, { cleaner: '@bo' }); assert.deepStrictEqual([bo.rows.map(x => [x.tag, x.rank]), bo.rolling.rating, bo.of], [[['Rev902', 1], ['Rev903', 2]], 8, 2], 'as many as the menu says there are');
    assert.strictEqual((await p.ratings(ME, { rating: 'Rev903' })).rating.cleaned[0].tag, 'CleanC', 'and each of them opens');
  });
  await test('Reviews are narrowed alike on every tab: by whose they are, every tag, any of some homes or channels, and the latest so many or some days; and ranked by when they came in', async () => {
    const review = (intent, value, wrote, came, listing, more = []) => ({ intent, value: String(value), hashtag: 'Rev' + intent, creator: 701, body: 'x\n[y]\nWords ' + intent, time: '2026-12-01', names: [[6, null], [331, String(value)], [332, wrote + 'T10:00:00Z'], ...(came ? [[333, came + 'T10:00:00Z']] : []), [listing, null], [11, null], ...more] });
    const p = store(({ put, link }) => { put('Listings', 107, 'pOut', { Nickname: 'Not Genie', Active: 'yes', Listed: 'yes' }, [411]); put('Listings', 108, 'pShop', { Nickname: 'Shown', Active: 'yes', Listed: 'yes' }, [412]); link(500, 108, { creator: 1 }); },
      { reviews: [review(901, 9, '2027-01-04', '', 101, [[334, '10'], [335, '8']]), review(902, 6, '2026-12-08', '2026-12-20', 104, [[334, '5']]), review(903, 10, '2026-12-10', '', 107), review(904, 2, '2026-12-15', '2026-12-16', 102, [[335, '3']]), review(905, 8, '2020-12-15', '2026-12-31', 108)] });
    const tags = r => r.rows.map(x => x.tag.slice(3)), list = async x => tags(await p.ratings(ME, x));
    assert.deepStrictEqual(await list({}), ['901', '902', '904', '905'], 'by when each came in, and one that came with its listing years later by when it was written'); assert.deepStrictEqual(await list({ by: 'written' }), ['901', '904', '902', '905']);
    assert.deepStrictEqual([await list({ status: 'every' }), await list({ status: 'listed' })], [['901', '902', '904', '903', '905'], ['903', '905']], 'whoever reads a review of a home Genie is not on for finds it here');
    assert.deepStrictEqual([await list({ tag: '411' }), await list({ tag: '411,412' }), await list({ tag: '412' })], [['901', '904'], ['904'], ['904', '905']], 'every tag that was ticked');
    const homes = (await p.listings(ME)).listings, h = t => homes.find(x => x.t === t).h; assert.deepStrictEqual([await list({ listing: h('House') + ',' + h('Shown') }), await list({ listing: h('Room 1') }), await list({ channel: '-' })], [['902', '905'], ['902'], ['901', '902', '904', '905']], 'a room is found under its house, and by its own name');
    const days = await p.ratings(ME, { from: '2026-12-16', to: '2026-12-20', tab: 'ratings' }); assert.deepStrictEqual([tags(days), days.rolling, days.over.from, days.over.to, days.window], [['902', '904'], { rating: 4, of: 2, total: 4 }, '2026-12-16', '2026-12-20', 0]);
    const s = await p.ratings(ME, { tab: 'sentiment', window: '10' }); assert.deepStrictEqual([s.rolling, s.mix, s.categories.map(c => [c.key, c.rating, c.n]), s.worst.map(x => x.tag.slice(3)), s.lowest.map(x => [x.name, x.rating]), s.trend.unit], [{ rating: 6.25, of: 4, total: 4 }, { perfect: 0, imperfect: 4 }, [['334', 7.5, 2], ['335', 5.5, 2]], ['904', '902', '905', '901'], [['Home, party', 2], ['House', 6], ['Shown', 8], ['Home, family', 9]], 'quarter']);
    const low = await p.ratings(ME, { sort: '334' }); assert.deepStrictEqual([tags(low), low.rows[0].sub, low.rows.map(x => x.rank)], [['902', '901', '904', '905'], { 334: 5 }, [2, 1, 3, 4]], 'each keeps the number it has'); assert.strictEqual((await p.ratings(ME, { sort: '331' })).sort, undefined, 'and what stands in no list of what guests rate is no order');
    const f = (await p.ratings(ME, { tab: 'filters', tag: '411' })); assert.deepStrictEqual([f.filters.status, f.filters.tag.map(t => [t.h, t.name, t.n]), f.filters.listing.map(t => [t.name, t.n]), f.chosen.tag], [{ '': 4, listed: 2, every: 5 }, [['412', 'Sea view', 2], ['411', 'Zone: VA', 2]], [['Home, family', 1], ['Home, party', 1], ['House', 1], ['Shown', 1]], [{ h: '411', name: 'Zone: VA' }]]);
    assert.deepStrictEqual([(await p.ratings(ME, { tag: '411', listing: h('House') })).empty, (await store().ratings(ME, {})).empty], [undefined, true], 'nothing that fits is not the same as nothing at all');
  });
  await test('the widgets of the left menu: the confirmed stays that begin from today on, the soonest first, and the reviews that came in last, of the homes Genie is on for', async () => {
    const zones = require('../zones'), real = Date.now; zones.stub({ site: 'America/Vancouver' }); Date.now = () => Date.parse('2026-12-28T20:00:00Z');
    try {
      const review = (intent, value, day, listing, stay) => ({ intent, value: String(value), hashtag: 'Rev' + intent, creator: 701, body: 'x\n[y]\nWords ' + intent, time: '2026-12-01', names: [[6, null], [331, String(value)], [332, day + 'T10:00:00Z'], [listing, null], ...(stay ? [[stay, null]] : []), [11, null]] });
      const p = store(({ put }) => { put('Listings', 107, 'pOut', { Nickname: 'Not Genie', Active: 'yes' }); const more = (id, a, z, on, status) => put('Reservations', id, 'm' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z }, [on, status]);
        more(301, '2027-01-05', '2027-01-09', 101, 421); more(302, '2026-12-28', '2026-12-30', 104, 421); more(303, '2026-12-27', '2026-12-30', 101, 421); more(304, '2026-12-29', '2026-12-30', 101, 422); more(305, '2026-12-29', '2026-12-30', 107, 421); }, { reviews: [review(901, 9, '2026-12-20', 104, 302), review(902, 10, '2026-12-27', 101), review(903, 8, '2026-12-27', 107)] });
      const s = await p.nextStays(ME, 9), at = s.rows.map(x => x.title + ' ' + x.day); assert.deepStrictEqual(at.filter(x => /30[1-5]/.test(x)), ['Guest 302 2026-12-28', 'Guest 301 2027-01-05'], 'not who is there already, was called off, or stays where Genie is not on'); assert.deepStrictEqual(at.map(x => x.slice(-10)), at.map(x => x.slice(-10)).sort());
      assert.deepStrictEqual(s.rows.find(x => x.title === 'Guest 302'), { line: 1, opens: 'booking', h: 'S' + String(302).padStart(14, '0'), title: 'Guest 302', sub: 'Room 1', day: '2026-12-28' }, 'the room, and not its house'); assert.strictEqual((await p.nextStays(ME, 1)).rows.length, 1);
      const r = await p.newestReviews(ME, 9); assert.deepStrictEqual(r.rows.map(x => [x.h, x.count, x.sub, x.opens]), [['Rev902', 10, 'Home, family', 'rating'], ['Rev901', 9, 'House', 'rating']], 'each of the home it counts for'); assert.strictEqual(r.rows[1].title, 'Guest 302', 'by the guest it is from, as their stay says'); assert.strictEqual((await p.newestReviews(ME, 1)).rows.length, 1);
      const stranger = { id: 66 }; assert.deepStrictEqual([(await p.nextStays(stranger, 9)).rows, (await p.newestReviews(stranger, 9)).rows], [[], []], 'and nobody is shown what they do not read');
    } finally { Date.now = real; zones.stub(); }
  });
  await test('what guests ticked beside their scores is counted, said of each review, and leads to the reviews that have it', async () => {
    const review = (intent, value, day, ...ticked) => ({ intent, value: String(value), hashtag: 'Rev' + intent, creator: 701, body: 'x\n[y]\nWords ' + intent, time: '2026-12-01', names: [[6, null], [331, String(value)], [332, day + 'T10:00:00Z'], [101, null], [11, null], ...ticked.map(t => [t, null])] });
    const p = store(() => {}, { reviews: [review(901, 10, '2026-12-04', 441), review(902, 6, '2026-12-03', 441, 451), review(903, 8, '2026-12-02')] }), s = await p.ratings(ME, { tab: 'sentiment' });
    assert.deepStrictEqual(s.ticked, { of: 2, list: [{ h: '441', name: 'Looked like photos', feel: 1, n: 2, toward: [] }, { h: '451', name: 'Unexpected noise', feel: -1, n: 1, toward: [] }] });
    const all = await p.ratings(ME, {}), noise = await p.ratings(ME, { ticked: '451' }); assert.deepStrictEqual(all.rows.map(x => x.ticked && x.ticked.map(t => t.name)), [['Looked like photos'], ['Looked like photos', 'Unexpected noise'], undefined]);
    assert.deepStrictEqual([noise.rows.map(x => [x.tag, x.rank]), noise.ticked, all.ticked], [[['Rev902', 2]], { h: '451', name: 'Unexpected noise', feel: -1 }, undefined], 'and each keeps the number it has'); assert.deepStrictEqual((await p.ratings(ME, { rating: 'Rev902' })).rating.ticked.map(t => t.feel), [1, -1]);
  });
  await test('what a guest ticked counts toward the pattern it stands under, once beside what was read in their words, and is a reason where they wrote nothing', async () => {
    const review = (intent, value, day, words, ...ticked) => ({ intent, value: String(value), hashtag: 'Rev' + intent, creator: 701, body: 'x\n[y]' + (words ? '\n' + words : ''), time: '2026-12-01', names: [[6, null], [331, String(value)], [332, day + 'T10:00:00Z'], [101, null], [11, null], ...ticked.map(t => [t, null])] }), pattern = (id, born, name) => ({ id, handle: born, born, name, cover: '', about: '' });
    const p = store(({ link }) => { link(811, 441, { creator: 1 }); link(812, 451, { creator: 1 }); }, { patterns: [pattern(811, 'PatternAccuracy', 'Accuracy'), pattern(812, 'PatternNoise', 'Noise'), pattern(813, 'PatternNoReason', 'No reason given')], reasons: [[902, 813, -1, 'Rated 6 out of 10 with no words'], [905, 812, -1, 'The street'], [906, 813, -1, 'Rated 5 out of 10 with no words']].map(([intent_in, entity_in, num, value]) => ({ intent_in, entity_in, num, value })),
      reviews: [review(901, 10, '2026-12-06', 'Lovely', 441), review(902, 6, '2026-12-05', '', 441, 451), review(903, 8, '2026-12-04', 'Fine'), review(904, 7, '2026-12-03', '', 451), review(905, 4, '2026-12-02', 'Loud', 451), review(906, 5, '2026-12-01', '')] });
    const t = await p.ratings(ME, { tab: 'patterns' }), tags = async x => (await p.ratings(ME, x)).rows.map(r => r.tag.slice(3));
    assert.deepStrictEqual(t.rows.map(r => [r.key, r.lacking, r.praised, r.ticks.map(k => k.name + ' ' + k.n)]), [['noise', 3, 0, ['Unexpected noise 3']], ['noreason', 1, 0, []], ['accuracy', 0, 2, ['Looked like photos 2']]], 'the words of 905 and its tick say the same, and whoever ticked what was wrong gave a reason');
    assert.deepStrictEqual([await tags({ pattern: 'noise' }), await tags({ pattern: 'noreason' }), await tags({ pattern: 'accuracy', feel: 'praised' })], [['902', '904', '905'], ['906'], ['901', '902']]); assert.deepStrictEqual([t.unread, t.read], [2, 4], 'a tick is no reading of the words beside it, and with no words there is nothing to read');
    const one = (await p.ratings(ME, { rating: 'Rev902' })).rating; assert.deepStrictEqual(one.reasons.map(z => [z.key, z.feel, z.why]), [['accuracy', 1, 'Looked like photos'], ['noise', -1, 'Unexpected noise']]); assert.deepStrictEqual((await p.ratings(ME, { tab: 'sentiment' })).ticked.list.map(k => [k.name, k.toward]), [['Unexpected noise', ['Noise']], ['Looked like photos', ['Accuracy']]]);
  });
  await test('one day of the homes, each by its own clock: who arrives, who leaves, who is in the way of whom, and who has not paid; a guest who goes on does neither, and a home listed twice is one', async () => {
    const zones = require('../zones'), real = Date.now, ms = Date.parse('2026-12-08T07:30:00Z');      // the 8th in Vancouver, still the 7th in Los Angeles
    zones.stub({ site: 'America/Vancouver', own: { 50: 'America/Vancouver' } }); Date.now = () => ms;
    try {
      const p = store(({ put, link }) => { link(311, 103, { value: 'America/Los_Angeles' }); link(500, 104, { creator: 1 }); put('Guests', 701, 'g1', {}); const more = (id, a, z, on, fields = {}, status = 421) => put('Reservations', id, 'm' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z, Currency: 'CAD', ...fields }, [...on, status]);
        more(301, '2026-12-05', '2026-12-08', [101], { PlannedDeparture: '9:30' }); more(302, '2026-12-08', '2026-12-11', [102], { PlannedArrival: '15:00', BalanceDue: '997.930001' }); more(303, '2026-12-08', '2026-12-11', [101], {}, 422);      // the same home under two names, and a cancelled one
        more(304, '2026-12-07', '2026-12-09', [103]); more(305, '2026-12-08', '2026-12-09', [103]); more(306, '2026-12-03', '2026-12-07', [104, 701]); more(307, '2026-12-07', '2026-12-10', [104, 701]);      // in Los Angeles: nobody knows the room yet, tomorrow there, and one guest who goes on
        more(308, '2026-12-06', '2026-12-09', [106], { BalanceDue: '80' }); more(309, '2026-12-06', '2026-12-09', [106], { BalanceDue: '50', FullyPaid: 'yes' }); more(310, '2026-12-08', '2026-12-09', [105]); });      // staying, one of them paid in full; and a listing the PMS has turned off, which is booked all the same
      const direct = async () => new Set(['']), r = await p.dayBook(ME, { direct }), says = x => [x.guest, x.listing.t, x.at, x.given, x.owes]; assert.deepStrictEqual([r.day, r.homes, r.taken, r.on], ['2026-12-08', 4, 4, 1]);
      assert.deepStrictEqual(r.arrivals.map(says), [['Guest 302', 'Home, party', '15:00', true, 997.93], ['Guest 304', 'House', '', false, undefined], ['Guest 310', 'Turned off', '', true, undefined]], 'the earliest first, then by its name');
      assert.deepStrictEqual(r.departures.map(x => [...says(x), x.next]), [['Guest 301', 'Home, family', '09:30', true, undefined, '15:00'], ['Guest 202', 'Room 1', '', true, undefined, undefined]], 'in Los Angeles it is still the 7th'); assert.deepStrictEqual([r.arrivals[0].turn, r.arrivals[1].turn], [r.departures[0].h, undefined], 'the home they arrive in is left the same day, under its other name');
      assert.deepStrictEqual(r.staying.map(says), [['Guest 308', 'Theirs', '', true, 80]], 'of those who are staying, the ones who owe'); assert.deepStrictEqual((await p.dayBook(ME)).staying, [], 'nobody owes where nobody says that they pay the host'); const next = await p.dayBook(ME, { shift: 1 }); assert.deepStrictEqual([next.day, next.arrivals.map(x => x.guest)], ['2026-12-09', ['Guest 305']]); assert.deepStrictEqual(await p.dayBook({ id: 66 }), { day: '2026-12-08', homes: 1, taken: 1, on: 0, arrivals: [], staying: [], departures: [] }, 'nothing of a listing they do not read');
      // any other day by its date, the same in every home: one that is over says who slept there on, and no longer what is owed; a home its PMS made since was none then
      const was = await p.dayBook(ME, { date: '2026-12-07', direct }), far = await p.dayBook(ME, { date: '2026-12-10', direct }), then = list => list.map(x => [x.guest, x.listing.t, x.owes]);
      assert.deepStrictEqual([was.day, was.homes, was.taken, was.on, then(was.arrivals), then(was.departures)], ['2026-12-07', 3, 3, 1, [['Guest 304', 'House', undefined]], [['Guest 202', 'Room 1', undefined]]]); assert.deepStrictEqual(then(was.staying), [['Guest 301', 'Home, family', undefined], ['Guest 205', 'Theirs', undefined], ['Guest 308', 'Theirs', undefined], ['Guest 309', 'Theirs', undefined]]);
      assert.deepStrictEqual([far.day, far.homes, far.taken, then(far.arrivals), then(far.departures), then(far.staying)], ['2026-12-10', 3, 1, [], [['Guest 307', 'Room 1', undefined]], [['Guest 302', 'Home, party', 997.93]]], 'of a day to come, who still has to pay by then');
      const { owesOf } = require('./3900176'), own = new Set(['manual']); assert.deepStrictEqual([owesOf({ ch: 'Airbnb' }, { BalanceDue: '900' }, own), owesOf({ ch: 'Manual' }, { BalanceDue: '900' }, own), owesOf({ ch: 'Manual' }, {}, own), owesOf({ ch: 'Manual' }, { BalanceDue: '-20' }, own), owesOf({ ch: 'Manual' }, { BalanceDue: '900', FullyPaid: 'yes' }, own)], [0, 900, 0, 0, 0], 'whoever booked on a channel that pays the host has paid the channel');
      // for Guest Care: the stays around the day it is where each stands, those that ended yesterday and those that begin tomorrow too
      const g = await p.guestBook(ME, { back: 1, ahead: 1, direct }), at = n => g.stays.find(x => x.guest === 'Guest ' + n); assert.deepStrictEqual(g.stays.map(x => x.guest.slice(6)).sort(), ['202', '205', '301', '302', '304', '305', '306', '307', '308', '309', '310']); assert.deepStrictEqual((await p.guestBook(ME, { back: 0, ahead: 0 })).stays.map(x => x.guest.slice(6)).sort(), ['202', '205', '301', '302', '304', '306', '307', '308', '309', '310'], 'who arrives tomorrow where they stay is not of today');
      assert.deepStrictEqual([at(302), at(304), at(307), at(306), at(308)].map(x => [x.day, x.zone, x.arrives, x.owes, x.before, x.listing.t]), [['2026-12-08', 'America/Vancouver', '15:00', 997.93, 0, 'Home, party'], ['2026-12-07', 'America/Los_Angeles', '', 0, 0, 'House'], ['2026-12-07', 'America/Los_Angeles', '', 0, 1, 'Room 1'], ['2026-12-07', 'America/Los_Angeles', '', 0, 0, 'Room 1'], ['2026-12-08', 'America/Vancouver', '', 80, 0, 'Theirs']], 'a guest who was there before is known');
      assert.deepStrictEqual([at(301).home === at(302).home, g.home(at(301).home) === at(302).home, (await p.guestBook({ id: 66 })).stays.map(x => x.guest)], [true, true, ['Guest 205']], 'one home under two names is one; and nobody is told of a stay they do not read');
    } finally { Date.now = real; zones.stub(); }
  });
  await test('a listing Genie is off for can be mapped and rented too, and says so; a price or a calendar is shown only where Genie is on for one of the two', async () => {
    const p = store(({ put, link }) => { for (const id of [107, 108]) put('Listings', id, 'p' + id, { Nickname: 'Quiet ' + id, Active: 'yes', Currency: 'CAD' }); link(107, 108, { value: '@602' }); link(107, 101, { value: '@602' }); link(107, 108, { value: '@600', creator: 1 }); }), got = await p.linked(ME), of = id => got.listings.find(l => l.id === id);
    assert.deepStrictEqual([of(107).off, of(108).off, of(101).off], [true, true, undefined]); assert.deepStrictEqual(got.links.filter(l => l.a === 107).map(l => [l.kind, l.b]).sort(), [['CalendarSync', 101], ['SameRentalUnit', 108]]); assert.ok((await p.payouts(ME, [500])).listings.some(l => l.id === 107 && l.off));
  });
  // Genie AI: what it is told of a property and a stay, by who the guest is
  const G = require('./3900176').genie, TODAY = '2026-12-16', under = (tier, keys) => keys.split(' ').map(key => ({ key, tier, name: key }));
  // which field is told to whom, as Mench lists them
  const LIST = G.list([...under('anyone', 'Title PropertyType RoomType City CheckInTime CheckOutTime HouseRules Amenities GuestName ReservationStatus Channels CheckInDate CheckOutDate Nights GuestsCount'),
    ...under('confirmed', 'ConfirmationCode CheckIn CheckOut Adults Currency TotalPaid BalanceDue Address'), ...under('near', 'KeyCode CheckInInstructions')]);
  const LF = { Title: 'Suite 201', City: 'Vancouver', CheckInTime: '16:00', CheckOutTime: '11:00', HouseRules: 'No smoking.', CheckInInstructions: 'The lockbox is by the side door.', ListingNotes: 'Owner is away until March', CleaningInstructions: 'Two sets of linen', BasePrice: '210' };
  const LO = { PropertyType: ['Apartment'], RoomType: ['Entire home'], Amenities: ['Wifi', 'Washer'], ListingTags: ['VIP owner'] };
  const BF = (cin, cout) => ({ GuestName: 'Ana Lopez', ConfirmationCode: 'HM123', CheckInDate: cin, CheckOutDate: cout, Nights: '3', GuestsCount: '2', TotalPaid: '900', BalanceDue: '0', KeyCode: '4321', HostPayout: '700', CleaningNotes: 'Guest left a mess last time', GuestNotes: 'Complained twice', OtherNotes: 'x' });
  const told = (status, cin, cout) => { const r = G.told({ list: LIST, lf: LF, lo: LO, bf: status === null ? null : BF(cin, cout), bo: { ReservationStatus: status ? [status] : [], Channels: ['Airbnb'] }, guest: 'Ana Lopez', address: '5658 Elizabeth Street, Vancouver, BC V5Y 3J9', today: TODAY });
    return { stay: r.stay, s: new Map(r.stay ? r.stay.facts : []), p: new Map(r.place), all: JSON.stringify(r) }; };
  await test('where a booking stands for Genie AI: confirmed or not, and where today is in it', async () => {
    for (const w of ['Confirmed', 'confirmed', 'Checked In', 'Checked Out', 'Completed']) assert.strictEqual(G.stands(w, '2026-12-25', '2026-12-28', TODAY).booked, true, w);
    for (const w of ['Inquiry', 'Reserved', 'Awaiting Payment', 'Canceled', 'Declined', 'Expired', 'Closed', 'Alteration', 'something new', '', undefined]) assert.deepStrictEqual(G.stands(w, '2026-12-16', '2026-12-18', TODAY), { booked: false, phase: '' }, String(w));
    const phase = (a, z) => G.stands('Confirmed', a, z, TODAY).phase;
    assert.deepStrictEqual([phase('2026-12-25', '2026-12-28'), phase('2026-12-20', '2026-12-22'), phase('2026-12-19', '2026-12-22'), phase('2026-12-16', '2026-12-18'), phase('2026-12-10', '2026-12-16'), phase('2026-12-10', '2026-12-15'), phase('', '')],
      ['before', 'before', 'soon', 'during', 'during', 'after', '']);
  });
  await test('nothing is read of Mench that will not be told', async () => {
    const has = (r, k) => r.stay.includes(k) || r.place.includes(k);
    const none = G.reads(LIST, { booked: false, phase: '' }), before = G.reads(LIST, { booked: true, phase: 'before' }), soon = G.reads(LIST, { booked: true, phase: 'soon' }), after = G.reads(LIST, { booked: true, phase: 'after' });
    assert.deepStrictEqual(none.stay, []); assert.ok(none.place.includes('HouseRules') && !has(none, 'PostalCode') && !has(none, 'CheckInInstructions') && !has(none, 'KeyCode'));
    assert.ok(before.stay.includes('TotalPaid') && has(before, 'PostalCode') && !has(before, 'KeyCode') && !has(before, 'CheckInInstructions'));
    assert.ok(has(soon, 'KeyCode') && has(soon, 'CheckInInstructions') && has(soon, 'PostalCode'));
    assert.ok(after.stay.includes('TotalPaid') && !has(after, 'KeyCode') && !has(after, 'CheckInInstructions') && !has(after, 'PostalCode'));
    for (const r of [none, before, soon, after]) for (const k of ['HostPayout', 'CleaningNotes', 'GuestNotes', 'OtherNotes', 'ListingNotes', 'CleaningInstructions', 'BasePrice']) assert.ok(!has(r, k), k);
  });
  await test('anyone is told what a listing says of itself; where it is and how to get in, only a confirmed guest near their stay', async () => {
    const lets = t => [t.s.has('KeyCode'), t.p.has('CheckInInstructions'), t.p.has('Address')];
    const nobody = told(null);
    assert.strictEqual(nobody.stay, null); assert.deepStrictEqual(lets(nobody), [false, false, false]);
    assert.deepStrictEqual([nobody.p.get('PropertyType'), nobody.p.get('CheckOutTime'), nobody.p.get('HouseRules'), nobody.p.get('Amenities')], ['Apartment', '11:00', 'No smoking.', 'Wifi, Washer']);
    // who asked, holds the dates or has yet to pay, even for a stay that starts today: the dates they asked about, and no more
    for (const w of ['Inquiry', 'Reserved', 'Awaiting Payment', 'Canceled', 'Alteration']) { const t = told(w, '2026-12-16', '2026-12-19');
      assert.deepStrictEqual(lets(t), [false, false, false], w); assert.deepStrictEqual([...t.s.keys()], ['GuestName', 'ReservationStatus', 'Booked on', 'CheckInDate', 'CheckOutDate', 'Nights', 'GuestsCount'], w); assert.strictEqual(t.stay.booked, false); }
    const before = told('Confirmed', '2026-12-26', '2026-12-29'), soon = told('Confirmed', '2026-12-18', '2026-12-21'), during = told('Checked In', '2026-12-15', '2026-12-18'), after = told('Checked Out', '2026-12-10', '2026-12-13');
    assert.deepStrictEqual(lets(before), [false, false, true], 'ten days ahead: where it is, not how to get in');
    assert.deepStrictEqual([before.s.get('ConfirmationCode'), before.s.get('TotalPaid'), before.p.get('Address')], ['HM123', '900', '5658 Elizabeth Street, Vancouver, BC V5Y 3J9']);
    assert.deepStrictEqual(lets(soon), [true, true, true]); assert.deepStrictEqual([soon.s.get('KeyCode'), soon.p.get('CheckInInstructions')], ['4321', 'The lockbox is by the side door.']);
    assert.deepStrictEqual(lets(during), [true, true, true]);
    assert.deepStrictEqual(lets(after), [false, false, false], 'once the stay is over'); assert.strictEqual(after.s.get('TotalPaid'), '900');
    // the space's own is told to nobody
    for (const t of [nobody, told('Inquiry', '2026-12-16', '2026-12-19'), before, soon, during, after]) for (const w of ['700', 'mess', 'Complained', 'Owner is away', 'linen', 'VIP owner', '210']) assert.ok(!t.all.includes(w), w);
  });
  await test('who is told a field is Mench\'s to say, but for where a home is and what lets someone in: those open no earlier, wherever somebody places them', async () => {
    const BEFORE = new Map([['Address', 'confirmed'], ['PostalCode', 'confirmed'], ['KeyCode', 'near'], ['CheckInInstructions', 'near']]), rows = [...under('anyone', 'KeyCode CheckInInstructions Address PostalCode Title HostPayout'), ...under('confirmed', 'Title TotalPaid'), ...under('nobody', 'City')], list = G.list(rows, BEFORE);
    assert.deepStrictEqual(G.list(rows, new Map([['Title', 'near']])).filter(x => ['Title', 'Address'].includes(x.key)).map(x => x.key + ' ' + x.tier), ['Address anyone', 'Title near'], 'what that list says, and nothing the code adds');
    assert.deepStrictEqual(list.map(x => x.key + ' ' + x.tier), ['Title anyone', 'HostPayout anyone', 'Address confirmed', 'PostalCode confirmed', 'TotalPaid confirmed', 'KeyCode near', 'CheckInInstructions near']);
    const say = (status, cin, cout) => { const r = G.told({ list, lf: LF, lo: LO, bf: BF(cin, cout), bo: { ReservationStatus: [status] }, guest: 'Ana', address: '5658 Elizabeth Street', today: TODAY }); return [...r.stay.facts, ...r.place].map(x => x[0]); };
    assert.deepStrictEqual(say('Inquiry', '2026-12-16', '2026-12-19'), ['HostPayout', 'Title']); assert.deepStrictEqual(say('Confirmed', '2026-12-26', '2026-12-29'), ['HostPayout', 'TotalPaid', 'Title', 'Address']); assert.deepStrictEqual(say('Confirmed', '2026-12-17', '2026-12-20'), ['HostPayout', 'TotalPaid', 'KeyCode', 'Title', 'Address', 'CheckInInstructions']);
    assert.deepStrictEqual(G.told({ lf: LF, lo: LO, today: TODAY }).place, [], 'with nothing listed, nothing is told'); assert.deepStrictEqual(G.reads([], { booked: true, phase: 'soon' }), { stay: [], place: [], options: [] });
  });
  await test('of a booking whose site took the money itself no amount is told: what a PMS calls unpaid there is between the site and the host', async () => {
    const bf = { ...BF('2026-12-18', '2026-12-21'), TotalPaid: '0', BalanceDue: '640', Currency: 'CAD' }, say = (paid, status = 'Confirmed') => G.told({ list: LIST, lf: LF, lo: LO, bf, bo: { ReservationStatus: [status], Channels: ['Airbnb'] }, guest: 'Ana', today: TODAY, paid }).stay.facts.map(x => x[0] + ': ' + x[1]);
    const there = say({ id: 77, name: 'Paid Where It Was Booked' }), here = say(null);
    assert.ok(here.includes('BalanceDue: 640') && here.includes('Booked on: Airbnb')); assert.ok(there.includes('Paid Where It Was Booked: Airbnb') && there.includes('Booked on: Airbnb') && there.includes('ConfirmationCode: HM123'));
    assert.ok(!there.some(x => /640|TotalPaid|BalanceDue|Currency/.test(x)), there.join('; ')); assert.ok(!say({ id: 77, name: 'Paid Where It Was Booked' }, 'Inquiry').some(x => /Paid/.test(x)), 'who only asked has paid nothing');
  });
  await test('what one more guest costs is told with its currency, and nothing where nobody filled it in; the house manual opens near the stay, wherever it is placed', async () => {
    const list = G.list(under('anyone', 'Title GuestsIncluded ExtraPersonFee HouseManual'), new Map([['HouseManual', 'near']])), place = (more, booked = false) => G.told({ list, lf: { ...LF, HouseManual: 'The heat is by the door.', ...more }, bf: booked ? BF('2026-12-17', '2026-12-20') : null, bo: { ReservationStatus: ['Confirmed'] }, today: TODAY }).place.map(x => x[0] + ': ' + x[1]);
    assert.deepStrictEqual(place({ GuestsIncluded: '2', ExtraPersonFee: '30', Currency: 'CAD' }), ['Title: Suite 201', 'GuestsIncluded: 2', 'ExtraPersonFee: 30 CAD a night, for each guest beyond the ones the price includes']);
    assert.deepStrictEqual(place({ GuestsIncluded: '1', ExtraPersonFee: '0', Currency: 'CAD' }), ['Title: Suite 201']); assert.deepStrictEqual(place({}, true), ['Title: Suite 201', 'HouseManual: The heat is by the door.']);
  });
  await test('who is in the unit the night before a stay and the night after it, and that it is not known where it is not', async () => {
    const at = more => G.beside({ from: '2026-12-18', to: '2026-12-21', ...more }), stay = (a, z) => ({ in: a, out: z }), shut = (a, z, why) => ({ a, z, why }), pair = x => [x.before, x.after].map(v => v.split(':')[0]);
    assert.deepStrictEqual([at({}), at({ stays: [stay('2026-12-15', '2026-12-18')] }), at({ stays: [stay('2026-12-21', '2026-12-23'), stay('2026-12-10', '2026-12-17')] })].map(pair), [['nobody', 'nobody'], ['somebody else', 'nobody'], ['nobody', 'somebody else']]);
    // a stay whose own unit, or that of another one that night, is still to be decided; a calendar closed by hand; and the other listing of the same home booked
    assert.deepStrictEqual([at({ multi: true }), at({ loose: [stay('2026-12-16', '2026-12-18')] }), at({ shut: [shut('2026-12-21', '', 'hand')] }), at({ shut: [shut('', '2026-12-17', 'linked')] })].map(pair), [['not known yet', 'not known yet'], ['not known yet', 'nobody'], ['nobody', 'not known'], ['somebody else', 'nobody']]);
    assert.strictEqual(G.beside({ from: '', to: '2026-12-21' }), null);
    const say = (status, a, z) => G.told({ list: LIST, lf: LF, bf: BF(a, z), bo: { ReservationStatus: [status] }, today: TODAY, beside: at({}) }).stay.facts.filter(x => /^In their unit/.test(x[0])).length;
    assert.deepStrictEqual([say('Confirmed', '2026-12-18', '2026-12-21'), say('Inquiry', '2026-12-18', '2026-12-21'), say('Checked Out', '2026-12-10', '2026-12-13')], [2, 0, 0], 'to a guest with a confirmed booking, until the stay is over');
  });
  await test('the nights around a stay are read from the bookings and the closed nights of its unit', async () => {
    const S = id => 'S' + String(id).padStart(14, '0');
    const p = store(({ put }) => { const stay = (id, a, z, on, status = 421) => put('Reservations', id, 'b' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z }, [...on, status]);
      stay(211, '2026-12-20', '2026-12-24', [101]); stay(212, '2026-12-22', '2026-12-31', [103, 104]); stay(213, '2027-03-02', '2027-03-05', [103, 104]); stay(214, '2027-03-05', '2027-03-08', [103]); stay(215, '2027-03-01', '2027-03-02', [103, 104], 422); });
    const around = async id => { const f = await p.genieFacts(ME, { reservation: S(id) }); return f.stay.facts.filter(x => /^In their unit/.test(x[0])).map(x => x[1].split(':')[0]); };
    assert.deepStrictEqual(await around(201), ['somebody else', 'nobody'], 'the guest of the day before leaves as this one comes');
    assert.deepStrictEqual(await around(213), ['nobody', 'not known yet'], 'one that was called off holds no night, and one that has no unit yet may be given this one');
    assert.deepStrictEqual(await around(214), ['not known yet', 'not known yet'], 'a stay that has no unit yet');
  });
  await test('a custom field a space chose is told to whom its tier says, and to nobody under a word that is no tier', async () => {
    const at = (booked, phase) => ({ booked, phase });
    assert.deepStrictEqual(['anyone', 'confirmed', 'near', 'off', '', 'everyone'].map(t => G.may(t, at(false, ''))), [true, false, false, false, false, false]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'before'))), [true, true, false]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'soon'))), [true, true, true]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'during'))), [true, true, true]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'after'))), [true, false, false]);
    assert.deepStrictEqual(['confirmed', 'near'].map(t => G.may(t, at(true, ''))), [false, false], 'a confirmed booking with no dates');
    const also = { place: [{ name: 'Pool Information', value: 'Open 8 to 10.', tier: 'anyone' }, { name: 'Instructions Checkout', value: 'Leave the key on the table.', tier: 'confirmed' }, { name: 'Instructions Checkin', value: 'The fob is in lockbox 7.', tier: 'near' },
      { name: 'Unit Lockbox Code', value: '9988', tier: 'off' }, { name: 'Cleaning Budget Dollars', value: '85', tier: 'everyone' }, { name: 'Gym Information', value: '  ', tier: 'anyone' }], stay: [{ name: 'Purpose of your visit', value: 'Work', tier: 'confirmed' }] };
    const say = (status, cin, cout) => { const r = G.told({ list: LIST, lf: LF, lo: LO, bf: status === null ? null : BF(cin, cout), bo: { ReservationStatus: status ? [status] : [] }, guest: 'Ana', today: TODAY, also }); return { p: new Map(r.place), s: new Map(r.stay ? r.stay.facts : []), all: JSON.stringify(r) }; };
    const names = t => ['Pool Information', 'Instructions Checkout', 'Instructions Checkin'].map(k => t.p.has(k)).concat(t.s.has('Purpose of your visit'));
    assert.deepStrictEqual(names(say(null)), [true, false, false, false]);
    assert.deepStrictEqual(names(say('Inquiry', '2026-12-16', '2026-12-19')), [true, false, false, false]);
    assert.deepStrictEqual(names(say('Confirmed', '2026-12-26', '2026-12-29')), [true, true, false, true]);
    assert.deepStrictEqual(names(say('Confirmed', '2026-12-17', '2026-12-19')), [true, true, true, true]);
    assert.deepStrictEqual(names(say('Checked Out', '2026-12-10', '2026-12-13')), [true, false, false, false]);
    for (const t of [say(null), say('Confirmed', '2026-12-17', '2026-12-19')]) for (const w of ['9988', 'Lockbox Code', 'Cleaning Budget', 'Gym Information']) assert.ok(!t.all.includes(w), w);
  });
  await test('only a license that holds counts towards the score', async () => {
    const { licenseCounts } = require('./3900176');
    assert.deepStrictEqual(['ok', 'soon', 'expired', 'cityno', 'none', 'unread', 'exempt'].map(licenseCounts), ['licensed', 'licensed', 'expired', 'cityno', 'missing', 'unread', 'exempt']);
  });
  console.log('portfolio: ' + n + ' tests passed');
})().catch(e => { console.error('portfolio: FAILED', e); process.exit(1); });
