// The App Store (apps/6287.js): what an app says of itself and whether it is open are the ledger's to say.
'use strict';
const assert = require('assert');
const store = require('./6287');

let passed = 0;
const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e.message); process.exitCode = 1; } };
// a ledger of a few apps: `under` says which list each stands in
const IDS = { appstoregroupslive: 1, appstoregroupsreadytobuild: 2, appstoregroupswaiting: 3, appstoregroupstoretire: 4, superpowerofideation: 9, payroll: 21, history: 22, tasks: 23, licenses: 24, chains: 25 };
const world = under => store({ APPS_HOME: 6287, EMAIL: 1, PHONE: 2, ai: { apps: async () => [] }, holds: async () => false, isAdmin: me => !!me && me.admin,
  q: async (sql, args) => /LIKE 'superpowerof%'$/.test(sql) ? [{ id: 9 }] : /split_part\(c\.value/.test(sql) && Array.isArray(args[0]) && typeof args[0][0] === 'string' ? args[0].map(h => ({ born: h.replace('@', ''), id: IDS[h.replace('@', '')], live: true })).filter(r => r.id)
    : /x\.entity_in AS at/.test(sql) ? Object.entries(under).flatMap(([b, lists]) => lists.map(l => ({ born: b, at: IDS[l] }))).filter(r => args[0].includes(r.at))
      : /AS connector/.test(sql) ? ['payroll', 'history', 'tasks', 'licenses', 'chains'].map(b => ({ id: IDS[b], handle: b, born: b, name: b, cover: '', about: 'What ' + b + ' is', groups: under[b] || [], powers: (under[b] || []).includes('superpowerofideation') ? ['Ideation'] : [], powerborn: (under[b] || []).filter(l => /^superpower/.test(l)), ids: [], connector: false })) : [] });

(async () => {
  const me = { id: 5, handle: 'Ann' }, given = { ...me, powers: ['mayreadhistory'], opens: ['history'] }, admin = { id: 1, admin: true };
  await test('an app is open where the ledger puts it nowhere else, and closed to everyone, with all it does, once it stands in another group', async () => {
    const a = world({}); await a.lookApps(); assert.ok(a.hasPage('payroll') && a.hasPage('licenses') && !a.hasPage('licenses', true) && !a.hasPage('chains')); assert.strictEqual(a.shutTo(me, 'payroll'), '');
    const b = world({ payroll: ['appstoregroupswaiting'], tasks: ['appstoregroupslive'] }); await b.lookApps(); assert.ok(!b.hasPage('payroll') && b.hasPage('tasks')); for (const who of [null, me, admin]) assert.match(b.shutTo(who, 'payroll'), /closed for now/); assert.strictEqual(b.shutTo(me, 'tasks'), '');
  });
  await test('an app under a superpower does nothing for whoever was not given it', async () => {
    const a = world({ history: ['superpowerofideation'] }); await a.lookApps(); assert.match(a.shutTo(me, 'history'), /were given that/); assert.deepStrictEqual([a.shutTo(given, 'history'), a.shutTo(admin, 'history'), a.shutTo(null, 'history'), a.shutTo(me, '')], ['', '', '', '']);
  });
  await test('the App Store says of each app what its own description says, and shows members the ones they may open', async () => {
    const a = world({ history: ['superpowerofideation'], payroll: ['appstoregroupstoretire'] }); await a.lookApps(); const seen = async who => (await a.apps({}, who)).apps.map(x => [x.handle, x.status, x.about, x.href]);
    assert.deepStrictEqual(await seen(me), [['tasks', 'live', 'What tasks is', '/tasks']]); assert.deepStrictEqual((await seen(given)).map(x => x[0]), ['history', 'tasks']);
    assert.deepStrictEqual(await seen(admin), [['payroll', 'retire', 'What payroll is', ''], ['history', 'live', 'What history is', '/history'], ['tasks', 'live', 'What tasks is', '/tasks'], ['licenses', 'live', 'What licenses is', '']], 'a word of the ledger that is no app is not among them');
  });
  console.log(process.exitCode ? 'app store: some tests failed' : 'app store: ' + passed + ' tests passed');
})();
