// Until when an intent holds (apps/7723776.until.js): the day it says, whose day that is, who is asked whether it still does, and what an answer writes. With a scratch PostgreSQL database named in MENCH_TEST_PG also on a Mench. Run: node apps/7723776.until.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./7723776.until'), { over, before } = make, N = Number;
let passed = 0; const is = assert.deepStrictEqual, test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };
(async () => {
  await test('the day it says is the last it holds: it is over from the next day on, and one that was to be checked waits for its writer', () => {
    is([over({ until: '2027-03-01' }, '2027-02-28'), over({ until: '2027-03-01' }, '2027-03-01'), over({ until: '2027-03-01' }, '2027-03-02')], [null, null, { day: '2027-03-01', asked: false }]);
    is([over({ check: '2027-03-01' }, '2027-03-01'), over({ check: '2027-03-01' }, '2027-03-02'), over({}, '2027-03-02')], [null, { day: '2027-03-01', asked: true }, null]);
    is(over({ until: '2027-02-01', check: '2027-03-01' }, '2027-03-02'), { day: '2027-02-01', asked: false }, 'what said its last day is over, whoever was to check it'); is(over({ until: '2027-06-01', check: '2027-03-01' }, '2027-03-02'), { day: '2027-03-01', asked: true });
    is([before('2027-03-01'), before('2028-03-01'), before('2027-01-01')], ['2027-02-28', '2028-02-29', '2026-12-31']);
  });
  if (process.env.MENCH_TEST_PG) {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, born = require('../born'), mench = require('../interactions'), memory = require('../memory'), spaces = require('../spaces'), zones = require('../zones'), ID = require('../ids'); class Say extends Error {}
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); memory.forget();
      const entity = async h => N((await q('SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id', ['@' + h + '\nfar fa-flag\n' + h]))[0].id), intent = async (by, tag) => N((await q('SELECT mench.append(12274, $1, $2, p_value => $3) AS id', [by, ID.INTENT, '#' + tag + '\n' + tag]))[0].id), says = (id, field, value) => mench.write(q, 12274, 1, ID.MENTION, { intent_in: id, entity_in: field, ...(value ? { value } : {}) }), forget = () => { memory.forget(); born.forget(); };
      const ana = await entity('Ana'), bo = await entity('Bo'), until = await entity('HoldsUntil'), check = await entity('CheckAgainOn'), la = await entity('CleanLA'), me = { id: ana, handle: 'Ana' }, site = { id: 12274 };
      // Auckland is most of a day ahead of Los Angeles: where the site says the second of March, the project still has the first
      let clock = Date.parse('2027-03-01T18:00:00Z'); zones.stub({ site: 'Pacific/Auckland', own: { [la]: 'America/Los_Angeles' } }); spaces.stub([{ id: la, handle: 'CleanLA', name: 'Clean LA' }]);
      const sent = [], it = make({ q, born, Say, now: () => clock, change: async (s, who, body) => { sent.push(body); return { ok: true }; } });
      await test('which hold no more today, by the clock of the project an intent names, or of the site', async () => {
        const pool$ = await intent(ana, 'Pool'), here = await intent(ana, 'Here'), there = await intent(ana, 'There'), loose = await intent(ana, 'Loose'), none = await intent(ana, 'None');
        await says(here, until, '2027-03-01'); await says(there, until, '2027-03-01'); await says(there, la); await says(pool$, until, '2027-06-01'); await says(loose, until, 'when I say so'); await says(none, until); forget();
        is([[...await it.past()], [...await it.lasts()].sort((a, b) => a - b)], [[[here, { day: '2027-03-01', asked: false }]], [there, pool$].sort((a, b) => a - b)], 'there it is the first of March still; and what names no day says nothing of it');
        clock += 86400000; is([...(await it.past()).keys()].sort((a, b) => a - b), [here, there].sort((a, b) => a - b), 'nothing was written, and the day is over there too');
      });
      await test('on its day whoever wrote it is asked, and nobody else; an answer changes that line and nothing besides', async () => {
        clock = Date.parse('2027-04-01T12:00:00Z'); const mine = await intent(ana, 'Mine'), his = await intent(bo, 'His'), later = await intent(ana, 'Later'), ended = await intent(ana, 'Ended'); for (const [id, day] of [[mine, '2027-04-02'], [his, '2027-04-02'], [later, '2027-05-01'], [ended, '2027-04-02']]) await says(id, check, day); await says(ended, until, '2027-03-15'); forget();
        is((await it.waits(me)).map(x => [x.kind, x.intent, x.day, x.over]), [['until', mine, '2027-04-02', false]], 'it is the second of April on the clock of the site'); is(await it.waits({ id: ana, viaKey: true }), []); is((await it.past()).has(mine), false, 'on that day it holds still');
        is(await it.say(site, me, { intent: '#Mine', holds: true }), { ok: true }); await it.say(site, me, { intent: 'Mine', holds: true, again: '2027-07-01' }); await it.say(site, me, { intent: 'Mine', holds: false });
        is(sent.splice(0), [{ intent: 'Mine', field: 'CheckAgainOn', was: '2027-04-02', gone: true }, { intent: 'Mine', field: 'CheckAgainOn', was: '2027-04-02', value: '2027-07-01' }, { intent: 'Mine', field: 'CheckAgainOn', was: '2027-04-02', to: 'HoldsUntil', value: '2027-04-01' }], 'it held until yesterday');
        clock = Date.parse('2027-04-20T12:00:00Z'); is((await it.waits(me)).map(x => [x.day, x.over]), [['2027-04-02', true]]); is((await it.past()).get(mine), { day: '2027-04-02', asked: true }); await it.say(site, me, { intent: 'Mine', holds: false }); is(sent.pop().value, '2027-04-02', 'nobody went by it since');
        for (const body of [{ intent: 'Mine', holds: true, again: '2027-04-20' }, { intent: 'Mine', holds: true, again: 'soon' }, { intent: 'Pool', holds: true }, { intent: 'Nowhere', holds: true }, {}]) await assert.rejects(it.say(site, me, body), Say); is(sent, []);
      });
      await test('the line of it is written with the name its field has today, and with no day that is over', async () => {
        is([await it.line('HoldsUntil', '2027-06-01'), await it.line('CheckAgainOn', '2027-06-01', la), await it.line('DueDate', '2027-06-01')], ['@HoldsUntil 2027-06-01', '@CheckAgainOn 2027-06-01', '']); for (const day of ['2027-04-01', 'soon', '', '2027-06-01 17:00']) await assert.rejects(it.line('HoldsUntil', day), Say);
      });
    } finally { zones.stub(); spaces.stub(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); born.forget(); memory.forget(); }
  }
  if (!process.exitCode) console.log('until when an intent holds: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to say it on a Mench)'));
})();
