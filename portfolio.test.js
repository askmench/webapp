// The store of what connections brought in reads its small part first (portfolio.js, FIRST; Shervin, 13 December 2026,
// 4:26 pm: "when I click on the listings app, it takes so long to load"). A stand-in ledger that takes its time: the
// people and the bookings are slow to list, the listings quick, as on the real one (25,000, 27,000 and 600 objects).
const assert = require('assert');
const KIND = { Listings: 1, Reservations: 2, Guests: 3, TeamUsers: 4, HomeOwners: 5, Vendors: 6, PhoneBook: 7 }, SLOW = { 1: 5, 2: 120, 3: 80 };
const wait = ms => new Promise(r => setTimeout(r, ms));
function make() {
  const read = [], asked = [];
  const q = async (sql, args) => {
    if (/SELECT DISTINCT l\.user_out AS id FROM mench\.links/.test(sql)) { const kind = Number(args[0][0]); asked.push(kind); await wait(SLOW[kind] || 5); return []; }      // the objects of a part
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
  // Genie AI (Shervin, 16 December 2026, 1:44 am): what it is told of a property and a stay, by who the guest is
  const G = require('./portfolio').genie, TODAY = '2026-12-16';
  const LF = { Title: 'Suite 201', City: 'Vancouver', CheckInTime: '16:00', CheckOutTime: '11:00', HouseRules: 'No smoking.', CheckInInstructions: 'The lockbox is by the side door.', ListingNotes: 'Owner is away until March', CleaningInstructions: 'Two sets of linen', BasePrice: '210' };
  const LO = { PropertyType: ['Apartment'], RoomType: ['Entire home'], Amenities: ['Wifi', 'Washer'], ListingTags: ['VIP owner'] };
  const BF = (cin, cout) => ({ GuestName: 'Ana Lopez', ConfirmationCode: 'HM123', CheckInDate: cin, CheckOutDate: cout, Nights: '3', GuestsCount: '2', TotalPaid: '900', BalanceDue: '0', KeyCode: '4321', HostPayout: '700', CleaningNotes: 'Guest left a mess last time', GuestNotes: 'Complained twice', OtherNotes: 'x' });
  const told = (status, cin, cout) => { const r = G.told({ lf: LF, lo: LO, bf: status === null ? null : BF(cin, cout), bo: { ReservationStatus: status ? [status] : [], Channels: ['Airbnb'] }, guest: 'Ana Lopez', address: '5658 Elizabeth Street, Vancouver, BC V5Y 3J9', today: TODAY });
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
    const none = G.reads({ booked: false, phase: '' }), before = G.reads({ booked: true, phase: 'before' }), soon = G.reads({ booked: true, phase: 'soon' }), after = G.reads({ booked: true, phase: 'after' });
    assert.deepStrictEqual(none.stay, []); assert.ok(none.place.includes('HouseRules') && !has(none, 'PostalCode') && !has(none, 'CheckInInstructions') && !has(none, 'KeyCode'));
    assert.ok(before.stay.includes('TotalPaid') && has(before, 'PostalCode') && !has(before, 'KeyCode') && !has(before, 'CheckInInstructions'));
    assert.ok(has(soon, 'KeyCode') && has(soon, 'CheckInInstructions') && has(soon, 'PostalCode'));
    assert.ok(after.stay.includes('TotalPaid') && !has(after, 'KeyCode') && !has(after, 'CheckInInstructions') && !has(after, 'PostalCode'));
    for (const r of [none, before, soon, after]) for (const k of ['HostPayout', 'CleaningNotes', 'GuestNotes', 'OtherNotes', 'ListingNotes', 'CleaningInstructions', 'BasePrice']) assert.ok(!has(r, k), k);
  });
  await test('anyone is told what a listing says of itself; where it is and how to get in, only a confirmed guest near their stay', async () => {
    const lets = t => [t.s.has('Key code'), t.p.has('Check-in instructions'), t.p.has('Address')];
    const nobody = told(null);
    assert.strictEqual(nobody.stay, null); assert.deepStrictEqual(lets(nobody), [false, false, false]);
    assert.deepStrictEqual([nobody.p.get('Property type'), nobody.p.get('Check-out time'), nobody.p.get('House rules'), nobody.p.get('Amenities')], ['Apartment', '11:00', 'No smoking.', 'Wifi, Washer']);
    // who asked, holds the dates or has yet to pay, even for a stay that starts today: the dates they asked about, and no more
    for (const w of ['Inquiry', 'Reserved', 'Awaiting Payment', 'Canceled', 'Alteration']) { const t = told(w, '2026-12-16', '2026-12-19');
      assert.deepStrictEqual(lets(t), [false, false, false], w); assert.deepStrictEqual([...t.s.keys()], ['Guest', 'Booking status', 'Booked through', 'Check-in date', 'Check-out date', 'Nights', 'Guests'], w); assert.strictEqual(t.stay.booked, false); }
    const before = told('Confirmed', '2026-12-26', '2026-12-29'), soon = told('Confirmed', '2026-12-18', '2026-12-21'), during = told('Checked In', '2026-12-15', '2026-12-18'), after = told('Checked Out', '2026-12-10', '2026-12-13');
    assert.deepStrictEqual(lets(before), [false, false, true], 'ten days ahead: where it is, not how to get in');
    assert.deepStrictEqual([before.s.get('Confirmation code'), before.s.get('Paid so far'), before.p.get('Address')], ['HM123', '900', '5658 Elizabeth Street, Vancouver, BC V5Y 3J9']);
    assert.deepStrictEqual(lets(soon), [true, true, true]); assert.deepStrictEqual([soon.s.get('Key code'), soon.p.get('Check-in instructions')], ['4321', 'The lockbox is by the side door.']);
    assert.deepStrictEqual(lets(during), [true, true, true]);
    assert.deepStrictEqual(lets(after), [false, false, false], 'once the stay is over'); assert.strictEqual(after.s.get('Paid so far'), '900');
    // the team's own is told to nobody
    for (const t of [nobody, told('Inquiry', '2026-12-16', '2026-12-19'), before, soon, during, after]) for (const w of ['700', 'mess', 'Complained', 'Owner is away', 'linen', 'VIP owner', '210']) assert.ok(!t.all.includes(w), w);
  });
  await test('a custom field a project chose is told to whom its tier says, and to nobody under a word that is no tier', async () => {
    const at = (booked, phase) => ({ booked, phase });
    assert.deepStrictEqual(['anyone', 'confirmed', 'near', 'off', '', 'everyone'].map(t => G.may(t, at(false, ''))), [true, false, false, false, false, false]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'before'))), [true, true, false]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'soon'))), [true, true, true]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'during'))), [true, true, true]);
    assert.deepStrictEqual(['anyone', 'confirmed', 'near'].map(t => G.may(t, at(true, 'after'))), [true, false, false]);
    assert.deepStrictEqual(['confirmed', 'near'].map(t => G.may(t, at(true, ''))), [false, false], 'a confirmed booking with no dates');
    const also = { place: [{ name: 'Pool Information', value: 'Open 8 to 10.', tier: 'anyone' }, { name: 'Instructions Checkout', value: 'Leave the key on the table.', tier: 'confirmed' }, { name: 'Instructions Checkin', value: 'The fob is in lockbox 7.', tier: 'near' },
      { name: 'Unit Lockbox Code', value: '9988', tier: 'off' }, { name: 'Cleaning Budget Dollars', value: '85', tier: 'everyone' }, { name: 'Gym Information', value: '  ', tier: 'anyone' }], stay: [{ name: 'Purpose of your visit', value: 'Work', tier: 'confirmed' }] };
    const say = (status, cin, cout) => { const r = G.told({ lf: LF, lo: LO, bf: status === null ? null : BF(cin, cout), bo: { ReservationStatus: status ? [status] : [] }, guest: 'Ana', today: TODAY, also }); return { p: new Map(r.place), s: new Map(r.stay ? r.stay.facts : []), all: JSON.stringify(r) }; };
    const names = t => ['Pool Information', 'Instructions Checkout', 'Instructions Checkin'].map(k => t.p.has(k)).concat(t.s.has('Purpose of your visit'));
    assert.deepStrictEqual(names(say(null)), [true, false, false, false]);
    assert.deepStrictEqual(names(say('Inquiry', '2026-12-16', '2026-12-19')), [true, false, false, false]);
    assert.deepStrictEqual(names(say('Confirmed', '2026-12-26', '2026-12-29')), [true, true, false, true]);
    assert.deepStrictEqual(names(say('Confirmed', '2026-12-17', '2026-12-19')), [true, true, true, true]);
    assert.deepStrictEqual(names(say('Checked Out', '2026-12-10', '2026-12-13')), [true, false, false, false]);
    for (const t of [say(null), say('Confirmed', '2026-12-17', '2026-12-19')]) for (const w of ['9988', 'Lockbox Code', 'Cleaning Budget', 'Gym Information']) assert.ok(!t.all.includes(w), w);
  });
  // Shervin, 22 December 2026, 1:18 pm: "Fill the blanks in four skills. House manual, trash day, host name, luggage storage and next check-in time"
  await test('the house manual is told near the stay, the day of the trash to a confirmed guest, the host\'s name to anyone', async () => {
    const lf = { ...LF, HouseManual: 'The heater knob is behind the sofa.', TrashCollectedOn: 'Tuesdays, blue bin.', HostName: 'Shervin' };
    const say = (status, cin, cout, beside) => { const r = G.told({ lf, lo: LO, bf: status === null ? null : BF(cin, cout), bo: { ReservationStatus: status ? [status] : [] }, guest: 'Ana', today: TODAY, beside }); return { p: new Map(r.place), s: new Map(r.stay ? r.stay.facts : []) }; };
    const has = t => ['Host name', 'Trash collected on', 'House manual'].map(k => t.p.has(k));
    assert.deepStrictEqual([has(say(null)), has(say('Inquiry', '2026-12-16', '2026-12-19')), has(say('Confirmed', '2026-12-26', '2026-12-29')), has(say('Confirmed', '2026-12-18', '2026-12-21')), has(say('Checked Out', '2026-12-10', '2026-12-13'))],
      [[true, false, false], [true, false, false], [true, true, false], [true, true, true], [true, false, false]]);
    for (const [phase, want] of [['before', [true, false]], ['soon', [true, true]], ['after', [false, false]]]) { const r = G.reads({ booked: true, phase }); assert.deepStrictEqual(['TrashCollectedOn', 'HouseManual'].map(k => r.place.includes(k)), want, phase); }
    // the nights around the stay: only for a confirmed one that is not over
    const beside = { before: 'no booking in the unit', after: 'another guest stays in the unit' }, t = say('Confirmed', '2026-12-26', '2026-12-29', beside);
    assert.deepStrictEqual(['The night before check-in', 'The night after check-out', 'Next check-in time'].map(k => t.s.get(k)), ['no booking in the unit', 'another guest stays in the unit', '16:00']);
    for (const x of [say('Inquiry', '2026-12-26', '2026-12-29', beside), say('Checked Out', '2026-12-10', '2026-12-13', beside)]) assert.ok(!x.s.has('The night before check-in') && !x.s.has('Next check-in time'));
  });
  // what an extra guest costs is each listing's own to say (22 December 2026: 99 of the 124 homes hold a price, and no two skills named the same one)
  await test('what one more guest costs is told as the listing says it, and a price of 0 is not a price', async () => {
    const say = more => new Map(G.told({ lf: { ...LF, ...more }, lo: LO, today: TODAY }).place), PRICE = 'Price of each extra guest, for each night', IN = 'Guests the price includes';
    const t = say({ ExtraPersonFee: '30', GuestsIncluded: '2', Currency: 'CAD', Bedrooms: '0' });
    assert.deepStrictEqual([t.get(PRICE), t.get(IN), t.get('Currency of its prices'), t.get('Bedrooms')], ['30', '2', 'CAD', '0'], 'and a studio still has 0 bedrooms');
    const none = say({ ExtraPersonFee: '0', GuestsIncluded: '0' }); assert.ok(!none.has(PRICE) && !none.has(IN));
    assert.ok(['ExtraPersonFee', 'GuestsIncluded'].every(k => G.reads().place.includes(k)), 'and both are read for it');
  });
  await test('who stays there the night before and the night after a stay; what is not known is said so', async () => {
    const at = { from: '2026-12-20', to: '2026-12-23' }, is = o => { const b = G.beside({ ...at, ...o }); return [b.before, b.after].map(w => /^another/.test(w) ? 'taken' : /^no booking/.test(w) ? 'free' : 'unknown'); };
    assert.deepStrictEqual(is({}), ['free', 'free']);
    assert.deepStrictEqual(is({ stays: [{ in: '2026-12-17', out: '2026-12-20' }] }), ['taken', 'free'], 'someone leaves on the day they come');
    assert.deepStrictEqual(is({ stays: [{ in: '2026-12-23', out: '2026-12-26' }] }), ['free', 'taken'], 'someone comes on the day they leave');
    assert.deepStrictEqual(is({ stays: [{ in: '2026-12-10', out: '2026-12-19' }, { in: '2026-12-24', out: '2026-12-26' }] }), ['free', 'free']);
    assert.deepStrictEqual(is({ loose: [{ in: '2026-12-18', out: '2026-12-20' }] }), ['unknown', 'free'], 'a booking of the multi-unit that no unit was given yet');
    assert.deepStrictEqual(is({ multi: true, stays: [] }), ['unknown', 'unknown'], 'the stay itself has no unit yet');
    assert.strictEqual(G.beside({ from: '', to: '' }), null);
  });
  console.log('portfolio: ' + n + ' tests passed');
})().catch(e => { console.error('portfolio: FAILED', e); process.exit(1); });
