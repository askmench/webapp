// Tests for the PMS import that need no ledger: the one shape every PMS is brought into (pmsmodel.js), what a record
// weighs and how a value is written (pmsimport.js), and how Guesty's answers are brought into that shape and read whole
// (guesty.js). What the import writes is checked against a database, not here. Run: node pmsimport.test.js
'use strict';
const assert = require('assert');
const M = require('./pmsmodel');
const { weigh, say, sameName, realEmail, realPhone, names } = require('./pmsimport');
const guesty = require('./guesty');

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
  await test('the model names every user it needs once, each with a name, a cover and what it is', () => {
    const L = M.ledger(), handles = L.users.map(u => u.handle.toLowerCase());
    assert.strictEqual(new Set(handles).size, handles.length, 'a handle is written twice');
    for (const u of L.users) {
      assert.ok(/^[A-Za-z0-9]{1,55}$/.test(u.handle) && /[A-Za-z]/.test(u.handle), u.handle);
      assert.ok(u.name && u.cover && u.bio && !/\n/.test(u.name + u.cover + u.bio), u.handle + ' is incomplete');
      assert.ok(u.under.length, u.handle + ' is placed nowhere');
    }
    // a field is placed under a data type and under the list of all fields; a profile under the list of profiles
    for (const f of M.fieldOf.values()) { const u = L.users.find(x => x.handle === f.handle); assert.ok(u.under.some(([p]) => p === M.TYPE[f.type]) && u.under.some(([p]) => p === 42179), f.handle); }
    for (const p of M.profileOf.values()) assert.ok(L.users.find(x => x.handle === p.handle).under.some(([q]) => q === 42145), p.handle);
  });

  await test('every profile lists fields that exist, every field is asked by some profile, and every kind has its place', () => {
    const used = new Set();
    for (const p of M.profileOf.values()) for (const key of p.fields) { assert.ok(M.fieldOf.has(key) || M.choiceOf.has(key), p.handle + ' lists ' + key); used.add(key); }
    for (const key of M.fieldOf.keys()) assert.ok(used.has(key), key + ' is asked by no profile');
    for (const born of M.ORDER) assert.ok(M.KINDS[born], born);
    assert.deepStrictEqual(Object.keys(M.KINDS).sort(), [...M.ORDER].sort());
    for (const [born, k] of Object.entries(M.KINDS)) {
      if (k.as === 'object') { assert.ok(k.one && k.about && k.title.length && k.profiles.every(p => M.profileOf.has(p)), born); for (const key of [...k.title, ...(k.sub || [])]) assert.ok(M.keysOf(born).includes(key), born + ' is called by ' + key); }
      for (const target of Object.keys(k.rel || {})) assert.ok(M.KINDS[target] && M.KINDS[target].as === 'object', born + ' belongs to ' + target);
      if (k.as === 'option') assert.ok(M.choiceOf.has(k.choice), born);
    }
    // what a record points at is written before it: a listing after its owners, a booking after its listing and its guest
    const at = b => M.ORDER.indexOf(b);
    assert.ok(at('HomeOwners') < at('Listings') && at('Listings') < at('Reservations') && at('Guests') < at('Reservations') && at('Listings') < at('Complexes') && at('ListingCustomFields') < at('Listings') && at('Reservations') < at('PMSTasks'));
    // the kinds every person is one of
    assert.deepStrictEqual(Object.keys(M.KINDS).filter(k => M.KINDS[k].people).sort(), ['Guests', 'HomeOwners', 'PhoneBook', 'TeamUsers', 'Vendors']);
  });

  await test('a kind is a dynamic user under its profiles, and a choice the ledger held already is placed, not written again', () => {
    const L = M.ledger(), placed = (p, c) => L.place.some(x => x[0] === p && x[1] === c);
    for (const [born, k] of Object.entries(M.KINDS)) if (k.as === 'object') { assert.ok(placed(42178, born), born); for (const p of k.profiles) assert.ok(placed(p, born), born + ' under ' + p); }
    assert.ok(placed(42178, 'PMSConnections') && placed('PMSAccountProfile', 'PMSConnections'));
    for (const born of ['ListingTags', 'Amenities', 'Channels']) { assert.ok(!L.users.some(u => u.handle === born), born + ' is written again'); assert.ok(placed(42179, born) && placed(33332, born) && placed('PMSListingProfile', born)); }
    assert.ok([19976, 30372, 30373, 34152].every(id => placed('Channels', id)), 'the booking sites the ledger held are options of @Channels');
  });

  await test('a value is written as it reads: Yes or No, a number, a list with commas, nothing for what holds nothing', () => {
    assert.deepStrictEqual([say(true), say(false), say(0), say(12.5), say(''), say(null), say(undefined), say({ a: 1 }), say(['a', '', 'b', 3]), say('  two\r\nlines ')], ['Yes', 'No', '0', '12.5', '', '', '', '', 'a, b, 3', 'two\nlines']);
    assert.strictEqual(say('x'.repeat(20000)).length, 16000);
    // a cut never leaves half a character, and a zero byte never reaches a sealed value
    const cut = say('a'.repeat(15999) + '🏡');
    assert.ok(cut.length === 15999 && !/[\ud800-\udfff]/.test(cut));
    assert.strictEqual(say('a\u0000b'), 'ab');
    assert.deepStrictEqual(names(['Wifi', ' wifi ', '', null, 'Hot  tub', 'x'.repeat(100)]).map(n => n.length > 20 ? n.length : n), ['wifi', 'Hot tub', 80]);
  });

  await test('what a record would write is counted as the import writes it, and how many users its holders are placed over', () => {
    assert.deepStrictEqual(weigh('Guests', { id: 'g', fields: { FullName: 'A B', Email: 'a@b.co', Phone: '', Notes: null, ReturningGuest: false } }), { users: 1, links: 4, held: 1 });      // its place under the kind and three values; each holder of the run then holds the one user
    assert.deepStrictEqual(weigh('Listings', { id: 'l', fields: { Title: 'T' }, options: { ListingTags: ['a', 'A', 'b'], Amenities: [] }, links: { HomeOwners: ['o1', 'o1', 'o2'], Listings: [undefined] }, custom: [{ id: 'f', value: 'v' }, { id: 'g', value: '' }] }), { users: 1, links: 7, held: 1 });
    assert.deepStrictEqual([weigh('ListingTags', { id: 't', name: 't' }), weigh('ListingCustomFields', { id: 'f', name: 'f' }), weigh('PMSAccount', { id: 'a', fields: { AccountName: 'x', AccountCurrency: 'CAD' } })], [{ users: 1, links: 1, held: 1 }, { users: 1, links: 3, held: 1 }, { users: 0, links: 2, held: 0 }]);      // the account's values sit on the connection, which its holders hold already
    assert.deepStrictEqual(weigh('Nope', {}), { users: 0, links: 0, held: 0 });
  });

  await test('two records are one person only on a real address or number and a name that can be theirs', () => {
    assert.ok(sameName('John Smith', 'john  SMITH') && sameName('John Smith', 'John A. Smith') && sameName('José García', 'Jose Garcia') && sameName('Smith', 'John Smith') && sameName('', 'Anyone'));
    assert.ok(!sameName('John Smith', 'Jane Smith') && !sameName('John Smith', 'John Jones'));
    assert.ok(realEmail('a@stays.test') && !realEmail('abc123@guest.airbnb.com') && !realEmail('x@guest.booking.com') && !realEmail('noreply@host.com') && !realEmail('no-email@x.com') && !realEmail('a@example.com') && !realEmail(null));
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
    assert.deepStrictEqual(rec.options, { ListingType: ['Sub-Unit'], PropertyType: ['Apartment'], RoomType: ['Entire Home/Apt'], ListingTags: ['VIP', 'Downtown'], Amenities: ['Wifi'], Channels: ['Airbnb', 'Booking.com', 'VRBO'] });
    assert.deepStrictEqual(rec.links, { HomeOwners: ['o1', 'o2'], Listings: ['parent1'] });
    assert.deepStrictEqual(rec.custom, [{ id: 'f1', value: 'the whole text' }, { id: 'f2', value: 4 }], 'a long text is taken whole');
    for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf('Listings').includes(key), key + ' is not a field of a listing');
    for (const key of Object.keys(rec.options)) assert.ok(M.choiceOf.has(key));
  });

  await test('a Guesty booking carries its money, its guest\'s name, its listing and its guest, and never a passport', () => {
    const rec = kindOf(g, 'Reservations').shape({ reservationId: 'r1', confirmationCode: 'HMX', status: 'awaiting_payment', guestId: 'g1', listingId: 'l1', source: 'Booking.com', channel: 'bookingCom', checkInDate: '2026-12-10', numberOfNights: 4, guestsCount: 3,
      numberOfGuests: { numberOfAdults: 2, numberOfChildren: 1 }, createdAt: '2026-01-01T00:00:00Z', cancelationReason: 'Changed plans', notes: { guestNotes: 'Anniversary', keyCode: '4411' }, customFields: [{ _id: 'x', fieldId: 'f9', value: 'cash' }],
      money: { currency: 'USD', fareAccommodation: 400, hostPayout: 380.5, balanceDue: 0, isFullyPaid: true }, guest: { _id: 'g1', fullName: 'Ann Lee', email: 'ann@x.co', passportNumber: 'P1234567', identityNumber: 'ID999' } });
    assert.deepStrictEqual([rec.id, rec.fields.ConfirmationCode, rec.fields.GuestName, rec.fields.CheckInDate, rec.fields.Nights, rec.fields.Adults, rec.fields.Children, rec.fields.Currency, rec.fields.HostPayout, rec.fields.BalanceDue, rec.fields.FullyPaid, rec.fields.KeyCode, rec.fields.CancellationReason],
      ['r1', 'HMX', 'Ann Lee', '2026-12-10', 4, 2, 1, 'USD', 380.5, 0, true, '4411', 'Changed plans']);
    assert.deepStrictEqual([rec.options, rec.links, rec.custom], [{ ReservationStatus: ['Awaiting Payment'], Channels: ['Booking.com'] }, { Listings: ['l1'], Guests: ['g1'] }, [{ id: 'f9', value: 'cash' }]]);
    assert.ok(!/P1234567|ID999/.test(JSON.stringify(rec)), 'a passport or identity number was kept');
    for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf('Reservations').includes(key), key + ' is not a field of a reservation');
    // the plain list, without money: the listing is found on the stay, and nothing is made up
    const plain = kindOf(g, 'Reservations').shape({ reservationId: 'r2', status: 'checked_out', source: 'manual', stay: [{ listingId: 'l7', checkInDateLocalized: '2026-11-01', guestsCount: 2, numberOfGuests: { numberOfAdults: 2 } }] });
    assert.deepStrictEqual([plain.links.Listings, plain.fields.CheckInDate, plain.fields.GuestsCount, plain.fields.Adults, plain.fields.HostPayout, plain.options.ReservationStatus, plain.options.Channels], [['l7'], '2026-11-01', 2, 2, undefined, ['Checked Out'], ['Manual']]);
    // a status or a source Guesty adds later is kept as it reads
    assert.deepStrictEqual(kindOf(g, 'Reservations').shape({ reservationId: 'r3', status: 'on_hold', source: 'Some Agency' }).options, { ReservationStatus: ['On Hold'], Channels: ['Some Agency'] });
  });

  await test('people are brought in alike, with what the same person is found again by, and a vendor\'s bank account is never read', () => {
    const guest = kindOf(g, 'Guests').shape({ id: 'g1', fullName: 'Ann Lee', firstName: 'Ann', lastName: 'Lee', guestEmail: 'ann@x.co', guestOtherEmails: ['ann2@x.co'], guestPhone: '+16045550101', guestHometown: 'Calgary', preferredLanguage: ['en', 'fr'], tags: ['VIP'],
      allergies: ['feather'], returningGuest: true, address: { city: 'Calgary', country: 'Canada' }, passportNumber: 'P1', identityNumber: 'I1' });
    assert.deepStrictEqual([guest.id, guest.name, guest.emails, guest.phones], ['g1', 'Ann Lee', ['ann@x.co', 'ann2@x.co'], ['+16045550101']]);
    assert.deepStrictEqual([guest.fields.Email, guest.fields.OtherEmails, guest.fields.Phone, guest.fields.Hometown, guest.fields.Language, guest.fields.Tags, guest.fields.Allergies, guest.fields.ReturningGuest, guest.fields.City, guest.fields.Address],
      ['ann@x.co', ['ann2@x.co'], '+16045550101', 'Calgary', 'en, fr', ['VIP'], ['feather'], true, 'Calgary', 'Calgary, Canada']);
    assert.ok(!/"P1"|"I1"/.test(JSON.stringify(guest)));
    const owner = kindOf(g, 'HomeOwners').shape({ _id: 'o1', firstName: 'Omar', lastName: 'Diaz', email: 'omar@x.co', phone: '604 555 0102', address: '9 Owner Rd', personalAddress: { city: 'Vancouver' }, active: true, businessInformation: { businessName: 'Diaz Ltd', vatIdentificationNumber: 'VAT1' } });
    assert.deepStrictEqual([owner.name, owner.fields.FullName, owner.fields.Address, owner.fields.City, owner.fields.Active, owner.fields.BusinessName], ['Omar Diaz', 'Omar Diaz', '9 Owner Rd', 'Vancouver', true, 'Diaz Ltd']);
    assert.ok(!/VAT1/.test(JSON.stringify(owner)));
    const vendor = kindOf(g, 'Vendors').shape({ id: 'v1', company: 'Pipes Inc', firstName: 'Vic', lastName: 'Roy', phone: ['+16045550103'], email: ['vic@pipes.co', 'office@pipes.co'], code: 'PL-1', payoutMethod: { accountNumber: '000123456789', routingNumber: '021000021', bankName: 'Bank' } });
    assert.deepStrictEqual([vendor.fields.Company, vendor.fields.Email, vendor.fields.OtherEmails, vendor.fields.Phone, vendor.fields.Nickname], ['Pipes Inc', 'vic@pipes.co', ['office@pipes.co'], '+16045550103', 'PL-1']);
    assert.ok(!/000123456789|021000021/.test(JSON.stringify(vendor)), 'a bank account was kept');
    for (const [born, rec] of [['Guests', guest], ['HomeOwners', owner], ['Vendors', vendor]]) for (const key of Object.keys(rec.fields)) assert.ok(M.keysOf(born).includes(key), born + ': ' + key);
    const team = kindOf(g, 'TeamUsers').shape({ _id: 'u1', fullName: 'Tia Chen', emails: ['tia@x.co'], phones: ['+16045550104'], title: 'Cleaner', timezone: 'America/Vancouver', roles: [{ roleId: 'r', listingIds: ['l1'] }] });
    assert.deepStrictEqual([team.fields.Email, team.fields.Phone, team.fields.JobTitle, team.fields.Timezone], ['tia@x.co', '+16045550104', 'Cleaner', 'America/Vancouver']);
  });

  await test('the smaller kinds: a task whose columns come wrapped, a field an operator added, a tag, an amenity, a channel, the account', () => {
    const task = kindOf(g, 'PMSTasks').shape({ id: 't1', taskTitle: { children: 'Clean 4B' }, status: { children: 'in progress' }, type: 'cleaning', listing: { listingId: 'l1' }, reservation: 'r1', scheduledFor: { startTime: '2026-12-12T18:00:00Z', mustFinishBefore: '2026-12-12T22:00:00Z' }, assignee: { assigneeId: 'u1' } });
    assert.deepStrictEqual([task.fields.TaskTitle, task.fields.TaskStatus, task.fields.ScheduledFor, task.fields.MustFinishBefore, task.links], ['Clean 4B', 'in progress', '2026-12-12T18:00:00Z', '2026-12-12T22:00:00Z', { Listings: ['l1'], Reservations: ['r1'], TeamUsers: ['u1'] }]);
    const cf = kindOf(g, 'ListingCustomFields').shape;
    assert.deepStrictEqual([cf({ fieldId: 'f1', key: 'Door Code', displayName: 'door_code', type: 'text' }), cf({ fieldId: 'f2', key: 'Parking stalls', type: 'number' }), cf({ _id: 'f3', displayName: 'Since', type: 'date' })],
      [{ id: 'f1', name: 'Door Code', type: 'text' }, { id: 'f2', name: 'Parking stalls', type: 'decimal' }, { id: 'f3', name: 'Since', type: 'date' }]);
    assert.deepStrictEqual([kindOf(g, 'ListingTags').shape(' VIP '), kindOf(g, 'ListingTags').shape(''), kindOf(g, 'Amenities').shape({ name: 'Gym', group: 'Wellness' }).name, kindOf(g, 'Channels').shape({ _id: 'i1', platform: 'homeaway2' }).name, kindOf(g, 'Channels').shape({ _id: 'i2', platform: 'manual' }).name],
      [{ id: 'VIP', name: 'VIP' }, null, 'Gym', 'VRBO', 'Manual']);
    assert.deepStrictEqual(kindOf(g, 'PMSAccount').shape({ _id: 'acc', name: 'Stays', email: 'o@x.co', currency: 'CAD', timezone: 'America/Vancouver', companyInformation: { country: 'Canada' }, billing: { card: 'x' } }).fields,
      { AccountName: 'Stays', AccountEmail: 'o@x.co', AccountCurrency: 'CAD', AccountTimezone: 'America/Vancouver', AccountCountry: 'Canada' });
    const cx = kindOf(g, 'Complexes').shape({ id: 'c1', title: 'Tower', nickname: 'TWR', propertyIds: ['l1', 'l2'], tags: ['x'] });
    assert.deepStrictEqual([cx.fields.Title, cx.links.Listings], ['Tower', ['l1', 'l2']]);
    // what is counted and not imported yet has no shape
    assert.deepStrictEqual(g.kinds.filter(k => !k.shape).map(k => k.born), ['Conversations', 'GuestReviews', 'SavedReplies']);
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

  console.log(passed + ' PMS import tests passed' + (process.exitCode ? ', some failed' : ''));
})();
