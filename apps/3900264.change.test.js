// Tests for apps/3900264.change.js and apps/43017.change.js. Run: node apps/3900264.change.test.js
// Mench (apps/3900176.js), the connection (apps/3900164.js) and Guesty are stood in for: what is tested is whose bookings can be changed and by whom, that nothing is sent until it is
// confirmed, that a taken night is never passed over, what is said where Guesty does not answer, and what Guesty is told in the end. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const { PmsError } = require('./43017'), entities = require('../entities'), Change = require('./3900264.change'), Guesty = require('./43017.change');
require('./3900264.bookings').put({ stage: { inquiry: 'asked', confirmed: 'sure', canceled: 'off' } });
Object.assign(entities, { tree: async (q, born) => (born === 'OwnChannels' ? { id: 1, kids: [{ id: 11 }, { id: 12 }] } : null), called: async () => new Map([[11, ['Direct']], [12, ['By hand', 'Manual']]]) });      // (a channel is found by every name it ever had)

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
class Say extends Error {}
class Refuse extends Error {}
const silent = () => new PmsError('Guesty did not answer', { kind: 'network' });

/* Two homes of connection 10 and one of connection 20; a booking of our own (B1, 4 nights at Kits), one of Airbnb (B2), and one that was cancelled (B3).
   `there`: how it stands at the PMS, changed by what is sent as it would be there. `held`: the nights that are taken there, { listing: [day] } */
function world({ perm = 'write', creator = 1, runs = false, gave = [], can = true, there = {}, held = {}, fail = {}, asks = { total: 1100, fare: 1000, cleaning: 90, taxes: 10 }, came = asks } = {}) {
  const sent = [], read = [], kept = [], later = [];
  const at = { in: '2027-02-10', out: '2027-02-14', listing: 'L-kits', status: 'Confirmed', guests: 2, party: { adults: 2 }, leaves: '', money: { cur: 'CAD', fare: 840, cleaning: 90, taxes: 10, total: 940, payout: 900, paid: 500, due: 440 }, ...there };
  const listings = [{ id: 101, h: 'Kits', t: 'Kits Beach Loft', parent: '', type: 'single', active: true, genie: true, max: 4, day: '2026-12-25', leaves: '11:00', comes: '16:00', keepers: [10] }, { id: 102, h: 'Gastown', t: 'Gastown Studio', parent: '', type: 'single', active: true, genie: false, max: 1, day: '2026-12-25', leaves: '', keepers: [10] },
    { id: 103, h: 'Elsewhere', t: 'Elsewhere', parent: '', type: 'single', active: true, genie: true, max: 9, day: '2026-12-25', keepers: [20] }];
  const row = (id, h, ch, status = 'Confirmed') => ({ id, h, code: 'GY-' + h, guest: 'Dana Lee', ch, status, listing: { h: 'Kits', t: 'Kits Beach Loft' }, in: at.in, out: at.out, keepers: [10] }), rows = [row(901, 'B1', 'Manual'), row(902, 'B2', 'Airbnb'), row(903, 'B3', 'Direct', 'Canceled'), { ...row(904, 'B4', 'Manual'), guest: 'Sam Next', in: '2027-02-14', out: '2027-02-16' }];
  const P = { manages: (id, action) => creator === 1 || runs || gave.includes(action), listings: () => listings, listing: h => listings.find(l => l.h === h) || null, booking: h => rows.find(r => r.h === h) || null, bookingBy: id => rows.find(r => r.id === id) || null, clashes: (h, a, b) => rows.filter(r => r.h === 'B4' && h === 'Kits' && r.in < b && r.out > a) };
  const go = (what, args, then) => { sent.push([what, args]); const f = fail[what]; if (f) { if (f.done) then && then(); throw f.e; } return then ? then() : undefined; };
  const changes = {
    now: async () => ({ ...at, money: at.money && { ...at.money } }),
    taken: async (c, l, a, z, own) => { if (held === null) return null; return (held[l] || []).filter(d => (d.day || d) >= a && (d.day || d) < z).map(d => (typeof d === 'string' ? { day: d, why: 'booked', booking: 'r4', note: '' } : d)); },
    price: async () => (asks ? { cur: 'CAD', ...asks } : null),
    dates: async (c, id, w) => go('dates', w, () => { Object.assign(at, { in: w.in, out: w.out, money: { ...at.money, ...came } }); return { ...at.money }; }),
    home: async (c, id, w) => go('home', w, () => { Object.assign(at, { listing: w.listing, money: { ...at.money, ...asks } }); return { ...at.money }; }),
    end: async (c, id, w) => go('end', w, () => { at.status = 'Canceled'; }),
    fare: async (c, id, w) => go('fare', w), leaves: async (c, id, w) => go('leaves', w, () => { at.leaves = w.time; }), comes: async (c, id, w) => go('comes', w, () => { at.comes = w.time; }), charge: async (c, id, w) => go('charge', w), nights: async (c, l, w) => go('nights', { listing: l, ...w })
  };
  const pms = { reach: async id => ({ conn: { id, site: 7, handle: 'Conn' + id, name: 'Guesty ' + id, creator, pms: { name: 'Guesty' } } }), adapterOf: () => ({ books: can ? { changes, reasons: { maintenance: 'Maintenance', owner: 'Owner block' } } : {} }), permOf: async () => perm, clientFor: async () => ({}),
    readSoon: (...a) => read.push(a), changedTo: async (way, m, id, { facts = [], words = [], why }) => { kept.push([m.id, id, [...facts.map(f => f.name + ': ' + (f.from ? f.from + ' → ' : '') + f.to), ...words, ...(why ? ['Why: ' + why] : [])]]); }, changed: async id => kept.filter(k => k[1] === id).map(k => ({ id: 1, at: 'then', by: { handle: 'Me', name: 'Me' }, lines: k[2] })) };
  const engine = { pmsIdOf: async (conn, born, id) => (conn === 10 ? { 101: 'L-kits', 102: 'L-gastown', 901: 'r1', 902: 'r2', 903: 'r3', 904: 'r4' }[id] || '' : ''), objOf: async (conn, born, id) => ({ r1: 901, r4: 904 }[id] || 0) };
  const rebook = Change({ q: async () => [], pms, engine, portfolio: { forBooking: async () => P }, Say, Refuse, soon: fn => later.push(fn) });
  return { rebook, sent, read, kept, later, at };
}
const me = { id: 1 }, site = { id: 7 }, other = (more = {}) => ({ booking: 'B1', do: 'dates', in: '2027-02-10', out: '2027-02-16', why: 'They stay two nights more', ...more });
const both = async (w, body) => { const { preview } = await w.rebook.change(site, me, body); assert.strictEqual(w.sent.length, 0); return w.rebook.change(site, me, { ...body, seen: preview.seen, confirm: true }); };      // looked at, and then confirmed, as the window does it

