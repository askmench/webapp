// What came of each agent (apps/7694826.results.js): the share that needs no database, and with a scratch PostgreSQL database named in MENCH_TEST_PG what is counted. Run: node apps/7694826.results.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), resultsOf = require('./7694826.results'), { shareOf } = resultsOf, mench = require('../interactions'), ID = require('../ids'), { SAID } = require('./3895805.tally'), { STANDS } = require('./5699954.kept'), N = Number;
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a share is said once enough was decided', () => assert.deepStrictEqual([shareOf({ decided: 4, kept: 4 }), shareOf({ decided: 5, kept: 5 }), shareOf({ decided: 8, kept: 5 }), shareOf(undefined), shareOf({ decided: 2, kept: 1 }, 1)], [undefined, 100, 63, undefined, 50]));

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); require('../memory').forget(); require('../born').forget();
    for (const h of ['Ana', 'Bo', 'Claude', 'Mail', 'Guide', 'Quiet', 'PMSActions', 'ActionStands', 'Goals', 'todo']) U[h] = N((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id); let tags = 0;
    const intent = async (by, days = 0) => N((await q(`SELECT mench.append(12274, $1, $2, p_value => $3, p_time => now() - make_interval(days => $4)) AS id`, [U[by], ID.INTENT, '#T' + (++tags) + '\nWords', days]))[0].id), link = (type, c, by = 'Claude') => mench.write(q, 12274, U[by], type, c);
    // an answer as the guide, for somebody who asked with their own key or with one that is shared
    const answer = async (who, how = 'asked', days = 0) => { const id = await intent('Claude', days); await link(ID.MENTION, { intent_in: id, entity_in: U.Guide, value: SAID.agent }); await link(ID.MENTION, { intent_in: id, entity_in: U[who], value: SAID[how] }); return id; };
    const proposes = async (id, n, ...stands) => { await link(ID.LISTED_INTENT, { intent_in: id, entity_out: U.PMSActions, entity_in: U.Mail, num: n, value: 'Send it' }); for (const s of stands) await link(ID.LISTED_INTENT, { intent_in: id, entity_out: U.ActionStands, entity_in: U.Mail, num: n, value: STANDS.say(s, 'said') }); };
    const a = await answer('Ana'), b = await answer('Bo', 'shared'), c = await answer('Ana'); await answer('Bo', 'asked', 200); await proposes(a, 1, 'approved', 'done'); await proposes(a, 2, 'declined'); await proposes(b, 1, 'approved', 'refused'); await proposes(c, 1); await proposes(c, 2, 'done');
    const has = async (type, ...names) => { const id = await intent('Ana'); for (const h of names) await link(h === 'Guide' ? type : ID.MENTION, { intent_in: id, entity_in: U[h] }, 'Ana'); return id; }, t1 = await has(ID.ENTITY_INCLUDE, 'todo', 'Guide'), t2 = await has(ID.ENTITY_INCLUDE, 'todo', 'Guide'), g1 = await has(ID.MENTION, 'Goals', 'todo', 'Guide'), g2 = await has(ID.MENTION, 'Goals', 'todo', 'Guide'); await has(ID.MENTION, 'todo', 'Guide');
    const how = new Map([[t1, { state: 'Finished' }], [t2, { state: 'Working' }], [g1, { state: 'Finished' }], [g2, { state: 'Pending' }]]), m = resultsOf({ q, every: async () => [U.Guide, U.Quiet], states: async ids => new Map(ids.filter(id => how.has(id)).map(id => [id, how.get(id)])) });
    assert.deepStrictEqual(await m.of(U.Guide), { answers: 3, people: 2, decided: 4, kept: 3, tasks: 1, goals: 2, reached: 1 }, 'of the last days alone; what waits is not decided, and what was done at once went ahead as it was written'); assert.deepStrictEqual([await m.of(U.Quiet), await m.of(U.Ana)], [resultsOf.NONE, resultsOf.NONE]); passed++;
  } catch (e) { process.exitCode = 1; console.error('FAILED: what came of an agent, on a database\n', e); } finally { await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('what came of the agents: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (name a scratch PostgreSQL in MENCH_TEST_PG for the rest)')));
