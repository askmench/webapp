// Tests for ranges.js: the ranges of time a page adds its numbers up over. Run: node ranges.test.js
// (The instants a range comes to are worked out by the database, by the member's time zone: those are checked against one, not here.)
'use strict';
const assert = require('assert');
const ranges = require('./ranges');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// A ledger that holds the list as the code asks for it, and a database that knows two time zones
const born = { idOf: async () => 7 };
const rows = ranges.OPTIONS.map(([handle, name, cover, bio, value]) => ({ handle, name, cover, about: bio, value }));
const asked = [];
const q = async (sql, params) => { asked.push(sql);
  if (/pg_timezone_names/.test(sql)) return ['UTC', 'America/Vancouver'].includes(params[0]) ? [{}] : [];
  if (/FROM mench\.links/.test(sql)) return rows;
  return [{ today: new Date('2026-12-09T08:00:00Z'), yesterday: new Date('2026-12-08T08:00:00Z'), back: new Date('2026-11-10T08:00:00Z'), cfrom: params[2] ? new Date(params[2] + 'T08:00:00Z') : null,
    cto: params[3] ? new Date(new Date(params[3] + 'T08:00:00Z').getTime() + 86400000) : null, d_today: '2026-12-09', d_yesterday: '2026-12-08', d_back: '2026-11-10', days: params[1] }];
};

(async () => {
  await test('what a link says: today, yesterday, a number of days, everything, two dates, and where a page opens', async () => {
    assert.deepStrictEqual(ranges.says('today'), { kind: 'today', days: 0, first: false });
    assert.deepStrictEqual(ranges.says('yesterday'), { kind: 'yesterday', days: 0, first: false });
    assert.deepStrictEqual(ranges.says('last 7'), { kind: 'last', days: 7, first: false });
    assert.deepStrictEqual(ranges.says('last 30, default'), { kind: 'last', days: 30, first: true });
    assert.deepStrictEqual(ranges.says(' Default ,  LAST 90 '), { kind: 'last', days: 90, first: true });
    assert.deepStrictEqual(ranges.says('all'), { kind: 'all', days: 0, first: false });
    assert.deepStrictEqual(ranges.says('custom'), { kind: 'custom', days: 0, first: false });
  });

  await test('a link that says none of these is not a choice', async () => {
    for (const v of ['', null, undefined, 'default', 'last', 'last 0', 'last 99999', 'last -3', 'last 7 days', 'this month', '7', 'today; DROP']) assert.strictEqual(ranges.says(v), null, JSON.stringify(v));
  });

  await test('the list the ledger is asked to hold: one list under the interface, six choices in order, each saying what it means', async () => {
    const { users, place } = ranges.SPEC;
    assert.deepStrictEqual([users[0].handle, users[0].under], ['TimeRange', [['Interface']]]);
    assert.deepStrictEqual(place.map(p => [p[0], p[2]]), [1, 2, 3, 4, 5, 6].map(n => ['TimeRange', n]));
    assert.deepStrictEqual(place.map(p => p[1]), users.slice(1).map(u => u.handle));
    for (const u of users) assert.ok(/^[A-Za-z0-9]{2,55}$/.test(u.handle) && u.name && /^fa[rsb] fa-[a-z0-9-]+$/.test(u.cover) && u.bio && !/\n/.test(u.bio), u.handle);
    const said = place.map(p => ranges.says(p[3]));
    assert.ok(said.every(Boolean), 'every value is one the code reads');
    assert.strictEqual(said.filter(s => s.first).length, 1, 'one of them is where a page opens');
    assert.deepStrictEqual(said.find(s => s.first), { kind: 'last', days: 30, first: true });
    assert.deepStrictEqual(said.map(s => s.kind), ['today', 'yesterday', 'last', 'last', 'all', 'custom']);
  });

  await test('asked for nothing, a page opens on the choice the ledger marks: the last 30 days, today included', async () => {
    const r = await ranges.resolve(q, born, { tz: 'America/Vancouver' });
    assert.ok(r.ok && r.options.length === 6);
    assert.deepStrictEqual([r.range.handle, r.range.kind, r.range.since, r.range.until, r.range.to, r.range.tz], ['RangeLast30Days', 'last', '2026-11-10', '2026-12-09', null, 'America/Vancouver']);
    assert.strictEqual(asked.filter(s => /make_interval/.test(s)).length, 1);
  });

  await test('a choice is asked for by its handle, in any case; yesterday is one whole day', async () => {
    const r = await ranges.resolve(q, born, { range: '@rangeyesterday', tz: 'UTC' });
    assert.deepStrictEqual([r.range.kind, r.range.since, r.range.until], ['yesterday', '2026-12-08', '2026-12-08']);
    assert.ok(r.range.from < r.range.to && r.range.to - r.range.from === 86400000);
    const all = await ranges.resolve(q, born, { range: 'RangeAllTime' });
    assert.deepStrictEqual([all.range.from, all.range.to, all.range.since], [null, null, '']);
  });

  await test('two dates are a custom range, the last day included', async () => {
    const r = await ranges.resolve(q, born, { from: '2026-11-01', to: '2026-11-30', tz: 'UTC' });
    assert.deepStrictEqual([r.range.handle, r.range.kind, r.range.since, r.range.until], ['RangeCustom', 'custom', '2026-11-01', '2026-11-30']);
    assert.strictEqual((r.range.to - r.range.from) / 86400000, 30);
  });

  await test('a range that cannot be read is refused and still offers the choices: it is never taken for everything', async () => {
    for (const [a, error] of [[{ range: 'NoSuchRange' }, 'That is not one of the ranges of time'], [{ range: 'RangeCustom' }, 'Choose the two dates of the range'],
      [{ from: '2026-12-09', to: '2026-12-02' }, 'A range is two dates, the first not after the second'], [{ from: '2026-12-09' }, 'A range is two dates, the first not after the second'],
      [{ from: 'yesterday', to: '2026-12-02' }, 'A range is two dates, the first not after the second'], [{ from: '2000-01-01', to: '2026-12-02' }, 'That is a longer stretch than a page adds up: ten years at most']]) {
      const r = await ranges.resolve(q, born, a);
      assert.deepStrictEqual([r.ok, r.error, r.options.length, r.range], [false, error, 6, undefined], JSON.stringify(a));
    }
  });

  await test('a time zone the database does not know, or one that is no name at all, is read as UTC', async () => {
    assert.strictEqual(await ranges.zoneOf(q, 'Mars/Olympus'), 'UTC');
    assert.strictEqual(await ranges.zoneOf(q, "UTC'; DROP TABLE x"), 'UTC');
    assert.strictEqual(await ranges.zoneOf(q, ''), 'UTC');
    assert.strictEqual(await ranges.zoneOf(q, 'America/Vancouver'), 'America/Vancouver');
  });

  await test('a ledger without the list offers no choices and answers with everything', async () => {
    const r = await ranges.resolve(q, { idOf: async () => 0 }, {});
    assert.deepStrictEqual([r.ok, r.options, r.range.kind, r.range.from], [true, [], 'all', null]);
  });

  console.log(process.exitCode ? 'ranges: some tests FAILED' : 'ranges: all ' + passed + ' tests passed');
})();
