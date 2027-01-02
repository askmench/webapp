// Tests for apps/3900264.reserve.js. Run: node apps/3900264.reserve.test.js
// Mench (apps/3900176.js), the connection (apps/3900164.js) and the PMS are stood in for: what is tested is who may make a
// booking, what is refused before anything is sent, and that nothing is sent until it is confirmed.
'use strict';
const assert = require('assert');
const { PmsError } = require('./43017');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
class Say extends Error {}
class Refuse extends Error {}

// A Mench with two listings of connection 10 (one with two owners), one of connection 20, a guest and a booking
// (`runs`: this member runs a space the connections are shared with)
function world({ perm = 'write', creator = 1, runs = false, books = true, refuse = null, gave = [], changes } = {}) {
  const sent = [], read = [], owners = [{ id: 501, h: 'Olive', kind: 'HomeOwners', name: 'Olive Owner', email: 'o@example.test', phone: '+1 604 555 0101', keepers: [10] }, { id: 502, h: 'Parviz', kind: 'HomeOwners', name: 'Parviz Partner', email: '', phone: '', keepers: [10] }];
  const listings = [
    { id: 101, h: 'Kits', t: 'Kits Beach Loft', parent: '', type: 'single', active: true, genie: true, max: 4, cur: 'CAD', day: '2026-12-25', keepers: [10], owners: [owners[0]] },      // (day: what day it is there)
    { id: 102, h: 'Gastown', t: 'Gastown Studio', parent: '', type: 'single', active: true, genie: false, max: 2, cur: 'CAD', day: '2026-12-26', keepers: [10], owners },
    { id: 103, h: 'Elsewhere', t: 'Elsewhere', parent: '', type: 'single', active: true, genie: true, max: 2, cur: 'USD', keepers: [20], owners: [] }];
  const people = [{ id: 301, h: 'Dana', kind: 'Guests', name: 'Dana Lee', email: 'd@example.test', phone: '', keepers: [10] }, { id: 302, h: 'Other', kind: 'Guests', name: 'Other Guest', email: '', phone: '', keepers: [20] }, ...owners];
  const booking = { h: 'B1', code: 'HM-1', guest: 'Dana Lee', listing: { h: 'Kits', t: 'Kits Beach Loft' }, in: '2027-02-10', out: '2027-02-14', nights: 4, guests: 2, cur: 'CAD', status: 'Confirmed', fare: 840, cleaning: 90, guestOf: people[0] };
  const P = { names: new Map(), manages: (id, action) => creator === 1 || runs || gave.includes(action), listings: () => listings, listing: h => listings.find(l => l.h.toLowerCase() === String(h || '').toLowerCase()) || null, person: h => people.find(p => p.h.toLowerCase() === String(h || '').replace(/^@/, '').toLowerCase()) || null,
    booking: h => (h === 'B1' ? booking : null), clashes: (h, a, b) => (h === 'Kits' && a < '2027-02-14' && b > '2027-02-10' ? [{ h: 'B1', code: 'HM-1', guest: 'Dana Lee', in: '2027-02-10', out: '2027-02-14', status: 'Confirmed', listing: 'Kits Beach Loft' }] : []) };
  const adapter = id => ({ books: books && id === 10 ? { changes, statuses: ['confirmed', 'reserved', 'awaiting_payment', 'inquiry'],
    make: async (c, want) => { sent.push(['make', want]); if (refuse) throw refuse; return { id: 'r' + sent.length, code: 'GY-' + sent.length, status: want.status }; },
    owner: async (c, want) => { sent.push(['owner', want]); if (refuse) throw refuse; return { id: 'r' + sent.length, code: 'GY-' + sent.length, status: 'confirmed' }; } } : null });
  const pms = { reach: async id => ({ conn: { id, handle: 'Conn' + id, name: 'Guesty ' + id, creator, pms: { name: 'Guesty' } } }), adapterOf: conn => adapter(conn.id), permOf: async () => perm,
    clientFor: async () => ({}), readSoon: (...a) => read.push(a) };
  const engine = { pmsIdOf: async (conn, born, id) => (conn === 10 ? { 101: 'L-kits', 102: 'L-gastown', 301: 'G-dana', 501: 'O-olive', 502: 'O-parviz' }[id] || '' : '') };
  const later = [];
  const reserve = require('./3900264.reserve')({ pms, engine, portfolio: { forBooking: async () => P }, Say, Refuse, log: () => {}, soon: fn => later.push(fn) });
  return { reserve, sent, read, later };
}
const me = { id: 1 }, site = { id: 7 };
const stay = (more = {}) => ({ kind: 'guest', listing: 'Kits', in: '2027-03-01', out: '2027-03-05', guests: { adults: 2 }, guest: 'Dana', ...more });

