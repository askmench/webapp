// Access (access.js; Shervin, 18 and 22 December 2026): what is there to let each arriving guest in, and never what it says.
// Run: node access.test.js
'use strict';
const assert = require('assert');
const access = require('./access');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
const A = (h, day, ways) => ({ h, in: day, ways, listing: { h: 'L', t: 'R1' } });
const book = { from: '2026-12-22', to: '2026-12-29', arrivals: [A('a', '2026-12-22', ['Check-in instructions']), A('b', '2026-12-25', []), A('c', '2026-12-26', []), A('d', '2026-12-29', [])] };
const FIELDS = [{ id: 601, name: 'Instructions Checkin', tier: 'near', of: 'Listings' }, { id: 602, name: 'Pool', tier: 'anyone', of: 'Listings' }];
const app = (o = {}) => access({ skills: { projectsOf: async () => o.teams || ['Superhost', 'Other'] }, genie: { tellsFor: async () => 'tells' in o ? o.tells : FIELDS }, portfolio: { waysBook: async (me, q) => (app.asked = q, 'book' in o ? o.book : book) } });

(async () => {
  await test('only the fields told near the stay count as a way in, each once', async () => {
    const r = await app().page({ id: 1 }); assert.deepStrictEqual(app.asked.near, [{ id: 601, name: 'Instructions Checkin', of: 'Listings' }]); assert.deepStrictEqual(r.near, ['Instructions Checkin']); assert.strictEqual(app.asked.days, 7);
  });
  await test('the number is the guests who arrive within three days with nothing written down', async () => {
    const r = await app().page({ id: 1 }); assert.deepStrictEqual([r.shut, r.now], [3, 1]); assert.strictEqual(await app().count({ id: 1 }), 1);
  });
  await test('no number while nobody has said which field holds the way in, unless the PMS\'s own mostly do', async () => {
    assert.strictEqual(await app({ tells: [] }).count({ id: 1 }), null); assert.strictEqual((await app({ tells: [] }).page({ id: 1 })).unset, true);
    const own = { ...book, arrivals: [A('a', '2026-12-22', ['Check-in instructions']), A('b', '2026-12-22', ['Key code']), A('c', '2026-12-23', [])] };
    assert.strictEqual(await app({ tells: [], book: own }).count({ id: 1 }), 1);
  });
  await test('signed out, still reading, and nothing brought in are said as what they are', async () => {
    assert.deepStrictEqual(await app().page(null), { signin: true }); assert.deepStrictEqual(await app({ book: null }).page({ id: 1 }), { ok: true, loading: true }); assert.deepStrictEqual(await app({ book: { none: true } }).page({ id: 1 }), { ok: true, none: true }); assert.strictEqual(await app({ book: null }).count({ id: 1 }), null);
  });
  console.log('access: ' + passed + ' tests passed');
})();
