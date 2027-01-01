// What an AI model is told of a left menu, and what it may propose to change of one (apps/3904759.told.js). Run: node apps/3904759.told.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const { about: of } = require('../tools/standin'), told = require('./3904759.told'), { PmsError } = require('./43017');
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.log('FAILED: ' + name + '\n  ' + String(e.stack || e.message).slice(0, 1500)); } };
const refused = (run, says) => assert.rejects(run, e => e instanceof PmsError && e.kind === 'asked' && (!says || says.test(e.message)));
class Say extends Error {} class Refuse extends Error {}

// the menus of a site, as the window opens each of them, and the one this member has
const app = (handle, name = handle, more = {}) => ({ handle, name, about: name + ' of the site', ...more }), entry = a => ({ key: '@' + a.handle, name: a.name });
const APPS = [app('Search'), app('tasks', 'Tasks'), app('Messages'), app('Reports', 'Reports'), app('MonthlyReport', 'Monthly Report'), app('Reviews'), app('Superpowers', 'Superpowers', { gated: 'superpowers' })], [SEARCH, TASKS, MESSAGES, REPORTS, MONTHLY, REVIEWS, POWERS] = APPS.map(entry), PIN = { key: '#about @Documents', name: '#about', pin: 'intent' };
const feet = (...on) => [['@AIChats', 'AI Chats'], ['@MyTasksDue', 'My Tasks Due'], ['@Bare', 'Bare', false]].map(([key, name, view]) => ({ key, name, view, on: on.includes(key) })), SPACES = [{ handle: 'CleanVan', name: 'Clean Vancouver' }, { handle: 'CleanLA', name: 'Clean LA' }];
let menus, saved, tried; const fresh = () => { saved = []; tried = []; menus = {
  own: { of: 'own', saved: true, list: [SEARCH, TASKS, PIN], back: { list: [SEARCH, TASKS, MESSAGES], widgets: [['@AIChats', true], ['@MyTasksDue', false], ['@Bare', false]] }, widgets: feet('@AIChats', '@MyTasksDue'), apps: APPS },
  site: { of: 'site', saved: true, list: [TASKS, MESSAGES, REVIEWS], back: { list: [SEARCH, TASKS, MESSAGES], widgets: [] }, widgets: feet(), apps: APPS },
  cleanvan: { of: 'space', space: { handle: 'CleanVan', name: 'Clean Vancouver', people: 5 }, list: [TASKS, MESSAGES, REVIEWS], back: { list: [TASKS, MESSAGES, REVIEWS], widgets: [] }, widgets: feet(), apps: APPS } }; };
const SITES = [{ id: 2738, handle: 'MENCH', host: 'mench.com' }, { id: 7, handle: 'Superhost', host: 'superhost.test' }], me = { id: 1, handle: 'Ann' }, other = { id: 2, handle: 'Bo' }, site = { id: 2738 };
const may = who => (who.id === 1 ? { own: true, site: true, spaces: SPACES } : { own: false, site: false, spaces: [] });
const open = async (at, who, body) => { const m = menus[body.of === 'space' ? String(body.space).toLowerCase() : body.of]; if (!may(who)[body.of === 'space' ? 'site' : body.of] || !m) throw (body.of === 'own' ? new Refuse('Only members who were given that may do it') : new Say('This menu is not yours to change')); return m; };
const it = told({ Say, Refuse, open, site: async (s, on) => { const want = String(on || s.id).toLowerCase(), x = SITES.find(y => [y.id, y.handle, y.host].some(v => String(v).toLowerCase() === want)); if (!x) throw new Say('@' + on + ' is not a site'); return x; },
  mine: async (at, who) => ({ from: 'space', spaces: ['Clean Vancouver'], changed: who.id === 1, list: [{ key: '@tasks', name: 'Tasks', about: 'What is to be done', href: '/tasks', born: 'tasks' }, { key: '@Messages', name: 'Messages', about: 'Every conversation', href: '/messages', born: 'messages' }, { key: '@Reports', name: 'Reports', about: 'What is broken, or runs out, in a home', href: '/reports', born: 'operations' }, { key: '#about @Documents', name: '#about', about: 'What Mench is', href: '/documents/about', app: 'Documents' }, { key: '@CleanVan', name: 'Clean Vancouver', about: '', href: '/@CleanVan' }, { key: '@Licenses', name: 'Licenses', about: 'Every licence', href: '/licenses', born: 'licenses' }],
    more: [{ key: '@Reviews', name: 'Reviews', about: 'What guests wrote', href: '/reviews' }, { key: '@Inventory', name: 'Inventory', about: 'What homes have in stock', href: '/inventory' }], widgets: ['AI Chats'], may: may(who) }),
  numbers: async (at, who, keys) => { assert.deepStrictEqual(keys, ['tasks', 'messages', 'operations', '/@cleanvan', 'licenses']); return { counts: { tasks: 4, messages: 2, operations: null, '/@cleanvan': 31, licenses: 84 }, kinds: { tasks: 'new', messages: 'new', licenses: 'share' }, means: { tasks: 'Tasks given to you', messages: 'Conversations that wait for an answer', licenses: 'Homes with a licence' } }; },
  save: async (at, who, body) => { if ((body.items || []).includes('@Nowhere')) throw new Say('@Nowhere has no page of its own, so it cannot be in a left menu'); if (body.try) { tried.push(body); return { ok: true }; } saved.push([at.handle, who.id, body]); return { ok: true }; } });