(async () => {
  await test('the window offers the listings a member can make a booking on, and says why when there is none', async () => {
    const f = await world().reserve.form(me, { from: 'B1' });
    assert.deepStrictEqual(f.listings.map(l => [l.h, l.conn, l.genie, l.owners.length]), [['Kits', 'Conn10', true, 1], ['Gastown', 'Conn10', false, 2]]);      // the one Reservations shows comes first; another app's listing is not offered
    assert.deepStrictEqual([f.can, f.from.code, f.from.listing, f.from.fare, f.from.guestOf.h], [true, 'HM-1', 'Kits', 840, 'Dana']);
    const read = await world({ perm: 'read' }).reserve.form(me);
    assert.strictEqual(read.can, false); assert.match(read.why, /Read and write for Reservations/);
    const theirs = await world({ creator: 2 }).reserve.form(me);
    assert.strictEqual(theirs.can, false); assert.match(theirs.why, /Only whoever made the connection or runs a space it is shared with does that, and members who were given it/);
    const led = await world({ creator: 2, runs: true }).reserve.form(me); assert.deepStrictEqual([led.can, led.listings.length, led.connections[0].mine], [true, 2, false], 'whoever runs a space it is shared with, though they did not make it');
    assert.match((await world({ creator: 2, runs: true, perm: 'read' }).reserve.form(me)).why, /Whoever made that connection can give it Read and write/);
    // somebody who was given one of the two, and runs nothing: what they may do with each home is said with it
    const given = async (...gave) => { const w = world({ creator: 2, gave, changes: { nights: async () => {} } }), r = await w.reserve.form(me); return [r.can, r.listings.map(l => [l.h, l.makes, l.blocks]), await w.reserve.make(site, me, stay()).then(x => !!x.preview, e => e instanceof Refuse && /members who were given it/.test(e.message) && 'refused')]; };
    assert.deepStrictEqual(await given('MayMakeReservations'), [true, [['Kits', true, false], ['Gastown', true, false]], true]); assert.deepStrictEqual(await given('MayBlockNights'), [true, [['Kits', false, true], ['Gastown', false, true]], 'refused']); assert.deepStrictEqual(await given('MayChangeReservations'), [false, [], 'refused']);
    const cannot = await world({ books: false }).reserve.form(me);
    assert.strictEqual(cannot.can, false); assert.match(cannot.why, /cannot make a reservation from Mench yet/);
  });

  await test('nothing is sent until it is confirmed: the first answer is what would be made, with what is already on those nights', async () => {
    const w = world(), r = await w.reserve.make(site, me, stay({ in: '2027-02-12', out: '2027-02-16', fare: '800', from: 'B1' }));
    assert.strictEqual(w.sent.length, 0);
    const p = r.preview;
    assert.deepStrictEqual([p.kind, p.listing.t, p.nights, p.status, p.guest, p.fare, p.cleaning, p.from.code], ['guest', 'Kits Beach Loft', 4, 'confirmed', { name: 'Dana Lee', h: 'Dana', existing: true }, 800, null, 'HM-1']);
    assert.deepStrictEqual(p.clashes.map(c => c.code), ['HM-1']);
    assert.ok(p.warnings.some(x => /already holds a reservation/.test(x)));
    const off = (await w.reserve.make(site, me, stay({ listing: 'Gastown', guests: { adults: 2, children: 1 } }))).preview;
    assert.ok(off.warnings.some(x => /Genie is not on/.test(x)) && off.warnings.some(x => /sleeps 2/.test(x)));
    // the night of the 25th is over once it is the 26th at that home, and not while it is the 25th still at the other
    const over = async listing => (await w.reserve.make(site, me, stay({ listing, in: '2026-12-25', out: '2026-12-26' }))).preview.warnings.some(x => /in the past/.test(x)); assert.deepStrictEqual([await over('Kits'), await over('Gastown')], [false, true]);
  });

  await test('confirmed, a guest\'s booking is made once through the connection, and read back from the PMS', async () => {
    const w = world(), r = await w.reserve.make(site, me, stay({ fare: '800', cleaning: '90', status: 'reserved', skip: { terms: true }, confirm: true }));
    assert.deepStrictEqual(r.made, { code: 'GY-1', status: 'reserved', id: 'r1' });
    assert.deepStrictEqual(w.sent, [['make', { listing: 'L-kits', in: '2027-03-01', out: '2027-03-05', adults: 2, children: 0, infants: 0, pets: 0, guestId: 'G-dana', status: 'reserved', source: 'Mench', skip: { calendar: false, terms: true }, fare: 800, cleaning: 90 }]]);
    assert.strictEqual(w.later.length, 2); w.later[0]();
    assert.deepStrictEqual(w.read[0].slice(0, 3), [10, 'Reservations', 'r1']); assert.strictEqual(w.read[0][3].code, 'GY-1');
    // a new guest is sent with all four, the phone as the world writes one
    const n = world(); await n.reserve.make(site, me, stay({ guest: { first: ' Ana ', last: 'Lima', email: 'ana@example.test', phone: '+1 (604) 555-0100' }, confirm: true }));
    assert.deepStrictEqual(n.sent[0][1].guest, { first: 'Ana', last: 'Lima', email: 'ana@example.test', phone: '+16045550100' });
  });

  await test('an owner\'s stay names its owner, and their friends and family are told apart', async () => {
    const w = world();
    await assert.rejects(w.reserve.make(site, me, stay({ kind: 'owner', listing: 'Gastown', guest: null })), e => e instanceof Say && /which owner/.test(e.message));      // two owners: one is chosen
    const r = await w.reserve.make(site, me, stay({ kind: 'owner', listing: 'Gastown', owner: '@Parviz', guest: null, note: ' Late ', confirm: true }));
    assert.strictEqual(r.kind, 'owner');
    assert.deepStrictEqual(w.sent[0], ['owner', { listing: 'L-gastown', in: '2027-03-01', out: '2027-03-05', adults: 2, children: 0, infants: 0, pets: 0, owner: { id: 'O-parviz', name: 'Parviz Partner', email: '', phone: '' }, family: false, note: 'Late' }]);
    await w.reserve.make(site, me, stay({ kind: 'family', guest: { first: 'Fam', last: 'Ily', email: 'f@example.test', phone: '+16045550155' }, confirm: true }));      // one owner: theirs
    assert.deepStrictEqual([w.sent[1][1].family, w.sent[1][1].owner.id, w.sent[1][1].owner.phone, w.sent[1][1].guest.first], [true, 'O-olive', '+16045550101', 'Fam']);
  });

  await test('what cannot be a booking is said in words, and never reaches the PMS', async () => {
    const w = world(), no = async (body, re) => assert.rejects(w.reserve.make(site, me, { ...body, confirm: true }), e => e instanceof Say && re.test(e.message), JSON.stringify(body).slice(0, 80));
    await no(stay({ listing: 'Nowhere' }), /Choose the listing/);
    await no(stay({ out: '2027-03-01' }), /departure comes after/);
    await no(stay({ in: 'soon' }), /day of arrival/);
    await no(stay({ out: '2028-06-01' }), /365 nights at the most/);
    await no(stay({ guests: { adults: 0 } }), /at least one adult/);
    await no(stay({ guest: null }), /who the guest is/);
    await no(stay({ guest: 'Other' }), /does not keep this guest/);
    await no(stay({ guest: 'Olive' }), /not a guest/);
    await no(stay({ guest: { first: 'A', last: 'B', email: 'a@b.test', phone: '604 555 0100' } }), /country code/);
    await no(stay({ guest: { first: 'A', last: 'B', email: 'nobody', phone: '+16045550100' } }), /email/);
    await no(stay({ fare: 'lots' }), /amount as a number/);
    assert.strictEqual(w.sent.length, 0);
    await assert.rejects(world().reserve.make(site, me, stay({ listing: 'Elsewhere' })), e => e instanceof Refuse);      // another app's listing
    await assert.rejects(world({ perm: 'read' }).reserve.make(site, me, stay()), e => e instanceof Refuse && /Read and write for Reservations/.test(e.message));
    await assert.rejects(world({ creator: 2 }).reserve.make(site, me, stay()), e => e instanceof Refuse);
    // a key reads what would be made, and never makes it
    const k = world(); assert.ok((await k.reserve.make(site, { id: 1, viaKey: true }, stay())).preview);
    await assert.rejects(k.reserve.make(site, { id: 1, viaKey: true }, stay({ confirm: true })), e => e instanceof Refuse && /not through a key/.test(e.message));
    assert.strictEqual(k.sent.length, 0);
  });

  await test('a decline is said in the PMS\'s own words, a silence warns that it may have been made, and nothing is read back', async () => {
    const d = world({ refuse: new PmsError('Guesty answered 401', { kind: 'error', status: 401, said: 'Listing is not available for the requested dates' }) });
    await assert.rejects(d.reserve.make(site, me, stay({ confirm: true })), e => e instanceof Say && /did not make it: Listing is not available/.test(e.message));
    const bare = world({ refuse: new PmsError('Guesty answered 401', { kind: 'error', status: 401, said: '' }) });
    await assert.rejects(bare.reserve.make(site, me, stay({ confirm: true })), e => e instanceof Say && /these nights are taken there/.test(e.message));
    const s = world({ refuse: new PmsError('Guesty did not answer', { kind: 'network' }) });
    await assert.rejects(s.reserve.make(site, me, stay({ confirm: true })), e => e instanceof Say && /may have been made/.test(e.message));
    assert.deepStrictEqual([d.later.length, s.later.length, s.sent.length], [0, 0, 1]);      // asked once, not again
    await s.reserve.make(site, me, stay()).then(r => assert.ok(r.preview));      // and the member can go on: nothing is left held
  });

  await test('twenty in an hour for one member, and no more', async () => {
    const w = world();
    for (let i = 0; i < 20; i++) await w.reserve.make(site, me, stay({ confirm: true }));
    await assert.rejects(w.reserve.make(site, me, stay({ confirm: true })), e => e instanceof Say && /a lot of reservations/.test(e.message));
    assert.strictEqual(w.sent.length, 20);
    await w.reserve.make(site, { id: 2 }, stay()).catch(e => assert.ok(e instanceof Refuse));      // another member is counted apart (and here did not make the connection)
  });

  console.log('reserve: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
