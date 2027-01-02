// Calendar (apps/44349.js): what is still to come and what is over, among everything that bears on a member and among their tasks alone, and when a start and a due date are one window
// of time, where MENCH_TEST_PG names a scratch database. Run: node apps/44349.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { ENTITY, INTENT, MENTION, REPLY, MENTIONS, IDEAS, INCLUDE } = require('../ids');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('calendar: no MENCH_TEST_PG, nothing was tried on a Mench');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
  await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`);
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_id => $8) AS id`, [by, type, c.in ?? null, c.out ?? null, c.of ?? null, c.to ?? null, c.value ?? null, c.id ?? null]))[0].id);
  const entity = (handle, id) => add(1, ENTITY, { value: '@' + handle + '\n\n' + handle, id });
  for (const [handle, id, kind] of [['Mention', MENTION, MENTIONS], ['Reply', REPLY, IDEAS]]) { await entity(handle, id); await add(12274, INCLUDE, { in: kind, out: id }); }
  const at = {}; for (const h of ['todo', 'DueDate', 'StartAfter', 'Ada']) at[h] = await entity(h);
  // each intent by the dates it carries, on a day that is 10 June
  const write = async (tag, dates, task = true) => { const id = await add(at.Ada, INTENT, { value: '#' + tag + '\n' + tag }); if (task) await add(at.Ada, MENTION, { of: id, in: at.todo }); for (const [h, v] of Object.entries(dates)) await add(at.Ada, MENTION, { of: id, in: at[h], value: v }); };
  await write('DueSoon', { StartAfter: '2026-06-08', DueDate: '2026-06-12' }); await write('DueToday', { DueDate: '2026-06-10 15:00' }); await write('Overdue', { DueDate: '2026-06-09' }); await write('MayHaveBegun', { StartAfter: '2026-06-05' }); await write('MayBegin', { StartAfter: '2026-06-20' }); await write('NoDay', {});
  await write('AStay', { StartAfter: '2026-06-01', DueDate: '2026-06-04' }, false);
  const calendar = require('./44349')({ q, pool, LIMITS: [], OPEN: '($L)::bigint[] IS NOT NULL', GRANTED: () => 'FALSE', CARD: 'p.id, p.hashtag, p.entity_creator AS creator', born: require('../born'), mineOpen: async () => 'TRUE',
    present: async rows => rows.map(r => ({ id: r.id, hashtag: r.hashtag, title: r.hashtag, author: { id: N(r.creator) } })) }), ada = { id: at.Ada }, day = '2026-06-10';
  const drawn = async (...a) => (await calendar.range({ id: 1 }, ada, '2026-06-01', '2026-06-30', ...a)).items.filter(x => x.kind === 'date').map(x => x.intent.hashtag + ' ' + x.date.slice(8) + (x.over ? ' over' : '')).sort();
  try {
    await test('of the tasks alone, one is overdue when the day it is due is past; one that may have begun and is due on no day is neither that nor still to come', async () => {
      assert.deepStrictEqual(await calendar.counts({ id: 1 }, ada, day, 'tasks'), { all: 5, upcoming: 3, past: 1 });
      assert.deepStrictEqual(await drawn('all', day, true, 'tasks'), ['DueSoon 08', 'DueSoon 12', 'DueToday 10', 'MayBegin 20', 'MayHaveBegun 05', 'Overdue 09 over']);
    });
    await test('of everything, an event is over when its last day is, whatever that day says of it', async () => {
      assert.deepStrictEqual(await calendar.counts({ id: 1 }, ada, day), { all: 6, upcoming: 3, past: 3 });
      assert.deepStrictEqual(await drawn('all', day, true), ['AStay 01 over', 'AStay 04 over', 'DueSoon 08', 'DueSoon 12', 'DueToday 10', 'MayBegin 20', 'MayHaveBegun 05 over', 'Overdue 09 over']);
      assert.deepStrictEqual(await drawn('upcoming', day), ['DueSoon 08', 'DueSoon 12', 'DueToday 10', 'MayBegin 20']);
    });
    // a start and a due date, on days of July: what the calendar is given of them, with the hours of each part
    const said = async (from, to, only = 'tasks') => (await calendar.range({ id: 1 }, ada, from, to, 'all', day, true, only)).items.filter(x => x.kind === 'date'), short = x => [x.intent.hashtag, x.date.slice(5), x.time, x.until, x.field.name].filter(v => v !== undefined && v !== '').join(' ');
    const task = async (tag, StartAfter, DueDate) => { await write(tag, { StartAfter, DueDate }); const got = (await said('2026-07-01', '2026-07-31')).filter(x => x.intent.hashtag === tag); return got.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(x => short(x).slice(tag.length + 1)); };
    await test('a task due less than a day after it may start comes once, from its start to when it is due, with a part on each day where midnight lies between', async () => {
      assert.deepStrictEqual(await task('Clean', '2026-07-03 11:00', '2026-07-03 16:00'), ['07-03 11:00 16:00 StartAfter – DueDate']); assert.deepStrictEqual(await task('Night', '2026-07-05 22:00', '2026-07-06 8:00'), ['07-05 22:00 24:00 StartAfter – DueDate', '07-06 00:00 08:00 StartAfter – DueDate']);
      assert.deepStrictEqual(await task('UntilMidnight', '2026-07-07 20:00', '2026-07-08 00:00'), ['07-07 20:00 24:00 StartAfter – DueDate']); assert.deepStrictEqual(await task('AlmostADay', '2026-07-09 10:00', '2026-07-10 09:59'), ['07-09 10:00 24:00 StartAfter – DueDate', '07-10 00:00 09:59 StartAfter – DueDate']);
      const night = (await said('2026-07-06', '2026-07-06')).filter(x => x.intent.hashtag === 'Night'); assert.deepStrictEqual(night.map(x => [x.starts, x.ends]), [['2026-07-05 22:00', '2026-07-06 08:00']], 'read from a day it only ends on, it says the whole of it');
      assert.strictEqual((await said('2026-07-05', '2026-07-05')).filter(x => x.intent.hashtag === 'Night').length, 1); assert.ok((await said('2026-07-01', '2026-07-31', '')).some(x => short(x) === 'Clean 07-03 11:00 16:00 StartAfter – DueDate'), 'among everything as among the tasks');
    });
    await test('a day apart or more, its start and its due date come each on its own day; on one day with an hour missing, only when it is due', async () => {
      assert.deepStrictEqual(await task('ADay', '2026-07-11 09:00', '2026-07-12 09:00'), ['07-11 09:00 StartAfter', '07-12 09:00 DueDate']); assert.deepStrictEqual(await task('Days', '2026-07-13', '2026-07-15 17:00'), ['07-13 StartAfter', '07-15 17:00 DueDate']);
      assert.deepStrictEqual(await task('NoHours', '2026-07-16', '2026-07-16'), ['07-16 DueDate']); assert.deepStrictEqual(await task('ByFive', '2026-07-16', '2026-07-16 17:00'), ['07-16 17:00 DueDate']); assert.deepStrictEqual(await task('FromNine', '2026-07-17 09:00', '2026-07-17'), ['07-17 DueDate']);
      assert.deepStrictEqual(await task('AtOnce', '2026-07-18 09:00', '2026-07-18 09:00'), ['07-18 09:00 DueDate']); assert.deepStrictEqual(await task('Backwards', '2026-07-19 12:00', '2026-07-19 10:00'), ['07-19 10:00 DueDate', '07-19 12:00 StartAfter'], 'a mistake is shown as it stands');
    });
    await test('how wide a block may be is a number on Mench', async () => {
      const numbers = require('../numbers'), was = numbers.use({ now: new Map([['hoursshownasoneblock', 4], ['daysofacalendaratonce', 120]]), lost: [], missing: [] });
      try { assert.deepStrictEqual(await task('FiveHours', '2026-07-21 11:00', '2026-07-21 16:00'), ['07-21 11:00 StartAfter', '07-21 16:00 DueDate']); numbers.use({ now: new Map([...was.now, ['hoursshownasoneblock', 48]]), lost: [], missing: [] });
        assert.deepStrictEqual(await task('TwoNights', '2026-07-22 20:00', '2026-07-24 08:00'), ['07-22 20:00 24:00 StartAfter – DueDate', '07-23 00:00 24:00 StartAfter – DueDate', '07-24 00:00 08:00 StartAfter – DueDate']); } finally { numbers.use(was); }
    });
  } finally { await pool.end(); }
  console.log(process.exitCode ? 'calendar: some tests failed' : 'calendar: ' + passed + ' tests passed');
})();
