// Fork: the forks there are, each an entity, and what one says of itself (apps/5705313.forks.js), on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/5705313.forks.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), N = Number;
const mench = require('../interactions'), born = require('../born'), ID = require('../ids'), Forks = require('./5705313.forks'), { read } = Forks, HOME = ID.MENCH, I = ID.INCLUDE;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };

async function plain() {
  await test('what a fork answers is read for what it may say, and for nothing else', () => {
    const all = { fork: true, name: ' Talk\nTo  Genie ', entity: 3585139, version: '28c3b034aa', updated: '2027-01-03', tests: { passed: 450, of: 453 }, customers: 3, owner: 'somebody' };
    assert.deepStrictEqual(read(all), { name: 'Talk To Genie', entity: 3585139, version: '28c3b03', updated: '2027-01-03', tests: '450/453', customers: '3' });
    assert.deepStrictEqual(read({ fork: true, name: 'X', version: '<b>', updated: 'today', tests: { passed: 9, of: 3 }, customers: -1, entity: '7' }), { name: 'X', entity: 0, version: '', updated: '', tests: '', customers: '' }); assert.strictEqual(read({ fork: true, name: 'X', customers: 0 }).customers, '0');
    for (const no of [null, 'text', {}, { fork: 'yes', name: 'X' }, { fork: true }, { fork: true, name: '  ' }]) assert.strictEqual(read(no), null, JSON.stringify(no));
  });
}
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {};
  class Say extends Error {} class Refuse extends Error {}
  const entity = async (h, by = HOME, name = h) => (U[h] = await mench.write(q, HOME, by, ID.ENTITY, { value: mench.entityOf({ handle: h, name }) })), says = async h => Object.fromEntries((await mench.links(q, { with: { u: 'entity_in' }, entity_type: I, entity_out: U[h], alone: true }, 'u.handle, l.value', 'l.id')).map(r => [r.handle, r.value]));
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../spaces').stub();
    for (const [id, h] of [[1, 'Founder'], [HOME, 'MENCH']]) await q('SELECT mench.append(1, 1, $1, p_id => $2, p_value => $3)', [ID.ENTITY, id, '@' + h + '\n\n' + h]); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['ForksOfMench', 'TellsWhereItBegan', 'ForkVersion', 'ForkUpdated', 'ForkTests', 'ForkCustomers', 'Boss', 'Ann', 'Bo']) await entity(h); await entity('GenieSite', U.Boss, 'Genie');
    // three companies that connected homes: Genie is on for homes of two of them, and for two homes of the first
    for (const h of ['PMSCompanyOf', 'GenieActivated', 'Rivers', 'Hills', 'Lakes', 'ConnA', 'ConnB', 'ConnC', 'ConnD', 'HomeA1', 'HomeA2', 'HomeB', 'HomeC', 'HomeD']) await entity(h); const under = (p, c, num) => mench.write(q, HOME, HOME, I, { entity_in: U[p], entity_out: U[c], num });
    for (const [conn, company] of [['ConnA', 'Rivers'], ['ConnB', 'Hills'], ['ConnC', 'Lakes'], ['ConnD', 'Rivers']]) await under('PMSCompanyOf', conn, U[company]); for (const [conn, h] of [['ConnA', 'HomeA1'], ['ConnA', 'HomeA2'], ['ConnB', 'HomeB'], ['ConnC', 'HomeC'], ['ConnD', 'HomeD']]) await under(conn, h); for (const h of ['HomeA1', 'HomeA2', 'HomeB', 'HomeD']) await under('GenieActivated', h);
    const answers = new Map(), asked = [], lines = []; let t = 1000, served = [{ id: HOME, handle: 'MENCH', name: 'MENCH', hosts: 'mench.example.com, www.mench.example.com' }], since = null, run$ = { passed: 9, total: 9 };
    const at = Forks({ q, pool, pub: { Say, Refuse }, home: { id: HOME, host: 'mench.example.com' }, sites: async () => served, began: async () => since, build: () => 'abcdef1', tests: () => run$, freeHandle: async (run, name) => name.replace(/\W/g, '') + 'One', may: me => !!me && !!me.admin,
      edits: async (me, id) => !!me.admin || (await mench.entities(q, { id, entity_creator: me.id }, 'id')).length > 0, ask: async url => { asked.push(url); const a = answers.get(url); if (!a) throw new Error('nobody there'); return a; }, now: () => t, log: l => lines.push(l) });
    const site = { id: HOME }, boss = { id: U.Boss, admin: true }, ann = { id: U.Ann }, bo = { id: U.Bo }, no = (f, x = /./) => assert.rejects(f, e => (e instanceof Say || e instanceof Refuse) && x.test(e.message)), here = (host, d) => answers.set('https://' + host + '/fork.json', { status: 200, data: { fork: true, ...d } });

    await test('one is added by its address, and only once it says that it is a fork', async () => {
      await no(() => at.add(site, null, { address: 'x.example.com' })); await no(() => at.add(site, { ...ann, viaKey: true }, { address: 'x.example.com' })); await no(() => at.add(site, ann, { address: 'not an address' }), /^Type the address/); await no(() => at.add(site, ann, { address: 'https://www.mench.example.com/' }), /is a site of this/);
      await no(() => at.add(site, ann, { address: 'inn.example.com' }), /does not say that it is/); answers.set('https://inn.example.com/fork.json', { status: 404, data: { ok: false } }); await no(() => at.add(site, ann, { address: 'inn.example.com' }), /does not say/); assert.strictEqual((await at.rows()).length, 0);
      here('inn.example.com', { name: 'The Inn', version: '1234567', updated: '2027-01-02', tests: { passed: 8, of: 9 }, customers: 1 }); const r = await at.add(site, ann, { address: ' http://inn.example.com/any/page ' }); assert.strictEqual(r.handle, 'TheInnOne'); U.TheInnOne = (await at.rows())[0].id;
      assert.deepStrictEqual(await says('TheInnOne'), { ForksOfMench: 'https://inn.example.com', ForkVersion: '1234567', ForkUpdated: '2027-01-02', ForkTests: '8/9', ForkCustomers: '1' }); await no(() => at.add(site, bo, { address: 'https://inn.example.com' }), /here already/);
      const p = await at.page(bo); assert.deepStrictEqual([p.tells, p.kept.map(({ cover, silent, ...x }) => x)], [undefined, [{ handle: 'TheInnOne', name: 'The Inn', address: 'https://inn.example.com', version: '1234567', updated: '2027-01-02', tests: '8/9', customers: '1', mine: undefined }]]); assert.deepStrictEqual([(await at.page(ann)).kept[0].mine, (await at.page(boss)).kept[0].mine, (await at.page(null)).kept[0].mine], [true, true, undefined]);
    });
    await test('one that was a site here is the entity it always was, for whoever may change that entity alone', async () => {
      const were = served; served = [...served, { id: U.GenieSite, handle: 'GenieSite', name: 'Genie', hosts: 'genie.example.com' }]; await no(() => at.add(site, boss, { address: 'genie.example.com' }), /is a site of this .* and runs here/);
      // (it moved out, and its address still stands here)
      here('genie.example.com', { name: 'Genie', entity: U.GenieSite, version: 'fffffff', customers: 4 }); assert.strictEqual((await at.add(site, bo, { address: 'genie.example.com' })).handle, 'GenieOne', 'for anybody else it is one of its own'); await at.drop(site, bo, { fork: '@genieone' });
      assert.strictEqual((await at.add(site, boss, { address: 'genie.example.com' })).handle, 'GenieSite'); const s = await says('GenieSite'); assert.deepStrictEqual([s.ForksOfMench, s.ForkVersion, s.ForkCustomers, 'ForkTests' in s], ['https://genie.example.com', 'fffffff', '4', false]); served = were;
    });
    await test('each is asked again, what changed is written in the name of the site, and one that is silent keeps what it said', async () => {
      assert.strictEqual(await at.look(), '', 'nothing is new'); here('genie.example.com', { name: 'Genie', version: '7777777', customers: 5, tests: { passed: 3, of: 3 } }); answers.delete('https://inn.example.com/fork.json'); const before = N((await q('SELECT max(id) AS m FROM mench.interactions'))[0].m);
      assert.strictEqual(await at.look(), '@GenieSite says something new. @TheInnOne does not answer'); const wrote = await mench.interactions(q, { id: { over: before } }, 'entity_creator, value, replaces', 'id'); assert.deepStrictEqual(wrote.map(r => [N(r.entity_creator), r.value, !!r.replaces]), [[HOME, '7777777', true], [HOME, '3/3', false], [HOME, '5', true]]);
      t = 9000; assert.strictEqual(await at.look(), '', 'it is said once'); const inn = (await at.rows()).find(r => r.handle === 'TheInnOne'); assert.deepStrictEqual([inn.silent, inn.version], [1000, '1234567']); here('inn.example.com', { name: 'The Inn', version: '1234567', updated: '2027-01-02', tests: { passed: 8, of: 9 }, customers: 1 }); await at.look(); assert.strictEqual((await at.rows()).find(r => r.handle === 'TheInnOne').silent, undefined);
    });
    await test('whoever added one takes it away, and so does whoever may make forks. What it was stays an entity', async () => { await no(() => at.drop(site, bo, { fork: 'TheInnOne' })); await no(() => at.drop(site, ann, { fork: 'NoSuchOne' })); await at.drop(site, ann, { fork: 'TheInnOne' }); assert.deepStrictEqual([await says('TheInnOne'), (await mench.entities(q, { id: U.TheInnOne }, 'handle'))[0].handle], [{}, 'TheInnOne']); });
    await test('somebody adds so many and no more', async () => { for (const i of [1, 2, 3, 4, 5, 6]) here('n' + i + '.example.com', { name: 'N' + i }); for (const i of [1, 2, 3, 4, 5]) await at.add(site, bo, { address: 'n' + i + '.example.com' }); await no(() => at.add(site, bo, { address: 'n6.example.com' }), /^You show 5 forks already/); });
    await test('a Mench that began by itself says nothing of itself, and a fork does where whoever runs it lets it', async () => {
      assert.strictEqual(await at.says(), null); await no(() => at.tell(site, boss, { on: true }), /began by itself/); since = new Date('2027-01-03T10:00:00Z'); here('mench.example.com', { name: 'MENCH' }); await no(() => at.add(site, boss, { address: 'mench.example.com' }), /runs here/); served = [...served, { id: U.GenieSite, handle: 'GenieSite', name: 'Genie', hosts: 'genie.example.com' }]; assert.strictEqual(await at.says(), null, 'nobody let it');
      await no(() => at.tell(site, ann, { on: true })); assert.deepStrictEqual(await at.tell(site, boss, { on: true }), { ok: true, on: true }); const said = { fork: true, name: 'Genie', entity: U.GenieSite, version: 'abcdef1', updated: '2027-01-03', tests: { passed: 9, of: 9 }, customers: 2 }; assert.deepStrictEqual(await at.says(), said); assert.deepStrictEqual(read(JSON.parse(JSON.stringify(said))).tests, '9/9');
      assert.deepStrictEqual([(await at.page(boss)).tells, (await at.page(ann)).tells], [{ on: true, says: said }, undefined]); run$ = null; assert.strictEqual((await at.says()).tests, undefined, 'they did not run yet'); assert.deepStrictEqual(await at.tell(site, boss, { on: false }), { ok: true, on: false }); assert.strictEqual(await at.says(), null);
    });
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE'); await pool.end(); }
}
(async () => {
  await plain(); if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG); console.log('the forks there are: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for the rest)'));
})().catch(e => { console.error(e); process.exit(1); });
