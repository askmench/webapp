// rights.js: who may take a key action of the site. What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, who has one is asked of a real database.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const make = require('./rights'), { may, needs, opens, within, inside, wrote, byThen, among } = make;
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };

t('an administrator may do them all, and anybody else what they were given, signed in themselves', () => {
  const ana = { id: 7, admin: false, powers: ['maymergeentities'], opens: ['superpowers'] }, boss = { id: 1, admin: true };
  assert.deepStrictEqual([may(null, 'MayMergeEntities'), may({ id: 8, admin: false }, 'MayMergeEntities'), may(ana, 'MayMergeEntities'), may(ana, 'MayReadHistory'), may(boss, 'MayReadHistory')], [false, false, true, false, true]);
  for (const how of ['viaKey', 'viaLoop']) assert.strictEqual(may({ ...ana, [how]: true }, 'MayMergeEntities'), false, 'never through a key, an agent or a loop');
  assert.deepStrictEqual([opens(ana, 'superpowers'), opens(ana, 'history'), opens(boss, 'history'), opens(null, 'history')], [true, false, true, false]);
  assert.throws(() => needs({ id: 8 }, 'MayMergeEntities'), require('./publish').Refuse);
  needs(ana, 'MayMergeEntities');
});

t('in a space, whoever runs it may, and whoever was given it among those who open it; never through a key or a loop', () => {
  const ana = { id: 7, powers: ['mayruntests'] }, bo = { id: 8 }, here = { runs: false, opens: true }, A = 'MayRunTests'.replace('Tests', 'tests');
  assert.deepStrictEqual([[bo, { runs: true }], [bo, here], [ana, here], [ana, { runs: false, opens: false }], [ana, null], [{ ...ana, viaLoop: true }, here], [{ id: 9, admin: true }, here]].map(([me, p]) => within(me, A, p)), [true, false, true, false, false, false, true]);
  const how = { runs: new Set([1]), opens: new Set([1, 2]) }; assert.deepStrictEqual([inside(bo, A, how, '1'), inside(bo, A, how, 2), inside(ana, A, how, '2'), inside(ana, A, how, 3)], [true, false, true, false]);
});

t('every action the code asks for is said in apps/10957.md, and it says no other', () => {
  const dirs = ['.', 'apps', 'page'], files = dirs.flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f) && f !== 'tray.js').map(f => path.join(__dirname, d, f)));
  const asked = new Set(files.flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/'(May[A-Z][A-Za-z]+)'/g)].map(m => m[1])));
  const said = new Set([...fs.readFileSync(path.join(__dirname, 'apps', '10957.md'), 'utf8').matchAll(/`(May[A-Z][A-Za-z]+)`/g)].map(m => m[1]));
  assert.deepStrictEqual([...asked].sort(), [...said].sort());
  const laid = require('./tray').entities.map(e => e.handle).filter(h => /^May(?!(?:See|Do)[A-Z])[A-Z]/.test(h));      // (MaySee… and MayDo… are apps/10957.js's: doors.test.js)
  for (const h of laid) assert.ok(asked.has(h), '@' + h + ' is laid for Mench and asked for nowhere');
});

// the files that know who administers the site: where it is read from Mench and said of a session, and where somebody who does is kept from what is done to others
const KNOW = ['rights.js', 'apps/10957.js', 'spaces.js', 'server.js', 'page/start.js', 'apps/4269.js', 'apps/4269.session.js', 'apps/3901682.keys.js', 'apps/27238.js', 'apps/27238.link.js', 'apps/7663199.erase.js'];
// and those that ask `mayAll`, for what would let somebody take more than they were given: each is said in apps/10957.md, "What stays an administrator's"
const THEIRS = ['rights.js', 'apps/10957.js', 'page/start.js', 'apps/10957.page.js', 'apps/31912.js', 'apps/31912.many.js', 'apps/3453406.js', 'apps/7688806.js', 'apps/42145.js', 'publish.js', 'apps/4592.js', 'apps/7694841.mcp.js', 'apps/3901682.keys.js', 'apps/27238.js', 'apps/27238.link.js', 'apps/7663199.erase.js', 'apps/6287.js', 'apps/7694817.about.js'];
t('no file asks whether somebody administers the site: it asks for a key action, but for the few things that stay theirs', () => {
  const files = ['.', 'apps', 'page'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(d, f))), of = re => files.filter(f => re.test(fs.readFileSync(path.join(__dirname, f), 'utf8')));
  assert.deepStrictEqual(of(/\b(?:me|ME|asker|reader|them)\.admin\b|\bisAdmin\b|\b(?:admins|ADMINS)\.(?:has|size)\b|\.\.\.(?:admins|ADMINS)\b|\[\.\.\.(?:admins|ADMINS)\]/).filter(f => !KNOW.includes(f)), [], 'ask for the key action: may(me, ...), rights.can(id, ...), rights.who(...)');
  assert.deepStrictEqual(of(/\bmayAll\(/).filter(f => !THEIRS.includes(f)), [], 'a key action of its own, or a line in this list with its reason in apps/10957.md');
});

(async () => {
  if (process.env.MENCH_TEST_PG) await onADatabase(process.env.MENCH_TEST_PG);
  console.log('rights: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a real database)'));
})().catch(e => { console.error(e); process.exitCode = 1; });

