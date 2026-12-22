// Today (today.js; Shervin, 18 and 22 December 2026): one day of the homes Genie is on for: what needs somebody, who arrives,
// who leaves and how the clean that follows stands. Run: node today.test.js
'use strict';
const assert = require('assert');
const today = require('./today'), portfolio = require('./portfolio');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NOW = Date.parse('2026-12-22T20:00:00Z');              // noon in Vancouver, 22 December
const task = (state, people = [], more = {}) => ({ hashtag: 'T' + state, title: 'Clean R201', state, start: '2026-12-22 11:00', due: '2026-12-22 16:00', people: people.map(name => ({ name })), ...more });
const L = t => ({ h: 'S' + t, t, parent: '' });
const book = { day: '2026-12-22', homes: 97, taken: 24, staying: 26, on: 0,
  arrivals: [{ h: 'A1', guest: 'Ana', listing: L('R201'), given: true, turn: true, at: '16:00' }, { h: 'A2', guest: 'Bo', listing: L('Building'), given: false, at: '20:30' }, { h: 'A3', guest: 'Cy', listing: L('R7'), given: true, owes: 997.93, cur: 'CAD', at: '16:00' }],
  departures: [{ h: 'D1', guest: 'Di', listing: L('R201'), next: '16:00' }, { h: 'D2', guest: 'Ed', listing: L('R3') }, { h: 'D3', guest: 'Flo', listing: L('R9') }] };
const map = { ok: true, rows: [{ b: { h: 'D1' }, state: 'linked', tasks: [task('Working', ['Atousa'])] }, { b: { h: 'D2' }, state: 'linked', tasks: [task('Pending')] }, { b: { h: 'D3' }, state: 'missing', tasks: [] }] };
const app = (o = {}) => today({ now: () => NOW, portfolio: { dayBook: async (me, q) => (app.asked = q, 'book' in o ? o.book : book) }, taskMapper: { page: async () => 'map' in o ? o.map : map }, inbox: { waiting: async () => 'waits' in o ? o.waits : 8 }, genie: { count: async () => 3 }, issues: { untold: async () => 'broken' in o ? o.broken : 0 } });

