// What a link said by a word is said by an entity it names (db/said.js), once, by whom and when it was said before.
// On a real ledger, in the scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied). Run: node db/said.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), said = require('./said'), ID = require('../ids');
const N = Number, sql = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), SITE = 12274, OLD = '2026-12-02T10:00:00.000001Z';

assert.strictEqual(said.line('Yes\n;@7 asked, with a key\n@9 12', { entity_in: 7, value: 'asked, with a key' }, '@55'), 'Yes\n;@7 @55\n@9 12');
assert.strictEqual(said.line('He asked, with a key @7 asked, with a key too', { entity_in: 7, value: 'asked, with a key' }, '@55'), 'He asked, with a key @7 asked, with a key too', 'the same words inside a line are its writer\'s');

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, one = async (text, ...args) => (await q(text, args))[0];
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f));
    const add = async (by, type, c = {}) => N((await one(`SELECT mench.append_via(0, $1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_id => $10, p_time => $11) AS id`,
      SITE, by, type, c.ui ?? null, c.uo ?? null, c.pi ?? null, c.po ?? null, c.num ?? null, c.v ?? null, c.id ?? null, OLD)).id), entity = (h, id) => add(SITE, ID.ENTITY, { id, v: '@' + h + '\n\n' + h });
    await q(`SELECT setval('mench.chains_id_seq', 9000000)`);
    for (const [h, id, kind] of [['Mention', ID.MENTION, ID.MENTIONS], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS]]) { if (!(await one('SELECT 1 FROM mench.entities WHERE id = $1', id))) await entity(h, id); if (!(await one('SELECT 1 FROM mench.links WHERE entity_in = $1 AND entity_out = $2', kind, id))) await add(SITE, ID.INCLUDE, { ui: kind, uo: id }); }
    const room = await entity('Room'), Ann = await entity('Ann'), Ben = await entity('Ben'), model = await entity('Model'), runs = await entity('Runs'), asked = await entity('Asked');
    const right = async () => (await q('SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0')).map(r => r.cache);
    const his = await add(Ann, ID.INCLUDE, { ui: room, uo: Ann, v: 'admin' }), other = await add(Ann, ID.INCLUDE, { ui: room, uo: Ben, v: 'Admin of the pool' });
    const answers = []; for (let i = 0; i < 230; i++) { const id = await add(model, ID.INTENT, { v: '#A' + i + '\nAnswer ' + i + '\n;@' + Ann + ' asked, with a key\n@' + room + ' 12' }); await add(model, ID.INCLUDES_ANY, { ui: Ann, pi: id, num: 1, v: 'asked, with a key' }); await add(model, ID.MENTION, { ui: room, pi: id, num: 2, v: '12' }); answers.push(id); }
    const old = await entity('Withdrawn'), left = await add(old, ID.INTENT, { v: '#Left\nBy a model that is no more\n;@' + Ann + ' asked, with a key' }); await add(old, ID.INCLUDES_ANY, { ui: Ann, pi: left, num: 1, v: 'asked, with a key' }); await q(`SELECT mench.append($1, $1, ${ID.VOID}, p_voids => $2)`, [SITE, old]);
    const kinds = [{ what: 'roles', if: `l.type = ${ID.INCLUDE} AND l.value = ANY(:words)`, given: { words: ['admin'] }, now: v => (v === 'admin' ? '@' + runs : '') },
      { what: 'answers', lines: true, if: `l.value = 'asked, with a key' AND l.intent_in IS NOT NULL`, now: () => '@' + asked }, { what: 'odd', if: `l.value = 'Admin of the pool'`, now: () => '' }], lines = [];
    assert.deepStrictEqual(await said(pool, SITE, kinds, x => lines.push(x)), { roles: 1, answers: 231, odd: 0 }); assert.deepStrictEqual(lines, ['1 roles say so by an entity now', '231 answers say so by an entity now']);
    const [now] = await q('SELECT l.value, c.voids, c.creator, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.entity_out = $2', [room, Ann]);
    assert.deepStrictEqual([now.value, N(now.voids), N(now.creator), now.time.toISOString()], ['@' + runs, his, Ann, new Date(OLD).toISOString()], 'by whom, and when, as before'); assert.strictEqual(N((await one('SELECT id FROM mench.links WHERE entity_out = $1', Ben)).id), other, 'what has no entity is left');
    for (const id of [answers[0], answers[229]]) {
      const [p] = await q('SELECT p.body, p.creator, c.time FROM mench.intents p JOIN mench.chains c ON c.id = p.version WHERE p.id = $1', [id]); assert.deepStrictEqual([p.body.split('\n').slice(1), N(p.creator), p.time.toISOString()], [[';@' + Ann + ' @' + asked, '@' + room + ' 12'], model, new Date(OLD).toISOString()]);
      assert.deepStrictEqual((await q('SELECT type, entity_in, num, value FROM mench.links WHERE intent_in = $1 ORDER BY num, entity_in', [id])).map(l => [N(l.type), N(l.entity_in), N(l.num), l.value]), [[ID.INCLUDES_ANY, Ann, 1, '@' + asked], [ID.MENTION, asked, 1, null], [ID.MENTION, room, 2, '12']], 'the line names the entity, as a line does that is written today');
    }
    const [gone] = await q('SELECT p.body, p.creator FROM mench.intents p WHERE p.id = $1', [left]); assert.deepStrictEqual([gone.body.split('\n')[1], N(gone.creator)], [';@' + Ann + ' @' + asked, old], 'what a model wrote that is gone since is said anew by the site itself, and stays that model\'s');
    assert.deepStrictEqual([await said(pool, SITE, kinds), await right()], [{ roles: 0, answers: 0, odd: 0 }, []], 'a second start finds nothing to do'); await q('SELECT mench.rebuild()'); assert.deepStrictEqual(await right(), []);
    console.log('said: all passed');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e); process.exitCode = 1; }); else console.log('said: name a scratch database in MENCH_TEST_PG to run the rest of this test');
