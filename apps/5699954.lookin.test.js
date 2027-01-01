// What an AI model may look up on Mench itself (apps/5699954.lookin.js). Run: node apps/5699954.lookin.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const look = require('./5699954.lookin'), { PmsError } = require('./43017');
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.log('FAILED: ' + name + '\n  ' + String(e.message).slice(0, 900)); } };
const me = { id: 1, handle: 'Ann' }, site = { id: 2738 }, asked = [];
const stay = (guest, a, z, more = {}) => ({ h: 'S1', guest, in: a, out: z, nights: 2, guests: 3, total: 400, cur: 'CAD', payout: 300, status: 'Confirmed', ch: 'Airbnb', code: 'HM1', listing: { h: 'L1', t: '188 Keefer 1206', parent: '' }, ...more });
let slow = 0;
const portfolio = {
  keepersOf: async who => (who.id === 1 ? new Set([50]) : new Set()),
  reservations: async (who, query) => { asked.push([who.id, query]); if (slow-- > 0) return { ok: true, loading: true };
    return query.view === 'calendar' ? { ok: true, lanes: [
      { t: '1206', parent: '188 Keefer', bars: [stay('Bo', '2026-12-26', '2026-12-28')], blocks: [{ a: '2026-12-29', z: '2026-12-29', why: 'repairs' }] }, { t: '1207', parent: '188 Keefer', bars: [], blocks: [] },
      { t: '188 Keefer', multi: true, bars: [], blocks: [] }, { t: 'Closed', inactive: true, bars: [], blocks: [] }, { t: 'Full House', bars: [stay('Cy', '2026-12-01', '2027-01-30')], blocks: [] }] }
      : { ok: true, total: 61, rows: [stay('Anna Lee', '2026-12-28', '2026-12-30'), stay('Bo', '2026-12-28', '2026-12-29', { total: null, listing: { t: '1207', parent: '188 Keefer' } })] }; },
  listings: async () => ({ ok: true, listings: [{ h: 'L1', t: '188 Keefer 1206', full: 'Sea View', where: 'Vancouver, BC', type: 'single', beds: 2, guests: 4, price: 250, cur: 'CAD', ch: ['Airbnb'], tags: ['Pets'], active: true, listed: true }, { h: 'L2', t: 'Old One', active: false, ch: [], tags: [] }] }),
  people: async (who, query) => ({ ok: true, total: 2, rows: [{ name: 'Anna Lee', k: 'Guests', sub: 'anna@x.test · +1 604 555 0101', where: 'Calgary, Canada', n: 2, ls: 1, tags: [] }, { name: 'bo@x.test', k: 'Guests', sub: '', n: 1, ls: 1, tags: [] }] })
};
const tasks = { list: async () => ({ tasks: [{ hashtag: 'T1', title: 'Fix the tap', state: 'Pending', due: '2026-12-26 11:00', people: [{ name: 'Cleo', handle: 'cleo' }], space: { name: 'Superhost' } }, { hashtag: 'T2', title: 'Buy towels', state: 'Finished', done: true, due: '', people: [] }, { hashtag: 'T3', title: 'Call the owner', state: 'Pending', due: '2026-12-29', people: [], space: null }, { hashtag: 'T4', title: 'Put away', state: 'Pending', archived: true, people: [] }] }) };
const calendar = { range: async (s, who, from, to) => ({ items: [{ kind: 'date', date: '2026-12-29', time: '', field: { name: 'Due Date' }, intent: { title: 'Call the owner', task: true } }, { kind: 'date', date: '2026-12-28', time: '09:30', until: '10:00', field: { name: 'Work' }, intent: { title: 'Dentist' } }, { kind: 'posted', at: '2026-12-28T00:00:00Z', intent: { title: 'Mine' } }] }) };
let still = 0; const earns = { table: async who => (who.id !== 1 ? [] : still-- > 0 ? null : [{ city: 'Vancouver', beds: 2, homes: 12, rate: 210, booked: 71, low: 3900, middle: 4500, high: 5200, cur: 'CAD' }, { city: 'Los Angeles', beds: 1, homes: 4, rate: 180, booked: 66, low: 3000, middle: 3600, high: 4100, cur: 'USD' }]) };
const it = look({ portfolio, tasks, calendar, earns, today: async () => '2026-12-27', sleep: async () => {} }), run = (key, given = {}) => it.acts.find(a => a.key === key).run({ me, site }, given);

