// Who makes an agent together (apps/7694826.makers.js): the rule that needs no database, and with a scratch PostgreSQL database named in MENCH_TEST_PG who is named, who leaves, and what they may change. Run: node apps/7694826.makers.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), makersOf = require('./7694826.makers'), { spansOf, EVER } = makersOf, mench = require('../interactions'), ID = require('../ids'), { ROLE } = require('../spaces'), N = Number;
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a name counts where a maker wrote it while they were one, and whoever made the agent is a maker for good', () => {
  const rows = [{ id: 10, who: 2, by: 1, ended: 30 }, { id: 11, who: 3, by: 9, ended: 0 }, { id: 20, who: 4, by: 2, ended: 0 }, { id: 40, who: 5, by: 2, ended: 0 }, { id: 50, who: 1, by: 4, ended: 60 }];
  assert.deepStrictEqual(spansOf(1, rows).map(s => [s.who, s.from, s.until]), [[1, 0, EVER], [2, 10, 30], [4, 20, EVER]], 'a stranger names nobody, and nor does somebody who left');
  assert.deepStrictEqual(spansOf(1, rows, new Set([9])).map(s => s.who), [1, 2, 3, 4], 'whoever runs Mench does, where everybody may ask the agent');
});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}; class Say extends Error {} class Refuse extends Error {} let asked = [];
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); require('../memory').forget();
    const entity = async (h, by = 'Shervin') => (U[h] = N((await q(`SELECT mench.append(12274, $1, 12274, p_value => $2) AS id`, [U[by] || 12274, '@' + h + '\n\n' + h]))[0].id));
    for (const h of ['Shervin', 'Ana', 'Bo', 'Cy', 'Dan', 'Skill', 'Topic']) await entity(h); await entity('Guide', 'Ana'); await entity('Open', 'Shervin'); let tags = 0;
    const intent = async (by, ...names) => { const id = N(await mench.write(q, 12274, U[by], ID.INTENT, { value: '#Part' + (++tags) + '\nDo it well' })); for (const h of names) await mench.write(q, 12274, U[by], ID.MENTION, { intent_in: id, entity_in: U[h] }); return { id, creator: U[by] }; };
    const m = makersOf({ q, pool, every: async () => [U.Guide, U.Open], open: async () => new Set([U.Open]), ours: async () => [U.Shervin], kinds: async () => ({ skill: [U.Skill] }), real: async ids => new Set(ids.filter(id => id !== U.Topic)), away: async me => new Set(me.id === U.Ana ? [U.Dan] : []), told: (id, a) => asked.push([id, a.id]), Say, Refuse });
    const site = { id: 12274 }, who = h => ({ id: U[h], handle: h }), guide = { id: U.Guide, makerId: U.Ana, name: 'Guide' }, open = { id: U.Open, makerId: U.Shervin, name: 'Open' }, now = async a => (await m.now(a.id, a.makerId)).map(id => Object.keys(U).find(h => U[h] === id));
    assert.deepStrictEqual(await now(guide), ['Ana'], 'whoever made it, alone'); await assert.rejects(m.name(site, who('Bo'), guide, 'Bo', true), Refuse, 'nobody makes themselves one');
    assert.strictEqual(await m.name(site, who('Ana'), guide, '@Bo', true), 1); assert.strictEqual(await m.name(site, who('Ana'), guide, 'Bo', true), 0, 'said twice, written once'); assert.strictEqual(await m.name(site, who('Bo'), guide, 'Cy', true), 1, 'a maker names another'); assert.deepStrictEqual(await now(guide), ['Ana', 'Bo', 'Cy']); assert.deepStrictEqual(asked, [[U.Bo, U.Guide], [U.Cy, U.Guide]]);
    await assert.rejects(m.name(site, who('Ana'), guide, 'Topic', true), Say, 'no person'); await assert.rejects(m.name(site, who('Ana'), guide, 'Dan', true), Say, 'somebody who blocked them'); await assert.rejects(m.name(site, who('Bo'), guide, 'Ana', false), Say, 'whoever made it stays');
    assert.deepStrictEqual([await m.makes(who('Cy'), U.Guide), await m.makes(who('Dan'), U.Guide), await m.with(who('Bo')), await m.with(who('Ana'))], [true, false, [U.Guide], []]);
    // what they may change: what guides it, where one of them wrote it
    const part = await intent('Ana', 'Skill', 'Guide'), question = await intent('Ana', 'Guide'), strange = await intent('Dan', 'Skill', 'Guide'); assert.deepStrictEqual([await m.part(q, who('Cy'), part), await m.part(q, who('Cy'), question), await m.part(q, who('Cy'), strange), await m.part(q, who('Dan'), part)], [true, false, false, false]);
    // one who leaves: what they wrote till then is the agent's, and what they write from then on is not. Whom they named stays
    const before = await intent('Bo', 'Skill', 'Guide'); assert.strictEqual(await m.name(site, who('Bo'), guide, 'Bo', false), 1, 'whoever was named may leave'); const after = await intent('Bo', 'Skill', 'Guide'), until = (await m.wrote(U.Guide)).get(U.Bo); assert.deepStrictEqual(await now(guide), ['Ana', 'Cy']);
    assert.ok(before.id <= until && after.id > until, 'their last interaction that is the agent\'s lies between the two'); assert.strictEqual((await m.wrote(U.Guide)).get(U.Cy), EVER); assert.strictEqual(await m.part(q, who('Bo'), part), false);
    assert.strictEqual(await m.name(site, who('Ana'), guide, 'Cy', false), 1); assert.deepStrictEqual(await now(guide), ['Ana']);
    // of one everybody may ask whoever runs Mench says it too
    assert.strictEqual(await m.name(site, who('Shervin'), open, 'Bo', true), 1); assert.deepStrictEqual(await now(open), ['Shervin', 'Bo']); await assert.rejects(m.name(site, who('Shervin'), guide, 'Bo', true), Refuse, 'and of somebody\'s own they do not'); passed++;
  } catch (e) { process.exitCode = 1; console.error('FAILED: who makes an agent, on a database\n', e); } finally { await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('who makes an agent: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (name a scratch PostgreSQL in MENCH_TEST_PG for the rest)')));
