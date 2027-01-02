// Tests for the PMS import that need no database: the one shape every PMS is brought into (apps/3900164.pmsmodel.js), what a record
// weighs and how a value is written (apps/3900164.pmsimport.js), and how Guesty's answers are brought into that shape and read whole
// (apps/43017.js). What the import writes is checked against a database, not here. Run: node apps/3900164.pmsimport.test.js
'use strict';
const assert = require('assert');
const M = require('./3900164.pmsmodel');
const { weigh, say, sameName, realEmail, realPhone, names, inert, cut, PART, tiesDue, addMany } = require('./3900164.pmsimport');
const guesty = require('./43017');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
function clock() { let t = 1700000000000; return { now: () => t, sleep: async ms => { t += Math.max(0, Math.ceil(ms)); } }; }
const answer = (status, body, headers = {}) => ({ status, headers: { get: k => headers[String(k).toLowerCase()] ?? null }, text: async () => typeof body === 'string' ? body : JSON.stringify(body) });
function stub(c, routes) {
  const calls = [];
  return { calls, fetch: async url => { const u = new URL(url), call = { path: u.pathname.replace('/v1', ''), query: Object.fromEntries(u.searchParams) }; calls.push(call); return (await routes(call)) || answer(404, { error: 'not found' }); } };
}
const kindOf = (g, born) => g.kinds.find(k => k.born === born);
const drain = async gen => { const out = []; for await (const rows of gen) out.push(...rows); return out; };