(async () => {
  await test('a clean needs a look when it is missing, doubled, moved, or has nobody on it', () => {
    const c = today.cleanOf;
    assert.strictEqual(c({ state: 'linked', tasks: [task('Pending', ['Atousa'])] }).look, undefined);
    assert.ok(c({ state: 'linked', tasks: [task('Pending')] }).look && c({ state: 'linked', tasks: [task('Pending')] }).nobody, 'nobody on it');
    for (const state of ['missing', 'twice', 'otherday', 'dropped']) assert.ok(c({ state, tasks: [] }).look, state);
    for (const state of ['later', 'notemplate', 'extended']) assert.ok(!c({ state, tasks: [] }).look, state);
    const done = c({ state: 'done', tasks: [task('Finished', [])] });
    assert.ok(!done.look && done.tasks[0].closed, 'a clean that is done needs nobody');
    assert.deepStrictEqual([done.tasks[0].start, done.tasks[0].due], ['11:00', '16:00']);
  });
  await test('what needs somebody is counted once, and its sum is the number in the menu', async () => {
    const a = app(), r = await a.page({}, { id: 1 }, {});
    assert.deepStrictEqual(r.needs, { guests: 8, cleans: 2, units: 1, unpaid: 1, issues: 0 }); assert.strictEqual((await app({ broken: 2 }).page({}, { id: 1 }, {})).total, 14);
    assert.strictEqual(r.total, 12); assert.strictEqual(await a.count({}, { id: 1 }), 12);
    assert.strictEqual(r.drafts, 3, 'answers of Genie AI\'s are said beside the guests, and not counted twice');
    assert.strictEqual(app.asked.day, '2026-12-22');
  });
  await test('an arrival where somebody leaves first carries the clean between them', async () => {
    const r = await app().page({}, { id: 1 }, {}), [ana, bo] = r.arrivals;
    assert.strictEqual(ana.clean.tasks[0].people[0], 'Atousa'); assert.strictEqual(bo.clean, undefined);
    assert.strictEqual(r.departures[2].clean.state, 'missing');
  });
  await test('tomorrow is the day after in Vancouver, and has no guest waiting in it', async () => {
    const r = await app().page({}, { id: 1 }, { day: 'tomorrow' });
    assert.strictEqual(app.asked.day, '2026-12-23'); assert.strictEqual(r.which, 'tomorrow'); assert.strictEqual(r.needs.guests, 0); assert.strictEqual(r.drafts, 0);
    assert.strictEqual((await app().page({}, { id: 1 }, { day: 'nonsense' })).which, 'today');
  });
  await test('what is not known yet is said to be late, and never read as nothing', async () => {
    assert.deepStrictEqual(await app({ book: null }).page({}, { id: 1 }, {}), { ok: true, loading: true });
    assert.strictEqual(await app({ book: null }).count({}, { id: 1 }), null);
    assert.deepStrictEqual(await app({ book: { none: true } }).page({}, { id: 1 }, {}), { ok: true, none: true });
    const r = await app({ waits: null, map: null }).page({}, { id: 1 }, {});
    assert.ok(r.late); assert.strictEqual(r.needs.guests, null); assert.strictEqual(r.departures[0].clean, null); assert.strictEqual(r.total, 2);
    assert.deepStrictEqual(await app().page({}, null, {}), { signin: true });
  });
  await test('an Airbnb guest never owes the team; anyone else does until they have paid', () => {
    const owes = portfolio.owesOf;
    assert.strictEqual(owes({ ch: 'Airbnb' }, { BalanceDue: '885.87', FullyPaid: 'No' }), 0);
    assert.strictEqual(owes({ ch: 'Booking.com' }, { BalanceDue: '1077.654', FullyPaid: 'No' }), 1077.65);
    assert.strictEqual(owes({ ch: 'Vrbo' }, { BalanceDue: '740.54', FullyPaid: 'Yes' }), 0);
    assert.strictEqual(owes({ ch: 'Vrbo' }, { BalanceDue: '0' }), 0); assert.strictEqual(owes({ ch: 'Manual' }, {}), 0); assert.strictEqual(owes({ ch: 'hopper' }, { BalanceDue: '-3' }), 0);
  });
  await test('the page draws every line it counts, from the lists on the ledger', () => {
    const menus = require('./today.menus')((handle, name, cover, bio, entries, o) => ({ handle, keys: entries.map(e => e[0]), o })), keys = h => menus.find(m => m.handle === h).keys;
    assert.deepStrictEqual(keys('TodayNeeds'), today.NEEDS); assert.deepStrictEqual(keys('TodayParts'), ['needs', 'arrivals', 'departures']); assert.deepStrictEqual(keys('TodayDays'), ['today', 'tomorrow']);
  });
  await test('the pages that stand together in Genie\'s menu are pages of the site, each in one list alone', () => {
    const lists = require('./today.menus')((handle, name, cover, bio, entries) => ({ handle, keys: entries.map(e => e[0]) })).filter(m => /^Inside/.test(m.handle)), start = require('fs').readFileSync(__dirname + '/page/start.js', 'utf8'), page = require('fs').readFileSync(__dirname + '/page/today.js', 'utf8');
    const views = /const APP_VIEWS = \{([^}]*)\}/.exec(start)[1], keys = lists.flatMap(l => l.keys);
    assert.deepStrictEqual(lists.map(l => l.handle), JSON.parse(/const INSIDE = (\[[^\]]*\])/.exec(page)[1].replace(/'/g, '"')), 'the page reads every list, and no other');
    for (const k of keys) assert.ok(new RegExp('\\b' + k + ": '").test(views), k + ' is no page'); assert.strictEqual(new Set(keys).size, keys.length); assert.ok(lists.every(l => l.keys.length > 1));
  });
  console.log('today: ' + passed + ' tests passed');
})();
