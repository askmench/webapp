// apps/10957.js: whom each thing of the site is open to, as Mench says it. What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, a real database is asked.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const make = require('./10957'), { named, narrower, WIDE } = make;
let n = 0;

// The names an address goes by: its own, its app's, its first word. What is only a step of another goes by the other's
{
  const o = make({ q: async () => [], home: () => 1, admins: new Set(), things: () => [], appOf: at => ({ tasks: 'tasks', 'ai/usage': 'aiusage', msg: 'messages', keys: 'api' })[at] || ({ tasks: 'tasks', msg: 'messages' })[at.split('/')[0]] || '' });
  assert.deepStrictEqual(o.namesOf('Do', 'tasks/state'), ['maydotasksstate', 'maydotasks']);
  assert.deepStrictEqual(o.namesOf('Do', 'msg/send'), ['maydomsgsend', 'maydomessages', 'maydomsg']);
  assert.deepStrictEqual([o.namesOf('Do', 'preview'), o.namesOf('Do', 'login/verify'), o.namesOf('See', 'apidocs')], [['maydointents'], ['maydologin'], ['mayseekeys', 'mayseeapi']]);
  assert.deepStrictEqual([named('See', 'ai/usage'), narrower('member', 'person'), narrower('given', 'anyone'), WIDE[0]], ['mayseeaiusage', 'person', 'given', 'anyone']);
  assert.deepStrictEqual(['maydotasksstate', 'mayseeme', 'maymassedit', 'maydo', 'tasks'].map(make.optional), [true, true, false, false, false], 'a name that may be missing, and is no fault');
  n++;
}

(async () => {
  if (process.env.MENCH_TEST_PG) await onADatabase(process.env.MENCH_TEST_PG);
  console.log('opento: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real database)'));
})().catch(e => { console.error(e); process.exitCode = 1; });