(async () => {
  await test('every action reads, and each has a skill of its own', async () => { assert.deepStrictEqual(it.acts.map(a => [a.key, !!a.changes, typeof a.run, /^[A-Z]\w+$/.test(a.is)]), ['reservations', 'listings', 'free_nights', 'earnings', 'people', 'tasks', 'way_in', 'calendar'].map(k => [k, false, 'function', true])); assert.strictEqual(it.born, 'MENCH'); assert.deepStrictEqual([await it.has(me), await it.has({ id: 2 })], [true, false]); });
  await test('who arrives, by the day; how somebody is paid out is not told', async () => {
    const got = await run('reservations', { from: '2026-12-28' }); assert.deepStrictEqual(asked.pop(), [1, { view: 'list', sort: 'in', status: 'booked', q: '', in: '2026-12-28..2026-12-28' }]);
    assert.deepStrictEqual([got.today, got.by, got.found, got.left_out], ['2026-12-27', 'arriving', 61, 59]); assert.deepStrictEqual(got.rows[0], { listing: '188 Keefer 1206', guest: 'Anna Lee', arrives: '2026-12-28', leaves: '2026-12-30', nights: 2, guests: 3, status: 'Confirmed', channel: 'Airbnb', total: '400 CAD', code: 'HM1' });
    assert.strictEqual(got.rows[1].listing, '1207 (188 Keefer)'); assert.ok(!('total' in got.rows[1]) && !/300/.test(JSON.stringify(got)));
    await run('reservations', { by: 'staying', words: 'lee' }); const [, q] = asked.pop(); assert.deepStrictEqual([q.stay, q.q, q.in], ['2026-12-27..2027-01-03', 'lee', undefined]);
    await run('reservations', { by: 'constructor' }); assert.ok(asked.pop()[1].in, 'an unknown word is taken for arriving'); await assert.rejects(run('reservations', { from: '2026-12-28', to: '2026-12-20' }), PmsError);
  });
  await test('what is still being read is waited for, and not for ever', async () => { slow = 3; assert.strictEqual((await run('reservations')).found, 61); slow = 99; await assert.rejects(run('reservations'), e => e instanceof PmsError && e.kind === 'asked'); slow = 0; });
  await test('which listings there are: the active ones, or all of them', async () => { const got = await run('listings', { words: 'keefer' }); assert.deepStrictEqual(got, { found: 1, rows: [{ name: '188 Keefer 1206', title: 'Sea View', where: 'Vancouver, BC', built: 'single', bedrooms: 2, sleeps: 4, base_price: '250 CAD', channels: ['Airbnb'], tags: ['Pets'] }] }); assert.deepStrictEqual((await run('listings', { all: true })).rows.map(l => [l.name, l.active]), [['188 Keefer 1206', undefined], ['Old One', false]]); });
  await test('which nights are free: a guest\'s last day is free again, a blocked night is not, and a multi-unit is not a home', async () => {
    const got = await run('free_nights', { from: '2026-12-27', to: '2026-12-30' }); assert.deepStrictEqual([got.nights, got.listings, got.with_a_free_night, got.free_every_night], [3, 3, 2, 1]);
    assert.deepStrictEqual(got.rows, [{ listing: '1207 (188 Keefer)', free: 'every night' }, { listing: '1206 (188 Keefer)', free: '2026-12-28', booked: 1, blocked: 1 }]); await assert.rejects(run('free_nights', {}), PmsError); });
  await test('what homes of a kind earned, by the city, once their nights are counted', async () => { still = 2; const got = await run('earnings', { words: 'vancouver' }); assert.deepStrictEqual(got, { of: 'the last 365 nights', found: 1, rows: [{ city: 'Vancouver', bedrooms: 2, homes: 12, 'a night': '210 CAD', 'nights booked': '71%', 'a month, low': '3900 CAD', 'a month, middle': '4500 CAD', 'a month, high': '5200 CAD' }] }); assert.strictEqual((await run('earnings')).found, 2); });
  await test('who somebody is, and never how they are reached', async () => { const got = await run('people', { words: 'anna' }); assert.ok(!/x\.test|604/.test(JSON.stringify(got)), JSON.stringify(got)); assert.deepStrictEqual(got.rows, [{ name: 'Anna Lee', who: 'guest', where: 'Calgary, Canada', reservations: 2, listings: 1 }, { who: 'guest', reservations: 1, listings: 1 }]); await assert.rejects(run('people', {}), PmsError); });
  await test('what is to be done: the open tasks by the day they are due, the late ones said so', async () => { const got = await run('tasks'); assert.deepStrictEqual(got.rows.map(t => [t.title, t.due, t.late, t.given_to]), [['Fix the tap', '2026-12-26', true, ['Cleo']], ['Call the owner', '2026-12-29', undefined, undefined]]); assert.deepStrictEqual((await run('tasks', { state: 'done' })).rows.map(t => t.title), ['Buy towels']); assert.deepStrictEqual((await run('tasks', { of: 'cleo' })).rows.map(t => t.title), ['Fix the tap']); });
  await test('what the calendar holds, in its order, without what was merely written', async () => { const got = await run('calendar'); assert.deepStrictEqual([got.from, got.to], ['2026-12-27', '2027-01-03']); assert.deepStrictEqual(got.rows.map(x => [x.day, x.time, x.title, x.task]), [['2026-12-28', '09:30', 'Dentist', undefined], ['2026-12-29', undefined, 'Call the owner', true]]); });
  await test('it is open to whoever is in a project or has homes, and nothing is said of it to anybody else', async () => {
    require('../spaces').stub([{ id: 7, handle: 'Ops', people: { 3: 'member' } }]); assert.deepStrictEqual(await Promise.all([1, 3, 5].map(id => it.has({ id }))), [true, true, false]);
  });
  console.log(process.exitCode ? 'lookin: some tests failed' : 'lookin: ' + passed + ' tests passed');
})();
