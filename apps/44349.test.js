// Calendar (apps/44349.js): what is still to come and what is over, among everything that bears on a member and among their tasks alone, where MENCH_TEST_PG names a scratch
// database. Run: node apps/44349.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), { ENTITY, INTENT, MENTION, REPLY, MENTIONS, IDEAS, INCLUDE } = require('../ids');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('calendar: no MENCH_TEST_PG, nothing was tried on a ledger');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
  await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.chains_id_seq', 50000)`);
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_id => $8) AS id`, [by, type, c.in ?? null, c.out ?? null, c.of ?? null, c.to ?? null, c.value ?? null, c.id ?? null]))[0].id);
  const entity = (handle, id) => add(1, ENTITY, { value: '@' + handle + '\n\n' + handle, id });
  for (const [handle, id, kind] of [['Mention', MENTION, MENTIONS], ['Reply', REPLY, IDEAS]]) { await entity(handle, id); await add(12274, INCLUDE, { in: kind, out: id }); }
  const at = {}; for (const h of ['todo', 'DueDate', 'StartAfter', 'Ada']) at[h] = await entity(h);
  // each intent by the dates it carries, on a day that is 10 June
  const write = async (tag, dates, task = true) => { const id = await add(at.Ada, INTENT, { value: '#' + tag + '\n' + tag }); if (task) await add(at.Ada, MENTION, { of: id, in: at.todo }); for (const [h, v] of Object.entries(dates)) await add(at.Ada, MENTION, { of: id, in: at[h], value: v }); };
  await write('DueSoon', { StartAfter: '2026-06-08', DueDate: '2026-06-12' }); await write('DueToday', { DueDate: '2026-06-10 15:00' }); await write('Overdue', { DueDate: '2026-06-09' }); await write('MayHaveBegun', { StartAfter: '2026-06-05' }); await write('MayBegin', { StartAfter: '2026-06-20' }); await write('NoDay', {});
  await write('AStay', { StartAfter: '2026-06-01', DueDate: '2026-06-04' }, false);
  const calendar = require('./44349')({ q, pool, LIMITS: [], OPEN: '($L)::bigint[] IS NOT NULL', GRANTED: () => 'FALSE', CARD: 'p.id, p.hashtag, p.creator', born: require('../born'), mineOpen: async () => 'TRUE',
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
  } finally { await pool.end(); }
  console.log(process.exitCode ? 'calendar: some tests failed' : 'calendar: ' + passed + ' tests passed');
})();
