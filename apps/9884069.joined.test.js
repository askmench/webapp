// Goals for everyone (apps/9884069.joined.js): which skills moved one most, which needs no database, and with a scratch PostgreSQL database named in MENCH_TEST_PG who joined one and how far they are. Run: node apps/9884069.joined.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), joinedOf = require('./9884069.joined'), { moved } = joinedOf, mench = require('../interactions'), ID = require('../ids'), N = Number, is = assert.deepStrictEqual;
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a skill moved a goal where it is further with it than without, and two of them go by it', () => {
  const g = (far, ...skills) => ({ far, skills }); is(moved([g(1, 7, 8), g(0.5, 7), g(0.25, 9), g(0.25, 8)], 3), [{ id: 7, n: 2, far: 0.75 }, { id: 8, n: 2, far: 0.625 }]); is(moved([g(1, 7), g(0)], 3), [], 'one alone says nothing'); is(moved([g(0, 7), g(0, 7), g(1)], 3), [], 'nor one that holds it back'); is(moved([g(1, 1, 2, 3), g(1, 1, 2, 3)], 2).map(s => s.id), [1, 2], 'no more than a few'); is(moved([], 3), []);
});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, E = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); require('../memory').forget(); require('../born').forget(); require('../spaces').use({ q, idsOf: async () => ({}), admins: new Set(), members: async () => [] });
    for (const h of ['Ana', 'Bo', 'Cy', 'Stands']) E[h] = N((await q(`SELECT mench.append(12274, 12274, 12274, p_value => $1) AS id`, ['@' + h + '\n\n' + h]))[0].id); let tags = 0;
    const intent = async by => N(await mench.write(q, 12274, E[by], ID.INTENT, { value: '#T' + (++tags) + '\nWords' })), pattern = await intent('Ana'), other = await intent('Ana'), goals = {}, aims = new Map(), states = new Map();
    // a goal begun from it, with one key result from 0 to 10 and where that stands
    const joins = async (by, now, state, to = pattern) => { const g = await intent(by), r = await intent(by); await mench.write(q, 12274, E[by], ID.NEXT, { intent_in: g, intent_out: r }); await mench.write(q, 12274, E[by], ID.CHOOSE, { entity_in: E[by], intent_in: g, intent_out: to, num: g }); aims.set(r, { from: 0, to: 10 }); if (now !== null) await mench.write(q, 12274, E[by], ID.LISTED_INTENT, { entity_in: E[by], entity_out: E.Stands, intent_in: r, intent_out: g, value: String(now) }); if (state) states.set(g, { state }); return g; };
    goals.ana = await joins('Ana', 5); goals.bo = await joins('Bo', 10); goals.cy = await joins('Cy', null); goals.out = await joins('Cy', 9, 'Cancelled'); goals.done = await joins('Cy', 2, 'Finished');
    const asked = [], m = joinedOf({ q, known: async () => ({ stands: E.Stands }), targets: async ids => new Map(ids.filter(id => aims.has(id)).map(id => [id, aims.get(id)])), numberOf: v => N(v), farOf: (t, now) => (now === null ? 0 : now / t.to), states: async ids => new Map(ids.filter(id => states.has(id)).map(id => [id, states.get(id)])), goes: async who => { asked.push([...who].sort((a, b) => a - b)); return new Map([[E.Ana, [901]], [E.Bo, [901, 902]], [E.Cy, [903]]]); } });
    const r = await m.of([pattern, other]); is([...r.keys()], [pattern], 'nobody joined the other'); is(r.get(pattern), { joined: 4, reached: 2, far: (0.5 + 1 + 0 + 1) / 4, skills: [{ id: 901, n: 2, far: 0.75 }] }, 'one that was given up counts for nothing, and one that is finished is reached'); is(asked, [[E.Ana, E.Bo, E.Cy]]); is([...(await m.of([])).keys()], []); passed++;
  } catch (e) { process.exitCode = 1; console.error('FAILED: who joined a goal, on a database\n', e); } finally { await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('goals for everyone: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (name a scratch PostgreSQL in MENCH_TEST_PG for the rest)')));
