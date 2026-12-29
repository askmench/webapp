// The App Store (apps/6287.js): what an app says of itself and whether it is open are the ledger's to say.
'use strict';
const assert = require('assert');
const store = require('./6287'), born = require('../born');

let passed = 0;
const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e.message); process.exitCode = 1; } };
// a ledger of a few apps: `under` says which list each stands in
const IDS = { appstoregroupslive: 1, appstoregroupsreadytobuild: 2, appstoregroupswaiting: 3, appstoregroupstoretire: 4, superpowerofideation: 9, payroll: 21, history: 22, tasks: 23, licenses: 24, chains: 25, domains: 26, tabsthatstandalone: 30, listingstabs: 31, operationstabs: 32, appsthatopenonanintent: 33, appsthatopenonanentity: 34, tabswhilethereareany: 35, unassign: 51, appsneedingattention: 52, start: 40, workspaces: 41, forms: 42, calendar: 43, supplyorders: 44, peopletabs: 45 };
const world = (under, { olds = [], ...more } = {}) => { const asked = ledger(under, olds); return { ...store({ ...more, APPS_HOME: 6287, EMAIL: 1, PHONE: 2, ai: { apps: async () => [] }, q: asked }), asked }; };
const ledger = (under, olds = []) => async (sql, args) => /LIKE 'superpowerof%'$/.test(sql) ? [{ id: 9 }] : /<> lower\(u\.handle\)/.test(sql) ? olds.filter(([, id]) => args.flat().includes(id)).map(([handle, id]) => ({ handle, id })) : /split_part\(c\.value/.test(sql) && Array.isArray(args[0]) && typeof args[0][0] === 'string' ? args[0].map(h => ({ born: h.replace('@', ''), id: IDS[h.replace('@', '')], live: true })).filter(r => r.id && (!/tabs$/.test(r.born) || Object.values(under).flat().includes(r.born)))
    : /AS members, /.test(sql) && !/AS connector/.test(sql) ? ['forms', 'history', 'tasks'].filter(b => args.flat().includes(IDS[b])).map(b => ({ id: IDS[b], handle: b, name: b, cover: '', about: '', members: false, hidden: false, gated: false }))
    : /l\.entity_in AS at/.test(sql) ? Object.entries({ tasks: [], ...under }).flatMap(([b, lists]) => [...lists, ...(b === 'tasks' && !lists.includes('nowhere') ? ['tabsthatstandalone'] : [])].map(l => ({ born: b, id: IDS[b], at: IDS[l.split(' ')[0]], value: l.split(' ')[1] || null }))).filter(r => args[0].includes(r.at))
      : /AS connector/.test(sql) ? ['domains', 'history', 'tasks', 'licenses', 'chains'].map(b => ({ id: IDS[b], handle: b, born: b, name: b, cover: '', about: 'What ' + b + ' is', groups: under[b] || [], powers: (under[b] || []).includes('superpowerofideation') ? ['Ideation'] : [], powerborn: (under[b] || []).filter(l => /^superpower/.test(l)), ids: [], connector: false })) : [];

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
    const a = world({ history: ['superpowerofideation'], domains: ['appstoregroupstoretire'] }); await a.lookApps(); const seen = async who => (await a.apps({}, who)).apps.map(x => [x.handle, x.status, x.about, x.href]);
    assert.deepStrictEqual(await seen(me), [['tasks', 'live', 'What tasks is', '/tasks']]); assert.deepStrictEqual((await seen(given)).map(x => x[0]), ['history', 'tasks']);
    assert.deepStrictEqual(await seen(admin), [['domains', 'retire', 'What domains is', ''], ['history', 'live', 'What history is', '/history'], ['tasks', 'live', 'What tasks is', '/tasks'], ['licenses', 'live', 'What licenses is', '']], 'a word of the ledger that is no app is not among them, and one that is a tab of another opens nowhere by itself');
  });
  await test('a tab opens in the app it stands in, by the handles of the day; one listed as standing alone is an app by itself too', async () => {
    const { lookApps, overOf, placeOf, hasPage, drawn } = world({ calendar: ['tabsthatstandalone'], supplyorders: ['peopletabs'] }, { said: { now: () => new Map([['supplyorders', {}], ['repairs', {}]]) } }), today = b => ({ supplyorders: 'Supplies', listingchannels: 'Channels', operations: 'Work', skill: 'Skills', pmsimporter: 'Connectors' }[b] || b); await lookApps();
    assert.deepStrictEqual(['payroll', 'tasks', 'licenses', 'multicalendar', 'loops', 'operations', 'listings'].map(overOf), ['operations', '', 'listings', 'reservations', 'skill', '', '']);
    assert.deepStrictEqual(['tasks', 'calendar', 'supplyorders', 'listingchannels', 'operations', 'skill', 'loops', 'pmsimporter', 'domains'].map(b => placeOf(b, today)), ['/tasks', '/calendar', '/people?tab=supplies', '/listings?tab=channels', '/work', '/skills', '/skills?tab=loops', '/apps?tab=connectors', '/domains']);
    assert.strictEqual(placeOf('pmsimporter', today, '/@Guesty'), '/apps/@Guesty', 'what a tab of Apps is opened on is a page of Apps itself');
    assert.deepStrictEqual([hasPage('supplyorders'), hasPage('supplyorders', true), hasPage('repairs', true), hasPage('nothing'), drawn().slice(-2), placeOf('repairs', b => b)], [true, false, true, false, ['supplyorders', 'repairs'], '/repairs'], 'an app whose page is said on the ledger has one like any other (saidapp.js)');
  });
  await test('which app is a tab of which is what stands in their rows on the ledger: one placed there is a tab, one taken out an app by itself', async () => {
    const a = world({ history: ['listingstabs'], payroll: ['operationstabs', 'listingstabs'], domains: ['operationstabs'] }, { olds: [['bonuses', 21], ['payroll', 21], ['past', 22]] }); assert.strictEqual(a.overOf('licenses'), 'listings', 'before the ledger is asked, as the code names them'); await a.lookApps();
    assert.deepStrictEqual(['history', 'payroll', 'domains', 'licenses', 'expenses', 'multicalendar'].map(b => [a.howOf(b), a.placeOf(b, x => x)]), [['tab', '/listings?tab=history'], ['tab', '/listings?tab=payroll'], ['tab', '/operations?tab=domains'], ['page', '/licenses'], ['tab', '/financials?tab=expenses'], ['tab', '/reservations?tab=multicalendar']]);
    assert.deepStrictEqual(a.tabsNow(), { rows: require('../menus').ROWS, whole: ['skill', 'apps'], alone: ['tasks'], any: [], sees: {}, were: { bonuses: 'payroll', past: 'history' } }, 'and the page is told each handle a tab had before, but the one it was born with');
  });
  await test('a tab that is there only while it holds something is told by the word this code has for it, where it is no app', async () => {
    const a = world({ appsneedingattention: ['tabswhilethereareany'], unassign: ['tabswhilethereareany'] }); await a.lookApps(); assert.deepStrictEqual(a.tabsNow().any, ['attention', 'unassign']);
    // (no word of this code's own is looked for as if it were an entity: Test Cases would miss it, and nobody could take it as a handle)
    const sought = []; const b = store({ APPS_HOME: 6287, EMAIL: 1, PHONE: 2, ai: { apps: async () => [] }, q: async (sql, args) => { if (/split_part\(c\.value/.test(sql) && Array.isArray(args[0])) sought.push(...args[0].map(String)); return ledger({ appsneedingattention: ['operationstabs'] })(sql, args); } }); born.forget(); await b.lookApps(); assert.ok(sought.includes('@operationstabs') && !sought.includes('@attention'), sought.join(' '));
  });
  await test('what an app opens on is listed on the ledger, and the link that lists it names what it takes', async () => {
    const a = world({ forms: ['appsthatopenonanintent @40'], history: ['appsthatopenonanintent', 'appsthatopenonanentity'], tasks: ['appsthatopenonanentity @41'], chains: ['appsthatopenonanentity'] }); await a.lookApps();
    assert.deepStrictEqual([...(await a.opensOn()).values()].map(x => [x.handle, x.on.intent, x.on.entity, x.needs, x.only]), [['forms', '/forms/{intent}', undefined, 40, ''], ['history', '/history/{intent}', '/history/@{entity}', 0, ''], ['tasks', undefined, '/tasks/@{entity}', 0, 'space']], 'one this code does not draw opens on nothing');
  });
  // what Apps and Skills list besides the views: connectors, AI models, skills and loops
  const SKILL = { tag: 'LateCheckout', name: 'Late checkout', when: 'A guest asks to leave later', how: 'Until 1 pm it is free.', in: ['Crew'], tags: ['@Guesty'], by: { handle: 'Ann' }, mine: true, every: true };
  const parts = (over = {}) => ({ services: async () => ({ may: true, groups: [{ handle: 'AIModels', name: 'AI Models', models: true, agent: true }, { handle: 'PMSApps', name: 'PMS' }], list: [{ id: 52, handle: 'ClaudeCode', name: 'Claude Code', group: 'PMSApps', works: true, agent: true }, { id: 51, handle: 'Guesty', name: 'Guesty', group: 'PMSApps', works: true, n: 1, acts: true, skill: 7, adapter: 'guesty' }, { id: 23, handle: 'tasks', name: 'Tasks', group: 'PMSApps' }, { id: 60, handle: 'Claude', name: 'Claude', group: 'AIModels' }] }),
    models: async () => [{ id: 60, handle: 'Claude', name: 'Claude', about: 'It answers.' }], skills: async () => ({ skills: [SKILL, { ...SKILL, tag: 'Shared', by: { handle: 'Bob' }, mine: undefined, tags: [] }, { ...SKILL, tag: 'Reply', by: { connection: 'Guesty Canada' }, mine: undefined, tags: [] }], spaces: [{ handle: 'Crew' }], listings: [], tags: [{ key: '@Guesty' }], kind: { handle: 'Skill' } }),
    loops: async () => [{ tag: 'latecheckout', name: 'Late checkout', says: 'At 9 am', cron: '0 9 * * *', ok: true, mine: true }, { tag: 'Daily', name: 'Daily', says: 'At 9 am', cron: '0 9 * * *', ok: true, mine: true, limited: true }], connections: async () => ({ connections: [] }), model: async () => ({ agents: [] }), acts: a => [{ does: a }], reads: async () => null, ...over });
  const made = over => { const under = { licenses: ['appstoregroupsreadytobuild'] }; const w = world(under); return { w, s: store({ APPS_HOME: 6287, EMAIL: 1, PHONE: 2, ai: { apps: async () => [] }, parts: parts(over), q: w.asked }) }; };
  const all = async (who, over) => { const { s } = made(over); await s.lookApps(); return s.store({}, who); }, known = async (who, over) => { const { s } = made(over); await s.lookApps(); return s.known({}, who); };
  await test('every app is listed once, with everything it does, and no skill or loop among them', async () => {
    const r = await all(me), by = Object.fromEntries(r.apps.map(x => ['@' + x.handle, x.does.join(' ')]));
    assert.deepStrictEqual(by, { '@domains': 'view', '@history': 'view', '@tasks': 'connector view', '@Claude': 'agent', '@ClaudeCode': 'agent', '@Guesty': 'connector' }, 'an agent is one by its group, or by itself');
    assert.deepStrictEqual([r.connects, r.short, r.groups.length], [true, undefined, 2]);
    const guesty = r.apps.find(x => x.handle === 'Guesty'), claude = r.apps.filter(x => x.handle === 'Claude'); assert.ok(!('adapter' in guesty) && !('acts' in guesty), 'what the code calls its connector is not sent'); assert.ok(claude.length === 1 && claude[0].model && claude[0].group === 'AIModels');
  });
  await test('Skills lists every skill and every loop once, with what narrows them; one that waits for a yes is there to be read whole', async () => {
    const waits = { ...SKILL, tag: 'Offered', by: { handle: 'Bob', name: 'Bob' }, mine: undefined, waits: [{ space: 'Crew', yours: true }], version: 77, tags: [] }, r = await known(me, { skills: async () => ({ skills: [SKILL, waits], spaces: [{ handle: 'Crew' }], tags: [{ key: '@Guesty' }], kind: { handle: 'Skill' } }) });
    assert.deepStrictEqual(r.intents.map(x => [x.tag, x.does.join(' ')]), [['latecheckout', 'skill loop'], ['Offered', 'skill'], ['Daily', 'loop']]); assert.deepStrictEqual([r.short, r.spaces.length, r.tags.length, r.kind.handle], [undefined, 1, 1, 'Skill']);
    const [first, second] = r.intents; assert.ok(!('how' in first) && second.how === 'Until 1 pm it is free.' && second.version === 77 && second.by.name === 'Bob' && second.waits[0].yours);
    assert.deepStrictEqual(await known(null), { signin: true });
  });
  await test('an intent is changed by its writer and by an administrator; what a connection brought in, and what this reader may not open, is not', async () => {
    const edits = async who => (await known(who)).intents.filter(x => x.edits).map(x => x.tag);
    assert.deepStrictEqual(await edits(me), ['latecheckout']); assert.deepStrictEqual(await edits(admin), ['latecheckout', 'Shared']);
  });
  await test('where one kind cannot be read the others are listed, and which is missing is said', async () => {
    const say = console.error, said = []; console.error = m => said.push(m); let r; try { r = await known(me, { skills: async () => { throw new Error('the ledger is slow'); } }); } finally { console.error = say; }
    assert.deepStrictEqual(r.short, ['skill']); assert.deepStrictEqual(r.intents.map(x => x.tag), ['latecheckout', 'Daily']); assert.match(said.join(), /the skills could not be read: the ledger is slow/);
  });
  await test('somebody who is not signed in is listed the views and the AI models, and none of what a member has', async () => {
    let asked = 0; const no = async () => { asked++; return null; }, r = await all(null, { services: async () => null, skills: no, loops: no });
    assert.deepStrictEqual(r.apps.map(x => x.handle), ['domains', 'history', 'tasks', 'Claude']); assert.strictEqual(asked, 0);
  });
  await test('the number beside Apps is what its page lists for everyone: no app that is hidden or not live yet', async () => {
    const { s } = made(); await s.lookApps(); assert.strictEqual(await s.count({}, me), 6); assert.strictEqual((await s.store({}, admin)).apps.length, 7); assert.strictEqual(await s.count({}, admin), 6);
  });
  await test('the number beside Skills is what is in place: no skill that waits for a yes, and no loop that is paused or cannot run', async () => {
    const { s } = made({ skills: async () => ({ skills: [SKILL, { ...SKILL, tag: 'Offered', waits: [{ space: 'Crew' }] }] }), loops: async () => [{ tag: 'Daily', ok: true }, { tag: 'Resting', ok: true, paused: true }, { tag: 'Broken', ok: false }] }); await s.lookApps(); assert.strictEqual(await s.knows({}, me), 2);
  });
  console.log(process.exitCode ? 'app store: some tests failed' : 'app store: ' + passed + ' tests passed');
})();
