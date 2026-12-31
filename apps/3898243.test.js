// Time Tracking (3898243.js): a stretch of time is one link, a clock that stops says it anew, and what was an entity for each becomes such a link once, with the history of the task going on.  What Mench is, in full: https://mench.com/about
// Run: node apps/3898243.test.js, with a scratch database in MENCH_TEST_PG (it is emptied)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), time = require('./3898243'), born = require('../born'), mench = require('../interactions'), ID = require('../ids');
const is = assert.deepStrictEqual, N = Number, A = '2026-12-28T10:00:00.000Z', B = '2026-12-28T12:30:00.000Z';
is([time.said(A + '/' + B), time.said(A), time.seconds({ start: A, end: B }), time.seconds({ start: A, end: null }), time.seconds({ start: B, end: A }), time.seconds({ start: '', end: null })], [{ start: A, end: B }, { start: A, end: null }, 9000, 0, 0, 0]);
(async () => {
  if (!process.env.MENCH_TEST_PG) return console.log('Time Tracking: what a link says of a stretch; not tried on a database');
  const pool = new (require('pg').Pool)({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const SITE = 12274, E = async h => N(await mench.write(q, SITE, SITE, ID.ENTITY, { value: '@' + h + '\n\n' + h })), H = {}; for (const h of ['Ann', 'Bo', 'TimeTracking', 'TimeTracked', 'TimeStarted', 'TimeEnded', 'Working', 'Finished', 'todo']) H[h] = await E(h);
    const intent = by => mench.write(q, SITE, by, ID.INTENT, { value: '#Task' + by + '\nMend it' }).then(N), task = await intent(H.Ann), list = H.TimeTracked;
    // a clock starts, runs, and stops: one link, said anew
    const id = await time.put(q, SITE, H.Bo, list, { who: H.Bo, task, start: A }); is([await time.of(q, list, { task }), (await time.of(q, list, { who: H.Bo, running: true })).length, await time.of(q, 0, { task })], [[{ id, task, who: H.Bo, start: A, end: null }], 1, []]);
    const end = await time.put(q, SITE, H.Ann, list, { who: H.Bo, task, start: A, end: B }, id); is([await time.of(q, list, { id: end }), (await time.of(q, list, { who: H.Bo, running: true })).length, (await time.of(q, list, { who: H.Ann })).length], [[{ id: end, task, who: H.Bo, start: A, end: B }], 0, 0], 'it is of whoever spent it, whoever stops it');

    // as it was before: an entity for each stretch, one that ended as the task was finished, and one that runs
    const now = new Date().toISOString(), say = (by, type, c) => mench.write(q, SITE, by, type, c), older = async (by, name, start, stop) => { const e = N(await say(by, ID.ENTITY, { value: '@' + name + '\n\nTime' })); await say(by, ID.INCLUDE, { entity_in: H.TimeTracking, entity_out: e }); await say(by, ID.INCLUDE, { entity_in: H.TimeStarted, entity_out: e, value: start }); await say(by, ID.LISTED_INTENT, { entity_in: e, entity_out: list, intent_in: job }); if (stop) await say(by, ID.INCLUDE, { entity_in: H.TimeEnded, entity_out: e, value: stop }); return e; };
    const job = await intent(H.Bo), hour = new Date(Date.parse(now) - 3600000).toISOString(), one = await older(H.Bo, 'TimeOne', hour, now), two = await older(H.Ann, 'TimeTwo', now); await say(H.Bo, ID.LISTED_INTENT, { entity_in: H.Bo, entity_out: H.Finished, intent_in: job, intent_out: job });
    const once = () => require('./3898243.once')(pool, { site: SITE, by: H.Ann }); is([await once(), await once()], [2, 0]); is((await time.of(q, list, { task: job })).map(({ id: x, ...s }) => s), [{ task: job, who: H.Bo, start: hour, end: now }, { task: job, who: H.Ann, start: now, end: null }]);
    is([(await mench.entities(q, { id: [one, two] }, 'id')).length, (await mench.links(q, { if: 'entity_in = ANY(:x::bigint[]) OR entity_out = ANY(:x::bigint[])', given: { x: [one, two] } }, 'id')).length], [0, 0], 'nothing is left of what it was');

    // the history of a task says how long the clock ran, the same for both, and tells nobody that time was written by hand then
    const log = require('./3897375.log')({ q, pub: { types: async () => ({ refIds: [ID.MENTION] }) }, members: async () => [H.todo], limits: [], spaceIds: () => new Map() }), k = { todo: H.todo, time: list, stateIds: [H.Working, H.Finished], stateOf: new Map([[H.Working, 'Working'], [H.Finished, 'Finished']]) };
    const told = async x => (await log({ id: x, k, subs: [], fields: new Map(), opens: async () => new Map() })).map(h => [h.what, h.how || h.state || '', h.spent || 0, h.by.handle, (h.whose || {}).handle || '']);
    is([await told(job), await told(task)], [[['state', 'Finished', 3600, 'Bo', ''], ['made', '', 0, 'Bo', '']], [['time', 'stopped', 9000, 'Ann', 'Bo'], ['made', '', 0, 'Ann', '']]]);
    console.log('Time Tracking: one link for each stretch, and what was an entity is one too');
  } finally { await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });
