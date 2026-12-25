// rights.js: who may take a key action of the site. What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, who has one is asked of a real ledger.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const make = require('./rights'), { may, needs, opens } = make;
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };

t('an administrator may do them all, and anybody else what they were given, signed in themselves', () => {
  const ana = { id: 7, admin: false, powers: ['maymergeentities'], opens: ['duplicatecontacts'] }, boss = { id: 1, admin: true };
  assert.deepStrictEqual([may(null, 'MayMergeEntities'), may({ id: 8, admin: false }, 'MayMergeEntities'), may(ana, 'MayMergeEntities'), may(ana, 'MayReadHistory'), may(boss, 'MayReadHistory')], [false, false, true, false, true]);
  for (const how of ['viaKey', 'viaLoop']) assert.strictEqual(may({ ...ana, [how]: true }, 'MayMergeEntities'), false, 'never through a key, an agent or a loop');
  assert.deepStrictEqual([opens(ana, 'duplicatecontacts'), opens(ana, 'history'), opens(boss, 'history'), opens(null, 'history')], [true, false, true, false]);
  assert.throws(() => needs({ id: 8 }, 'MayMergeEntities'), require('./publish').Refuse);
  needs(ana, 'MayMergeEntities');
});

t('every action the code asks for is said in apps/10957.md, and it says no other', () => {
  const dirs = ['.', 'apps', 'page'], files = dirs.flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f) && f !== 'tray.js').map(f => path.join(__dirname, d, f)));
  const asked = new Set(files.flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/'(May[A-Z][A-Za-z]+)'/g)].map(m => m[1])));
  const said = new Set([...fs.readFileSync(path.join(__dirname, 'apps', '10957.md'), 'utf8').matchAll(/`(May[A-Z][A-Za-z]+)`/g)].map(m => m[1]));
  assert.deepStrictEqual([...asked].sort(), [...said].sort());
  const laid = require('./tray').entities.map(e => e.handle).filter(h => /^May[A-Z]/.test(h)); for (const h of laid) assert.ok(asked.has(h), '@' + h + ' is laid for the ledger and asked for nowhere');
});

(async () => {
  if (process.env.MENCH_TEST_PG) await onALedger(process.env.MENCH_TEST_PG);
  console.log('rights: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real ledger)'));
})().catch(e => { console.error(e); process.exitCode = 1; });

// On a scratch database: db/schema.sql, a superpower, two actions, an app, and four members.
async function onALedger(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const N = Number, ENTITY = 12274, INCLUDE = 4230;
    const add = async (by, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_value => $5, p_voids => $6, p_num => $7) AS id`, [by, type, o.ui ?? null, o.uo ?? null, o.v ?? null, o.voids ?? null, o.num ?? null]))[0].id);
    const entity = (h, by = ENTITY) => add(by, ENTITY, { v: '@' + h + '\nx\n' + h + '\nabout ' + h }), under = (by, up, one, num) => add(by, INCLUDE, { ui: up, uo: one, num });
    const [powers, list, apps, hidden] = [await entity('Superpowers'), await entity('KeyActions'), await entity('apps'), await entity('PrivateValues')], ideation = await entity('SuperpowerOfIdeation'), history = await entity('history');
    const [read, merge] = [await entity('MayReadHistory'), await entity('MayMergeEntities')], [boss, ana, bo, cy] = [await entity('boss'), await entity('ana'), await entity('bo'), await entity('cy')];
    await under(ENTITY, powers, ideation); await under(ENTITY, powers, list); await under(ENTITY, list, merge, 2); await under(ENTITY, list, read, 1); await under(ENTITY, apps, history); await under(ENTITY, ideation, boss);
    const admins = new Set([boss]), rights = make({ q, admins, realPeople: async ids => ({ human: new Set(ids.filter(id => [boss, ana, bo, cy].includes(id))) }) });
    assert.deepStrictEqual(await rights.given(ana), {}, 'nothing given yet');
    await under(boss, read, history); const gave = await under(boss, read, ana); await under(bo, merge, bo);      // what bo wrote himself gives him nothing
    assert.deepStrictEqual(await rights.given(ana), { powers: ['mayreadhistory'], opens: ['history'] });
    assert.deepStrictEqual([await rights.given(bo), await rights.can(bo, 'MayMergeEntities'), await rights.can(ana, 'MayReadHistory'), await rights.can(ana, 'MayMergeEntities'), await rights.can(boss, 'MayMergeEntities')], [{}, false, true, false, true]);
    assert.deepStrictEqual([await rights.who('MayReadHistory'), await rights.who('MayMergeEntities')], [[boss, ana], [boss]]);
    assert.deepStrictEqual([await rights.kept(q, powers), await rights.kept(q, list), await rights.kept(q, ideation), await rights.kept(q, read), await rights.kept(q, hidden), await rights.kept(q, history), await rights.kept(q, ana)], [true, true, true, true, true, false, false]);
    assert.deepStrictEqual([await rights.held(q, ideation), await rights.held(q, read), await rights.held(q, powers), await rights.held(q, list)], [true, true, false, false], 'a list is an app, or a list, like any other: a member may follow it');
    const all = await rights.list();
    assert.deepStrictEqual(all.powers.map(p => [p.handle, p.all, p.people.map(x => x.handle)]), [['SuperpowerOfIdeation', true, ['boss']]], 'the list of the actions stands under the superpowers, and is none');
    assert.deepStrictEqual(all.actions.map(a => [a.handle, a.about, a.people.map(x => x.handle), a.apps.map(x => x.handle)]), [['MayReadHistory', 'about MayReadHistory', ['ana'], ['history']], ['MayMergeEntities', 'about MayMergeEntities', [], []]], 'in their order, and whom somebody without the right put there is not among them');
    admins.clear(); assert.deepStrictEqual(await rights.given(ana), {}, 'what an administrator gave ends with their being one'); admins.add(boss);
    await add(boss, 44395, { voids: gave }); assert.deepStrictEqual(await rights.given(ana), {}, 'taken back');
    n += 2;
  } finally { await pool.end(); }
}