const look = it.find(a => a.key === 'left_menu'), change = it.find(a => a.key === 'change_left_menu'), run = (g = {}, who = me) => look.run({ me: who, site }, g), plan = (g, who = me) => change.plan({}, g, { me: who, site });

(async () => {
  await test('any answer may look; a change is proposed, where the left menu is named', async () => { assert.deepStrictEqual(it.map(a => [a.key, of(a), !!a.plan, !!a.soon]), [['left_menu', ['leftmenu', 'ineveryanswer', 'reads'], false, false], ['change_left_menu', ['leftmenu', 'changes'], true, false]]); });
  await test('what is named is read one by one, as a person lists it', async () => {
    const known = t => t === 'Skills and Agents'; assert.deepStrictEqual(told.each('Tasks, Messages and Reports', known), ['Tasks', 'Messages', 'Reports']); assert.deepStrictEqual(told.each('Skills and Agents, Tasks, and Reports', known), ['Skills and Agents', 'Tasks', 'Reports']); assert.deepStrictEqual(told.each(['Tasks', ' #about @Documents '], known), ['Tasks', '#about @Documents']);
  });
  await test('a member is told their menu: what each entry is for, where it leads, its number, what that counts, and whether it waits', async () => {
    const r = await run(); assert.deepStrictEqual([r.whose, r.changed_by_them, r.widgets, r.menus_they_may_change, r.found, r.apps_not_in_it], ['Clean Vancouver', true, ['AI Chats'], ['their own', 'everyone on mench.com', 'Clean Vancouver', 'Clean LA'], 6, 2]);
    assert.deepStrictEqual(r.rows[0], { entry: 'Tasks', as: '@tasks', for: 'What is to be done', address: '/tasks', number: 4, counts: 'Tasks given to you', waits_for_them: true }); assert.deepStrictEqual(r.rows[2], { entry: 'Reports', as: '@Reports', for: 'What is broken, or runs out, in a home', address: '/reports' }, 'one whose number could not be read says none');
    assert.deepStrictEqual(r.rows.slice(3), [{ entry: '#about', as: '#about @Documents', opened_by: 'Documents', for: 'What Mench is', address: '/documents/about' }, { entry: 'Clean Vancouver', as: '@CleanVan', address: '/@CleanVan', number: 31, counts: 'what it holds' }, { entry: 'Licenses', as: '@Licenses', for: 'Every licence', address: '/licenses', number: '84%', counts: 'Homes with a licence' }]);
    const cleaner = await run({}, other); assert.deepStrictEqual([cleaner.found, 'menus_they_may_change' in cleaner, 'changed_by_them' in cleaner], [6, false, false], 'whoever may change no menu is told theirs all the same');
  });
  await test('words look through the apps that are not in it too, and a menu of another site is told with its whole address', async () => {
    assert.deepStrictEqual((await run({ words: 'broken' })).rows.map(r => r.entry), ['Reports']); const r = await run({ words: 'stock', on: 'superhost.test' }); assert.deepStrictEqual([r.found, r.apps_not_in_it], [0, { found: 1, rows: [{ entry: 'Inventory', as: '@Inventory', for: 'What homes have in stock', address: 'https://superhost.test/inventory' }] }]); await refused(() => run({ on: 'nowhere.test' }), /not a site/);
  });
  await test('the menu of others is told to whoever may change it, and to nobody else', async () => {
    fresh(); assert.deepStrictEqual(await run({ whose: 'clean vancouver' }), { whose: 'Clean Vancouver on mench.com', people: 5, found: 3, rows: [{ entry: 'Tasks', as: '@tasks' }, { entry: 'Messages', as: '@Messages' }, { entry: 'Reviews', as: '@Reviews' }] }); assert.strictEqual((await run({ whose: 'everyone' })).whose, 'everyone on mench.com');
    await refused(() => run({ whose: 'Clean' }), /Clean Vancouver \(@CleanVan\), Clean LA \(@CleanLA\)/); await refused(() => run({ whose: 'the cleaners' }), /Those are: Clean Vancouver, Clean LA/); await refused(() => run({ whose: 'Clean LA' }, other), /not yours to change/); await refused(() => run({ whose: 'everyone' }, other), /not yours to change/);
  });
  await test('the whole menu is shown before anything is saved: what is new marked, what goes struck out, and how many have it', async () => {
    fresh(); const p = await plan({ whose: 'Clean Vancouver', entries: 'Tasks, Messages and Reports' });
    assert.deepStrictEqual([p.on, p.says, p.shows], ['Clean Vancouver on mench.com', 'Change the left menu of Clean Vancouver on mench.com', [{ path: 'Clean Vancouver on mench.com · 5 people', what: 'change', lines: ['+Tasks', '+Messages', '+Reports (new)', '-Reviews'] }]]);
    assert.deepStrictEqual(p.with, { on: 'MENCH', of: 'space', space: 'CleanVan', was: '@tasks @Messages @Reviews |', items: ['@tasks', '@Messages', '@Reports'], out: undefined, widgets: undefined }); assert.deepStrictEqual([saved.length, tried.length], [0, 1], 'looked at by the rules of the window, and not written');
    assert.deepStrictEqual(await change.run({}, p.with, { me, site }), { said: 'The left menu is saved' }); assert.deepStrictEqual(saved, [['MENCH', 1, { of: 'space', space: 'CleanVan', items: ['@tasks', '@Messages', '@Reports'], out: undefined, widgets: undefined }]]);
  });
  await test('something comes or goes, and the rest stays as it stood; in a member\'s own what they took out of the menu underneath is said', async () => {
    fresh(); const p = await plan({ add: ['Monthly Report', '#HouseRules', 'tasks'], take_out: 'search' }); assert.deepStrictEqual(p.shows[0], { path: 'Your left menu', what: 'change', lines: ['+Tasks', '+#about', '+Monthly Report (new)', '+#HouseRules (new)', '-Search'] });
    assert.deepStrictEqual([p.on, p.says, p.with.items, p.with.out], ['', 'Change your left menu', ['@tasks', '#about @Documents', '@MonthlyReport', '#HouseRules'], ['@Search', '@Messages']]); await change.run({}, p.with, { me, site }); assert.deepStrictEqual(saved[0][2], { of: 'own', space: '', items: p.with.items, out: p.with.out, widgets: undefined });
    assert.deepStrictEqual((await plan({ whose: 'everyone', add: 'Superpowers' })).shows[0].lines.pop(), '+Superpowers (only whoever may open it is shown it) (new)');
  });
  await test('widgets are named all of them, or none; and Reset shows what comes back', async () => {
    fresh(); const p = await plan({ widgets: 'AI Chats' }); assert.deepStrictEqual(p.shows[0].lines.slice(-1), ['-Widget: My Tasks Due']); await change.run({}, p.with, { me, site }); assert.deepStrictEqual(saved.pop()[2].widgets, [['@AIChats', true], ['@MyTasksDue', false], ['@Bare', false]]);
    assert.deepStrictEqual((await plan({ widgets: 'none' })).with.widgets, []); await refused(() => plan({ widgets: 'Bare' }), /No widget is called Bare/);
    const r = await plan({ reset: true }); assert.deepStrictEqual([r.says, r.shows[0].lines, r.with], ['Reset your left menu to its default', ['+Search', '+Tasks', '+Messages (new)', '-#about', '-Widget: My Tasks Due'], { on: 'MENCH', of: 'own', space: '', was: '@Search @tasks #about @Documents | @AIChats @MyTasksDue', reset: true }]); await change.run({}, r.with, { me, site }); assert.deepStrictEqual(saved.pop()[2], { of: 'own', space: '', reset: true });
    await refused(() => plan({ whose: 'Clean Vancouver', reset: true }), /the default already/);
  });
  await test('what cannot be is said, and proposed to nobody; a menu that was changed since is not written over', async () => {
    fresh(); await refused(() => plan({ add: 'Weather' }), /Nothing that can be in a left menu is called Weather/); await refused(() => plan({ take_out: 'Reviews' }), /Reviews is not in that menu/); await refused(() => plan({ add: 'Tasks' }), /stands so already/); await refused(() => plan({ add: '@Nowhere' }), /no page of its own/); await refused(() => plan({ add: 'Reviews' }, other), /Only members who were given that/);
    const p = await plan({ add: 'Reviews' }); menus.own.list = [SEARCH, TASKS, MESSAGES, PIN]; await refused(() => change.run({}, p.with, { me, site }), /changed since/); assert.strictEqual(saved.length, 0);
  });
  if (!process.exitCode) console.log('what a model is told of a left menu: ' + passed + ' tests passed');
})();
