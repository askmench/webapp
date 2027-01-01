// rights.js: who may take a key action of the site. What Mench is, in full: https://mench.com/about
// With a scratch PostgreSQL database named in MENCH_TEST_PG, who has one is asked of a real database.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const make = require('./rights'), { may, needs, opens } = make;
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
    n += 4;
  } finally { await pool.end(); }
}
