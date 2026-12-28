// The store of what connections brought in reads its small part first (portfolio.js, FIRST). A stand-in ledger that
// takes its time: the people and the bookings are slow to list, the listings quick, as on the real one (25,000, 27,000
// and 600 objects).
const assert = require('assert'), spaces = require('./spaces');
spaces.stub([{ id: 50, handle: 'Company', people: { 1: 'admin', 2: 'member' } }], { admins: [9] });
// what the ledger says where a booking stands, how a listing is built and what a booking site means by its words (bookings.js, theirwords.js)
require('./bookings').put({ stage: { inquiry: 'asked', confirmed: 'sure', 'checked in': 'in', 'checked out': 'over', completed: 'over', canceled: 'off', cancelled: 'off', declined: 'off', expired: 'off' }, built: { 'multi-unit': 'multi', 'sub-unit': 'sub' } });
const KIND = { Listings: 1, Reservations: 2, Guests: 3, TeamUsers: 4, HomeOwners: 5 }, SLOW = { 1: 5, 2: 120, 3: 80 };
const wait = ms => new Promise(r => setTimeout(r, ms));
function make() {
  const read = [], asked = [];
  const q = async (sql, args) => {
    if (/SELECT DISTINCT l\.entity_out AS id FROM mench\.links/.test(sql)) { const kind = Number(args[0][0]); asked.push(kind); await wait(SLOW[kind] || 5); return []; }      // the objects of a part
    if (/max\(id\)/.test(sql)) return [{ id: 100 }];
    return [];
  };
  const engine = { ids: async () => ({ ready: true, kind: new Map(Object.entries(KIND)), field: new Map(), choice: new Map() }) };
  const p = require('./portfolio')({ q, pool: null, engine, readable: async () => [{ id: 11, handle: 'Conn', name: 'Conn' }], Say: class extends Error {}, Refuse: class extends Error {}, log: m => read.push(String(m).replace(/^\[portfolio\] (\w+) read.*$/, '$1')) });
  return { p, read, asked };
}
(async () => {
  let n = 0;
  const test = async (name, fn) => { await fn(); n++; };
  const ME = { id: 1 };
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
    const says = require('./portfolio').pmsSays;
    for (const w of ['ACTIVE', 'active', 'COMPLETED', 'Listed', 'connected', '', undefined]) assert.strictEqual(says(w), 'live', String(w));
    for (const w of ['INACTIVE', 'unlisted', 'Not listed', 'ERROR', 'disconnected', 'Rejected', 'paused']) assert.strictEqual(says(w), 'off', w);
    for (const w of ['pending', 'PENDING_REVIEW', 'in review', 'syncing']) assert.strictEqual(says(w), 'attention', w);
  });
  await test('Genie is switched by whoever made the connection and whoever runs a space it is shared with, and by nobody who only reads it', async () => {
    const conns = [{ id: 11, spaces: [50] }, { id: 12, own: true, spaces: [] }, { id: 13, spaces: [51] }], may = async id => require('./portfolio').theirs(conns, await spaces.of({ id })).map(c => c.id);
    assert.deepStrictEqual(await may(1), [11, 12], 'runs the space, and made the other'); assert.deepStrictEqual(await may(2), [12], 'a member of the space reads it, and switches nothing'); assert.deepStrictEqual(await may(9), [11, 12, 13], 'a site administrator');
    const { p } = make(); assert.strictEqual((await p.listings(ME)).can, undefined, 'the page is told it is not theirs to switch');
  });
  // What two connections brought in, as links of a stand-in ledger: the questions the store asks of it are answered from the list
  function ledger(more = () => {}) {
    const F = { Nickname: 301, CheckInDate: 302, CheckOutDate: 303, GuestName: 304, OwnerRevenue: 305, Active: 306, Listed: 307, CalendarBlocks: 308, Currency: 309, Street: 310, Timezone: 311 }, C = { ListingTags: 401, ReservationStatus: 402, ListingType: 403 }, GENIE = 500, SAME = 600, PRICE = 601, CALENDAR = 602, INC = 4230;
    const names = { 411: 'Zone: VA', 412: 'Sea view', 421: 'Confirmed', 422: 'Canceled', 431: 'Multi-Unit', 432: 'Sub-Unit' }, links = [], handle = id => 'S' + String(id).padStart(14, '0');
    const link = (a, b, more = {}) => links.push({ id: 1000 + links.length, type: INC, entity_in: a, entity_out: b, creator: 11, num: null, value: null, ...more });
    for (const [c, os] of [[401, [411, 412]], [402, [421, 422]], [403, [431, 432]]]) for (const o of os) link(c, o, { creator: 1 });
    const put = (kind, id, pms, fields, under = [], by = 11) => { link(KIND[kind], id, { num: id, value: pms + '\nprint', creator: by }); for (const [k, v] of Object.entries(fields)) link(F[k], id, { value: String(v), creator: by }); for (const u of under) link(u, id, { creator: by }); };
    const q = async (sql, args) => {
      const inc = (list, x) => [].concat(list).map(Number).includes(x);
      if (/AS born, c\.id/.test(sql)) return [['genieactivated', GENIE], ['genieuseractivated', 501], ['samerentalunit', SAME], ['mirrorpricing', PRICE], ['calendarsync', CALENDAR]].filter(([b]) => args[0].includes('@' + b)).map(([b, id]) => ({ born: b, id, live: true }));
      if (/max\(id\)/.test(sql)) return [{ id: 100 }];
      if (/SELECT DISTINCT l\.entity_out AS id/.test(sql)) return [...new Set(links.filter(l => l.num !== null && inc(args[0], l.entity_in) && inc(args[1], l.creator)).map(l => l.entity_out))].map(id => ({ id }));
      if (/u\.name FROM mench\.links l JOIN mench\.entities u/.test(sql)) return links.filter(l => inc(args[0], l.entity_in)).map(l => ({ ...l, name: names[l.entity_out] }));
      if (/c\.time FROM mench\.links l JOIN mench\.chains c/.test(sql)) return links.filter(l => inc(args[0], l.entity_in) && l.type === args[1] && (!args[2] || (inc(args[0], l.entity_out) && args[2].includes(l.value)))).map(l => ({ ...l, time: '2026-12-01' }));
      if (/SELECT id, handle, name, coalesce\(cover/.test(sql)) return args[0].map(id => ({ id, handle: 'E' + id, name: { 1: 'Ana', 11: 'Mine', 13: 'Theirs' }[id], cover: '' }));
      if (/^SELECT split_part/.test(sql)) return links.filter(l => l.num !== null && l.entity_in === args[0] && inc(args[1], l.creator) && args[2].includes(l.value.split('\n')[0])).map(l => ({ id: l.value.split('\n')[0], entity_out: l.entity_out }));
      if (/SELECT id, handle FROM mench\.entities/.test(sql)) return args[0].map(id => ({ id, handle: names[id] || handle(id) }));
      if (/AS way, l\.entity_out AS id/.test(sql)) return links.filter(l => l.value !== null && l.value.trim() && inc(args[0], l.entity_in) && inc(args[1], l.entity_out) && inc(args[2], l.creator)).map(l => ({ way: l.entity_in, id: l.entity_out }));
      if (/l\.value IS NULL AND l\.entity_in IS NOT NULL/.test(sql)) return links.filter(l => l.value === null && inc(args[0], l.entity_out) && inc(args[1], l.creator));
      if (/l\.num IS NOT NULL/.test(sql)) return links.filter(l => l.num !== null && inc(args[0], l.entity_out) && inc(args[1], l.entity_in) && inc(args[2], l.creator));
      if (/l\.creator, l\.value FROM mench\.links/.test(sql)) return links.filter(l => l.value !== null && l.num === null && inc(args[0], l.entity_out) && inc(args[1], l.entity_in) && inc(args[2], l.creator)).reverse();
      return [];
    };
    // two listings of one home, each blocked while the other is booked; a house of two rooms; one that is turned off; and one of a connection somebody else runs
    put('Listings', 101, 'pFam', { Nickname: 'Home, family', Active: 'yes', Currency: 'CAD', CalendarBlocks: '2026-12-24 2027-01-02 owner r1 -' }, [411]);
    put('Listings', 102, 'pPar', { Nickname: 'Home, party', Active: 'yes', Listed: 'no', Currency: 'CAD', CalendarBlocks: '* 2026-11-30 limit - -\n2026-12-24 2027-01-02 linked r1 pFam\n2027-01-04 2027-01-05 linked - pFam\n2026-12-28 2026-12-29 hand - - Painters in\n2027-01-10 * closed - -' }, [411, 412]);
    put('Listings', 103, 'pHouse', { Nickname: 'House', Active: 'yes', Currency: 'CAD', Street: '1 Main Street' }, [431]); put('Listings', 104, 'pRoom', { Nickname: 'Room 1', Active: 'yes', Currency: 'CAD' }, [432, 103]);
    put('Listings', 105, 'pOff', { Nickname: 'Turned off', Active: 'no', Currency: 'CAD' }); put('Listings', 106, 'pTheirs', { Nickname: 'Theirs', Active: 'yes' }, [], 13);
    const stay = (id, pms, a, z, pay, on, status = 421, by = 11) => put('Reservations', id, pms, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z, Currency: 'CAD', ...(pay === null ? {} : { OwnerRevenue: pay }) }, [...on, status], by);
    stay(201, 'r1', '2026-12-24', '2027-01-03', '900.5', [101]); stay(202, 'r2', '2026-12-05', '2026-12-07', '200', [103, 104]); stay(203, 'r3', '2026-12-31', '2027-02-02', null, [103]); stay(204, 'r4', '2026-12-06', '2026-12-09', '300', [101], 422); stay(205, 'r5', '2026-12-06', '2026-12-09', '300', [106], 421, 13);
    for (const id of [101, 102, 103, 105, 106]) link(GENIE, id, { creator: 1 });
    // the home listed twice is mapped, and somebody who reads another connection alone says so of one more; its price and its calendar are linked where they are kept, the price said once more by a
    // connection that is no longer there; a house closes with its room, one that is turned off with another space's; and a value that is none of these ties nothing
    link(101, 102, { value: '@' + SAME, creator: 1 }); link(105, 101, { value: '@' + SAME, creator: 66 }); link(101, 102, { value: '@' + PRICE }); link(101, 102, { value: '@' + PRICE, creator: 12 });
    link(102, 101, { value: '@' + CALENDAR }); link(101, 102, { value: '@' + CALENDAR }); link(103, 104, { value: '@' + CALENDAR }); link(106, 105, { value: '@' + CALENDAR, creator: 1 }); link(101, 105, { value: 'the same', creator: 1 });
    more({ put, link, links });
    const engine = { ids: async () => ({ ready: true, kind: new Map(Object.entries(KIND)), field: new Map(Object.entries(F)), choice: new Map(Object.entries(C)) }) };
    return require('./portfolio')({ q, pool: null, engine, readable: async m => [{ id: 11, handle: 'Mine', name: 'Mine', spaces: [50], app: { name: 'Guesty' }, kin: [12] }, { id: 13, handle: 'Theirs', name: 'Theirs', spaces: [51] }].filter(c => m.id !== 66 || c.id === 13), Say: class extends Error {}, Refuse: class extends Error {} });
  }
  await test('Multi Calendar draws the nights a listing is blocked: which reservation of a linked listing blocks them, and never its own twice', async () => {
    const r = await ledger().reservations(ME, { view: 'calendar', status: 'booked', every: true, from: '2026-12-20', days: '30' }), lane = t => r.lanes.find(l => l.t === t);
    assert.deepStrictEqual(lane('Home, family').bars.map(b => [b.in, b.out]), [['2026-12-24', '2027-01-03']]); assert.deepStrictEqual(lane('Home, family').blocks, [], 'its own booking is its bar');
    const [linked, over, hand, closed, ...more] = lane('Home, party').blocks; assert.deepStrictEqual(more, [], 'one that ended before these days is not among them');
    assert.deepStrictEqual([linked.why, linked.a, linked.z, linked.of, linked.guest, linked.in, linked.out], ['linked', '2026-12-24', '2027-01-02', 'Home, family', 'Guest 201', '2026-12-24', '2027-01-03']); assert.ok(linked.stay && linked.oh);
    assert.deepStrictEqual([over.why, over.of, over.stay], ['linked', 'Home, family', undefined], 'one a rule carried over from a block set by hand says the listing it was set on');
    assert.deepStrictEqual([hand.why, hand.note, hand.of], ['hand', 'Painters in', undefined]); assert.deepStrictEqual([closed.a, closed.z], ['2027-01-10', '']);
  });
  await test('each row of it says how it stands with its PMS and its tags, and a listing turned off there is given only where all are asked for', async () => {
    const p = ledger(), all = await p.reservations(ME, { view: 'calendar', every: true, from: '2026-12-20', days: '14' }), row = t => all.lanes.find(l => l.t === t);
    assert.deepStrictEqual(all.lanes.map(l => l.t), ['Home, family', 'Home, party', 'House', 'Room 1', 'Theirs', 'Turned off']); assert.deepStrictEqual([row('Turned off').inactive, row('Home, party').unlisted, row('House').inactive], [true, true, undefined]);
    assert.deepStrictEqual(all.tags, [{ id: 412, name: 'Sea view' }, { id: 411, name: 'Zone: VA' }]); assert.deepStrictEqual(row('Home, party').tags, [411, 412]);
    assert.ok(!(await p.reservations(ME, { view: 'calendar', from: '2026-12-20', days: '14' })).lanes.some(l => l.t === 'Turned off'));
  });
  await test('Users and Homeowners open on the ones Genie is on for where there are several, stay as they were left, and a guest follows the listing they booked', async () => {
    const world = (on, off = []) => ledger(({ put, link, links }) => { for (const id of [701, 702, 703]) put('TeamUsers', id, 'u' + id, {}); put('Guests', 801, 'g1', {}); put('Guests', 802, 'g2', {});
      link(801, 201); link(802, 204); link(802, 202); for (const id of on) link(501, id, { creator: 1 }); for (const l of off) links.splice(links.findIndex(x => x.entity_in === 500 && x.entity_out === l), 1); });
    const see = async (p, query) => { const r = await p.people(ME, query); return [r.view, r.rows.map(x => +x.h.slice(1)), r.kinds.find(k => k.kind === query.kind).n]; }, users = views => ({ kind: 'TeamUsers', views });
    const two = world([701, 702]); assert.deepStrictEqual(await see(two, users('')), ['on', [701, 702], 2]); assert.deepStrictEqual(await see(two, users('TeamUsers:all')), ['', [701, 702, 703], 3]); assert.deepStrictEqual(await see(two, users('TeamUsers:off')), ['off', [703], 1]);
    assert.deepStrictEqual(await see(two, { kind: 'TeamUsers' }), ['', [701, 702, 703], 3], 'an API that asks for all is given all'); assert.deepStrictEqual(await see(world([701]), users('')), ['', [701, 702, 703], 3], 'one alone does not hide the rest');
    assert.deepStrictEqual((await see(two, { kind: 'Guests', views: 'TeamUsers:off' }))[1], [801, 802]);
    const off = world([], [101]); assert.deepStrictEqual((await see(off, { kind: 'Guests', views: '' }))[1], [802], 'a listing turned off takes its guests with it, and not the ones of another');
    const g = async (p, id) => (await p.person(ME, 'S' + String(id).padStart(14, '0'))).person.g; assert.deepStrictEqual([await g(two, 801), await g(off, 801), await g(off, 802), await g(two, 703)], ['auto', 'away', 'auto', 'off']);
    assert.strictEqual((await off.genieFacts(ME, { reservation: 'S' + String(201).padStart(14, '0') })).listing.live, false, 'and Genie AI does not answer them');
  });
  await test('Arbitrage is given the listings a member may change, and each confirmed stay by its check-in, on the room it is in before its house', async () => {
    const p = ledger(), got = await p.payouts(ME, [500], { from: '2026-12-01', to: '2026-12-31' }), by = id => got.listings.find(l => l.id === id);
    assert.deepStrictEqual(got.listings.map(l => l.t), ['Home, family', 'Home, party', 'House', 'Room 1', 'Turned off'], 'none of a connection of a space they do not run'); assert.deepStrictEqual([by(104).up, by(103).multi, by(103).up, by(103).street], [103, true, 0, '1 Main Street']);
    assert.deepStrictEqual(got.stays.map(s => [s.listing, s.in, s.paid]), [[101, '2026-12-24', 900.5], [104, '2026-12-05', 200], [103, '2026-12-31', null]], 'a cancelled one earns nothing'); assert.strictEqual((await p.payouts(ME, [500], { from: '2026-12-20', to: '2026-12-31' })).first.get(104), '2026-12-05', 'the first check-in of a listing, though it was before'); assert.deepStrictEqual(got.links.map(l => l.listing), [101, 102, 105], 'what stands on a multi-unit is not given: its units are rented, not the house');
    assert.strictEqual((await p.payouts({ id: 77 }, [500])).any, false, 'whoever only reads them runs nothing');
  });
  await test('Mappings is given what ties two listings, each by what the value of an Include link says, with who wrote it', async () => {
    const p = ledger(), got = await p.linked(ME), says = got.links.map(l => [l.kind, l.a, l.b, l.by]);
    assert.deepStrictEqual(says, [['SameRentalUnit', 101, 102, 1], ['MirrorPricing', 101, 102, 11], ['CalendarSync', 102, 101, 11], ['CalendarSync', 101, 102, 11], ['CalendarSync', 103, 104, 11], ['CalendarSync', 106, 105, 1]], 'not from whoever does not read both, nor from a connection another took the place of');
    assert.deepStrictEqual(got.ties.map(l => [l.kind, l.a, l.b]), [['SameRentalUnit', 101, 102]], 'what members say of them besides'); assert.deepStrictEqual(got.ends.map(l => [l.id, l.t, l.off]), [[106, 'Theirs', undefined]], 'the listing at the other end, though it is not theirs to change');
    assert.deepStrictEqual([...got.by].map(([id, u]) => [id, u.name, u.app]), [[1, 'Ana', ''], [11, 'Mine', 'Guesty']]); assert.deepStrictEqual(Object.keys(got).sort(), ['any', 'by', 'called', 'ends', 'links', 'listings', 'over', 'priced', 'ties']); assert.deepStrictEqual([got.priced.map(l => [l.a, l.b]), [...got.over], got.called(103)], [[[101, 102]], [[104, 103]], 'House']); assert.strictEqual((await p.linked({ id: 77 })).any, false);
    assert.deepStrictEqual((await p.payouts(ME, [500])).ties.length, 1, 'and Arbitrage is given that too');
    const row = (await p.listings(ME)).listings.find(l => l.t === 'Home, party'); assert.ok(!row.parent && !row.up, 'what ties two listings makes neither a unit of the other');
  });
  await test('Access is given who arrives in the coming days, day by day, with which ways in say something for them, and never what they say', async () => {
    const real = Date.now; Date.now = () => Date.parse('2026-12-23T20:00:00Z');
    try {
      const p = ledger(({ put, link }) => {
        put('Guests', 801, 'g1', { }); for (const id of [201, 206]) link(801, id);      // the guest of the 24th stays on with a new reservation: they are inside already
        put('Reservations', 206, 'r6', { GuestName: 'Guest 206', CheckInDate: '2027-01-03', CheckOutDate: '2027-01-05' }, [101, 421]); put('Reservations', 207, 'r7', { GuestName: 'Guest 207', CheckInDate: '2026-12-26', CheckOutDate: '2026-12-27' }, [103, 104, 421]);
        put('Reservations', 208, 'r8', { GuestName: 'Guest 208', CheckInDate: '2026-12-26', CheckOutDate: '2026-12-29' }, [102, 422]); put('Reservations', 209, 'r9', { GuestName: 'Guest 209', CheckInDate: '2026-12-27', CheckOutDate: '2026-12-29' }, [105, 421]);
        link(900, 101, { value: 'the box beside the door' }); link(901, 103, { value: ' ' }); link(902, 103, { value: 'side door' }); link(901, 207, { value: '1' }); link(900, 104, { value: 'x', creator: 77 }); });
      const got = await p.arrivals(ME, { days: 11, ways: [900, 901, 902] });
      assert.deepStrictEqual(got.rows.map(x => [x.guest, x.in, x.nights, x.listing.t, x.given, x.ways]), [['Guest 201', '2026-12-24', 10, 'Home, family', true, [900]], ['Guest 207', '2026-12-26', 1, 'Room 1', true, [901, 902]], ['Guest 209', '2026-12-27', 2, 'Turned off', true, []], ['Guest 203', '2026-12-31', 33, 'House', false, [902]]],
        'a room has the ways of its house; one that was called off does not arrive; what a stranger wrote is no way in');
      assert.ok(!JSON.stringify(got).includes('side door')); assert.deepStrictEqual((await p.arrivals(ME, { days: 2, ways: [] })).rows.map(x => x.guest), ['Guest 201'], 'and no further than the days asked for');
    } finally { Date.now = real; }
  });
  await test('what day it is at a home: by its own time zone, a room by its house\'s, one that says none by that of the space its connection is shared with', async () => {
    const zones = require('./zones'), real = Date.now, ms = Date.parse('2026-12-08T07:30:00Z');      // half past midnight on the 8th in Vancouver, half past eleven on the 7th in Los Angeles
    zones.stub({ site: 'America/Vancouver', own: { 50: 'America/Cancun' } }); Date.now = () => ms;
    try {
      const p = ledger(({ link }) => { for (const [id, value] of [[101, 'America/Vancouver'], [103, 'America/Los_Angeles'], [105, 'Nowhere/Land']]) link(311, id, { value }); }), rows = (await p.genieChoices(ME, null, { next: true })).rows, by = Object.fromEntries(rows.map(r => [r.t, r]));
      assert.deepStrictEqual(['Home, family', 'Home, party', 'House', 'Room 1', 'Turned off', 'Theirs'].map(t => [t, by[t].day]), [['Home, family', '2026-12-08'], ['Home, party', '2026-12-08'], ['House', '2026-12-07'], ['Room 1', '2026-12-07'], ['Turned off', '2026-12-08'], ['Theirs', '2026-12-08']]);
      assert.deepStrictEqual([by['Room 1'].next, by['Home, family'].next], ['2026-12-07', '2027-01-03'], 'who leaves on the 7th leaves today there, though it is over in Vancouver');
      const book = await p.checkoutBook(ME); assert.deepStrictEqual(book.listings.map(l => [l.title, l.zone]), [['Home, family', 'America/Vancouver'], ['Home, party', 'America/Cancun'], ['House', 'America/Los_Angeles'], ['Room 1', 'America/Los_Angeles'], ['Turned off', 'America/Cancun'], ['Theirs', 'America/Vancouver']]);
      assert.deepStrictEqual((await p.genieStays(ME, by['Room 1'].h)).map(x => x.out), ['2026-12-07']); assert.deepStrictEqual((await p.parked(ME)).rows.map(x => [x.multi.t, x.day]), [['House', '2026-12-07']]);
      assert.deepStrictEqual(await p.zonesNear(ME), ['America/Vancouver', 'America/Los_Angeles'], 'offered where the time zone of a space is chosen'); assert.deepStrictEqual(await ledger().zonesNear(ME), [], 'and none while nothing is read');
      const plain = Object.fromEntries((await ledger().genieChoices(ME)).rows.map(r => [r.t, r.day])); assert.strictEqual(plain.House, undefined, 'said only where the days are asked for');
    } finally { Date.now = real; zones.stub(); }
  });
  await test('a listing Genie is off for can be mapped and rented too, and says so; a price or a calendar is shown only where Genie is on for one of the two', async () => {
    const p = ledger(({ put, link }) => { for (const id of [107, 108]) put('Listings', id, 'p' + id, { Nickname: 'Quiet ' + id, Active: 'yes', Currency: 'CAD' }); link(107, 108, { value: '@602' }); link(107, 101, { value: '@602' }); link(107, 108, { value: '@600', creator: 1 }); }), got = await p.linked(ME), of = id => got.listings.find(l => l.id === id);
    assert.deepStrictEqual([of(107).off, of(108).off, of(101).off], [true, true, undefined]); assert.deepStrictEqual(got.links.filter(l => l.a === 107).map(l => [l.kind, l.b]).sort(), [['CalendarSync', 101], ['SameRentalUnit', 108]]); assert.ok((await p.payouts(ME, [500])).listings.some(l => l.id === 107 && l.off));
  });
  // Genie AI: what it is told of a property and a stay, by who the guest is
  const G = require('./portfolio').genie, TODAY = '2026-12-16', under = (tier, keys) => keys.split(' ').map(key => ({ key, tier, name: key }));
  // which field is told to whom, as the ledger lists them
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
  await test('nothing is read of the ledger that will not be told', async () => {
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
  await test('who is told a field is the ledger\'s to say, but for where a home is and what lets someone in: those open no earlier, wherever somebody places them', async () => {
    const list = G.list([...under('anyone', 'KeyCode CheckInInstructions Address PostalCode Title HostPayout'), ...under('confirmed', 'Title TotalPaid'), ...under('nobody', 'City')]);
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
    const list = G.list(under('anyone', 'Title GuestsIncluded ExtraPersonFee HouseManual')), place = (more, booked = false) => G.told({ list, lf: { ...LF, HouseManual: 'The heat is by the door.', ...more }, bf: booked ? BF('2026-12-17', '2026-12-20') : null, bo: { ReservationStatus: ['Confirmed'] }, today: TODAY }).place.map(x => x[0] + ': ' + x[1]);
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
    const p = ledger(({ put }) => { const stay = (id, a, z, on, status = 421) => put('Reservations', id, 'b' + id, { GuestName: 'Guest ' + id, CheckInDate: a, CheckOutDate: z }, [...on, status]);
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
  console.log('portfolio: ' + n + ' tests passed');
})().catch(e => { console.error('portfolio: FAILED', e); process.exit(1); });
