// Time zones (zones.js): whose clock a space and a home go by, and what day it is by it. Run: node --test zones.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert');
const zones = require('./zones'), memory = require('./memory'), spaces = require('./spaces');
const VAN = 'America/Vancouver', LA = 'America/Los_Angeles', at = s => Date.parse(s);

test('one moment is another day, another time and another month from one place to the next', () => {
  const t = at('2027-01-01T06:30:00Z');
  assert.deepStrictEqual(['America/Cancun', VAN, LA, 'UTC', 'Asia/Tokyo'].map(z => [zones.dayIn(z, t), zones.timeIn(z, t), zones.monthIn(z, t)]),
    [['2027-01-01', '01:30', '2027-01'], ['2026-12-31', '23:30', '2026-12'], ['2026-12-31', '22:30', '2026-12'], ['2027-01-01', '06:30', '2027-01'], ['2027-01-01', '15:30', '2027-01']]);
  assert.strictEqual(zones.timeIn(VAN, at('2026-07-01T07:00:00Z')), '00:00', 'midnight is the first minute of a day, never 24:00');
});
test('a day begins when its wall says so, on the days the clocks change too', () => {
  const start = (d, z) => new Date(zones.startOf(d, z)).toISOString();
  assert.deepStrictEqual([start('2026-12-25', VAN), start('2026-12-25', LA), start('2026-12-25', 'America/Cancun')], ['2026-12-25T07:00:00.000Z', '2026-12-25T08:00:00.000Z', '2026-12-25T05:00:00.000Z']);
  assert.deepStrictEqual(['2026-11-01', '2026-11-02', '2027-03-14', '2027-03-15'].map(d => start(d, LA)), ['2026-11-01T07:00:00.000Z', '2026-11-02T08:00:00.000Z', '2027-03-14T08:00:00.000Z', '2027-03-15T07:00:00.000Z']);
  // every day of two years, in zones that change at two in the morning, at midnight, or never: the first moment that is called that day
  for (const z of [VAN, LA, 'America/Havana', 'Europe/Paris', 'Pacific/Auckland', 'Asia/Kolkata', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'UTC']) for (let t = at('2026-01-01T12:00:00Z'); t < at('2028-01-01T00:00:00Z'); t += 86400000) {
    const d = new Date(t).toISOString().slice(0, 10), from = zones.startOf(d, z); assert.ok(zones.dayIn(z, from) === d && zones.dayIn(z, from - 1000) < d, z + ' ' + d); }
});
test('whoever sees no clock is told the day by its name and the hour, as the site\'s wall says them, and not as another place\'s does', async () => {
  zones.stub({ site: VAN }); const t = at('2026-12-31T00:02:00Z'); assert.deepStrictEqual(await zones.tell(async () => [], t), { day: 'Wednesday 2026-12-30', hour: '17:00', zone: VAN });
  zones.stub({}); assert.deepStrictEqual(await zones.tell(async () => [], t), { day: 'Thursday 2026-12-31', hour: '00:00', zone: 'UTC' }); zones.stub(null);
});
test('a name nobody knows is no zone', () => {
  assert.deepStrictEqual([VAN, 'UTC', ' America/Cancun ', 'Nowhere/Land', '', null, '7', '-08:00'].map(zones.ok), [true, true, true, false, false, false, false, false]);
  assert.strictEqual(zones.dayIn('Nowhere/Land', at('2026-12-25T23:00:00Z')), '2026-12-25', 'and is read as UTC, not as a mistake');
});
test('a space goes by its own word, else by that of the one above it, else by the site\'s; a home by its own, else by a space\'s', async () => {
  // Mench: @SpaceTimeZone (50) under @PlatformDefault with the site's, and over the two spaces that say one, one of them a name nobody knows
  const row = (list, id, handle, value) => ({ list, id, handle, name: handle, cover: '', bio: '', value, born: handle.toLowerCase() });
  const q = async (sql, args) => /AS born, c\.id/.test(sql) ? [{ born: 'spacetimezone', id: 50, live: true }] : /l\.entity_in AS list/.test(sql) ? [row(6404, 11064, 'PerPage', '20'), row(6404, 50, 'SpaceTimeZone', VAN), row(50, 2, 'USA', LA), row(50, 5, 'Camp', 'Black Rock')].filter(r => args[0].includes(r.list)) : /FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql) ? [{ id: 50, handle: 'SpaceTimeZone', name: '', cover: '', bio: '' }] : [];
  memory.use(null); spaces.stub([{ id: 1, handle: 'Company' }, { id: 2, handle: 'USA', up: 1 }, { id: 3, handle: 'CleanLA', up: 2 }, { id: 4, handle: 'Canada', up: 1 }, { id: 5, handle: 'Camp' }]);
  const z = await zones.now(q); assert.deepStrictEqual([1, 2, 3, 4, 5, 99].map(id => [z.of(id), z.from(id)]), [[VAN, 0], [LA, 2], [LA, 2], [VAN, 0], [VAN, 0], [VAN, 0]]);
  assert.deepStrictEqual([z.site, z.own(2), z.own(3)], [VAN, LA, '']);
  assert.deepStrictEqual([z.home('America/Cancun', [3]), z.home('', [1, 3]), z.home(undefined, [4]), z.home('Nowhere/Land', [3]), z.home('')], ['America/Cancun', LA, VAN, LA, VAN]);
  assert.strictEqual((await zones.now(async () => [])).site, 'UTC', 'a Mench that says nothing: the world\'s own clock'); spaces.stub();
  zones.stub({ site: LA, own: { 7: VAN }, up: { 8: 7 } }); assert.deepStrictEqual([(await zones.now(null)).of(8), (await zones.now(null)).of(9)], [VAN, LA]); zones.stub();
});
test('today is asked in one word: the site\'s, or that of a space', async () => {
  // a quarter past five on a December afternoon in Vancouver: the world's own clock calls it tomorrow, and nobody there does
  const t = at('2026-12-28T01:15:00Z'); zones.stub({ site: VAN, own: { 7: 'Asia/Tokyo' } });
  assert.deepStrictEqual([await zones.today(null, 0, t), await zones.today(null, 9, t), await zones.today(null, 7, t), new Date(t).toISOString().slice(0, 10)], ['2026-12-27', '2026-12-27', '2026-12-28', '2026-12-28']); zones.stub();
});
