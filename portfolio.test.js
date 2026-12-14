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
  console.log('portfolio: ' + n + ' tests passed');
})().catch(e => { console.error('portfolio: FAILED', e); process.exit(1); });
