// Tests for leftmenu.js: what the ledger is asked to hold for the left menu, what a link's value says, and how the list is read. Run: node leftmenu.test.js
// (The menu itself, in a browser against a ledger, is checked apart.)
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const menu = require('./leftmenu');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const NONE = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };

(async () => {
  await test('what a link says: whose menu an entry is in, and which part of the menu it is', async () => {
    assert.deepStrictEqual(menu.says(''), NONE);
    assert.deepStrictEqual(menu.says(null), NONE);
    assert.deepStrictEqual(menu.says('follow'), { ...NONE, follow: true });
    assert.deepStrictEqual(menu.says('No Bar'), { ...NONE, nobar: true });
    assert.deepStrictEqual(menu.says(' button ,  visitor '), { ...NONE, button: true, visitor: true });
    assert.deepStrictEqual(menu.says('button, admin'), { ...NONE, button: true, admin: true });
    assert.deepStrictEqual(menu.says('profile'), { ...NONE, profile: true });
    assert.deepStrictEqual(menu.says('fold'), { ...NONE, fold: true });
    assert.deepStrictEqual(menu.says('foot\nfollow'), { ...NONE, foot: true, follow: true });
  });

  await test('a word that is none of these is not read, and nothing a value holds is run', async () => {
    for (const v of ['everyone', 'hidden', 'follow me', 'buttons', '__proto__', 'constructor', 'toString', '<b>', 'enc:1:abcdef']) assert.deepStrictEqual(menu.says(v), NONE, v);
  });

  // a ledger that holds every user the menu names by id, and the list of the interface
  const q = have => async (sql, params) => /FROM mench\.users WHERE id = ANY/.test(sql) ? params[0].filter(id => have.includes(id)).map(id => ({ id })) : /min\(u\.id\)/.test(sql) ? params[0].filter(h => have.includes(h)).map(h => ({ id: 900, born: h })) : [];
  const ALL = [7256, 3541686, 6287, 44403, 4269, 42819, 'interface'];

  await test('a user the ledger does not hold is left out, so the rest of the menu is still written', async () => {
    const { users, place } = await menu.spec(q([7256, 6287]), []);
    assert.deepStrictEqual(users[0].under, [], 'without the list of the interface, the menu is written under nothing');
    assert.deepStrictEqual(place.map(p => p[1]), [7256, 'Notifications', 'saved', 'tasks', 6287, 'MyProfile', 'FoldMenu', 'WhoToFollow', 'RecentlyCreated', 'AIChats']);
  });

  await test('what the ledger is asked to hold: the list, its two own entries, and every entry in its place with what it says', async () => {
    const { users, place } = await menu.spec(q(ALL), ['loops', 'allaiagents', 'search', 'saved', 'whotofollow', 'feed']);
    assert.deepStrictEqual(users.map(u => u.handle), ['LeftMenu', 'MyProfile', 'FoldMenu']);
    assert.deepStrictEqual(users[0].under, [['Interface']]);
    for (const u of users) assert.ok(/^[A-Za-z0-9]{2,55}$/.test(u.handle) && u.name && /^fa[rsb] fa-[a-z0-9-]+$/.test(u.cover) && u.bio && !/\n/.test(u.bio), u.handle);
    assert.deepStrictEqual(place.slice(0, 6), [['LeftMenu', 7256, 1, null], ['LeftMenu', 'Notifications', 2, null], ['LeftMenu', 3541686, 3, null], ['LeftMenu', 'saved', 4, 'no bar'], ['LeftMenu', 'tasks', 5, null], ['LeftMenu', 6287, 6, null]]);
    // every other app that is a page of its own is an entry to follow; one the menu names already is not placed twice
    assert.deepStrictEqual(place.filter(p => p[3] === 'follow'), [['LeftMenu', 'loops', 20, 'follow'], ['LeftMenu', 'allaiagents', 21, 'follow'], ['LeftMenu', 'feed', 22, 'follow']]);
    assert.deepStrictEqual(place.slice(-8), [['LeftMenu', 'MyProfile', 90, 'profile'], ['LeftMenu', 44403, 91, 'button'], ['LeftMenu', 4269, 92, 'button, visitor'], ['LeftMenu', 42819, 93, 'button, admin'], ['LeftMenu', 'FoldMenu', 94, 'fold'], ['LeftMenu', 'WhoToFollow', 95, 'foot, site'], ['LeftMenu', 'RecentlyCreated', 96, 'foot'], ['LeftMenu', 'AIChats', 97, 'foot']]);
    assert.deepStrictEqual(menu.says('foot, site'), { ...NONE, foot: true, site: true });
    assert.deepStrictEqual(menu.REVALUE, [['LeftMenu', 'WhoToFollow', 'foot', 'foot, site']]);
    assert.deepStrictEqual(menu.ADOPT.hosts, ['mench.com', 'atlascamp.org', 'burnersunite.org', 'discotique.org']);
    for (const p of place) assert.ok(p[0] === 'LeftMenu' && p[2] > 0 && (p[3] === null || Object.values(menu.says(p[3])).some(Boolean)), JSON.stringify(p));
    assert.strictEqual(new Set(place.map(p => String(p[1]).toLowerCase())).size, place.length, 'no entry twice');
  });

  await test('the list as the ledger holds it: in its order, each entry once, with what its link says and who can open it', async () => {
    const rows = [{ id: 5, handle: 'Search', name: 'Search', cover: 'far fa-search', about: 'Find', value: null, born: 'search', members: false, gated: false },
      { id: 6, handle: 'Keepsakes', name: '', cover: '', about: '', value: 'No bar', born: 'saved', members: true, gated: false },
      { id: 5, handle: 'Search', name: 'Search', cover: '', about: '', value: 'follow', born: 'search', members: false, gated: false },
      { id: 7, handle: 'Connectors', name: 'Connectors', cover: '🔌', about: '', value: 'follow', born: 'pmsimporter', members: true, gated: true }];
    const asked = [];
    const list = await menu.list(async (sql, params) => { asked.push(sql); return /min\(u\.id\)/.test(sql) ? params[0].map(h => ({ id: h === 'leftmenu' ? 77 : 78, born: h })) : rows; });
    assert.deepStrictEqual(list.map(e => [e.id, e.born, e.handle, e.name, e.members, e.gated]), [[5, 'search', 'Search', 'Search', false, false], [6, 'saved', 'Keepsakes', 'Keepsakes', true, false], [7, 'pmsimporter', 'Connectors', 'Connectors', true, true]]);
    assert.deepStrictEqual([list[0].says, list[1].says.nobar, list[2].says.follow], [NONE, true, true]);
    assert.ok(asked.some(s => s.includes('ORDER BY ' + require('./ledgerorder').UNDER('l'))), 'in the order of its followers on the ledger (ledgerorder.js)');
    assert.deepStrictEqual(await menu.list(async () => []), [], 'a ledger without the list has no menu of its own');
  });

  await test('the page holds no list of the menu but the one it falls back on, and reads the ledger\'s', async () => {
    const app = fs.readFileSync(path.join(__dirname, 'web', 'app.js'), 'utf8');
    assert.ok(/const listed = LEDGER\.leftMenu \|\| \[\]/.test(app) && /chromeMenu = \{ ledgers, fold: role\('fold'\)\[0\] \|\| null, foot: footOf && \(!footOf\.says\.site \|\| adopted\.has\(footOf\.born\)\) \? footOf : null, now: /.test(app));
    assert.strictEqual((app.match(/const NAV = \[/g) || []).length, 1);
    const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
    assert.ok(/leftMenu: \(await leftmenu\.list\(q\)/.test(server), 'the server sends the list with the ledger\'s words');
  });

  console.log(process.exitCode ? 'leftmenu: some tests FAILED' : 'leftmenu: all ' + passed + ' tests passed');
})();