(async () => {

  await test('a value is written as it reads: Yes or No, a number, a list with commas, nothing for what holds nothing', () => {
    assert.deepStrictEqual([say(true), say(false), say(0), say(12.5), say(''), say(null), say(undefined), say({ a: 1 }), say(['a', '', 'b', 3]), say('  two\r\nlines ')], ['Yes', 'No', '0', '12.5', '', '', '', '', 'a, b, 3', 'two\nlines']);
    assert.strictEqual(say('x'.repeat(20000)).length, 16000);
    // a cut never leaves half a character, and a zero byte never reaches a value
    const cut = say('a'.repeat(15999) + '🏡');
    assert.ok(cut.length === 15999 && !/[\ud800-\udfff]/.test(cut));
    assert.strictEqual(say('a\u0000b'), 'ab');
    assert.deepStrictEqual(names(['Wifi', ' wifi ', '', null, 'Hot  tub', 'x'.repeat(100)]).map(n => n.length > 20 ? n.length : n), ['wifi', 'Hot tub', 80]);
  });

  await test('what a record would write is counted as the import writes it, and how many entities its holders are placed over', () => {
    assert.deepStrictEqual(weigh('Guests', { id: 'g', fields: { FullName: 'A B', Email: 'a@b.co', Phone: '', Notes: null, ReturningGuest: false } }), { entities: 1, links: 4, held: 1 });      // its place under the kind and three values; each holder of the run then holds the one entity
    assert.deepStrictEqual(weigh('Listings', { id: 'l', fields: { Title: 'T' }, options: { ListingTags: ['a', 'A', 'b'], Amenities: [] }, links: { HomeOwners: ['o1', 'o1', 'o2'], Listings: [undefined] }, custom: [{ id: 'f', value: 'v' }, { id: 'g', value: '' }] }), { entities: 1, links: 7, held: 1 });
    assert.deepStrictEqual([weigh('ListingTags', { id: 't', name: 't' }), weigh('ListingCustomFields', { id: 'f', name: 'f' }), weigh('PMSAccount', { id: 'a', fields: { AccountName: 'x', AccountCurrency: 'CAD' } })], [{ entities: 1, links: 1, held: 1 }, { entities: 1, links: 3, held: 1 }, { entities: 0, links: 2, held: 0 }]);      // the account's values sit on the connection, which its holders hold already
    assert.deepStrictEqual(weigh('Nope', {}), { entities: 0, links: 0, held: 0 });
  });

  await test('two linked listings: what a pricing tool says is the whole of it, and a calendar rule ends only once its first listing is booked and the other stays open', () => {
    const of = id => ({ A: 1, B: 2, C: 3 })[id], names = new Map([['@90', 'MirrorPricing']]), at = (id, a, b, value = '@90') => ({ id, a, b, value }), rec = (id, leads, booked) => ({ id, ties: { MirrorPricing: leads }, booked });
    assert.deepStrictEqual(tiesDue([rec('A', []), rec('B', ['A']), rec('C', ['A', 'gone', 'C'])], [], names, of), { add: [{ a: 1, b: 2, value: '@90' }, { a: 1, b: 3, value: '@90' }], ended: [], stand: 2 }, 'one this connection did not bring in, and the listing itself, tie nothing');
    assert.deepStrictEqual(tiesDue([rec('A', []), rec('B', ['A'])], [at(10, 1, 2), at(11, 1, 2), at(12, 2, 1), at(13, 1, 3)], names, of), { add: [], ended: [11, 12, 13], stand: 1 }, 'the one that stands is kept; one said twice, one it says no more and one of a listing it lists no more ended');
    assert.deepStrictEqual(tiesDue([rec('B', ['A'])], [at(13, 1, 3)], names, of, true), { add: [{ a: 1, b: 2, value: '@90' }], ended: [], stand: 2 }, 'a record read by itself says nothing of the others');
    const calendar = (a, b) => tiesDue([rec('A', [], a), rec('B', b, false)], [at(10, 1, 2)], names, of);
    assert.deepStrictEqual(calendar(true, ['A']).ended, []); assert.deepStrictEqual(calendar(false, []).ended, [], 'while the first is not booked nothing says it ended'); assert.deepStrictEqual(calendar(true, []).ended, [10]);
    assert.deepStrictEqual(tiesDue([rec('B', [], false)], [at(10, 1, 2), at(13, 1, 3)], names, of), { add: [], ended: [], stand: 2 }, 'nor where the first was not read, or the other was not');
    assert.deepStrictEqual(tiesDue([{ id: 'A', ties: { CalendarSync: ['B'] }, booked: true }], [], new Map([['@91', 'CalendarSync'], ['@90', 'MirrorPricing']]), of).add, [{ a: 2, b: 1, value: '@91' }]);
  });

  await test('two records are one person only on a real address or number and a name that can be theirs', () => {
    assert.ok(sameName('John Smith', 'john  SMITH') && sameName('John Smith', 'John A. Smith') && sameName('José García', 'Jose Garcia') && sameName('Smith', 'John Smith') && sameName('', 'Anyone'));
    assert.ok(!sameName('John Smith', 'Jane Smith') && !sameName('John Smith', 'John Jones'));
    assert.ok(realEmail('a@stays.test') && !realEmail('abc123@guest.airbnb.com') && !realEmail('x@guest.booking.com') && !realEmail('noreply@host.com') && !realEmail('no-email@x.com') && !realEmail('a@example.com') && !realEmail(null));
    assert.deepStrictEqual(['a@messages.homeaway.com', 'ab.c@m.expediapartnercentral.com', 'x@reply.guesty.com', 'qr5t@privaterelay.appleid.com', 'n/a@host.com', 'no_reply+7@host.com', 'x@host.invalid', 'NULL@host.com', 'x@mail-relay.host.com'].filter(realEmail), [], 'one a booking site or a mail service stands in with, and one that is nobody\'s');
    assert.deepStrictEqual(['nora@vrbo-fans.com', 'test.kitchen@host.com', 'nonna@host.com', 'at@host.com', 'maria.invalida@host.com', 'guest@airbnb-lover.com'].filter(e => !realEmail(e)), [], 'a word inside a name says nothing');
    assert.ok(realPhone('+16045551234') && !realPhone('+10000000000') && !realPhone('+1111111111') && !realPhone(''));
  });

  const g = guesty({ fetch: async () => { throw new Error('no network in this test'); } });
  await test('a Guesty listing is brought into the one shape: what it is, its choices, what it belongs to and its own fields', () => {
    const rec = kindOf(g, 'Listings').shape({ _id: 'l1', title: 'Loft', nickname: 'LOFT', type: 'MTL_CHILD', mtl: { p: 'parent1' }, active: false, isListed: true, tags: ['VIP', ' Downtown '], amenities: ['Wifi'], propertyType: 'apartment', roomType: 'Entire home/apt',
      address: { full: '1 Example St', city: 'Vancouver', zipcode: 'V5Y', lat: 49.2 }, prices: { cleaningFee: 0, currency: 'CAD', weeklyPriceFactor: 0.9 }, terms: { minNights: 2 }, publicDescription: { summary: 'Nice.' }, owners: ['o1', { _id: 'o2' }],
      integrations: [{ platform: 'airbnb2', externalId: '9007199254740993' }, { platform: 'bookingCom', bookingCom: { hotelId: 77 } }, { platform: 'homeaway2', externalUrl: 'https://www.vrbo.com/123' }], pictures: [{ original: 'https://img/1.jpg' }, { large: 'https://img/2.jpg' }],
      customFields: [{ fieldId: 'f1', value: 'short…', fullText: 'the whole text' }, { fieldId: 'f2', value: 4 }], calendarRules: { anything: 1 } });
    assert.strictEqual(rec.id, 'l1');
    assert.deepStrictEqual([rec.fields.Title, rec.fields.Nickname, rec.fields.Active, rec.fields.Listed, rec.fields.City, rec.fields.PostalCode, rec.fields.Latitude, rec.fields.CleaningFee, rec.fields.Currency, rec.fields.WeeklyFactor, rec.fields.MinNights, rec.fields.Summary],
      ['Loft', 'LOFT', false, true, 'Vancouver', 'V5Y', 49.2, 0, 'CAD', 0.9, 2, 'Nice.']);
    assert.deepStrictEqual([rec.fields.AirbnbLink, rec.fields.BookingLink, rec.fields.VrboLink, rec.fields.Pictures], ['https://www.airbnb.com/rooms/9007199254740993', 'ID: 77', 'https://www.vrbo.com/123', 'https://img/1.jpg\nhttps://img/2.jpg']);
    assert.deepStrictEqual(rec.options, { ListingType: ['Sub-Unit'], PropertyType: ['Apartment'], RoomType: ['Entire Home/Apt'], ListingTags: ['VIP', 'Downtown'], Amenities: ['Wifi'], Channels: ['Airbnb', 'Booking.com', 'Vrbo'] });
    assert.deepStrictEqual(rec.links, { HomeOwners: ['o1', 'o2'], Listings: ['parent1'] });
    assert.deepStrictEqual(rec.custom, [{ id: 'f1', value: 'the whole text' }, { id: 'f2', value: 4 }], 'a long text is taken whole');
    for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf('Listings').includes(key), key + ' is not a field of a listing');
    for (const key of Object.keys(rec.options)) assert.ok(M.choiceOf.has(key));
  });

  await test('a Guesty booking carries its money, its guest\'s name, its listing and its guest, and never a passport', () => {
    const rec = kindOf(g, 'Reservations').shape({ reservationId: 'r1', confirmationCode: 'HMX', status: 'awaiting_payment', guestId: 'g1', listingId: 'l1', source: 'Booking.com', channel: 'bookingCom', checkInDate: '2026-12-10', numberOfNights: 4, guestsCount: 3,
      numberOfGuests: { numberOfAdults: 2, numberOfChildren: 1 }, createdAt: '2026-01-01T00:00:00Z', cancelationReason: 'Changed plans', notes: { guestNotes: 'Anniversary', keyCode: '4411' }, customFields: [{ _id: 'x', fieldId: 'f9', value: 'cash' }],
      money: { currency: 'USD', fareAccommodation: 400, hostPayout: 380.5, balanceDue: 0, isFullyPaid: true }, guest: { _id: 'g1', fullName: 'Ann Lee', email: 'ann@x.co', passportNumber: 'P1234567', identityNumber: 'ID999' } });
    assert.deepStrictEqual([rec.id, rec.fields.ConfirmationCode, rec.fields.GuestName, rec.fields.CheckInDate, rec.fields.Nights, rec.fields.Adults, rec.fields.Children, rec.fields.Currency, rec.fields.HostPayout, rec.fields.BalanceDue, rec.fields.FullyPaid, rec.resting.FullyPaid, rec.fields.KeyCode, rec.fields.CancellationReason],
      ['r1', 'HMX', 'Ann Lee', '2026-12-10', 4, 2, 1, 'USD', 380.5, 0, undefined, true, '4411', 'Changed plans']);      // (what is due says whether it is paid)
    assert.deepStrictEqual([rec.options, rec.links, rec.custom], [{ ReservationStatus: ['Awaiting Payment'], Channels: ['Booking.com'] }, { Listings: ['l1'], Guests: ['g1'] }, [{ id: 'f9', value: 'cash' }]]);
    assert.ok(!/P1234567|ID999/.test(JSON.stringify(rec)), 'a passport or identity number was kept');
    for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf('Reservations').includes(key), key + ' is not a field of a reservation');
    // the plain list, without money: the listing is found on the stay, and nothing is made up
    const plain = kindOf(g, 'Reservations').shape({ reservationId: 'r2', status: 'checked_out', source: 'manual', stay: [{ listingId: 'l7', checkInDateLocalized: '2026-11-01', guestsCount: 2, numberOfGuests: { numberOfAdults: 2 } }] });
    assert.deepStrictEqual([plain.links.Listings, plain.fields.CheckInDate, plain.fields.GuestsCount, plain.fields.Adults, plain.fields.HostPayout, plain.options.ReservationStatus, plain.options.Channels], [['l7'], '2026-11-01', 2, 2, undefined, ['Checked Out'], ['Manual']]);
    // a booking of a multi-unit names every listing Guesty gives it: the one it was made on, the unit it was given, each once
    const multi = kindOf(g, 'Reservations').shape({ reservationId: 'r4', listingId: 'child1', unitId: 'parent1', unitTypeId: 'child1', guestId: 'g4', stay: [{ listingId: 'child1', unitId: 'parent1' }, { unitTypeId: 'child2' }], listing: { _id: 'child1', mtl: { p: 'parent1' } } });
    assert.deepStrictEqual(multi.links, { Listings: ['child1', 'parent1', 'child2'], Guests: ['g4'] });
    // a status or an entity Guesty adds later is kept as it reads
    assert.deepStrictEqual(kindOf(g, 'Reservations').shape({ reservationId: 'r3', status: 'on_hold', source: 'Some Agency' }).options, { ReservationStatus: ['On Hold'], Channels: ['Some Agency'] });
  });

  await test('people are brought in alike, with what the same person is found again by', () => {
    const guest = kindOf(g, 'Guests').shape({ id: 'g1', fullName: 'Ann Lee', firstName: 'Ann', lastName: 'Lee', guestEmail: 'ann@x.co', guestOtherEmails: ['ann2@x.co'], guestPhone: '+16045550101', guestHometown: 'Calgary', preferredLanguage: ['en', 'fr'], tags: ['VIP'],
      allergies: ['feather'], returningGuest: true, address: { city: 'Calgary', country: 'Canada' }, passportNumber: 'P1', identityNumber: 'I1' });
    assert.deepStrictEqual([guest.id, guest.name, guest.emails, guest.phones], ['g1', 'Ann Lee', ['ann@x.co', 'ann2@x.co'], ['+16045550101']]);
    assert.deepStrictEqual([guest.fields.Email, guest.fields.OtherEmails, guest.fields.Phone, guest.fields.Hometown, guest.fields.Language, guest.fields.Tags, guest.fields.Allergies, guest.fields.ReturningGuest, guest.resting.ReturningGuest, guest.fields.City, guest.fields.Address],
      ['ann@x.co', ['ann2@x.co'], '+16045550101', 'Calgary', 'en, fr', ['VIP'], ['feather'], undefined, true, 'Calgary', 'Calgary, Canada']);
    // another address and another number are written where there really is another: Guesty gives the first again among them, now and then written another way
    const twice = kindOf(g, 'Guests').shape({ id: 'g2', fullName: 'Bo Ray', guestEmail: 'bo@x.co', guestOtherEmails: ['BO@x.co', 'bo2@x.co', 'bo2@x.co'], guestPhone: '+1 604-555-0105', guestOtherPhones: ['6045550105', '+44 20 7946 0958'] });
    assert.deepStrictEqual([twice.fields.OtherEmails, twice.fields.OtherPhones, twice.resting.OtherEmails, twice.resting.OtherPhones], [['bo2@x.co'], ['+44 20 7946 0958'], ['BO@x.co', 'bo2@x.co'], ['6045550105', '+44 20 7946 0958']]);
    assert.ok(!/"P1"|"I1"/.test(JSON.stringify(guest)));
    const owner = kindOf(g, 'HomeOwners').shape({ _id: 'o1', firstName: 'Omar', lastName: 'Diaz', email: 'omar@x.co', phone: '604 555 0102', address: '9 Owner Rd', personalAddress: { city: 'Vancouver' }, active: true, businessInformation: { businessName: 'Diaz Ltd', vatIdentificationNumber: 'VAT1' } });
    assert.deepStrictEqual([owner.name, owner.fields.FullName, owner.fields.Address, owner.fields.City, owner.fields.Active, owner.fields.BusinessName], ['Omar Diaz', 'Omar Diaz', '9 Owner Rd', 'Vancouver', true, 'Diaz Ltd']);
    assert.ok(!/VAT1/.test(JSON.stringify(owner)));
    // a PMS's vendors and phone book are not read: People is for users, homeowners and guests
    for (const born of ['Vendors', 'PhoneBook']) assert.ok(!g.kinds.some(k => k.born === born), born);
    for (const [born, rec] of [['Guests', guest], ['HomeOwners', owner]]) for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf(born).includes(key), born + ': ' + key);
    const team = kindOf(g, 'TeamUsers').shape({ _id: 'u1', fullName: 'Tia Chen', emails: ['tia@x.co'], phones: ['+16045550104'], title: 'Cleaner', timezone: 'America/Vancouver', roles: [{ roleId: 'r', listingIds: ['l1'] }] });
    assert.deepStrictEqual([team.fields.Email, team.fields.Phone, team.fields.JobTitle, team.fields.Timezone], ['tia@x.co', '+16045550104', 'Cleaner', 'America/Vancouver']);
  });

  await test('the smaller kinds: a task whose columns come wrapped, a field an operator added, a tag, an amenity, a channel, the account', async () => {
    const task = kindOf(g, 'PMSTasks').shape({ id: 't1', taskTitle: { children: 'Clean 4B' }, status: { children: 'in progress' }, type: 'cleaning', listing: { listingId: 'l1' }, reservation: 'r1', scheduledFor: { startTime: '2026-12-12T18:00:00Z', mustFinishBefore: '2026-12-12T22:00:00Z' }, assignee: { assigneeId: 'u1' } });
    assert.deepStrictEqual([task.fields.TaskTitle, task.fields.TaskStatus, task.fields.ScheduledFor, task.fields.MustFinishBefore, task.links], ['Clean 4B', 'in progress', '2026-12-12T18:00:00Z', '2026-12-12T22:00:00Z', { Listings: ['l1'], Reservations: ['r1'], TeamUsers: ['u1'] }]);
    const cf = kindOf(g, 'ListingCustomFields').shape;
    assert.deepStrictEqual([cf({ fieldId: 'f1', key: 'Door Code', displayName: 'door_code', type: 'text' }), cf({ fieldId: 'f2', key: 'Parking stalls', type: 'number' }), cf({ _id: 'f3', displayName: 'Since', type: 'date' })],
      [{ id: 'f1', name: 'Door Code', object: 'listing', type: 'text' }, { id: 'f2', name: 'Parking stalls', object: 'listing', type: 'decimal' }, { id: 'f3', name: 'Since', object: 'listing', type: 'date' }]);
    // two kinds of them: Guesty says in `object` whether a field is a listing's or a booking's, and each kind reads its own
    assert.deepStrictEqual(cf({ fieldId: 'f4', key: 'Guest birthday', object: 'reservation', type: 'date' }), { id: 'f4', name: 'Guest birthday', object: 'reservation', type: 'date' });
    const both = [{ fieldId: 'a', key: 'Door code', object: 'listing' }, { fieldId: 'b', key: 'Guest birthday', object: 'reservation' }, { fieldId: 'c', key: 'Old one' }];
    const asked = async born => { const out = []; for await (const page of kindOf(g, born).pull({ get: async () => both }, { account: { id: 'acc' } })) out.push(...page.map(cf)); return out.map(x => x.id); };
    assert.deepStrictEqual([await asked('ListingCustomFields'), await asked('ReservationCustomFields')], [['a', 'c'], ['b']]);
    assert.deepStrictEqual(M.CUSTOM, { Listings: ['ListingCustomFields', 'ReservationCustomFields'], Reservations: ['ReservationCustomFields'] }, 'a listing may hold what its bookings begin with');
    assert.ok(M.ORDER.indexOf('ReservationCustomFields') < M.ORDER.indexOf('Reservations'));
    assert.deepStrictEqual([kindOf(g, 'ListingTags').shape(' VIP '), kindOf(g, 'ListingTags').shape(''), kindOf(g, 'Amenities').shape({ name: 'Gym', group: 'Wellness' }).name, kindOf(g, 'Channels').shape({ _id: 'i1', platform: 'homeaway2' }).name, kindOf(g, 'Channels').shape({ _id: 'i2', platform: 'manual' }).name],
      [{ id: 'VIP', name: 'VIP' }, null, 'Gym', 'Vrbo', 'Manual']);
    assert.deepStrictEqual(kindOf(g, 'PMSAccount').shape({ _id: 'acc', name: 'Stays', email: 'o@x.co', currency: 'CAD', timezone: 'America/Vancouver', companyInformation: { country: 'Canada' }, billing: { card: 'x' } }).fields,
      { AccountName: 'Stays', AccountEmail: 'o@x.co', AccountCurrency: 'CAD', AccountTimezone: 'America/Vancouver', AccountCountry: 'Canada' });
    const cx = kindOf(g, 'Complexes').shape({ id: 'c1', title: 'Tower', nickname: 'TWR', propertyIds: ['l1', 'l2'], tags: ['x'] });
    assert.deepStrictEqual([cx.fields.Title, cx.links.Listings], ['Tower', ['l1', 'l2']]);
    // every kind Guesty is read for is brought in: none is only counted
    assert.deepStrictEqual(g.kinds.filter(k => !k.shape).map(k => k.born), []);
    assert.ok(g.kinds.filter(k => k.shape).every(k => typeof k.pull === 'function' && M.KINDS[k.born]));
  });

  await test('every listing is read once, the inactive and the unlisted asked for, each with the whole values of its own fields', async () => {
    const c = clock(), L = id => ({ _id: id, title: id });
    const s = stub(c, call => {
      if (call.path === '/listings') { const q = call.query; return answer(200, { results: q.active === 'false' ? [L('l3')] : q.listed === 'false' ? [L('l2'), L('l4')] : q.pmsActive === 'false' ? [] : [L('l1'), L('l2')], count: 2 }); }
      if (call.path === '/properties-api/custom-fields/l1') return answer(200, [{ fieldId: 'f1', value: 'cut', fullText: 'whole' }]);
      if (call.path === '/properties-api/custom-fields/l3') return answer(403, { error: 'no' });
      if (call.path.startsWith('/properties-api/custom-fields/')) return answer(200, []);
      return null;
    });
    const gg = guesty({ fetch: s.fetch, ...c, perMinute: 6000 }), client = gg.open({ lane: 'a', token: 'T' }), rows = await drain(kindOf(gg, 'Listings').pull(client, { custom: true }));
    assert.deepStrictEqual(rows.map(l => l._id), ['l1', 'l2', 'l3', 'l4']);
    assert.deepStrictEqual(kindOf(gg, 'Listings').shape(rows[0]).custom, [{ id: 'f1', value: 'whole' }]);
    assert.ok(s.calls.filter(x => x.path === '/listings').every(x => /\b_id\b/.test(x.query.fields) && !/calendar/i.test(x.query.fields)), 'the listing is asked for by its fields');
    assert.strictEqual(s.calls.filter(x => x.path.startsWith('/properties-api/custom-fields/')).length, 4, 'one request for each listing, once');
    // without the fields an operator added, no such request is made
    const before = s.calls.length; await drain(kindOf(gg, 'Listings').pull(client, { custom: false }));
    assert.ok(!s.calls.slice(before).some(x => x.path.startsWith('/properties-api/custom-fields/')));
  });

  await test('every booking is read once: the walk starts again from the last date far down a long list, and falls back to the plain list', async () => {
    const c = clock(), all = Array.from({ length: 9450 }, (_, i) => ({ reservationId: 'r' + i, createdAt: new Date(Date.UTC(2025, 0, 1) + i * 60000).toISOString(), money: { hostPayout: i } }));
    const serve = (call, rows) => { const since = call.query['filter[createdAt][gte]'], list = since ? rows.filter(r => r.createdAt >= since) : rows, skip = Number(call.query.skip), limit = Number(call.query.limit);
      return answer(200, { results: list.slice(skip, skip + limit), pagination: { skip, limit, hasMore: skip + limit < list.length } }); };
    const s = stub(c, call => call.path === '/reservations-reports/reservations/search' ? serve(call, all) : null);
    const gg = guesty({ fetch: s.fetch, ...c, perMinute: 60000 }), rows = await drain(kindOf(gg, 'Reservations').pull(gg.open({ lane: 'a', token: 'T' })));
    assert.strictEqual(rows.length, 9450);
    assert.strictEqual(new Set(rows.map(r => r.reservationId)).size, 9450, 'a booking was given twice');
    assert.ok(Math.max(...s.calls.map(x => Number(x.query.skip))) <= 8900, 'the walk went too far down the list');
    assert.ok(s.calls.some(x => x.query['filter[createdAt][gte]']) && s.calls.every(x => x.query.sort === 'createdAt' && x.query.limit === '100'));
    // an account that is not given the list with money
    const s2 = stub(c, call => call.path === '/reservations-reports/reservations/search' ? answer(403, { error: 'no' }) : call.path === '/reservations-v3/search' ? serve(call, all.slice(0, 150)) : null);
    const g2 = guesty({ fetch: s2.fetch, ...c, perMinute: 60000 }), plain = await drain(kindOf(g2, 'Reservations').pull(g2.open({ lane: 'b', token: 'T' })));
    assert.strictEqual(plain.length, 150);
    assert.deepStrictEqual(s2.calls.map(x => x.path), ['/reservations-reports/reservations/search', '/reservations-v3/search', '/reservations-v3/search']);
  });

  await test('what comes in as an intent: the kinds, and words that name nobody', () => {
    assert.deepStrictEqual(Object.keys(M.KINDS).filter(k => M.KINDS[k].as === 'intent' && !M.KINDS[k].either).sort(), ['Conversations', 'GuestReviews', 'PMSEmails', 'PMSEvents', 'PMSTasks', 'PMSTexts', 'PMSWhatsApp', 'SavedReplies']);
    assert.ok(M.KINDS.PMSTasks.task && M.KINDS.SavedReplies.names.includes('skill'));
    // the threads of a messaging connection name the number they run through, which is written before them
    for (const k of ['PMSTexts', 'PMSWhatsApp']) { assert.ok(M.KINDS[k].thread && M.KINDS[k].rel.PhoneNumbers && M.keysOf(k).includes('ViaNumber'), k); assert.ok(M.ORDER.indexOf(k) > M.ORDER.indexOf('PhoneNumbers'), k + ' after the numbers'); }
    for (const k of ['Conversations', 'GuestReviews', 'SavedReplies']) { assert.ok(M.keysOf(k).includes('RecordPrint'), k); assert.ok(M.ORDER.indexOf(k) > M.ORDER.indexOf('Reservations'), k + ' after what it names'); }
    // an @ or a # a guest typed is kept and can no longer be read as a name: nothing the intent grammar takes for a reference is left
    const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9])/;
    const typed = 'see you @ 5pm #blessed @Shervin (@Claude) a@b.com +#Start ;@MENCH _@1 #1\n@43210 rest\n:@1';
    assert.ok(REF.test(typed) && !REF.test(inert(typed)));
    assert.strictEqual(inert(typed).replace(/⁠/g, ''), typed);
    assert.strictEqual(inert('a\u0000b\r\nc'), 'ab\nc');
    // a record's words are cut into as many intents as they need, and a piece stays whole where it can
    assert.deepStrictEqual(cut({ text: 'short' }), ['short']);
    assert.deepStrictEqual(cut({ parts: [] }), ['']);
    const msgs = Array.from({ length: 10 }, (_, i) => 'm' + i + ' ' + 'x'.repeat(2990));
    const parts = cut({ parts: msgs });
    assert.strictEqual(parts.length, 3);
    assert.ok(parts.every(p => p.length <= PART) && parts.join('\n\n') === msgs.join('\n\n'));
    const long = cut({ parts: ['before', 'y'.repeat(PART * 2 + 5), 'after'] });
    assert.deepStrictEqual(long.map(p => p.length), [6, PART, PART, 5 + 2 + 5]);
    // what an intent weighs: no entity; an intent for each part; a line for its site, company, connection, member, kind and print, and for what it names and carries
    assert.deepStrictEqual(weigh('SavedReplies', { id: 1, title: 't', text: 'a', fields: { ReplyFolder: 'General', ReplyType: '' } }), { entities: 0, intents: 1, links: 4, held: 0 });
    // a thread: an intent a message. Its first intent names its connection, its kind, its message and its print, with what it is
    // about; each later one its connection, its message and the intent it answers; one from our side also who it is for; each says by
    // a link which way it went (3900164.went.js); and the thread's latest is a link of its own
    assert.ok(M.KINDS.Conversations.thread && M.KINDS.GuestReviews.thread && !M.KINDS.SavedReplies.thread && M.keysOf('Conversations').includes('MessageAt'));
    const said = [{ id: 'a', side: 'in', text: 'hello' }, { id: 'b', side: 'out', text: 'welcome' }, { id: 'c', side: 'out', text: 'one more' }, { id: 'd', side: 'note', text: 'for the team' }, { id: 'e', side: 'in', text: '   ' }];
    assert.deepStrictEqual(weigh('Conversations', { id: 1, msgs: said, fields: {}, options: { Channels: ['Airbnb'] }, links: { Guests: ['g'], Reservations: ['r', 'r'], Listings: [null] } }), { entities: 0, intents: 4, links: 5 + 1 + 2 + 3 * 3 + 4 + 2, held: 0 });
    assert.deepStrictEqual(weigh('Conversations', { id: 1, msgs: [], links: { Guests: ['g'] } }), { entities: 0, intents: 0, links: 0, held: 0 });      // nothing was said in it: nothing is written
    assert.deepStrictEqual(weigh('Conversations', { id: 1, unchanged: true }), { entities: 0, links: 0, held: 0 });
  });

  await test('Guesty: a saved reply, and a review as each booking site words it', () => {
    const g = guesty({ fetch: async () => { throw new Error('no network in this test'); } });
    const sr = kindOf(g, 'SavedReplies').shape({ __v: 0, _id: 's1', accountId: 'a', question: 'Where do I park?', answer: '<p>Behind the house.</p><p>Stall 4 &amp; 5</p>', language: 'fr-CA', type: 'reply', folder: { name: 'Arrival' }, applyWhenHasBooking: true });
    assert.deepStrictEqual([sr.id, sr.title, sr.text, sr.lang, sr.fields.ReplyFolder, sr.fields.ReplyType, sr.fields.Language], ['s1', 'Where do I park?', 'Behind the house.\nStall 4 & 5', 'fr', 'Arrival', 'Reply', 'fr-CA']);
    const shape = kindOf(g, 'GuestReviews').shape, base = { _id: 'v1', reservationId: 'r1', listingId: 'l1', guestId: 'g1', createdAt: '2026-10-01T00:00:00.000Z' };
    const air = shape({ ...base, channelId: 'airbnb2', rawReview: { overall_rating: 5, public_review: 'Great stay', private_feedback: 'Key stuck', submitted_at: '2026-10-02T09:00:00Z',
      category_ratings: [{ category: 'cleanliness', rating: 5, comment: 'Spotless' }, { category: 'checkin', rating: 4 }], category_ratings_value: 4, category_ratings_cleanliness: 3, category_ratings_cleanliness_comment: 'x' } });
    assert.strictEqual(air.title, '10 out of 10 · Airbnb review');      // every rating is brought to 1 to 10: five stars are doubled
    // a review is a thread: what the guest wrote, in the guest's name
    assert.deepStrictEqual(air.msgs, [{ id: 'review', at: '2026-10-02T09:00:00.000Z', side: 'in', from: { kind: 'Guests', id: 'g1' }, to: [], text: '[2026-10-02 09:00 UTC · Guest · Airbnb review]\nGreat stay\n\nCleanliness: Spotless\n\nPrivate feedback: Key stuck' }]);
    assert.deepStrictEqual([air.fields.ReviewRating, air.fields.RatingOutOf, air.fields.RatingCleanliness, air.fields.RatingCheckIn, air.fields.RatingValue, air.fields.ReviewedAt], [10, 5, 10, 8, 8, '2026-10-02T09:00:00.000Z']);      // the site's own scale stays beside them
    assert.deepStrictEqual([air.options.Channels, air.links], [['Airbnb'], { Reservations: ['r1'], Listings: ['l1'], Guests: ['g1'] }]);
    // what the guest ticked beside the scores, which Airbnb names in capitals under each score: what pleased them, and what did not
    assert.deepStrictEqual(shape({ ...base, channelId: 'airbnb2', rawReview: { overall_rating: 4, category_ratings: [{ category: 'accuracy', rating: 4, review_category_tags: ['GUEST_REVIEW_HOST_POSITIVE_LOOKED_LIKE_PHOTOS', 'GUEST_REVIEW_HOST_NEGATIVE_SMALLER_THAN_EXPECTED'] }, { category: 'location', rating: 5, review_category_tags: ['GUEST_REVIEW_HOST_POSITIVE_WALKABLE', 'SOMETHING_ELSE'] }] } }).options,
      { Channels: ['Airbnb'], ReviewLiked: ['Looked like photos', 'Walkable'], ReviewDisliked: ['Smaller than expected'] });
    // the day Guesty got it from the site stands beside the day it was written; where it is not said there is none
    assert.deepStrictEqual([shape({ ...base, createdAtGuesty: '2026-10-14T08:00:00.000Z', channelId: 'airbnb2', rawReview: { overall_rating: 5 } }).fields.ReviewPublishedAt, air.fields.ReviewPublishedAt], ['2026-10-14T08:00:00.000Z', undefined]);
    const bk = shape({ ...base, channelId: 'bookingCom', rawReview: { scoring: { review_score: 8.8, clean: 10, staff: 9, facilities: 7.5 }, content: { language_code: 'fr', headline: 'Très bien', positive: 'Tout', negative: 'Rien' }, created_timestamp: '2026-09-30 10:00:00' } });
    assert.deepStrictEqual([bk.title, bk.msgs.map(m => m.text), bk.lang], ['8.8 out of 10 · Booking.com review', ['[2026-09-30 10:00 UTC · Guest · Booking.com review]\nTrès bien\n\nLiked: Tout\n\nDisliked: Rien'], 'fr']);
    assert.deepStrictEqual([bk.fields.ReviewRating, bk.fields.RatingOutOf, bk.fields.RatingCleanliness, bk.fields.RatingStaff, bk.fields.RatingFacilities, bk.fields.ReviewedAt], [8.8, 10, 10, 9, 7.5, '2026-09-30T10:00:00.000Z']);      // a time with no zone is read as UTC wherever the server runs
    const vr = shape({ ...base, channelId: 'homeaway2', rawReview: { title: { locale: 'en_US', value: 'Lovely' }, body: { locale: 'en_US', value: 'We enjoyed it' }, starRatingOverall: 4, starRatings: [{ category: 'CLEANLINESS', value: 5 }], createdDateTime: '2026-09-29T12:00:00Z' } });
    assert.deepStrictEqual([vr.title, vr.msgs.map(m => m.text.split('\n').slice(1).join('|')), vr.fields.ReviewRating, vr.fields.RatingOutOf, vr.fields.RatingCleanliness, vr.lang], ['8 out of 10 · Vrbo review', ['Lovely||We enjoyed it'], 8, 5, 10, 'en']);
    // and then the host's answer, an intent of its own, written as the connection and for the guest
    const answered = shape({ ...base, channelId: 'airbnb2', rawReview: { overall_rating: 4, public_review: 'Good', reviewee_response: 'Thank you, Ann' } });
    assert.deepStrictEqual(answered.msgs.map(m => [m.id, m.side, m.from, m.to, m.text.split('\n')[1]]), [['review', 'in', { kind: 'Guests', id: 'g1' }, [], 'Good'], ['answer', 'out', null, [{ kind: 'Guests', id: 'g1' }], 'Thank you, Ann']]);
    // a rating and no word: the rating is what is said
    assert.strictEqual(shape({ ...base, channelId: 'airbnb2', rawReview: { overall_rating: 5 } }).msgs[0].text.split('\n')[1], '10 out of 10');
    // halves and odd ratings: 4.5 stars is 9, one star is 2, and nothing leaves the scale
    const half = shape({ ...base, channelId: 'airbnb2', rawReview: { overall_rating: 4.5, category_ratings: [{ category: 'location', rating: 1 }, { category: 'communication', rating: 3.33 }] } });
    assert.deepStrictEqual([half.title, half.fields.ReviewRating, half.fields.RatingLocation, half.fields.RatingCommunication, half.fields.RatingOutOf], ['9 out of 10 · Airbnb review', 9, 2, 6.7, 5]);
    // a site that rates out of 10 without saying so: a rating above 5 can only be out of 10, and its other ratings are read on the same scale
    const tenner = shape({ ...base, channelId: 'expedia', rawReview: { rating: 8, starRatings: [{ category: 'cleanliness', value: 4 }], body: { value: 'Fine' } } });
    assert.deepStrictEqual([tenner.title, tenner.fields.ReviewRating, tenner.fields.RatingCleanliness, tenner.fields.RatingOutOf], ['8 out of 10 · Expedia review', 8, 4, 10]);
    // words and no rating: nothing is made up, and no scale is named
    const wordy = shape({ ...base, channelId: 'airbnb2', rawReview: { public_review: 'Nice' } });
    assert.deepStrictEqual([wordy.title, wordy.fields.ReviewRating, wordy.fields.RatingOutOf], ['Airbnb review', undefined, undefined]);
    // a saved reply names the listings it is kept for, wherever Guesty lists them, and not the ones it leaves out
    const kept = kindOf(g, 'SavedReplies').shape({ _id: 's2', question: 'Wifi?', answer: 'On the fridge', filters: [{ field: 'listingId', operator: '$in', value: ['64c9213ba097ec00417a9911', '64c9213ba097ec00417a9912'] }, { field: 'tags', value: ['Downtown'] }], excludeListingIds: ['64c9213ba097ec00417a9913'] });
    assert.deepStrictEqual(kept.links, { Listings: ['64c9213ba097ec00417a9911', '64c9213ba097ec00417a9912'] });
    assert.deepStrictEqual(sr.links, { Listings: [] });
    // one nobody has written yet, with neither a rating nor a word, is not brought in
    assert.strictEqual(shape({ ...base, channelId: 'airbnb2', rawReview: { submitted: false, hidden: true } }), null);
    assert.strictEqual(shape({ ...base, channelId: 'airbnb2' }), null);
  });

  await test('Guesty: a conversation with its messages, and when they are asked for again', async () => {
    const c = clock(), day = 864e5, at = iso => new Date(c.now() + iso * day).toISOString();
    const row = (id, more = {}) => ({ _id: id, accountId: 'a', assignee: 'u1', createdAt: at(-400), priority: 0, state: { read: true, status: 'OPEN' },
      meta: { guest: { _id: 'g1', fullName: 'Ann Guest' }, reservations: [{ _id: 'r1', checkIn: at(-380), checkOut: at(-376), status: 'confirmed', source: 'airbnb2', listing: { _id: 'l1', title: 'x' } }] }, ...more });
    const msg = (n, more = {}) => ({ _id: 'm' + n, body: 'Message ' + n, createdAt: new Date(Date.UTC(2026, 10, 1, 10, n)).toISOString(), module: { type: 'airbnb2' }, sentBy: n % 2 ? 'guest' : 'host', from: n % 2 ? { type: 'guest' } : { type: 'user', fullName: 'Tom Host' }, attachments: [], ...more });
    const convs = [row('new1', { modifiedAt: at(-1) }), row('old1', { modifiedAt: at(-300) }), row('live1', { modifiedAt: at(-2), meta: { guest: { _id: 'g2' }, reservations: [{ _id: 'r2', checkOut: at(3), status: 'confirmed', source: 'bookingCom', listing: { _id: 'l2' } }] } }), row('moved1', { modifiedAt: at(-3) }), row('none1', { modifiedAt: at(-20) })]; let times = true;
    const said = { new1: [msg(3, { module: { type: 'email' }, body: '<p>Hi <b>there</b></p><p>Two</p>' }), msg(2, { attachments: [{}, {}] }), msg(1)], old1: [msg(1)], live1: [msg(1)], moved1: [msg(2), msg(1)] };
    const s = stub(c, call => {
      if (call.path === '/communication/conversations' && call.query.sort) { const all = [...convs].sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt)), from = Number(call.query.cursorAfter || 0); return answer(200, { data: { cursor: { after: from + 2 < all.length ? String(from + 2) : '' }, conversations: all.slice(from, from + 2).map(x => ({ _id: x._id, createdAt: x.createdAt, meta: x.meta, ...(times ? { modifiedAt: x.modifiedAt } : {}) })) } }); }
      if (call.path === '/communication/conversations') { const from = Number(call.query.cursorAfter || 0); return answer(200, { status: 200, data: { count: 5, cursor: { after: from + 2 < convs.length ? String(from + 2) : '' }, conversations: convs.slice(from, from + 2) } }); }
      const m = /^\/communication\/conversations\/([a-z0-9]+)\/posts$/.exec(call.path);
      if (m) { if ('limit' in call.query) return answer(400, { error: 'limit' }); const all = said[m[1]]; if (!all) return answer(404, { error: 'Posts not found' }); const from = Number(call.query.cursorAfter || 0); return answer(200, { status: 200, data: { cursor: { after: from + 2 < all.length ? String(from + 2) : '' }, posts: all.slice(from, from + 2) } }); }
      return null;
    });
    const g = guesty({ fetch: s.fetch, ...c, perMinute: 60000 }), kind = kindOf(g, 'Conversations'), client = g.open({ lane: 'conv', token: 'T' });
    // Mench holds three of them
    const known = async (born, id) => { assert.strictEqual(born, 'Conversations'); return id === 'new1' || id === 'none1' ? 'new' : 'same'; };
    const raws = await drain(kind.pull(client, { account: { id: 'acc' }, known })), by = id => raws.find(r => r._id === id);
    assert.deepStrictEqual(raws.map(r => r._id), ['new1', 'old1', 'live1', 'moved1', 'none1']);
    assert.deepStrictEqual(by('old1'), { _id: 'old1', unchanged: true });                     // Guesty says nothing about it changed for months: not asked for
    assert.strictEqual(by('new1').posts.length, 3);                                           // both pages of its messages
    assert.strictEqual(by('live1').posts.length, 1);                                          // it changed two days ago: asked for
    assert.deepStrictEqual(by('none1').posts, []);                                            // Guesty says 404 for one with no message
    const asked = () => s.calls.filter(x => /\/posts$/.test(x.path)).map(x => x.path.split('/')[3]), dated = () => s.calls.filter(x => x.query.sort === '-modifiedAt').length;
    assert.strictEqual(dated(), 2, 'the newest change first, and no page past the one that goes two weeks back');
    assert.deepStrictEqual(asked(), ['new1', 'new1', 'live1', 'moved1', 'none1']);
    assert.ok(s.calls.filter(x => /\/posts$/.test(x.path)).every(x => !('limit' in x.query)));
    // a second run a moment later: nothing changed since each was asked for. Then one does, and it alone is asked for again
    const server = () => { const g = guesty({ fetch: s.fetch, ...c, perMinute: 60000 }); return { kind: kindOf(g, 'Conversations'), client: g.open({ lane: 'conv' + Math.random(), token: 'T' }) }; }, first = { kind, client };
    const run = async (x, more = {}) => (await drain(x.kind.pull(x.client, { account: { id: 'acc' }, known: async () => 'same', ...more }))).filter(r => !r.unchanged).map(r => r._id);
    assert.deepStrictEqual(await run(first), []); const was = c.now(); await c.sleep(60000); convs[1].modifiedAt = at(0); await c.sleep(60000); assert.deepStrictEqual(await run(first), ['old1']); assert.deepStrictEqual(await run(first), []);
    // once all of them were read whole and compared, only what changed since that reading began is asked for, and one page of dates says which
    s.calls.length = 0; assert.deepStrictEqual(await run(server(), { proven: born => (assert.strictEqual(born, 'Conversations'), was) }), ['old1']); assert.strictEqual(dated(), 1);
    // where the list names no times, those still in play are asked for, once in twenty hours
    times = false; const blind = server(); assert.deepStrictEqual(await run(blind), ['live1']); assert.deepStrictEqual(await run(blind), []); await c.sleep(21 * 36e5); assert.deepStrictEqual(await run(blind), ['live1']);
    // the shape: who said what, when, by what way; oldest first; a web page's words; what it names
    const rec = kind.shape(by('new1'));
    assert.strictEqual(rec.title, 'Conversation with Ann Guest');
    assert.deepStrictEqual(rec.msgs.map(m => m.text), ['[2026-11-01 10:01 UTC · Guest, Ann Guest · Airbnb]\nMessage 1', '[2026-11-01 10:02 UTC · Host, Tom Host · Airbnb]\nMessage 2\n(2 attachments)', '[2026-11-01 10:03 UTC · Guest, Ann Guest · Email]\nHi there\nTwo']);
    // each message with its own id and time, which way it went, who sent it and who it was for: the guest's are the guest's, and the host's are for the guest
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.at, m.side, m.from, m.to]), [['m1', '2026-11-01T10:01:00.000Z', 'in', { kind: 'Guests', id: 'g1' }, []], ['m2', '2026-11-01T10:02:00.000Z', 'out', null, [{ kind: 'Guests', id: 'g1' }]], ['m3', '2026-11-01T10:03:00.000Z', 'in', { kind: 'Guests', id: 'g1' }, []]]);
    // a team member Guesty names is the sender; a message it sent by itself, a line of its log and a note have nobody to answer for them but the connection or the team
    const told = kind.shape(row('t1', { posts: [msg(2, { from: { _id: 'u7', type: 'user', fullName: 'Tom Host' } }), msg(4, { from: { _id: 'u7', type: 'user' }, isAutomatic: true }), msg(6, { module: { type: 'note' }, from: { _id: 'u7', fullName: 'Tom Host' } }), msg(8, { module: { type: 'log' } })] }));
    assert.deepStrictEqual(told.msgs.map(m => [m.side, m.from, m.to.length]), [['out', { kind: 'TeamUsers', id: 'u7' }, 1], ['out', null, 1], ['note', { kind: 'TeamUsers', id: 'u7' }, 0], ['note', null, 0]]);
    assert.deepStrictEqual([rec.fields, rec.lang], [{ ConversationID: 'new1' }, 'en']);      // what Guesty knows it by is kept, for an answer; what moves (how many messages, when the last came, where it stands in Guesty's inbox) is not kept on its first intent
    assert.deepStrictEqual([rec.links, rec.options], [{ Guests: ['g1'], Reservations: ['r1'], Listings: ['l1'] }, { Channels: ['Airbnb'] }]);
    assert.deepStrictEqual(kind.shape(by('old1')), { id: 'old1', unchanged: true });
    // a preview reads the messages of a few, to weigh them
    const pre = await kind.read(client, {});
    assert.ok(pre.total === 5 && pre.weigh.length >= 1 && pre.weigh[0].posts.length === 3 && pre.sample.length === 2);
  });

  await test('Guesty: what came with a message says where it lies, and the key Guesty keeps it under becomes an address', async () => {
    const c = clock(), s = stub(c, call => (call.path === '/communication/conversations/get-attachments' ? answer(200, { data: [{ key: call.query['keys[]'], link: 'https://files.test/' + call.query['keys[]'] + '?Expires=1' }] }) : null)), g = guesty({ fetch: s.fetch, ...c, perMinute: 6000 });
    const rec = kindOf(g, 'Conversations').shape({ _id: 'c1', meta: { guest: { _id: 'g1', fullName: 'Ann Guest' } }, posts: [{ _id: 'm1', sentBy: 'guest', module: { type: 'airbnb2' }, createdAt: '2026-12-09T20:00:00Z', body: 'The door', attachments: [{ attachmentUrl: 'https://a0.test/door.jpg' }, { attachmentUrl: 'uploads/k1', contentName: 'ugcAttachment' }, {}] }, { _id: 'm2', sentBy: 'guest', module: { type: 'airbnb2' }, createdAt: '2026-12-09T20:01:00Z', body: 'Hello' }] });
    assert.deepStrictEqual(rec.msgs.map(m => m.files), [[{ at: 'https://a0.test/door.jpg' }, { at: 'uploads/k1' }], []]); assert.match(rec.msgs[0].text, /\(3 attachments\)$/);
    assert.deepStrictEqual(await g.files(g.open({ lane: 'files', token: 'T' }), [...rec.msgs[0].files, null]), [{ url: 'https://a0.test/door.jpg' }, { url: 'https://files.test/uploads/k1?Expires=1' }, null]);
  });

  await test('Guesty: a task is brought in as a task, with its state and when it is due on the account\'s clock', () => {
    const g = guesty({ fetch: async () => { throw new Error('no network in this test'); } }), shape = kindOf(g, 'PMSTasks').shape, ctx = { account: { raw: { timezone: 'America/Phoenix' } } };
    const t = shape({ id: 't1', taskTitle: { children: 'Clean 4B' }, status: { status: 'completed' }, type: { type: 'cleaning' }, listing: { listingId: 'l1' }, canStartAfter: { date: '2026-12-12T18:00:00.000Z' }, mustFinishBefore: { date: '2026-12-12T22:00:00.000Z' }, assignee: { assigneeId: 'u1' } }, ctx);
    assert.deepStrictEqual([t.id, t.title, t.state, t.due, t.start, t.fields.TaskStatus, t.links.Listings, t.links.TeamUsers], ['t1', 'Clean 4B', 'Finished', '2026-12-12 15:00', '2026-12-12 11:00', 'completed', ['l1'], ['u1']]);
    assert.deepStrictEqual(['pending', 'confirmed', 'in_progress', 'Canceled'].map(s => shape({ id: 1, status: s }, ctx).state), ['Pending', 'Pending', 'Working', 'Cancelled']);
    assert.strictEqual(shape({ id: 1, mustFinishBefore: '2026-12-12T22:00:00.000Z' }, {}).due, '2026-12-12 22:00');
  });

  await test('what the import reads of the task engine is what it asked Mench for', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '3900164.pmsimport.js'), 'utf8'), asked = [M.TASK.todo, M.TASK.space, M.TASK.due, M.TASK.start, ...M.TASK.states].map(h => h.toLowerCase());
    assert.deepStrictEqual([...new Set([...src.matchAll(/\bat\.extra\.(\w+)/g)].map(m => m[1]))].filter(k => !asked.includes(k)), []);
  });

  if (process.env.MENCH_TEST_PG) await test('on a Mench: a value that takes the place of another is one interaction, and each id stands where its row stood', async () => {
    const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
      const E = async h => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id), conn = await E('Conn'), name = await E('Name'), tag = await E('Tag'), kind = await E('Kind'), ann = await E('Ann'), L = (a, v) => ({ t: 4230, a, b: ann, v: v ?? null, n: null }), gone = d => ({ t: 44395, d });
      const first = await addMany(q, conn, conn, [L(kind, 'r1'), L(name, 'Ann'), L(tag, 'x'), L(tag, 'y'), L(tag, 'z')]); assert.strictEqual(first.interactions, 5); const [k, n, x, y, z] = first;
      // the name changes, of three tags one goes, one changes and one stays, and the record's own link is written anew
      const got = await addMany(q, conn, conn, [L(name, 'Anna'), gone(n), gone(x), gone(y), L(tag, 'w'), gone(k), L(kind, 'r2')]); assert.strictEqual(got.interactions, 4); assert.strictEqual(got.length, 7);
      const live = await q(`SELECT l.id::int AS id, l.entity_in::int AS a, l.value, c.replaces::int AS replaces FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.entity_out = $1 ORDER BY l.id`, [ann]);
      assert.deepStrictEqual(live, [{ id: z, a: tag, value: 'z', replaces: null }, { id: got[0], a: name, value: 'Anna', replaces: n }, { id: got[4], a: tag, value: 'w', replaces: x }, { id: got[6], a: kind, value: 'r2', replaces: k }]);
      assert.deepStrictEqual([got[1], got[2], got[5]], [got[0], got[4], got[6]]); assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => Number(r.held) !== Number(r.same)), []);
      assert.strictEqual((await addMany(q, conn, conn, [])).interactions, 0); assert.strictEqual((await addMany(q, conn, conn, [gone(z)])).interactions, 1);      // a value that is only taken back is taken back
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
  });

  console.log(passed + ' PMS import tests passed' + (process.exitCode ? ', some failed' : ''));
})();