// On a scratch database: db/schema.sql, a superpower, two actions, an app, and four members.
async function onADatabase(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const N = Number, ENTITY = 12274, INCLUDE = 4230, { HUMANS } = require('./ids');
    const add = async (by, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_value => $5, p_replaces => $6, p_num => $7) AS id`, [by, type, o.ui ?? null, o.uo ?? null, o.v ?? null, o.replaces ?? null, o.num ?? null]))[0].id);
    const entity = (h, by = ENTITY) => add(by, ENTITY, { v: '@' + h + '\nx\n' + h + '\nabout ' + h }), under = (by, up, one, num) => add(by, INCLUDE, { ui: up, uo: one, num });
    const [powers, list, apps, hidden] = [await entity('Superpowers'), await entity('KeyActions'), await entity('apps'), await entity('PrivateValues')], ideation = await entity('SuperpowerOfIdeation'), history = await entity('history');
    const [read, merge] = [await entity('MayReadHistory'), await entity('MayMergeEntities')], [boss, ana, bo, cy] = [await entity('boss'), await entity('ana'), await entity('bo'), await entity('cy')];
    await under(ENTITY, powers, ideation, 1); await under(ENTITY, powers, list); await under(ENTITY, list, merge, 2); await under(ENTITY, list, read, 1); await under(ENTITY, apps, history); await under(ENTITY, ideation, boss);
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
    // everybody who has an account: the list that holds them all, placed there by an administrator
    await q(`SELECT mench.append(12274, 12274, 12274, p_id => ${HUMANS}, p_value => E'@ActiveHumans\\n\\nActive Humans')`);
    assert.strictEqual(await rights.everyone('MayMergeEntities'), false); await under(bo, merge, HUMANS); assert.deepStrictEqual([await rights.everyone('MayMergeEntities'), await rights.of(cy)], [false, {}], 'nobody gives it to everybody but an administrator');
    const every = await under(boss, merge, HUMANS);
    assert.deepStrictEqual([await rights.everyone('MayMergeEntities'), await rights.everyone('MayReadHistory'), await rights.can(cy, 'MayMergeEntities'), await rights.can(cy, 'MayReadHistory')], [true, false, true, false]);
    assert.deepStrictEqual([await rights.of(ana), await rights.given(ana), await rights.given(cy)], [{ powers: ['mayreadhistory', 'maymergeentities'], opens: ['history'] }, { powers: ['mayreadhistory'], opens: ['history'] }, {}], 'and it sets nobody apart');
    assert.deepStrictEqual([await rights.who('MayMergeEntities'), (await rights.list()).actions[1].people.map(p => [p.all, p.link === String(every)])], [[boss], [[true, true]]]);
    await add(boss, 44395, { replaces: every }); assert.deepStrictEqual([await rights.everyone('MayMergeEntities'), await rights.of(cy)], [false, {}]);
    admins.clear(); assert.deepStrictEqual(await rights.given(ana), {}, 'what an administrator gave ends with their being one'); admins.add(boss);
    await add(boss, 44395, { replaces: gave }); assert.deepStrictEqual(await rights.given(ana), {}, 'taken back');
    // a superpower for one thing: whoever an administrator placed under it may take each action it stands under, and opens what those open
    const audit = await entity('SuperpowerOfAudit'), people = async () => { const r = await rights.list(); return [r.powers.map(p => [p.handle, !!p.all, p.people.map(x => x.handle), p.gives]), r.actions.map(a => [a.people.map(x => x.handle), a.from])]; };
    await under(ENTITY, powers, audit, 2); const holds = await under(boss, audit, cy); await under(bo, audit, bo); await under(bo, read, audit);
    assert.deepStrictEqual([await rights.given(cy), await rights.given(bo)], [{ powers: [], opens: [] }, {}], 'nobody but an administrator says what it gives, nor who holds it; and whoever holds one that gives nothing yet was given something all the same');
    await under(boss, read, audit); assert.deepStrictEqual([await rights.given(cy), await rights.can(cy, 'MayReadHistory'), await rights.can(cy, 'MayMergeEntities'), await rights.canOpen(cy, 'history'), await rights.given(bo), await rights.given(ana)], [{ powers: ['mayreadhistory'], opens: ['history'] }, true, false, true, {}, {}]);
    assert.deepStrictEqual([await rights.who('MayReadHistory'), await rights.who('MayMergeEntities')], [[boss, cy], [boss]], 'the superpower itself is nobody to write to');
    assert.deepStrictEqual(await people(), [[['SuperpowerOfIdeation', true, ['boss'], []], ['SuperpowerOfAudit', false, ['cy'], [read]]], [[[], [audit]], [[], []]]], 'who has an action with a superpower was not given it by itself');
    assert.deepStrictEqual([await rights.kept(q, audit), await rights.held(q, audit)], [true, true], 'who holds one is an administrator\'s to say');
    // it opens the apps that stand under it, which are shut to everybody else; and everybody can be given it
    const drive = await entity('drive'); await under(ENTITY, apps, drive); await under(boss, audit, drive); assert.deepStrictEqual((await rights.given(cy)).opens, ['history', 'drive']); assert.deepStrictEqual((await rights.list()).powers[1].apps.map(a => a.handle), ['drive']);
    const whole = await under(boss, audit, HUMANS); assert.deepStrictEqual([await rights.everyone('MayReadHistory'), await rights.everyone('MayMergeEntities'), (await rights.of(ana)).powers, await rights.given(ana), (await rights.list()).powers[1].people.map(p => [p.handle, !!p.all])], [true, false, ['mayreadhistory'], {}, [['ActiveHumans', true], ['cy', false]]]); await add(boss, 44395, { replaces: whole });
    // what it gives stands on, whoever administers the site now; who holds it does not
    await under(ENTITY, powers, audit); admins.clear(); admins.add(ana); assert.deepStrictEqual(await rights.given(cy), {}); await under(ana, audit, cy); assert.deepStrictEqual(await rights.given(cy), { powers: [], opens: ['drive'] }, 'boss, who is no administrator now, said what it gives');
    await q(`SELECT mench.append(12274, ${boss}, 12274, p_id => 2738, p_value => E'@MENCH\\n\\nMENCH')`); require('./born').forget(); assert.deepStrictEqual((await rights.given(cy)).powers, ['mayreadhistory'], 'whoever made this Mench says it for good'); admins.clear(); admins.add(boss);
    await add(boss, 44395, { replaces: holds }); assert.deepStrictEqual(await rights.given(cy), {}, 'taken back');
    /* whoever was given that gives others the superpowers they hold themselves, while both is so: not the one that makes an administrator, nor the one that lets them give, no key action, and nothing to everybody */
    const gives = await entity('MayGiveSuperpowers'), giving = await entity('SuperpowerOfSuperpowerGiving'), me = async id => ({ id, ...(await rights.given(id)) }), has = async id => (await rights.given(id)).powers || [], back = id => add(boss, 44395, { replaces: id }); await under(ENTITY, list, gives); await under(ENTITY, powers, giving); await under(boss, gives, giving);
    const held = await under(boss, audit, ana), gift = await under(ana, audit, cy); assert.deepStrictEqual([await has(ana), await has(cy), await rights.mayGive(await me(ana), audit)], [['mayreadhistory'], [], false], 'to hold one is not to give it');
    const lets = await under(boss, giving, ana); await under(ana, giving, bo); await under(ana, ideation, bo); await under(ana, merge, bo); await under(ana, audit, HUMANS); const ANA = await me(ana);
    assert.deepStrictEqual([await has(cy), await has(bo), await rights.everyone('MayReadHistory'), await rights.canOpen(cy, 'drive'), (await rights.who('MayReadHistory')).sort()], [['mayreadhistory'], [], false, true, [boss, ana, cy].sort()]);
    assert.deepStrictEqual([await Promise.all([audit, giving, ideation, merge].map(id => rights.mayGive(ANA, id))), await rights.mayGive({ ...ANA, viaLoop: true }, audit), await rights.mayGive(await me(cy), audit), await rights.mayGive({ id: boss, admin: true }, giving)], [[true, false, false, false], false, false, true]);
    const told = (await rights.list(ANA)).powers, sorted = list => list.map(x => x.join()).sort(); assert.deepStrictEqual([sorted(told.map(p => [p.handle, !!p.give])), sorted(told.find(p => p.id === audit).people.map(p => [p.handle, !!p.mine]))], [['SuperpowerOfAudit,true', 'SuperpowerOfIdeation,false', 'SuperpowerOfSuperpowerGiving,false'], ['ana,false', 'cy,true']]); assert.deepStrictEqual((await rights.list()).powers.map(p => !!p.give), [false, false, false]);
    // two who gave it one another hold nothing by that alone
    const alike = await under(boss, giving, cy), round = await under(cy, audit, ana); assert.deepStrictEqual([await has(ana), await has(cy)], [['mayreadhistory', 'maygivesuperpowers'], ['mayreadhistory', 'maygivesuperpowers']]); await back(held); assert.deepStrictEqual([await has(ana), await has(cy)], [['maygivesuperpowers'], ['maygivesuperpowers']]);
    // what somebody wrote counts where they held it then, whoever gave it, and after it was taken back; before it, after it, and once whoever gave it had it no more it does not
    const then = await byThen('MayReadHistory'), at = [gift - 1, lets - 1, lets + 1, held + 1, round, await entity('now')]; assert.deepStrictEqual([ana, cy, bo].map(id => at.map(x => then(id, x))), [[false, true, true, true, true, false], [false, false, true, false, true, false], at.map(() => false)]);
    assert.deepStrictEqual([await among('MayReadHistory', [ana, cy, bo]), await among('MayGiveSuperpowers', [ana, cy, bo])], [[], [ana, cy]]); const sql = await wrote('l', 'MayReadHistory', [bo]), one = async (by, id) => (await q(`SELECT ${sql} AS yes FROM (SELECT $1::bigint AS entity_creator, $2::bigint AS id) l`, [by, id]))[0].yes; assert.deepStrictEqual([await one(bo, 1), await one(ana, held + 1), await one(ana, at[5]), await one(cy, lets + 1), await one(cy, gift)], [true, true, false, true, false]);
    await back(alike); make.stub(); assert.deepStrictEqual([await among('MayGiveSuperpowers', [ana]), (await byThen('MayGiveSuperpowers'))(ana, lets + 1)], [[], false], 'where nobody was given anything, as in the test of an app');
    n += 6;
  } finally { await pool.end(); }
}