async function onADatabase(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  class Say extends Error {} class Refuse extends Error {}
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    require('../born').forget();
    const mench = require('../interactions'), { ENTITY, INCLUDE, MENCH } = require('../ids'), HOME = ENTITY;
    const entity = h => mench.write(q, HOME, HOME, ENTITY, { value: mench.entityOf({ handle: h, name: h }) }), under = (by, up, one, num) => mench.write(q, HOME, by, INCLUDE, { entity_in: up, entity_out: one, num });
    const E = {}; for (const h of [...Object.values(make.LISTS), 'boss', 'ana', 'tasks', 'MaySeeTasks', 'MayDoTasks', 'MayDoTasksArchive', 'MayDoVault', 'MayDoLogin', 'MayDoLoose', 'maker', 'MayDoFresh']) E[h] = await entity(h);
    await q('SELECT mench.append($1, $2, $3, p_id => $4, p_value => $5)', [HOME, E.maker, ENTITY, MENCH, mench.entityOf({ handle: 'MENCH', name: 'MENCH' })]); await under(E.maker, E.OpenToPeople, E.MayDoFresh);      // whoever made this Mench
    await under(HOME, E.OpenToMembers, E.MaySeeTasks, 3); await under(HOME, E.OpenToMembers, E.MayDoTasks, 4); await under(E.boss, E.OpenToPeople, E.MayDoTasksArchive); await under(HOME, E.OpenToEveryone, E.MayDoVault); await under(E.boss, E.KeyActions, E.MayDoLogin);
    const things = [['See', 'tasks', 'anyone'], ['See', 'stats', 'anyone'], ['Do', 'tasks', 'member'], ['Do', 'tasks/state', 'member'], ['Do', 'tasks/archive', 'member'], ['Do', 'vault', 'here'], ['Do', 'login/start', 'anyone'], ['Do', 'loose', 'member'], ['Do', 'fresh', 'member']].map(([kind, at, most]) => ({ kind, at, most }));
    const o = make({ q, pool, home: () => HOME, admins: new Set([E.boss]), things: () => things, appOf: at => (at.split('/')[0] === 'tasks' ? 'tasks' : ''), Say, Refuse }), who = async (kind, at) => { const t = things.find(x => x.kind === kind && x.at === at), r = await o.of(kind, at, t.most); return r.who + ' ' + r.name; };
    assert.deepStrictEqual(await Promise.all([who('See', 'tasks'), who('Do', 'tasks/state'), who('Do', 'tasks/archive')]), ['member mayseetasks', 'member maydotasks', 'person maydotasksarchive'], 'the most particular one Mench holds');
    assert.strictEqual(await who('Do', 'vault'), 'here maydovault', 'never open to more than it was made for, whatever Mench says');
    assert.strictEqual(await who('See', 'stats'), 'anyone ', 'one Mench does not name is as open as it was made');
    assert.strictEqual(await who('Do', 'loose'), 'given maydoloose', 'one that stands in no list is an administrator\'s alone');
    assert.strictEqual(await who('Do', 'login/start'), 'anyone maydologin', 'nobody can close the way in');
    assert.strictEqual(await who('Do', 'fresh'), 'person maydofresh', 'whoever made this Mench says it too, an administrator or not');
    // what somebody else writes says nothing; in two lists at once, the narrower holds
    await under(E.ana, E.KeyActions, E.MayDoTasks); assert.strictEqual(await who('Do', 'tasks/state'), 'member maydotasks');
    await under(E.boss, E.OpenToEveryone, E.MayDoTasksArchive); assert.strictEqual(await who('Do', 'tasks/archive'), 'person maydotasksarchive');
    // nor does an entity of such a name that somebody else made: neither open to more nor shut
    await mench.write(q, HOME, E.ana, ENTITY, { value: mench.entityOf({ handle: 'MaySeeStats', name: 'Mine' }) }); assert.strictEqual(await who('See', 'stats'), 'anyone ', 'an entity of a member closes nothing');
    // an administrator changes it, and nobody else
    const site = { id: HOME }, boss = { id: E.boss, admin: true };
    for (const me of [null, { id: E.ana }, { ...boss, viaKey: 1 }, { ...boss, viaLoop: 1 }]) await assert.rejects(o.set(site, me, { action: E.MaySeeTasks, who: 'here' }), Refuse);
    for (const [action, to] of [[E.MayDoVault, 'member'], [E.MayDoLogin, 'given'], [E.MaySeeTasks, 'nobody'], [E.ana, 'member']]) await assert.rejects(o.set(site, boss, { action, who: to }), Say);
    assert.deepStrictEqual(await o.set(site, boss, { action: E.MaySeeTasks, who: 'member' }), { ok: true, interactions: 0 }, 'as it is already');
    assert.deepStrictEqual(await o.set(site, boss, { action: E.MaySeeTasks, who: 'given' }), { ok: true, interactions: 2 });
    assert.strictEqual(await who('See', 'tasks'), 'given mayseetasks');
    assert.deepStrictEqual((await mench.links(q, { entity_out: E.MaySeeTasks, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.num')).map(l => [Number(l.entity_in), Number(l.num)]), [[E.KeyActions, 3]], 'it stands in one list, at the place it had');
    const rights = require('../rights')({ q, admins: new Set([E.boss]) }); await under(E.boss, E.MaySeeTasks, E.ana);
    assert.deepStrictEqual(await rights.given(E.ana), { powers: ['mayseetasks'], opens: [] }, 'and is given to a member as every key action is');
    assert.deepStrictEqual(await Promise.all([E.OpenToEveryone, E.OpenToPeople].map(id => rights.kept(q, id))), [true, true], 'who stands in one of the lists is an administrator\'s to say');
    const all = await o.list(), at = h => all.find(x => x.handle === h);
    assert.deepStrictEqual([at('MayDoTasks').who, at('MayDoTasks').to, at('MayDoTasks').app.handle, at('MayDoVault').to, at('MayDoLogin').to, all[0].who], ['member', ['member', 'here', 'person', 'given'], 'tasks', ['here', 'person', 'given'], [], 'anyone']);
    n += 4;
  } finally { await pool.end(); }
}