(async () => {
  await test('a booking of our own can be changed, one of a booking site is changed there, and one that is over is not changed at all', async () => {
    const w = world(), may = async h => { const r = await w.rebook.may(me, h); return [r.can, r.app || r.site || '']; };
    assert.deepStrictEqual([await may('B1'), await may('B2'), await may('B3'), await may('Nobody')], [[true, 'Guesty'], [false, 'Airbnb'], [false, ''], [false, '']]);
    await assert.rejects(w.rebook.change(site, me, other({ booking: 'B2', confirm: true })), e => e instanceof Say && /came from Airbnb, and is changed there/.test(e.message));
    await assert.rejects(world({ there: { status: 'Canceled' } }).rebook.change(site, me, other()), e => e instanceof Say && /does not go ahead/.test(e.message));      // cancelled there a moment ago, and not known here yet
    assert.match((await world({ perm: 'read' }).rebook.may(me, 'B1')).why, /Read and write for Reservations/); assert.match((await world({ creator: 2 }).rebook.may(me, 'B1')).why, /Only whoever made the connection or runs a space it is shared with does that, and members who were given it/);
    assert.strictEqual((await world({ creator: 2, runs: true }).rebook.may(me, 'B1')).can, true, 'whoever runs a space the connection is shared with'); assert.match((await world({ creator: 2, runs: true, perm: 'read' }).rebook.may(me, 'B1')).why, /Whoever made that connection can give it Read and write/);
    for (const c of [{ perm: 'read' }, { creator: 2 }, { can: false }]) { const x = world(c); await assert.rejects(x.rebook.change(site, me, other({ confirm: true })), e => e instanceof Refuse); assert.strictEqual(x.sent.length, 0); }
  });

  await test('to change a booking, to end one and to take nights off sale are three rights, and whoever was given one has no other', async () => {
    const given = async (...gave) => { const w = world({ creator: 2, gave }), tried = async work => work.then(() => 'done', e => (e instanceof Refuse && /members who were given it/.test(e.message) ? 'refused' : e.message)), { can, does } = await w.rebook.may(me, 'B1');
      return [can, does && [does.change, does.end], await tried(w.rebook.form(me, { booking: 'B1' })), await tried(w.rebook.change(site, me, other())), await tried(w.rebook.change(site, me, other({ do: 'end' }))), await tried(w.rebook.nights(site, me, { listing: 'Gastown', in: '2027-03-01', out: '2027-03-03', why: 'Painting' }))]; };
    assert.deepStrictEqual(await given(), [false, undefined, 'refused', 'refused', 'refused', 'refused']);
    assert.deepStrictEqual(await given('MayChangeReservations'), [true, [true, false], 'done', 'done', 'refused', 'refused']);
    assert.deepStrictEqual(await given('MayCancelReservations'), [true, [false, true], 'done', 'refused', 'done', 'refused']);
    assert.deepStrictEqual(await given('MayBlockNights'), [false, undefined, 'refused', 'refused', 'refused', 'done']);
  });

  await test('nothing is sent until it is confirmed: the first answer is how it stands beside how it would', async () => {
    const w = world(), { preview: p } = await w.rebook.change(site, me, other());
    assert.strictEqual(w.sent.length, 0);
    assert.deepStrictEqual([p.was.in, p.was.out, p.was.nights, p.was.money.total, p.then.out, p.then.nights, p.then.money.total, p.can, p.why], ['2027-02-10', '2027-02-14', 4, 940, '2027-02-16', 6, 1100, true, 'They stay two nights more']);
    // a key reads what would be, and never changes it
    assert.ok((await w.rebook.change(site, { id: 1, viaKey: true }, other())).preview); await assert.rejects(w.rebook.change(site, { id: 1, viaKey: true }, other({ confirm: true })), e => e instanceof Refuse && /not through a key/.test(e.message));
    const f = await w.rebook.form(me, { booking: 'B1' }); assert.deepStrictEqual([f.now.out, f.leaves, f.homes.map(h => h.h), f.app], ['2027-02-14', '11:00', ['Gastown'], 'Guesty']);      // (the home of another connection is not offered)
  });

  await test('other nights: changed once, kept as the member with why, and read back with its home', async () => {
    const w = world(), r = await both(w, other());
    assert.deepStrictEqual([w.sent, r.notes], [[['dates', { in: '2027-02-10', out: '2027-02-16', terms: false }]], []]);
    assert.deepStrictEqual(w.kept, [[1, 901, ['Departure: 2027-02-14 → 2027-02-16', 'Price: CAD 940.00 → CAD 1100.00', 'Why: They stay two nights more']]]);
    w.later[0](); assert.deepStrictEqual(w.read.map(x => x.slice(0, 3)), [[10, 'Reservations', 'r1'], [10, 'PMSBlocks', 'L-kits']]);
    assert.strictEqual((await w.rebook.may(me, 'B1')).past.length, 1);
  });

  await test('a night somebody else has is never passed over, and who has it is said', async () => {
    const w = world({ held: { 'L-kits': ['2027-02-14', '2027-02-15', { day: '2027-02-20', why: 'hand', booking: '', note: 'Painter' }] } }), { preview: p } = await w.rebook.change(site, me, other({ out: '2027-02-21' }));
    assert.deepStrictEqual([p.can, p.taken], [false, [{ from: '2027-02-14', to: '2027-02-16', why: 'booked', note: undefined, h: 'B4', code: 'GY-B4', guest: 'Sam Next' }, { from: '2027-02-20', to: '2027-02-21', why: 'hand', note: 'Painter' }]]);
    await assert.rejects(w.rebook.change(site, me, other({ out: '2027-02-21', confirm: true })), e => e instanceof Say && /was taken meanwhile. Nothing was changed/.test(e.message));
    const own = day => ({ day, why: 'booked', booking: '', note: '' }), x = world({ held: { 'L-kits': [own('2027-02-12'), own('2027-02-14')] } }); assert.deepStrictEqual((await x.rebook.change(site, me, other())).preview.taken.map(t => t.from), ['2027-02-14']);      // (a night of its own that names no booking is not in its way)
    await assert.rejects(world({ held: null }).rebook.change(site, me, other()), e => e instanceof Say && /does not give the calendar/.test(e.message));      // a calendar nobody can read is not a free one
    assert.strictEqual(w.sent.length, 0);
  });

  await test('what was changed meanwhile is not changed on top of it, and two changes of one home do not cross', async () => {
    const w = world(), { preview: p } = await w.rebook.change(site, me, other()); w.at.out = '2027-02-15';
    await assert.rejects(w.rebook.change(site, me, other({ seen: p.seen, confirm: true })), e => e instanceof Say && /changed meanwhile/.test(e.message)); assert.strictEqual(w.sent.length, 0);
    const x = world(), all = await Promise.allSettled([x.rebook.change(site, me, other({ confirm: true })), x.rebook.change(site, me, other({ out: '2027-02-17', confirm: true }))]);
    assert.deepStrictEqual([all.map(r => r.status).sort(), x.sent.length], [['fulfilled', 'rejected'], 1]); assert.match(all.find(r => r.status === 'rejected').reason.message, /under way/);
  });

  await test('the price: what the PMS asks, the one it had, or another, brought to it by the difference alone', async () => {
    const w = world(); await both(w, other({ price: 'same' }));
    assert.deepStrictEqual(w.sent.slice(1), [['fare', { by: -160, why: 'They stay two nights more' }]]); assert.ok(w.kept[0][2].every(l => !/^(Price|Fare)/.test(l)));      // (the same as it was: nothing to say)
    const y = world(), { preview: p } = await y.rebook.change(site, me, other({ price: 'set', amount: '1,250.50'.replace(',', '') })); assert.deepStrictEqual([p.then.money.fare, p.then.money.total], [1250.5, null]);      // (what the PMS adds to it is not guessed)
    await y.rebook.change(site, me, other({ price: 'set', amount: '1250.50', confirm: true })); assert.deepStrictEqual([y.sent[1], y.kept[0][2][1]], [['fare', { by: 250.5, why: 'They stay two nights more' }], 'Fare: CAD 840.00 → CAD 1250.50']);
    await assert.rejects(world().rebook.change(site, me, other({ price: 'set', amount: 'cheap' })), e => e instanceof Say && /amount as a number/.test(e.message));
    // changed, and the price refused: said, and not hidden
    const z = world({ fail: { fare: { e: new PmsError('no', { kind: 'error', status: 400, said: 'Not on this one' }) } } }), r = await both(z, other({ price: 'same' })); assert.match(r.notes[0], /its price is not the one you chose/);
    // it came to another price than it had said
    assert.match((await both(world({ came: { total: 1180, fare: 1080 } }), other())).notes[0], /came to CAD 1180.00, and had said 1100.00/);
    assert.ok((await world({ asks: null }).rebook.change(site, me, other())).preview.warnings.some(x => /does not say what these nights cost/.test(x)));
  });

  await test('another home of the same connection, and what to mind there', async () => {
    const w = world(), body = { booking: 'B1', do: 'home', listing: 'Gastown', why: 'The heating is broken' }, { preview: p } = await w.rebook.change(site, me, body);
    assert.ok(p.warnings.some(x => /sleeps 1, and 2 stay/.test(x))); await w.rebook.change(site, me, { ...body, confirm: true });
    assert.deepStrictEqual(w.sent, [['home', { listing: 'L-gastown', terms: false }]]); assert.strictEqual(w.kept[0][2][0], 'Listing: Kits Beach Loft → Gastown Studio');
    w.later[0](); assert.deepStrictEqual(w.read.map(x => x[2]), ['r1', 'L-kits', 'L-gastown']);
    await assert.rejects(w.rebook.change(site, me, { ...body, listing: 'Elsewhere' }), e => e instanceof Say && /no longer keeps/.test(e.message));
  });

  await test('a late check-out: the hour, the charge, and who arrives that day', async () => {
    const w = world(), body = { booking: 'B1', do: 'late', time: '14:00', amount: '50', why: 'Their flight is at six' }, { preview: p } = await w.rebook.change(site, me, body);
    assert.deepStrictEqual(p.late, { time: '14:00', amount: 50, was: '11:00' }); assert.ok(p.warnings.some(x => /Sam Next arrives that day/.test(x)));
    await w.rebook.change(site, me, { ...body, confirm: true }); assert.deepStrictEqual(w.sent, [['leaves', { time: '14:00' }], ['charge', { title: 'Late check-out until 14:00', amount: 50, why: 'Their flight is at six', day: '2027-02-14', as: 'late' }]]);
    assert.deepStrictEqual(w.kept[0][2], ['Leaves at: 11:00 → 14:00', 'Late check-out: CAD 50.00', 'Why: Their flight is at six']);
    const free = world(); await free.rebook.change(site, me, { ...body, amount: '', confirm: true }); assert.deepStrictEqual(free.sent.map(s => s[0]), ['leaves']);      // nothing asked, nothing charged
    await assert.rejects(w.rebook.change(site, me, { ...body, time: '10:00' }), e => e instanceof Say && /leave at/.test(e.message));
    const no = world({ fail: { charge: { e: silent() } } }), r = await both(no, body); assert.match(r.notes[0], /look there whether it is on/); assert.ok(no.kept[0][2].every(l => !/^Late check-out/.test(l))); assert.strictEqual(no.sent.filter(s => s[0] === 'charge').length, 1);      // a charge is never sent twice
  });

  await test('an early check-in: the hour, the charge, and who leaves that day; and anything else that is charged for', async () => {
    const w = world({ there: { in: '2027-02-16', out: '2027-02-18' } }), body = { booking: 'B1', do: 'early', time: '13:00', amount: '40', why: 'Asked for on their page' }, { preview: p } = await w.rebook.change(site, me, body);
    assert.deepStrictEqual([p.adds, p.late], [{ time: '13:00', amount: 40, was: '16:00' }, null]); assert.ok(p.warnings.some(x => /Sam Next leaves that day/.test(x)));
    await w.rebook.change(site, me, { ...body, confirm: true }); assert.deepStrictEqual(w.sent, [['comes', { time: '13:00' }], ['charge', { title: 'Early check-in at 13:00', amount: 40, why: 'Asked for on their page', day: '2027-02-16', as: 'early' }]]);
    assert.deepStrictEqual(w.kept[0][2], ['Arrives at: 16:00 → 13:00', 'Early check-in: CAD 40.00', 'Why: Asked for on their page']); await assert.rejects(w.rebook.change(site, me, body), e => e instanceof Say && /arrive at 13:00 already/.test(e.message));
    const a = world(), crib = { booking: 'B1', do: 'add', title: 'A crib for a baby', amount: '25', why: 'Asked for on their page' }; await both(a, crib); assert.deepStrictEqual([a.sent, a.kept[0][2]], [[['charge', { title: 'A crib for a baby', amount: 25, why: 'Asked for on their page', day: '2027-02-10', as: 'add' }]], ['A crib for a baby: CAD 25.00', 'Why: Asked for on their page']]);
    const no = world({ fail: { charge: { e: silent() } } }); await assert.rejects(both(no, crib), e => e instanceof Say && /look there whether it is on/.test(e.message)); assert.deepStrictEqual([no.sent.length, no.kept.length], [1, 0]); await assert.rejects(a.rebook.change(site, me, { ...crib, title: ' ' }), e => e instanceof Say && /what is charged for/.test(e.message)); await assert.rejects(a.rebook.change(site, me, { ...crib, amount: '0' }), e => e instanceof Say && /as a number/.test(e.message));
  });

  await test('ended: said that nothing is given back, and an inquiry is closed', async () => {
    const w = world(), body = { booking: 'B1', do: 'end', by: 'GUEST', why: 'They are ill' }, { preview: p } = await w.rebook.change(site, me, body);
    assert.ok(p.warnings.some(x => /CAD 500.00 was paid/.test(x))); await w.rebook.change(site, me, { ...body, confirm: true });
    assert.deepStrictEqual([w.sent, w.kept[0][2]], [[['end', { asked: false, by: 'guest', why: 'They are ill' }]], ['Status: Confirmed → Canceled', 'Why: They are ill']]);
    const i = world({ there: { status: 'Inquiry', money: null } }); await both(i, { ...body, by: 'anybody' }); assert.deepStrictEqual(i.sent[0], ['end', { asked: true, by: 'anybody', why: 'They are ill' }]);
  });

  await test('no answer: it is not sent again, but asked how it stands', async () => {
    const done = world({ fail: { dates: { e: silent(), done: true } } }), r = await both(done, other()); assert.deepStrictEqual([done.sent.length, r.done.do, done.kept.length], [1, 'dates', 1]);      // it had done it
    const not = world({ fail: { dates: { e: silent() } } }); await assert.rejects(both(not, other()), e => e instanceof Say && /stands as it was. Try again/.test(e.message)); assert.deepStrictEqual([not.sent.length, not.kept.length], [1, 0]);
    const no = world({ fail: { dates: { e: new PmsError('401', { kind: 'error', status: 401, said: '' }) } } }); await assert.rejects(both(no, other()), e => e instanceof Say && /declined it: a night is taken there/.test(e.message));
    assert.ok((await no.rebook.change(site, me, other())).preview);      // and the member can go on: nothing is left held
  });

  await test('what cannot be is said in words, and never reaches the PMS', async () => {
    const w = world(), no = async (body, re) => assert.rejects(w.rebook.change(site, me, { ...body, confirm: true }), e => e instanceof Say && re.test(e.message), JSON.stringify(body).slice(0, 80));
    await no(other({ why: ' ' }), /in a line why/); await no(other({ in: 'soon' }), /day of arrival/); await no(other({ out: '2027-02-10' }), /departure comes after/); await no(other({ out: '2028-06-01' }), /365 nights at the most/); await no(other({ out: '2027-02-14' }), /its nights already/);
    await no(other({ do: 'home', listing: 'Nowhere' }), /Choose the listing/); await no(other({ do: 'home', listing: 'Kits' }), /in that home already/); await no(other({ do: 'late', time: 'noon' }), /the hour they leave/); await no(other({ booking: 'Nobody' }), /not a reservation/);
    assert.strictEqual(w.sent.length, 0);
  });

  await test('nights closed by hand and opened again: never where somebody stays, and only those a hand closed', async () => {
    const w = world({ held: { 'L-kits': ['2027-02-14', { day: '2027-03-02', why: 'hand', booking: '', note: 'Painter' }, { day: '2027-03-03', why: 'hand', booking: '', note: 'Painter' }, { day: '2027-03-04', why: 'around', booking: '', note: '' }] } }), body = { listing: 'Kits', in: '2027-03-10', out: '2027-03-13', reason: 'maintenance', why: 'New floor' };
    assert.deepStrictEqual([(await w.rebook.nights(site, me, body)).preview.nights, w.sent.length], [3, 0]);
    await w.rebook.nights(site, me, { ...body, confirm: true }); assert.deepStrictEqual([w.sent, w.kept], [[['nights', { listing: 'L-kits', from: '2027-03-10', to: '2027-03-13', open: false, reason: 'Maintenance', why: 'New floor' }]], [[1, 101, ['Nights blocked: 2027-03-10 to 2027-03-13', 'Why: New floor']]]]);
    await assert.rejects(w.rebook.nights(site, me, { ...body, in: '2027-02-13', confirm: true }), e => e instanceof Say && /Somebody stays there/.test(e.message));
    await w.rebook.nights(site, me, { listing: 'Kits', in: '2027-03-01', out: '2027-03-06', open: true, confirm: true }); assert.deepStrictEqual(w.sent[1], ['nights', { listing: 'L-kits', from: '2027-03-02', to: '2027-03-04', open: true, reason: undefined, why: '' }]);
    await assert.rejects(w.rebook.nights(site, me, { listing: 'Kits', in: '2027-03-20', out: '2027-03-21', open: true }), e => e instanceof Say && /None of these nights/.test(e.message));
    await assert.rejects(w.rebook.nights(site, { id: 1, viaKey: true }, { ...body, confirm: true }), e => e instanceof Refuse); await assert.rejects(world({ creator: 2 }).rebook.nights(site, me, body), e => e instanceof Refuse);
  });

  await test('thirty in an hour for one member, and no more', async () => {
    const w = world(); for (let i = 0; i < 30; i++) await w.rebook.nights(site, me, { listing: 'Kits', in: '2027-04-01', out: '2027-04-02', why: 'Again', confirm: true });
    await assert.rejects(w.rebook.nights(site, me, { listing: 'Kits', in: '2027-04-01', out: '2027-04-02', why: 'Again', confirm: true }), e => e instanceof Say && /a lot of changes/.test(e.message)); assert.strictEqual(w.sent.length, 30);
  });

  /* ---------- what Guesty is asked and told (43017.change.js) ---------- */
  const guesty = (answers = {}) => { const said = [], c = { get: async (path, params) => { said.push(['GET', path, params]); return answers[path] || answers.get || {}; }, send: async (how, path, body) => { said.push([how, path, body]); return answers.sent || {}; } };
    return { c, said, G: Guesty({ one: async () => ({ _id: 'r1', status: 'confirmed', checkInDateLocalized: '2027-02-10', checkOutDateLocalized: '2027-02-13', guestsCount: 2, money: { currency: 'CAD', fareAccommodationAdjusted: 840, fareCleaning: 90, totalTaxes: 10, subTotalPrice: 930, hostPayout: 900, totalPaid: 500 } }), status: s => ({ confirmed: 'Confirmed' }[s] || s), closed: k => ({ m: 'hand', sr: 'around' }[k]), booked: k => k === 'b', itself: k => ['an', 'bw', 'a'].includes(k), enders: () => ({ us: 'TEAM_MEMBER', guest: 'GUEST' }) }) }; };
  await test('Guesty: a booking as it stands now, by its list, and by its search where it was changed a moment ago', async () => {
    const ask = async (out, minutes, more = {}) => { const { c, said, G } = guesty({ '/reservations-v3/search': { results: [{ _id: 'other' }, { _id: 'r1', status: 'confirmed', checkInDateLocalized: '2027-02-10', checkOutDateLocalized: out, unitId: 'u1', lastUpdatedAt: new Date(Date.now() - minutes * 60000).toISOString(), ...more }] } }); return { is: await G.now(c, 'r1'), said }; };
    const a = await ask('2027-02-16', 1, { plannedDeparture: '12:00' });
    assert.deepStrictEqual([a.is.in, a.is.out, a.is.listing, a.is.status, a.is.leaves, a.is.guests, a.is.money], ['2027-02-10', '2027-02-16', 'u1', 'Confirmed', '12:00', 2, { cur: 'CAD', fare: 840, cleaning: 90, taxes: 10, total: 940, payout: 900, paid: 500, due: null }]);
    assert.deepStrictEqual(a.said, [['GET', '/reservations-v3/search', { 'filter[reservationId]': 'r1', limit: 1 }]]);
    assert.strictEqual((await ask('2027-02-20', 60 * 24 * 30)).is.out, '2027-02-13');      // (a month ago: the search can hold the nights it was made with, which were changed since)
  });
  await test('Guesty: the nights that are taken, without the booking\'s own, and without what Guesty closes by itself', async () => {
    const day = (date, blockIds, blocks = {}) => ({ date, blockIds, blocks }), { c, said, G } = guesty({ get: { data: { calendar: [day('2027-02-13', [1]), day('2027-02-14', [2]), day('2027-02-15', [3, 4]), day('2027-02-16', [], { sr: true, bw: true }), day('2027-02-17', [], { an: true })], blocks: { 1: { type: 'b', reservationId: 'r1' }, 2: { type: 'b', reservationId: 'r4' }, 3: { type: 'an' }, 4: { type: 'm', note: ' Painter  comes ' } } } } });
    assert.deepStrictEqual(await G.taken(c, 'L1', '2027-02-13', '2027-02-18', 'r1'), [{ day: '2027-02-14', why: 'booked', booking: 'r4', note: '' }, { day: '2027-02-15', why: 'hand', booking: '', note: 'Painter comes' }, { day: '2027-02-16', why: 'around', booking: '', note: '' }]);
    assert.deepStrictEqual(said[0][2], { startDate: '2027-02-13', endDate: '2027-02-17', view: 'full' });      // (its last day counts there: the day after is not asked for)
    assert.strictEqual(await guesty({ get: { status: 200 } }).G.taken(guesty().c, 'L1', '2027-02-13', '2027-02-18'), null);
  });
  await test('Guesty: what it is told, and that its calendar is never passed over', async () => {
    const { c, said, G } = guesty(), all = async () => { await G.dates(c, 'r1', { in: '2027-02-10', out: '2027-02-16', terms: true }); await G.home(c, 'r1', { listing: 'L2' }); await G.end(c, 'r1', { by: 'guest', why: 'Ill' }); await G.end(c, 'r1', { asked: true, why: 'x' }); await G.fare(c, 'r1', { by: -160.004, why: 'Agreed' });
      await G.leaves(c, 'r1', { time: '14:00' }); await G.charge(c, 'r1', { title: 'Late', amount: 50, why: 'Flight', day: '2027-02-14' }); await G.nights(c, 'L1', { from: '2027-03-10', to: '2027-03-13', reason: 'Maintenance', why: 'Floor' }); await G.nights(c, 'L1', { from: '2027-03-10', to: '2027-03-11', open: true }); }; await all();
    assert.deepStrictEqual(said, [['PUT', '/reservations-v3/r1/dates', { checkInDateLocalized: '2027-02-10', checkOutDateLocalized: '2027-02-16', ignoreCalendar: false, ignoreTerms: true, ignoreBlocks: true }], ['PUT', '/reservations-v3/r1/relocate', { listingId: 'L2', ignoreCalendar: false }],
      ['PUT', '/reservations-v3/r1/status', { status: 'canceled', canceledBy: 'GUEST', cancellationReason: 'Ill', cancellationNote: 'Ill' }], ['PUT', '/reservations-v3/r1/status', { status: 'closed' }], ['POST', '/price-adjustments/manual-total-amount', { reservationId: 'r1', priceAdjustments: [{ amount: -160, normalType: 'AF', description: 'Agreed' }] }],
      ['PUT', '/reservations-v3/r1/dates', { plannedDeparture: '14:00', applyRecalculation: false }], ['POST', '/invoice-items/reservation/r1', { title: 'Late', amount: 50, normalType: 'AFE', secondIdentifier: 'LATE_CHECKOUT', isUpsellFee: true, description: 'Flight', realizationDates: [{ date: '2027-02-14' }] }],
      ['PUT', '/availability-pricing/api/calendar/listings/L1', { startDate: '2027-03-10', endDate: '2027-03-12', status: 'unavailable', blockReason: 'Maintenance', note: 'Floor' }], ['PUT', '/availability-pricing/api/calendar/listings/L1', { startDate: '2027-03-10', endDate: '2027-03-10', status: 'available' }]]);
    const more = guesty(); await more.G.comes(more.c, 'r1', { time: '13:00' }); for (const as of ['early', 'add']) await more.G.charge(more.c, 'r1', { title: 'It', amount: 25, as }); assert.deepStrictEqual([more.said[0], ...more.said.slice(1).map(x => x[2].secondIdentifier)], [['PUT', '/reservations-v3/r1/dates', { plannedArrival: '13:00', applyRecalculation: false }], 'EARLY_CHECK_IN', 'ADDITIONAL_CHARGE']);
  });
  await test('Guesty: a price is asked for with a quote, which holds no night', async () => {
    const { c, said, G } = guesty({ sent: { rates: { ratePlans: [{ notApplicable: true, money: { money: { fareAccommodation: 1 } } }, { money: { money: { currency: 'CAD', fareAccommodation: 1000, fareCleaning: 90, totalTaxes: 10, subTotalPrice: 1090 } } }] } } });
    assert.deepStrictEqual((await G.price(c, { listing: 'L1', in: '2027-02-10', out: '2027-02-16', guests: 2, party: { adults: 2, pets: 1 } })).total, 1100);
    assert.deepStrictEqual([said[0][0], said[0][1], said[0][2].numberOfGuests, said[0][2].source], ['POST', '/quotes', { numberOfAdults: 2, numberOfPets: 1 }, 'manual']);
  });
  console.log(passed + ' tests passed');
})();
