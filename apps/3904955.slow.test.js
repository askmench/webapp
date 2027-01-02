// How long an app takes to open for whoever uses it (apps/3904955.slow.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), slow = require('./3904955.slow'), { RUN } = require('./3904955.domains');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const app = (name, opened, late, more = {}) => ({ id: 1, handle: name, name, opened, late, first: 0, share: Math.round(1000 * (1 - late / opened)) / 10, half: late ? 2300 : 0, on: late ? 'iPhone' : '', ...more }), of = (...apps) => ({ days: 7, ms: 1000, opened: apps.reduce((n, a) => n + a.opened, 0), late: apps.reduce((n, a) => n + a.late, 0), share: 90, apps });

test('behind is an app that was opened often enough to say so and stood in time too seldom', () => {
  assert.deepStrictEqual(slow.behind(of(app('Messages', 100, 38), app('Rare', 19, 19), app('Tasks', 200, 40), app('Feed', 50, 11))).map(a => a.name), ['Messages', 'Feed']); assert.deepStrictEqual(slow.behind(null), []);
});
test('a case of Mench Tests names them with how often, how long and on what, and passes where none is', async () => {
  const run = all => RUN.TestAppsOpenInTime({ opened: async () => all }), bad = await run(of(app('Messages', 100, 38, { first: 12 }), app('Tasks', 200, 4)));
  assert.ok(!bad.ok && /These apps fall behind: Messages 62 of 100 times, opened 100 times \(half of the slow ones took no more than 2\.3 s, most on iPhone, 12 of 38 as the first page of a visit\)$/.test(bad.says), bad.says); assert.ok(!/Tasks/.test(bad.says));
  const good = await run(of(app('Tasks', 200, 4))); assert.ok(good.ok && /^In the last 7 days 90 of 100 openings stood within 1 s, of 200 in all\. The slowest: Tasks/.test(good.says), good.says); assert.ok((await run(null)).ok && (await run(of(app('Feed', 30, 0)))).ok);
});
if (process.env.MENCH_TEST_PG) test('what took long is a link from the list to the app, and how often an app was opened is read from the views there are', async () => {
  const fs = require('fs'), path = require('path'), { Pool } = require('pg'), ID = require('../ids'), born = require('../born'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, DAY = 86400000;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const make = async (h, id = null, ago = 0) => N((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1, p_time => now() - $3 * interval '1 ms') AS id`, ['@' + h + '\n\n' + h, id, ago]))[0].id), write = work => require('../together')(pool, work);
    const view = async (of, by, n) => { for (let i = 0; i < n; i++) await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $1)', [by, ID.SEEN_APP, of]); };
    if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.SEEN_APP])).length) { await make('ViewApp', ID.SEEN_APP); await q('SELECT mench.append(12274, 12274, $1, p_entity_in => $2, p_entity_out => $3)', [ID.INCLUDE, ID.FOLLOWS, ID.SEEN_APP]); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); }
    const ann = await make('Ann'), tasks = await make('Tasks'), feed = await make('Feed'), it = slow({ q, write, site: () => 12274, app: async h => ({ tasks, feed })[h] || 0, byAgent: async a => / Claude\//.test(a) }); await view(tasks, ann, 5);
    assert.deepStrictEqual([await it.told({ app: 'tasks', ms: 3000 }, { from: 'a', agent: MAC }), await it.how(), await it.tidy()], [{ ok: true }, null, 0], 'on a Mench that does not hold the lists nothing is kept');
    const later = await make('SlowOpenings'), first = await make('SlowFirstPages'); born.forget(); await view(tasks, ann, 10); await view(feed, ann, 4);
    for (const [body, agent] of [[{ app: 'tasks', ms: 1800.4 }, IPHONE], [{ app: 'tasks', ms: 4000, first: true }, IPHONE], [{ app: 'tasks', ms: 1200 }, MAC], [{ app: 'tasks', ms: 900 }, MAC], [{ app: 'tasks', ms: 61000 }, MAC], [{ app: 'tasks', ms: 'x' }, MAC], [{ app: 'nothing', ms: 2000 }, MAC], [{ ms: 2000 }, MAC], [{ app: 'tasks', ms: 2600 }, MAC + ' Claude/20.1']]) assert.deepStrictEqual(await it.told(body, { from: 'a', agent }), { ok: true });
    const rows = (await q('SELECT entity_in, entity_out, entity_creator, num, value FROM mench.active_links WHERE entity_in = ANY($1) ORDER BY id', [[later, first]])).map(r => [N(r.entity_in), N(r.entity_out), N(r.entity_creator), N(r.num), r.value]), { ON } = require('./3904955.errors');
    assert.deepStrictEqual(rows, [[later, tasks, 12274, 1800, ON.iphone], [first, tasks, 12274, 4000, ON.iphone], [later, tasks, 12274, 1200, ON.mac]], 'by the site, of no person, and nothing that was in time, took a minute, is of no app, or made no person wait');
    const all = await it.how(); assert.deepStrictEqual([all.opened, all.late, all.share, all.apps.map(a => [a.handle, a.opened, a.late, a.first, a.share, a.half])], [14, 3, 78.6, [['Tasks', 10, 3, 1, 70, 1800], ['Feed', 4, 0, 0, 100, 0]]], 'the views from before the lists were there are none of it'); assert.strictEqual(all.apps[0].on, ON.name('iphone'));
    // what is older than the days that are looked at is taken back, and counts no more
    await q(`SELECT mench.append(12274, 12274, $1, p_entity_in => $2, p_entity_out => $3, p_num => 5000, p_value => $4)`, [ID.INCLUDE, later, tasks, ON.mac]); await q(`ALTER TABLE mench.interactions DISABLE TRIGGER USER`); await q(`UPDATE mench.interactions SET time = now() - interval '9 days'`); await q(`ALTER TABLE mench.interactions ENABLE TRIGGER USER`); await view(feed, ann, 2);
    await it.told({ app: 'feed', ms: 2000 }, { from: 'a', agent: MAC }); const now = await it.how(); assert.deepStrictEqual([now.opened, now.late, now.apps.map(a => a.handle)], [2, 1, ['Feed']]); assert.strictEqual(await it.tidy(), 4); assert.strictEqual((await q('SELECT 1 FROM mench.active_links WHERE entity_in = ANY($1)', [[later, first]])).length, 1); assert.strictEqual(await it.tidy(), 0);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
