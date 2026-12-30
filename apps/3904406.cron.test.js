// Tests for apps/3904406.cron.js. Run: node apps/3904406.cron.test.js
'use strict';
const assert = require('assert'), cron = require('./3904406.cron');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const at = s => new Date(s + 'Z'), nextOf = (x, from) => { const n = cron.next(cron.parse(x), at(from)); return n ? n.toISOString().slice(0, 16) : null; };

test('five fields and nothing else', () => {
  for (const ok of ['* * * * *', '*/5 * * * *', '0 9 * * *', '0 9 * * 1-5', '30 18 1,15 * *', '0 0 1 jan *', '0 8 * * mon,wed,fri', '10-40/10 * * * *', '0 */6 * * *', '0 0 * * 7', '  0   9 * * *  '])
    assert.ok(cron.parse(ok), ok + ' is one');
  for (const bad of ['', '* * * *', '* * * * * *', '60 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '* * * * 8', '5-1 * * * *', '*/0 * * * *', 'a * * * *', '*-5 * * * *', '1,,2 * * * *', '@daily'])
    assert.strictEqual(cron.parse(bad), null, JSON.stringify(bad) + ' is not one');
});
test('the minute it runs in', () => {
  const m = (x, d) => cron.matches(cron.parse(x), at(d));
  assert.ok(m('* * * * *', '2026-12-09T07:45:10'));
  assert.ok(m('*/15 * * * *', '2026-12-09T07:45:59') && !m('*/15 * * * *', '2026-12-09T07:46:00'));
  assert.ok(m('0 9 * * *', '2026-12-09T09:00:00') && !m('0 9 * * *', '2026-12-09T09:01:00') && !m('0 9 * * *', '2026-12-09T10:00:00'));
  assert.ok(m('0 9 * * 1-5', '2026-12-09T09:00:00'), '9 December 2026 is a Wednesday');
  assert.ok(!m('0 9 * * 1-5', '2026-12-12T09:00:00'), 'and the 12th a Saturday');
  assert.ok(m('0 0 * * 7', '2026-12-13T00:00:00') && m('0 0 * * 0', '2026-12-13T00:00:00') && m('0 0 * * sun', '2026-12-13T00:00:00'), 'Sunday is 0, 7 and sun');
  assert.ok(m('0 0 1 * 1', '2026-12-01T00:00:00') && m('0 0 1 * 1', '2026-12-07T00:00:00') && !m('0 0 1 * 1', '2026-12-08T00:00:00'), 'the day of the month or the day of the week, when both are set');
  assert.ok(m('0 0 1 jan *', '2027-01-01T00:00:00') && !m('0 0 1 jan *', '2027-02-01T00:00:00'));
});
test('the next time it runs', () => {
  assert.strictEqual(nextOf('* * * * *', '2026-12-09T07:45:10'), '2026-12-09T07:46');
  assert.strictEqual(nextOf('*/15 * * * *', '2026-12-09T07:45:00'), '2026-12-09T08:00');
  assert.strictEqual(nextOf('0 9 * * *', '2026-12-09T09:00:00'), '2026-12-10T09:00');
  assert.strictEqual(nextOf('0 9 * * 1-5', '2026-12-11T09:00:00'), '2026-12-14T09:00', 'over the weekend');
  assert.strictEqual(nextOf('30 18 31 * *', '2026-12-31T18:30:00'), '2027-01-31T18:30');
  assert.deepStrictEqual([nextOf('1 8 1,16 * *', '2026-12-29T13:00:00'), nextOf('1 8 1,16 * *', '2027-01-01T08:01:00')], ['2027-01-01T08:01', '2027-01-16T08:01'], 'twice a month');
  assert.strictEqual(nextOf('0 0 29 2 *', '2026-12-09T00:00:00'), '2028-02-29T00:00', 'a leap day');
  assert.strictEqual(nextOf('0 0 30 2 *', '2026-12-09T00:00:00'), null, 'the 30th of February never comes');
});
test('the common ones in words', () => {
  const s = x => cron.say(cron.parse(x));
  assert.strictEqual(s('* * * * *'), 'Every minute');
  assert.strictEqual(s('*/5 * * * *'), 'Every 5 minutes');
  assert.strictEqual(s('15 * * * *'), 'Every hour, at 15 past');
  assert.strictEqual(s('0 9 * * *'), 'Every day at 09:00 UTC');
  assert.strictEqual(s('30 8 * * mon,fri'), 'Every Mon, Fri at 08:30 UTC');
  assert.strictEqual(s('0 0 1 * *'), 'On day 1 of every month at 00:00 UTC');
  assert.strictEqual(s('1 8 1,16 * *'), 'On days 1, 16 of every month at 08:01 UTC');
  assert.strictEqual(s('0 0 1 jan *'), '', 'the rest are read as their fields');
  assert.deepStrictEqual(['0 0 1 * *', '1 8 16,1 * *', '30 8 * * mon,fri', '0 0 1 jan *'].map(x => cron.often(cron.parse(x))), [{ kind: 'monthly', minute: 0, hour: 0, days: [1] }, { kind: 'monthly', minute: 1, hour: 8, days: [1, 16] }, { kind: 'weekly', minute: 30, hour: 8, days: [1, 5] }, null], 'and in parts, for a page to say in the clock of its reader');
});
test('the latest run owed between two minutes: a run missed while no server ran loops is made up once', () => {
  const m = d => Math.floor(Date.parse(d + 'Z') / 60000), at = (x, to, from) => { const r = cron.last(cron.parse(x), m(to), m(from)); return r ? new Date(r * 60000).toISOString().slice(0, 16) : null; };
  assert.strictEqual(at('* * * * *', '2026-12-12T20:26', '2026-12-12T20:06'), '2026-12-12T20:26', 'every minute, down twenty: once, as the latest');
  assert.strictEqual(at('*/15 * * * *', '2026-12-12T20:26', '2026-12-12T20:06'), '2026-12-12T20:15');
  assert.strictEqual(at('0 9 * * *', '2026-12-12T09:20', '2026-12-12T08:50'), '2026-12-12T09:00', 'the daily run that fell in the gap');
  assert.strictEqual(at('0 9 * * *', '2026-12-12T10:20', '2026-12-12T10:00'), null, 'nothing owed');
  assert.strictEqual(at('0 9 * * *', '2026-12-12T09:00', '2026-12-12T09:00'), '2026-12-12T09:00', 'both ends count: a minute that comes as usual');
  assert.strictEqual(at('0 0 1 jan *', '2026-12-12T09:00', '2025-12-12T09:00'), null, 'no further back than a week');
});
test('times said by the clock on somebody\'s wall, in UTC', () => {
  const u = (x, behind) => cron.inUTC(cron.parse(x), behind).text;
  assert.deepStrictEqual([u('0 7 * * *', 480), u('0 7 * * *', -540), u('30 9 * * *', -330), u('0 7 * * *', 0), u('0 7 * * *', 'soon')], ['0 15 * * *', '0 22 * * *', '0 4 * * *', '0 7 * * *', '0 7 * * *'], 'Vancouver, Tokyo, Delhi, London, and a clock nobody knows');
  assert.deepStrictEqual([u('0 17 * * 5', 480), u('0 8 * * 1-5', -540), u('0 7 * * mon', -480)], ['0 1 * * 6', '0 23 * * 0,1,2,3,4', '0 23 * * 0'], 'a day of the week moves with its hour');
  assert.deepStrictEqual([u('0 8 1 * *', 480), u('0 8 1 * *', -540), u('0 20 15 * *', 480)], ['0 16 1 * *', '0 0 1 * *', '59 23 15 * *'], 'a day of the month stays');
  assert.deepStrictEqual([u('15 * * * *', 480), u('15 * * * *', -330), u('0 9,17 * * *', 480), u('*/5 * * * *', 480)], ['15 * * * *', '45 * * * *', '0 1,17 * * *', '*/5 * * * *']);
});
console.log('cron: ' + passed + ' tests passed');
